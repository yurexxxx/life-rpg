// Правила гри. Один файл для телефона й сервера: гра показує результат одразу, сервер тими самими правилами перераховує його.
// Тут немає екрана, мережі й сховища. Стан гри лежить у S, його задає use(s). Кожна зміна гри це дія run(s, { t, at, ... }).
// Випадковість береться з S.seed, а час із дії, тому однакові дії завжди дають однаковий результат.
const RULES = (SK => {
  let S, clock = null, skew = 0;
  const use = s => S = s, setSkew = ms => { skew = ms; }, time = () => clock ?? Date.now() + skew; // skew: на скільки годинник телефона розходиться із сервером
  const rnd = () => { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = S.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const DIFF = { easy: ['Легкий', 2, 5], mid: ['Звичайний', 5, 10], hard: ['Важкий', 10, 20] };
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
    S.dare = list[Math.floor(rnd() * list.length)] || null;
  }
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
  // Гілка ачівок: id, попередня, картинка, назва, умова, скільки, лічильник, нагорода (монети або річ, яку не продають).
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
  const DROP = 1000, rar = p => p < 300 ? 0 : p < DROP ? 1 : p < 2500 ? 2 : 3;
  const item = k => ITEMS.find(i => i.key === k);
  // Скільки XP треба від рівня l до наступного. Старт швидкий, далі крива крутішає: 10 рівень це 600 XP, 20-й 3610, 40-й 24830.
  const need = l => 10 + 5 * l + l * l;
  const level = (xp, f = need) => { let lv = 1; while (xp >= f(lv)) xp -= f(lv++); return { lv, cur: xp, max: f(lv) }; };
  // Справжня гра йде за датами, новий день починається о 4:00. Приклад (demo) гортає дні кнопкою.
  const pad = x => String(x).padStart(2, '0');
  // tz: часовий пояс акаунта. Без акаунта діє годинник пристрою.
  const dayKey = () => { const t = time() - 4 * 36e5; if (S?.tz) return local(t, S.tz).day; const d = new Date(t); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(pad).join('-'); };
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
  // fresh: приклад із 7 рівнем. newborn: чистий старт із першим запуском (intro).
  const fresh = () => ({
    demo: true, intro: null, day: '', first: '', visits: [], fb: { fun: '', on: '', good: '', bad: '', sent: 0, skip: 0, no: 0 },
    v: 4, seed: Math.floor(Math.random() * 2 ** 32) | 0, tab: 'today', xp: 312, topLv: 7, hp: 42, coins: 95, streak: 6, freeze: 1, total: 53, best: 6, perfect: 0, kills: 0, got: ['go', 'p1', 'm1'], paid: false, sad: false,
    boss: { id: 'sofa', hp: 22, max: 40, lap: 0 }, chests: [], dare: null, lastDare: '', bad: { on: false, list: [] },
    sk: { health: 735, power: 531, mind: 457, order: 612, social: 348, money: 219, eng: 262 }, gone: {},
    past: [[4, 5], [3, 5], [4, 5], [4, 5], [3, 5], [4, 5]],
    qs: [['Тренування', 'power', 'hard'], ['Англійська, 20 хвилин', 'eng', 'mid'], ['Випити 2 літри води', 'health', 'easy'], ['Прочитати 10 сторінок', 'mind', 'mid'], ['Записати витрати за день', 'money', 'easy']].map(([name, skill, diff], i) => ({ id: i + 1, name, skill, diff, done: false, ...(i ? {} : { n: 3 }) })),
    own: ITEMS.filter(i => i.price === 0).map(i => i.key), eq: { head: 'band', body: 'linen', arm: 'wood', pet: 'chin', bg: 'meadow' }, look: { hair: 'short', color: 0, skin: 0, eyes: 0, sex: 'm', beard: 'none' }, name: '', pets: {},
    set: { theme: 'auto', lang: 'uk', motion: true, sound: false, taunts: true, rest: false, remind: false, time: '20:00' },
    slot: 'head', card: { title: 'Мої рівні скілів', pick: ['eng', 'mind', 'power', 'health', 'order', 'money'] }, tried: {}, rate: { on: false }, coach: { ok: 0, log: [], seen: '', asked: 0, later: null, last: null, unread: 0 },
    goals: { eng: [{ id: 1, t: 'Вивчити 300 слів', done: '2026-12-14', paid: 1 }, { id: 2, t: 'Просто розповісти про себе', done: '', paid: 0 }], power: [{ id: 1, t: '10 віджимань поспіль', done: '', paid: 0 }] }, goalPaid: {},
  });
  const OWN_MAX = 2, Q_MAX = 5;
  const newborn = () => ({ ...fresh(), demo: false, intro: { step: 0, skills: [], quests: null }, day: dayKey(), first: dayKey(), visits: [dayKey()], xp: 0, topLv: 1, hp: HP, coins: 0, streak: 0, best: 0, total: 0, got: [], boss: { id: 'sofa', hp: bossHp(0, 0), max: bossHp(0, 0), lap: 0 }, sk: Object.fromEntries(Object.keys(SK).filter(k => SK[k].base).map(k => [k, 0])), past: [], qs: [], goals: {}, goalPaid: {} });
  const plural = (n, a, b, c) => { n = Math.abs(n); const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  const bossMax = () => S.boss.max || 100; // старі збереження без max мали 100
  const doneN = () => S.qs.filter(m => m.done).length;
  const mine = () => Object.keys(S.sk), extra = () => mine().filter(k => !SK[k].base), slv = k => lvOf(S.sk[k]);
  const goalsOf = k => S.goals[k] || [], active = k => goalsOf(k).filter(g => !g.done);
  const badOn = () => S.bad.on && S.bad.list.length > 0, slips = () => S.bad.list.reduce((a, b) => a + b.lost.length, 0);
  const stable = () => { const all = [...S.past, [doneN(), planN()]], p = all.reduce((a, x) => a + x[1], 0); return p ? Math.round(all.reduce((a, x) => a + x[0], 0) / p * 100) : 0; };

  /* Межі для сервера й рейтингу */
  // Герой росте без межі, а в рейтинг за день іде не більше XP_DAY. Із гри без акаунта переходить не більше BRING_XP за день і не більше ніж за BRING_DAYS днів.
  const XP_DAY = 150, BRING_XP = 60, BRING_DAYS = 30, Q_ALL = 60, GOAL_ALL = 200, SK_XP = 1e6;
  // Вигляд героя: списки мають збігатися з pixel.js та items.js, це перевіряє тест
  const LOOKS = { hair: ['short', 'long', 'bob', 'curly', 'buzz', 'spiky', 'pony', 'bun', 'braids', 'mohawk', 'osel', 'bald'], beard: ['none', 'mous', 'full'], skin: 10, color: 12, eyes: 6, pet: 8 };
  const num = (x, d, max = 1e6) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : d;
  const str = (x, n) => [...String(x ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '')].slice(0, n).join('');
  const date = x => /^\d{4}-\d\d-\d\d$/.test(x) ? x : '', word = (x, list, d) => list.includes(x) ? x : d, has = (o, k) => o != null && Object.hasOwn(o, String(k)), uid = x => Number.isSafeInteger(x) && x > 0 ? x : 0;
  const plan = q => { const days = Array.isArray(q.days) ? [0, 1, 2, 3, 4, 5, 6].filter(i => q.days.includes(i)) : []; return days.length && days.length < 7 ? { days } : q.n ? { n: Math.max(1, Math.min(6, Math.round(q.n) || 1)) } : {}; };

  const got = id => S.got.includes(id), ready = x => !x.from || got(x.from);
  function rewards() {
    const lv = level(S.xp).lv, up = S.topLv < lv, ids = [];
    while (S.topLv < lv) S.chests.push({ why: `Рівень ${++S.topLv}!`, coins: 50 });
    S.best = Math.max(S.best, S.streak);
    for (const x of NODES) if (!got(x.id) && ready(x) && x.v(S) >= x.n) { S.got.push(x.id); ids.push(x.id); if (typeof x.prize === 'number') S.coins += x.prize; else if (!S.own.includes(x.prize)) S.own.push(x.prize); }
    return { up, ids };
  }
  // Рейтинг рахується окремо від героя, бо має денну стелю
  const count = (m, xp) => {
    const r = S.rk; if (!r) return; if (r.d !== S.day) Object.assign(r, { d: S.day, n: 0 });
    if (xp > 0) { m.rk = Math.max(0, Math.min(xp, XP_DAY - r.n)); r.n += m.rk; r.xp += m.rk; r.sk[m.skill] = (r.sk[m.skill] || 0) + m.rk; }
    else { const x = m.rk || 0; m.rk = 0; r.n = Math.max(0, r.n - x); r.xp = Math.max(0, r.xp - x); r.sk[m.skill] = Math.max(0, (r.sk[m.skill] || 0) - x); }
  };

  // Герой упав: кожен скіл втрачає 1 рівень (100 XP, не нижче нуля), HP знову повне. Рівень героя, монети й речі лишаються.
  function fall() {
    const lost = mine().filter(k => S.sk[k] > 0).map(k => { const a = slv(k); S.sk[k] = Math.max(0, S.sk[k] - LV); if (S.rk?.sk[k]) S.rk.sk[k] = Math.max(0, S.rk.sk[k] - LV); return [k, a, slv(k)]; });
    S.hp = HP; return lost;
  }
  // Закрити день. gap: скільки діб минуло; кожен день, де щось заплановано й нічого не зроблено, забирає MISS здоров’я, серія згорає.
  function closeDay(gap) {
    const d = doneN(), n = planN(), rest = S.set.rest, t = now(), plans = [[d, n]]; S.qs.forEach(m => { if (m.done) m.runs = [...(m.runs || []).filter(x => x !== t), t].slice(-7); });
    for (let i = 1; i < Math.min(gap, 1000); i++) { const x = shift(t, i); plans.push([0, S.qs.filter(m => due(m, x)).length]); }
    const missed = plans.filter(([a, b]) => !a && b).length, free = !d && !missed, clean = d && badOn() && !slips(), dead = !rest && S.hp <= 0; let won = false, used = false, fell = null, lost = 0, heal = 0, cut = false;
    if (d || !rest) S.past.push([d, n]); if (!rest) S.past.push(...plans.slice(1).slice(-6)); S.past = S.past.slice(-6);
    if (d) { S.streak++; S.hp = Math.min(HP, S.hp + 2 + (clean ? CLEAN.hp : 0)); if (clean) S.coins += CLEAN.coins; if (S.streak % FREEZE_DAYS === 0 && S.freeze < FREEZE_MAX) { S.freeze++; won = true; } }
    const { up, ids } = rewards();
    if (missed > 0 && !rest) {
      if (S.freeze >= missed) { S.freeze -= missed; used = true; }
      else { cut = true; lost = MISS * missed; S.streak = 0; S.hp -= lost; heal = Math.max(0, Math.min(bossMax() - S.boss.hp, Math.round(bossMax() * REGEN) * missed)); S.boss.hp += heal; }
    }
    if (dead || (!rest && S.hp <= 0)) fell = fall(); // навіть довга перерва коштує лише одного падіння
    S.sad = missed > 0 && !rest; S.paid = false; S.lastDare = S.dare?.k || ''; S.dare = null; S.qs.forEach(m => { m.done = false; delete m.rk; }); S.bad.list.forEach(b => b.lost = []);
    return { d, n, free, rest, clean, missed, won, used, cut, lost, heal, fell, up, ids };
  }

  /* Дії. Кожна сама перевіряє, чи вона можлива, бо сервер отримує їх від будь-кого. null: дію відхилено, стан не змінився. */
  const late = () => !S.demo && dayKey() > S.day; // настала нова доба, спершу треба закрити стару
  const quest = id => S.qs.find(m => m.id === id), temptation = id => S.bad.list.find(b => b.id === id), goal = a => has(S.sk, a.s) && goalsOf(a.s).find(g => g.id === a.id);
  const ACTS = {
    roll() {
      const t = dayKey(), gap = daysFrom(S.day, t); if (S.demo || gap <= 0) return null;
      const r = closeDay(gap); S.day = t; if (!S.visits.includes(t)) S.visits.push(t); return r;
    },
    next() { if (!S.demo) return null; const t = shift(now(), 1), r = closeDay(1); S.day = t; return r; }, // лише для прикладу
    tick({ id, on }) { // on: чи має квест стати виконаним. Без цього повтор з іншого пристрою зняв би галочку
      const m = quest(id); if (!m || on === m.done || late() || (!m.done && !avail().includes(m))) return null;
      const [, xp, co] = DIFF[m.diff], k = m.done ? -1 : 1, was = slv(m.skill), parts = Math.floor(S.sk[m.skill] / PART);
      m.done = !m.done; S.xp = Math.max(0, S.xp + k * xp); S.coins += k * co; S.sk[m.skill] = Math.max(0, S.sk[m.skill] + k * xp); S.total = Math.max(0, S.total + k); count(m, k * xp);
      const part = Math.floor(S.sk[m.skill] / PART) - parts; S.coins += part * PART_COINS; // після скасування баланс може стати від’ємним: витрачене не з’являється знову
      if (k > 0) { m.heal = Math.min(1, HP - S.hp); S.hp += m.heal; } else S.hp = Math.max(0, S.hp - (m.heal || 0));
      const weak = m.skill === weakOf(S.boss.id); let dmg = k > 0 ? dmgOf(m) : m.hit ?? xp, dared = false, beat = null, lap = 0;
      if (k > 0) { m.hit = dmg; const d = S.dare; if (d && !d.done && DARES[d.k].v(d) >= d.n) { d.done = 1; dared = true; dmg += DARE.hit; S.coins += DARE.coins; } }
      S.boss.hp = Math.min(bossMax(), S.boss.hp - k * dmg);
      const r = { undo: k < 0, skill: m.skill, xp, dmg, dared, weak, part }; if (k < 0) return r;
      S.sad = false;
      if (S.boss.hp <= 0) {
        const pool = ITEMS.filter(i => i.price && i.price < DROP && !S.own.includes(i.key)), it = pool[Math.floor(rnd() * pool.length)];
        beat = S.boss.id; S.chests.push({ coins: bossCoins(bossMax()), ...(it ? { item: it.key } : {}), boss: 1, from: beat }); S.kills++;
        const l = lapNo(); S.boss = bossNext(); lap = S.boss.lap > l ? S.boss.lap : 0;
      }
      if (planN() > 2 && allDone() && !S.paid) { S.paid = true; S.perfect++; S.chests.push({ why: 'Усі квести закрито!', coins: 20 }); }
      return { ...r, lv: slv(m.skill) > was ? slv(m.skill) : 0, beat, lap, ...rewards() };
    },
    slip({ id }) { const b = temptation(id); if (!b || late() || b.lost.length > 99) return null; const loss = Math.min(b.hp, S.hp); b.lost.push(loss); S.hp -= loss; return { b, loss }; },
    unslip({ id }) { const b = temptation(id); if (!b?.lost.length || late()) return null; S.hp = Math.min(HP, S.hp + b.lost.pop()); return {}; },

    // Новий квест, якщо такого id ще немає, інакше зміна наявного. У виконаного сьогодні скіл і складність не міняються.
    quest(a) {
      const id = uid(a.id), m = quest(id), name = str(a.name, 40).trim(); if (!id || !name || !has(S.sk, a.skill) || !has(DIFF, a.diff) || (!m && S.qs.length >= Q_ALL)) return null;
      const x = { name, ...(m?.done ? {} : { skill: a.skill, diff: a.diff }) };
      if (m) { delete m.days; delete m.n; Object.assign(m, x, plan(a)); return { m }; }
      S.qs.push({ id, done: false, ...x, ...plan(a) }); return { m: S.qs.at(-1), fresh: true };
    },
    unquest({ id }) { if (!quest(id)) return null; S.qs = S.qs.filter(m => m.id !== id); return {}; },

    goal({ s, id, text }) {
      const t = str(text, 60).trim(); id = uid(id); if (!t || !id || !has(S.sk, s) || active(s).length >= GOAL_MAX || goalsOf(s).length >= GOAL_ALL || goalsOf(s).some(g => g.id === id) || active(s).some(g => g.t === t)) return null;
      (S.goals[s] ??= []).push({ id, t, done: '', paid: 0 }); return {};
    },
    hitgoal(a) {
      const g = goal(a), t = dayKey(); if (!g || a.on === !!g.done) return null;
      if (g.done) { if (active(a.s).length >= GOAL_MAX) return null; g.done = ''; return { undo: true }; }
      // Та сама ціль дає скриню лише раз, навіть якщо зняти й знову поставити галочку
      const pay = !g.paid && (!S.goalPaid[a.s] || daysFrom(S.goalPaid[a.s], t) >= GOAL_DAYS); g.done = t;
      if (pay) { g.paid = 1; S.goalPaid[a.s] = t; S.chests.push({ why: 'Ціль досягнуто!', coins: GOAL_COINS }); }
      return { pay, ...rewards() };
    },
    ungoal(a) { if (!goal(a)) return null; S.goals[a.s] = goalsOf(a.s).filter(g => g.id !== a.id); return {}; },

    bad(a) { const id = uid(a.id), name = str(a.name, 40).trim(); if (!id || !name || S.bad.list.length >= BAD_MAX || S.bad.list.some(b => b.name === name || b.id === id)) return null; S.bad.list.push({ id, name, hp: num(a.hp, 1, 3) || 1, lost: [] }); return {}; },
    unbad({ id }) { if (!temptation(id)) return null; S.bad.list = S.bad.list.filter(b => b.id !== id); if (!S.bad.list.length) S.bad.on = false; return {}; },
    badhp({ id, hp }) { const b = temptation(id); if (!b) return null; b.hp = num(hp, 1, 3) || 1; return {}; },
    badon({ on }) { if (on && !S.bad.list.length) return null; S.bad.on = !!on; return {}; },

    chest() {
      if (!S.chests.length) return null; const c = S.chests.shift(); S.coins += c.coins;
      if (c.item) { if (S.own.includes(c.item)) { delete c.item; S.coins += 50; c.coins += 50; } else S.own.push(c.item); }
      return { c, ...rewards() };
    },
    buy({ key }) {
      const i = item(key); if (!i?.price || S.own.includes(key) || S.coins < i.price) return null;
      S.coins -= i.price; S.own.push(key); if (i.slot === 'wear') { if (S.eq.pet) S.pets[S.eq.pet] = { ...S.pets[S.eq.pet], wear: i.id }; } else S.eq[i.slot] = i.id;
      return { i, ...rewards() };
    },
    learn({ s }) { if (!has(SK, s) || has(S.sk, s)) return null; S.sk[s] = S.gone[s] ?? 0; delete S.gone[s]; return rewards(); },
    forget({ s }) { if (!has(S.sk, s) || SK[s].base) return null; S.gone[s] = S.sk[s]; delete S.sk[s]; S.qs = S.qs.filter(q => q.skill !== s); S.card.pick = S.card.pick.filter(k => k !== s); return {}; },
    rest({ on }) { S.set.rest = !!on; return {}; },
    // Часовий пояс міняється не частіше ніж раз на добу, інакше ним можна подовжувати день
    zone({ tz }) { const t = dayKey(); if (!zone(tz) || tz === S.tz || S.tzd === t) return null; S.tz = tz; S.tzd = t; return {}; },
    // Усе, що не впливає на гру: ім’я, вигляд, картка, налаштування. Речі можна одягти лише свої.
    prefs({ v }) { if (!v || typeof v !== 'object') return null; Object.assign(S, prefs(v, S)); return {}; },
  };
  // Одна дія. Час беремо з неї, щоб телефон і сервер бачили той самий день.
  function run(s, a) {
    use(s); if (!has(ACTS, a?.t)) return null; clock = a.at;
    try { const r = ACTS[a.t](a); if (r) keepDare(); return r; } finally { clock = null; }
  }
  const zones = {}, zone = tz => { if (typeof tz !== 'string' || tz.length > 40) return null; try { return zones[tz] ??= new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch { return null; } };
  // Місцевий час гравця: { day: '2026-12-29', min: хвилин від півночі }
  const local = (ms, tz) => { const p = Object.fromEntries(zone(tz).formatToParts(ms).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };

  /* Чистка даних. Код збереження міг пошкодитися або прийти від когось: лишаємо тільки відомі скіли, речі й числа. */
  const safeLook = (L = {}) => { const n = (x, max) => num(x, 0, max - 1); return { sex: L.sex === 'f' ? 'f' : 'm', hair: word(L.hair, LOOKS.hair, 'short'), beard: word(L.beard, LOOKS.beard, 'none'), skin: n(L.skin, LOOKS.skin), color: n(L.color, LOOKS.color), eyes: n(L.eyes, LOOKS.eyes) }; };
  const safeSet = (v = {}) => ({ theme: word(v.theme, ['auto', 'light', 'dark'], 'auto'), lang: v.lang === 'en' ? 'en' : 'uk', motion: v.motion !== false, sound: !!v.sound, taunts: v.taunts !== false, rest: !!v.rest, remind: !!v.remind, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? v.time : '20:00' });
  const safeEq = (eq, own) => { const e = Object.fromEntries(Object.entries(eq || {}).filter(([slot, id]) => slot !== 'wear' && own.includes(slot + ':' + id))); e.bg ??= 'meadow'; e.body ??= 'linen'; return e; };
  const safePets = (pets, own) => Object.fromEntries(Object.entries(pets || {}).filter(([k, p]) => p && item('pet:' + k)).map(([k, p]) => [k, { name: str(p.name, 16), c: num(p.c, 0, LOOKS.pet - 1), wear: own.includes('wear:' + p.wear) ? p.wear : 'none' }]));
  const safeCard = (c, sk) => ({ title: str(c?.title, 30), pick: [...new Set(Array.isArray(c?.pick) ? c.pick : [])].filter(k => has(sk, k)).slice(0, 6) });
  const safeFb = (f = {}) => ({ fun: word(f.fun, ['1', '2', '3', '4', '5'], ''), on: word(f.on, ['yes', 'maybe', 'no'], ''), good: str(f.good, 600), bad: str(f.bad, 600), sent: num(f.sent, 0, 9999), skip: num(f.skip, 0, 9999), no: f.no ? 1 : 0 });
  const prefs = (v, s) => ({ name: str(v.name, 16).trim(), look: safeLook(v.look || {}), eq: safeEq(v.eq, s.own), pets: safePets(v.pets, s.own), set: { ...safeSet(v.set || {}), rest: s.set.rest }, card: safeCard(v.card, s.sk), fb: safeFb(v.fb || {}), rate: { on: !!v.rate?.on } });
  const prefsOf = s => ({ name: s.name, look: s.look, eq: s.eq, pets: s.pets, set: s.set, card: s.card, fb: s.fb, rate: { on: !!s.rate?.on } });

  const longer = x => { const o = level(Number.isFinite(x) ? Math.max(0, Math.min(1e5, x)) : 0, l => 12 + 4 * l); let t = 0; for (let l = 1; l < o.lv; l++) t += need(l); return t + Math.floor(o.cur / o.max * need(o.lv)); }; // версія 3 мала коротшу криву рівнів
  function clean(raw) {
    if (![3, 4].includes(raw?.v) || raw.intro) throw new Error('save');
    raw = raw.v === 3 ? { ...raw, xp: longer(raw.xp) } : raw;
    const f = raw.demo ? fresh() : { ...newborn(), intro: null }, arr = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [];
    const skills = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => has(SK, k)).map(([k, x]) => [k, num(x, 0, SK_XP)]));
    const out = { ...f, name: str(raw.name, 16), paid: !!raw.paid, sad: !!raw.sad, sk: { ...f.sk, ...skills(raw.sk) }, gone: skills(raw.gone), day: date(raw.day) || f.day, first: date(raw.first) || f.first, fb: safeFb(raw.fb), set: safeSet(raw.set) };
    out.visits = [...new Set((Array.isArray(raw.visits) ? raw.visits : []).filter(date))].slice(-3000);
    out.coins = Number.isFinite(raw.coins) ? Math.max(-1e4, Math.min(1e6, Math.round(raw.coins))) : f.coins; out.freeze = num(raw.freeze, f.freeze, FREEZE_MAX);
    for (const k of ['xp', 'topLv', 'streak', 'total', 'perfect', 'kills']) out[k] = num(raw[k], f[k]);
    out.hp = num(raw.hp, HP, HP); out.best = Math.max(out.streak, num(raw.best, 0)); out.got = NODES.map(x => x.id).filter(x => Array.isArray(raw.got) && raw.got.includes(x));
    { const id = word(raw.boss?.id, BOSSES.map(b => b[0]), 'sofa'), lap = num(raw.boss?.lap, 0, 999), max = num(raw.boss?.max, 0, Math.max(100, bossHp(bossAt(id), lap))) || 100; out.boss = { id, max, lap, hp: Math.max(1, num(raw.boss?.hp, max, max)) }; }
    out.qs = arr(raw.qs).filter(q => has(out.sk, q.skill) && has(DIFF, q.diff)).slice(0, Q_ALL).map((q, i) => ({ id: i + 1, name: str(q.name, 40), skill: q.skill, diff: q.diff, done: !!q.done, heal: num(q.heal, 0, 1), hit: num(q.hit, DIFF[q.diff][1], 20), ...plan(q), runs: (Array.isArray(q.runs) ? q.runs : []).filter(date).slice(-7) }));
    out.bad = { on: !!raw.bad?.on, list: arr(raw.bad?.list).slice(0, BAD_MAX).map((b, i) => ({ id: i + 1, name: str(b.name, 40), hp: num(b.hp, 1, 3) || 1, lost: (Array.isArray(b.lost) ? b.lost : []).slice(0, 100).map(x => num(x, 0, 3)) })) };
    out.past = arr(raw.past).slice(-6).map(p => [num(p[0], 0), num(p[1], 0)]); out.own = [...new Set([...f.own, ...(Array.isArray(raw.own) ? raw.own : []).filter(item)])];
    out.chests = arr(raw.chests).slice(0, 300).map(c => { const from = word(c.from, BOSSES.map(b => b[0])); return { why: str(c.why, 60).replace(/[<>&"]/g, ''), coins: num(c.coins, 20, 1000), ...(item(c.item) ? { item: c.item } : {}), boss: c.boss ? 1 : 0, ...(from ? { from } : {}) }; });
    out.eq = safeEq(raw.eq, out.own); out.look = safeLook(raw.look || {}); out.pets = safePets(raw.pets, out.own); out.card = safeCard(raw.card, out.sk); out.rate = { on: !!raw.rate?.on };
    out.goals = Object.fromEntries(Object.entries(raw.goals || {}).filter(([k, x]) => has(SK, k) && Array.isArray(x)).map(([k, x]) => { let n = 0; return [k, x.slice(0, GOAL_ALL).map((g, i) => ({ id: i + 1, t: str(g?.t, 60).trim(), done: date(g?.done), paid: g?.paid ? 1 : 0 })).filter(g => g.t && (g.done || n++ < GOAL_MAX))]; }));
    out.goalPaid = Object.fromEntries(Object.entries(raw.goalPaid || {}).filter(([k, d]) => has(SK, k) && date(d)));
    { const d = raw.dare; out.dare = d && has(DARES, d.k) && (d.k !== 'weak' || has(SK, d.s)) ? { k: d.k, n: num(d.n, 1, 99) || 1, ...(has(SK, d.s) ? { s: d.s } : {}), done: d.done ? 1 : 0 } : null; out.lastDare = ''; }
    delete out.rk; return out;
  }
  // Герой із телефона переходить в акаунт. Дати не можуть бути з майбутнього, у рейтинг іде лише правдоподібна частина досвіду.
  function bring(raw, tz, at, seed) {
    clock = at; try {
      if (raw?.demo || !zone(tz)) throw new Error('save');
      S = { tz }; const today = dayKey(), out = clean(raw); Object.assign(out, { tz, tzd: '', seed: seed | 0 });
      if (out.day > today) out.day = today; if (out.first > out.day || out.first < '2026-12-20') out.first = out.day;
      out.visits = out.visits.filter(d => d >= out.first && d <= out.day); if (!out.visits.length) out.visits = [out.day];
      const top = Math.min(BRING_DAYS, daysFrom(out.first, out.day) + 1) * BRING_XP; out.rk = { d: '', n: 0, xp: Math.min(out.xp, top), sk: Object.fromEntries(Object.entries(out.sk).map(([k, x]) => [k, Math.min(x, top)])) };
      for (const k of ['tab', 'slot', 'tried', 'coach', 'intro', 'demo']) delete out[k]; // це лишається на телефоні
      S = out; keepDare(); return out;
    } finally { clock = null; }
  }

  return { use, run, time, setSkew, local, zone, keepDare, clean, bring, prefsOf, safeLook, plan, longer, DIFF, HP, MISS, LOW, LAP_UP, BOSSES, bossHp, bossAt, bossOpen, WEAK, WEAK_X, weakOf, dmgOf, REGEN, rage, DARE, DARES, lapNo, FREEZE_DAYS, FREEZE_MAX, LV, PART, PART_COINS, lvOf, inLv, GOAL_MAX, GOAL_DAYS, GOAL_COINS, BAD_MAX, CLEAN, NODES, node, ITEMS, DROP, rar, item, need, level, dayKey, daysFrom, WD, now, wday, shift, runsOf, due, met, weekly, today, inPlan, planN, avail, allDone, fresh, OWN_MAX, Q_MAX, newborn, plural, bossMax, doneN, mine, extra, slv, goalsOf, active, badOn, slips, stable, got, ready, XP_DAY, BRING_XP, BRING_DAYS, Q_ALL, LOOKS, str };
})(typeof module === 'object' ? require('./skills.js') : SK);
if (typeof module === 'object') module.exports = RULES;
