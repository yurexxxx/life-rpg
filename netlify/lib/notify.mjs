// Сповіщення: кому, коли й що надіслати. Тут лише рішення, надсилає push.mjs.
// Правила: одне на день, друге лише для серії; з 22:00 до 8:00 тихо; якщо все зроблено або ввімкнено відпочинок, мовчимо;
// після 5 невідкритих поспіль одне на тиждень; після 14 днів без гри мовчимо; спокус і босів, що за ними приходять, не називаємо.
import R from '../../rules.js';
import EN from '../../lang.js';
import SK from '../../skills.js';

export const KINDS = ['pet', 'streak', 'boss', 'weekly', 'week', 'day', 'back'];
// Назви босів збігаються з pixel.js та bosses.js. Димної Пачки, Зеленого Змія й Однорукого Бандита тут немає навмисно: вони видають спокусу.
export const FOES = { sofa: 'Диван-ненажера', phone: 'Стрічка-без-кінця', sugar: 'Цукровий Барон', burger: 'Король Фастфуд', owl: 'Нічний Сич', later: 'Пан Потім', shadow: 'Тінь Сумніву' };
const EVENING = 21 * 60, FROM = 8 * 60, TO = 21 * 60 + 30, MISSES = 5, DAY = 864e5;

// Тексти: { q } найлегший квест, { foe } бос, { hp }, { n } дні або рази, { s } скіл, { ask } запитання улюбленця, { pet } його ім’я, { name } ім’я героя
export const TEXTS = {
  day: [
    ['{foe}: лишилося {hp} HP', 'Почни з «{q}», далі буде легше.', '{foe}: {hp} HP left', 'Start with “{q}”, the rest gets easier.'],
    ['Сьогодні ще є час', 'Найлегше зараз: «{q}».', 'There is still time today', 'Easiest right now: “{q}”.'],
    ['Одного квесту досить', '«{q}», і день зараховано.', 'One quest is enough', '“{q}” and the day counts.'],
    ['{foe} розслабився', 'Гарний момент для удару: «{q}».', '{foe} got lazy', 'A good moment to strike: “{q}”.'],
    ['Герой готовий', 'На дошці чекає «{q}».', 'Your hero is ready', '“{q}” is waiting on the board.'],
    ['Маленький крок', '«{q}» поміститься навіть у зайнятий вечір.', 'A small step', '“{q}” fits even a busy evening.'],
  ],
  streak: [
    ['Серія {n} ще жива', 'Найлегше зараз: «{q}».', 'Your {n} streak is still alive', 'Easiest right now: “{q}”.'],
    ['{n} поспіль', 'Один квест сьогодні, і серія росте далі: «{q}».', '{n} in a row', 'One quest today keeps it growing: “{q}”.'],
    ['До нової доби ще є час', 'Серія {n}. Вистачить одного: «{q}».', 'There is time before the new day', 'A {n} streak. One is enough: “{q}”.'],
    ['Збережімо серію', '{n} уже позаду. Сьогодні досить «{q}».', 'Let’s keep the streak', '{n} behind you. Today “{q}” is enough.'],
    ['Вечірній удар', '«{q}», і {n} перетворяться на ще один.', 'An evening strike', '“{q}” adds one more to {n}.'],
  ],
  boss: [
    ['Лишився один удар', '«{q}», і бос віддасть скриню.', 'One hit left', '“{q}” and the boss gives up the chest.'],
    ['Бос ледь стоїть', 'У нього {hp} HP. Вистачить «{q}».', 'The boss can barely stand', 'It has {hp} HP. “{q}” is enough.'],
    ['Скриня зовсім поруч', 'Бос упаде від «{q}».', 'The chest is close', 'The boss falls to “{q}”.'],
    ['{hp} HP до перемоги', 'Завершальний удар: «{q}».', '{hp} HP to victory', 'The final blow: “{q}”.'],
    ['Бос просить перерви', 'Не зараз. «{q}» його здолає.', 'The boss wants a break', 'Not now. “{q}” will beat it.'],
  ],
  weekly: [
    ['{q}: ще {n} до неділі', 'Днів лишилося саме стільки. Сьогодні гарний старт.', '{q}: {n} more by Sunday', 'There are exactly that many days left. Today is a good start.'],
    ['Тижневий квест чекає', '«{q}», ще {n} цього тижня.', 'A weekly quest is waiting', '“{q}”, {n} more this week.'],
    ['Тиждень ще можна закрити', '«{q}»: лишилося {n}.', 'You can still finish the week', '“{q}”: {n} to go.'],
    ['План на тиждень', 'Для «{q}» потрібно ще {n}, починаючи з сьогодні.', 'This week’s plan', '“{q}” needs {n} more, starting today.'],
    ['Сьогодні день для «{q}»', 'До неділі треба ще {n}.', 'Today is the day for “{q}”', '{n} more needed by Sunday.'],
  ],
  week: [
    ['Твій тиждень: {n}', 'Найсильніший скіл зараз: {s}. Глянь, як виросли інші.', 'Your week: {n}', 'Your strongest skill now: {s}. See how the others grew.'],
    ['Підсумок тижня', 'Виконано: {n}. Найсильніший скіл: {s}.', 'Week in review', 'Done: {n}. Strongest skill: {s}.'],
    ['Тиждень позаду', '{n}. Гарний час поправити план на наступний.', 'The week is done', '{n}. A good time to adjust the next one.'],
    ['{n} за тиждень', 'Скіл попереду: {s}. Який підтягнемо далі?', '{n} this week', 'Leading skill: {s}. Which one is next?'],
    ['Неділя, час підсумків', '{n} за 7 днів. Подивись свою стабільність.', 'Sunday, time to look back', '{n} in 7 days. Check your stability.'],
  ],
  back: [
    ['Герой чекає', 'Почни з одного легкого квесту: «{q}».', 'Your hero is waiting', 'Start with one easy quest: “{q}”.'],
    ['Можна просто продовжити', 'Рівні й речі на місці. Перший крок: «{q}».', 'You can just pick it up again', 'Your levels and items are safe. First step: “{q}”.'],
    ['Завеликий план?', 'Прибери зайве й залиш «{q}».', 'Was the plan too big?', 'Drop the extra and keep “{q}”.'],
    ['{pet} сидить біля дверей', 'Зазирни на хвилину, вистачить «{q}».', '{pet} is by the door', 'Drop in for a minute, “{q}” is enough.'],
    ['Новий старт', 'Сьогодні досить одного: «{q}».', 'A fresh start', 'One is enough today: “{q}”.'],
  ],
  pet: [['{pet} питає', '{ask}', '{pet} asks', '{ask}']],
};
const forms = { day: [['день', 'дні', 'днів'], ['day', 'days']], time: [['раз', 'рази', 'разів'], ['time', 'times']], quest: [['квест', 'квести', 'квестів'], ['quest', 'quests']] };
const many = (n, k, en) => `${n} ${en ? forms[k][1][n === 1 ? 0 : 1] : R.plural(n, ...forms[k][0])}`;

