// Офлайн: спершу мережа (щоб оновлення приходили одразу), без неї беремо збережену копію.
const CACHE = 'life-rpg-1';
const FILES = ['./', 'style.css', 'pixel.js', 'items.js', 'bosses.js', 'skills.js', 'lang.js', 'taunts.js', 'coach.js', 'guide.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = async (req, res) => { if (res.ok) (await caches.open(CACHE)).put(req, res.clone()); return res; };
self.addEventListener('fetch', e => {
  const { request: r } = e, u = new URL(r.url); if (r.method !== 'GET' || u.pathname.startsWith('/api/')) return; // рейтинг завжди з мережі
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(x => keep(r, x))));
  else if (u.origin === location.origin) e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => keep(r, x)).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? caches.match('./') : Response.error())));
});
