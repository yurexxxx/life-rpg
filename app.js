// Стан, екрани й правила гри. Дані живуть лише в браузері того, хто відкрив сторінку.
{
  const KEY = 'life-rpg-proto-2';
  const DIFF = { easy: ['Легкий', 2, 5], mid: ['Звичайний', 5, 10], hard: ['Важкий', 10, 20] };
  const SLOTS = { head: 'Голова', body: 'Одяг', arm: 'Зброя', shield: 'Друга рука', cape: 'Плащ', pet: 'Улюбленець', bg: 'Місце' };
  // MISS: скільки HP забирає кожен день без жодного квесту.
  const HP = 50, MISS = 5, LOW = 15;
  // Боси йдуть по колу. Після останнього коло починається знову, HP кожного більше на LAP_UP від початкового.
  // Четверте поле: бос приходить лише до тих, хто сам стежить за такою спокусою.
  const LAP_UP = .5, BOSSES = [['sofa', 40], ['phone', 80], ['sugar', 120], ['burger', 160], ['owl', 200], ['later', 250], ['smoke', 300, /(^|[^а-яіїєґ])кур(ін|ит|ю)|сигар|цигар|вейп|тютюн|нікотин|smok|cigar|vap(e|ing)|nicotin/i], ['snake', 360, /алког|(^|[^а-яіїєґ])(пиво|вин[оа]([^а-яіїєґ]|$)|горілк|випив)|alcohol|beer|\bwine/i], ['slots', 430, /азарт|казино|(^|[^а-яіїєґ])ставк|покер|gambl|casino|betting|poker/i], ['shadow', 500]];
  const bossHp = (i, lap) => Math.round(BOSSES[i][1] * (1 + LAP_UP * lap)), bossAt = id => BOSSES.findIndex(b => b[0] === id), bossOpen = i => !BOSSES[i][2] || (badOn() && S.bad.list.some(b => BOSSES[i][2].test(b.name)));
  // Слабке місце: квести цього скіла б’ють удвічі сильніше. Тінь слабка до найсильнішого скіла героя.
  const WEAK = { sofa: 'power', phone: 'mind', sugar: 'order', burger: 'health', owl: 'health', later: 'order', smoke: 'power', snake: 'social', slots: 'money' }, WEAK_X = 2;
  const weakOf = id => WEAK[id] || Object.keys(S.sk).reduce((a, k) => S.sk[k] > S.sk[a] ? k : a, 'health'), dmgOf = q => DIFF[q.diff][1] * (q.skill === weakOf(S.boss.id) ? WEAK_X : 1);
  // Лють: коли лишилася третина HP. Відпочинок: за кожен пропущений день бос відновлює REGEN від повного HP.
  const REGEN = .1, rage = () => S.boss.hp <= bossMax() / 3;
  // Щоденний виклик боса: одне завдання на день, без покарання за невиконане
  const DARE = { hit: 5, coins: 10 }, doneQ = f => S.qs.filter(q => q.done && f(q)).length;
  const DARES = {
    n: { make: () => ({ n: Math.max(2, Math.ceil(S.qs.filter(inPlan).length * .6)) }), can: d => avail().length >= d.n, v: () => doneN(), t: d => `Виконай ${d.n} ${plural(d.n, 'квест', 'квести', 'квестів')}` },
    weak: { make: () => ({ n: 1, s: weakOf(S.boss.id) }), can: d => avail().some(q => q.skill === d.s), v: d => doneQ(q => q.skill === d.s), t: d => `Виконай квест скіла «${SK[d.s].name}»` },
    hard: { make: () => ({ n: 1 }), can: () => avail().some(q => q.diff === 'hard'), v: () => doneQ(q => q.diff === 'hard'), t: () => 'Виконай важкий квест' },
    mix: { make: () => ({ n: 2 }), can: () => new Set(avail().map(q => q.skill)).size > 1, v: () => new Set(S.qs.filter(q => q.done).map(q => q.skill)).size, t: () => 'Виконай квести на 2 різні скіли' },
    one: { make: () => ({ n: 1 }), can: () => avail().length > 0, v: () => doneN(), t: () => 'Виконай хоча б один квест' },
  };
  // Виклик обирається з тих, які сьогодні ще можна виконати. Якщо потрібний квест видалили, бос придумує інший.
  function keepDare() {
    if (S.dare && (S.dare.done || DARES[S.dare.k].can(S.dare))) return;
    const all = Object.keys(DARES).map(k => ({ k, ...DARES[k].make() })).filter(d => DARES[d.k].can(d) && DARES[d.k].v(d) < d.n), main = all.filter(d => d.k !== 'one' && d.k !== S.lastDare), list = main.length ? main : all;
    S.dare = list[Math.floor(Math.random() * list.length)] || null;
  }
  // Репліка боса під ситуацію, без повтору попередньої
  let line = '';
  const taunting = () => S.set.taunts && !S.set.rest; // хто хворіє чи відпочиває, того бос не чіпає
  const speak = (id, kind) => { const x = kind === 'done' ? DONE_TAUNTS : TAUNTS[id][kind], list = Array.isArray(x[0]) ? x : [x], left = list.filter(p => p[0] !== line); return line = (left.length ? left : list)[Math.floor(Math.random() * (left.length || list.length))][0]; };
  const nowSay = () => {
    const d = doneN(), id = S.boss.id, open = S.dare && !S.dare.done, h = new Date().getHours();
    if (allDone()) return speak(id, 'done'); if (S.sad) return speak(id, 'back'); if (open && Math.random() < .35) return line = DARE_TAUNTS[S.dare.k][0];
    return speak(id, rage() ? 'low' : !d && planN() && !S.demo && (h >= 19 || h < 4) ? 'late' : 'idle');
  };
  const lapNo = () => S.boss.lap || 0, bossCoins = max => Math.round((40 + max / 4) / 5) * 5;
  const bossNext = () => { let i = bossAt(S.boss.id) + 1, lap = lapNo(); while (i < BOSSES.length && !bossOpen(i)) i++; if (i >= BOSSES.length) { i = 0; lap++; } const hp = bossHp(i, lap); return { id: BOSSES[i][0], hp, max: hp, lap }; };
  // Заморозка рятує серію за пропущений день: одна на старті, далі по одній за кожні FREEZE_DAYS днів серії.
  const FREEZE_DAYS = 7, FREEZE_MAX = 2;
  // Скіл: 1-100 XP це 1 рівень, 101-200 це 2 рівень і так далі. Кожні PART XP дають монети.
  const LV = 100, PART = 20, PART_COINS = 5;
  const lvOf = xp => Math.ceil(xp / LV), inLv = xp => xp ? (xp - 1) % LV + 1 : 0;
  // Цілі: людина пише їх сама в кожному скілі. Скриня за ціль не частіше ніж раз на GOAL_DAYS днів у скілі, щоб монети не збирали дрібними цілями.
  const GOAL_MAX = 5, GOAL_DAYS = 7, GOAL_COINS = 50;
  // Спокуси: шкідливі звички, вимкнені за замовчуванням. Забирають лише здоров’я.
  const BAD_MAX = 5, CLEAN = { hp: 2, coins: 5 };
  const BAD = [['Година в соцмережах', 2], ['Сон після опівночі', 2], ['Відкладена важлива справа', 1], ['Імпульсивна покупка', 1], ['Серіал замість справ', 1], ['Куріння', 3], ['Алкоголь', 3], ['Азартні ігри', 3]];
  // Гілка ачівок: id, попередня, картинка, назва, умова, скільки, лічильник, нагорода (монети або річ, яку не продають).
  const BRANCHES = { p: 'Шлях', b: 'Битви', m: 'Майстерність', c: 'Колекція' };
  const NODES = [
    ['go', '', 'arm:wood', 'Перший крок', 'Виконай перший квест', 1, s => s.total, 10],
    ['p1', 'go', 'arm:iron', 'Розігрів', 'Виконай 10 квестів', 10, s => s.total, 20], ['p2', 'p1', 'body:robe', 'Тиждень сили', 'Тримай серію 7 днів', 7, s => s.best, 'body:robe'], ['p3', 'p2', 'arm:flame', 'Полум’яний шлях', 'Виконай 60 квестів', 60, s => s.total, 'arm:flame'], ['p4', 'p3', 'shield:sun', 'Залізна звичка', 'Тримай серію 30 днів', 30, s => s.best, 200], ['p5', 'p4', 'cape:pack', 'П’ятсот справ', 'Виконай 500 квестів', 500, s => s.total, 400], ['p6', 'p5', 'head:laurel', 'Сто днів', 'Тримай серію 100 днів', 100, s => s.best, 'head:laurel'],
    ['b1', 'go', 'boss:sofa', 'Геть із дивана', 'Переможи першого боса', 1, s => s.kills, 'cape:stars'], ['b2', 'b1', 'shield:silver', 'Без пропусків', 'Закрий усі квести за день', 1, s => s.perfect, 'shield:silver'], ['b3', 'b2', 'boss:burger', 'Мисливець', 'Переможи 5 босів', 5, s => s.kills, 100], ['b4', 'b3', 'boss:shadow', 'Світло проти тіні', 'Переможи фінального боса', 1, s => s.boss.lap || 0, 'pet:shade'], ['b5', 'b4', 'boss:owl', 'Друге коло', 'Пройди два кола босів', 2, s => s.boss.lap || 0, 400], ['b6', 'b5', 'boss:snake', 'Гроза босів', 'Переможи 50 босів', 50, s => s.kills, 1000],
    ['m1', 'go', 'shield:tome', 'Учень', 'Підніми скіл до 3 рівня', 3, s => topSkill(s), 50], ['m2', 'm1', 'head:crown', 'Коронація', 'Досягни 10 рівня', 10, s => level(s.xp).lv, 'head:crown'], ['m3', 'm2', 'pet:dragon', 'Різнобічність', 'Розвивай 3 додаткові скіли', 3, s => Object.keys(s.sk).filter(k => !SK[k].base).length, 'pet:dragon'], ['m4', 'm3', 'bg:peaks', 'Вершина', 'Підніми скіл до 10 рівня', 10, s => topSkill(s), 'bg:peaks'], ['m5', 'm4', 'arm:staff', 'Слово тримаю', 'Досягни 5 своїх цілей', 5, s => Object.values(s.goals).flat().filter(g => g.done).length, 300], ['m6', 'm5', 'arm:master', 'Гармонія', 'Підніми всі базові скіли до 10 рівня', 10, s => Math.min(...Object.keys(SK).filter(k => SK[k].base).map(k => lvOf(s.sk[k] || 0))), 'arm:master'],
    ['c1', 'go', 'head:straw', 'Обновка', 'Здобудь 3 речі', 3, s => bought(s), 20], ['c2', 'c1', 'body:kimono', 'Модний герой', 'Здобудь 10 речей', 10, s => bought(s), 100], ['c3', 'c2', 'pet:kitten', 'Дружна компанія', 'Збери 4 улюбленців', 4, s => petsOf(s), 150], ['c4', 'c3', 'body:pirate', 'Гардероб', 'Здобудь 25 речей', 25, s => bought(s), 300], ['c5', 'c4', 'pet:penguin', 'Зоопарк', 'Збери 8 улюбленців', 8, s => petsOf(s), 400], ['c6', 'c5', 'bg:vault', 'Легендарний скарб', 'Здобудь легендарну річ', 1, s => s.own.filter(k => rar(item(k)?.price || 0) === 3).length, 'bg:vault'],
  ].map(([id, from, icon, name, t, n, v, prize]) => ({ id, from, icon, name, t, n, v, prize })), node = id => NODES.find(x => x.id === id);
  const topSkill = s => Math.max(0, ...Object.values(s.sk).map(lvOf)), bought = s => s.own.filter(k => item(k)?.price > 0).length, petsOf = s => s.own.filter(k => k.startsWith('pet:')).length;
  // price: за монети. Перші три речі дешеві навмисно, щоб новачок швидко купив щось своє. Рядок замість ціни: ачівка, яка дає річ, вона ніколи не продається.
  const ITEMS = [
    ['band', 'head', 'Пов’язка мандрівника', 0], ['hood', 'head', 'Каптур розвідника', 80], ['wreath', 'head', 'Вінок зі стрічками', 300], ['helmet', 'head', 'Залізний шолом', 400], ['wizard', 'head', 'Капелюх мага', 520], ['crown', 'head', 'Корона', 'm2'],
    ['linen', 'body', 'Лляна сорочка', 0], ['leather', 'body', 'Шкіряний жилет', 90], ['vyshyvanka', 'body', 'Вишиванка', 500], ['knight', 'body', 'Лицарські лати', 750], ['robe', 'body', 'Мантія мага', 'p2'],
    ['wood', 'arm', 'Дерев’яний меч', 0], ['iron', 'arm', 'Залізний меч', 220], ['sabre', 'arm', 'Козацька шабля', 450], ['staff', 'arm', 'Посох вітру', 480], ['flame', 'arm', 'Полум’яний меч', 'p3'],
    ['round', 'shield', 'Дерев’яний щит', 60], ['tome', 'shield', 'Книга знань', 250], ['knight', 'shield', 'Лицарський щит', 420], ['silver', 'shield', 'Срібний щит', 'b2'],
    ['red', 'cape', 'Червоний плащ', 350], ['stars', 'cape', 'Зоряний плащ', 'b1'],
    ['chin', 'pet', 'Шиншила', 0], ['slime', 'pet', 'Слизько', 320], ['fox', 'pet', 'Лисеня', 600], ['dragon', 'pet', 'Дракончик', 'm3'],
    ['meadow', 'bg', 'Галявина', 0], ['tavern', 'bg', 'Таверна', 380], ['castle', 'bg', 'Замок уночі', 650], ['peaks', 'bg', 'Снігові вершини', 'm4'],
    // Друга колекція, малюнки в items.js. wear: прикраси для улюбленців, одна купівля на всіх.
    ['straw', 'head', 'Солом’яний бриль', 60], ['cat', 'head', 'Котячі вушка', 240], ['phones', 'head', 'Навушники', 340], ['pirate', 'head', 'Капелюх пірата', 680], ['viking', 'head', 'Шолом вікінга', 950], ['astro', 'head', 'Шолом космонавта', 2200], ['halo', 'head', 'Німб', 3000], ['blaze', 'head', 'Вогняна корона', 4000],
    ['stripes', 'body', 'Смугаста футболка', 70], ['hoodie', 'body', 'Худі', 260], ['kimono', 'body', 'Кімоно', 900], ['pirate', 'body', 'Піратський камзол', 1100], ['space', 'body', 'Скафандр', 2400], ['drake', 'body', 'Драконячі лати', 4500],
    ['pan', 'arm', 'Сковорідка з яєчнею', 140], ['axe', 'arm', 'Сокира вікінга', 620], ['wand', 'arm', 'Зоряна паличка', 780], ['trident', 'arm', 'Золотий тризуб', 1200], ['ice', 'arm', 'Крижаний меч', 1700], ['laser', 'arm', 'Світловий меч', 2800],
    ['lantern', 'shield', 'Ліхтар', 180], ['pizza', 'shield', 'Щит-піца', 480], ['sun', 'shield', 'Сонячний щит', 1500], ['orb', 'shield', 'Кришталева куля', 2300],
    ['green', 'cape', 'Лісовий плащ', 160], ['pack', 'cape', 'Похідний рюкзак', 280], ['fly', 'cape', 'Крила метелика', 2000], ['angel', 'cape', 'Крила ангела', 3400], ['drake', 'cape', 'Крила дракона', 5000],
    ['kitten', 'pet', 'Котик', 240], ['pup', 'pet', 'Цуценя', 280], ['frog', 'pet', 'Жабка', 360], ['owl', 'pet', 'Сова', 520], ['raccoon', 'pet', 'Єнот', 750], ['penguin', 'pet', 'Пінгвін', 880], ['ghost', 'pet', 'Привид', 1400], ['robot', 'pet', 'Робот', 2000], ['unicorn', 'pet', 'Єдиноріг', 3000], ['phoenix', 'pet', 'Фенікс', 5000],
    ['beach', 'bg', 'Пляж', 450], ['city', 'bg', 'Неонове місто', 1300], ['sea', 'bg', 'Підводний світ', 1900], ['space', 'bg', 'Космос', 3800],
    ['scarf', 'wear', 'Шарфик', 0], ['bow', 'wear', 'Бантик', 0], ['bell', 'wear', 'Нашийник із дзвіночком', 60], ['party', 'wear', 'Святковий ковпак', 90], ['flowers', 'wear', 'Віночок', 180], ['shades', 'wear', 'Темні окуляри', 260], ['cloak', 'wear', 'Плащик героя', 480], ['tophat', 'wear', 'Циліндр', 650], ['crown', 'wear', 'Маленька корона', 1400], ['sparkle', 'wear', 'Зоряне сяйво', 2600],
    // Трофеї за останні ачівки, малюнки в bosses.js
    ['laurel', 'head', 'Рогатий вінець', 'p6'], ['shade', 'pet', 'Приручена Тінь', 'b4'], ['master', 'arm', 'Меч майстра', 'm6'], ['vault', 'bg', 'Скарбниця', 'c6'],
  ].map(([id, slot, name, how]) => ({ key: slot + ':' + id, id, slot, name, price: typeof how === 'string' ? null : how, ach: typeof how === 'string' ? node(how) : null }));
  // Рідкість залежить від ціни. Боси дають лише звичайні й рідкісні речі, щоб дорогі лишалися метою.
  const RARE = ['Звичайна', 'Рідкісна', 'Епічна', 'Легендарна'], DROP = 1000, rar = p => p < 300 ? 0 : p < DROP ? 1 : p < 2500 ? 2 : 3;
  const shop = slot => ITEMS.filter(i => i.slot === slot).sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  const item = k => ITEMS.find(i => i.key === k);

  // Скільки XP треба від рівня l до наступного. Старт швидкий, далі крива крутішає: 10 рівень це 600 XP, 20-й 3610, 40-й 24830.
  const need = l => 10 + 5 * l + l * l;
  const level = (xp, f = need) => { let lv = 1; while (xp >= f(lv)) xp -= f(lv++); return { lv, cur: xp, max: f(lv) }; };
  const rank = l => l < 5 ? 'Новачок' : l < 10 ? 'Шукач' : l < 20 ? 'Мандрівник' : l < 40 ? 'Майстер' : 'Легенда';

  // Справжня гра йде за датами, новий день починається о 4:00. Приклад (demo) гортає дні кнопкою.
  const dayKey = () => { const d = new Date(Date.now() - 4 * 36e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  const daysFrom = (a, b) => { const n = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; return n(b) - n(a); };

  // Розклад квесту: days це дні тижня (0 понеділок), n це скільки разів на тиждень, без обох квест щоденний.
  // runs: дні, коли квест виконано. Тиждень починається в понеділок. Поки новий день не почався, діє день гри S.day.
  const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'], now = () => S.day || dayKey(), wday = d => (daysFrom('1970-01-01', d) + 3) % 7;
  const shift = (d, i) => new Date((daysFrom('1970-01-01', d) + i) * 864e5).toISOString().slice(0, 10);
  const runsOf = (m, d = now()) => { const a = shift(d, -wday(d)); return (m.runs || []).filter(x => x >= a && x < d).length; };
  // Тижневий квест стає обов’язковим, коли днів до неділі лишилося рівно стільки, скільки ще треба виконань
  const due = (m, d = now()) => m.n ? m.n > runsOf(m, d) && m.n - runsOf(m, d) >= 7 - wday(d) : !m.days || m.days.includes(wday(d));
  const met = m => m.n && !m.done && runsOf(m) >= m.n, weekly = m => m.n && !due(m), today = m => !m.n && m.done || due(m);
  const inPlan = m => m.done || due(m), planN = () => S.qs.filter(inPlan).length, avail = () => S.qs.filter(m => (today(m) || weekly(m)) && !met(m)), allDone = () => doneN() > 0 && doneN() === planN();
  const whenText = m => m.days ? m.days.map(i => WD[i]).join(', ') : '';

  // fresh: приклад із 7 рівнем. newborn: чистий старт із першим запуском (intro).
  const fresh = () => ({
    demo: true, intro: null, day: '', first: '', visits: [], fb: { fun: '', on: '', good: '', bad: '', sent: 0 },
    v: 4, tab: 'today', xp: 312, topLv: 7, hp: 42, coins: 95, streak: 6, freeze: 1, total: 53, best: 6, perfect: 0, kills: 0, got: ['go', 'p1', 'm1'], paid: false, sad: false,
    boss: { id: 'sofa', hp: 22, max: 40, lap: 0 }, chests: [], dare: null, lastDare: '', bad: { on: false, list: [] },
    sk: { health: 735, power: 531, mind: 457, order: 612, social: 348, money: 219, eng: 262 }, gone: {},
    past: [[4, 5], [3, 5], [4, 5], [4, 5], [3, 5], [4, 5]],
    qs: [['Тренування', 'power', 'hard'], ['Англійська, 20 хвилин', 'eng', 'mid'], ['Випити 2 літри води', 'health', 'easy'], ['Прочитати 10 сторінок', 'mind', 'mid'], ['Записати витрати за день', 'money', 'easy']].map(([name, skill, diff], i) => ({ id: i + 1, name, skill, diff, done: false, ...(i ? {} : { n: 3 }) })),
    own: ITEMS.filter(i => i.price === 0).map(i => i.key), eq: { head: 'band', body: 'linen', arm: 'wood', pet: 'chin', bg: 'meadow' }, look: { hair: 'short', color: 0, skin: 0, eyes: 0, sex: 'm', beard: 'none' }, name: '', pets: {},
    set: { theme: 'auto', lang: 'uk', motion: true, sound: false, taunts: true, rest: false, remind: false, time: '20:00' },
    slot: 'head', card: { title: 'Мої рівні скілів', lv: {}, pick: ['eng', 'mind', 'power', 'health', 'order', 'money'] }, tried: {}, rate: { on: false, key: '' }, coach: { ok: 0, key: '', log: [], seen: '', asked: 0, later: null, last: null, unread: 0 },
    goals: { eng: [{ id: 1, t: 'Вивчити 300 слів', done: '2026-12-14', paid: 1 }, { id: 2, t: 'Просто розповісти про себе', done: '', paid: 0 }], power: [{ id: 1, t: '10 віджимань поспіль', done: '', paid: 0 }] }, goalPaid: {},
  });

  const OWN_MAX = 2, Q_MAX = 5;
  const newborn = () => ({ ...fresh(), demo: false, intro: { step: 0, skills: [], quests: null }, day: dayKey(), first: dayKey(), visits: [dayKey()], xp: 0, topLv: 1, hp: HP, coins: 0, streak: 0, best: 0, total: 0, got: [], boss: { id: 'sofa', hp: bossHp(0, 0), max: bossHp(0, 0), lap: 0 }, sk: Object.fromEntries(Object.keys(SK).filter(k => SK[k].base).map(k => [k, 0])), past: [], qs: [], goals: {}, goalPaid: {} });

  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const plural = (n, a, b, c) => { n = Math.abs(n); const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  let S = newborn(), tryOn = null, sheet = null, gifts = [], hit = 0, T = 0, timer, full = false, editLv = false, style = '', group = 'lang', log = '', speech = '';

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const still = () => calm.matches || !S.set.motion, petLook = id => S.pets[id] || {};
  const bossMax = () => S.boss.max || 100; // старі збереження без max мали 100
  const doneN = () => S.qs.filter(m => m.done).length;
  const mood = () => { const d = doneN(); return hit || allDone() ? 'happy' : S.hp <= 10 || (!d && S.sad) ? 'sad' : 'ok'; };
  const mine = () => Object.keys(S.sk), extra = () => mine().filter(k => !SK[k].base), slv = k => lvOf(S.sk[k]);
  const goalsOf = k => S.goals[k] || [], active = k => goalsOf(k).filter(g => !g.done);
  const badOn = () => S.bad.on && S.bad.list.length > 0, slips = () => S.bad.list.reduce((a, b) => a + b.lost.length, 0);
  const stable = () => { const all = [...S.past, [doneN(), planN()]], p = all.reduce((a, x) => a + x[1], 0); return p ? Math.round(all.reduce((a, x) => a + x[0], 0) / p * 100) : 0; };

  /* Дрібні частини */
  const bar = (v, c, label, cls = '') => `<span class="bar ${cls}" role="img" aria-label="${label}"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${c}"></i></span>`;
  const skbar = k => bar(inLv(S.sk[k]) / LV * 100, SK[k].color, `${inLv(S.sk[k])} зі ${LV} XP`, 'five');
  const badge = k => `<span class="badge" style="--c:${SK[k].color}">${SK[k].code ? `<b>${SK[k].code}</b>` : IC[k]}</span>`;
  const chip = (i, t, v) => `<div class="chip"><span class="sr">${t}</span>${i}<b>${v}</b></div>`;
  const coins = () => S.coins < 0 ? `−${-S.coins}` : S.coins, days = n => `${n} ${plural(n, 'день', 'дні', 'днів')}`;
  const sc = kind => `<canvas class="sc" data-sc="${kind}"></canvas>`;
  const pic = (slot, id) => `<canvas class="art" data-art="${slot},${id}"></canvas>`;
  const reward = d => `<span class="gain">+${DIFF[d][1]} XP ${COIN}${DIFF[d][2]}</span>`;

  const gear = `<button class="gear px" id="gear" data-a="settings" aria-label="Налаштування">${IC.gear}</button>`;
  // Рядок-перемикач і вибір з кількох варіантів для налаштувань та зовнішності
  const flip = (k, name, desc) => `<button class="flip px" id="f-${k}" role="switch" aria-checked="${S.set[k]}" data-a="flip" data-v="${k}"><span><b>${name}</b>${desc}</span><i class="px"></i></button>`;
  const choice = (name, list, cur, act, key) => `<div class="choice" role="group" aria-label="${name}">${list.map(([v, n]) => `<button class="px" id="${key}-${v}" data-a="${act}" data-v="${key},${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div>`;
  const swatch = (n, list, cur, act, key, order) => `<h3>${n}</h3><div class="sw">${(order || list.map((_, i) => i)).map((i, j) => `<button class="px" id="${key}${i}" data-a="${act}" data-v="${key},${i}" aria-pressed="${cur === i}" aria-label="${n} ${j + 1}" style="background:${list[i]}"></button>`).join('')}</div>`;
  const looks = (list, cur, act, key, art) => `<div class="grid ${list.length > 3 ? 'four' : 'three'}">${list.map(([v, n, show]) => `<button class="tile px" id="${key}-${v}" data-a="${act}" data-v="${key},${v}" aria-pressed="${cur === v}" ${show ? '' : `aria-label="${n}"`}>${pic(art, v)}${show ? `<b>${n}</b>` : ''}</button>`).join('')}</div>`;
  const NATURAL = { chin: '#a9a6c4', slime: '#4cc98a', fox: '#ef7f35', dragon: '#2fb5b0', kitten: '#8389a8', pup: '#f0bf80', frog: '#5cbf4a', owl: '#8a5a3c', raccoon: '#8f8ba3', penguin: '#34406b', ghost: '#e4dcfb', robot: '#a9b8d9', unicorn: '#ff8fc0', phoenix: '#f2542d', shade: '#6a55b8' };

  /* Вебдодаток: встановлення на телефон. У рамці Claude цих можливостей немає. */
  const WEB = window.top === window, IOS = /iPhone|iPad/.test(navigator.userAgent), standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let installer;
  const installUI = () => !WEB || standalone() ? '' : installer ? `<button class="ghost px" id="inst" data-a="install">${IC.plus}Встановити на телефон</button>` : IOS ? '<p class="lead tight">Щоб грати як у додатку: натисни в Safari «Поділитися», потім «На початковий екран». Зроби це до створення героя.</p>' : '';

  // Відгук: просимо після 3 днів гри й ще раз після 7
  const askFb = () => !S.demo && [3, 7].some(n => S.visits.length >= n && S.fb.sent < n);
  const fbText = () => [
    'Відгук про RPG звичок', S.fb.fun && `Цікаво грати: ${S.fb.fun} з 5`, S.fb.on && `Хочу грати далі: ${{ yes: 'так', maybe: 'не знаю', no: 'ні' }[S.fb.on]}`, S.fb.good.trim() && `Сподобалося: ${S.fb.good.trim()}`, S.fb.bad.trim() && `Заважало: ${S.fb.bad.trim()}`,
    S.demo ? 'Приклад із 7 рівнем' : `Рівень ${level(S.xp).lv}, днів у грі: ${S.visits.length} з ${daysFrom(S.first, dayKey()) + 1}, квестів: ${S.total}, серія: ${S.streak}`,
    `Пристрій: ${navigator.userAgent.match(/iPhone|iPad|Android|Windows|Mac/)?.[0] || 'інший'}, ${innerWidth}×${innerHeight}${standalone() ? ', встановлено' : ''}`,
  ].filter(Boolean).join('\n');

  // Поля зовнішності героя: коротко на першому запуску, повністю на екрані «Герой»
  const heroForm = short => { const L = S.look; return `<label for="hn">Ім’я героя</label><input class="px" id="hn" maxlength="16" value="${esc(S.name)}" placeholder="Як тебе звати у грі" autocomplete="off">
        <button class="ghost px" id="rnd" data-a="random">${IC.dice}Випадковий вигляд</button>
        <h3>Стать</h3>${choice('Стать', [['m', 'Чоловіча'], ['f', 'Жіноча']], L.sex, 'look', 'sex')}
        ${swatch('Відтінок шкіри', SKIN, L.skin, 'look', 'skin', SKIN_ORDER)}
        <h3>Зачіска</h3>${looks(Object.keys(HAIR).map((h, i) => [h, `Зачіска ${i + 1}`]), L.hair, 'look', 'hair', 'hair')}${short ? '' : '<p class="lead tight">Шолом або каптур сховає зачіску.</p>'}
        ${swatch('Колір волосся', HAIRC, L.color, 'look', 'color')}${short ? '<p class="lead tight">Бороду, очі й улюбленця зміниш пізніше на екрані «Герой».</p>' : `
        <h3>Борода й вуса</h3>${looks([['none', 'Без бороди', 1], ['mous', 'Вуса', 1], ['full', 'Борода', 1]], L.beard, 'look', 'beard', 'beard')}
        ${swatch('Колір очей', EYES, L.eyes, 'look', 'eyes')}`}`; };
  const capText = () => [S.name, S.eq.pet && petLook(S.eq.pet).name].filter(Boolean).join(' + ');
  const cap = () => { const t = capText(); return `<span class="cap" ${t ? '' : 'hidden'}>${esc(t)}</span>`; };

  /* Улюбленець-коуч. ok: 0 ще не питали, 1 відповідає ШІ, 2 лише готові поради з coach.js. log живе тільки на пристрої. */
  const LOG_MAX = 40, TALK = '/api/coach', ONLINE = WEB && location.protocol.startsWith('http');
  const ASKS = { how: 'Як мої скіли?', quest: 'Порадь квест', hobby: 'Порадь хобі', tired: 'Сьогодні мало сил' };
  const WHY = { limit: 'На сьогодні повідомлення до ШІ закінчилися.', budget: 'Запас ШІ на цей місяць вичерпано.', today: 'Запас ШІ на сьогодні вичерпано, завтра він оновиться.', paused: 'Сьогодні було кілька запитів не про гру, тому ШІ повернеться завтра.', busy: 'Забагато повідомлень поспіль. Зачекай хвилину.', net: 'ШІ зараз недоступний.' };
  const HARD = /суїцид|самогуб|покінчити (з|із) (собою|життям)|не хочу жити|вбити себе|нашкодити собі|suicid|kill myself|hurt myself|self.?harm/i;
  let waiting = false;
  const petId = () => S.eq.pet || 'chin', petKind = () => tr(item('pet:' + petId()).name), petName = () => petLook(petId()).name || petKind(), aiOn = () => ONLINE && S.coach.ok === 1;
  const facts = () => {
    const C = S.coach, d = now(), sk = mine().map(id => ({ id, name: tr(SK[id].name), lv: slv(id), xp: S.sk[id], quests: S.qs.filter(q => q.skill === id).length, ideas: SK[id].ideas })), by = [...sk].sort((a, b) => b.xp - a.xp || b.quests - a.quests), p = S.past.reduce((a, x) => a + x[1], 0);
    const easy = S.qs.filter(m => today(m) && !m.done && !met(m)).sort((a, b) => DIFF[a.diff][1] - DIFF[b.diff][1])[0];
    return { en: S.set.lang === 'en', now: d, sk, strong: by[0].xp ? by[0] : null, weak: by.at(-1), have: S.qs.map(q => q.name), plan: S.qs.length, stable: p ? Math.round(S.past.reduce((a, x) => a + x[0], 0) / p * 100) : null, streak: S.streak, sad: S.sad, rest: S.set.rest, asked: C.asked,
      goals: mine().flatMap(k => active(k).map(g => ({ s: k, t: tr(g.t) }))), easy: easy && tr(easy.name), later: C.later && C.later.d < d ? C.later.t : '', added: C.last && C.last.d < d && S.qs.some(q => q.name === C.last.n) ? tr(C.last.n) : '' };
  };
  const put = (C, r, m) => { C.log = [...C.log, { id: (C.log.at(-1)?.id || 0) + 1, r, ...m }].slice(-LOG_MAX); };
  // Раз на день улюбленець вітається першим
  const greet = () => { const C = S.coach, d = now(); if (C.seen === d) return; put(C, 'p', { t: COACH.hello(facts()) }); C.seen = d; if (C.later?.d < d) C.later = null; };
  const petbar = () => { const C = S.coach, hi = !C.unread && C.seen !== now(); return `<button class="petbar px ${hi || C.unread ? 'hi' : ''}" id="pb" data-a="coach">${pic('pet', petId())}<span><b data-raw>${esc(petName())}</b><span ${hi ? 'data-raw' : ''}>${hi ? esc(COACH.hello(facts())) : C.unread ? 'Відповідь уже чекає на тебе' : 'Поговорити й отримати пораду'}</span></span>${IC.chat}</button>`; };
  const perWeek = q => q.n ? `${q.n} ${plural(q.n, 'раз', 'рази', 'разів')} на тиждень` : whenText(q);
  const aiFlip = () => ONLINE ? `<button class="flip px" id="f-ai" role="switch" aria-checked="${S.coach.ok === 1}" data-a="coachai" data-v="${S.coach.ok === 1 ? 2 : 1}"><span><b>Відповіді ШІ</b>Улюбленцю відповідає Claude від Anthropic. Туди йдуть повідомлення, ім’я улюбленця, рівні, квести, цілі й серія</span><i class="px"></i></button>` : '';
  const bubble = m => `<li class="${m.r === 'u' ? 'me' : 'it'}"><p class="px" data-raw>${esc(m.t)}</p>${(m.q || []).map((q, i) => { const on = S.qs.some(x => x.name === q.name), ok = S.sk[q.skill] != null; return `<button class="give px" id="cq${m.id}-${i}" data-a="coachq" data-v="${m.id},${i}" style="--c:${SK[q.skill].color}" ${on || !ok ? 'disabled' : ''} aria-label="Додати квест: ${esc(q.name)}">${badge(q.skill)}<span><b>${esc(q.name)}</b><span class="meta">${reward(q.diff)}${q.n || q.days ? `<span>${perWeek(q)}</span>` : ''}</span></span>${on ? IC.check : IC.plus}</button>`; }).join('')}${(m.h || []).map((h, i) => { const on = S.sk[h.skill] != null; return `<button class="give px" id="ch${m.id}-${i}" data-a="coachh" data-v="${h.skill}" ${on ? 'disabled' : ''}>${badge(h.skill)}<span><b>${SK[h.skill].name}</b>${on ? '<span>Уже розвиваєш</span>' : `<span data-raw>${esc(h.why)}</span>`}</span>${on ? IC.check : IC.plus}</button>`; }).join('')}${m.why ? `<small>${WHY[m.why]}</small>` : ''}</li>`;
  async function ask(text, kind) {
    text = text.trim().slice(0, 400); if (!text || waiting) return;
    const C = S.coach, log = C.log.filter(m => !m.why && !m.off).slice(-12).map(({ r, t }) => ({ r, t })), local = () => COACH[kind](facts());
    put(C, 'u', { t: text }); if (kind === 'hobby') C.asked++; if (sheet?.k === 'coach') sheet.text = '';
    if (!aiOn()) { put(C, 'p', local()); if (kind === 'hobby') save(); draw(); return; }
    waiting = true; draw(); const mineId = C.log.at(-1).id; let a = null, off = false, why = 'net'; const F = facts(), stop = new AbortController(), t = setTimeout(() => stop.abort(), 55000);
    try {
      const r = await fetch(TALK, { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: C.key, lang: S.set.lang, text, log, game: {
        kind: petKind(), pet: petLook(petId()).name || '', wd: wday(now()), hour: new Date().getHours(), lv: level(S.xp).lv, age: S.visits.length, hp: S.hp, streak: S.streak, stable: F.stable, rest: S.set.rest, sk: F.sk.map(({ id, lv, xp }) => ({ id, lv, xp })), goals: F.goals,
        qs: S.qs.map(q => ({ name: tr(q.name), s: q.skill, d: q.diff, days: q.days, n: q.n, wk: runsOf(q), done: q.done, runs: (q.runs || []).length })) } }) });
      const j = await r.json().catch(() => ({})); if (r.ok && j.off) off = true; else if (r.ok && typeof j.text === 'string' && j.text) a = j; else why = j.error || (r.status === 429 ? 'busy' : 'net');
    } catch {} finally { clearTimeout(t); waiting = false; }
    if (S.coach !== C) { if (sheet?.k === 'coach') draw(); return; } // героя тим часом замінили
    const en = S.set.lang === 'en';
    if (off && !HARD.test(text)) { // сторонній запит: у подальшу розмову з ШІ він не потрапляє
      const m = C.log.find(x => x.id === mineId); if (m) m.off = 1;
      put(C, 'p', { off: 1, t: en ? 'I only help with your habits, skills and this game, so I will not do that task for you. But I can turn it into a quest: tell me what you want to get done, and we will split it into steps.' : 'Я допомагаю лише зі звичками, скілами й цією грою, тож саму роботу за тебе не зроблю. Але її можна перетворити на квест: розкажи, що хочеш завершити, і розіб’ємо це на кроки.' });
    } else if (a) {
      put(C, 'p', { t: a.text.slice(0, 1200), q: (Array.isArray(a.quests) ? a.quests : []).filter(q => S.sk[q?.skill] != null && DIFF[q.diff] && q.name).slice(0, 2).map(q => ({ name: String(q.name).slice(0, 40), skill: q.skill, diff: q.diff, ...plan(q) })), h: (Array.isArray(a.hobbies) ? a.hobbies : []).filter(h => SK[h?.skill] && !SK[h.skill].base).slice(0, 2).map(h => ({ skill: h.skill, why: String(h.why || '').slice(0, 160) })) });
      if (a.later) C.later = { t: String(a.later).slice(0, 160), d: now() };
    } else if (off || why === 'refusal' || HARD.test(text)) put(C, 'p', { t: en ? 'This matters more than the game, and I am not the right one to answer. Please talk to someone close to you or a professional. If you are in danger, call emergency services now.' : 'Це важливіше за гру, і я не можу відповісти на це як слід. Поговори з близькою людиною або фахівцем. Якщо тобі загрожує небезпека, телефонуй екстреній службі зараз.' });
    else { why = WHY[why] ? why : 'net'; put(C, 'p', { why, ...(kind ? local() : { t: en ? 'I cannot answer this right now. Tap one of the questions below and I will look at your numbers.' : 'Зараз не можу на це відповісти. Торкнись запитання внизу, і я гляну на твої цифри.' }) }); }
    if (sheet?.k === 'coach') draw(); else { C.unread = 1; toast('Улюбленець відповів тобі'); if (sheet || full) save(); else draw(); } // чужу відкриту форму не чіпаємо
  }

  /* Перший запуск */
  const offers = () => [...S.intro.skills.flatMap(k => [[k, 0], [k, 1]]), ['health', 0], ['power', 2], ['mind', 0], ['order', 0], ['social', 0], ['money', 0]].map(([k, i]) => ({ key: `${k}:${i}`, k, i, name: SK[k].ideas[i][0], diff: SK[k].ideas[i][1] }));
  const suggest = () => [...S.intro.skills.map(k => k + ':0'), 'health:0', 'power:2', 'order:0'].slice(0, 3);
  const INTRO = [
    () => `<div class="stage">${sc('home')}</div><div class="page"><h2 class="big">Твоє життя як RPG</h2><p class="lead">Познач справу зробленою, і герой ударить боса. Він росте разом із тобою: рівні, скрині, спорядження.</p>
      ${choice('Мова', [['uk', 'Українська'], ['en', 'English']], S.set.lang, 'set', 'lang')}${installUI()}</div><div class="foot"><button class="main px" id="nx" data-a="step" data-v="1">Створити героя</button><button class="ghost px" id="demo" data-a="demo">Подивитися приклад із 7 рівнем</button></div>`,
    () => `<div class="stage low">${sc('hero')}${cap()}</div><div class="page bag"><h2>Хто твій герой?</h2><p class="lead"></p>${heroForm(true)}</div>`,
    () => `<div class="page bag"><h2>Що хочеш прокачати?</h2><p class="lead">Шість базових скілів уже з тобою: здоров’я, сила, розум, дисципліна, спілкування й фінанси. Додай до двох своїх.</p>
      ${Object.entries(GROUPS).map(([g, n]) => `<h3>${n}</h3><div class="pickgrid">${Object.values(SK).filter(x => x.group === g).map(x => `<button class="px" id="is-${x.id}" data-a="introskill" data-v="${x.id}" aria-pressed="${S.intro.skills.includes(x.id)}">${badge(x.id)}<b>${x.name}</b></button>`).join('')}</div>`).join('')}</div>`,
    () => { const on = S.intro.quests; return `<div class="page bag"><h2>Перші квести</h2><p class="lead">Вони повторюються щодня. Трьох досить для початку, решту додаси згодом.</p>
      <ul class="ideas cards">${offers().map(o => `<li class="px">${badge(o.k)}<span><b>${o.name}</b>${reward(o.diff)}</span><button class="box px" id="iq-${o.k}-${o.i}" data-a="introquest" data-v="${o.key}" aria-pressed="${on.includes(o.key)}" aria-label="Додати квест: ${o.name}">${on.includes(o.key) ? IC.check : IC.plus}</button></li>`).join('')}</ul></div>`; },
  ];
  const introView = () => {
    const n = S.intro.step; if (!n) return INTRO[0]();
    return `<div class="steps"><button class="box px" id="ib" data-a="step" data-v="${n - 1}" aria-label="Назад">${IC.back}</button><div role="img" aria-label="Крок ${n} з 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div></div>${INTRO[n]()}
      <div class="foot">${n < 3 ? `<button class="main px" id="nx" data-a="step" data-v="${n + 1}">Далі</button>` : `<button class="main px" id="nx" data-a="begin" ${S.intro.quests.length ? '' : 'disabled'}>${S.intro.quests.length ? 'Почати пригоду' : 'Обери хоча б один'}</button>`}</div>`;
  };

  const ZERO = 'HP на нулі. Виконай квест до кінця дня, інакше всі скіли впадуть на 1 рівень.';
  // Клітинка дерева: відкрита, наступна або ще невідома
  const got = id => S.got.includes(id), ready = x => !x.from || got(x.from), prog = x => Math.min(x.v(S), x.n);
  const cell = x => { const on = got(x.id), next = !on && ready(x); return `<button class="node px ${on ? 'on' : next ? 'next' : 'far'}" id="a-${x.id}" data-a="node" data-v="${x.id}" aria-label="${on || next ? x.name : 'Невідома ачівка'}">${on || next ? pic(...x.icon.split(':')) : '<b>?</b>'}${next ? `<i><u style="width:${prog(x) / x.n * 100}%"></u></i>` : ''}</button>`; };

  const VIEW = {
    intro: introView,
    today: () => {
      const l = level(S.xp), b = BOSS[S.boss.id];
      const dayQs = S.qs.filter(today), weekQs = S.qs.filter(weekly), away = S.qs.length - dayQs.length - weekQs.length;
      const row = m => `<li class="px ${m.done ? 'done' : ''} ${met(m) ? 'full' : ''}" style="--c:${SK[m.skill].color}">
        ${met(m) ? `<span class="tick"><i>${IC.check}</i></span>` : `<button class="tick" id="t${m.id}" data-a="tick" data-v="${m.id}" aria-pressed="${m.done}" aria-label="${m.done ? 'Скасувати' : 'Виконано'}: ${esc(m.name)}"><i>${m.done ? IC.check : ''}</i></button>`}
        <div><b>${esc(m.name)}</b><span class="meta">${SK[m.skill].name}${reward(m.diff)}${m.skill === weakOf(S.boss.id) ? `<em class="x2">удар ×${WEAK_X}</em>` : ''}</span>${m.days || m.n ? `<small class="when">${m.days ? whenText(m) : met(m) ? 'На цей тиждень готово' : `${runsOf(m) + (m.done ? 1 : 0)} з ${m.n} за тиждень${due(m) && !m.done ? ', відкладати вже нікуди' : ''}`}</small>` : ''}</div>
        <button class="more" id="e${m.id}" data-a="edit" data-v="${m.id}" aria-label="Змінити: ${esc(m.name)}">${IC.more}</button></li>`;
      return `<div class="stage" role="img" aria-label="Твій герой б’ється з босом: ${b.name}">${sc('home')}</div>
      <div class="hud"><div class="left"><div class="plate">${S.name ? `<b>${esc(S.name)}</b><small>Рівень ${l.lv}, ${rank(l.lv).toLowerCase()}</small>` : `<b>Рівень ${l.lv}, ${rank(l.lv).toLowerCase()}</b>`}
        <div>${IC.health}${bar(S.hp / HP * 100, '#e8374f', 'Здоров’я')}<span>${S.hp}/${HP}</span></div><div><em>XP</em>${bar(l.cur / l.max * 100, '#ffc93c', 'Досвід')}<span>${l.cur}/${l.max}</span></div></div>${gear}</div>
        <div class="chips"><button class="chip" id="stk" data-a="streak" aria-label="Серія: ${days(S.streak)}. Заморозки: ${S.freeze} з ${FREEZE_MAX}">${FLAME}<b>${S.streak}</b>${SNOW}<b>${S.freeze}</b></button>${chip(COIN, 'Монети:', coins())}</div></div>
      <button class="foe" id="foe" data-a="bosses" aria-label="Усі боси"><b>${b.name}</b>${bar(S.boss.hp / bossMax() * 100, '#e8374f', `Здоров’я боса: ${S.boss.hp} з ${bossMax()}`)}${lapNo() ? `<small>Коло ${lapNo() + 1}</small>` : ''}</button>${taunting() ? `<p class="say" id="say" ${speech ? '' : 'hidden'}>${speech}</p>` : ''}
      <p class="log" aria-live="polite">${log || (S.hp <= 0 ? ZERO : S.hp <= LOW ? `Лишилося ${S.hp} HP. На нулі всі скіли впадуть на 1 рівень.` : S.sad ? 'Герой утомився. Почни з легкого квесту.' : rage() ? `Бос лютує! Лишилось ${S.boss.hp} HP.` : `Лишилось ${S.boss.hp} HP. Слабке місце боса: ${SK[weakOf(S.boss.id)].name}.`)}</p>
      <div class="page">${S.chests.length ? `<button class="chestbar px" id="cb" data-a="chest">${pic('chest', '')}<span><b>${S.chests.length > 1 ? `Скрині: ${S.chests.length}` : 'Скриня чекає'}</b>Відкрий нагороду</span></button>` : ''}
      ${askFb() ? `<button class="ghost px ask" id="fba" data-a="feedback">Як тобі гра? Напиши відгук</button>` : ''}
      ${S.dare ? `<div class="dare px ${S.dare.done ? 'won' : ''}"><span class="box">${S.dare.done ? IC.check : `<b>${Math.min(DARES[S.dare.k].v(S.dare), S.dare.n)}/${S.dare.n}</b>`}</span><div><b>${S.dare.done ? 'Виклик виконано' : DARES[S.dare.k].t(S.dare)}</b><span>${S.dare.done ? 'Завтра бос придумає новий.' : `Виклик: −${DARE.hit} HP босу, +${DARE.coins} монет`}</span></div></div>` : ''}
      ${petbar()}
      <div class="row head"><h2>Квести дня</h2>${dayQs.length ? `<span class="count">${dayQs.filter(m => m.done).length} з ${dayQs.length}</span>` : ''}</div>
      <ul class="quests">${dayQs.map(row).join('') || `<li class="px empty">${S.qs.length ? 'Обов’язкових квестів сьогодні немає. Серія і HP не постраждають.' : 'Дошка порожня. Додай перший квест.'}</li>`}</ul>
      ${weekQs.length ? `<div class="row head week2"><h2>Цього тижня</h2></div><p class="lead tight">Обери для них зручні дні до неділі.</p><ul class="quests">${weekQs.map(row).join('')}</ul>` : ''}${away ? `<button class="ghost px" id="ltr" data-a="later">Не сьогодні: ${away}</button>` : ''}
      <button class="ghost px" id="add" data-a="edit" data-v="0">${IC.plus}Новий квест</button>${badOn() ? `<div class="row head bad"><h2>Спокуси</h2><button class="px set" id="bset" data-a="bad">Налаштувати</button></div>
      <ul class="quests">${S.bad.list.map(b => `<li class="px slip"><button class="tick" id="b${b.id}" data-a="slip" data-v="${b.id}" aria-label="Відмітити зрив: ${esc(b.name)}, мінус ${b.hp} HP">−${b.hp}</button>
        <div><b>${esc(b.name)}</b><span class="meta">${b.lost.length ? `Сьогодні ${b.lost.length} ${plural(b.lost.length, 'раз', 'рази', 'разів')}, −${b.lost.reduce((x, y) => x + y, 0)} HP` : 'Сьогодні чисто'}</span></div>${b.lost.length ? `<button class="more undo" id="u${b.id}" data-a="unslip" data-v="${b.id}" aria-label="Скасувати зрив: ${esc(b.name)}">${IC.undo}</button>` : ''}</li>`).join('')}</ul>` : '<button class="ghost px" id="bset" data-a="bad">Відстежувати спокуси</button>'}${S.demo ? '<button class="main px" id="end" data-a="end">Завершити день</button>' : '<p class="lead mid">Новий день почнеться о 4:00. Квести оновляться самі.</p>'}</div>`;
    },

    skills: () => `<div class="page top">${gear}<h2>Основа героя</h2><p class="lead">Шість скілів, які варто розвивати кожному. ${LV} XP дають рівень, кожна поділка приносить ${PART_COINS} монет. Торкнись скіла, щоб поставити свою ціль.</p>
      <div class="base">${mine().filter(k => SK[k].base).map(k => `<button class="px" id="k-${k}" data-a="skill" data-v="${k}">${badge(k)}<span><b>${SK[k].name}</b>рівень ${slv(k)}</span>${skbar(k)}</button>`).join('')}</div>
      <h2>Твій шлях</h2><p class="lead">Додаткові скіли, які ти обираєш сам${extra().length ? '' : '. Поки порожньо'}.</p>
      <div class="own">${extra().map(k => { const g = active(k)[0]; return `<button class="px" id="k-${k}" data-a="skill" data-v="${k}">${badge(k)}<span><b>${SK[k].name}, рівень ${slv(k)}</b>${g ? `Ціль: ${esc(g.t)}` : 'Постав свою ціль'}${skbar(k)}</span></button>`; }).join('')}</div>
      <button class="main px" id="cat" data-a="catalog">${IC.plus}Обрати новий скіл</button>
      <section class="week"><div class="row"><h2>Стабільність</h2><strong>${stable()}%</strong></div><p class="lead">Скільки із запланованого ти справді робиш за 7 днів. Дні без планів не рахуються.</p>
      <div class="days">${[...S.past, [doneN(), planN()]].map(([a, b], i) => `<span class="${i === S.past.length ? 'now' : ''}"><i><u style="height:${b ? a / b * 100 : 0}%"></u></i>${b ? `${a}/${b}` : '–'}</span>`).join('')}</div></section></div>`,

    hero: () => {
      const sel = tryOn && item(tryOn), on = sel && S.eq[sel.slot] === sel.id, own = sel && S.own.includes(sel.key);
      const st = i => S.eq[i.slot] === i.id ? 'Одягнено' : S.own.includes(i.key) ? 'Є в тебе' : i.price ? COIN + i.price : `${IC.lock}${Math.min(i.ach.v(S), i.ach.n)} з ${i.ach.n}`;
      let act = '<p>Торкнись речі, щоб приміряти.</p>';
      if (sel) act = `<div><b>${sel.name}</b><span>${on ? 'Зараз на герої' : own ? 'Уже у твоєму рюкзаку' : sel.ach ? (ready(sel.ach) ? `${sel.ach.t}. Не продається.` : `Спершу відкрий ачівку «${node(sel.ach.from).name}».`) : `${RARE[rar(sel.price)]} річ. У тебе ${coins()} ${plural(S.coins, 'монета', 'монети', 'монет')}`}</span></div>${on ? (['bg', 'body'].includes(sel.slot) ? '' : '<button class="ghost px" id="act" data-a="off">Зняти</button>') : own ? '<button class="main px" id="act" data-a="on">Обрати</button>' : sel.price ? `<button class="main px" id="act" data-a="buy" ${S.coins < sel.price ? 'disabled' : ''}>${S.coins < sel.price ? `Бракує ${sel.price - S.coins}` : `Купити, ${sel.price}`}</button>` : ''}`;
      const P = petLook(S.eq.pet), pets = ITEMS.filter(i => i.slot === 'pet' && S.own.includes(i.key));
      const tabHero = () => `<div class="page bag">${heroForm()}</div>`;
      const tabPet = () => `<div class="page bag"><h3>Хто поруч</h3><div class="grid four">${pets.map(i => `<button class="tile px" id="pw-${i.id}" data-a="petpick" data-v="${i.id}" aria-pressed="${S.eq.pet === i.id}" aria-label="${i.name}">${pic('pet', i.id)}</button>`).join('')}</div>
        ${S.eq.pet ? `<button class="main px" id="ptalk" data-a="coach">${IC.chat}Поговорити</button><h3>${item('pet:' + S.eq.pet).name}</h3><label for="pn">Ім’я улюбленця</label><input class="px" id="pn" maxlength="16" value="${esc(P.name || '')}" placeholder="Вигадай ім’я" autocomplete="off">
        ${swatch('Колір', [NATURAL[S.eq.pet], ...PETC.slice(1)], P.c || 0, 'petlook', 'c')}
        <h3>Речі для улюбленця</h3><p class="lead">Купуєш один раз, а носити можуть усі твої улюбленці.</p><div class="grid three">${[{ id: 'none', name: 'Без речі', key: '' }, ...shop('wear')].map(i => `<button class="tile px${i.price ? ` r${rar(i.price)}` : ''}" id="wear-${i.id}" data-a="trywear" data-v="${i.id}" aria-pressed="${sel ? sel.id === i.id : (P.wear || 'none') === i.id}">${pic('wear', i.id)}<b>${i.name}</b>${i.key ? `<span class="st">${(P.wear || 'none') === i.id ? 'Одягнено' : S.own.includes(i.key) ? 'Є в тебе' : COIN + i.price}</span>` : ''}</button>`).join('')}</div>` : '<p class="lead tight">Обери улюбленця, щоб змінити його вигляд.</p>'}
        <button class="ghost px" id="mp" data-a="morepets">Більше улюбленців</button></div>`;
      return `<div class="stage">${sc('hero')}${cap()}</div><div class="hud"><div class="tools">${gear}<button class="gear px" id="shr" data-a="share" aria-label="Поділитися героєм">${IC.share}</button></div><div class="chips">${chip(COIN, 'Монети:', coins())}</div></div>
      <div class="seg">${[['', 'Речі'], ['hero', 'Герой'], ['pet', 'Улюбленець']].map(([k, n]) => `<button id="g-${k}" data-a="style" data-v="${k}" aria-pressed="${style === k}">${n}</button>`).join('')}</div>
      ${style ? (style === 'hero' ? tabHero() : tabPet() + (sel ? `<div class="act">${act}</div>` : ''))
        : `<div class="page bag"><div class="slots">${Object.entries(SLOTS).map(([k, n]) => `<button class="px" id="s-${k}" data-a="slot" data-v="${k}" aria-pressed="${S.slot === k}" aria-label="${n}" title="${n}">${IC[k]}</button>`).join('')}</div><h3>${SLOTS[S.slot]}</h3>
      <div class="grid">${shop(S.slot).map(i => `<button class="tile px${i.price ? ` r${rar(i.price)}` : ''}" id="i-${i.slot}-${i.id}" data-a="try" data-v="${i.key}" aria-pressed="${tryOn ? tryOn === i.key : S.eq[i.slot] === i.id}">${pic(i.slot, i.id)}<b>${i.name}</b><span class="st">${st(i)}</span></button>`).join('')}</div></div><div class="act">${act}</div>`}`;
    },

    ach: () => `<div class="page top">${gear}<h2>Ачівки</h2><p class="lead">Відкрито ${S.got.length} з ${NODES.length}. Кожна відкриває наступну. Торкнись клітинки, щоб побачити умову й нагороду.</p>
      <div class="tree">${cell(NODES[0])}<div class="cols">${Object.entries(BRANCHES).map(([k, n]) => `<div><h3>${n}</h3>${NODES.filter(x => x.id[0] === k && x.from).map(cell).join('')}</div>`).join('')}</div></div></div>`,

    card: () => `<div class="page top">${gear}<h2>${part ? 'Картка для сторіс' : 'Рейтинг'}</h2><div class="seg">${[['', 'Рейтинг'], ['mine', 'Моя картка']].map(([k, n]) => `<button id="rt-${k}" data-a="part" data-v="${k}" aria-pressed="${part === k}">${n}</button>`).join('')}</div>${part ? story1() : rating()}</div>`,
  };
  const story1 = () => `<button class="cardwrap" id="open" data-a="full" aria-label="Відкрити картку на весь екран">${card()}</button>
      <button class="main px" id="shr" data-a="share">${IC.share}Поділитися</button><button class="ghost px" id="svp" data-a="savepic">Зберегти картинку</button>
      <label for="ct">Заголовок</label><input class="px" id="ct" maxlength="30" value="${esc(tr(S.card.title))}" autocomplete="off">
      ${editLv ? `<p class="lead">Познач до шести скілів і постав свої рівні.</p><ul class="step">${mine().map(k => `<li><button class="box px" id="b-${k}" data-a="pick" data-v="${k}" aria-pressed="${S.card.pick.includes(k)}" aria-label="Показувати: ${SK[k].name}">${S.card.pick.includes(k) ? IC.check : ''}</button><b>${SK[k].name}</b><button class="px" id="m-${k}" data-a="lv" data-v="${k},-1" aria-label="${SK[k].name}: менше">−</button><output>${cardLv(k)}</output><button class="px" id="p-${k}" data-a="lv" data-v="${k},1" aria-label="${SK[k].name}: більше">+</button></li>`).join('')}</ul>` : '<button class="ghost px" id="elv" data-a="editlv">Обрати скіли й рівні</button>'}`;

  /* Рейтинг: спільна таблиця на сервері (netlify/functions/rating.mjs). Участь лише за бажанням гравця. */
  const API = '/api/rating', TOP = 50;
  let part = '', board = null, netErr = '', busy = false, by = '', joinName = null, sent = '';
  const inRate = () => S.rate.on && !S.demo && !S.intro, score = (r, k) => k ? r.sk[k] || 0 : r.xp;
  // Дані з сервера написали інші гравці: лишаємо тільки те, що гра вміє показати
  const safeRow = r => { const n = x => Number.isFinite(x) ? Math.max(0, Math.min(1e6, Math.round(x))) : 0; return { name: String(r?.name ?? '').slice(0, 32), xp: n(r?.xp), me: !!r?.me, sk: Object.fromEntries(Object.entries(r?.sk || {}).filter(([k]) => Object.hasOwn(SK, k)).map(([k, x]) => [k, n(x)])), look: safeLook(r?.look || {}), eq: { head: item('head:' + r?.eq?.head) ? r.eq.head : undefined, body: item('body:' + r?.eq?.body) ? r.eq.body : 'linen' } }; };
  // Однаковий досвід дає однакове місце
  const ranked = k => { const l = (board || []).filter(r => !k || score(r, k) > 0).sort((a, b) => score(b, k) - score(a, k)); return l.map(r => ({ ...r, i: board.indexOf(r), n: 1 + l.filter(x => score(x, k) > score(r, k)).length })); };
  const place = k => ranked(k).find(r => r.me)?.n;
  async function sync(method = inRate() ? 'POST' : 'GET', quiet) {
    if (!location.protocol.startsWith('http')) { netErr = 'Рейтинг працює лише на сайті гри.'; return false; }
    const me = S.rate.key, body = method === 'GET' ? undefined : JSON.stringify(method === 'DELETE' ? { key: me } : { key: me, name: S.name, xp: S.xp, sk: S.sk, look: S.look, eq: { head: S.eq.head, body: S.eq.body } });
    busy = true; if (!quiet) redraw();
    try {
      const r = await fetch(API, { method, body, headers: body ? { 'content-type': 'application/json' } : {}, keepalive: !!quiet, cache: 'no-store' }), d = await r.json();
      if (!r.ok) throw d.error; board = d.rows.map(safeRow); netErr = ''; if (method === 'POST') sent = body;
    } catch (e) { netErr = e === 'full' ? 'У тестовому рейтингу вже немає вільних місць.' : 'Рейтинг не завантажився. Перевір інтернет і спробуй ще раз.'; }
    busy = false; redraw(); return !netErr;
  }
  const redraw = () => { if (S.tab === 'card' && !part && !sheet && !full && !S.intro) draw(); };
  const rateRow = (r, k) => `<li class="px ${r.me ? 'me' : ''}"><b class="n n${r.n}">${r.n}</b><span class="face"><canvas data-art="face,${r.i}"></canvas></span><span class="who"><b data-raw>${esc(r.name)}</b>${r.me ? '<small>Це ти</small>' : ''}</span><span class="lvl"><b>${k ? lvOf(score(r, k)) : level(r.xp).lv}</b>рівень</span></li>`;
  const rating = () => {
    const on = inRate(), keys = [...new Set([...mine(), ...(board || []).flatMap(r => Object.keys(r.sk).filter(k => r.sk[k]))])]; if (by && !keys.includes(by)) by = '';
    const list = ranked(by), me = list.find(r => r.me), top = list.slice(0, TOP);
    return `${S.demo ? '<p class="lead">Це герой із прикладу, тому в рейтингу його немає. Почни свою гру, щоб змагатися з іншими.</p>' : on ? `<p class="lead">${board ? me ? `Твоє місце: ${me.n} з ${list.length}.` : 'Тут тебе ще немає. Виконай квест цього скіла.' : 'Дивимося, хто попереду.'}</p>` : `<form class="join px" id="jf"><b>Змагайся з іншими гравцями</b><p>Інші побачать твоє ім’я, вигляд героя, рівень і рівні скілів. Квести, цілі та спокуси лишаться тільки в тебе.</p><label for="jn">Ім’я в рейтингу</label><input class="px" id="jn" required maxlength="16" value="${esc(joinName ?? S.name)}" autocomplete="off"><button class="main px" id="jb" ${busy ? 'disabled' : ''}>Приєднатися</button></form>`}
      <div class="tabs places">${['', ...keys].map(k => { const n = on && board ? place(k) : 0; return `<button class="px" id="by-${k}" data-a="by" data-v="${k}" aria-pressed="${by === k}"><b>${k ? SK[k].name : 'Загальний'}</b>${n ? `<small>${n} місце</small>` : ''}</button>`; }).join('')}</div>
      ${netErr ? `<p class="lead" role="alert">${netErr}</p>${location.protocol.startsWith('http') ? '<button class="ghost px" id="rr" data-a="rerate">Спробувати ще раз</button>' : ''}` : ''}
      ${board ? `<ol class="rank">${top.map(r => rateRow(r, by)).join('') || `<li class="px empty">${by ? 'У цьому скілі ще ніхто не має досвіду.' : 'Поки що тут порожньо. Стань першим.'}</li>`}${me && !top.includes(me) ? rateRow(me, by) : ''}</ol>` : busy ? '<p class="lead">Завантажую рейтинг…</p>' : ''}
      ${on ? '<button class="ghost px" id="lv0" data-a="leave">Вийти з рейтингу</button>' : ''}`;
  };
  const cardLv = k => S.card.lv[k] ?? slv(k);
  const card = () => '<canvas class="story" data-story width="1080" height="1920"></canvas>';
  // Картка це одразу готова картинка 1080×1920: на екрані й у соцмережі вона однакова. Згори й знизу по 250 px без тексту, там Instagram показує свої кнопки.
  function story(cv) {
    const x = cv.getContext('2d'), INK = '#241838', small = document.createElement('canvas'), l = level(S.xp).lv, title = tr(S.card.title).trim();
    small.width = 108; small.height = 192; paint(small, opts('card')); x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, 1080, 1920); x.textBaseline = 'middle';
    const rect = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
    const type = (t, size, max, font, min = 20) => { do x.font = `${font.replace('$', size)}`; while (x.measureText(t).width > max && (size -= 2) >= min); return size; };
    const BIG = '700 $px Handjet,Onest,sans-serif', TXT = '600 $px Onest,system-ui,sans-serif';
    // Заголовок: один рядок, а якщо він задовгий, то два
    let lines = title ? [title] : []; x.font = BIG.replace('$', 124);
    if (title && x.measureText(title).width > 880 && title.includes(' ')) { const w = title.split(' '), cuts = w.slice(1).map((_, k) => [w.slice(0, k + 1).join(' '), w.slice(k + 1).join(' ')]); lines = cuts.sort((a, b) => Math.max(...a.map(t => t.length)) - Math.max(...b.map(t => t.length)))[0]; }
    const row = lines.length > 1 ? 78 : 116, rankLine = tr(`Рівень ${l}, ${rank(l).toLowerCase()}`), sub = S.name ? `${S.name}, ${rankLine[0].toLowerCase()}${rankLine.slice(1)}` : rankLine, h = 38 + lines.length * row + 78 + 26;
    rect(52, 250, 976, h, INK); rect(65, 263, 950, h - 26, '#fff'); rect(78, 276, 924, h - 52, INK);
    x.textAlign = 'center'; x.fillStyle = '#fff'; lines.forEach((t, k) => { type(t, lines.length > 1 ? 88 : 124, 880, BIG); x.fillText(t, 540, 288 + row * (k + .5)); });
    x.fillStyle = '#ffc93c'; type(sub, 44, 880, TXT); x.fillText(sub, 540, 288 + lines.length * row + 40);
    const list = S.card.pick.filter(k => S.sk[k] != null); if (!list.length) return cv;
    const top = 985, step = 104; rect(54, top, 972, list.length * step + 64, INK); rect(67, top + 13, 946, list.length * step + 38, '#fff');
    list.forEach((k, n) => {
      const y = top + 41 + n * step, mid = y + 43, v = cardLv(k), s = SK[k]; rect(99, y, 86, 86, s.color);
      if (s.code) { x.fillStyle = '#fff'; x.textAlign = 'center'; type(s.code, 69, 76, BIG); x.fillText(s.code, 142, mid); }
      else { const [, w, g] = IC[k].match(/viewBox="0 0 (\d+) (\d+)"/), d = IC[k].match(/ d="([^"]+)"/)[1]; x.save(); x.translate(142 - w * 3, mid - g * 3); x.scale(6, 6); x.fillStyle = '#fff'; x.fill(new Path2D(d)); x.restore(); }
      x.textAlign = 'left'; x.fillStyle = INK; type(tr(s.name), 48, 370, TXT); x.fillText(tr(s.name), 211, mid);
      rect(605, mid - 18, 280, 36, '#ddd4f0'); const w = Math.min(10, v) * 28; rect(605, mid - 18, w, 36, s.color); rect(605, mid - 18, w, 9, '#ffffff70'); rect(605, mid + 9, w, 9, '#0003');
      x.textAlign = 'right'; x.fillStyle = INK; type(String(v), 86, 84, BIG); x.fillText(v, 981, mid);
    });
    return cv;
  }
  // Файл робимо синхронно: телефон дозволяє відкрити вікно «Поділитися» лише одразу після дотику.
  const picture = () => { const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; return new File([Uint8Array.from(atob(story(cv).toDataURL('image/png').split(',')[1]), c => c.charCodeAt(0))], `hero-level-${level(S.xp).lv}.png`, { type: 'image/png' }); };

  // Цілі скіла: активні, підказки, своя, досягнуті
  const goalsUI = k => {
    const on = active(k), done = goalsOf(k).filter(g => g.done).sort((a, b) => a.done < b.done ? 1 : -1), hints = SK[k].path.map((t, i) => [t, i]).filter(([t]) => !goalsOf(k).some(g => g.t === t));
    const li = g => `<li class="px ${g.done ? 'done' : ''}"><button class="box px" id="gc${g.id}" data-a="goal" data-v="${g.id}" aria-pressed="${!!g.done}" aria-label="${g.done ? 'Повернути в активні' : 'Досягнуто'}: ${esc(g.t)}">${g.done ? IC.check : ''}</button><span><b>${esc(g.t)}</b>${g.done ? `<small>${g.done.split('-').reverse().join('.')}</small>` : ''}</span>${g.done ? '' : `<button class="more" id="gd${g.id}" data-a="goaldel" data-v="${g.id}" aria-label="Прибрати: ${esc(g.t)}">${IC.cross}</button>`}</li>`;
    return `<div class="row gh"><h3>Мої цілі</h3><span class="count">${on.length} з ${GOAL_MAX}</span></div>${on.length ? `<ul class="goals">${on.map(li).join('')}</ul>` : '<p class="lead tight">Чого ти хочеш досягти в цьому скілі? Запиши ціль і постав галочку, коли вийде.</p>'}
      ${on.length < GOAL_MAX ? `<form id="gf"><label for="gn">Нова ціль</label><div class="inline"><input class="px" id="gn" required maxlength="60" placeholder="Пройти співбесіду" autocomplete="off"><button class="ghost px" id="gs">Додати</button></div></form>
      ${hints.length ? `<b class="lab">Або обери готову</b><div class="chipset">${hints.map(([t, i]) => `<button class="px" id="gi${i}" data-a="goalidea" data-v="${i}">${IC.plus}${t}</button>`).join('')}</div>` : ''}` : `<p class="lead tight">${GOAL_MAX} активних цілей це максимум. Виконай або прибери одну, щоб додати нову.</p>`}
      <p class="lead tight">За досягнуту ціль отримаєш скриню з ${GOAL_COINS} монетами, але не частіше ніж раз на тиждень у кожному скілі.</p>
      ${done.length ? `<h3>Досягнуто</h3><ul class="goals">${done.map(li).join('')}</ul>` : ''}`;
  };

  /* Вікна */
  const close = t => `<button type="button" class="ghost px" id="mx" data-a="close">${t}</button>`;
  const prize = x => { const it = item(x.prize); return it ? `<span class="px">${pic(it.slot, it.id)}<b>${it.name}</b></span>` : `<span class="px">${COIN}<b>${x.prize}</b></span>`; };
  const SHEET = {
    feedback: () => `<div class="row"><h2>Твій відгук</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
      <h3>Наскільки цікаво грати?</h3>${choice('Наскільки цікаво грати?', ['1', '2', '3', '4', '5'].map(n => [n, n]), S.fb.fun, 'fb', 'fun')}
      <h3>Хочеш грати далі?</h3>${choice('Хочеш грати далі?', [['yes', 'Так'], ['maybe', 'Не знаю'], ['no', 'Ні']], S.fb.on, 'fb', 'on')}
      <label for="fgood">Що сподобалося?</label><textarea class="px" id="fgood" rows="3" maxlength="600">${esc(S.fb.good)}</textarea>
      <label for="fbad">Що заважало або було незрозуміло?</label><textarea class="px" id="fbad" rows="3" maxlength="600">${esc(S.fb.bad)}</textarea>
      <p class="lead tight">До відгуку додамо твій рівень, кількість днів і квестів, тип пристрою та розмір екрана. Надішли його тому, хто дав тобі посилання.</p>
      <button class="main px" id="nx" data-a="sendfb">Надіслати відгук</button><button class="ghost px" id="fcopy" data-a="copyfb">Скопіювати текст</button>`,
    restart: () => `<h2>Почати спочатку?</h2><p>${S.demo ? 'Зміни в прикладі зникнуть.' : 'Усі рівні, речі, квести й вигляд героя зникнуть. Повернути їх не вийде без коду збереження.'}</p><button class="ghost px red" id="ry" data-a="reset">Стерти й почати з 1 рівня</button><button class="ghost px" id="rd" data-a="demo">Відкрити приклад із 7 рівнем</button>${close('Скасувати')}`,
    bosses: () => { const now = bossAt(S.boss.id), hid = BOSSES.some((_, i) => i !== now && !bossOpen(i)); return `<div class="row"><h2>Коло ${lapNo() + 1}</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><p>Переможеш останнього, і боси підуть по колу знову. Щокола HP кожного більше на ${LAP_UP * 100}% від початкового.</p><p class="lead">Під HP указано слабке місце: квести цього скіла б’ють удвічі сильніше. За кожен день без квестів бос відновлює ${REGEN * 100}% HP.</p>
      <div class="grid three foes">${BOSSES.map(([id], i) => { const open = i === now || bossOpen(i); return `<div class="tile px ${i === now ? 'now' : i < now ? 'beat' : ''} ${open ? '' : 'off'}">${pic('boss', id)}<b>${BOSS[id].name}</b><span class="st">${i === now ? `${S.boss.hp} з ${bossMax()} HP` : !open ? 'За вибором' : i < now ? 'Переможено' : `${bossHp(i, lapNo())} HP`}</span><small>${WEAK[id] ? SK[WEAK[id]].name : 'Твій топ-скіл'}</small></div>`; }).join('')}</div>
      ${hid ? '<p class="lead">Боси «за вибором» приходять лише до тих, хто додав куріння, алкоголь чи азартні ігри у свої спокуси.</p><button class="ghost px" id="bset2" data-a="bad">Налаштувати спокуси</button>' : ''}`; },
    node: ({ id }) => { const x = node(id), on = got(id); if (!on && !ready(x)) return `<h2>Невідома ачівка</h2><p>${ready(node(x.from)) ? `Спершу відкрий ачівку «${node(x.from).name}».` : 'Спершу відкрий попередні ачівки цієї гілки.'}</p>${close('Закрити')}`; return `<div class="pic glow">${pic(...x.icon.split(':'))}</div><h2>${x.name}</h2><p>${x.t}</p>${on ? '' : `<div class="row"><b>${prog(x)} з ${x.n}</b></div>${bar(prog(x) / x.n * 100, '#ffc93c', `${prog(x)} з ${x.n}`)}`}<h3>${on ? 'Нагороду отримано' : 'Нагорода'}</h3><div class="loot">${prize(x)}</div>${close('Закрити')}`; },
    ach: ({ ids }) => { const x = node(ids[0]), it = item(x.prize); return ids.length > 1 ? `<h2>Нові ачівки: ${ids.length}</h2><p>Нагороди вже в тебе.</p><div class="loot">${ids.map(i => `<span class="px">${pic(...node(i).icon.split(':'))}<b>${node(i).name}</b></span>`).join('')}</div><button class="main px" id="nx" data-a="tree">Подивитися дерево</button>${close('Закрити')}` : `<div class="pic glow">${pic(...x.icon.split(':'))}</div><h2>${x.name}</h2><p>${x.t}: зроблено!${it ? ' Цю річ не можна купити, лише заслужити.' : ''}</p><div class="loot">${prize(x)}</div>${it ? `<button class="main px" id="nx" data-a="wearnow" data-v="${it.key}">Обрати зараз</button>${close('Покласти в рюкзак')}` : '<button class="main px" id="nx" data-a="close">Забрати</button>'}`; },
    morning: ({ d, n, free, text, won, used, fell, say }) => fell ? `<div class="pic">${sc('pic')}</div><h2>Герой упав</h2><p>${text}</p>${fell.length ? `<ul class="fell">${fell.map(([k, a, b]) => `<li class="px">${badge(k)}<div><b>${SK[k].name}</b><span>${a}<i></i>${b}</span></div></li>`).join('')}</ul>` : ''}<p class="lead">Хворієш чи їдеш у відпустку? Увімкни режим відпочинку в налаштуваннях: HP, серія й рівні не зміняться.</p><button class="main px" id="nx" data-a="close">До квестів</button><button class="ghost px" id="fst" data-a="settings">Відкрити налаштування</button>` : `<div class="pic">${sc('pic')}</div><h2>Новий день</h2><p>${text}</p>${say && taunting() ? `<p class="quote px"><b>${BOSS[S.boss.id].name}</b><span>${say}</span></p>` : ''}<div class="loot">${free || !n ? '' : `<span class="px">${IC.check}<b>Минулого разу: ${d} з ${n}</b></span>`}<span class="px">${FLAME}<b>Серія: ${days(S.streak)}</b></span>${used || won ? `<span class="px">${SNOW}<b>${used ? `Заморозок лишилося: ${S.freeze}` : '+1 заморозка'}</b></span>` : ''}</div><button class="main px" id="nx" data-a="close">До квестів</button>`,
    pic: ({ url }) => `<div class="row"><h2>Картинка героя</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><img class="shotimg" src="${url}" alt="Герой і рівні скілів">
      <p class="lead tight">Завантаж картинку або скопіюй її та встав у чат чи допис. На телефоні її можна також затиснути пальцем.</p>
      <button class="main px" id="nx" data-a="download">Завантажити</button>${window.ClipboardItem && navigator.clipboard?.write ? '<button class="ghost px" id="cpp" data-a="copypic">Скопіювати картинку</button>' : ''}`,
    streak: () => `<h2>Серія і заморозки</h2><div class="loot"><span class="px">${FLAME}<b>Серія: ${days(S.streak)}</b></span><span class="px">${SNOW}<b>Заморозки: ${S.freeze} з ${FREEZE_MAX}</b></span></div>
      <p>Серія росте за кожен день, коли виконано хоча б один квест. Якщо пропустиш день, заморозка спрацює сама і збереже серію та здоров’я. Два пропущені дні поспіль потребують двох заморозок.</p>
      <p>${S.freeze < FREEZE_MAX ? `Кожні ${FREEZE_DAYS} днів серії дають одну заморозку. До наступної: ${days(FREEZE_DAYS - S.streak % FREEZE_DAYS)}.` : 'Запас повний. Більше двох заморозок не накопичується.'}</p><button class="main px" id="nx" data-a="close">Зрозуміло</button>`,
    backup: () => `<h2>Код збереження</h2><p>Прогрес зберігається лише в цьому браузері. Скопіюй код у нотатки, щоб відновити героя тут або на іншому пристрої.</p><label for="bc">Твій код</label><input class="px" id="bc" readonly value="${pack()}"><button class="main px" id="nx" data-a="copy">Скопіювати код</button>
      <form id="rf"><label for="rc">Відновити з коду</label><input class="px" id="rc" required placeholder="Встав код сюди" autocomplete="off"><p class="lead tight" id="rerr" role="alert"></p><button class="ghost px" id="rs">Відновити</button></form>${close('Закрити')}`,
    settings: () => `<div class="row"><h2>Налаштування</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
      <button class="flip px" id="sgd" data-a="guide"><span><b>Посібник</b>Як працює гра: квести, боси, скіли та все інше</span><em>Відкрити</em></button>
      <h3>Вигляд</h3><b class="lab">Тема</b>${choice('Тема', [['auto', 'Як у системі'], ['light', 'Світла'], ['dark', 'Темна']], S.set.theme, 'set', 'theme')}
      <b class="lab">Мова</b>${choice('Мова', [['uk', 'Українська'], ['en', 'English']], S.set.lang, 'set', 'lang')}
      ${flip('motion', 'Анімації', 'Рух героя, удари й смуги')}${flip('taunts', 'Репліки боса', 'Бос дражнить тебе під час бою')}
      <h3>Гра</h3>${flip('sound', 'Звуки', 'Удари, монети й нові рівні')}${flip('rest', 'Режим відпочинку', 'Серія, HP і рівні збережуться, поки ти у відпустці чи хворієш')}
      <button class="flip px" id="sbad" data-a="bad"><span><b>Спокуси</b>${badOn() ? `Увімкнено, у списку ${S.bad.list.length}` : 'Вимкнено'}</span><em>Налаштувати</em></button>${aiFlip()}
      <h3>Нагадування</h3>${flip('remind', 'Щоденне нагадування', 'Якщо лишилися незакриті квести')}
      ${S.set.remind ? `<div class="flip px still"><label for="rt">Час нагадування</label><input type="time" id="rt" value="${esc(S.set.time)}" required></div>` : ''}<p class="lead tight">У тестовій версії сповіщення не приходять, вибір лише зберігається.</p>
      ${S.demo ? '' : `<h3>Твій прогрес</h3><div class="flip px still"><span><b>Активних днів: ${S.visits.length} з ${daysFrom(S.first, dayKey()) + 1}</b>Виконано квестів: ${S.total}</span></div>`}
      <button class="main px" id="fbs" data-a="feedback">Написати відгук</button>${installUI()}
      <h3>Дані</h3><button class="ghost px" id="sbk" data-a="backup">Код збереження</button><button class="ghost px" id="ra" data-a="restart">Почати спочатку</button>
      <h3>З’явиться в додатку</h3><ul class="soon">${['Акаунт і синхронізація', 'Підписка', 'Приватність'].map(x => `<li>${IC.lock}${x}</li>`).join('')}</ul>`,
    guide: () => `<div class="row"><h2>Посібник</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><p class="lead">Торкнись розділу, щоб прочитати.</p>
      ${GUIDE({ DIFF, LV, PART, PART_COINS, GOAL_MAX, GOAL_COINS, GOAL_DAYS, HP, MISS, FREEZE_DAYS, FREEZE_MAX, LAP_UP, WEAK_X, DARE, REGEN, BAD_MAX, CLEAN, bosses: BOSSES.length, nodes: NODES.length, extra: Object.values(SK).filter(s => !s.base).length }, S.set.lang === 'en').map(([i, h, rows], n) => `<details class="px" ${n ? '' : 'open'}><summary id="gd${n}">${IC[i]}<b data-raw>${h}</b></summary><div>${rows.map(r => typeof r === 'string' ? `<p data-raw>${r}</p>` : `<p><b data-raw>${r[0]}</b><span data-raw>${r[1]}</span></p>`).join('')}</div></details>`).join('')}
      <button class="ghost px" id="gb" data-a="settings">До налаштувань</button>`,
    coach: s => { const C = S.coach, first = ONLINE && !C.ok; return `<div class="row who3">${pic('pet', petId())}<h2 data-raw>${esc(petName())}</h2><button class="box px" id="copt" data-a="coachopt" aria-expanded="${!!s.opt}" aria-label="Налаштування розмови">${IC.more}</button><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
      ${s.opt ? `<div class="copt">${aiFlip()}<button class="ghost px" id="ccl" data-a="coachclear">Очистити розмову</button></div>` : ''}
      <ul class="talk" role="log" aria-label="Розмова" tabindex="0">${C.log.map(bubble).join('')}${waiting ? '<li class="it"><p class="px wait" role="img" aria-label="Улюбленець думає"><i></i><i></i><i></i></p></li>' : ''}</ul>
      ${first ? `<div class="deal"><b>Хто відповідатиме?</b><p>Можна розмовляти зі ШІ: це Claude від Anthropic. Йому підуть твої повідомлення, ім’я улюбленця, рівні, квести, цілі й серія. Ім’я героя та спокуси не надсилаються. ШІ може помилятися і не замінює лікаря чи психолога.</p><button class="main px" id="nx" data-a="coachai" data-v="1">Розмовляти зі ШІ</button><button class="ghost px" id="noai" data-a="coachai" data-v="2">Лише готові поради</button></div>`
        : `<div class="asks">${Object.entries(ASKS).map(([k, t]) => `<button class="px" id="as-${k}" data-a="coachask" data-v="${k}" ${waiting ? 'disabled' : ''}>${t}</button>`).join('')}</div>${aiOn() ? `<form id="cf"><input class="px" id="cm" maxlength="400" value="${esc(s.text || '')}" placeholder="Напиши улюбленцю" aria-label="Повідомлення" autocomplete="off" enterkeyhint="send"><button class="main px" id="cs" aria-label="Надіслати" ${waiting ? 'disabled' : ''}>${IC.back}</button></form>` : ''}`}`; },
    bad: () => {
      const l = S.bad.list, left = BAD.filter(([n]) => !l.some(b => b.name === n));
      return `<h2>Спокуси</h2><p>Відмічай зриви чесно. Герой втратить трохи здоров’я. Якщо HP лишиться на нулі до кінця дня, усі скіли впадуть на 1 рівень. День без зривів із хоча б одним квестом дає +${CLEAN.hp} HP і ${CLEAN.coins} монет.</p>
      ${l.length ? `<h3>Твій список, ${l.length} з ${BAD_MAX}</h3><ul class="badlist">${l.map(b => `<li class="px"><b>${esc(b.name)}</b><button class="more" id="bd${b.id}" data-a="baddel" data-v="${b.id}" aria-label="Прибрати: ${esc(b.name)}">${IC.cross}</button><div role="group" aria-label="Скільки HP забирає">${[1, 2, 3].map(h => `<button class="px" id="bh${b.id}-${h}" data-a="badhp" data-v="${b.id},${h}" aria-pressed="${b.hp === h}">−${h} HP</button>`).join('')}</div></li>`).join('')}</ul>` : ''}
      ${l.length < BAD_MAX ? `<h3>Додати</h3><div class="chipset">${left.map(([n]) => `<button class="px" id="bi${BAD.findIndex(x => x[0] === n)}" data-a="badadd" data-v="${BAD.findIndex(x => x[0] === n)}">${IC.plus}${n}</button>`).join('')}</div>
      <form id="bf"><label for="bn">Своя спокуса</label><div class="inline"><input class="px" id="bn" required maxlength="40" placeholder="Кава після 18:00" autocomplete="off"><button class="ghost px" id="bs">Додати</button></div></form>` : '<p class="lead">П’ять спокус це максимум. Так список лишається коротким.</p>'}
      ${S.bad.on ? `<button class="main px" id="nx" data-a="close">Готово</button><button class="ghost px" id="boff" data-a="badoff">Вимкнути спокуси</button>` : `<button class="main px" id="nx" data-a="badon" ${l.length ? '' : 'disabled'}>${l.length ? 'Увімкнути' : 'Обери хоча б одну'}</button>${close('Не зараз')}`}`;
    },
    later: () => `<div class="row"><h2>Не сьогодні</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><p class="lead">Ці квести з’являться у свої дні.</p>
      <ul class="quests">${S.qs.filter(m => !today(m) && !weekly(m)).map(m => `<li class="px" style="--c:${SK[m.skill].color}"><i class="mark"></i><div><b>${esc(m.name)}</b><span class="meta">${SK[m.skill].name}<span>${whenText(m)}</span></span></div><button class="more" id="e${m.id}" data-a="edit" data-v="${m.id}" aria-label="Змінити: ${esc(m.name)}">${IC.more}</button></li>`).join('')}</ul>`,
    edit: ({ m }) => `<form id="mf"><h2>${m.id ? 'Змінити квест' : 'Новий квест'}</h2><label for="mn">Що зробити</label><input class="px" id="mn" required maxlength="40" value="${esc(tr(m.name))}" placeholder="Наприклад, 15 хвилин розтяжки" autocomplete="off">
      <fieldset><legend>Який скіл прокачує</legend>${mine().map(k => `<label class="opt" style="--c:${SK[k].color}"><input type="radio" name="sk" value="${k}" ${m.skill === k ? 'checked' : ''} ${m.done ? 'disabled' : ''}><span class="px">${SK[k].name}</span></label>`).join('')}</fieldset>
      <fieldset><legend>Складність</legend>${Object.entries(DIFF).map(([k, [n, x]]) => `<label class="opt"><input type="radio" name="df" value="${k}" ${m.diff === k ? 'checked' : ''} ${m.done ? 'disabled' : ''}><span class="px">${n}, ${x} XP</span></label>`).join('')}</fieldset>
      <fieldset><legend>Коли</legend>${[['day', 'Щодня'], ['days', 'У певні дні'], ['week', 'Кілька разів на тиждень']].map(([k, n]) => `<label class="opt"><input type="radio" name="wh" value="${k}" ${(m.n ? 'week' : m.days ? 'days' : 'day') === k ? 'checked' : ''}><span class="px">${n}</span></label>`).join('')}</fieldset>
      <fieldset class="seven" id="w-days" ${m.days ? '' : 'hidden'}><legend>Дні тижня</legend>${WD.map((n, i) => `<label class="opt"><input type="checkbox" name="dy" value="${i}" ${(m.days || [0, 2, 4]).includes(i) ? 'checked' : ''}><span class="px">${n}</span></label>`).join('')}</fieldset><p class="lead" id="werr" role="alert"></p>
      <fieldset class="seven" id="w-week" ${m.n ? '' : 'hidden'}><legend>Скільки разів на тиждень</legend>${[1, 2, 3, 4, 5, 6].map(i => `<label class="opt"><input type="radio" name="wn" value="${i}" ${(m.n || 3) === i ? 'checked' : ''}><span class="px">${i}</span></label>`).join('')}</fieldset>
      <button class="main px" id="ms">${m.id ? 'Зберегти' : 'Додати квест'}</button>${m.id ? `<button type="button" class="ghost px" id="md" data-a="del" data-v="${m.id}">Видалити квест</button>` : ''}${close('Закрити')}</form>`,
    end: () => {
      const d = doneN(), n = planN(), free = !d && !n && !S.set.rest, xp = S.qs.filter(m => m.done).reduce((a, m) => a + DIFF[m.diff][1], 0), days = x => `${x} ${plural(x, 'дня', 'днів', 'днів')}`;
      return `<div class="pic">${sc('pic')}</div><h2>${d ? `Виконано ${d} з ${n}` : free ? 'Вільний день' : 'Сьогодні без квестів'}</h2><p>${d ? `+${xp} XP. Серія зросте до ${days(S.streak + 1)}. Для неї вистачає одного квесту.${badOn() ? (slips() ? ` Зривів сьогодні: ${slips()}.` : ` День без зривів: ще +${CLEAN.hp} HP і ${CLEAN.coins} монет.`) : ''}` : free ? 'На сьогодні нічого не заплановано: HP і серія збережуться.' : S.set.rest ? 'Режим відпочинку ввімкнено: серія і здоров’я збережуться.' : S.freeze ? `Спрацює заморозка: серія з ${days(S.streak)} і здоров’я збережуться.` : `Герой втратить ${MISS} HP, а серія почнеться заново. Рівень, монети й речі лишаються.`}</p>${!S.set.rest && (S.hp <= 0 || (!d && !free && !S.freeze && S.hp <= MISS)) ? '<p>HP буде на нулі: усі скіли впадуть на 1 рівень.</p>' : ''}<button class="main px" id="nx" data-a="next">Почати новий день</button>${close('Ще не все')}`;
    },
    chest: ({ c, open }) => `<div class="pic glow">${pic('chest', open ? 1 : '')}</div><h2>${open ? 'Твоя здобич' : c.why}</h2>${open ? `<div class="loot"><span class="px">${COIN}<b>${c.coins}</b></span>${c.item ? `<span class="px">${pic(...c.item.split(':'))}<b>${item(c.item).name}</b></span>` : ''}</div><button class="main px" id="nx" data-a="close">Забрати</button>` : `<p>Усередині монети${c.boss ? ' і випадкова річ' : ''}.</p>${c.from && S.set.taunts ? `<p class="quote px">${TAUNTS[c.from].end[0]}</p>` : ''}<button class="main px" id="nx" data-a="openchest">Відкрити скриню</button>${close('Пізніше')}`}`,
    skill: ({ id: k, pick, from }) => {
      const s = SK[k], has = S.sk[k] != null, l = has ? slv(k) : 0;
      return `<div class="skh">${badge(k)}<div><h2>${s.name}</h2><p>${s.desc}</p></div></div>${has ? `<div class="row"><b>Рівень ${l}</b><span>${inLv(S.sk[k])} зі ${LV} XP</span></div>${skbar(k)}<p class="lead tight">Кожна поділка в ${PART} XP приносить ${PART_COINS} монет.</p>` : ''}
${has ? goalsUI(k) : `<h3>Приклади цілей</h3><ul class="eg">${s.path.map(t => `<li>${t}</li>`).join('')}</ul><p class="lead tight">Свої цілі поставиш, коли додаси скіл.</p>`}
      <h3>${has ? 'Готові квести' : 'З чого почнемо'}</h3><ul class="ideas">${s.ideas.map(([n, d], i) => { const on = has ? S.qs.some(q => q.name === n) : pick.includes(i); return `<li><span><b>${n}</b>${reward(d)}</span><button class="box px" id="id${i}" data-a="idea" data-v="${i}" aria-pressed="${on}" ${has && on ? 'disabled' : ''} aria-label="Додати квест: ${n}">${on ? IC.check : IC.plus}</button></li>`; }).join('')}</ul>
      ${has ? '' : '<button class="main px" id="nx" data-a="learn">Додати скіл</button>'}${has && !s.base ? `<button class="ghost px" id="fg" data-a="forget" data-v="${k}">Прибрати скіл</button>` : ''}${has ? close('Закрити') : `<button class="ghost px" id="bk" data-a="${from || 'catalog'}">${from ? 'До розмови' : 'До каталогу'}</button>`}`;
    },
    catalog: () => `<h2>Обери свій скіл</h2><div class="tabs">${Object.entries(GROUPS).map(([g, n]) => `<button class="px" id="gr-${g}" data-a="group" data-v="${g}" aria-pressed="${group === g}">${n}</button>`).join('')}</div>
      <div class="own">${Object.values(SK).filter(s => s.group === group).map(s => `<button class="px" id="c-${s.id}" data-a="skill" data-v="${s.id}">${badge(s.id)}<span><b>${s.name}</b>${S.sk[s.id] != null ? 'Уже розвиваєш' : s.desc}</span></button>`).join('')}</div>${close('Закрити')}`,
  };

  const pack = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ ...S, coach: undefined }))));
  // Код міг пошкодитися або прийти від когось: лишаємо тільки відомі скіли, речі й числа.
  const safeLook = L => { const n = (x, max) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0, has = (o, k, d) => Object.hasOwn(o, String(k)) ? k : d; return { sex: L.sex === 'f' ? 'f' : 'm', hair: has(HAIR, L.hair, 'short'), beard: has(BEARDS, L.beard, 'none'), skin: n(L.skin, SKIN.length - 1), color: n(L.color, HAIRC.length - 1), eyes: n(L.eyes, EYES.length - 1) }; };
  const plan = q => { const days = Array.isArray(q.days) ? [0, 1, 2, 3, 4, 5, 6].filter(i => q.days.includes(i)) : []; return days.length && days.length < 7 ? { days } : q.n ? { n: Math.max(1, Math.min(6, Math.round(q.n) || 1)) } : {}; };
  function unpack(code) {
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, '')), c => c.charCodeAt(0)))), f = raw.demo ? fresh() : { ...newborn(), intro: null };
    if (![3, 4].includes(raw.v) || raw.intro) throw 0;
    if (raw.v === 3) raw.xp = longer(raw.xp);
    const num = (x, d, max = 1e6) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : d, str = (x, n) => String(x ?? '').slice(0, n), date = (x, d) => /^\d{4}-\d\d-\d\d$/.test(x) ? x : d;
    const skills = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => SK[k]).map(([k, x]) => [k, num(x, 0)])), pick = (x, list, d) => list.includes(x) ? x : d;
    const out = { ...f, tab: 'today', name: str(raw.name, 16), paid: !!raw.paid, sad: !!raw.sad, sk: { ...f.sk, ...skills(raw.sk) }, gone: skills(raw.gone), day: date(raw.day, f.day), first: date(raw.first, f.first), visits: (raw.visits || []).filter(x => date(x)), fb: { ...f.fb, sent: num(raw.fb?.sent, 0, 999) }, set: S.set };
    out.coins = Number.isFinite(raw.coins) ? Math.max(-1e4, Math.min(1e6, Math.round(raw.coins))) : f.coins; out.freeze = num(raw.freeze, f.freeze, FREEZE_MAX);
    for (const k of ['xp', 'topLv', 'streak', 'total', 'perfect', 'kills']) out[k] = num(raw[k], f[k]);
    out.hp = num(raw.hp, HP, HP); out.best = Math.max(out.streak, num(raw.best, 0)); out.got = NODES.map(x => x.id).filter(x => (raw.got || []).includes(x));
    { const id = pick(raw.boss?.id, BOSSES.map(b => b[0]), 'sofa'), lap = num(raw.boss?.lap, 0, 999), max = num(raw.boss?.max, 0, Math.max(100, bossHp(bossAt(id), lap))) || 100; out.boss = { id, max, lap, hp: Math.max(1, num(raw.boss?.hp, max, max)) }; }
    out.qs = (raw.qs || []).filter(q => out.sk[q.skill] != null && DIFF[q.diff]).map((q, i) => ({ id: i + 1, name: str(q.name, 40), skill: q.skill, diff: q.diff, done: !!q.done, heal: num(q.heal, 0, 1), hit: num(q.hit, DIFF[q.diff][1], 20), ...plan(q), runs: (Array.isArray(q.runs) ? q.runs : []).filter(x => date(x)).slice(-7) }));
    out.bad = { on: !!raw.bad?.on, list: (raw.bad?.list || []).slice(0, BAD_MAX).map((b, i) => ({ id: i + 1, name: str(b.name, 40), hp: num(b.hp, 1, 3) || 1, lost: (b.lost || []).map(x => num(x, 0, 3)) })) };
    out.past = (raw.past || []).slice(-6).map(p => [num(p[0], 0), num(p[1], 0)]); out.own = [...new Set([...f.own, ...(raw.own || []).filter(item)])]; out.chests = (raw.chests || []).map(c => ({ why: str(c.why, 60).replace(/[<>&"]/g, ''), coins: num(c.coins, 20, 1000), item: item(c.item) ? c.item : undefined, boss: c.boss ? 1 : 0, from: Object.hasOwn(TAUNTS, String(c.from)) ? c.from : undefined }));
    out.eq = Object.fromEntries(Object.entries(raw.eq || {}).filter(([slot, id]) => out.own.includes(slot + ':' + id))); out.eq.bg ??= 'meadow'; out.eq.body ??= 'linen';
    out.look = safeLook(raw.look || {}); delete out.eq.wear;
    out.rate = /^[0-9a-f]{32}$/.test(raw.rate?.key) ? { on: !!raw.rate.on, key: raw.rate.key } : S.rate;
    out.pets = Object.fromEntries(Object.entries(raw.pets || {}).filter(([k]) => PETS[k]).map(([k, p]) => [k, { name: str(p.name, 16), c: num(p.c, 0, PETC.length - 1), wear: out.own.includes('wear:' + p.wear) ? p.wear : 'none' }]));
    out.card = { title: str(raw.card?.title, 30), pick: (raw.card?.pick || []).filter(k => out.sk[k] != null).slice(0, 6), lv: Object.fromEntries(Object.entries(raw.card?.lv || {}).filter(([k]) => SK[k]).map(([k, x]) => [k, num(x, 0, 10)])) };
    out.goals = Object.fromEntries(Object.entries(raw.goals || {}).filter(([k, x]) => SK[k] && Array.isArray(x)).map(([k, x]) => { let n = 0; return [k, x.slice(0, 200).map((g, i) => ({ id: i + 1, t: str(g?.t, 60).trim(), done: date(g?.done, ''), paid: g?.paid ? 1 : 0 })).filter(g => g.t && (g.done || n++ < GOAL_MAX))]; }));
    out.goalPaid = Object.fromEntries(Object.entries(raw.goalPaid || {}).filter(([k, d]) => SK[k] && date(d)));
    { const d = raw.dare; out.dare = d && Object.hasOwn(DARES, d.k) && (d.k !== 'weak' || SK[d.s]) ? { k: d.k, n: num(d.n, 1, 99) || 1, s: SK[d.s] ? d.s : undefined, done: d.done ? 1 : 0 } : null; out.lastDare = ''; }
    out.tried = Object.fromEntries(TODO.filter(([k]) => raw.tried?.[k]).map(([k]) => [k, 1])); return out;
  }

  const TODO = [['tick', 'Виконай квест і вдар боса'], ['chest', 'Відкрий скриню'], ['wear', 'Одягни героя'], ['look', 'Зміни вигляд героя чи улюбленця'], ['skill', 'Додай скіл із каталогу'], ['bad', 'Увімкни спокуси'], ['goal', 'Постав ціль у будь-якому скілі'], ['card', 'Поділися карткою героя']];

  /* Полотна */
  function opts(k) {
    const sel = tryOn && item(tryOn), worn = sel?.slot === 'wear', eq = k === 'hero' && sel && !worn ? { ...S.eq, [sel.slot]: sel.id } : S.eq, d = doneN();
    return { bg: eq.bg, pet: eq.pet, eq, look: S.look, petLook: k === 'hero' && worn ? { ...petLook(eq.pet), wear: sel.id } : petLook(eq.pet), mood: k === 'card' || (k === 'hero' && sel) ? 'happy' : k === 'pic' ? ((sheet?.k === 'morning' ? (sheet.d || sheet.free) && !sheet.fell : d || !planN()) ? 'happy' : 'sad') : mood(), boss: k === 'home' ? S.boss.id : null, hit: k === 'home' ? hit : 0, rage: k === 'home' && !S.intro && rage(), ground: k === 'card' ? 85 : 0 };
  }
  const frame = () => document.querySelectorAll('[data-sc]').forEach(c => paint(c, opts(c.dataset.sc), still() ? 0 : T));
  const cards = () => document.querySelectorAll('[data-story]').forEach(story);
  function fit() {
    cards();
    document.querySelectorAll('[data-sc]').forEach(c => {
      const b = c.parentElement, k = c.dataset.sc === 'hero' ? 4 : 3; c.width = Math.ceil(b.clientWidth / k); c.height = Math.ceil(b.clientHeight / k); c.style.width = c.width * k + 'px';
    });
    document.querySelectorAll('[data-art]').forEach(c => {
      const [slot, id] = c.dataset.art.split(',');
      const put = (w, h, src, x, y) => { c.width = w; c.height = h; c.getContext('2d').drawImage(src, x, y); };
      if (slot === 'face') { const r = board?.[id]; if (r) put(26, 24, hero(r.eq, r.look, 'happy'), -9, -1); }
      else if (slot === 'hair' || slot === 'beard') put(30, 30, hero({}, { ...S.look, [slot]: id }), -7, -1);
      else if (slot === 'wear') put(24, 22, pet(S.eq.pet || 'chin', true, { ...petLook(S.eq.pet || 'chin'), wear: id }), -1, -2);
      else icon(c, slot, slot === 'chest' ? !!id : id, slot === 'pet' ? petLook(id) : { sex: S.look.sex });
      const big = c.closest('.glow'), max = big ? 132 : c.closest('.chestbar') ? 48 : c.closest('.loot') || slot === 'face' ? 52 : c.closest('.node') ? 56 : c.closest('.four') ? 62 : 78, k = Math.max(1, Math.min(big ? 5 : 4, (Math.max(c.width, c.height) > 39 ? Math.floor(max / Math.max(c.width, c.height) * 2) / 2 : Math.floor(max / Math.max(c.width, c.height))) || 1));
      c.style.width = c.width * k + 'px';
    });
    frame();
  }
  setInterval(() => { if (still()) { if (hit) { hit = 0; frame(); } return; } T++; if (hit) hit--; frame(); }, 130);
  addEventListener('resize', fit);

  function draw(keep = true) {
    LANG = S.set.lang;
    const tab = S.intro ? 'intro' : S.tab, bagY = keep ? $('.bag')?.scrollTop : 0;
    if (!S.intro) keepDare();
    const f = document.activeElement?.id, old = $('.scroller'), y = keep && old ? old.scrollTop : 0, sy = keep ? $('.sheet')?.scrollTop : 0, px = keep ? $('.places')?.scrollLeft : 0, ty = $('.talk')?.scrollTop;
    $('#view').innerHTML = `<div class="scroller v-${tab}">${VIEW[tab]()}</div>`; $('#nav').hidden = !!S.intro; $('.scroller').scrollTop = y; if (px && $('.places')) $('.places').scrollLeft = px; if (bagY && $('.bag')) $('.bag').scrollTop = bagY;
    $('#nav').innerHTML = [['today', 'Квести', 'quest'], ['skills', 'Скіли', 'skills'], ['hero', 'Герой', 'hero'], ['ach', 'Ачівки', 'cup'], ['card', 'Рейтинг', 'podium']].map(([k, n, i]) => `<button id="n-${k}" data-a="tab" data-v="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${IC[i]}${n}</button>`).join('');
    const o = $('#over'), open = sheet || full;
    o.hidden = !open; o.className = full ? 'full' : '';
    o.innerHTML = full ? `<button id="fx" data-a="unfull" aria-label="Закрити картку">${card()}</button>` : sheet ? `<div class="sheet ${sheet.shown ? '' : 'in'} ${sheet.k === 'coach' ? 'chat' : ''}" role="dialog" aria-modal="true" aria-label="Вікно">${SHEET[sheet.k](sheet)}</div>` : '';
    if (sheet) { sheet.shown = true; $('.sheet').scrollTop = sy || 0; }
    const say = $('.talk'), len = `${S.coach.log.at(-1)?.id},${waiting},${S.coach.ok},${!!sheet?.opt}`; if (say) { fit(); say.scrollTop = sheet.len === len ? ty : say.scrollHeight; sheet.len = len; }
    $('#view').inert = $('#nav').inert = !!open;
    $('#todo').innerHTML = TODO.map(([k, t]) => `<li class="${S.tried[k] ? 'ok' : ''}"><i class="px">${S.tried[k] ? IC.check : ''}</i>${t}</li>`).join('');
    if (f) (document.getElementById(f) || (sheet && $('.sheet button')))?.focus({ preventScroll: true }); if (f === 'cm') $('#cm')?.setSelectionRange(999, 999);
    $('#note').textContent = S.demo ? 'Квести, рівні й монети тут вигадані для прикладу. Зміни зберігаються лише у твоєму браузері.' : S.coach.ok === 1 ? 'Прогрес зберігається в цьому браузері. У рейтинг і до ШІ йде лише те, на що ти погодишся.' : S.rate.on ? 'Прогрес зберігається в цьому браузері. У рейтинг ідуть лише ім’я, вигляд героя й рівні.' : 'Прогрес зберігається лише в цьому браузері. Код збереження є в налаштуваннях.';
    document.documentElement.lang = LANG; document.body.dataset.mode = S.set.theme; document.body.classList.toggle('still', !S.set.motion);
    translate($('main')); fit(); save();
  }
  const show = k => { sheet = k; $('#toast').className = ''; draw(false); ($('#mn') || $('#nx') || $('.sheet button'))?.focus({ preventScroll: true }); };
  // Сама відкривається лише одна скриня, решта чекає на екрані квестів
  const pop = first => { if (sheet) return; if (first && S.chests.length) show({ k: 'chest', c: S.chests[0] }); else if (gifts.length) show(gifts.shift()); };
  const toast = t => { const e = $('#toast'); e.uk = null; e.textContent = tr(t); e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => e.className = '', 2000); };

  /* Звук: короткі сигнали без файлів */
  const NOTES = { hit: [[240, .05], [150, .08]], coin: [[880, .06], [1320, .12]], level: [[523, .08], [659, .08], [784, .08], [1047, .18]], slip: [[200, .1], [130, .18]] };
  let audio;
  const beep = k => {
    if (!S.set.sound) return;
    try {
      audio ??= new AudioContext(); audio.resume(); let t = audio.currentTime + .01;
      for (const [f, d] of NOTES[k]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); t += d; }
    } catch {}
  };

  /* Правила */
  function rewards() {
    const lv = level(S.xp).lv;
    if (S.topLv < lv) beep('level');
    while (S.topLv < lv) S.chests.push({ why: `Рівень ${++S.topLv}!`, coins: 50 });
    S.best = Math.max(S.best, S.streak); const ids = [];
    for (const x of NODES) if (!got(x.id) && ready(x) && x.v(S) >= x.n) { S.got.push(x.id); ids.push(x.id); if (typeof x.prize === 'number') S.coins += x.prize; else if (!S.own.includes(x.prize)) S.own.push(x.prize); }
    if (ids.length) gifts.push({ k: 'ach', ids });
  }
  // Хмаринка боса: з’являється сама час від часу та після удару
  function talk(kind) {
    if (!taunting() || S.intro) return;
    speech = kind === null ? '' : kind ? speak(S.boss.id, kind) : nowSay(); const e = $('#say'); if (!e) return;
    e.uk = null; e.textContent = tr(speech); e.hidden = !speech; clearTimeout(talk.t); talk.t = setTimeout(() => talk(speech ? null : ''), speech ? 8000 : 14000);
  }
  const float = (t, cls = '') => { const e = document.createElement('span'); e.className = `dmg ${cls}`; e.textContent = t; $('.stage')?.append(e); };
  function slip(id) {
    const b = S.bad.list.find(x => x.id === id), loss = Math.min(b.hp, S.hp);
    b.lost.push(loss); S.hp -= loss; log = S.hp <= 0 ? ZERO : `${b.name}: −${loss} HP. Чесно відмічено.`;
    beep('slip'); draw(); if (loss) float(`−${loss}`, 'hurt');
  }
  function addBad(name, hp) {
    if (S.bad.list.length < BAD_MAX && !S.bad.list.some(b => b.name === name)) S.bad.list.push({ id: Math.max(0, ...S.bad.list.map(b => b.id)) + 1, name, hp, lost: [] });
    draw();
  }
  function addGoal(k, text) {
    const t = text.trim().slice(0, 60); if (!t) return;
    if (active(k).length >= GOAL_MAX) return toast(`Активних цілей уже ${GOAL_MAX}. Спершу виконай або прибери одну`);
    if (active(k).some(g => [g.t, tr(g.t)].includes(t))) return toast('Така ціль уже є');
    (S.goals[k] ??= []).push({ id: Math.max(0, ...goalsOf(k).map(g => g.id)) + 1, t, done: '', paid: 0 }); S.tried.goal = 1; draw();
  }
  function checkGoal(k, id) {
    const g = goalsOf(k).find(x => x.id === id), today = dayKey();
    if (g.done) { if (active(k).length >= GOAL_MAX) return toast(`Активних цілей уже ${GOAL_MAX}. Спершу виконай або прибери одну`); g.done = ''; draw(); return; }
    // Та сама ціль дає скриню лише раз, навіть якщо зняти й знову поставити галочку
    const pay = !g.paid && (!S.goalPaid[k] || daysFrom(S.goalPaid[k], today) >= GOAL_DAYS); g.done = today;
    if (pay) { g.paid = 1; S.goalPaid[k] = today; S.chests.push({ why: 'Ціль досягнуто!', coins: GOAL_COINS }); }
    rewards(); beep('level'); draw(); toast(pay ? 'Ціль досягнуто! Скриня чекає в квестах' : 'Ціль досягнуто!');
  }
  function tick(id) {
    const m = S.qs.find(x => x.id === id), [, xp, co] = DIFF[m.diff], k = m.done ? -1 : 1, was = slv(m.skill), parts = Math.floor(S.sk[m.skill] / PART);
    m.done = !m.done; S.xp = Math.max(0, S.xp + k * xp); S.coins += k * co; S.sk[m.skill] = Math.max(0, S.sk[m.skill] + k * xp); S.total += k;
    const got = Math.floor(S.sk[m.skill] / PART) - parts; S.coins += got * PART_COINS; // після скасування баланс може стати від’ємним: витрачене не з’являється знову
    if (k > 0) { m.heal = Math.min(1, HP - S.hp); S.hp += m.heal; } else S.hp = Math.max(0, S.hp - (m.heal || 0));
    const weak = m.skill === weakOf(S.boss.id); let dmg = k > 0 ? dmgOf(m) : m.hit ?? xp, dared = false;
    if (k > 0) { m.hit = dmg; const d = S.dare; if (d && !d.done && DARES[d.k].v(d) >= d.n) { d.done = 1; dared = true; dmg += DARE.hit; S.coins += DARE.coins; } }
    S.boss.hp = Math.min(bossMax(), S.boss.hp - k * dmg);
    if (k < 0) { log = S.coins < 0 ? 'Удар скасовано. Ці монети вже витрачено, тож баланс нижче нуля.' : 'Удар скасовано.'; draw(); return; }
    S.tried.tick = 1; S.sad = false; hit = 5; beep('hit'); log = `Удар на ${dmg}!${dared ? ` Виклик виконано: +${DARE.coins} монет.` : weak ? ' Слабке місце!' : ''} ${SK[m.skill].name}: +${xp} XP.${got > 0 ? ` Поділка скіла: +${PART_COINS} монет.` : ''}`;
    if (slv(m.skill) > was) toast(`${SK[m.skill].name}: рівень ${slv(m.skill)}`);
    if (S.boss.hp <= 0) {
      const pool = ITEMS.filter(i => i.price && i.price < DROP && !S.own.includes(i.key)), it = pool[Math.floor(Math.random() * pool.length)];
      S.chests.push({ why: `${BOSS[S.boss.id].name}: перемога!`, coins: bossCoins(bossMax()), item: it?.key, boss: 1, from: S.boss.id }); S.kills++;
      const lap = lapNo(); S.boss = bossNext(); log = S.boss.lap > lap ? `Усіх босів здолано! Починається коло ${S.boss.lap + 1}, HP босів більше.` : `Боса здолано! Наступний: ${BOSS[S.boss.id].name}.`;
    }
    if (planN() > 2 && allDone() && !S.paid) { S.paid = true; S.perfect++; S.chests.push({ why: 'Усі квести закрито!', coins: 20 }); }
    rewards(); draw(); talk(S.boss.hp === bossMax() || allDone() ? '' : rage() ? 'low' : 'hit');
    float(`−${dmg}`);
    clearTimeout(timer); timer = setTimeout(() => { if (!sheet && S.tab === 'today' && !full) pop(true); }, 1100);
  }

  // Герой упав: кожен скіл втрачає 1 рівень (100 XP, не нижче нуля), HP знову повне. Рівень героя, монети й речі лишаються.
  function fall() {
    const lost = mine().filter(k => S.sk[k] > 0).map(k => { const a = slv(k); S.sk[k] = Math.max(0, S.sk[k] - LV); return [k, a, slv(k)]; });
    S.hp = HP; log = lost.length ? 'HP впало до нуля, і всі скіли втратили 1 рівень. Рівень героя, монети й речі лишилися.' : 'HP впало до нуля. Герой відпочив і починає знову.'; return lost;
  }
  // Закрити день. gap: скільки діб минуло; кожен день, де щось заплановано й нічого не зроблено, забирає MISS здоров’я, серія згорає.
  function closeDay(gap) {
    const d = doneN(), n = planN(), rest = S.set.rest, t = now(), plans = [[d, n]]; S.qs.forEach(m => { if (m.done) m.runs = [...(m.runs || []).filter(x => x !== t), t].slice(-7); });
    for (let i = 1; i < Math.min(gap, 1000); i++) { const x = shift(t, i); plans.push([0, S.qs.filter(m => due(m, x)).length]); }
    const missed = plans.filter(([a, b]) => !a && b).length, free = !d && !missed, clean = d && badOn() && !slips(), dead = !rest && S.hp <= 0; let won = false, used = false, fell = null;
    if (d || !rest) S.past.push([d, n]); if (!rest) S.past.push(...plans.slice(1).slice(-6)); S.past = S.past.slice(-6);
    if (d) { S.streak++; S.hp = Math.min(HP, S.hp + 2 + (clean ? CLEAN.hp : 0)); if (clean) S.coins += CLEAN.coins; if (S.streak % FREEZE_DAYS === 0 && S.freeze < FREEZE_MAX) { S.freeze++; won = true; } log = clean ? `День без зривів: +${CLEAN.hp} HP і ${CLEAN.coins} монет.` : 'Герой відпочив і готовий до справ.'; }
    if (free) log = rest ? 'Режим відпочинку: серію і здоров’я збережено.' : 'Вільний день: HP і серія збереглися.';
    rewards();
    if (missed > 0) {
      if (rest) log = 'Режим відпочинку: серію і здоров’я збережено.';
      else if (S.freeze >= missed) { S.freeze -= missed; used = true; log = 'Заморозка врятувала серію.'; }
      else { const lost = MISS * missed; S.streak = 0; S.hp -= lost; log = missed > 1 ? `Пропущено днів: ${missed}. Герой втратив ${lost} HP.` : `Без квестів герой втратив ${lost} HP.`; const heal = Math.min(bossMax() - S.boss.hp, Math.round(bossMax() * REGEN) * missed); if (heal > 0) { S.boss.hp += heal; log += ` Бос відновив ${heal} HP.`; } }
    }
    if (dead || (!rest && S.hp <= 0)) fell = fall(); // навіть довга перерва коштує лише одного падіння
    S.sad = missed > 0 && !rest; S.paid = false; S.lastDare = S.dare?.k || ''; S.dare = null; S.qs.forEach(m => m.done = false); S.bad.list.forEach(b => b.lost = []);
    const text = log; if (won && missed <= 0) log = `Серія ${S.streak} днів: +1 заморозка в запас.`;
    return { d, n, free, text, won, used, fell, say: speak(S.boss.id, S.sad ? 'back' : 'idle') };
  }
  // Справжня гра: перевірити, чи настала нова доба
  function roll() {
    if (S.demo || S.intro || sheet || full) return;
    const t = dayKey(), gap = daysFrom(S.day, t); if (gap <= 0) return;
    clearTimeout(timer); const r = closeDay(gap); S.day = t; if (!S.visits.includes(t)) S.visits.push(t); S.tab = 'today'; tryOn = null; show({ k: 'morning', ...r });
  }
  const clear = s => { clearTimeout(timer); speech = ''; clearTimeout(talk.t); talk.t = setTimeout(() => talk(''), 1200); S = s; tryOn = sheet = null; gifts = []; full = editLv = false; style = ''; log = ''; hit = 0; draw(false); };

  const DO = {
    step: v => { $('#toast').className = ''; S.intro.step = +v; if (+v === 3) { const ok = offers().map(o => o.key); S.intro.quests = S.intro.quests?.filter(k => ok.includes(k)); if (!S.intro.quests?.length || S.intro.for !== S.intro.skills.join()) S.intro.quests = suggest(); S.intro.for = S.intro.skills.join(); } draw(false); },
    introskill: k => { const p = S.intro.skills; if (p.includes(k)) S.intro.skills = p.filter(x => x !== k); else if (p.length < OWN_MAX) p.push(k); else toast('Для старту досить двох. Решту додаси згодом'); draw(); },
    introquest: k => { const p = S.intro.quests; if (p.includes(k)) S.intro.quests = p.filter(x => x !== k); else if (p.length < Q_MAX) p.push(k); else toast('П’ять квестів це максимум для старту'); draw(); },
    begin: () => {
      const I = S.intro; I.skills.forEach(k => S.sk[k] = 0); S.qs = offers().filter(o => I.quests.includes(o.key)).map((o, i) => ({ id: i + 1, name: o.name, skill: o.k, diff: o.diff, done: false }));
      S.card.pick = [...I.skills, 'health', 'power', 'mind', 'order', 'social', 'money'].slice(0, 6); S.intro = null; S.tab = 'today'; S.tried = {}; S.day = S.first = dayKey(); S.visits = [S.day]; navigator.storage?.persist?.().catch(() => {});
      log = 'Диван-ненажера краде твій час. Виконай квест, щоб ударити!'; draw(false); talk(''); $('.tick')?.focus({ preventScroll: true });
    },
    install: async () => { const e = installer; installer = null; try { e.prompt(); await e.userChoice; } catch {} draw(); },
    feedback: () => show({ k: 'feedback' }), fb: v => { const [k, x] = v.split(','); S.fb[k] = S.fb[k] === x ? '' : x; draw(); },
    sendfb: async () => {
      if (!navigator.share) return DO.copyfb();
      try { await navigator.share({ text: fbText().split('\n').map(tr).join('\n') }); fbDone('Дякуємо за відгук'); } catch (e) { if (e.name !== 'AbortError') DO.copyfb(); }
    },
    copyfb: async () => {
      const text = fbText().split('\n').map(tr).join('\n');
      try { await navigator.clipboard.writeText(text); fbDone('Відгук скопійовано. Встав його в чат'); } catch { const t = $('#fbad'); if (t) { t.insertAdjacentHTML('afterend', '<textarea class="px" id="fall" rows="6" readonly aria-label="Текст відгуку"></textarea>'); $('#fall').value = text; $('#fall').select(); } toast('Скопіюй виділений текст вручну'); }
    },
    demo: () => clear({ ...fresh(), set: S.set, rate: S.rate }), restart: () => show({ k: 'restart' }), later: () => show({ k: 'later' }), streak: () => show({ k: 'streak' }), backup: () => show({ k: 'backup' }),
    copy: async () => { try { await navigator.clipboard.writeText($('#bc').value); toast('Код скопійовано'); } catch { $('#bc').focus(); $('#bc').select(); toast('Скопіюй виділений код вручну'); } },
    tab: v => { speech = ''; clearTimeout(talk.t); if (v === 'today') talk.t = setTimeout(() => talk(''), 1200); $('#toast').className = ''; S.tab = v; tryOn = null; editLv = false; style = ''; log = ''; draw(false); if (v === 'card') { part = ''; sync(); } },
    part: v => { part = v; draw(false); if (!v) sync(); }, by: v => { by = v; draw(); }, rerate: () => sync(),
    leave: async () => { if (await sync('DELETE')) { S.rate = { on: false, key: '' }; sent = ''; draw(); toast('Твій запис видалено'); } else toast('Не вдалося. Спробуй ще раз'); },
    tick: v => tick(+v),
    edit: v => show({ k: 'edit', m: S.qs.find(m => m.id === +v) || { id: 0, name: '', skill: 'health', diff: 'mid' } }),
    del: v => { S.qs = S.qs.filter(m => m.id !== +v); sheet = null; draw(); toast('Квест видалено'); },
    goalidea: v => addGoal(sheet.id, SK[sheet.id].path[v]), goal: v => checkGoal(sheet.id, +v), goaldel: v => { S.goals[sheet.id] = goalsOf(sheet.id).filter(g => g.id !== +v); draw(); },
    close: () => { const k = sheet; sheet = null; draw(); if (k) pop(); },
    end: () => show({ k: 'end' }),
    next: () => { const t = shift(now(), 1), r = closeDay(1); S.day = t; sheet = null; if (r.fell) return show({ k: 'morning', ...r }); draw(false); pop(); },
    bosses: () => show({ k: 'bosses' }), node: v => show({ k: 'node', id: v }), tree: () => { sheet = null; DO.tab('ach'); },
    slip: v => slip(+v),
    unslip: v => { S.hp = Math.min(HP, S.hp + S.bad.list.find(b => b.id === +v).lost.pop()); log = 'Зрив скасовано.'; draw(); if (!$(`#u${v}`)) $(`#b${v}`).focus({ preventScroll: true }); },
    bad: () => show({ k: 'bad' }), badadd: v => addBad(...BAD[v]),
    baddel: v => { S.bad.list = S.bad.list.filter(b => b.id !== +v); if (!S.bad.list.length) S.bad.on = false; draw(); },
    badhp: v => { const [id, h] = v.split(',').map(Number); S.bad.list.find(b => b.id === id).hp = h; draw(); },
    badon: () => { S.bad.on = true; S.tried.bad = 1; sheet = null; draw(); toast('Спокуси під квестами'); },
    badoff: () => { S.bad.on = false; sheet = null; draw(); toast('Спокуси вимкнено, список збережено'); },
    chest: () => show({ k: 'chest', c: S.chests[0] }),
    openchest: () => { beep('coin'); const c = S.chests.shift(); S.coins += c.coins; if (c.item) { if (S.own.includes(c.item)) { delete c.item; S.coins += 50; c.coins += 50; } else S.own.push(c.item); } rewards(); S.tried.chest = 1; show({ k: 'chest', c, open: true, shown: true }); },
    slot: v => { S.slot = v; tryOn = null; draw(); }, style: v => { style = v; tryOn = null; draw(false); },
    try: v => { tryOn = v; draw(); },
    look: v => { const [k, x] = v.split(','); S.look[k] = isNaN(x) ? x : +x; S.tried.look = 1; draw(); },
    random: () => { const any = a => a[Math.floor(Math.random() * a.length)], n = a => Math.floor(Math.random() * a.length), sex = any(['m', 'f']); S.look = { sex, skin: any(SKIN_ORDER.slice(0, 8)), hair: any(Object.keys(HAIR)), color: n(HAIRC), eyes: n(EYES), beard: sex === 'm' ? any(Object.keys(BEARDS)) : 'none' }; S.tried.look = 1; draw(); },
    petpick: v => { S.eq.pet = v; tryOn = null; draw(); }, morepets: () => { style = ''; S.slot = 'pet'; draw(false); },
    trywear: v => { const i = item('wear:' + v); if (v === 'none' || S.own.includes(i.key)) { tryOn = null; DO.petlook('wear,' + v); } else { tryOn = i.key; draw(); } },
    petlook: v => { const [k, x] = v.split(','), id = S.eq.pet; S.pets[id] = { ...petLook(id), [k]: isNaN(x) ? x : +x }; S.tried.look = 1; draw(); },
    settings: () => show({ k: 'settings' }), guide: () => show({ k: 'guide' }),
    coach: () => { greet(); S.coach.unread = 0; show({ k: 'coach', text: '' }); }, coachask: k => ask(tr(ASKS[k]), k), coachopt: () => { sheet.opt = !sheet.opt; draw(); },
    coachai: v => { S.coach.ok = +v; if (!S.coach.key) S.coach.key = newKey(); draw(); }, coachh: id => show({ k: 'skill', id, pick: [0], from: 'coach' }),
    coachclear: () => { Object.assign(S.coach, { log: [], seen: '', later: null, last: null }); sheet.opt = false; greet(); draw(); toast('Розмову очищено'); },
    coachq: v => { const [id, i] = v.split(',').map(Number), q = S.coach.log.find(m => m.id === id).q[i]; S.qs.push({ ...q, id: Math.max(0, ...S.qs.map(x => x.id)) + 1, done: false }); S.coach.last = { n: q.name, d: now() }; draw(); toast(q.days && !q.days.includes(wday(now())) ? 'Квест з’явиться у свій день' : 'Квест на дошці'); },
    set: v => { const [k, x] = v.split(','); S.set[k] = x; if (k === 'lang') log = ''; draw(); },
    flip: k => { S.set[k] = !S.set[k]; draw(); if (k === 'sound') beep('coin'); },
    on: () => { const i = item(tryOn); S.eq[i.slot] = i.id; tryOn = null; S.tried.wear = 1; draw(); },
    off: () => { delete S.eq[item(tryOn).slot]; tryOn = null; draw(); },
    buy: () => { beep('coin'); const i = item(tryOn); S.coins -= i.price; S.own.push(i.key); if (i.slot === 'wear') S.pets[S.eq.pet] = { ...petLook(S.eq.pet), wear: i.id }; else S.eq[i.slot] = i.id; tryOn = null; S.tried.wear = 1; rewards(); draw(); if (gifts.length) pop(); else toast(`${i.name}: твоє`); },
    wearnow: v => { const i = item(v); S.eq[i.slot] = i.id; S.tried.wear = 1; sheet = null; draw(); pop(); },
    catalog: () => show({ k: 'catalog' }), group: v => { group = v; draw(); }, skill: id => show({ k: 'skill', id, pick: [0] }),
    idea: v => { const s = SK[sheet.id], i = +v; if (S.sk[s.id] != null) { addQ(s, i); draw(); } else { sheet.pick = sheet.pick.includes(i) ? sheet.pick.filter(x => x !== i) : [...sheet.pick, i]; draw(); } },
    learn: () => { const s = SK[sheet.id]; S.sk[s.id] = S.gone[s.id] ?? 0; delete S.gone[s.id]; sheet.pick.forEach(i => addQ(s, i)); if (S.card.pick.length < 6) S.card.pick.push(s.id); S.tried.skill = 1; sheet = null; rewards(); S.tab = 'skills'; draw(false); if (gifts.length) pop(); else toast(`${s.name}: новий скіл`); },
    forget: v => { S.gone[v] = S.sk[v]; delete S.sk[v]; S.qs = S.qs.filter(q => q.skill !== v); S.card.pick = S.card.pick.filter(k => k !== v); sheet = null; draw(); toast('Скіл прибрано, прогрес збережено'); },
    full: () => { full = true; $('#toast').className = ''; S.tried.card = 1; draw(); $('#fx').focus(); }, unfull: () => { full = false; draw(); $('#open')?.focus({ preventScroll: true }); },
    share: () => {
      const file = picture(); S.tried.card = 1; save(); if (!navigator.canShare?.({ files: [file] })) return DO.savepic(file);
      navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') DO.savepic(file); });
    },
    savepic: f => { const file = f instanceof File ? f : picture(); URL.revokeObjectURL(picUrl); picUrl = URL.createObjectURL(file); S.tried.card = 1; show({ k: 'pic', file, url: picUrl }); },
    download: () => { const a = document.createElement('a'); a.href = sheet.url; a.download = sheet.file.name; a.click(); toast('Картинку збережено в завантаження'); },
    copypic: async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': sheet.file })]); toast('Картинку скопійовано'); } catch { toast('Не вдалося скопіювати. Завантаж картинку'); } },
    editlv: () => { editLv = true; draw(); },
    pick: k => { const p = S.card.pick; if (p.includes(k)) S.card.pick = p.filter(x => x !== k); else if (p.length < 6) p.push(k); else toast('На картці вміщається шість'); draw(); },
    lv: v => { const [k, d] = v.split(','); S.card.lv[k] = Math.min(10, Math.max(0, cardLv(k) + +d)); draw(); },
    reset: () => clear({ ...newborn(), set: S.set, rate: S.rate }),
  };
  const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  let picUrl = '';
  async function join(name) {
    if (!name || busy) return; S.name = name; joinName = null;
    S.rate = { on: true, key: S.rate.key || newKey() };
    if (await sync()) toast('Ти в рейтингу'); else { S.rate.on = false; draw(); }
  }
  const fbDone = t => { S.fb.sent = Math.max(1, S.visits.length); sheet = null; draw(); toast(t); };
  const addQ = (s, i) => { const [name, diff] = s.ideas[i]; if (!S.qs.some(q => q.name === name)) S.qs.push({ id: Math.max(0, ...S.qs.map(q => q.id)) + 1, name, skill: s.id, diff, done: false }); };

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) DO[b.dataset.a](b.dataset.v); else if (e.target.id === 'over') full ? DO.unfull() : DO.close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (full) DO.unfull(); else if (sheet) DO.close(); } });
  document.addEventListener('input', e => {
    const { id, value } = e.target, p = S.eq.pet;
    if (id === 'fgood' || id === 'fbad') { S.fb[id.slice(1)] = value; save(); }
    if (id === 'hn') { S.name = value.trim(); save(); } if (id === 'pn') { S.pets[p] = { ...petLook(p), name: value.trim() }; save(); } if (['hn', 'pn'].includes(id)) { const c = $('.cap'), t = capText(); if (c) { c.textContent = t; c.hidden = !t; } } if (id === 'rt' && value) { S.set.time = value; save(); }
    if (id === 'jn') joinName = value; if (id === 'cm') sheet.text = value; if (e.target.id === 'ct') { S.card.title = e.target.value; cards(); save(); } });
  document.addEventListener('change', e => { const { name, value } = e.target; if (name === 'wh') for (const k of ['days', 'week']) $('#w-' + k).hidden = value !== k; if (name === 'wh' || name === 'dy') $('#werr').textContent = ''; });
  document.addEventListener('submit', e => {
    e.preventDefault(); if (e.target.id === 'rf') { try { const n = unpack($('#rc').value); clear(n); toast('Героя відновлено'); roll(); } catch { $('#rerr').textContent = tr('Код не підійшов. Скопіюй його повністю й спробуй ще раз.'); } return; }
    if (e.target.id === 'jf') { join($('#jn').value.trim()); return; }
    if (e.target.id === 'cf') { ask($('#cm').value); return; }
    if (e.target.id === 'gf') { addGoal(sheet.id, $('#gn').value); return; }
    if (e.target.id === 'bf') { const n = $('#bn').value.trim(); if (n) { $('#bn').value = ''; addBad(n, 1); } return; }
    const F = new FormData(e.target), m = sheet.m, name = $('#mn').value.trim(); if (!name) return;
    const x = { name: name === tr(m.name) ? m.name : name, skill: F.get('sk') || m.skill, diff: F.get('df') || m.diff, days: undefined, n: undefined }, wh = F.get('wh'), dy = F.getAll('dy').map(Number);
    if (wh === 'days') { if (!dy.length) { $('#werr').textContent = tr('Обери хоча б один день.'); return; } if (dy.length < 7) x.days = dy; } if (wh === 'week') x.n = +F.get('wn');
    if (m.id) Object.assign(m, x); else S.qs.push({ id: Math.max(0, ...S.qs.map(q => q.id)) + 1, done: false, ...x });
    sheet = null; draw(); toast(m.id ? 'Збережено' : x.days && !x.days.includes(wday(now())) ? 'Квест з’явиться у свій день' : 'Квест на дошці');
  });

  // Версія 2 мала у 5 разів більший XP. Рівні героя й скілів при переході не змінюються.
  const convert = s => {
    const sk = x => { const l = Math.floor(x / 100), p = x % 100; return l ? (l - 1) * LV + Math.max(1, p) : Math.floor(p / 5); }, all = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, sk(x)]));
    return { ...s, v: 3, xp: Math.floor(s.xp / 5), boss: { ...s.boss, hp: Math.max(1, Math.ceil(s.boss.hp / 5)) }, sk: all(s.sk), gone: all(s.gone) };
  };
  // Версія 3 мала коротшу криву рівнів героя. Рівень і частка шляху до наступного лишаються ті самі.
  const longer = x => { const o = level(Number.isFinite(x) ? Math.max(0, Math.min(1e5, x)) : 0, l => 12 + 4 * l); let t = 0; for (let l = 1; l < o.lv; l++) t += need(l); return t + Math.floor(o.cur / o.max * need(o.lv)); };
  const start = d => {
    let s = d?.v ? d : null; try { s ??= JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (s?.v === 2) s = convert(s);
    if (s?.v === 3) s = { ...s, v: 4, xp: longer(s.xp) };
    if (s?.v === 4) { const f = fresh(); S = { ...f, goals: {}, got: [], best: s.streak || 0, ...s, own: [...new Set([...f.own, ...(s.own || [])])], look: { ...f.look, ...s.look }, fb: { ...f.fb, ...s.fb }, coach: { ...f.coach, ...s.coach }, set: { ...f.set, ...s.set } }; }
    draw(false); talk.t = setTimeout(() => talk(''), 1200); if (!S.demo && !S.intro && !S.visits.includes(dayKey()) && S.day === dayKey()) S.visits.push(dayKey()); roll();
    if (S.tab === 'card') sync(); else if (inRate()) sync('POST', true);
  };
  document.fonts?.ready.then(cards); document.fonts?.addEventListener?.('loadingdone', cards);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) roll(); else if (inRate() && !busy && !sent.includes(`"xp":${S.xp},`)) sync('POST', true); }); // досвід змінився: рейтинг оновлюється, коли гру згортають
  setInterval(roll, 60000);
  if (WEB) {
    document.documentElement.classList.add('web');
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (S.intro?.step === 0 || sheet?.k === 'settings') draw(); });
    addEventListener('appinstalled', () => { installer = null; draw(); });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const hot = window.claude?.hot; hot?.snapshot?.(() => S); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
