// Акаунт, збереження й рейтинг. Одна функція на всі адреси, бо безкоштовний Netlify дає лише два правила частоти запитів.
// Стан гравця змінюють тільки дії з rules.js: телефон надсилає їх, а не цифри.
import { randomBytes } from 'node:crypto';
import { MIN, Fail, FieldValue, band, fire, guard, hash, json, live, open, reply, who } from '../lib/fire.mjs';
import { okName } from '../lib/names.mjs';
import { KINDS, nextAt } from '../lib/notify.mjs';
import R from '../../rules.js';

const ACTS = 200, SYNCS = 500, LOG = 300, DEVICES = 10, SIZE = 7e5; // дій у пачці, пачок на день, скільки останніх дій пам’ятаємо, пристроїв, знаків у стані
const BACK = 14, BOARD = 200, FRESH = 10 * 6e4, KEEP = 60 * 864e5, REPORTS = 3; // днів на скасування видалення; рядків у рейтингу; на скільки його кешуємо; коли прибираємо тих, хто не грає; після скількох скарг ховаємо
const col = (c, id) => fire().db.collection(c).doc(id), players = id => col('players', id);
const text = (x, n) => R.str(x, n).trim(), dayOf = ms => new Date(ms).toISOString().slice(0, 10), seed = () => randomBytes(4).readInt32LE(0);
const pub = uid => hash('rank:' + uid).slice(0, 16); // у рейтингу немає справжнього id
const known = d => { if (!d.exists) throw new Fail('none', 404); const p = d.data(); if (p.del) throw new Fail('deleted', 410); return p; };
const lately = t => { if (Date.now() / 1000 - t.auth_time > 3600) throw new Fail('recent', 403); }; // важливі зміни лише одразу після входу

const rowOf = (s, uid) => ({ id: pub(uid), name: s.name, xp: s.rk.xp, sk: Object.fromEntries(Object.keys(s.sk).filter(k => s.rk.sk[k]).map(k => [k, s.rk.sk[k]])), look: s.look, eq: { head: s.eq.head, body: s.eq.body } });
const mayRank = (p, s, t) => !s.rate.on ? 'off' : !open(p) ? 'age' : !t.email_verified ? 'mail' : !okName(s.name) ? 'name' : '';

// Дії виконуються по черзі. Номер дії захищає від повтору, час не може йти назад чи забігати вперед.
function play(p, s, b) {
  const dev = String(b.dev ?? ''); if (!/^[0-9a-f]{16}$/.test(dev)) throw new Fail('dev');
  const acts = Array.isArray(b.acts) ? b.acts : [], now = Date.now(), log = JSON.parse(p.log), no = []; if (acts.length > ACTS) throw new Fail('acts');
  let [last, at] = [p.dev[dev]?.[0] ?? 0, p.at], n = 0;
  for (const a of acts) {
    if (!a || !Number.isSafeInteger(a.i) || a.i <= last || a.t === 'prefs') continue;
    last = a.i; at = Math.min(Math.max(Number.isFinite(a.at) ? a.at : now, at), now + 12e4); n++;
    if (R.run(s, { ...a, at })) log.push(JSON.stringify({ ...a, dev: dev.slice(0, 4), at }).slice(0, 300)); else no.push({ i: a.i, t: String(a.t).slice(0, 12) });
  }
  if (b.prefs) R.run(s, { t: 'prefs', v: b.prefs, at });
  p.at = Math.min(at, now); p.dev[dev] = [last, now]; p.log = JSON.stringify(log.slice(-LOG));
  p.dev = Object.fromEntries(Object.entries(p.dev).sort((a, b) => b[1][1] - a[1][1]).slice(0, DEVICES));
  return { no, n, last };
}

