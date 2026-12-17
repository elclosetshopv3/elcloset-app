/* El Closet App · Service Worker
   - La página de entrada: primero internet (4 s); si no hay, la copia guardada.
   - Íconos, tipografías y ayudas: copia guardada.
   - Los datos (app.bin y version.json) los guarda la propia página en "elcloset-datos", cifrados. */
const CACHE = 'elcloset-shell-3ff35b39-202612171315';
const DATOS = 'elcloset-datos';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './icon-maskable-512.png', './apple-touch-icon.png', './fonts/fonts.css', './vendor/fflate.js',
  './fonts/Figtree-var.woff2', './fonts/Gloock-400.woff2', './fonts/GreatVibes-400.woff2', './fonts/IBMPlexMono-400.woff2', './fonts/IBMPlexMono-500.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DATOS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function conTiempo(ms, p) {
  return new Promise((ok, mal) => { const t = setTimeout(() => mal(new Error('tiempo')), ms);
    p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); mal(e); }); });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const ruta = url.pathname;
  if (ruta.endsWith('/app.bin') || ruta.endsWith('/version.json')) return; // los maneja la página

  if (req.mode === 'navigate' || ruta.endsWith('/') || ruta.endsWith('/index.html')) {
    e.respondWith(
      conTiempo(4000, fetch(req, { cache: 'no-store' }))
        .then(r => { if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); } return r; })
        .catch(() => caches.match('./index.html').then(h => h || caches.match('./')))
    );
    return;
  }

  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
    return r;
  })));
});
