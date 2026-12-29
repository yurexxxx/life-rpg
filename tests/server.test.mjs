// Сервер зі справжньою базою та входом Firebase, запущеними локально (див. README, «Перевірки»). Дані вигадані.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../rules.js';
import api from '../netlify/functions/api.mjs';
import { work } from '../netlify/functions/push.mjs';
import { backup, find, purge } from '../netlify/functions/nightly.mjs';
import { FOES, TEXTS, choose, nextAt } from '../netlify/lib/notify.mjs';
import { okName } from '../netlify/lib/names.mjs';
import { fire } from '../netlify/lib/fire.mjs';

const DAY = 864e5, AUTH = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:`, TZ = 'Europe/Kyiv';
const call = async (path, body, token, method = 'POST') => { const r = await api(new Request('http://x/api/' + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined })); return { status: r.status, ...(await r.json()) }; };
const auth = async (op, body) => (await fetch(`${AUTH}${op}?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
let n = 0; const tag = Date.now().toString(36);
async function person(verified = true) { const email = `p${++n}-${tag}@example.com`, password = 'test-only-pass'; let r = await auth('signUp', { email, password, returnSecureToken: true }); if (verified) { await fire().auth.updateUser(r.localId, { emailVerified: true }); r = await auth('signInWithPassword', { email, password, returnSecureToken: true }); } return { uid: r.localId, token: r.idToken, email }; }
const hero = x => { const s = R.newborn(); Object.assign(s, { intro: null, name: 'Тест', qs: ['power', 'mind', 'health'].map((skill, i) => ({ id: i + 1, name: 'Квест ' + i, skill, diff: 'hard', done: false })) }, x); return JSON.parse(JSON.stringify(s)); };
const dev = 'a'.repeat(16), begin = async (p, x, age = 20) => call('account', { op: 'start', age, tz: TZ, hero: hero(x) }, p.token);
const doc = (c, id) => fire().db.collection(c).doc(id);

