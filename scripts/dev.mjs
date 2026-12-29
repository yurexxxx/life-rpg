// Гра з серверною частиною на своєму комп'ютері. Потрібні запущені емулятори Firebase (див. README): node scripts/dev.mjs 4210
import http from 'node:http';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = +process.argv[2] || 4210, ROOT = fileURLToPath(new URL('..', import.meta.url)), AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099', id = process.env.GCLOUD_PROJECT ||= 'demo-rpg';
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8085';
const { BlobsServer } = await import('@netlify/blobs/server'), blobs = new BlobsServer({ directory: await mkdtemp(join(tmpdir(), 'blobs-')), token: 't' }), edge = `http://localhost:${(await blobs.start()).port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: edge, uncachedEdgeURL: edge, token: 't', siteID: 's', primaryRegion: 'us-east-2' })).toString('base64');
const api = (await import('../netlify/functions/api.mjs')).default, coach = (await import('../netlify/functions/coach.mjs')).default;
// Ті самі захисні заголовки, що й на сайті, плюс доступ до емулятора входу
const toml = await readFile(join(ROOT, 'netlify.toml'), 'utf8'), HEAD = Object.fromEntries([...toml.split('for = "/*"')[1].split('[[headers]]')[0].matchAll(/^\s+([\w-]+) = "(.*)"$/gm)].map(m => [m[1], m[2].replace('connect-src', `connect-src http://${AUTH}`).replace('frame-src', `frame-src http://${AUTH}`)]));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const config = `window.FB_CONFIG = ${JSON.stringify({ apiKey: 'local', authDomain: `${id}.firebaseapp.com`, projectId: id, messagingSenderId: '1', appId: '1:1:web:1', vapid: 'local', emulator: `http://${AUTH}` })};`;

http.createServer(async (q, r) => {
  const { pathname: p } = new URL(q.url, 'http://x'), send = (status, type, body) => { r.writeHead(status, { ...HEAD, 'content-type': type + '; charset=utf-8' }); r.end(body); };
  try {
    if (p.startsWith('/api/')) {
      const c = []; for await (const x of q) c.push(x);
      const a = await (p === '/api/coach' ? coach : api)(new Request('http://x' + q.url, { method: q.method, headers: q.headers, body: c.length ? Buffer.concat(c) : undefined }));
      r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(await a.text());
    }
    if (p === '/config.js') return send(200, TYPE['.js'], config);
    const f = normalize(join(ROOT, p === '/' ? 'index.html' : decodeURIComponent(p))); if (!f.startsWith(ROOT) || f.includes(`${sep}netlify${sep}`)) return send(404, 'text/plain', '');
    send(200, TYPE[extname(f)] || 'text/plain', await readFile(f));
  } catch (e) { if (p.startsWith('/api/')) console.error(e); send(p.startsWith('/api/') ? 500 : 404, 'text/plain', ''); }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
