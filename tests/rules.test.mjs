// Правила гри без сервера: node --test tests/rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import R from '../rules.js';

const DAY = 864e5, T0 = Date.UTC(2026, 11, 29, 10), copy = x => JSON.parse(JSON.stringify(x));
const start = (x = {}) => { const s = R.newborn(); Object.assign(s, { intro: null, day: '2026-12-29', first: '2026-12-29', qs: ['power', 'mind', 'health', 'order'].map((skill, i) => ({ id: i + 1, name: 'к' + i, skill, diff: ['easy', 'mid', 'hard'][i % 3], done: false })), ...x }); return R.bring(copy(s), 'Europe/Kyiv', T0, 42); };

test('списки збігаються з малюнками', () => {
  const src = ['pixel', 'items', 'bosses', 'lang', 'taunts'].map(f => readFileSync(new URL(`../${f}.js`, import.meta.url), 'utf8')).join('\n;'), c = { document: {}, out: 0 };
  vm.runInNewContext(src + '\n;out = JSON.stringify({ hair: Object.keys(HAIR), beard: Object.keys(BEARDS), skin: SKIN.length, color: HAIRC.length, eyes: EYES.length, pet: PETC.length, pets: Object.keys(PETS), bosses: Object.keys(BOSS), taunts: Object.keys(TAUNTS), names: Object.fromEntries(Object.entries(BOSS).map(([k, b]) => [k, b.name])) })', c);
  const p = JSON.parse(c.out); for (const [k, v] of Object.entries(R.LOOKS)) assert.deepEqual(p[k], v, k);
  assert.deepEqual(R.ITEMS.filter(i => i.slot === 'pet').map(i => i.id).sort(), p.pets.sort()); assert.deepEqual(R.BOSSES.map(b => b[0]).sort(), p.bosses.sort()); assert.deepEqual(p.taunts.sort(), p.bosses);
});

test('телефон і сервер отримують однаковий результат, 400 випадкових днів', () => {
  let x = 7; const rnd = n => (x = (x * 1103515245 + 12345) & 0x7fffffff) % n, a = start(); let b = copy(a), at = T0, beat = 0, fell = 0;
  for (let d = 0; d < 400; d++) {
    const acts = [{ t: 'roll' }]; for (let i = rnd(9); i--;) { const id = 1 + rnd(5); acts.push([{ t: 'tick', id, on: !!rnd(4) }, { t: 'chest' }, { t: 'buy', key: R.ITEMS[rnd(R.ITEMS.length)].key }, { t: 'quest', id: 5, name: 'п’ятий', skill: 'mind', diff: 'hard', n: rnd(7) }, { t: 'bad', id: 9, name: 'Куріння', hp: 3 }, { t: 'badon', on: 1 }, { t: 'slip', id: 9 }, { t: 'rest', on: !rnd(9) }, { t: 'goal', s: 'mind', id: 1 + rnd(99), text: 'ц' + d }, { t: 'hitgoal', s: 'mind', id: 1 + rnd(99), on: true }, { t: 'learn', s: 'eng' }, { t: 'tick', id, on: true }, { t: 'tick', id, on: true }][rnd(13)]); }
    for (const q of acts) { at += 1000; const r = R.run(a, { ...q, at }); b = copy(b); R.run(b, { ...copy(q), at }); if (r?.beat) beat++; if (r?.fell) fell++; }
    assert.deepEqual(b, copy(a), 'день ' + d); assert.ok(a.hp >= 0 && a.hp <= R.HP && a.xp >= 0 && a.boss.hp > 0 && Object.values(a.sk).every(v => v >= 0) && a.freeze >= 0); at += DAY - at % 1000 % 7;
  }
  assert.ok(beat > 1 && a.got.length > 5, `${beat} ${a.got.length} ${fell}`);
});

test('неможливі дії відхиляються й нічого не змінюють', () => {
  const s = start({ coins: 10 }), was = JSON.stringify(s), at = T0 + 1000;
  for (const a of [null, {}, { t: 'x' }, { t: 'toString' }, { t: 'tick' }, { t: 'tick', id: 99 }, { t: 'next' }, { t: 'roll' }, { t: 'buy', key: 'pet:fox' }, { t: 'buy', key: 'head:crown' }, { t: 'buy', key: 'head:band' }, { t: 'chest' }, { t: 'quest', id: -1, name: 'a', skill: 'mind', diff: 'easy' }, { t: 'quest', id: 9, name: ' ', skill: 'mind', diff: 'easy' }, { t: 'quest', id: 9, name: 'a', skill: '__proto__', diff: 'easy' }, { t: 'quest', id: 9, name: 'a', skill: 'mind', diff: 'constructor' }, { t: 'goal', s: 'constructor', id: 1, text: 'a' }, { t: 'hitgoal', s: 'mind', id: 1 }, { t: 'slip', id: 1 }, { t: 'unslip', id: 1 }, { t: 'badon', on: 1 }, { t: 'learn', s: 'mind' }, { t: 'learn', s: 'toString' }, { t: 'forget', s: 'mind' }, { t: 'zone', tz: 'x' }, { t: 'zone', tz: 'Europe/Kyiv' }, { t: 'prefs' }]) { assert.equal(R.run(s, a && { ...a, at }), null, JSON.stringify(a)); assert.equal(JSON.stringify(s), was, JSON.stringify(a)); }
  const big = start(); for (let i = 0; i < 200; i++) R.run(big, { t: 'quest', id: 100 + i, name: 'x'.repeat(999), skill: 'mind', diff: 'easy', at }); assert.equal(big.qs.length, R.Q_ALL); assert.equal(big.qs.at(-1).name.length, 40);
});

test('день, пояс, рейтингова стеля', () => {
  const s = start(); assert.equal(s.day, '2026-12-29'); assert.equal(R.run(s, { t: 'tick', id: 1, on: true, at: Date.UTC(2026, 11, 30, 1, 59) }).xp, 2); assert.equal(R.run(s, { t: 'tick', id: 2, on: true, at: Date.UTC(2026, 11, 30, 2, 1) }), null); // 4:00 за Києвом це 2:00 UTC
  assert.equal(R.run(s, { t: 'roll', at: Date.UTC(2026, 11, 30, 2, 1) }).d, 1); assert.equal(s.streak, 1);
  assert.ok(R.run(s, { t: 'zone', tz: 'Pacific/Kiritimati', at: Date.UTC(2026, 11, 30, 3) })); assert.equal(R.run(s, { t: 'zone', tz: 'Europe/Kyiv', at: Date.UTC(2026, 11, 30, 4) }), null);
  assert.equal(R.local(Date.UTC(2026, 6, 1, 21, 5), 'Europe/Kyiv').min, 5); // літній час
});

test('відступ: зняття галочки повертає все назад', () => {
  const s = start(), pick = x => JSON.stringify([x.xp, x.coins, x.sk, x.hp, x.total, x.boss, x.rk.xp, x.rk.n]), was = pick(s); s.dare = null; s.got = R.NODES.map(x => x.id);
  R.run(s, { t: 'tick', id: 1, on: true, at: T0 }); const dared = s.dare?.done ? 1 : 0; R.run(s, { t: 'tick', id: 1, on: false, at: T0 }); if (!dared) assert.equal(pick(s), was);
});