const slots = s => { const [h, m] = s.set.time.split(':').map(Number), t = Math.max(FROM, Math.min(TO, h * 60 + m)); return t <= EVENING - 120 ? [t, EVENING] : [t]; };
// Коли наступного разу глянути на гравця
export function nextAt(s, now) { const { min } = R.local(now, s.tz); return Math.floor(now / 6e4) * 6e4 + Math.min(...slots(s).map(t => (t - min + 1440) % 1440 || 1440)) * 6e4; }

// Що сказати зараз. s: стан гравця, x: його запис сповіщень. Повертає null або { kind, v, title, body }.
export function choose(s, x, now, rnd = Math.random) {
  if (s.set.rest || !s.set.remind) return null;
  const { min } = R.local(now, s.tz), off = x.off || [], sent = x.sent || []; if (min < FROM || min >= 22 * 60) return null;
  // Дивимося на сьогодні: якщо гра цього дня ще не відкривалася, закриваємо вчорашній день на копії
  const idle = R.daysFrom(s.day, R.local(now - 4 * 36e5, s.tz).day), en = s.set.lang === 'en'; s = structuredClone(s); if (idle > 0) R.run(s, { t: 'roll', at: now }); else R.use(s);
  const evening = min >= EVENING - 120, last = sent.at(-1), age = last ? now - last.at : Infinity, second = age < 12 * 36e5;
  if (x.miss >= MISSES && age < 7 * DAY - 36e5) return null;
  const open = R.avail().filter(q => !q.done).sort((a, b) => R.DIFF[a.diff][1] - R.DIFF[b.diff][1]), q = open[0], done = R.doneN(), ready = [];
  const add = (kind, d = {}) => { if (!off.includes(kind)) ready.push([kind, d]); };
  if (idle >= 2) { if ([2, 5, 14].includes(idle) && q && !second) add('back'); }
  else {
    const best = s.best >= 3 && s.streak >= 3 && !done && q;
    if (second) { if (best && evening && last.k !== 'streak') add('streak', { n: many(s.streak, 'day', en) }); }
    else {
      if (x.later && x.later.d < s.day) add('pet', { ask: x.later.t });
      if (q && !R.allDone()) {
        if (best && evening) add('streak', { n: many(s.streak, 'day', en) });
        const hit = open.find(m => R.dmgOf(m) >= s.boss.hp); if (hit) add('boss', { q: hit });
        const w = open.find(m => m.n && R.due(m)); if (w) add('weekly', { q: w, n: many(w.n - R.runsOf(w), 'time', en) });
      }
      const week = s.past.reduce((a, p) => a + p[0], 0) + done; if (R.wday(s.day) === 6 && min >= 17 * 60 && week > 4) add('week', { n: many(week, 'quest', en) });
      if (q && !R.allDone()) add('day');
    }
  }
  if (!ready.length) return null;
  const [kind, d] = ready[0], used = sent.filter(y => y.k === kind).slice(-3).map(y => y.v), all = TEXTS[kind], foe = FOES[s.boss.id]; let list = all.map((_, i) => i);
  if (!foe) list = list.filter(i => !all[i].join().includes('{foe}')); const rest = list.filter(i => !used.includes(i)); if (rest.length) list = rest;
  const v = list[Math.floor(rnd() * list.length)], tr = t => en ? EN[t] ?? t : t, top = R.mine().reduce((a, k) => s.sk[k] > s.sk[a] ? k : a), pet = s.eq.pet || 'chin';
  const vars = { q: tr((d.q || q)?.name ?? ''), foe: foe && tr(foe), hp: s.boss.hp, n: d.n, s: tr(SK[top].name), ask: d.ask, pet: s.pets[pet]?.name || tr(R.item('pet:' + pet).name), name: s.name };
  const fill = t => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? ''); return { kind, v, title: fill(all[v][en ? 2 : 0]), body: fill(all[v][en ? 3 : 1]) };
}
