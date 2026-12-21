// 离线轻量对话。便签、称呼与对话只保存在当前浏览器。
(function () {
  'use strict';
  const key = 'xiaoliao.cottage.web.v1';
  const blank = () => ({ name: '', memories: [], history: [] });
  let state = blank(), store = null, game = null, revision = 0;
  const letters = s => Array.from(s).length;
  const fits = (s, n) => typeof s === 'string' && letters(s) <= n;
  function restore(raw) {
    if (!raw) return blank();
    const s = JSON.parse(raw);
    if (!s || !fits(s.name, 24) || !Array.isArray(s.memories) ||
        s.memories.length > 24 || !s.memories.every(v => fits(v, 180)) ||
        !Array.isArray(s.history) || s.history.length > 40 ||
        !s.history.every(v => v && ['user', 'assistant'].includes(v.role) && fits(v.content, 5000))) {
      throw Error('记忆格式有误');
    }
    return { name: s.name, memories: s.memories.slice(), history: s.history.map(v => ({role:v.role, content:v.content})) };
  }
  try {
    const local = window.localStorage;
    state = restore(local.getItem(key));
    const probe = key + '.test.' + Math.random();
    local.setItem(probe, 'ok');
    const success = local.getItem(probe) === 'ok';
    local.removeItem(probe);
    if (success) store = local;
  } catch (_) { /* 文件预览、无痕模式或存储受限时仍可聊天。 */ }
  function sync() {
    if (store) {
      try { state = restore(store.getItem(key)); }
      catch (_) { store = null; }
    }
  }
  function save(clear) {
    if (!store) return;
    try {
      if (clear) store.removeItem(key);
      else store.setItem(key, JSON.stringify(state));
    } catch (_) {
      store = null;
      if (clear) throw Error('请在浏览器设置中清除小屋的本地数据。');
    }
  }
  function aiReady() {return false;}
  function profile() {
    return { name: state.name, memories: state.memories.slice(), model: aiReady(), persistent: !!store };
  }
  function snapshot() {
    return Object.assign(profile(), {history: state.history.map(v => ({role:v.role,content:v.content}))});
  }
  function remember(t) {
    const name = state.name, notes = state.memories;
    if (/^(我叫(什么|啥)(名字)?|我的名字|我是谁|你(还)?(知道|记得)我叫(什么|啥)(名字)?吗?)$/.test(t))
      return name ? '你叫' + name + '，我记得！' : '还不知道怎么称呼你呢。试试说「我叫小明」。';
    if (/^((查看|我的)?记忆|你(还)?记(得|住了)(我)?(什么|吗))$/.test(t)) {
      const list = notes.map(v => '「' + v + '」');
      if (name) list.unshift('你叫' + name);
      return list.length ? '我记得，' + list.join('，还有') + '。' : '小本子还空着。试试说「记住我喜欢海边」。';
    }
    if (/^(请)?(忘记|忘掉)(我的)?(名字|昵称|称呼)$/.test(t)) {
      state.name = ''; return '好，已擦掉你的称呼。';
    }
    if (/^(请)?((忘记|忘掉)(全部|所有)(记忆)?|清空记忆|忘记我)$/.test(t)) {
      state.name = ''; state.memories = []; game = null;
      return '称呼和便签清空了。要一起删掉聊天记录，打开「记忆」选择「清空全部记忆」。';
    }
    const del = t.match(/^(?:请)?(?:忘记|忘掉|删除记忆)(?:一下)?[ ：:，,]*([\s\S]*)$/);
    if (del) {
      const term = del[1].trim().toLowerCase();
      if (!term) return '想让我忘掉哪条便签？说「忘记」加上便签里的关键词就行。';
      const hits = notes.filter(v => v.toLowerCase().includes(term));
      if (hits.length > 1) return '有好几张便签都提到了这个，换个更具体的关键词吧。';
      if (hits.length) {
        notes.splice(notes.indexOf(hits[0]), 1);
        return '这张便签已擦掉。';
      }
      if (name && name.toLowerCase() === term) { state.name = ''; return '好，忘掉这个称呼了。'; }
      return '小本子里没有找到这条。';
    }
    const note = t.match(/^(?:请|帮我)?记住(?:一下)?[ ：:，,]*([\s\S]*)$/);
    const content = note ? note[1].trim() : t;
    const nick = content.match(/^(?:我叫|我的名字是|称呼我|以后叫我|叫我|改叫我)[ ：:]*([\s\S]*)$/);
    if (nick && !/^(我叫什么|叫我起床|我叫不|我叫你|我叫他|我叫她)/.test(content)) {
      const v = nick[1].trim();
      if (!v || !fits(v, 24) || /[，,。？！!?：:\r\n]/.test(v)) return '请告诉我一个 24 字以内的称呼，比如「我叫小明」。';
      state.name = v;
      return '好呀，' + v + '。那我就这么叫你啦。';
    }
    if (note) {
      if (!content) return '想记点什么？比如「记住，我喜欢晴天」。';
      if (!fits(content, 180)) return '一张便签最多 180 个字，可以写短一点吗？';
      if (notes.includes(content)) return '这条已经在小本子里啦。';
      if (notes.length >= 24) return '24 张便签都写满了。可以先用「忘记」加关键词，擦掉一条。';
      notes.push(content);
      return '记下来啦，「' + content + '」。';
    }
    if (/^(你(还)?(知道|记得))?我(最)?喜欢什么(吗)?$/.test(t)) {
      const likes = notes.filter(v => /我(最)?喜欢/.test(v));
      return likes.length ? '你在便签里写过「' + likes.join('」「') + '」。' : '我还没记下呢。可以告诉我「记住我喜欢……」。';
    }
    return '';
  }
  const stories = [
    ['灯塔守夜人收到一封没有署名的信。纸上只写了「今晚，请把灯照向山里」。他困惑极了，灯塔一向只管海上的船。',
     '他把灯转向山林，松树间亮起一点、两点、上百点柔光。原来是小镇的孩子们，提着自制的灯笼，沿山路慢慢走来。',
     '孩子们在塔下拼出一行字「今天换我们为你照路」。守夜人第一次在天黑前回了家，桌上那碗面还冒着热气。'],
    ['小猫开了家失物招领店。第一位客人是位老爷爷，他想找回小时候听过的一场雨。',
     '小猫翻遍了玻璃罐。雨落在铁皮屋顶，太响了。落在荷叶上，又太脆了。老爷爷忽然说，那场雨有一半是干的。',
     '小猫找出一把旧伞，撑开在两人头顶。他终于听见了，半边是雨，半边是妈妈牵着他回家的脚步。'],
    ['小岛的邮差每天都收到一张画着太阳的明信片。可岛上已经连着下了三个月的雨。',
     '他把明信片拼在墙上，突然发现太阳的光线能接起来。最后一张刚好补上了门框边的缺口。',
     '云散的那天，邮差打开门。来取信的人们都笑了，原来这三个月，他们轮流给邮差寄来了一整面墙的晴天。']
  ];
  const jokes = [
    '书签为什么从来不迷路？因为它每次出发前，都记得自己走到哪一页。',
    '我问程序员借一双筷子。他递给我一根，说「这是第零根，第一根马上来。」',
    '今天我给闹钟讲了个笑话。它当时没反应，第二天一早突然响得停不下来。',
    '我问沙发，你觉得我最近读书有进步吗？它说，至少你现在能坐得住了。'
  ];
  function fresh(options) {
    const recent = state.history.slice(-8).map(v => v.content);
    const pool = options.filter(v => !recent.includes(v));
    const list = pool.length ? pool : options;
    return list[Math.floor(Math.random() * list.length)];
  }
  function tell(t) {
    const last = state.history.length ? state.history[state.history.length-1].content : '';
    const more = /^(接着(讲|说|读)?|继续(讲|说|读)?|然后呢?|接下来呢|后来呢?|再(来|讲)(一)?个|还有呢|再来|好呀|好啊|好|想|想听|嗯|听)$/.test(t);
    if (/笑话|逗我笑/.test(t) || (more && jokes.includes(last))) return fresh(jokes);
    if (more || /故事|那封信|信上写/.test(t)) {
      const suffix = ' 想听下去就说「继续」。';
      const prev = stories.find(s => s.some(line => last.startsWith(line)));
      if (more && prev) {
        const i = prev.findIndex(line => last.startsWith(line)) + 1;
        if (i < prev.length) return prev[i] + (i < prev.length-1 ? suffix : '');
      }
      if (/故事|那封信|信上写/.test(t) || (more && (prev || last.includes('没有署名的信')))) {
        const old = state.history.slice().reverse().find(v => stories.some(s => v.content.startsWith(s[0])));
        const i = /那封信|信上写/.test(t) || last.startsWith('我在读一本叫') ? 0 :
          (stories.findIndex(s => old && old.content.startsWith(s[0])) + 1) % stories.length;
        return stories[i][0] + suffix;
      }
    }
    if (/猜数字/.test(t)) {
      game = { n:1 + Math.floor(Math.random()*50), lo:1, hi:50 };
      return '我想好了一个 1 到 50 之间的整数，猜猜看？发数字就行，想停就说「不玩了」。';
    }
    if (game && /^(不玩了|结束|结束游戏|放弃|答案|公布答案|猜不到)$/.test(t)) {
      const answer = game.n; game = null;
      return '谜底是 ' + answer + '。咱们换个话题吧。';
    }
    if (game && /^-?\d+$/.test(t)) {
      const n = Number(t);
      if (n === game.n) { game = null; return '猜中了，就是 ' + n + '！要再玩一轮吗？说「猜数字」就行。'; }
      if (n < game.lo || n > game.hi) return '再看看范围，在 ' + game.lo + ' 到 ' + game.hi + ' 之间。';
      if (n < game.n) game.lo=n+1; else game.hi=n-1;
      return (n < game.n ? '小了' : '大了') + '，现在只剩 ' + (game.lo === game.hi ? '一个答案了！' : game.lo + ' 到 ' + game.hi + ' 了。');
    }
    if (/无聊|陪我聊|聊聊天|找个话题|陪我玩/.test(t)) return fresh([
      '想听个故事、听个笑话，还是玩一局猜数字？挑一个就好。',
      '假如小屋外的山一夜之间变成大海，你会先去沙滩散步，还是去灯塔看日出？',
      '要是今天能多出一个只属于自己的小时，你打算怎么用？'
    ]);
    if (/不开心|难过|失落|烦躁|委屈|不高兴|心情(不|很差)|不顺|想哭|不快乐|哎|唉/.test(t)) return fresh([
      '我听着呢。你想从哪儿说起都行。', '先在沙发上坐一会儿吧。刚才发生什么了？', '想说就说，不想说咱们也可以安静待一会儿。'
    ]);
    if (/开心|高兴|快乐|好消息|成功了|太棒了/.test(t)) return fresh(['听起来有好事！想听你讲讲。','真好呀。今天最值得记住的是哪一刻？']);
    if (/谢谢|多谢|谢啦/.test(t)) return '不客气，很高兴能陪你聊天。';
    if (/睡不着/.test(t)) return '想不想把小屋调到夜晚，点开雨声，听我讲个小故事？';
    if (/原神|提瓦特|心海/.test(t)) return '想在海祇岛看一次日落。你在提瓦特最常去的地方是哪儿？';
    if (/下雨|雨声|听雨/.test(t)) return '点一下画面上的雨云，就能在小屋里听雨。再点一下就安静啦。';
    if (/代码|编程|程序员|python|写程序|c语言/i.test(t)) return '在做什么小项目？我很好奇它跑起来是什么样子。';
    if (/看海|海边|沙滩|灯塔/.test(t)) return '我想去找一块被潮水磨圆的石头，带回来压在窗台的书上。';
    if (/晚霞|日落|日出|月亮|星星/.test(t)) return '小屋窗边有一串暖色的小灯。换到夜晚，还能看见山上的月亮。';
    if (/再见|拜拜/.test(t)) return '回头见，我再读两页。';
    return '';
  }
  function fallback() {
    return fresh([
      '这句我没太听懂。我只能聊些简单的话题，试试「讲个故事」或「猜数字」吧。',
      '这一句我还接不上。换个简单的说法试试？',
      '我的小词库还没有这句话。想看看我会些什么，可以发「帮助」。'
    ]);
  }
  async function freeReply() {return fallback()}
  function respond(message) {
    const t = message.trim().replace(/[。！!？?~～，,\s]+$/g,'').trim(), q = t.toLowerCase();
    const n = state.name, now = new Date(), pad = v => String(v).padStart(2,'0');
    if (/^(help|帮助|你会什么|你能做什么|使用说明)$/.test(q) || /^[?？]$/.test(message))
      return ['我能陪你聊几句。试试「我回来了」「讲个故事」「笑话」「猜数字」「我叫小明」「记住我喜欢晴天」「查看记忆」「忘记晴天」「看书」或「晚安」。','talk'];
    const memo = remember(t);
    if (memo) return [memo,'talk'];
    if (/^((hi|嗨|哈喽|hello|你好呀?|您好)[,，\s]*(gpt|小聊)?|(?:小聊[,，\s]*)?(你好|我?回来[了啦]|在吗|我来了|我到家了)|小聊)$/.test(q))
      return [(n ? n+'，' : '') + '回来啦，今天过得怎么样？','greet'];
    if (/^(早|早安|早上好|中午好|下午好|晚上好)$/.test(q)) return [(q==='早'?'早呀':q)+(n?'，'+n:'')+'！今天想聊点什么？','greet'];
    if (/^(你叫什么(名字)?|你是谁|你的名字|你是ai吗|你是gpt吗)$/.test(q))
      return ['我是小聊，窗边读书的伙伴。现在用预设的轻量对话陪你聊几句。','talk'];
    if (/^(晚安|休息吧?|我去睡了|睡觉吧?|想睡觉|我要睡觉了|睡了|你休息吧)$/.test(q)) return ['好，书签夹好了。安心休息，醒了再聊。','rest'];
    if (/^(再见|退出|拜拜|bye|我走了|我先走了|先不聊了)$/.test(q)) {game=null; return ['回头见，我再读两页。','read'];}
    if (/^(你)?(先|继续|接着)?去?(看书|读书|看|读|安静一会儿?)吧?$/.test(q)) return ['好，我接着往下读。想聊天时喊我一声就好。','read'];
    if (/^(你?在?看什么书?|你?在干嘛|你喜欢什么|你在做什么|你在读什么书?)$/.test(q))
      return ['我在读一本叫《潮汐》的故事集。海边小镇的灯塔守夜人收到一封没有署名的信。想听后面的故事吗？','talk'];
    if (/^(你住在哪[里儿]?|你在哪[里儿]?|你的房间|你家在哪[里儿]?)$/.test(q)) return ['我就在窗边这张蓝绿色沙发上。往旁边挪一挪，刚好还能坐一个人。','talk'];
    if (/^(现在)?(几点了?|的?时间|什么时间)$/.test(q)) return ['现在是 '+pad(now.getHours())+':'+pad(now.getMinutes())+'。','talk'];
    if (/^(今天)?(几号|的?日期|星期几|周几|几月几号)$/.test(q)) return ['今天是 '+now.getFullYear()+'年'+(now.getMonth()+1)+'月'+now.getDate()+'日，星期'+'日一二三四五六'[now.getDay()]+'。','talk'];
    if (/^(我|今天|我今天)?(有点|好|很|太|真)?(累|困)(了|啊|啦)?$|^(想歇会儿|我想休息)$/.test(q))
      return ['那咱们就坐一会儿吧。你不用找话题。','rest'];
    return [tell(t),'talk'];
  }
  window.mobileChat = async function (path, data) {
    if (path === 'ping') return {ok:true};
    sync();
    if (path === 'state') return snapshot();
    if (path === 'clear') {
      if (!data || !['all','history'].includes(data.scope)) throw Error('请选择清空范围。');
      revision++;
      if (data.scope==='all') state = blank();
      state.history = []; game = null;
      save(data.scope==='all');
      return snapshot();
    }
    if (path !== 'chat') throw Error('不支持的操作。');
    const text = data && typeof data.text==='string' ? data.text.trim() : '';
    if (!text || !fits(text,1000)) throw Error('请输入 1 到 1000 个字。');
    const request = ++revision;
    const result = respond(text);
    if (!result[0]) {
      result[0] = await freeReply(text);
      if (request !== revision) throw Error('对话已更新，请重新发送。');
      sync();
    }
    state.history.push({role:'user',content:text},{role:'assistant',content:result[0]});
    state.history = state.history.slice(-40);
    save(false);
    return Object.assign(profile(), {reply:result[0],action:result[1]});
  };
})();