async function sync(req) {
  const t = await who(req), b = await json(req, 12e4), ref = players(t.uid);
  return reply(await fire().db.runTransaction(async tx => {
    const p = known(await tx.get(ref)), now = Date.now(), d = dayOf(now), use = p.use.d === d ? p.use : { d, n: 0 }; if (use.n >= SYNCS) throw new Fail('slow', 429);
    const s = JSON.parse(p.s), before = p.s, { no, n, last } = play(p, s, b); p.s = JSON.stringify(s); if (p.s.length > SIZE) throw new Fail('size', 413);
    const why = mayRank(p, s, t), row = why ? '' : JSON.stringify(rowOf(s, t.uid)), out = { state: s, rev: p.rev, last, no, now, rate: why, open: open(p) };
    if (b.later !== undefined && p.push) tx.update(col('push', t.uid), { later: b.later ? { t: text(b.later.t, 160), d: R.dayKey() } : null });
    // Відкрите сповіщення: рахуємо, які тексти повертають людей
    if (KINDS.includes(b.open) && p.push) { tx.update(col('push', t.uid), { miss: 0 }); tx.set(col('stats', 'push'), { [b.open]: { open: FieldValue.increment(1) } }, { merge: true }); }
    if (p.push && s.set.time !== JSON.parse(before).set.time) tx.update(col('push', t.uid), { next: nextAt(s, now) });
    if (!n && p.s === before) return out;
    const up = { s: p.s, at: p.at, dev: p.dev, log: p.log, rev: p.rev + 1, upd: now, use: { d, n: use.n + 1 } }; out.rev = up.rev;
    // Рейтинг пишемо окремо й не частіше ніж раз на 5 хвилин, бо записів на день обмаль
    if (row !== p.row && (!row || !p.row || now - p.rat > 3e5)) { if (row) tx.set(col('ranks', t.uid), { row, xp: s.rk.xp, id: pub(t.uid), at: now }, { merge: true }); else tx.delete(col('ranks', t.uid)); Object.assign(up, { row, rat: now }); }
    tx.update(ref, up); return out;
  }));
}

