// Збірка сайту: копіює файли гри в dist, вписує адресу проєкту Firebase і пошту для звернень.
// FIREBASE_WEB_CONFIG: блок firebaseConfig з консолі Firebase, можна вставити як є. FIREBASE_VAPID_KEY: ключ для сповіщень. CONTACT_EMAIL: пошта на сторінці приватності.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist', env = k => (process.env[k] || '').trim(), KEYS = ['apiKey', 'authDomain', 'projectId', 'messagingSenderId', 'appId'];
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
for (const f of readdirSync('.').filter(f => f.endsWith('.js') || ['index.html', 'privacy.html', 'style.css', 'manifest.webmanifest', 'icons'].includes(f))) cpSync(f, `${OUT}/${f}`, { recursive: true });

const raw = env('FIREBASE_WEB_CONFIG'), cfg = Object.fromEntries(KEYS.map(k => [k, raw.match(new RegExp(`${k}["']?\\s*:\\s*["']([^"']+)["']`))?.[1]]).filter(x => x[1]));
if (/private_key|service_account/.test(raw)) throw new Error('У FIREBASE_WEB_CONFIG лежить службовий ключ. Йому місце лише в FIREBASE_SERVICE_ACCOUNT, інакше він потрапить на сайт.');
if (raw && KEYS.some(k => !cfg[k])) throw new Error('У FIREBASE_WEB_CONFIG бракує: ' + KEYS.filter(k => !cfg[k]).join(', '));
if (raw) { if (env('FIREBASE_VAPID_KEY')) cfg.vapid = env('FIREBASE_VAPID_KEY'); writeFileSync(`${OUT}/config.js`, `window.FB_CONFIG = ${JSON.stringify(cfg)};\n`); }
const mail = env('CONTACT_EMAIL'), page = readFileSync('privacy.html', 'utf8');
writeFileSync(`${OUT}/privacy.html`, /^[^\s<>"@]+@[^\s<>"@]+$/.test(mail) ? page.replace(/<!--contact-(\w+)-->[\s\S]*?<!--\/contact-->/g, (_, l) => `${l === 'uk' ? 'Пиши на' : 'Write to'} <a href="mailto:${mail}">${mail}</a>.`) : page);
console.log(raw ? 'Зібрано з акаунтами' : 'Зібрано без акаунтів: немає FIREBASE_WEB_CONFIG');
