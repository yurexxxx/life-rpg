// Раз на пів години: знаходимо гравців, яким час нагадати, і надсилаємо не більше одного сповіщення.
import { getMessaging } from 'firebase-admin/messaging';
import { FieldValue, fire, live } from '../lib/fire.mjs';
import { choose, nextAt } from '../lib/notify.mjs';

const MANY = 300, DEAD = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'];
const viaFirebase = async (tokens, data) => (await getMessaging(fire().app).sendEachForMulticast({ tokens, data, webpush: { headers: { TTL: '14400', Urgency: 'normal' } } })).responses.map(r => r.success ? '' : r.error?.code || 'error');

export async function work(now = Date.now(), send = viaFirebase) {
  const { db } = fire(), q = await db.collection('push').where('next', '<=', now).orderBy('next').limit(MANY).get(), stats = {}, end = Date.now() + 2e4; let n = 0;
  const one = async d => {
    const x = d.data(), p = await db.collection('players').doc(d.id).get(); if (!p.exists || p.data().del) return d.ref.delete();
    const s = JSON.parse(p.data().s), m = choose(s, x, now), up = { next: nextAt(s, now) };
    if (m) {
      const errs = await send(x.tokens.map(t => t.t), { k: m.kind, t: m.title, b: m.body }), tokens = x.tokens.filter((_, i) => !DEAD.includes(errs[i]));
      if (tokens.length < x.tokens.length) up.tokens = tokens;
      if (errs.some(e => !e)) { n++; up.sent = [...x.sent, { k: m.kind, v: m.v, at: now }].slice(-20); up.miss = (x.miss || 0) + 1; if (m.kind === 'pet') up.later = null; (stats[m.kind] ??= {})[m.v] = (stats[m.kind][m.v] || 0) + 1; }
      if (!tokens.length) { await db.runTransaction(async t => { t.update(p.ref, { push: false }); t.delete(d.ref); }); return; }
    }
    await d.ref.update(up);
  };
  for (let i = 0; i < q.size && Date.now() < end; i += 20) await Promise.all(q.docs.slice(i, i + 20).map(d => one(d).catch(e => console.error('push', e?.code ?? e?.name))));
  if (n) await db.collection('stats').doc('push').set(Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, { sent: FieldValue.increment(Object.values(v).reduce((a, b) => a + b, 0)), text: Object.fromEntries(Object.entries(v).map(([i, c]) => [i, FieldValue.increment(c)])) }])), { merge: true });
  return n;
}
export default async () => { if (live()) await work(); };
export const config = { schedule: '*/30 * * * *' };