/* Акаунт */
const CODE = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // без схожих знаків
const newCode = () => { let c = ''; while (c.length < 20) for (const x of randomBytes(40)) if (x < 240 && c.length < 20) c += CODE[x % 30]; return c.match(/.{5}/g).join('-'); };
const codeId = c => hash('code:' + String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
const brief = s => ({ name: s.name, lv: R.level(s.xp).lv, xp: s.xp, streak: s.streak, total: s.total, day: s.day, look: s.look, eq: s.eq });
const blank = (s, rk) => ({ s: JSON.stringify(s), log: '[]', dev: {}, row: '', rat: 0, ...rk });

const OPS = {
  async hello(t) {
    const d = await players(t.uid).get(); if (!d.exists) return { has: false };
    const p = d.data(), s = JSON.parse(p.s); return { has: true, del: p.del ? p.del + BACK * 864e5 : 0, hero: brief(s), state: p.del ? null : s, rev: p.rev, now: Date.now(), code: !!p.code, push: !!p.push, open: open(p) };
  },
  // Новий акаунт. Герой із телефона приходить один раз, далі лише дії.
  async start(t, b) {
    const age = b.age; if (!Number.isInteger(age) || age < 5 || age > 120) throw new Fail('age');
    if (age < MIN) { const d = await players(t.uid).get(); if (!d.exists) await fire().auth.deleteUser(t.uid); throw new Fail('young', 403); }
    if (age < 13 && b.parent !== true) throw new Fail('parent', 403);
    const now = Date.now(); let s; try { s = R.bring(b.hero, b.tz, now, seed()); } catch { throw new Fail('hero'); }
    const code = newCode(), ref = players(t.uid);
    await fire().db.runTransaction(async tx => {
      if ((await tx.get(ref)).exists) throw new Fail('has', 409);
      tx.create(ref, { ...blank(s), at: now, rev: 1, made: now, upd: now, use: { d: dayOf(now), n: 0 }, age: { a: band(age), on: now }, ...(age < 13 ? { parent: now } : {}), code: codeId(code), push: false, del: 0 }); tx.create(col('codes', codeId(code)), { uid: t.uid });
    });
    return { state: s, rev: 1, now, code, open: band(age) >= 13 };
  },
  // Гравець вибрав героя з телефона замість того, що в акаунті, або почав спочатку. Старий герой лишається в копії 14 днів.
  async replace(t, b) {
    const ref = players(t.uid), now = Date.now(); let s; try { s = R.bring(b.hero, b.tz, now, seed()); } catch { throw new Fail('hero'); }
    return fire().db.runTransaction(async tx => {
      const p = known(await tx.get(ref)), d = dayOf(now), n = p.use.d === d ? p.use.r || 0 : 0; if (n >= 5) throw new Fail('slow', 429);
      tx.set(col('old', t.uid), { s: p.s, at: now }); tx.delete(col('ranks', t.uid));
      tx.update(ref, { ...blank(s), at: now, rev: p.rev + 1, upd: now, use: { d, n: p.use.d === d ? p.use.n : 0, r: n + 1 } }); return { state: s, rev: p.rev + 1, now };
    });
  },
  // Запасний код: один на акаунт, у базі лише його відбиток
  async code(t) {
    lately(t); const ref = players(t.uid), code = newCode();
    await fire().db.runTransaction(async tx => { const p = known(await tx.get(ref)); if (p.code) tx.delete(col('codes', p.code)); tx.create(col('codes', codeId(code)), { uid: t.uid }); tx.update(ref, { code: codeId(code) }); });
    return { code };
  },
  async delete(t) {
    const ref = players(t.uid), now = Date.now(); await fire().db.runTransaction(async tx => { known(await tx.get(ref)); tx.update(ref, { del: now, push: false, row: '' }); tx.delete(col('ranks', t.uid)); tx.delete(col('push', t.uid)); });
    await fire().auth.revokeRefreshTokens(t.uid); return { until: now + BACK * 864e5 };
  },
  async undelete(t) { const d = await players(t.uid).get(); if (!d.exists) throw new Fail('none', 404); await d.ref.update({ del: 0 }); const p = d.data(); return { state: JSON.parse(p.s), rev: p.rev, now: Date.now(), open: open(p) }; },
  // Усе, що ми зберігаємо про гравця
  async export(t) {
    const [d, push, old, fb] = await Promise.all([players(t.uid).get(), col('push', t.uid).get(), col('old', t.uid).get(), fire().db.collection('feedback').where('uid', '==', t.uid).get()]), p = known(d);
    return { email: t.email ?? null, created: new Date(p.made).toISOString(), ageGroup: p.age, parentConsent: p.parent ?? null, game: JSON.parse(p.s), lastActions: JSON.parse(p.log).map(x => { try { return JSON.parse(x); } catch { return x; } }), devices: Object.keys(p.dev).length, notifications: push.exists ? { devices: push.data().tokens.length, off: push.data().off, sent: push.data().sent, question: push.data().later } : null, previousHero: old.exists ? JSON.parse(old.data().s) : null, feedback: fb.docs.map(x => x.data()) };
  },
};
async function account(req) {
  const b = await json(req, 5e5);
  // Вхід за запасним кодом: єдина дія без входу. У коді близько 98 біт випадковості, підібрати його неможливо. Після використання він згорає.
  if (b.op === 'recover') {
    const id = codeId(b.code), uid = await fire().db.runTransaction(async tx => { const c = await tx.get(col('codes', id)); if (!c.exists) throw new Fail('code', 404); const { uid } = c.data(), p = await tx.get(players(uid)); if (!p.exists || p.data().code !== id) throw new Fail('code', 404); tx.delete(c.ref); tx.update(p.ref, { code: '' }); return uid; });
    await fire().auth.revokeRefreshTokens(uid); return reply({ token: await fire().auth.createCustomToken(uid) });
  }
  const t = await who(req); if (!Object.hasOwn(OPS, b.op)) throw new Fail('op'); return reply(await OPS[b.op](t, b));
}

/* Рейтинг. Таблиця збирається раз на 10 хвилин і лежить одним записом, щоб перегляд коштував одне читання. */
async function rating(req) {
  let me = null; if (req.headers.get('authorization')) { const t = await who(req), d = await players(t.uid).get(); if (d.exists && !d.data().del) { const p = d.data(), s = JSON.parse(p.s), why = mayRank(p, s, t); me = { why, id: pub(t.uid), row: why ? null : rowOf(s, t.uid) }; } }
  const { db } = fire(), ref = col('cache', 'board'), c = await ref.get(), now = Date.now(); let rows = c.exists ? JSON.parse(c.data().rows) : [];
  if (!c.exists || now - c.data().at > FRESH) {
    const q = await db.collection('ranks').orderBy('xp', 'desc').limit(BOARD).get(); rows = q.docs.map(d => d.data()).filter(r => !r.hid && now - r.at < KEEP).map(r => JSON.parse(r.row)); await ref.set({ at: now, rows: JSON.stringify(rows) });
  }
  let place = 0; if (me) { rows = rows.filter(r => r.id !== me.id); if (me.row) { rows.push({ ...me.row, me: true }); if (rows.length > BOARD) place = 1 + (await db.collection('ranks').where('xp', '>', me.row.xp).count().get()).data().count; } }
  return reply({ rows, why: me?.why ?? 'auth', place });
}

/* Скарги, відгуки, сповіщення */
async function report(req) {
  const t = await who(req), b = await json(req, 5e3), { db } = fire(), now = Date.now();
  if (b.kind === 'ai') { await db.collection('reports').add({ kind: 'ai', text: text(b.text, 1200), at: now }); return reply({ ok: true }); } // без id гравця, йому про це сказано
  if (b.kind !== 'name' || !/^[0-9a-f]{16}$/.test(b.id)) throw new Fail('body');
  const q = await db.collection('ranks').where('id', '==', b.id).limit(1).get(); if (q.empty) return reply({ ok: true }); const r = q.docs[0].ref;
  await db.runTransaction(async tx => {
    const mark = col('reports', b.id + hash(t.uid).slice(0, 16)), [d, seen] = await Promise.all([tx.get(r), tx.get(mark)]); if (seen.exists || !d.exists) return; // одна скарга від гравця
    const n = (d.data().rep || 0) + 1; tx.create(mark, { kind: 'name', id: b.id, name: JSON.parse(d.data().row).name, at: now }); tx.update(r, { rep: n, ...(n >= REPORTS ? { hid: true } : {}) });
  });
  return reply({ ok: true });
}
async function feedback(req) {
  const b = await json(req, 8e3), t = req.headers.get('authorization') ? await who(req) : null, x = { fun: /^[1-5]$/.test(b.fun) ? b.fun : '', on: ['yes', 'maybe', 'no'].includes(b.on) ? b.on : '', good: text(b.good, 600), bad: text(b.bad, 600), info: text(b.info, 200) };
  if (!x.fun && !x.on && !x.good && !x.bad) throw new Fail('empty'); await fire().db.collection('feedback').add({ ...x, uid: t?.uid ?? null, at: Date.now() }); return reply({ ok: true });
}
async function push(req) {
  const t = await who(req), b = await json(req, 6e3), ref = col('push', t.uid), now = Date.now();
  if (b.token !== undefined && !(typeof b.token === 'string' && /^[\w:-]{20,4096}$/.test(b.token))) throw new Fail('token');
  return reply(await fire().db.runTransaction(async tx => {
    const pd = await tx.get(players(t.uid)), p = known(pd), d = await tx.get(ref), x = d.exists ? d.data() : { tokens: [], off: [], sent: [], miss: 0, later: null }, s = JSON.parse(p.s);
    if (b.on === false) x.tokens = b.token ? x.tokens.filter(y => y.t !== b.token) : []; else if (b.token) x.tokens = [{ t: b.token, at: now }, ...x.tokens.filter(y => y.t !== b.token)].slice(0, 5);
    if (Array.isArray(b.off)) x.off = KINDS.filter(k => b.off.includes(k)); x.next = nextAt(s, now);
    if (x.tokens.length) tx.set(ref, x); else tx.delete(ref); if (p.push !== !!x.tokens.length) tx.update(pd.ref, { push: !!x.tokens.length });
    return { on: !!x.tokens.length, off: x.off };
  }));
}

const ROUTES = { sync, account, rating, report, feedback, push };
export default req => guard('api', async () => { const k = new URL(req.url).pathname.split('/')[2]; if (!Object.hasOwn(ROUTES, k)) throw new Fail('path', 404); if ((req.method === 'GET') !== (k === 'rating')) throw new Fail('method', 405); return ROUTES[k](req); });
export const config = { path: Object.keys(ROUTES).map(k => '/api/' + k), method: ['GET', 'POST'], rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
