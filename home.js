(()=>{'use strict';
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const house=$('#house'),log=$('#log'),journal=$('#journal'),textBox=$('#text'),canvas=$('#scene'),ctx=canvas.getContext('2d',{alpha:false});
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let theme='',sky=0, mode='read',frame=1,token=0,clockHour=-1, manual=false, openTime=Date.now(), online=false,busy=false,subTimer,available=true;
const states={read:'在窗边读书',talk:'在听你说话',rest:'闭眼小憩'};
const still={read:1,talk:27,rest:54};
const cache=new Map();
const range=(a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>a+(b>=a?i:-i));
const transitions={'read-talk':[1,27],'talk-read':[27,1],'read-rest':[1,54],'rest-read':[66,79],'talk-rest':[40,54],'rest-talk':[54,40]};
function notice(message=''){ $('#notice').textContent=message;$('#notice').hidden=!message }
function tooltip(str){clearTimeout(subTimer);$('#sub').textContent=str;$('#sub').hidden=false;subTimer=setTimeout(()=>$('#sub').hidden=true,1900)}

function source(i){
 const key=theme+String(i).padStart(2,'0');
 if(!cache.has(key)){
  const p=new Promise(resolve=>{
   const pic=new Image();
   pic.onload=()=>resolve(pic);pic.onerror=()=>{cache.delete(key);resolve(null)};
   pic.src='assets/'+key+'.webp';
  });
  cache.set(key,p);
  if(cache.size>8)cache.delete(cache.keys().next().value);
 }
 return cache.get(key);
}
async function paint(i,id){
 const pic=await source(i);
 if(id!==token)return;
 if(!pic){if(!canvas.dataset.frame){tooltip('画面加载稍慢，正在重试');setTimeout(()=>{if(id===token)paint(i,id)},2500)}return}
 ctx.drawImage(pic,0,0,canvas.width,canvas.height);frame=i;canvas.dataset.frame=theme+i;
}
const pauseWhileHidden=async id=>{while(document.hidden&&token===id)await sleep(400)};
async function play(list,id,interval=50){
 if(calm.matches){await paint(list.at(-1),id);return}
 list.slice(0,4).forEach(source);
 for(let n=0;n<list.length && token===id;n++){
  await pauseWhileHidden(id);if(token!==id)return;
  let t=performance.now();
  if(n+4<list.length)source(list[n+4]);
  await paint(list[n],id);await sleep(Math.max(1,interval-(performance.now()-t)));
 }
}
function setAction(action,force=false){
 const next=action==='greet'?'talk':action;
 if(!(next in states))return;
 const old=mode;
 const key=old+'-'+next;
 let segment=transitions[key];
 if(!force&&next===old&&next!=='talk')return;
 const id=++token;
 mode=next;
 $('#status').textContent=states[mode];canvas.setAttribute('aria-label','小聊'+states[mode]);
 all('[data-act]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.act===mode));
 // Follow the appropriate part of the same skeletal motion when interrupted.
 if(!force&&frame>=1&&frame<=27&&segment&&frame!==still[old]){
  segment=[frame,still[next]];
 }
 if(!force&&frame>40&&frame<54&&next!=='read')segment=[frame,next==='talk'?40:54];
 if(!force&&next==='talk'&&old==='talk'&&frame>=18&&frame<=40)segment=[18,27];
 if(!force&&next==='talk'&&old==='talk'&&frame<18)return run(id,range(frame,27));
 const frames=!force&&segment?range(...segment):[still[next]];
 return run(id,frames);
}
async function run(id,frames){
 try{
  await play(frames,id);
  while(id===token&&!calm.matches){
   await sleep(mode==='rest'?1150:2750+Math.random()*3300);
   if(token!==id)return;
   const [a,b]=mode==='read'?[79,93]:mode==='talk'?[27,40]:[54,66];
   await play(range(a,b),id,mode==='rest'?170:65)
  }
 }catch{if(token===id)tooltip('动画加载失败，请重新打开小屋')}
}
function updateClock(){
 const now=new Date(),h=now.getHours();
 $('#clock').textContent=[h,now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
 $('#calendar').textContent=(now.getMonth()+1)+'月'+now.getDate()+'日　周'+'日一二三四五六'[now.getDay()];
 const night=sky===2||(!sky&&(h<6||h>=18)),which=night?'n':'d';
 const newHour=clockHour!==h;clockHour=h;
 if(newHour&&!manual&&mode!=='talk')mode=(h<7||h>=23)?'rest':'read';
 if(theme!==which||newHour){
  theme=which;
  document.body.classList.toggle('night',night);
  setAction(mode,true);
 }
 if(!manual&&mode==='talk'&&!busy&&Date.now()-openTime>90000)setAction(h<7||h>=23?'rest':'read')
}
$('#light').onclick=()=>{
 sky=(sky+1)%3;
 $('#light use').setAttribute('href','#'+['auto','sun','rest'][sky]);
 $('#light').title=['跟随时间，切换为白天','白天，切换为夜晚','夜晚，切换为自动'][sky];
 updateClock();tooltip(['跟随本机时间','白天','夜晚'][sky])
};
$('#wide').onclick=()=>{
 const w=house.classList.toggle('wide');
 $('#wide use').setAttribute('href',w?'#closeGlyph':'#expand');
 $('#wide').title=w?'返回聊天':'只看小屋';$('#wide').setAttribute('aria-label',$('#wide').title)
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&house.classList.contains('wide'))$('#wide').click()});
for(const b of all('[data-act]'))b.onclick=()=>{
 manual=b.dataset.act!=='talk';openTime=Date.now();setAction(b.dataset.act);
 if(b.dataset.act==='talk'&&!house.classList.contains('wide')&&innerWidth>820)textBox.focus()
};
for(let n=0;n<18;n++){
 const dot=document.createElement('i'),size=1+Math.random()*2;
 dot.style.cssText='top:'+(10+74*Math.random())+'%;left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+(Math.random()*15)+'s;animation-duration:'+(5+Math.random()*8)+'s';
 $('.specks').append(dot);
}
// A local WAV loop is also usable in viewers which omit the Web Audio API.
let simpleRain;
function rainLoop(){
 const rate=22050, size=rate*8, wave=new ArrayBuffer(44+size*2), view=new DataView(wave);
 const str=(i,s)=>{for(let n=0;n<s.length;n++)view.setUint8(i+n,s.charCodeAt(n))};
 const u16=(i,v)=>view.setUint16(i,v,true),u32=(i,v)=>view.setUint32(i,v,true);
 str(0,'RIFF');u32(4,36+size*2);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);
 u32(24,rate);u32(28,2*rate);u16(32,2);u16(34,16);str(36,'data');u32(40,2*size);
 let low=0,slow=0;
 for(let j=0;j<size;j++){
  const u=2*Math.random()-1;
  low=low*.948+u*.052;slow=slow*.994+u*.006;
  const s=(u*.09+low*1.3+slow*.9)*(.76+.12*Math.sin(j/rate*Math.PI*.5))*Math.min(1,j/88,(size-1-j)/88);
  view.setInt16(44+2*j,Math.round(s*7250),true);
 }
 const a=new Audio(URL.createObjectURL(new Blob([wave],{type:'audio/wav'})));
 a.loop=true;
 return a;
}
async function toggleRainLoop(){
 try{
  if(!simpleRain)simpleRain=rainLoop();
  if(playing){simpleRain.pause();playing=false}
  else{
   if(!simpleRain.canPlayType('audio/wav'))throw Error();
   await simpleRain.play();playing=true;
  }
  $('#sound').setAttribute('aria-pressed',String(playing));tooltip(playing?'雨声已开启':'雨声已关闭')
 }catch{tooltip('当前无法播放雨声，请换个浏览器试试')}
}

let audio,out,playing=false;
$('#sound').onclick=async()=>{
 if(simpleRain||!(window.AudioContext||window.webkitAudioContext))return toggleRainLoop();
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   const rate=audio.sampleRate,sample=audio.createBuffer(2,rate*8,rate);
   for(let i=0;i<2;i++){
    const a=sample.getChannelData(i);let low=0,slow=0;
    for(let j=0;j<a.length;j++){
     const u=2*Math.random()-1;
     low=low*.963+u*.037;slow=slow*.997+u*.003;
     a[j]=(u*.08+low*1.45+slow*.95)*(.8+.12*Math.sin(j/rate*Math.PI*.5))
    }
   }
   const stream=audio.createBufferSource();stream.buffer=sample;stream.loop=true;out=audio.createGain();out.gain.value=0;
   stream.connect(out);out.connect(audio.destination);stream.start()
  }
  await audio.resume();playing=!playing;
  out.gain.setTargetAtTime(playing ? .24 : 0,audio.currentTime,.14);
  $('#sound').setAttribute('aria-pressed',String(playing));
  tooltip(playing?'雨声已开启':'雨声已关闭')
 }catch{await toggleRainLoop()}
};
const art='<svg viewBox="0 0 180 124" aria-hidden="true"><path fill="#cbdcca" opacity=".43" d="M43 107V56a47 47 0 0 1 94 0v51Z"/><circle cx="107" cy="36" r="14" fill="#efb668"/><path fill="#88ae9a" d="M43 71Q63 46 93 69q23-20 44-17v51H43Z"/><path fill="#497c71" d="M43 85q24-17 48-8 23-17 46-4v29H43Z"/><path d="M43 101V55a47 47 0 0 1 94 0v46M90 8v93M43 53h94M28 103h126" stroke="#b58255" stroke-width="4"/><path fill="#58866a" d="M44 87Q18 76 24 60q16 1 20 27M45 87q0-22 16-25 3 17-16 25M39 79Q30 61 43 53q9 3-4 26"/><path fill="#db936a" d="M28 82h29l-4 20H33Z"/><path fill="#fef6db" d="M60 84q26-6 38 6 15-13 39-6v22q-24-1-39 5-12-5-38-5Z"/><path stroke="#2d655d" stroke-width="3.5" d="M57 88v20q22-1 41 5 18-6 42-5V89"/><path stroke="#d4b88c" d="M98 91v18m-32-19q13-3 24 3m-24 3q10-2 21 2m20-5q10-6 22-4m-22 9q10-5 18-4"/><path fill="#eebb69" d="m23 35 2-8 2 8 7 2-7 2-2 8-2-8-7-2ZM152 55l2-7 2 7 6 2-6 2-2 7-2-7-6-2Z"/></svg>';
async function api(path,data){return window.mobileChat(path,data)}
function bubble(role,content){
 const el=document.createElement('div');el.className='bubble '+role;el.textContent=content;log.append(el);log.scrollTop=log.scrollHeight;return el;
}
function paintProfile(state){
 $('#userName').textContent=state.name||'还没告诉小聊';
 $('#memos').replaceChildren();
 for(const str of (state.memories?.length?state.memories:['暂时没有便签'])){
  let li=document.createElement('li');li.textContent=str;$('#memos').append(li);
 }
 if(state.model!==undefined){
  $('#privacy').textContent='轻量对话'+(state.persistent?' · 仅存本机':' · 仅当前页面');
  $('#journal .info').textContent=state.persistent?'称呼、便签和最近 40 条消息保存在当前浏览器中。':'浏览器限制了存储，离开当前页面后记忆可能会消失。';

 }
}
function show(state){
 log.replaceChildren();paintProfile(state);
 if(!state.history.length){
  const hello=document.createElement('div');hello.className='welcome';
  hello.innerHTML=art+'<h2></h2><p>我在窗边。想说什么，都可以慢慢说。</p>';
  hello.querySelector('h2').textContent=state.name?'嗨，'+state.name:'嗨，进来坐坐';
  log.append(hello);
 }else state.history.forEach(t=>bubble(t.role,t.content));
 log.scrollTop=log.scrollHeight;
}
function controls(){
 $('#go').disabled=busy||!online||!textBox.value.trim();
 $('#tip').textContent=busy?'小聊正在回复…':'Enter 发送';
 all('#ideas button,[data-clear],#confirm').forEach(el=>el.disabled=busy||!online||(!!textBox.value.trim()&&el.parentElement.id==='ideas'))
}
async function send(message){
 if(!online||busy||!message.trim())return;
 busy=true;notice();controls();manual=false;openTime=Date.now();
 $('.welcome')?.remove();textBox.value='';bubble('user',message);
 const dots=bubble('typing','');dots.innerHTML='<i></i><i></i><i></i>';
 const instant=/^(hi|嗨|哈喽|hello|你好|我回来|回来|小聊|在吗)/i.test(message);
 if(instant)setAction('greet');
 try{
  const [v]=await Promise.all([api('chat',{text:message}),sleep(instant?890:330)]);
  if(!instant||v.action!=='greet')setAction(v.action);
  paintProfile(v);dots.remove();bubble('assistant',v.reply);
  while(log.children.length>40)log.firstElementChild.remove()
 }catch(err){
  dots.previousElementSibling?.remove();dots.remove();if(!textBox.value)textBox.value=message;
  notice(err.name==='TypeError'?'没能处理这条消息，请再试一次。':err.message)
 }finally{busy=false;openTime=Date.now();controls()}
}
textBox.addEventListener('input',controls);
$('#form').onsubmit=e=>{e.preventDefault();send(textBox.value.trim())};
textBox.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();if(!busy)send(textBox.value.trim())}};
for(let b of all('#ideas button'))b.onclick=()=>{if(textBox.value.trim()){textBox.focus();return}send(b.textContent)};
let scope='';
function confirmClear(which){
 scope=which;$('.actions').hidden=!!scope;$('.confirm').hidden=!scope;
 $('.confirm p').textContent=scope==='all'?'清除聊天、称呼和全部便签？清除后无法恢复。':'清空聊天记录？称呼和便签会保留。'
}
$('#memory').onclick=()=>{confirmClear('');journal.showModal()};
$('#close').onclick=()=>journal.close();
journal.onclick=e=>{if(e.target===journal){let r=journal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)journal.close()}};
all('[data-clear]').forEach(btn=>btn.onclick=()=>confirmClear(btn.dataset.clear));
$('#cancel').onclick=()=>confirmClear('');
$('#confirm').onclick=async()=>{
 if(!scope||busy)return;
 busy=true;controls();
 try{show(await api('clear',{scope}));journal.close();notice();tooltip('已清空')}
 catch{journal.close();notice('未能清空，请重新打开小屋。')}
 finally{busy=false;controls()}
};
async function start(){
 updateClock();setInterval(updateClock,10000);
 try{show(await api('state'));online=true;controls()}
 catch{notice('请刷新页面，或换个浏览器打开小屋。')}

}
const deviceView=window.visualViewport;
function fit(){
 const box=deviceView||window, h=Math.round(box.height || innerHeight);
 if((box.scale||1)>1.02)return;
 const b=document.body;
 b.style.setProperty('--vis',h+'px');
 b.style.top=(box.offsetTop||0)+'px';
 const editing=document.activeElement===textBox;
 b.classList.toggle('keyboard',editing && (h<innerHeight-85||h<570));
 if(editing)requestAnimationFrame(()=>log.scrollTop=log.scrollHeight);
}
window.addEventListener('resize',fit);
deviceView?.addEventListener('resize',fit);
deviceView?.addEventListener('scroll',fit);
textBox.addEventListener('focus',fit);
textBox.addEventListener('blur',fit);
fit();

const tools=$('#tools');
$('#help').onclick=()=>tools.showModal();
$('#leave').onclick=()=>tools.close();
for (const btn of all('[data-example]')) btn.onclick=()=>{
 tools.close();
 if(busy){tooltip('小聊正在回复，等一下再试。');return}
 if(textBox.value.trim()){tooltip('输入框里还有一条消息。');textBox.focus();return}
 send(btn.textContent)
};
start();
})();