test('без входу й з чужим токеном нічого не віддаємо', async () => {
  assert.equal((await call('sync', { dev, acts: [] })).status, 401);
  assert.equal((await call('sync', { dev, acts: [] }, 'x'.repeat(50))).status, 401);
  assert.equal((await call('account', { op: 'export' })).status, 401);
  const p = await person(); assert.equal((await call('sync', { dev, acts: [] }, p.token)).error, 'none');
  assert.equal((await call('account', { op: '__proto__' }, p.token)).error, 'op');
  const web = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/demo-rpg/databases/(default)/documents/players/${p.uid}`, { headers: { authorization: 'Bearer ' + p.token } }); assert.equal(web.status, 403); // напряму в базу
});

test('вік: молодшим за 12 акаунт не створюємо, у 12 потрібна згода', async () => {
  const kid = await person(); assert.equal((await begin(kid, {}, 11)).error, 'young'); await assert.rejects(fire().auth.getUser(kid.uid));
  const p = await person(); assert.equal((await begin(p, {}, 12)).error, 'parent');
  const r = await call('account', { op: 'start', age: 12, parent: true, tz: TZ, hero: hero({ rate: { on: true } }) }, p.token); assert.equal(r.status, 200); assert.equal(r.open, false);
  assert.equal((await call('rating', null, p.token, 'GET')).why, 'age');
});

test('дії рахує сервер, повтор нічого не додає, цифри підмінити не можна', async () => {
  const p = await person(), a = await begin(p), at = Date.now(), acts = [{ i: 1, t: 'tick', id: 1, on: true, at }, { i: 2, t: 'tick', id: 2, on: true, at }];
  assert.match(a.code, /^(\w{5}-){3}\w{5}$/);
  const r = await call('sync', { dev, acts }, p.token); assert.equal(r.state.xp, 20); assert.equal(r.last, 2);
  const again = await call('sync', { dev, acts }, p.token); assert.equal(again.state.xp, 20); assert.equal(again.rev, r.rev);
  const bad = await call('sync', { dev, acts: [{ i: 3, t: 'tick', id: 1, on: true, at }, { i: 4, t: 'buy', key: 'pet:phoenix', at }, { i: 5, t: 'xp', xp: 1e6 }, { i: 6, t: 'buy', key: 'head:crown', at }, { i: 7, t: 'constructor' }, { i: 8, t: 'prefs', v: {} }], state: { xp: 1e6 }, prefs: { name: 'Я', xp: 1e6, coins: 1e6, eq: { head: 'crown' }, set: {}, card: {} } }, p.token);
  assert.equal(bad.state.xp, 20); assert.ok(bad.state.coins < 100); assert.equal(bad.state.eq.head, undefined); assert.equal(bad.state.name, 'Я'); assert.deepEqual(bad.no.map(x => x.i), [3, 4, 5, 6, 7]);
});

test('годинник уперед не дає зайвих днів', async () => {
  const p = await person(); await begin(p); const r = await call('sync', { dev, acts: [1, 2, 3].map(i => ({ i, t: 'roll', at: Date.now() + i * DAY })) }, p.token);
  assert.equal(r.state.streak, 0); assert.equal(r.state.visits.length, 1); assert.equal(r.no.length, 3);
});

test('два пристрої', async () => {
  const p = await person(); await begin(p); const at = Date.now(), other = 'b'.repeat(16);
  await call('sync', { dev, acts: [{ i: 1, t: 'tick', id: 1, on: true, at }] }, p.token);
  const r = await call('sync', { dev: other, acts: [{ i: 1, t: 'tick', id: 1, on: true, at }, { i: 2, t: 'quest', id: 555, name: 'З телефона', skill: 'mind', diff: 'easy', at }] }, p.token);
  assert.equal(r.state.xp, 10); assert.equal(r.state.qs.length, 4);
  const both = await Promise.all([1, 2, 3, 4].map(i => call('sync', { dev: String(i).repeat(16), acts: [{ i: 1, t: 'tick', id: i === 4 ? 555 : 2, on: true, at }] }, p.token))); assert.ok(both.every(x => x.status === 200));
  assert.equal((await call('sync', { dev, acts: [] }, p.token)).state.xp, 22); // 10 + 10 + 2
});

test('новий день на двох пристроях рахується один раз', async () => {
  const p = await person(); await begin(p); const ref = doc('players', p.uid), s = JSON.parse((await ref.get()).data().s), at = Date.now(), y = at - DAY, iso = R.local(y, TZ).day; s.day = iso; s.first = iso; s.visits = [iso];
  await ref.update({ s: JSON.stringify(s), at: y - 1000 }); const other = 'c'.repeat(16), late = [{ i: 1, t: 'tick', id: 1, on: true, at: y }, { i: 2, t: 'roll', at }, { i: 3, t: 'tick', id: 1, on: true, at }];
  const a = await call('sync', { dev, acts: late }, p.token); assert.equal(a.state.streak, 1); assert.equal(a.state.total, 2); assert.equal(a.state.visits.length, 2);
  const b = await call('sync', { dev: other, acts: [{ i: 1, t: 'tick', id: 2, on: true, at: y }, { i: 2, t: 'roll', at }, { i: 3, t: 'tick', id: 3, on: true, at }] }, p.token); assert.equal(b.state.streak, 1); assert.equal(b.state.visits.length, 2); assert.ok(b.state.qs[2].done); assert.ok(b.no.some(x => x.t === 'roll'));
});

test('чужих даних не видно', async () => {
  const a = await person(), b = await person(); await begin(a, { name: 'Перший', bad: { on: true, list: [{ name: 'Таємна спокуса', hp: 2, lost: [] }] }, rate: { on: true } }); await begin(b, { name: 'Другий', rate: { on: true } });
  await call('sync', { dev, acts: [{ i: 1, t: 'tick', id: 1, on: true, at: Date.now() }], uid: a.uid }, b.token);
  assert.equal((await call('sync', { dev, acts: [] }, a.token)).state.xp, 0);
  await call('sync', { dev, acts: [{ i: 1, t: 'tick', id: 1, on: true, at: Date.now() }] }, a.token); await doc('cache', 'board').delete();
  const r = await call('rating', null, b.token, 'GET'), s = JSON.stringify(r); assert.ok(r.rows.some(x => x.name === 'Перший')); assert.ok(r.rows.some(x => x.me)); for (const x of ['Таємна', a.uid, a.email, 'Квест']) assert.ok(!s.includes(x));
  assert.equal((await call('account', { op: 'export' }, b.token)).email, b.email);
});

test('рейтинг: стеля на день, пошта, імена, скарги', async () => {
  const p = await person(false); await begin(p, { rate: { on: true }, xp: 50000, sk: { power: 90000 }, first: '2020-01-01' }); const s = JSON.parse((await doc('players', p.uid).get()).data().s);
  assert.equal(s.xp, 50000); assert.equal(s.rk.xp, R.BRING_XP); assert.equal(s.rk.sk.power, R.BRING_XP); // у рейтинг підроблений герой не йде
  assert.equal((await call('rating', null, p.token, 'GET')).why, 'mail');
  const q = await person(); await begin(q, { rate: { on: true }, name: 'Поганець', qs: Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: 'к' + i, skill: 'mind', diff: 'hard', done: false })) });
  const r = await call('sync', { dev, acts: Array.from({ length: 30 }, (_, i) => ({ i: i + 1, t: 'tick', id: i + 1, on: true, at: Date.now() })) }, q.token); assert.equal(r.state.xp, 300); assert.equal(r.state.rk.xp, R.XP_DAY); assert.equal(r.rate, '');
  await doc('cache', 'board').delete(); const row = (await call('rating', null, null, 'GET')).rows.find(x => x.name === 'Поганець'); assert.equal(row.xp, R.XP_DAY);
  for (let i = 0; i < 3; i++) { const z = await person(); await call('report', { kind: 'name', id: row.id }, z.token); await call('report', { kind: 'name', id: row.id }, z.token); if (i < 2) assert.ok(!(await doc('ranks', q.uid).get()).data().hid); }
  await doc('cache', 'board').delete(); assert.ok(!(await call('rating', null, null, 'GET')).rows.some(x => x.name === 'Поганець'));
  await call('sync', { dev, acts: [], prefs: { ...R.prefsOf(r.state), name: 'п1зда' } }, q.token); assert.equal((await call('rating', null, q.token, 'GET')).why, 'name');
  for (const x of ['Оля', 'Сергій', 'Херсон', 'Дмитро', 'Лис', 'Assassin', 'Пес Патрон', 'Alex', 'Любомир', 'Sasha', 'Мудрець', 'Бджілка', 'Художник', 'Хуліо', 'Страхувальник', 'Команда', 'Себастьян', 'Dickens', 'Scunthor', 'Рубль']) assert.ok(okName(x), x);
  for (const x of ['Хуй', 'х у й', 'xyй', 'FUCK', 'f.u.c.k', 'fuuuck', 'Admin', 'Адмін гри', 'підар', 'бл9дь'.replace('9', 'я'), 'N1gger']) assert.ok(!okName(x), x);
});

test('видалення, скасування, остаточне стирання, копії', async () => {
  const store = (() => { const m = new Map(); return { set: async (k, v) => m.set(k, v), get: async k => { const v = m.get(k); return v.buffer.slice(v.byteOffset, v.byteOffset + v.length); }, delete: async k => m.delete(k), list: async ({ prefix = '' } = {}) => ({ blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }), m }; })();
  const p = await person(); await begin(p, { rate: { on: true } }); await call('sync', { dev, acts: [{ i: 1, t: 'tick', id: 1, on: true, at: Date.now() }] }, p.token);
  const mon = Date.UTC(2026, 11, 28, 1); await doc('players', p.uid).update({ upd: mon - 1000 });
  for (let i = 0; i < 40; i++) { await backup(mon + i * DAY, store); } const kinds = k => new Set([...store.m.keys()].filter(x => x.startsWith(k)).map(x => x.split('/')[1])).size; assert.ok(kinds('day') <= 7); assert.equal(kinds('full'), 4);
  const got = await find(p.uid, '9999', store); assert.equal(JSON.parse(got.data.s).xp, 10);
  assert.ok((await call('account', { op: 'delete' }, p.token)).until > Date.now() + 13 * DAY); p.token = (await auth('signInWithPassword', { email: p.email, password: 'test-only-pass', returnSecureToken: true })).idToken; // видалення закриває всі входи
  assert.equal((await call('sync', { dev, acts: [] }, p.token)).error, 'deleted'); assert.ok(!(await doc('ranks', p.uid).get()).exists);
  assert.equal((await call('account', { op: 'undelete' }, p.token)).state.xp, 10); assert.equal((await call('sync', { dev, acts: [] }, p.token)).status, 200);
  await call('account', { op: 'delete' }, p.token); await purge(Date.now() + 13 * DAY); assert.ok((await doc('players', p.uid).get()).exists);
  await purge(Date.now() + 15 * DAY); for (const c of ['players', 'ranks', 'push', 'old']) assert.ok(!(await doc(c, p.uid).get()).exists, c); await assert.rejects(fire().auth.getUser(p.uid));
});

test('запасний код спрацьовує один раз, новий скасовує старий', async () => {
  const p = await person(), { code } = await begin(p), next = await call('account', { op: 'code' }, p.token); assert.notEqual(next.code, code);
  assert.equal((await call('account', { op: 'recover', code })).status, 404);
  const r = await call('account', { op: 'recover', code: ' ' + next.code.toLowerCase().replaceAll('-', ' ') }), s = await auth('signInWithCustomToken', { token: r.token, returnSecureToken: true }); assert.equal((await call('account', { op: 'hello' }, s.idToken)).has, true);
  assert.equal((await call('account', { op: 'recover', code: next.code })).status, 404); assert.equal((await call('account', { op: 'recover' })).status, 404);
});

test('заміна героя: у рейтингу лише правдоподібне, старий лишається в копії', async () => {
  const p = await person(); await begin(p, { xp: 100 }); const r = await call('account', { op: 'replace', tz: TZ, hero: hero({ xp: 5 }) }, p.token); assert.equal(r.state.xp, 5); assert.equal(JSON.parse((await doc('old', p.uid).get()).data().s).xp, 100);
  assert.equal((await call('account', { op: 'replace', tz: 'Mars/Base', hero: hero() }, p.token)).error, 'hero'); assert.equal((await call('account', { op: 'start', age: 20, tz: TZ, hero: hero() }, p.token)).error, 'has');
});

test('сповіщення: коли надсилати, а коли мовчати', () => {
  const at = Date.UTC(2026, 11, 30, 18, 0), s = R.bring(hero({ day: '2026-12-29', first: '2026-12-25', streak: 5, best: 5, set: { remind: true, time: '20:00' } }), TZ, at - DAY, 1); R.run(s, { t: 'tick', id: 1, at: at - DAY }); s.day = '2026-12-30'; s.qs.forEach(q => q.done = false); s.set.remind = true;
  const x = { sent: [], miss: 0 }, k = (st = {}, y = {}, now = at) => choose({ ...structuredClone(s), ...st }, { ...x, ...y }, now, () => 0)?.kind ?? null;
  assert.equal(nextAt(s, at), at + DAY); assert.equal(nextAt(s, at - 36e5), at); // 20:00 за Києвом це 18:00 UTC
  assert.equal(k(), 'streak'); assert.equal(k({ set: { ...s.set, rest: true } }), null); assert.equal(k({ set: { ...s.set, remind: false } }), null);
  assert.equal(k({ qs: s.qs.map(q => ({ ...q, done: true })) }), null); assert.equal(k({}, {}, at + 3 * 36e5), null); // усе зроблено; 23:00
  assert.equal(k({ streak: 0 }), 'boss' /* 40 HP, 20 знято, удар 20 */); assert.equal(k({ streak: 0, boss: { id: 'phone', hp: 80, max: 80, lap: 0 } }), 'day');
  assert.equal(k({}, { later: { t: 'Як пройшла співбесіда?', d: '2026-12-29' } }), 'pet'); assert.equal(k({}, { later: { t: 'x', d: '2026-12-30' } }), 'streak');
  assert.equal(k({}, { sent: [{ k: 'day', v: 0, at: at - 4 * 36e5 }] }), 'streak'); assert.equal(k({ streak: 1 }, { sent: [{ k: 'day', v: 0, at: at - 4 * 36e5 }] }), null);
  assert.equal(k({}, { miss: 5, sent: [{ k: 'day', v: 0, at: at - 2 * DAY }] }), null); assert.equal(k({}, { miss: 5, sent: [{ k: 'day', v: 0, at: at - 7 * DAY }] }), 'streak');
  assert.equal(k({}, { off: ['streak', 'boss'] }), 'day');
  const idle = [1, 2, 3, 4, 5, 6, 10, 14, 15, 30].filter(i => k({}, {}, at + i * DAY) === 'back'); assert.deepEqual(idle, [2, 5, 14]); assert.equal(k({}, {}, at + 20 * DAY), null);
  // босів, які видають спокусу, не називаємо; жоден текст не лишає порожніх місць
  for (const id of ['smoke', 'snake', 'slots']) { assert.ok(!FOES[id]); for (let i = 0; i < 1; i += .1) assert.doesNotMatch(JSON.stringify(choose({ ...structuredClone(s), streak: 0, boss: { id, hp: 300, max: 300, lap: 0 } }, x, at, () => i)), /Димна|Змій|Бандит/); }
  for (const lang of ['uk', 'en']) for (const [st, y, now] of [[{}, {}, at], [{ streak: 0 }, {}, at], [{ streak: 0, boss: { id: 'phone', hp: 80, max: 80, lap: 0 } }, {}, at], [{}, {}, at + 2 * DAY], [{}, { later: { t: 'Як?', d: '2026-12-29' } }, at]]) for (let i = 0; i < 1; i += .1) { const m = choose({ ...structuredClone(s), ...st, set: { ...s.set, lang } }, { ...x, ...y }, now, () => i); assert.doesNotMatch(m.title + m.body, /undefined|[{}]|«»|“”|NaN/); assert.ok(m.title.length < 60 && m.body.length < 130, m.title + m.body); }
  for (const [kind, l] of Object.entries(TEXTS)) assert.ok(kind === 'pet' || l.length >= 5);
});

test('сповіщення: надсилання', async () => {
  const p = await person(); await begin(p, { set: { remind: true, time: '20:00' } }); const token = 'tok_' + p.uid + '_'.repeat(20); assert.deepEqual((await call('push', { on: true, token }, p.token)).on, true); assert.equal((await call('push', { token: '<x>' }, p.token)).error, 'token');
  const evening = async () => (await doc('push', p.uid).get()).data().next, sent = []; await work(await evening(), async (t, d) => (sent.push([t, d]), t.map(() => ''))); const mine = sent.filter(([t]) => t.includes(token)); assert.equal(mine.length, 1); assert.ok(mine[0][1].t);
  let d = (await doc('push', p.uid).get()).data(); assert.equal(d.miss, 1); assert.equal(d.sent.length, 1);
  await call('sync', { dev, acts: [], open: mine[0][1].k }, p.token); assert.equal((await doc('push', p.uid).get()).data().miss, 0);
  await work(await evening(), async t => t.map(() => 'messaging/registration-token-not-registered')); assert.ok(!(await doc('push', p.uid).get()).exists); assert.equal((await doc('players', p.uid).get()).data().push, false);
});

test('відгук', async () => { assert.equal((await call('feedback', { fun: '5', good: 'Боси' })).ok, true); assert.equal((await call('feedback', { fun: '9' })).error, 'empty'); });
