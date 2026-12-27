// Стан, екрани й правила гри. Дані живуть лише в браузері того, хто відкрив сторінку.
{
  const KEY = 'life-rpg-proto-2';
  const DIFF = { easy: ['Легкий', 2, 5], mid: ['Звичайний', 5, 10], hard: ['Важкий', 10, 20] };
  const SLOTS = { head: 'Голова', body: 'Одяг', arm: 'Зброя', shield: 'Друга рука', cape: 'Плащ', pet: 'Улюбленець', bg: 'Місце' };
  const HP = 50, BOSS_HP = 100;
  // Заморозка рятує серію за пропущений день: одна на старті, далі по одній за кожні FREEZE_DAYS днів серії.
  const FREEZE_DAYS = 7, FREEZE_MAX = 2;
  // Скіл: 1-100 XP це 1 рівень, 101-200 це 2 рівень і так далі. Кожні PART XP дають монети.
  const LV = 100, PART = 20, PART_COINS = 5;
  const lvOf = xp => Math.ceil(xp / LV), inLv = xp => xp ? (xp - 1) % LV + 1 : 0;
  // Цілі: людина пише їх сама в кожному скілі. Скриня за ціль не частіше ніж раз на GOAL_DAYS днів у скілі, щоб монети не збирали дрібними цілями.
  const GOAL_MAX = 5, GOAL_DAYS = 7, GOAL_COINS = 50;
  // Спокуси: шкідливі звички, вимкнені за замовчуванням. Забирають лише здоров’я.
  const BAD_MAX = 5, CLEAN = { hp: 2, coins: 5 };
  const BAD = [['Година в соцмережах', 2], ['Сон після опівночі', 2], ['Відкладена важлива справа', 1], ['Імпульсивна покупка', 1], ['Серіал замість справ', 1], ['Куріння', 3]];
  // price: за монети. Перші три речі дешеві навмисно, щоб новачок швидко купив щось своє. ach: лише за досягнення, ніколи не продається.
  const ITEMS = [
    ['band', 'head', 'Пов’язка мандрівника', 0], ['hood', 'head', 'Каптур розвідника', 80], ['wreath', 'head', 'Вінок зі стрічками', 300], ['helmet', 'head', 'Залізний шолом', 400], ['wizard', 'head', 'Капелюх мага', 520], ['crown', 'head', 'Корона', ['Досягни 10 рівня', 10, s => level(s.xp).lv]],
    ['linen', 'body', 'Лляна сорочка', 0], ['leather', 'body', 'Шкіряний жилет', 90], ['vyshyvanka', 'body', 'Вишиванка', 500], ['knight', 'body', 'Лицарські лати', 750], ['robe', 'body', 'Мантія мага', ['Тримай серію 7 днів', 7, s => s.streak]],
    ['wood', 'arm', 'Дерев’яний меч', 0], ['iron', 'arm', 'Залізний меч', 220], ['sabre', 'arm', 'Козацька шабля', 450], ['staff', 'arm', 'Посох вітру', 480], ['flame', 'arm', 'Полум’яний меч', ['Виконай 60 квестів', 60, s => s.total]],
    ['round', 'shield', 'Дерев’яний щит', 60], ['tome', 'shield', 'Книга знань', 250], ['knight', 'shield', 'Лицарський щит', 420], ['silver', 'shield', 'Срібний щит', ['Закрий усі квести за день', 1, s => s.perfect]],
    ['red', 'cape', 'Червоний плащ', 350], ['stars', 'cape', 'Зоряний плащ', ['Переможи боса тижня', 1, s => s.kills]],
    ['chin', 'pet', 'Шиншила', 0], ['slime', 'pet', 'Слизько', 320], ['fox', 'pet', 'Лисеня', 600], ['dragon', 'pet', 'Дракончик', ['Розвивай 3 додаткові скіли', 3, s => Object.keys(s.sk).filter(k => !SK[k].base).length]],
    ['meadow', 'bg', 'Галявина', 0], ['tavern', 'bg', 'Таверна', 380], ['castle', 'bg', 'Замок уночі', 650], ['peaks', 'bg', 'Снігові вершини', ['Підніми скіл до 10 рівня', 10, s => Math.max(...Object.values(s.sk).map(lvOf))]],
  ].map(([id, slot, name, how]) => ({ key: slot + ':' + id, id, slot, name, price: Array.isArray(how) ? null : how, ach: Array.isArray(how) ? { t: how[0], n: how[1], v: how[2] } : null }));
  const item = k => ITEMS.find(i => i.key === k);

  // Скільки XP треба від рівня l до наступного. Старт швидкий, далі крива крутішає: 10 рівень це 600 XP, 20-й 3610, 40-й 24830.
  const need = l => 10 + 5 * l + l * l;
  const level = (xp, f = need) => { let lv = 1; while (xp >= f(lv)) xp -= f(lv++); return { lv, cur: xp, max: f(lv) }; };
  const rank = l => l < 5 ? 'Новачок' : l < 10 ? 'Шукач' : l < 20 ? 'Мандрівник' : l < 40 ? 'Майстер' : 'Легенда';

  // Справжня гра йде за датами, новий день починається о 4:00. Приклад (demo) гортає дні кнопкою.
  const dayKey = () => { const d = new Date(Date.now() - 4 * 36e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  const daysFrom = (a, b) => { const n = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; return n(b) - n(a); };

  // fresh: приклад із 7 рівнем. newborn: чистий старт із першим запуском (intro).
  const fresh = () => ({
    demo: true, intro: null, day: '', first: '', visits: [], fb: { fun: '', on: '', good: '', bad: '', sent: 0 },
    v: 4, tab: 'today', xp: 312, topLv: 7, hp: 42, coins: 95, streak: 6, freeze: 1, total: 53, perfect: 0, kills: 0, paid: false, sad: false,
    boss: { id: 'sofa', hp: 22 }, chests: [], bad: { on: false, list: [] },
    sk: { health: 735, power: 531, mind: 457, order: 612, social: 348, money: 219, eng: 262 }, gone: {},
    past: [[4, 5], [3, 5], [4, 5], [4, 5], [3, 5], [4, 5]],
    qs: [['Тренування', 'power', 'hard'], ['Англійська, 20 хвилин', 'eng', 'mid'], ['Випити 2 літри води', 'health', 'easy'], ['Прочитати 10 сторінок', 'mind', 'mid'], ['Записати витрати за день', 'money', 'easy']].map(([name, skill, diff], i) => ({ id: i + 1, name, skill, diff, done: false })),
    own: ITEMS.filter(i => i.price === 0).map(i => i.key), eq: { head: 'band', body: 'linen', arm: 'wood', pet: 'chin', bg: 'meadow' }, look: { hair: 'short', color: 0, skin: 0, eyes: 0, sex: 'm', beard: 'none' }, name: '', pets: {},
    set: { theme: 'auto', lang: 'uk', motion: true, sound: false, rest: false, remind: false, time: '20:00' },
    slot: 'head', card: { title: 'Мої рівні скілів', lv: {}, pick: ['eng', 'mind', 'power', 'health', 'order', 'money'] }, tried: {},
    goals: { eng: [{ id: 1, t: 'Вивчити 300 слів', done: '2026-12-14', paid: 1 }, { id: 2, t: 'Просто розповісти про себе', done: '', paid: 0 }], power: [{ id: 1, t: '10 віджимань поспіль', done: '', paid: 0 }] }, goalPaid: {},
  });

  const START_BOSS = 40, OWN_MAX = 2, Q_MAX = 5;
  const newborn = () => ({ ...fresh(), demo: false, intro: { step: 0, skills: [], quests: null }, day: dayKey(), first: dayKey(), visits: [dayKey()], xp: 0, topLv: 1, hp: HP, coins: 0, streak: 0, total: 0, boss: { id: 'sofa', hp: START_BOSS, max: START_BOSS }, sk: Object.fromEntries(Object.keys(SK).filter(k => SK[k].base).map(k => [k, 0])), past: [], qs: [], goals: {}, goalPaid: {} });

  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const plural = (n, a, b, c) => { n = Math.abs(n); const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  let S = newborn(), tryOn = null, sheet = null, gifts = [], hit = 0, T = 0, timer, full = false, editLv = false, style = '', group = 'lang', log = '';

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const still = () => calm.matches || !S.set.motion, petLook = id => S.pets[id] || {};
  const bossMax = () => S.boss.max || BOSS_HP;
  const doneN = () => S.qs.filter(m => m.done).length;
  const mood = () => { const d = doneN(); return hit || (d && d === S.qs.length) ? 'happy' : S.hp <= 10 || (!d && S.sad) ? 'sad' : 'ok'; };
  const mine = () => Object.keys(S.sk), extra = () => mine().filter(k => !SK[k].base), slv = k => lvOf(S.sk[k]);
  const goalsOf = k => S.goals[k] || [], active = k => goalsOf(k).filter(g => !g.done);
  const badOn = () => S.bad.on && S.bad.list.length > 0, slips = () => S.bad.list.reduce((a, b) => a + b.lost.length, 0);
  const stable = () => { const all = [...S.past, [doneN(), S.qs.length]], p = all.reduce((a, x) => a + x[1], 0); return p ? Math.round(all.reduce((a, x) => a + x[0], 0) / p * 100) : 0; };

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
  const NATURAL = { chin: '#a9a6c4', slime: '#4cc98a', fox: '#ef7f35', dragon: '#2fb5b0' };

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

  const VIEW = {
    intro: introView,
    today: () => {
      const l = level(S.xp), b = BOSS[S.boss.id];
      return `<div class="stage" role="img" aria-label="Твій герой б’ється з босом: ${b.name}">${sc('home')}</div>
      <div class="hud"><div class="left"><div class="plate">${S.name ? `<b>${esc(S.name)}</b><small>Рівень ${l.lv}, ${rank(l.lv).toLowerCase()}</small>` : `<b>Рівень ${l.lv}, ${rank(l.lv).toLowerCase()}</b>`}
        <div>${IC.health}${bar(S.hp / HP * 100, '#e8374f', 'Здоров’я')}<span>${S.hp}/${HP}</span></div><div><em>XP</em>${bar(l.cur / l.max * 100, '#ffc93c', 'Досвід')}<span>${l.cur}/${l.max}</span></div></div>${gear}</div>
        <div class="chips"><button class="chip" id="stk" data-a="streak" aria-label="Серія: ${days(S.streak)}. Заморозки: ${S.freeze} з ${FREEZE_MAX}">${FLAME}<b>${S.streak}</b>${SNOW}<b>${S.freeze}</b></button>${chip(COIN, 'Монети:', coins())}</div></div>
      <div class="foe"><b>${b.name}</b>${bar(S.boss.hp / bossMax() * 100, '#e8374f', `Здоров’я боса: ${S.boss.hp} з ${bossMax()}`)}<span>${S.boss.hp} HP</span></div>
      <p class="log" aria-live="polite">${log || (S.sad ? 'Герой утомився. Почни з легкого квесту.' : `Кожен квест б’є боса. Лишилось ${S.boss.hp} HP.`)}</p>
      <div class="page">${S.chests.length ? `<button class="chestbar px" id="cb" data-a="chest">${pic('chest', '')}<span><b>${S.chests.length > 1 ? `Скрині: ${S.chests.length}` : 'Скриня чекає'}</b>Відкрий нагороду</span></button>` : ''}
      ${askFb() ? `<button class="ghost px ask" id="fba" data-a="feedback">Як тобі гра? Напиши відгук</button>` : ''}
      <div class="row head"><h2>Квести дня</h2><span class="count">${doneN()} з ${S.qs.length}</span></div>
      <ul class="quests">${S.qs.map(m => `<li class="px ${m.done ? 'done' : ''}" style="--c:${SK[m.skill].color}">
        <button class="tick" id="t${m.id}" data-a="tick" data-v="${m.id}" aria-pressed="${m.done}" aria-label="${m.done ? 'Скасувати' : 'Виконано'}: ${esc(m.name)}"><i>${m.done ? IC.check : ''}</i></button>
        <div><b>${esc(m.name)}</b><span class="meta">${SK[m.skill].name}${reward(m.diff)}</span></div>
        <button class="more" id="e${m.id}" data-a="edit" data-v="${m.id}" aria-label="Змінити: ${esc(m.name)}">${IC.more}</button></li>`).join('') || '<li class="px empty">Дошка порожня. Додай перший квест.</li>'}</ul>
      <button class="ghost px" id="add" data-a="edit" data-v="0">${IC.plus}Новий квест</button>${badOn() ? `<div class="row head bad"><h2>Спокуси</h2><button class="px set" id="bset" data-a="bad">Налаштувати</button></div>
      <ul class="quests">${S.bad.list.map(b => `<li class="px slip"><button class="tick" id="b${b.id}" data-a="slip" data-v="${b.id}" aria-label="Відмітити зрив: ${esc(b.name)}, мінус ${b.hp} HP">−${b.hp}</button>
        <div><b>${esc(b.name)}</b><span class="meta">${b.lost.length ? `Сьогодні ${b.lost.length} ${plural(b.lost.length, 'раз', 'рази', 'разів')}, −${b.lost.reduce((x, y) => x + y, 0)} HP` : 'Сьогодні чисто'}</span></div>${b.lost.length ? `<button class="more undo" id="u${b.id}" data-a="unslip" data-v="${b.id}" aria-label="Скасувати зрив: ${esc(b.name)}">${IC.undo}</button>` : ''}</li>`).join('')}</ul>` : '<button class="ghost px" id="bset" data-a="bad">Відстежувати спокуси</button>'}${S.demo ? '<button class="main px" id="end" data-a="end">Завершити день</button>' : '<p class="lead mid">Новий день почнеться о 4:00. Квести оновляться самі.</p>'}</div>`;
    },

    skills: () => `<div class="page top">${gear}<h2>Основа героя</h2><p class="lead">Шість скілів, які варто розвивати кожному. ${LV} XP дають рівень, кожна поділка приносить ${PART_COINS} монет. Торкнись скіла, щоб поставити свою ціль.</p>
      <div class="base">${mine().filter(k => SK[k].base).map(k => `<button class="px" id="k-${k}" data-a="skill" data-v="${k}">${badge(k)}<span><b>${SK[k].name}</b>рівень ${slv(k)}</span>${skbar(k)}</button>`).join('')}</div>
      <h2>Твій шлях</h2><p class="lead">Додаткові скіли, які ти обираєш сам${extra().length ? '' : '. Поки порожньо'}.</p>
      <div class="own">${extra().map(k => { const g = active(k)[0]; return `<button class="px" id="k-${k}" data-a="skill" data-v="${k}">${badge(k)}<span><b>${SK[k].name}, рівень ${slv(k)}</b>${g ? `Ціль: ${esc(g.t)}` : 'Постав свою ціль'}${skbar(k)}</span></button>`; }).join('')}</div>
      <button class="main px" id="cat" data-a="catalog">${IC.plus}Обрати новий скіл</button>
      <section class="week"><div class="row"><h2>Стабільність</h2><strong>${stable()}%</strong></div><p class="lead">Скільки із запланованого ти справді робиш за 7 днів.</p>
      <div class="days">${[...S.past, [doneN(), S.qs.length]].map(([a, b], i) => `<span class="${i === S.past.length ? 'now' : ''}"><i><u style="height:${b ? a / b * 100 : 0}%"></u></i>${a}/${b}</span>`).join('')}</div></section></div>`,

    hero: () => {
      const sel = tryOn && item(tryOn), on = sel && S.eq[sel.slot] === sel.id, own = sel && S.own.includes(sel.key);
      const st = i => S.eq[i.slot] === i.id ? 'Одягнено' : S.own.includes(i.key) ? 'Є в тебе' : i.price ? COIN + i.price : `${IC.lock}${Math.min(i.ach.v(S), i.ach.n)} з ${i.ach.n}`;
      let act = '<p>Торкнись речі, щоб приміряти.</p>';
      if (sel) act = `<div><b>${sel.name}</b><span>${on ? 'Зараз на герої' : own ? 'Уже у твоєму рюкзаку' : sel.ach ? `${sel.ach.t}. Не продається.` : `У тебе ${coins()} ${plural(S.coins, 'монета', 'монети', 'монет')}`}</span></div>${on ? (['bg', 'body'].includes(sel.slot) ? '' : '<button class="ghost px" id="act" data-a="off">Зняти</button>') : own ? '<button class="main px" id="act" data-a="on">Обрати</button>' : sel.price ? `<button class="main px" id="act" data-a="buy" ${S.coins < sel.price ? 'disabled' : ''}>${S.coins < sel.price ? `Бракує ${sel.price - S.coins}` : `Купити, ${sel.price}`}</button>` : ''}`;
      const P = petLook(S.eq.pet), pets = ITEMS.filter(i => i.slot === 'pet' && S.own.includes(i.key));
      const tabHero = () => `<div class="page bag">${heroForm()}</div>`;
      const tabPet = () => `<div class="page bag"><h3>Хто поруч</h3><div class="grid four">${pets.map(i => `<button class="tile px" id="pw-${i.id}" data-a="petpick" data-v="${i.id}" aria-pressed="${S.eq.pet === i.id}" aria-label="${i.name}">${pic('pet', i.id)}</button>`).join('')}</div>
        ${S.eq.pet ? `<h3>${item('pet:' + S.eq.pet).name}</h3><label for="pn">Ім’я улюбленця</label><input class="px" id="pn" maxlength="16" value="${esc(P.name || '')}" placeholder="Вигадай ім’я" autocomplete="off">
        ${swatch('Колір', [NATURAL[S.eq.pet], ...PETC.slice(1)], P.c || 0, 'petlook', 'c')}
        <h3>Прикраса</h3>${looks([['none', 'Без прикраси', 1], ['scarf', 'Шарфик', 1], ['bow', 'Бантик', 1]], P.wear || 'none', 'petlook', 'wear', 'wear')}` : '<p class="lead tight">Обери улюбленця, щоб змінити його вигляд.</p>'}
        <button class="ghost px" id="mp" data-a="morepets">Більше улюбленців</button></div>`;
      return `<div class="stage">${sc('hero')}${cap()}</div><div class="hud"><div class="tools">${gear}<button class="gear px" id="shr" data-a="share" aria-label="Поділитися героєм">${IC.share}</button></div><div class="chips">${chip(COIN, 'Монети:', coins())}</div></div>
      <div class="seg">${[['', 'Речі'], ['hero', 'Герой'], ['pet', 'Улюбленець']].map(([k, n]) => `<button id="g-${k}" data-a="style" data-v="${k}" aria-pressed="${style === k}">${n}</button>`).join('')}</div>
      ${style ? (style === 'hero' ? tabHero() : tabPet())
        : `<div class="page bag"><div class="slots">${Object.entries(SLOTS).map(([k, n]) => `<button class="px" id="s-${k}" data-a="slot" data-v="${k}" aria-pressed="${S.slot === k}" aria-label="${n}" title="${n}">${IC[k]}</button>`).join('')}</div><h3>${SLOTS[S.slot]}</h3>
      <div class="grid">${ITEMS.filter(i => i.slot === S.slot).map(i => `<button class="tile px" id="i-${i.slot}-${i.id}" data-a="try" data-v="${i.key}" aria-pressed="${tryOn ? tryOn === i.key : S.eq[i.slot] === i.id}">${pic(i.slot, i.id)}<b>${i.name}</b><span class="st">${st(i)}</span></button>`).join('')}</div></div><div class="act">${act}</div>`}`;
    },

    card: () => `<div class="page top">${gear}<h2>Картка для сторіс</h2><button class="cardwrap" id="open" data-a="full" aria-label="Відкрити картку на весь екран">${card()}</button>
      <button class="main px" id="shr" data-a="share">${IC.share}Поділитися</button><button class="ghost px" id="svp" data-a="savepic">Зберегти картинку</button>
      <label for="ct">Заголовок</label><input class="px" id="ct" maxlength="30" value="${esc(tr(S.card.title))}" autocomplete="off">
      ${editLv ? `<p class="lead">Познач до шести скілів і постав свої рівні.</p><ul class="step">${mine().map(k => `<li><button class="box px" id="b-${k}" data-a="pick" data-v="${k}" aria-pressed="${S.card.pick.includes(k)}" aria-label="Показувати: ${SK[k].name}">${S.card.pick.includes(k) ? IC.check : ''}</button><b>${SK[k].name}</b><button class="px" id="m-${k}" data-a="lv" data-v="${k},-1" aria-label="${SK[k].name}: менше">−</button><output>${cardLv(k)}</output><button class="px" id="p-${k}" data-a="lv" data-v="${k},1" aria-label="${SK[k].name}: більше">+</button></li>`).join('')}</ul>` : '<button class="ghost px" id="elv" data-a="editlv">Обрати скіли й рівні</button>'}</div>`,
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
  const SHEET = {
    feedback: () => `<div class="row"><h2>Твій відгук</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
      <h3>Наскільки цікаво грати?</h3>${choice('Наскільки цікаво грати?', ['1', '2', '3', '4', '5'].map(n => [n, n]), S.fb.fun, 'fb', 'fun')}
      <h3>Хочеш грати далі?</h3>${choice('Хочеш грати далі?', [['yes', 'Так'], ['maybe', 'Не знаю'], ['no', 'Ні']], S.fb.on, 'fb', 'on')}
      <label for="fgood">Що сподобалося?</label><textarea class="px" id="fgood" rows="3" maxlength="600">${esc(S.fb.good)}</textarea>
      <label for="fbad">Що заважало або було незрозуміло?</label><textarea class="px" id="fbad" rows="3" maxlength="600">${esc(S.fb.bad)}</textarea>
      <p class="lead tight">До відгуку додамо твій рівень, кількість днів і квестів, тип пристрою та розмір екрана. Надішли його тому, хто дав тобі посилання.</p>
      <button class="main px" id="nx" data-a="sendfb">Надіслати відгук</button><button class="ghost px" id="fcopy" data-a="copyfb">Скопіювати текст</button>`,
    restart: () => `<h2>Почати спочатку?</h2><p>${S.demo ? 'Зміни в прикладі зникнуть.' : 'Усі рівні, речі, квести й вигляд героя зникнуть. Повернути їх не вийде без коду збереження.'}</p><button class="ghost px red" id="ry" data-a="reset">Стерти й почати з 1 рівня</button><button class="ghost px" id="rd" data-a="demo">Відкрити приклад із 7 рівнем</button>${close('Скасувати')}`,
    morning: ({ d, n, text, won, used }) => `<div class="pic">${sc('pic')}</div><h2>Новий день</h2><p>${text}</p><div class="loot"><span class="px">${IC.check}<b>Минулого разу: ${d} з ${n}</b></span><span class="px">${FLAME}<b>Серія: ${days(S.streak)}</b></span>${used || won ? `<span class="px">${SNOW}<b>${used ? `Заморозок лишилося: ${S.freeze}` : '+1 заморозка'}</b></span>` : ''}</div><button class="main px" id="nx" data-a="close">До квестів</button>`,
    pic: ({ url }) => `<div class="row"><h2>Картинка героя</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><img class="shotimg" src="${url}" alt="Герой і рівні скілів">
      <p class="lead tight">Завантаж картинку або скопіюй її та встав у чат чи допис. На телефоні її можна також затиснути пальцем.</p>
      <button class="main px" id="nx" data-a="download">Завантажити</button>${window.ClipboardItem && navigator.clipboard?.write ? '<button class="ghost px" id="cpp" data-a="copypic">Скопіювати картинку</button>' : ''}`,
    streak: () => `<h2>Серія і заморозки</h2><div class="loot"><span class="px">${FLAME}<b>Серія: ${days(S.streak)}</b></span><span class="px">${SNOW}<b>Заморозки: ${S.freeze} з ${FREEZE_MAX}</b></span></div>
      <p>Серія росте за кожен день, коли виконано хоча б один квест. Якщо пропустиш день, заморозка спрацює сама і збереже серію та здоров’я. Два пропущені дні поспіль потребують двох заморозок.</p>
      <p>${S.freeze < FREEZE_MAX ? `Кожні ${FREEZE_DAYS} днів серії дають одну заморозку. До наступної: ${days(FREEZE_DAYS - S.streak % FREEZE_DAYS)}.` : 'Запас повний. Більше двох заморозок не накопичується.'}</p><button class="main px" id="nx" data-a="close">Зрозуміло</button>`,
    backup: () => `<h2>Код збереження</h2><p>Прогрес зберігається лише в цьому браузері. Скопіюй код у нотатки, щоб відновити героя тут або на іншому пристрої.</p><label for="bc">Твій код</label><input class="px" id="bc" readonly value="${pack()}"><button class="main px" id="nx" data-a="copy">Скопіювати код</button>
      <form id="rf"><label for="rc">Відновити з коду</label><input class="px" id="rc" required placeholder="Встав код сюди" autocomplete="off"><p class="lead tight" id="rerr" role="alert"></p><button class="ghost px" id="rs">Відновити</button></form>${close('Закрити')}`,
    settings: () => `<div class="row"><h2>Налаштування</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
      <h3>Вигляд</h3><b class="lab">Тема</b>${choice('Тема', [['auto', 'Як у системі'], ['light', 'Світла'], ['dark', 'Темна']], S.set.theme, 'set', 'theme')}
      <b class="lab">Мова</b>${choice('Мова', [['uk', 'Українська'], ['en', 'English']], S.set.lang, 'set', 'lang')}
      ${flip('motion', 'Анімації', 'Рух героя, удари й смуги')}
      <h3>Гра</h3>${flip('sound', 'Звуки', 'Удари, монети й нові рівні')}${flip('rest', 'Режим відпочинку', 'Серія не згорить, поки ти у відпустці чи хворієш')}
      <button class="flip px" id="sbad" data-a="bad"><span><b>Спокуси</b>${badOn() ? `Увімкнено, у списку ${S.bad.list.length}` : 'Вимкнено'}</span><em>Налаштувати</em></button>
      <h3>Нагадування</h3>${flip('remind', 'Щоденне нагадування', 'Якщо лишилися незакриті квести')}
      ${S.set.remind ? `<div class="flip px still"><label for="rt">Час нагадування</label><input type="time" id="rt" value="${esc(S.set.time)}" required></div>` : ''}<p class="lead tight">У тестовій версії сповіщення не приходять, вибір лише зберігається.</p>
      ${S.demo ? '' : `<h3>Твій прогрес</h3><div class="flip px still"><span><b>Активних днів: ${S.visits.length} з ${daysFrom(S.first, dayKey()) + 1}</b>Виконано квестів: ${S.total}</span></div>`}
      <button class="main px" id="fbs" data-a="feedback">Написати відгук</button>${installUI()}
      <h3>Дані</h3><button class="ghost px" id="sbk" data-a="backup">Код збереження</button><button class="ghost px" id="ra" data-a="restart">Почати спочатку</button>
      <h3>З’явиться в додатку</h3><ul class="soon">${['Акаунт і синхронізація', 'Підписка', 'Приватність', 'Допомога'].map(x => `<li>${IC.lock}${x}</li>`).join('')}</ul>`,
    bad: () => {
      const l = S.bad.list, left = BAD.filter(([n]) => !l.some(b => b.name === n));
      return `<h2>Спокуси</h2><p>Відмічай зриви чесно. Герой втратить трохи здоров’я, але не досвід, монети чи серію. День без зривів із хоча б одним квестом дає +${CLEAN.hp} HP і ${CLEAN.coins} монет.</p>
      ${l.length ? `<h3>Твій список, ${l.length} з ${BAD_MAX}</h3><ul class="badlist">${l.map(b => `<li class="px"><b>${esc(b.name)}</b><button class="more" id="bd${b.id}" data-a="baddel" data-v="${b.id}" aria-label="Прибрати: ${esc(b.name)}">${IC.cross}</button><div role="group" aria-label="Скільки HP забирає">${[1, 2, 3].map(h => `<button class="px" id="bh${b.id}-${h}" data-a="badhp" data-v="${b.id},${h}" aria-pressed="${b.hp === h}">−${h} HP</button>`).join('')}</div></li>`).join('')}</ul>` : ''}
      ${l.length < BAD_MAX ? `<h3>Додати</h3><div class="chipset">${left.map(([n]) => `<button class="px" id="bi${BAD.findIndex(x => x[0] === n)}" data-a="badadd" data-v="${BAD.findIndex(x => x[0] === n)}">${IC.plus}${n}</button>`).join('')}</div>
      <form id="bf"><label for="bn">Своя спокуса</label><div class="inline"><input class="px" id="bn" required maxlength="40" placeholder="Кава після 18:00" autocomplete="off"><button class="ghost px" id="bs">Додати</button></div></form>` : '<p class="lead">П’ять спокус це максимум. Так список лишається коротким.</p>'}
      ${S.bad.on ? `<button class="main px" id="nx" data-a="close">Готово</button><button class="ghost px" id="boff" data-a="badoff">Вимкнути спокуси</button>` : `<button class="main px" id="nx" data-a="badon" ${l.length ? '' : 'disabled'}>${l.length ? 'Увімкнути' : 'Обери хоча б одну'}</button>${close('Не зараз')}`}`;
    },
    edit: ({ m }) => `<form id="mf"><h2>${m.id ? 'Змінити квест' : 'Новий квест'}</h2><label for="mn">Що зробити</label><input class="px" id="mn" required maxlength="40" value="${esc(tr(m.name))}" placeholder="Наприклад, 15 хвилин розтяжки" autocomplete="off">
      <fieldset><legend>Який скіл прокачує</legend>${mine().map(k => `<label class="opt" style="--c:${SK[k].color}"><input type="radio" name="sk" value="${k}" ${m.skill === k ? 'checked' : ''} ${m.done ? 'disabled' : ''}><span class="px">${SK[k].name}</span></label>`).join('')}</fieldset>
      <fieldset><legend>Складність</legend>${Object.entries(DIFF).map(([k, [n, x]]) => `<label class="opt"><input type="radio" name="df" value="${k}" ${m.diff === k ? 'checked' : ''} ${m.done ? 'disabled' : ''}><span class="px">${n}, ${x} XP</span></label>`).join('')}</fieldset>
      <button class="main px" id="ms">${m.id ? 'Зберегти' : 'Додати квест'}</button>${m.id ? `<button type="button" class="ghost px" id="md" data-a="del" data-v="${m.id}">Видалити квест</button>` : ''}${close('Закрити')}</form>`,
    end: () => {
      const d = doneN(), n = S.qs.length, xp = S.qs.filter(m => m.done).reduce((a, m) => a + DIFF[m.diff][1], 0), days = x => `${x} ${plural(x, 'дня', 'днів', 'днів')}`;
      return `<div class="pic">${sc('pic')}</div><h2>${d ? `Виконано ${d} з ${n}` : 'Сьогодні без квестів'}</h2><p>${d ? `+${xp} XP. Серія зросте до ${days(S.streak + 1)}. Для неї вистачає одного квесту.${badOn() ? (slips() ? ` Зривів сьогодні: ${slips()}.` : ` День без зривів: ще +${CLEAN.hp} HP і ${CLEAN.coins} монет.`) : ''}` : S.set.rest ? 'Режим відпочинку ввімкнено: серія і здоров’я збережуться.' : S.freeze ? `Спрацює заморозка: серія з ${days(S.streak)} і здоров’я збережуться.` : 'Герой втратить 15 здоров’я, а серія почнеться заново. Рівень, монети й речі лишаються.'}</p><button class="main px" id="nx" data-a="next">Почати новий день</button>${close('Ще не все')}`;
    },
    chest: ({ c, open }) => `<div class="pic glow">${pic('chest', open ? 1 : '')}</div><h2>${open ? 'Твоя здобич' : c.why}</h2>${open ? `<div class="loot"><span class="px">${COIN}<b>${c.coins}</b></span>${c.item ? `<span class="px">${pic(...c.item.split(':'))}<b>${item(c.item).name}</b></span>` : ''}</div><button class="main px" id="nx" data-a="close">Забрати</button>` : `<p>Усередині монети${c.boss ? ' і випадкова річ' : ''}.</p><button class="main px" id="nx" data-a="openchest">Відкрити скриню</button>${close('Пізніше')}`}`,
    gift: ({ key }) => { const i = item(key); return `<div class="pic glow">${pic(i.slot, i.id)}</div><h2>${i.name}</h2><p>${i.ach.t}: зроблено! Цю річ не можна купити, лише заслужити.</p><button class="main px" id="nx" data-a="wearnow" data-v="${key}">Обрати зараз</button>${close('Покласти в рюкзак')}`; },
    skill: ({ id: k, pick }) => {
      const s = SK[k], has = S.sk[k] != null, l = has ? slv(k) : 0;
      return `<div class="skh">${badge(k)}<div><h2>${s.name}</h2><p>${s.desc}</p></div></div>${has ? `<div class="row"><b>Рівень ${l}</b><span>${inLv(S.sk[k])} зі ${LV} XP</span></div>${skbar(k)}<p class="lead tight">Кожна поділка в ${PART} XP приносить ${PART_COINS} монет.</p>` : ''}
${has ? goalsUI(k) : `<h3>Приклади цілей</h3><ul class="eg">${s.path.map(t => `<li>${t}</li>`).join('')}</ul><p class="lead tight">Свої цілі поставиш, коли додаси скіл.</p>`}
      <h3>${has ? 'Готові квести' : 'З чого почнемо'}</h3><ul class="ideas">${s.ideas.map(([n, d], i) => { const on = has ? S.qs.some(q => q.name === n) : pick.includes(i); return `<li><span><b>${n}</b>${reward(d)}</span><button class="box px" id="id${i}" data-a="idea" data-v="${i}" aria-pressed="${on}" ${has && on ? 'disabled' : ''} aria-label="Додати квест: ${n}">${on ? IC.check : IC.plus}</button></li>`; }).join('')}</ul>
      ${has ? '' : '<button class="main px" id="nx" data-a="learn">Додати скіл</button>'}${has && !s.base ? `<button class="ghost px" id="fg" data-a="forget" data-v="${k}">Прибрати скіл</button>` : ''}${has ? close('Закрити') : '<button class="ghost px" id="bk" data-a="catalog">До каталогу</button>'}`;
    },
    catalog: () => `<h2>Обери свій скіл</h2><div class="tabs">${Object.entries(GROUPS).map(([g, n]) => `<button class="px" id="gr-${g}" data-a="group" data-v="${g}" aria-pressed="${group === g}">${n}</button>`).join('')}</div>
      <div class="own">${Object.values(SK).filter(s => s.group === group).map(s => `<button class="px" id="c-${s.id}" data-a="skill" data-v="${s.id}">${badge(s.id)}<span><b>${s.name}</b>${S.sk[s.id] != null ? 'Уже розвиваєш' : s.desc}</span></button>`).join('')}</div>${close('Закрити')}`,
  };

  const pack = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(S))));
  // Код міг пошкодитися або прийти від когось: лишаємо тільки відомі скіли, речі й числа.
  function unpack(code) {
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, '')), c => c.charCodeAt(0)))), f = raw.demo ? fresh() : { ...newborn(), intro: null };
    if (![3, 4].includes(raw.v) || raw.intro) throw 0;
    if (raw.v === 3) raw.xp = longer(raw.xp);
    const num = (x, d, max = 1e6) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : d, str = (x, n) => String(x ?? '').slice(0, n), date = (x, d) => /^\d{4}-\d\d-\d\d$/.test(x) ? x : d;
    const skills = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => SK[k]).map(([k, x]) => [k, num(x, 0)])), pick = (x, list, d) => list.includes(x) ? x : d, L = raw.look || {};
    const out = { ...f, tab: 'today', name: str(raw.name, 16), paid: !!raw.paid, sad: !!raw.sad, sk: { ...f.sk, ...skills(raw.sk) }, gone: skills(raw.gone), day: date(raw.day, f.day), first: date(raw.first, f.first), visits: (raw.visits || []).filter(x => date(x)), fb: { ...f.fb, sent: num(raw.fb?.sent, 0, 999) }, set: S.set };
    out.coins = Number.isFinite(raw.coins) ? Math.max(-1e4, Math.min(1e6, Math.round(raw.coins))) : f.coins; out.freeze = num(raw.freeze, f.freeze, FREEZE_MAX);
    for (const k of ['xp', 'topLv', 'streak', 'total', 'perfect', 'kills']) out[k] = num(raw[k], f[k]);
    out.hp = Math.max(1, num(raw.hp, HP, HP)); out.boss = { id: pick(raw.boss?.id, Object.keys(BOSS), 'sofa'), hp: Math.max(1, num(raw.boss?.hp, BOSS_HP, BOSS_HP)), max: num(raw.boss?.max, 0, BOSS_HP) || undefined };
    out.qs = (raw.qs || []).filter(q => out.sk[q.skill] != null && DIFF[q.diff]).map((q, i) => ({ id: i + 1, name: str(q.name, 40), skill: q.skill, diff: q.diff, done: !!q.done, heal: num(q.heal, 0, 1) }));
    out.bad = { on: !!raw.bad?.on, list: (raw.bad?.list || []).slice(0, BAD_MAX).map((b, i) => ({ id: i + 1, name: str(b.name, 40), hp: num(b.hp, 1, 3) || 1, lost: (b.lost || []).map(x => num(x, 0, 3)) })) };
    out.past = (raw.past || []).slice(-6).map(p => [num(p[0], 0), num(p[1], 0)]); out.own = [...new Set([...f.own, ...(raw.own || []).filter(item)])]; out.chests = (raw.chests || []).map(c => ({ why: str(c.why, 60).replace(/[<>&"]/g, ''), coins: num(c.coins, 20, 200), item: item(c.item) ? c.item : undefined, boss: c.boss ? 1 : 0 }));
    out.eq = Object.fromEntries(Object.entries(raw.eq || {}).filter(([slot, id]) => out.own.includes(slot + ':' + id))); out.eq.bg ??= 'meadow'; out.eq.body ??= 'linen';
    out.look = { sex: pick(L.sex, ['m', 'f'], 'm'), hair: pick(L.hair, Object.keys(HAIR), 'short'), beard: pick(L.beard, Object.keys(BEARDS), 'none'), skin: num(L.skin, 0, SKIN.length - 1), color: num(L.color, 0, HAIRC.length - 1), eyes: num(L.eyes, 0, EYES.length - 1) };
    out.pets = Object.fromEntries(Object.entries(raw.pets || {}).filter(([k]) => PETS[k]).map(([k, p]) => [k, { name: str(p.name, 16), c: num(p.c, 0, PETC.length - 1), wear: pick(p.wear, ['none', 'scarf', 'bow'], 'none') }]));
    out.card = { title: str(raw.card?.title, 30), pick: (raw.card?.pick || []).filter(k => out.sk[k] != null).slice(0, 6), lv: Object.fromEntries(Object.entries(raw.card?.lv || {}).filter(([k]) => SK[k]).map(([k, x]) => [k, num(x, 0, 10)])) };
    out.goals = Object.fromEntries(Object.entries(raw.goals || {}).filter(([k, x]) => SK[k] && Array.isArray(x)).map(([k, x]) => { let n = 0; return [k, x.slice(0, 200).map((g, i) => ({ id: i + 1, t: str(g?.t, 60).trim(), done: date(g?.done, ''), paid: g?.paid ? 1 : 0 })).filter(g => g.t && (g.done || n++ < GOAL_MAX))]; }));
    out.goalPaid = Object.fromEntries(Object.entries(raw.goalPaid || {}).filter(([k, d]) => SK[k] && date(d)));
    out.tried = Object.fromEntries(TODO.filter(([k]) => raw.tried?.[k]).map(([k]) => [k, 1])); return out;
  }

  const TODO = [['tick', 'Виконай квест і вдар боса'], ['chest', 'Відкрий скриню'], ['wear', 'Одягни героя'], ['look', 'Зміни вигляд героя чи улюбленця'], ['skill', 'Додай скіл із каталогу'], ['bad', 'Увімкни спокуси'], ['goal', 'Постав ціль у будь-якому скілі'], ['card', 'Поділися карткою героя']];

  /* Полотна */
  function opts(k) {
    const sel = tryOn && item(tryOn), eq = k === 'hero' && sel ? { ...S.eq, [sel.slot]: sel.id } : S.eq, d = doneN();
    return { bg: eq.bg, pet: eq.pet, eq, look: S.look, petLook: petLook(eq.pet), mood: k === 'card' || (k === 'hero' && sel) ? 'happy' : k === 'pic' ? ((sheet?.k === 'morning' ? sheet.d : d) ? 'happy' : 'sad') : mood(), boss: k === 'home' ? S.boss.id : null, hit: k === 'home' ? hit : 0, ground: k === 'card' ? 85 : 0 };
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
      if (slot === 'hair' || slot === 'beard') put(30, 30, hero({}, { ...S.look, [slot]: id }), -7, -1);
      else if (slot === 'wear') put(24, 22, pet(S.eq.pet, true, { ...petLook(S.eq.pet), wear: id }), -1, -2);
      else icon(c, slot, slot === 'chest' ? !!id : id, slot === 'pet' ? petLook(id) : { sex: S.look.sex });
      const big = c.closest('.glow'), max = big ? 132 : c.closest('.chestbar') ? 48 : c.closest('.loot') ? 48 : c.closest('.four') ? 62 : 78, k = Math.max(1, Math.min(big ? 5 : 4, Math.floor(max / Math.max(c.width, c.height)) || 1));
      c.style.width = c.width * k + 'px';
    });
    frame();
  }
  setInterval(() => { if (still()) { if (hit) { hit = 0; frame(); } return; } T++; if (hit) hit--; frame(); }, 130);
  addEventListener('resize', fit);

  function draw(keep = true) {
    const tab = S.intro ? 'intro' : S.tab, bagY = keep ? $('.bag')?.scrollTop : 0;
    const f = document.activeElement?.id, old = $('.scroller'), y = keep && old ? old.scrollTop : 0, sy = keep ? $('.sheet')?.scrollTop : 0;
    $('#view').innerHTML = `<div class="scroller v-${tab}">${VIEW[tab]()}</div>`; $('#nav').hidden = !!S.intro; $('.scroller').scrollTop = y; if (bagY && $('.bag')) $('.bag').scrollTop = bagY;
    $('#nav').innerHTML = [['today', 'Квести', 'quest'], ['skills', 'Скіли', 'skills'], ['hero', 'Герой', 'hero'], ['card', 'Картка', 'card']].map(([k, n, i]) => `<button id="n-${k}" data-a="tab" data-v="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${IC[i]}${n}</button>`).join('');
    const o = $('#over'), open = sheet || full;
    o.hidden = !open; o.className = full ? 'full' : '';
    o.innerHTML = full ? `<button id="fx" data-a="unfull" aria-label="Закрити картку">${card()}</button>` : sheet ? `<div class="sheet ${sheet.shown ? '' : 'in'}" role="dialog" aria-modal="true" aria-label="Вікно">${SHEET[sheet.k](sheet)}</div>` : '';
    if (sheet) { sheet.shown = true; $('.sheet').scrollTop = sy || 0; }
    $('#view').inert = $('#nav').inert = !!open;
    $('#todo').innerHTML = TODO.map(([k, t]) => `<li class="${S.tried[k] ? 'ok' : ''}"><i class="px">${S.tried[k] ? IC.check : ''}</i>${t}</li>`).join('');
    if (f) (document.getElementById(f) || (sheet && $('.sheet button')))?.focus({ preventScroll: true });
    $('#note').textContent = S.demo ? 'Квести, рівні й монети тут вигадані для прикладу. Зміни зберігаються лише у твоєму браузері.' : 'Прогрес зберігається лише в цьому браузері. Код збереження є в налаштуваннях.';
    LANG = S.set.lang; document.documentElement.lang = LANG; document.body.dataset.mode = S.set.theme; document.body.classList.toggle('still', !S.set.motion);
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
    for (const i of ITEMS) if (i.ach && !S.own.includes(i.key) && i.ach.v(S) >= i.ach.n) { S.own.push(i.key); gifts.push({ k: 'gift', key: i.key }); }
  }
  const float = (t, cls = '') => { const e = document.createElement('span'); e.className = `dmg ${cls}`; e.textContent = t; $('.stage')?.append(e); };
  function slip(id) {
    const b = S.bad.list.find(x => x.id === id), loss = Math.min(b.hp, S.hp - 1);
    b.lost.push(loss); S.hp -= loss; log = loss ? `${b.name}: −${loss} HP. Чесно відмічено.` : 'Здоров’я вже на мінімумі. Квести його відновлять.';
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
    beep('level'); draw(); toast(pay ? 'Ціль досягнуто! Скриня чекає в квестах' : 'Ціль досягнуто!');
  }
  function tick(id) {
    const m = S.qs.find(x => x.id === id), [, xp, co] = DIFF[m.diff], k = m.done ? -1 : 1, was = slv(m.skill), parts = Math.floor(S.sk[m.skill] / PART);
    m.done = !m.done; S.xp = Math.max(0, S.xp + k * xp); S.coins += k * co; S.sk[m.skill] = Math.max(0, S.sk[m.skill] + k * xp); S.total += k;
    const got = Math.floor(S.sk[m.skill] / PART) - parts; S.coins += got * PART_COINS; // після скасування баланс може стати від’ємним: витрачене не з’являється знову
    if (k > 0) { m.heal = Math.min(1, HP - S.hp); S.hp += m.heal; } else S.hp = Math.max(1, S.hp - (m.heal || 0));
    S.boss.hp = Math.min(bossMax(), S.boss.hp - k * xp);
    if (k < 0) { log = S.coins < 0 ? 'Удар скасовано. Ці монети вже витрачено, тож баланс нижче нуля.' : 'Удар скасовано.'; draw(); return; }
    S.tried.tick = 1; S.sad = false; hit = 5; beep('hit'); log = `Удар на ${xp}! ${SK[m.skill].name}: +${xp} XP.${got > 0 ? ` Поділка скіла: +${PART_COINS} монет.` : ''}`;
    if (slv(m.skill) > was) toast(`${SK[m.skill].name}: рівень ${slv(m.skill)}`);
    if (S.boss.hp <= 0) {
      const pool = ITEMS.filter(i => i.price && !S.own.includes(i.key)), it = pool[Math.floor(Math.random() * pool.length)];
      S.chests.push({ why: `${BOSS[S.boss.id].name}: перемога!`, coins: 100, item: it?.key, boss: 1 }); S.kills++;
      S.boss = { id: S.boss.id === 'sofa' ? 'phone' : 'sofa', hp: BOSS_HP }; log = `Боса здолано! Наступний: ${BOSS[S.boss.id].name}.`;
    }
    if (S.qs.length > 2 && S.qs.every(x => x.done) && !S.paid) { S.paid = true; S.perfect++; S.chests.push({ why: 'Усі квести закрито!', coins: 20 }); }
    rewards(); draw();
    float(`−${xp}`);
    clearTimeout(timer); timer = setTimeout(() => { if (!sheet && S.tab === 'today' && !full) pop(true); }, 1100);
  }

  // Закрити день. gap: скільки діб минуло; пропущені дні забирають здоров’я й серію лише один раз.
  function closeDay(gap) {
    const d = doneN(), n = S.qs.length, rest = S.set.rest, missed = gap - (d ? 1 : 0), clean = d && badOn() && !slips(); let won = false, used = false;
    if (d || !rest) S.past.push([d, n]); if (!rest) for (let i = 1; i < Math.min(gap, 7); i++) S.past.push([0, n]); S.past = S.past.slice(-6);
    if (d) { S.streak++; S.hp = Math.min(HP, S.hp + 2 + (clean ? CLEAN.hp : 0)); if (clean) S.coins += CLEAN.coins; if (S.streak % FREEZE_DAYS === 0 && S.freeze < FREEZE_MAX) { S.freeze++; won = true; } log = clean ? `День без зривів: +${CLEAN.hp} HP і ${CLEAN.coins} монет.` : 'Герой відпочив і готовий до справ.'; }
    rewards();
    if (missed > 0) {
      if (rest) log = 'Режим відпочинку: серію і здоров’я збережено.';
      else if (S.freeze >= missed) { S.freeze -= missed; used = true; log = 'Заморозка врятувала серію.'; }
      else { S.streak = 0; S.hp -= 15; log = 'Герой утомився, але все здобуте з ним.'; if (S.hp <= 0) { S.hp = 25; log = 'Герой відлежався в таверні й повертається.'; } }
    }
    S.sad = missed > 0 && !rest; S.paid = false; S.qs.forEach(m => m.done = false); S.bad.list.forEach(b => b.lost = []);
    const text = log; if (won && missed <= 0) log = `Серія ${S.streak} днів: +1 заморозка в запас.`;
    return { d, n, text, won, used };
  }
  // Справжня гра: перевірити, чи настала нова доба
  function roll() {
    if (S.demo || S.intro || sheet || full) return;
    const t = dayKey(), gap = daysFrom(S.day, t); if (gap <= 0) return;
    clearTimeout(timer); const r = closeDay(gap); S.day = t; if (!S.visits.includes(t)) S.visits.push(t); S.tab = 'today'; tryOn = null; show({ k: 'morning', ...r });
  }
  const clear = s => { clearTimeout(timer); S = s; tryOn = sheet = null; gifts = []; full = editLv = false; style = ''; log = ''; hit = 0; draw(false); };

  const DO = {
    step: v => { $('#toast').className = ''; S.intro.step = +v; if (+v === 3) { const ok = offers().map(o => o.key); S.intro.quests = S.intro.quests?.filter(k => ok.includes(k)); if (!S.intro.quests?.length || S.intro.for !== S.intro.skills.join()) S.intro.quests = suggest(); S.intro.for = S.intro.skills.join(); } draw(false); },
    introskill: k => { const p = S.intro.skills; if (p.includes(k)) S.intro.skills = p.filter(x => x !== k); else if (p.length < OWN_MAX) p.push(k); else toast('Для старту досить двох. Решту додаси згодом'); draw(); },
    introquest: k => { const p = S.intro.quests; if (p.includes(k)) S.intro.quests = p.filter(x => x !== k); else if (p.length < Q_MAX) p.push(k); else toast('П’ять квестів це максимум для старту'); draw(); },
    begin: () => {
      const I = S.intro; I.skills.forEach(k => S.sk[k] = 0); S.qs = offers().filter(o => I.quests.includes(o.key)).map((o, i) => ({ id: i + 1, name: o.name, skill: o.k, diff: o.diff, done: false }));
      S.card.pick = [...I.skills, 'health', 'power', 'mind', 'order', 'social', 'money'].slice(0, 6); S.intro = null; S.tab = 'today'; S.tried = {}; S.day = S.first = dayKey(); S.visits = [S.day]; navigator.storage?.persist?.().catch(() => {});
      log = 'Диван-ненажера краде твій час. Виконай квест, щоб ударити!'; draw(false); $('.tick')?.focus({ preventScroll: true });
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
    demo: () => clear({ ...fresh(), set: S.set }), restart: () => show({ k: 'restart' }), streak: () => show({ k: 'streak' }), backup: () => show({ k: 'backup' }),
    copy: async () => { try { await navigator.clipboard.writeText($('#bc').value); toast('Код скопійовано'); } catch { $('#bc').focus(); $('#bc').select(); toast('Скопіюй виділений код вручну'); } },
    tab: v => { $('#toast').className = ''; S.tab = v; tryOn = null; editLv = false; style = ''; log = ''; draw(false); },
    tick: v => tick(+v),
    edit: v => show({ k: 'edit', m: S.qs.find(m => m.id === +v) || { id: 0, name: '', skill: 'health', diff: 'mid' } }),
    del: v => { S.qs = S.qs.filter(m => m.id !== +v); sheet = null; draw(); toast('Квест видалено'); },
    goalidea: v => addGoal(sheet.id, SK[sheet.id].path[v]), goal: v => checkGoal(sheet.id, +v), goaldel: v => { S.goals[sheet.id] = goalsOf(sheet.id).filter(g => g.id !== +v); draw(); },
    close: () => { const k = sheet; sheet = null; draw(); if (k && ['gift', 'chest', 'morning'].includes(k.k)) pop(); },
    end: () => show({ k: 'end' }),
    next: () => { closeDay(1); sheet = null; draw(false); pop(); },
    slip: v => slip(+v),
    unslip: v => { S.hp = Math.min(HP, S.hp + S.bad.list.find(b => b.id === +v).lost.pop()); log = 'Зрив скасовано.'; draw(); if (!$(`#u${v}`)) $(`#b${v}`).focus({ preventScroll: true }); },
    bad: () => show({ k: 'bad' }), badadd: v => addBad(...BAD[v]),
    baddel: v => { S.bad.list = S.bad.list.filter(b => b.id !== +v); if (!S.bad.list.length) S.bad.on = false; draw(); },
    badhp: v => { const [id, h] = v.split(',').map(Number); S.bad.list.find(b => b.id === id).hp = h; draw(); },
    badon: () => { S.bad.on = true; S.tried.bad = 1; sheet = null; draw(); toast('Спокуси під квестами'); },
    badoff: () => { S.bad.on = false; sheet = null; draw(); toast('Спокуси вимкнено, список збережено'); },
    chest: () => show({ k: 'chest', c: S.chests[0] }),
    openchest: () => { beep('coin'); const c = S.chests.shift(); S.coins += c.coins; if (c.item) { if (S.own.includes(c.item)) { delete c.item; S.coins += 50; c.coins += 50; } else S.own.push(c.item); } S.tried.chest = 1; show({ k: 'chest', c, open: true, shown: true }); },
    slot: v => { S.slot = v; tryOn = null; draw(); }, style: v => { style = v; tryOn = null; draw(false); },
    try: v => { tryOn = v; draw(); },
    look: v => { const [k, x] = v.split(','); S.look[k] = isNaN(x) ? x : +x; S.tried.look = 1; draw(); },
    random: () => { const any = a => a[Math.floor(Math.random() * a.length)], n = a => Math.floor(Math.random() * a.length), sex = any(['m', 'f']); S.look = { sex, skin: any(SKIN_ORDER.slice(0, 8)), hair: any(Object.keys(HAIR)), color: n(HAIRC), eyes: n(EYES), beard: sex === 'm' ? any(Object.keys(BEARDS)) : 'none' }; S.tried.look = 1; draw(); },
    petpick: v => { S.eq.pet = v; draw(); }, morepets: () => { style = ''; S.slot = 'pet'; draw(false); },
    petlook: v => { const [k, x] = v.split(','), id = S.eq.pet; S.pets[id] = { ...petLook(id), [k]: isNaN(x) ? x : +x }; S.tried.look = 1; draw(); },
    settings: () => show({ k: 'settings' }),
    set: v => { const [k, x] = v.split(','); S.set[k] = x; if (k === 'lang') log = ''; draw(); },
    flip: k => { S.set[k] = !S.set[k]; draw(); if (k === 'sound') beep('coin'); },
    on: () => { const i = item(tryOn); S.eq[i.slot] = i.id; tryOn = null; S.tried.wear = 1; draw(); },
    off: () => { delete S.eq[item(tryOn).slot]; tryOn = null; draw(); },
    buy: () => { beep('coin'); const i = item(tryOn); S.coins -= i.price; S.own.push(i.key); S.eq[i.slot] = i.id; tryOn = null; S.tried.wear = 1; draw(); toast(`${i.name}: твоє`); },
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
    reset: () => clear({ ...newborn(), set: S.set }),
  };
  let picUrl = '';
  const fbDone = t => { S.fb.sent = Math.max(1, S.visits.length); sheet = null; draw(); toast(t); };
  const addQ = (s, i) => { const [name, diff] = s.ideas[i]; if (!S.qs.some(q => q.name === name)) S.qs.push({ id: Math.max(0, ...S.qs.map(q => q.id)) + 1, name, skill: s.id, diff, done: false }); };

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) DO[b.dataset.a](b.dataset.v); else if (e.target.id === 'over') full ? DO.unfull() : DO.close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (full) DO.unfull(); else if (sheet) DO.close(); } });
  document.addEventListener('input', e => {
    const { id, value } = e.target, p = S.eq.pet;
    if (id === 'fgood' || id === 'fbad') { S.fb[id.slice(1)] = value; save(); }
    if (id === 'hn') { S.name = value.trim(); save(); } if (id === 'pn') { S.pets[p] = { ...petLook(p), name: value.trim() }; save(); } if (['hn', 'pn'].includes(id)) { const c = $('.cap'), t = capText(); if (c) { c.textContent = t; c.hidden = !t; } } if (id === 'rt' && value) { S.set.time = value; save(); }
    if (e.target.id === 'ct') { S.card.title = e.target.value; cards(); save(); } });
  document.addEventListener('submit', e => {
    e.preventDefault(); if (e.target.id === 'rf') { try { const n = unpack($('#rc').value); clear(n); toast('Героя відновлено'); roll(); } catch { $('#rerr').textContent = tr('Код не підійшов. Скопіюй його повністю й спробуй ще раз.'); } return; }
    if (e.target.id === 'gf') { addGoal(sheet.id, $('#gn').value); return; }
    if (e.target.id === 'bf') { const n = $('#bn').value.trim(); if (n) { $('#bn').value = ''; addBad(n, 1); } return; }
    const F = new FormData(e.target), m = sheet.m, name = $('#mn').value.trim(); if (!name) return;
    const x = { name: name === tr(m.name) ? m.name : name, skill: F.get('sk') || m.skill, diff: F.get('df') || m.diff };
    if (m.id) Object.assign(m, x); else S.qs.push({ id: Math.max(0, ...S.qs.map(q => q.id)) + 1, done: false, ...x });
    sheet = null; draw(); toast(m.id ? 'Збережено' : 'Квест на дошці');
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
    if (s?.v === 4) { const f = fresh(); S = { ...f, goals: {}, ...s, look: { ...f.look, ...s.look }, fb: { ...f.fb, ...s.fb }, set: { ...f.set, ...s.set } }; }
    draw(false); if (!S.demo && !S.intro && !S.visits.includes(dayKey()) && S.day === dayKey()) S.visits.push(dayKey()); roll();
  };
  document.fonts?.ready.then(cards); document.fonts?.addEventListener?.('loadingdone', cards);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) roll(); }); setInterval(roll, 60000);
  if (WEB) {
    document.documentElement.classList.add('web');
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (S.intro?.step === 0 || sheet?.k === 'settings') draw(); });
    addEventListener('appinstalled', () => { installer = null; draw(); });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const hot = window.claude?.hot; hot?.snapshot?.(() => S); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
