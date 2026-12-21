/* 窗边小屋 · 离线缓存。素材变化时版本号会自动改变。 */
'use strict';

const VERSION = '21119536076f';
const CACHE = 'cottage-' + VERSION;
const FILES = ["./assets/d01.webp", "./assets/d02.webp", "./assets/d03.webp", "./assets/d04.webp", "./assets/d05.webp", "./assets/d06.webp", "./assets/d07.webp", "./assets/d08.webp", "./assets/d09.webp", "./assets/d10.webp", "./assets/d11.webp", "./assets/d12.webp", "./assets/d13.webp", "./assets/d14.webp", "./assets/d15.webp", "./assets/d16.webp", "./assets/d17.webp", "./assets/d18.webp", "./assets/d19.webp", "./assets/d20.webp", "./assets/d21.webp", "./assets/d22.webp", "./assets/d23.webp", "./assets/d24.webp", "./assets/d25.webp", "./assets/d26.webp", "./assets/d27.webp", "./assets/d28.webp", "./assets/d29.webp", "./assets/d30.webp", "./assets/d31.webp", "./assets/d32.webp", "./assets/d33.webp", "./assets/d34.webp", "./assets/d35.webp", "./assets/d36.webp", "./assets/d37.webp", "./assets/d38.webp", "./assets/d39.webp", "./assets/d40.webp", "./assets/d41.webp", "./assets/d42.webp", "./assets/d43.webp", "./assets/d44.webp", "./assets/d45.webp", "./assets/d46.webp", "./assets/d47.webp", "./assets/d48.webp", "./assets/d49.webp", "./assets/d50.webp", "./assets/d51.webp", "./assets/d52.webp", "./assets/d53.webp", "./assets/d54.webp", "./assets/d55.webp", "./assets/d56.webp", "./assets/d57.webp", "./assets/d58.webp", "./assets/d59.webp", "./assets/d60.webp", "./assets/d61.webp", "./assets/d62.webp", "./assets/d63.webp", "./assets/d64.webp", "./assets/d65.webp", "./assets/d66.webp", "./assets/d67.webp", "./assets/d68.webp", "./assets/d69.webp", "./assets/d70.webp", "./assets/d71.webp", "./assets/d72.webp", "./assets/d73.webp", "./assets/d74.webp", "./assets/d75.webp", "./assets/d76.webp", "./assets/d77.webp", "./assets/d78.webp", "./assets/d79.webp", "./assets/d80.webp", "./assets/d81.webp", "./assets/d82.webp", "./assets/d83.webp", "./assets/d84.webp", "./assets/d85.webp", "./assets/d86.webp", "./assets/d87.webp", "./assets/d88.webp", "./assets/d89.webp", "./assets/d90.webp", "./assets/d91.webp", "./assets/d92.webp", "./assets/d93.webp", "./assets/n01.webp", "./assets/n02.webp", "./assets/n03.webp", "./assets/n04.webp", "./assets/n05.webp", "./assets/n06.webp", "./assets/n07.webp", "./assets/n08.webp", "./assets/n09.webp", "./assets/n10.webp", "./assets/n11.webp", "./assets/n12.webp", "./assets/n13.webp", "./assets/n14.webp", "./assets/n15.webp", "./assets/n16.webp", "./assets/n17.webp", "./assets/n18.webp", "./assets/n19.webp", "./assets/n20.webp", "./assets/n21.webp", "./assets/n22.webp", "./assets/n23.webp", "./assets/n24.webp", "./assets/n25.webp", "./assets/n26.webp", "./assets/n27.webp", "./assets/n28.webp", "./assets/n29.webp", "./assets/n30.webp", "./assets/n31.webp", "./assets/n32.webp", "./assets/n33.webp", "./assets/n34.webp", "./assets/n35.webp", "./assets/n36.webp", "./assets/n37.webp", "./assets/n38.webp", "./assets/n39.webp", "./assets/n40.webp", "./assets/n41.webp", "./assets/n42.webp", "./assets/n43.webp", "./assets/n44.webp", "./assets/n45.webp", "./assets/n46.webp", "./assets/n47.webp", "./assets/n48.webp", "./assets/n49.webp", "./assets/n50.webp", "./assets/n51.webp", "./assets/n52.webp", "./assets/n53.webp", "./assets/n54.webp", "./assets/n55.webp", "./assets/n56.webp", "./assets/n57.webp", "./assets/n58.webp", "./assets/n59.webp", "./assets/n60.webp", "./assets/n61.webp", "./assets/n62.webp", "./assets/n63.webp", "./assets/n64.webp", "./assets/n65.webp", "./assets/n66.webp", "./assets/n67.webp", "./assets/n68.webp", "./assets/n69.webp", "./assets/n70.webp", "./assets/n71.webp", "./assets/n72.webp", "./assets/n73.webp", "./assets/n74.webp", "./assets/n75.webp", "./assets/n76.webp", "./assets/n77.webp", "./assets/n78.webp", "./assets/n79.webp", "./assets/n80.webp", "./assets/n81.webp", "./assets/n82.webp", "./assets/n83.webp", "./assets/n84.webp", "./assets/n85.webp", "./assets/n86.webp", "./assets/n87.webp", "./assets/n88.webp", "./assets/n89.webp", "./assets/n90.webp", "./assets/n91.webp", "./assets/n92.webp", "./assets/n93.webp", "./chat.js", "./home.css", "./home.js", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512-maskable.png", "./icons/icon-512.png", "./index.html", "./manifest.json", "./pwa.js", "./window.svg"];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.match('./index.html').then(hit => hit || fetch(request)));
    return;
  }
  event.respondWith(caches.match(request, {ignoreSearch: true}).then(hit => hit || fetch(request)));
});
