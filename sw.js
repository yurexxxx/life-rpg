// Офлайн: спершу мережа (щоб оновлення приходили одразу), без неї беремо збережену копію.
const CACHE = 'life-rpg-2';
const FILES = ['./', 'style.css', 'config.js', 'pixel.js', 'items.js', 'bosses.js', 'skills.js', 'rules.js', 'lang.js', 'taunts.js', 'coach.js', 'guide.js', 'account.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = async (req, res) => { if (res.ok) (await caches.open(CACHE)).put(req, res.clone()); return res; };
self.addEventListener('fetch', e => {
  const { request: r } = e, u = new URL(r.url); if (r.method !== 'GET' || u.pathname.startsWith('/api/')) return; // акаунт і рейтинг завжди з мережі
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(x => keep(r, x))));
  else if (u.origin === location.origin) e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => keep(r, x)).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? caches.match('./') : Response.error())));
});

/* Нагадування. Текст складає сервер, тут його лише показуємо. Нове замінює попереднє, щоб вони не накопичувалися. */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json().data || {}; } catch {}
  e.waitUntil(self.registration.showNotification(d.t || 'Квести чекають', { body: d.b || '', icon: 'icons/icon-192.png', tag: 'life-rpg', data: { k: d.k || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const k = encodeURIComponent(e.notification.data?.k || '');
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? (l[0].postMessage({ open: k }), l[0].focus()) : self.clients.openWindow('./?n=' + k)));
});
