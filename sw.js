/* El Closet App · Service Worker
   - La página y los archivos propios: primero internet (3.5 s), si no hay, la copia guardada.
   - Tipografías de Google: copia guardada tras la primera vez.
   - Firebase y todo lo demás: directo a internet, nunca se guarda aquí (datos privados). */
const CACHE = 'elcloset-202611251326';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const conTiempo = (req, ms) => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error('tiempo')), ms);
  fetch(req).then(r => { clearTimeout(t); ok(r); }, x => { clearTimeout(t); no(x); });
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin){
    const esPagina = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    if (esPagina){
      e.respondWith(conTiempo(req, 3500)
        .then(r => { if (r && r.ok){ const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); } return r; })
        .catch(() => caches.match('./index.html')));
      return;
    }
    e.respondWith(caches.match(req).then(hit => {
      const red = fetch(req).then(r => { if (r && r.ok){ const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
      return hit || red;
    }));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; }).catch(() => hit)));
  }
});
