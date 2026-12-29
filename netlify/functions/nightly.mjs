// Щоночі: копія гравців поза Firebase і остаточне видалення акаунтів, які чекали 14 днів.
// Щодня копіюємо тих, хто грав за добу (7 копій), щонеділі всіх (4 копії). Відновлення: scripts/restore.mjs.
import { getStore } from '@netlify/blobs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fire, live } from '../lib/fire.mjs';

const DAY = 864e5, BACK = 14 * DAY, PAGE = 300, DAILY = 7, FULL = 4;
const copies = () => getStore({ name: 'backup', consistency: 'strong' });

export async function backup(now = Date.now(), store = copies()) {
  const { db } = fire(), day = new Date(now).toISOString().slice(0, 10), full = new Date(now).getUTCDay() === 0, from = full ? 0 : now - 26 * 36e5; let last = null, part = 0, n = 0;
  for (;;) {
    let q = db.collection('players').where('upd', '>=', from).orderBy('upd').limit(PAGE); if (last) q = q.startAfter(last);
    const { docs } = await q.get(); if (!docs.length) break; last = docs.at(-1); n += docs.length;
    await store.set(`${full ? 'full' : 'day'}/${day}/${part++}`, new Uint8Array(gzipSync(JSON.stringify(Object.fromEntries(docs.map(d => [d.id, d.data()])))))); if (docs.length < PAGE) break;
  }
  for (const [kind, keep] of [['day', DAILY], ['full', FULL]]) {
    const { blobs } = await store.list({ prefix: kind + '/' }), days = [...new Set(blobs.map(b => b.key.split('/')[1]))].sort().slice(0, -keep);
    await Promise.all(blobs.filter(b => days.includes(b.key.split('/')[1])).map(b => store.delete(b.key)));
  }
  return n;
}
// Останній запис гравця в копіях, не пізніший за day
export async function find(uid, day = '9999', store = copies()) {
  const { blobs } = await store.list(), keys = blobs.map(b => b.key).filter(k => k.split('/')[1] <= day).sort((a, b) => a.split('/')[1] < b.split('/')[1] ? 1 : -1);
  for (const k of keys) { const all = JSON.parse(gunzipSync(Buffer.from(await store.get(k, { type: 'arrayBuffer' })))); if (all[uid]) return { day: k.split('/')[1], data: all[uid] }; }
  return null;
}
export async function purge(now = Date.now()) {
  const { db, auth } = fire(), q = await db.collection('players').where('del', '>', 0).where('del', '<', now - BACK).limit(100).get();
  for (const d of q.docs) {
    const p = d.data(), fb = await db.collection('feedback').where('uid', '==', d.id).get(), b = db.batch(); if (p.code) b.delete(db.collection('codes').doc(p.code));
    for (const c of ['ranks', 'push', 'old', 'players']) b.delete(db.collection(c).doc(d.id)); fb.docs.forEach(x => b.delete(x.ref));
    await auth.deleteUser(d.id).catch(e => { if (e.code !== 'auth/user-not-found') throw e; }); await b.commit();
  }
  // Копії героїв, яких гравець замінив, теж живуть 14 днів
  const old = await db.collection('old').where('at', '<', now - BACK).limit(300).get(), b = db.batch(); old.docs.forEach(d => b.delete(d.ref)); if (old.size) await b.commit();
  return q.size;
}
export default async () => { if (!live()) return; for (const [k, f] of Object.entries({ backup, purge })) try { console.log(k, await f()); } catch (e) { console.error(k, e?.code ?? e?.name); } };
export const config = { schedule: '0 1 * * *' };
