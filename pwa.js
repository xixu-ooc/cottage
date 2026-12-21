/* 窗边小屋 · 离线保存与装到桌面 */
(() => {
 'use strict';
 const root = document.documentElement;
 const media = query => !!(window.matchMedia && matchMedia(query).matches);
 const standalone = media('(display-mode: standalone)') || media('(display-mode: minimal-ui)') || navigator.standalone === true;
 const iphone = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
 const KEY_SAVED = 'xiaoliao.cottage.web.saved';
 const KEY_CHIP = 'xiaoliao.cottage.web.chip';

 function remember(key, value) {
  try {
   if (value === undefined) return localStorage.getItem(key) === '1';
   localStorage.setItem(key, value ? '1' : '0');
   return !!value;
  } catch (err) { return false }
 }

 const style = document.createElement('style');
 style.textContent = `
 .pwaBar{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:80;display:flex;align-items:center;gap:8px;max-width:min(92vw,430px);padding:9px 10px 9px 15px;border-radius:22px;background:var(--paper,#fcfaf4);color:var(--ink,#283f39);border:1px solid var(--border,#dfdfd4);box-shadow:0 10px 30px #0f281226;font:13px/1.55 "Microsoft YaHei UI","PingFang SC",sans-serif;animation:pwaIn .28s ease-out}
 .pwaBar[hidden]{display:none}
 @keyframes pwaIn{from{transform:translate(-50%,10px);opacity:0}}
 .pwaBar span{overflow-wrap:anywhere}
 .pwaBar button{font:inherit;border-radius:14px;padding:6px 11px;border:1px solid var(--border,#dfdfd4);background:none;color:var(--green,#20695d);cursor:pointer;white-space:nowrap}
 .pwaBar button.go{background:#20695d;border-color:#20695d;color:#fffef6}
 .pwaBar button.x{padding:6px 9px;color:var(--soft,#65756f);border-color:transparent}
 #pwaTip p{font-size:13px;line-height:1.8;color:var(--soft,#65756f)}
 #pwaTip .pwaClose{margin-left:auto;padding:6px}
 `;
 document.head.append(style);

 let bar;
 function say(text, action, run, sticky) {
  if (!bar) {
   bar = document.createElement('div');
   bar.className = 'pwaBar';
   bar.setAttribute('role', 'status');
   document.body.append(bar);
  }
  bar.replaceChildren();
  const label = document.createElement('span');
  label.textContent = text;
  bar.append(label);
  if (action) {
   const button = document.createElement('button');
   button.className = 'go';
   button.textContent = action;
   button.onclick = run;
   bar.append(button);
  }
  if (sticky) {
   const close = document.createElement('button');
   close.className = 'x';
   close.setAttribute('aria-label', '关闭提示');
   close.textContent = '×';
   close.onclick = () => { bar.hidden = true; remember(KEY_CHIP, true) };
   bar.append(close);
  }
  bar.hidden = false;
  if (!sticky) setTimeout(() => { if (label.isConnected) bar.hidden = true }, 7000);
 }

 let deferred = null;

 function howto() {
  let dialog = document.querySelector('#pwaTip');
  if (!dialog) {
   dialog = document.createElement('dialog');
   dialog.id = 'pwaTip';
   dialog.setAttribute('aria-labelledby', 'pwaTipTitle');
   dialog.innerHTML = '<div class="dialogTitle"><svg><use href="#memo"/></svg><h2 id="pwaTipTitle">装到桌面</h2>'
    + '<button class="pwaClose" aria-label="关闭"><svg><use href="#closeGlyph"/></svg></button></div>'
    + '<p>在浏览器里点「分享」，再选「添加到主屏幕」。</p>'
    + '<p>之后从桌面的图标就能打开小屋，没有网络也可以。想移除时，长按图标删掉即可。</p>';
   document.body.append(dialog);
   dialog.querySelector('.pwaClose').onclick = () => dialog.close();
   dialog.onclick = event => { if (event.target === dialog) dialog.close() };
  }
  dialog.showModal();
 }

 function offer() {
  if (standalone || remember(KEY_CHIP)) return;
  say(iphone ? '装到桌面，之后不用再扫码。' : '装到桌面，之后断网也能打开。', '装到桌面', () => {
   if (!deferred) return howto();
   bar.hidden = true;
   deferred.prompt();
   Promise.resolve(deferred.userChoice).then(choice => {
    if (choice && choice.outcome === 'accepted') remember(KEY_CHIP, true);
   }).catch(() => {});
   deferred = null;
  }, true);
 }

 window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferred = event;
  offer();
 });
 window.addEventListener('appinstalled', () => {
  deferred = null;
  remember(KEY_CHIP, true);
  say('已经装到桌面，之后断网也能打开。');
 });

 if ('serviceWorker' in navigator) {
  const register = () => {
   navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'})
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
     root.dataset.offline = 'ready';
     if (remember(KEY_SAVED)) offer();
     else {
      remember(KEY_SAVED, true);
      say('小屋已存到这台设备，之后没网也能打开。');
      setTimeout(offer, 7600);
     }
    })
    .catch(() => { root.dataset.offline = 'off' });
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, {once: true});
 } else if (iphone) setTimeout(offer, 1500);
})();
