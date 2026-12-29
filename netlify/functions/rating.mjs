// Рейтинг гравців. Кожен гравець має один запис, і змінити його може лише власник таємного ключа.
// Ключ живе у браузері гравця, тут зберігається тільки його відбиток. Цифри надсилає сам телефон, сервер їх не перевіряє.
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const MAX = 200, KEEP = 60 * 864e5; // гравців у тестовій версії; скільки зберігати запис, якщо гравець не заходить
const reply = (x, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } });
const num = (x, max) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0;
const word = x => typeof x === 'string' && /^[a-z0-9]{1,16}$/i.test(x) ? x : undefined;
const pick = (o, keys, f) => Object.fromEntries(keys.map(k => [k, f(o?.[k])]).filter(([, v]) => v !== undefined));
const title = x => [...String(x ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();

function clean(b) {
  const sk = b.sk && typeof b.sk === 'object' ? Object.entries(b.sk).filter(([k, x]) => /^[a-z]{2,12}$/.test(k) && num(x, 1e5)).slice(0, 40).map(([k, x]) => [k, num(x, 1e5)]) : [];
  return {
    name: title(b.name), xp: num(b.xp, 1e6), sk: Object.fromEntries(sk), eq: pick(b.eq, ['head', 'body'], word),
    look: { ...pick(b.look, ['sex', 'hair', 'beard'], word), ...pick(b.look, ['skin', 'color', 'eyes'], x => num(x, 99)) }, at: Date.now(),
  };
}

// Усі записи, крім id. Записи тих, хто давно не заходив, видаляються.
async function board(store, id) {
  const { blobs } = await store.list(), keys = blobs.map(b => b.key).filter(k => k !== id), old = Date.now() - KEEP;
  const rows = (await Promise.all(keys.map(async k => [k, await store.get(k, { type: 'json' })]))).filter(([, r]) => r);
  await Promise.all(rows.filter(([, r]) => r.at < old).map(([k]) => store.delete(k)));
  return rows.filter(([, r]) => r.at >= old).map(([, { at, ...r }]) => r);
}

export default async req => {
  const store = getStore({ name: 'rating', consistency: 'strong' });
  if (req.method === 'GET') return reply({ rows: await board(store) });
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply({ error: 'json' }, 415);
  const text = await req.text(); if (text.length > 4000) return reply({ error: 'size' }, 413);
  let b; try { b = JSON.parse(text); } catch { return reply({ error: 'json' }, 400); }
  if (!/^[0-9a-f]{32}$/.test(b?.key)) return reply({ error: 'key' }, 400);
  const id = createHash('sha256').update(b.key).digest('hex');
  if (req.method === 'DELETE') { await store.delete(id); return reply({ rows: await board(store, id) }); }
  const mine = clean(b); if (!mine.name) return reply({ error: 'name' }, 400);
  const rest = await board(store, id); if (rest.length >= MAX && !await store.get(id)) return reply({ error: 'full' }, 409);
  await store.setJSON(id, mine); const { at, ...r } = mine;
  return reply({ rows: [...rest, { ...r, me: true }] });
};

export const config = { path: '/api/rating', method: ['GET', 'POST', 'DELETE'], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
