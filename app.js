// Екрани гри. Правила в rules.js, вхід і зв’язок із сервером в account.js.
{
  const KEY = 'life-rpg-proto-2';
  const { use, run, time, keepDare, clean, safeLook, plan, longer, DIFF, HP, MISS, LOW, LAP_UP, BOSSES, bossHp, bossAt, bossOpen, WEAK, WEAK_X, weakOf, dmgOf, REGEN, rage, DARE, DARES, lapNo, FREEZE_DAYS, FREEZE_MAX, LV, PART, PART_COINS, inLv, lvOf, GOAL_MAX, GOAL_DAYS, GOAL_COINS, BAD_MAX, CLEAN, NODES, node, ITEMS, rar, item, need, level, dayKey, daysFrom, WD, now, wday, shift, runsOf, due, met, weekly, today, inPlan, planN, avail, allDone, fresh, OWN_MAX, Q_MAX, newborn, plural, bossMax, doneN, mine, extra, slv, goalsOf, active, badOn, slips, stable, got, ready, XP_DAY, Q_ALL } = RULES;
  const SLOTS = { head: 'Голова', body: 'Одяг', arm: 'Зброя', shield: 'Друга рука', cape: 'Плащ', pet: 'Улюбленець', bg: 'Місце' };
  // Репліка боса під ситуацію, без повтору попередньої
  let line = '';
  const taunting = () => S.set.taunts && !S.set.rest; // хто хворіє чи відпочиває, того бос не чіпає
  const speak = (id, kind) => { const x = kind === 'done' ? DONE_TAUNTS : TAUNTS[id][kind], list = Array.isArray(x[0]) ? x : [x], left = list.filter(p => p[0] !== line); return line = (left.length ? left : list)[Math.floor(Math.random() * (left.length || list.length))][0]; };
  const nowSay = () => {
    const d = doneN(), id = S.boss.id, open = S.dare && !S.dare.done, h = new Date().getHours();
    if (allDone()) return speak(id, 'done'); if (S.sad) return speak(id, 'back'); if (open && Math.random() < .35) return line = DARE_TAUNTS[S.dare.k][0];
    return speak(id, rage() ? 'low' : !d && planN() && !S.demo && (h >= 19 || h < 4) ? 'late' : 'idle');
  };
  const BAD = [['Година в соцмережах', 2], ['Сон після опівночі', 2], ['Відкладена важлива справа', 1], ['Імпульсивна покупка', 1], ['Серіал замість справ', 1], ['Куріння', 3], ['Алкоголь', 3], ['Азартні ігри', 3]];
  const BRANCHES = { p: 'Шлях', b: 'Битви', m: 'Майстерність', c: 'Колекція' };
  const RARE = ['Звичайна', 'Рідкісна', 'Епічна', 'Легендарна'];
  const shop = slot => ITEMS.filter(i => i.slot === slot).sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));

  const rank = l => l < 5 ? 'Новачок' : l < 10 ? 'Шукач' : l < 20 ? 'Мандрівник' : l < 40 ? 'Майстер' : 'Легенда';

  const whenText = m => m.days ? m.days.map(i => WD[i]).join(', ') : '';

  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let S = use(newborn()), tryOn = null, sheet = null, gifts = [], hit = 0, T = 0, timer, full = false, style = '', group = 'lang', log = '', speech = '';

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const still = () => calm.matches || !S.set.motion, petLook = id => S.pets[id] || {};
  const mood = () => { const d = doneN(); return hit || allDone() ? 'happy' : S.hp <= 10 || (!d && S.sad) ? 'sad' : 'ok'; };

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

  // Відгук: просимо на 3-й і 7-й день, далі ще тричі кожні 5 днів. Лише після виконаного квесту. Хто відповів після 7-го дня або вибрав «Більше не питати», того не чіпаємо.
  const FB_DAYS = [3, 7, 12, 17, 22], fbDay = () => FB_DAYS.filter(n => S.visits.length >= n).at(-1) || 0;
  const askFb = () => { const d = fbDay(); return !S.demo && d > 0 && !S.fb.no && doneN() > 0 && S.fb.sent < Math.min(d, 7) && (S.fb.skip || 0) < d; };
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
  const WHY = { limit: 'На сьогодні повідомлення до ШІ закінчилися.', budget: 'Запас ШІ на цей місяць вичерпано.', today: 'Запас ШІ на сьогодні вичерпано, завтра він оновиться.', paused: 'Сьогодні було кілька запитів не про гру, тому ШІ повернеться завтра.', busy: 'Забагато повідомлень поспіль. Зачекай хвилину.', net: 'ШІ зараз недоступний.', mail: 'ШІ відповідатиме, коли підтвердиш пошту в акаунті.', login: 'Увійди в акаунт знову, щоб розмовляти зі ШІ.' };
  const HARD = /суїцид|самогуб|покінчити (з|із) (собою|життям)|не хочу жити|вбити себе|нашкодити собі|suicid|kill myself|hurt myself|self.?harm/i;
  let waiting = false;
  const petId = () => S.eq.pet || 'chin', petKind = () => tr(item('pet:' + petId()).name), petName = () => petLook(petId()).name || petKind(), aiOpen = () => ACC.on && ACC.linked() && ACC.a.open, aiOn = () => aiOpen() && S.coach.ok === 1;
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
  const aiFlip = () => aiOpen() ? `<button class="flip px" id="f-ai" role="switch" aria-checked="${S.coach.ok === 1}" data-a="coachai" data-v="${S.coach.ok === 1 ? 2 : 1}"><span><b>Відповіді ШІ</b>Улюбленцю відповідає Claude від Anthropic. Туди йдуть повідомлення, ім’я улюбленця, рівні, квести, цілі й серія</span><i class="px"></i></button>` : ACC.on && !ACC.linked() ? '<p class="lead tight">Відповіді ШІ відкриються, коли створиш акаунт.</p>' : '';
  const bubble = m => `<li class="${m.r === 'u' ? 'me' : 'it'}"><p class="px" data-raw>${esc(m.t)}</p>${m.ai ? `<button class="link flag" id="fl${m.id}" data-a="flagai" data-v="${m.id}">Поскаржитися</button>` : ''}${(m.q || []).map((q, i) => { const on = S.qs.some(x => x.name === q.name), ok = S.sk[q.skill] != null; return `<button class="give px" id="cq${m.id}-${i}" data-a="coachq" data-v="${m.id},${i}" style="--c:${SK[q.skill].color}" ${on || !ok ? 'disabled' : ''} aria-label="Додати квест: ${esc(q.name)}">${badge(q.skill)}<span><b>${esc(q.name)}</b><span class="meta">${reward(q.diff)}${q.n || q.days ? `<span>${perWeek(q)}</span>` : ''}</span></span>${on ? IC.check : IC.plus}</button>`; }).join('')}${(m.h || []).map((h, i) => { const on = S.sk[h.skill] != null; return `<button class="give px" id="ch${m.id}-${i}" data-a="coachh" data-v="${h.skill}" ${on ? 'disabled' : ''}>${badge(h.skill)}<span><b>${SK[h.skill].name}</b>${on ? '<span>Уже розвиваєш</span>' : `<span data-raw>${esc(h.why)}</span>`}</span>${on ? IC.check : IC.plus}</button>`; }).join('')}${m.why ? `<small>${WHY[m.why]}</small>` : ''}</li>`;
  async function ask(text, kind) {
    text = text.trim().slice(0, 400); if (!text || waiting) return;
    const C = S.coach, log = C.log.filter(m => !m.why && !m.off).slice(-12).map(({ r, t }) => ({ r, t })), local = () => COACH[kind](facts());
    put(C, 'u', { t: text }); if (kind === 'hobby') C.asked++; if (sheet?.k === 'coach') sheet.text = '';
    if (!aiOn()) { put(C, 'p', local()); if (kind === 'hobby') save(); draw(); return; }
    waiting = true; draw(); const mineId = C.log.at(-1).id; let a = null, off = false, why = 'net'; const F = facts(), stop = new AbortController(), t = setTimeout(() => stop.abort(), 55000);
    try {
      const token = await ACC.token(), r = await fetch(TALK, { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ lang: S.set.lang, text, log, game: {
        kind: petKind(), pet: petLook(petId()).name || '', wd: wday(now()), hour: new Date().getHours(), lv: level(S.xp).lv, age: S.visits.length, hp: S.hp, streak: S.streak, stable: F.stable, rest: S.set.rest, sk: F.sk.map(({ id, lv, xp }) => ({ id, lv, xp })), goals: F.goals,
        qs: S.qs.map(q => ({ name: tr(q.name), s: q.skill, d: q.diff, days: q.days, n: q.n, wk: runsOf(q), done: q.done, runs: (q.runs || []).length })) } }) });
      const j = await r.json().catch(() => ({})); if (r.ok && j.off) off = true; else if (r.ok && typeof j.text === 'string' && j.text) a = j; else why = j.error || (r.status === 429 ? 'busy' : 'net'); if (why === 'auth') why = 'login';
    } catch {} finally { clearTimeout(t); waiting = false; }
    if (S.coach !== C) { if (sheet?.k === 'coach') draw(); return; } // героя тим часом замінили
    const en = S.set.lang === 'en';
    if (off && !HARD.test(text)) { // сторонній запит: у подальшу розмову з ШІ він не потрапляє
      const m = C.log.find(x => x.id === mineId); if (m) m.off = 1;
      put(C, 'p', { off: 1, t: en ? 'I only help with your habits, skills and this game, so I will not do that task for you. But I can turn it into a quest: tell me what you want to get done, and we will split it into steps.' : 'Я допомагаю лише зі звичками, скілами й цією грою, тож саму роботу за тебе не зроблю. Але її можна перетворити на квест: розкажи, що хочеш завершити, і розіб’ємо це на кроки.' });
    } else if (a) {
      put(C, 'p', { ai: 1, t: a.text.slice(0, 1200), q: (Array.isArray(a.quests) ? a.quests : []).filter(q => S.sk[q?.skill] != null && DIFF[q.diff] && q.name).slice(0, 2).map(q => ({ name: String(q.name).slice(0, 40), skill: q.skill, diff: q.diff, ...plan(q) })), h: (Array.isArray(a.hobbies) ? a.hobbies : []).filter(h => SK[h?.skill] && !SK[h.skill].base).slice(0, 2).map(h => ({ skill: h.skill, why: String(h.why || '').slice(0, 160) })) });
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
      ${choice('Мова', [['uk', 'Українська'], ['en', 'English']], S.set.lang, 'set', 'lang')}${installUI()}</div><div class="foot"><button class="main px" id="nx" data-a="step" data-v="1">Створити героя</button><button class="ghost px" id="demo" data-a="demo">Подивитися приклад із 7 рівнем</button>${!ACC.on ? '' : ACC.linked() ? '<button class="link" id="have" data-a="comeback">Повернути героя з акаунта</button>' : '<button class="link" id="have" data-a="acc" data-v="in">У мене вже є акаунт</button>'}</div>`,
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
  const prog = x => Math.min(x.v(S), x.n);
  const cell = x => { const on = got(x.id), next = !on && ready(x); return `<button class="node px ${on ? 'on' : next ? 'next' : 'far'}" id="a-${x.id}" data-a="node" data-v="${x.id}" aria-label="${on || next ? x.name : 'Невідома ачівка'}">${on || next ? pic(...x.icon.split(':')) : '<b>?</b>'}${next ? `<i><u style="width:${prog(x) / x.n * 100}%"></u></i>` : ''}</button>`; };

  // Одне прохання на екрані квестів за раз: зберегти героя, увімкнути нагадування або лишити відгук
  const plea = (h, t, go, yes, no, more = '') => `<section class="nudge px"><b>${h}</b><p>${t}</p><div><button class="main px" id="ng" data-a="${go}">${yes}</button><button class="ghost px" id="nn" data-a="skip" data-v="${no}">Не зараз</button></div>${more}</section>`;
  const offerAcc = () => ACC.on && !ACC.linked() && !S.demo && S.total > 0 && (S.nag || 0) < (S.visits.length > 2 ? 2 : 1), offerPush = () => ACC.linked() && canPush() && !S.set.remind && doneN() > 0 && !S.nagPush;
  const nudge = () => offerAcc() ? plea('Збережи героя', 'Зараз він живе лише в цьому браузері. З акаунтом герой не зникне і відкриється на іншому пристрої.', 'acc', 'Створити акаунт', 'nag')
    : offerPush() ? plea('Нагадати завтра?', `Одне сповіщення на день, якщо лишаться квести. Час: ${S.set.time}, зміниш у налаштуваннях.`, 'pushon', 'Так, нагадай', 'push')
    : askFb() ? plea('Як тобі гра?', 'Кілька слів допоможуть зробити її кращою.', 'feedback', 'Написати відгук', 'fb', '<button class="link" id="nf" data-a="skip" data-v="never">Більше не питати</button>') : '';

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
      ${nudge()}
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
      <h3>Скіли на картці</h3><p class="lead tight">Познач до шести. Рівні беруться з гри.</p><ul class="step">${mine().map(k => `<li><button class="box px" id="b-${k}" data-a="pick" data-v="${k}" aria-pressed="${S.card.pick.includes(k)}" aria-label="Показувати: ${SK[k].name}">${S.card.pick.includes(k) ? IC.check : ''}</button><b>${SK[k].name}</b><output>${slv(k)}</output></li>`).join('')}</ul>`;

  /* Рейтинг: спільна таблиця на сервері (netlify/functions/rating.mjs). Участь лише за бажанням гравця. */
  const TOP = 50;
  let part = '', board = null, why = '', netErr = '', busy = false, by = '', joinName = null, far = 0; // why: чому гравця немає в таблиці, far: місце, якщо він нижче за таблицю
  const inRate = () => S.rate.on && !S.demo && !S.intro, score = (r, k) => k ? r.sk[k] || 0 : r.xp;
  // Дані з сервера написали інші гравці: лишаємо тільки те, що гра вміє показати
  const safeRow = r => { const n = x => Number.isFinite(x) ? Math.max(0, Math.min(1e6, Math.round(x))) : 0; return { id: /^[0-9a-f]{16}$/.test(r?.id) ? r.id : '', name: String(r?.name ?? '').slice(0, 32), xp: n(r?.xp), me: !!r?.me, sk: Object.fromEntries(Object.entries(r?.sk || {}).filter(([k]) => Object.hasOwn(SK, k)).map(([k, x]) => [k, n(x)])), look: safeLook(r?.look || {}), eq: { head: item('head:' + r?.eq?.head) ? r.eq.head : undefined, body: item('body:' + r?.eq?.body) ? r.eq.body : 'linen' } }; };
  // Однаковий досвід дає однакове місце
  const ranked = k => { const l = (board || []).filter(r => !k || score(r, k) > 0).sort((a, b) => score(b, k) - score(a, k)); return l.map(r => ({ ...r, i: board.indexOf(r), n: 1 + l.filter(x => score(x, k) > score(r, k)).length })); };
  const place = k => !k && far ? far : ranked(k).find(r => r.me)?.n;
  async function loadBoard(quiet) {
    if (!ACC.on) { netErr = 'Рейтинг працює лише на сайті гри.'; return false; }
    busy = true; if (!quiet) redraw();
    try { if (ACC.linked()) await ACC.sync(); const d = await ACC.api('rating', null, { method: 'GET', open: !ACC.linked() }); board = d.rows.map(safeRow); why = d.why; far = d.place || 0; netErr = ''; }
    catch (e) { netErr = e.code === 'login' ? 'Увійди в акаунт знову, щоб побачити своє місце.' : 'Рейтинг не завантажився. Перевір інтернет і спробуй ще раз.'; }
    busy = false; redraw(); return !netErr;
  }
  const redraw = () => { if (S.tab === 'card' && !part && !sheet && !full && !S.intro) draw(); };
  const rateRow = (r, k) => `<li class="px ${r.me ? 'me' : ''}"><b class="n n${r.n}">${r.n}</b><span class="face"><canvas data-art="face,${r.i}"></canvas></span><span class="who"><b data-raw>${esc(r.name)}</b>${r.me ? '<small>Це ти</small>' : ''}</span>${!r.me && r.id && ACC.linked() ? `<button class="more" id="rp${r.i}" data-a="player" data-v="${r.i}" aria-label="Поскаржитися на ім’я">${IC.more}</button>` : ''}<span class="lvl"><b>${k ? lvOf(score(r, k)) : level(r.xp).lv}</b>рівень</span></li>`;
  const rating = () => {
    const on = inRate(), keys = [...new Set([...mine(), ...(board || []).flatMap(r => Object.keys(r.sk).filter(k => r.sk[k]))])]; if (by && !keys.includes(by)) by = '';
    const list = ranked(by), me = list.find(r => r.me), top = list.slice(0, TOP);
    const form = (t, d) => `<form class="join px" id="jf"><b>${t}</b><p>${d}</p><label for="jn">Ім’я в рейтингу</label><input class="px" id="jn" required maxlength="16" value="${esc(joinName ?? S.name)}" autocomplete="off"><button class="main px" id="jb" ${busy ? 'disabled' : ''}>${on ? 'Змінити ім’я' : 'Приєднатися'}</button></form>`;
    const wall = (t, a, b) => `<div class="join px"><b>${t}</b>${a ? `<button class="main px" id="jb" data-a="${a}">${b}</button>` : ''}</div>`;
    const top1 = S.demo ? '<p class="lead">Це герой із прикладу, тому в рейтингу його немає. Почни свою гру, щоб змагатися з іншими.</p>'
      : !ACC.on ? '' : !ACC.linked() ? wall('Змагатися можна з акаунтом', 'acc', 'Створити акаунт') : !ACC.a.open ? wall(`Рейтинг відкриється з ${ACC.FREE_AGE} років`)
      : !on ? form('Змагайся з іншими гравцями', 'Інші побачать твоє ім’я, вигляд героя, рівень і рівні скілів. Квести, цілі та спокуси бачиш лише ти.')
      : why === 'mail' ? wall('Підтверди пошту, щоб потрапити в рейтинг', 'acc', 'Відкрити акаунт') : why === 'name' ? form('Це ім’я не підходить для рейтингу', 'Вибери інше, без грубих слів і без «адміна».')
      : `<p class="lead">${board ? me || far ? `Твоє місце: ${far || me.n} з ${Math.max(list.length, far)}. За день зараховуємо до ${XP_DAY} XP.` : 'Тут тебе ще немає. Виконай квест цього скіла.' : 'Дивимося, хто попереду.'}</p>`;
    return `${top1}
      <div class="tabs places">${['', ...keys].map(k => { const n = on && board ? place(k) : 0; return `<button class="px" id="by-${k}" data-a="by" data-v="${k}" aria-pressed="${by === k}"><b>${k ? SK[k].name : 'Загальний'}</b>${n ? `<small>${n} місце</small>` : ''}</button>`; }).join('')}</div>
      ${netErr ? `<p class="lead" role="alert">${netErr}</p>${location.protocol.startsWith('http') ? '<button class="ghost px" id="rr" data-a="rerate">Спробувати ще раз</button>' : ''}` : ''}
      ${board ? `<ol class="rank">${top.map(r => rateRow(r, by)).join('') || `<li class="px empty">${by ? 'У цьому скілі ще ніхто не має досвіду.' : 'Поки що тут порожньо. Стань першим.'}</li>`}${me && !top.includes(me) ? rateRow(me, by) : ''}</ol>` : busy ? '<p class="lead">Завантажую рейтинг…</p>' : ''}
      ${on ? '<button class="ghost px" id="lv0" data-a="leave">Вийти з рейтингу</button>' : ''}`;
  };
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
      const y = top + 41 + n * step, mid = y + 43, v = slv(k), s = SK[k]; rect(99, y, 86, 86, s.color);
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
  /* Акаунт. Крок вікна лежить у sheet.step, помилка в sheet.err */
  const OOPS = { used: 'На цю пошту вже є акаунт. Увійди в нього.', wrong: 'Пошта або пароль не підходять.', email: 'Перевір адресу пошти.', weak: 'Пароль закороткий, потрібно щонайменше 8 знаків.', slow: 'Забагато спроб. Зачекай кілька хвилин.', net: 'Немає зв’язку. Перевір інтернет і спробуй ще раз.', popup: 'Браузер не дав відкрити вікно Google. Дозволь спливні вікна або ввійди поштою.', disabled: 'Цей акаунт вимкнено.', recent: 'Для цього вийди з акаунта й увійди знову.', taken: 'Цей Google уже прив’язано до іншого акаунта.', code: 'Код не підходить або його вже використано.', quota: 'На сьогодні ліміт сервера вичерпано. Гра працює далі, спробуй завтра.', unsent: 'Останні дії ще не збережено на сервері. Під’єднайся до інтернету й спробуй знову.', other: 'Щось пішло не так. Спробуй ще раз.' };
  const NOTE = { net: 'Немає зв’язку з сервером. Дії збережено на пристрої, надішлемо їх пізніше.', login: 'Сервер просить увійти знову. Герой і дії на місці.', quota: OOPS.quota, deleted: 'Акаунт чекає на видалення. Увійди, щоб скасувати.', late: 'Частину дій сервер не зарахував: їх уже виконано на іншому пристрої або день закрився.' };
  const google = t => `<button class="ghost px" id="ago" data-a="google">${t}</button>`, field = (id, t, type, auto, x = '') => `<label for="${id}">${t}</label><input class="px" id="${id}" type="${type}" autocomplete="${auto}" required ${x}>`;
  const mail = s => field('am', 'Пошта', 'email', 'email', `value="${esc(s.mail || '')}" inputmode="email"`);
  const two = (h, t, a, b) => `<button class="hero2 px" data-a="${a}" id="${b}"><b>${t}</b><span data-raw>${esc(h.name || tr('Без імені'))}</span><span>Рівень ${level(h.xp).lv}, квестів: ${h.total}</span></button>`;
  const STEPS = {
    age: s => `<h2>Скільки тобі повних років?</h2><p>Від віку залежить, що доступно в акаунті. Зберігаємо лише вікову групу.</p><form id="af"><label for="ag">Вік</label><input class="px" id="ag" type="number" inputmode="numeric" min="1" max="120" required value="${s.age || ''}"><button class="main px" id="ak">Далі</button></form>`,
    parent: () => `<h2>Потрібна згода дорослого</h2><p>До ${ACC.FREE_AGE} років рейтинг і ШІ закриті, а решта гри працює. Покажи цей екран комусь із батьків.</p><form id="af"><label class="opt wide"><input type="checkbox" id="apar" required><span class="px">Я мама, тато або опікун і дозволяю акаунт</span></label><button class="main px" id="ak">Далі</button></form>`,
    young: () => `<h2>Акаунт з ${ACC.MIN_AGE} років</h2><p>Гра працює й без нього: герой лишається в цьому браузері.</p>`,
    new: s => `<h2>Новий акаунт</h2>${s.age >= ACC.FREE_AGE ? google('Продовжити з Google') + '<p class="or">або пошта</p>' : ''}<form id="af">${mail(s)}${field('ap', 'Пароль, від 8 знаків', 'password', 'new-password', 'minlength="8"')}<button class="main px" id="ak">Створити акаунт</button></form>
      <p class="lead tight">Створюючи акаунт, ти погоджуєшся з <a href="privacy.html" target="_blank" rel="noopener">політикою приватності</a>.</p><button class="link" id="aswap" data-a="acc" data-v="in">У мене вже є акаунт</button>`,
    in: s => `<h2>Вхід</h2>${google('Увійти з Google')}<p class="or">або пошта</p><form id="af">${mail(s)}${field('ap', 'Пароль', 'password', 'current-password')}<button class="main px" id="ak">Увійти</button></form><button class="link" id="afor" data-a="accstep" data-v="forgot">Не пам’ятаю пароль</button><button class="link" id="aco" data-a="accstep" data-v="code">Немає доступу до пошти</button>${ACC.linked() ? '' : '<button class="link" id="aswap" data-a="acc">Створити новий акаунт</button>'}`,
    forgot: s => `<h2>Новий пароль</h2>${s.ok ? '<p role="status">Якщо така пошта є, лист уже в дорозі. Перевір також папку зі спамом.</p>' : `<p>Надішлемо лист із посиланням, щоб поставити новий пароль. Так можна увійти й у акаунт, створений через Google.</p><form id="af">${mail(s)}<button class="main px" id="ak">Надіслати лист</button></form>`}<button class="link" id="aswap" data-a="acc" data-v="in">Назад до входу</button>`,
    code: () => `<h2>Запасний код</h2><p>Його гра показала після реєстрації. Після входу прив’яжи нову пошту або Google.</p><form id="af"><label for="ac">Код</label><input class="px" id="ac" required autocomplete="off" autocapitalize="characters" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"><button class="main px" id="ak">Увійти за кодом</button></form><button class="link" id="aswap" data-a="acc" data-v="in">Назад до входу</button>`,
    two: s => `<h2>Знайшлося два герої</h2><p>Який лишається? Другого буде замінено, досвід двох героїв не додається.</p>${two(s.r.hero, 'З акаунта', 'useacc', 'ak')}${two(S, 'З цього пристрою', 'usehere', 'uh')}`,
    saved: s => `<h2>${s.fresh ? 'Героя збережено' : 'Новий запасний код'}</h2><p>Запиши запасний код. Він поверне акаунт, якщо не буде доступу до пошти. Більше ми його не покажемо.</p><p class="code px" id="rcode" data-raw>${s.code}</p><button class="ghost px" id="acopy" data-a="copycode">Скопіювати код</button>${ACC.user && !ACC.user.emailVerified && s.fresh ? '<p class="lead tight">Ще ми надіслали лист для підтвердження пошти. Він відкриє рейтинг і ШІ.</p>' : ''}<button class="main px" id="ak" data-a="close">Код записано</button>`,
    del: s => `<h2>Акаунт чекає на видалення</h2><p>Його буде стерто ${new Date(s.r.del).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'uk-UA')}. До того дня все можна повернути.</p><button class="main px" id="ak" data-a="undelete">Повернути акаунт</button><button class="ghost px" id="aout" data-a="accout">Вийти</button>`,
    bye: () => `<h2>Видалити акаунт?</h2><p>Герой, квести, цілі, спокуси й місце в рейтингу зникнуть. 14 днів можна передумати: досить увійти знову. Потім стираємо все назавжди, а в копіях дані зникнуть ще за 5 тижнів.</p><button class="ghost px red" id="ady" data-a="delacc">Видалити акаунт</button><button class="main px" id="ak" data-a="accstep" data-v="me">Залишити</button>`,
    move: s => s.ok ? '<h2>Перевір нову пошту</h2><p role="status">Адреса зміниться, коли відкриєш посилання з листа.</p><button class="main px" id="ak" data-a="accstep" data-v="me">Готово</button>' : `<h2>Нова пошта</h2><form id="af">${mail({})}<button class="main px" id="ak">Надіслати лист</button></form>`,
    me: () => { const u = ACC.user, w = ACC.ways(); return `<h2>Акаунт</h2>${ACC.note ? `<p class="warn px" role="alert">${NOTE[ACC.note]}</p>` : ''}${ACC.note === 'login' || ACC.note === 'deleted' ? '<button class="main px" id="ain" data-a="accstep" data-v="in">Увійти знову</button>' : ''}
      ${u ? `<div class="flip px still"><span><b data-raw>${esc(u.email || tr('Пошти немає'))}</b>${!u.email ? 'Додай пошту або Google, щоб увійти наступного разу' : u.emailVerified ? 'Пошту підтверджено' : 'Пошту ще не підтверджено'}</span></div>` : ''}
      ${u?.email && !u.emailVerified ? '<button class="main px" id="ave" data-a="checkmail">Пошту підтверджено, перевірити</button><button class="ghost px" id="avs" data-a="mailagain">Надіслати лист ще раз</button>' : ''}
      ${u ? `${w.includes('google.com') || !ACC.a.open ? '' : '<button class="ghost px" id="agl" data-a="addgoogle">Додати вхід через Google</button>'}${w.includes('password') ? '' : '<button class="ghost px" id="apw" data-a="setpass">Додати пароль</button>'}<button class="ghost px" id="amv" data-a="accstep" data-v="move">Змінити пошту</button><button class="ghost px" id="anc" data-a="newcode">Новий запасний код</button><button class="ghost px" id="aex" data-a="exportme">Завантажити мої дані</button>` : ''}
      <button class="ghost px" id="aout" data-a="accout">Вийти</button>${u ? '<button class="ghost px red" id="adl" data-a="accstep" data-v="bye">Видалити акаунт</button>' : ''}<p class="lead tight"><a href="privacy.html" target="_blank" rel="noopener">Політика приватності</a></p>`; },
  };
  const step = (name, x = {}) => { sheet = { ...(sheet?.k === 'acc' ? sheet : {}), k: 'acc', err: '', ok: false, busy: false, ...x, step: name }; $('#toast').className = ''; draw(false); $('.sheet input,.sheet .main,.sheet button')?.focus({ preventScroll: true }); };
  // Дія з мережею: блокує вікно на час запиту й показує зрозумілу помилку
  async function act(f) {
    if (sheet?.busy) return; const mine = sheet; if (mine) { mine.busy = true; mine.err = ''; draw(); }
    try { await f(); } catch (e) { if (e.code !== 'closed' && mine) mine.err = OOPS[e.code] || OOPS.other; if (!mine) toast(OOPS[e.code] || OOPS.other); }
    if (mine) mine.busy = false; if (sheet === mine) draw();
  }
  // Після входу: чи є вже герой в акаунті й чи не розходиться він із тим, що на телефоні
  const own = () => !S.intro && !S.demo && S.total > 0;
  async function entered() {
    const old = ACC.a.uid; if (old && old === ACC.user.uid) { await ACC.sync(); return step('me'); }
    const r = await ACC.hello(); if (r.del) return step('del', { r });
    if (r.has) { if (!old && own()) return step('two', { r }); ACC.link(r); toast('Героя завантажено'); return; }
    if (!sheet.age) return step('age', { then: 'make' }); await make();
  }
  async function make() {
    const { age, parent } = sheet; if (S.intro || S.demo) { ACC.a.wait = { age, parent }; ACC.keep(); if (S.demo) return clear({ ...newborn(), set: S.set }); sheet = null; toast('Тепер створи героя'); return draw(); }
    const r = await ACC.start({ ...S, coach: undefined }, age, parent); ACC.link({ ...r, code: 1 }); step('saved', { code: r.code, fresh: true });
  }
  const FORM = {
    age: () => { const n = +$('#ag').value; if (n < ACC.MIN_AGE) { ACC.a.young = dayKey(); ACC.keep(); if (ACC.user) ACC.start({}, n).catch(() => {}); return step('young'); } sheet.age = n; sheet.parent = false; if (n < ACC.FREE_AGE) return step('parent'); return sheet.then === 'make' ? act(make) : step('new'); },
    parent: () => { sheet.parent = true; return sheet.then === 'make' ? act(make) : step('new'); },
    new: () => { const [m, p] = [$('#am').value, $('#ap').value]; if (p.length < 8) { sheet.err = OOPS.weak; return draw(); } act(async () => { await ACC.signUp(m, p); await entered(); }); },
    in: () => { const [m, p] = [$('#am').value, $('#ap').value]; act(async () => { await ACC.signIn(m, p); await entered(); }); },
    forgot: () => { const m = $('#am').value; act(async () => { await ACC.forgot(m); sheet.ok = true; }); },
    code: () => { const c = $('#ac').value; act(async () => { await ACC.code(c); await entered(); }); },
    move: () => { const m = $('#am').value; act(async () => { await ACC.moveMail(m); sheet.ok = true; }); },
  };

  /* Сповіщення */
  const canPush = () => ACC.on && 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator && Notification.permission !== 'denied';
  const PUSH = { day: ['Квести дня', 'У вибраний час, якщо не все зроблено'], streak: ['Серія під загрозою', 'Увечері, якщо серія від 3 днів і квестів ще немає'], boss: ['Бос майже впав', 'Лишився один удар'], weekly: ['Тижневий квест', 'Днів лишилося стільки, скільки виконань'], pet: ['Питання улюбленця', 'Про подію, яку ти згадуєш у розмові'], week: ['Підсумок тижня', 'Неділя ввечері'], back: ['Повернення', 'Після 2, 5 і 14 днів перерви'] };
  async function pushOn() {
    if (!ACC.linked()) return DO.acc();
    if (IOS && !standalone()) return toast('На iPhone спершу додай гру на початковий екран');
    if (!canPush()) return toast('Браузер не дозволяє сповіщення. Увімкни їх у налаштуваннях сайту');
    if (await Notification.requestPermission() !== 'granted') { S.nagPush = 1; draw(); return toast('Без дозволу браузера нагадати не вийде'); }
    try {
      await ACC.boot(); const m = await ACC.sdk('messaging'), token = await m.getToken(m.getMessaging(ACC.app), { vapidKey: ACC.vapid, serviceWorkerRegistration: await navigator.serviceWorker.ready });
      S.set.remind = true; draw(); await ACC.sync(); const r = await ACC.api('push', { on: true, token }); ACC.a.off = r.off; ACC.a.push = true; ACC.a.token = token; ACC.keep(); draw(); toast('Нагадування ввімкнено');
    } catch { S.set.remind = false; draw(); toast('Не вдалося ввімкнути. Спробуй ще раз'); }
  }
  async function pushOff() { S.set.remind = false; const t = ACC.a.token; ACC.a.push = false; ACC.a.token = ''; ACC.keep(); draw(); if (ACC.linked()) ACC.api('push', { on: false, token: t }).catch(() => {}); }

  const SHEET = {
    acc: s => `<div class="acc ${s.busy ? 'busy' : ''}" aria-busy="${!!s.busy}"><button class="box px shut" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button>${STEPS[s.step](s)}<p class="err" role="alert">${s.err || ''}</p></div>`,
    player: ({ row }) => `<h2>Поскаржитися на ім’я?</h2><p><span data-raw>${esc(row.name)}</span></p><p class="lead">Після трьох скарг від різних гравців ім’я зникне з рейтингу, доки ми його не перевіримо.</p><button class="main px" id="nx" data-a="reportname" data-v="${row.id}">Поскаржитися</button>${close('Скасувати')}`,
    reportai: ({ text }) => `<h2>Поскаржитися на відповідь?</h2><p class="lead">Нам прийде лише цей текст, без твого імені й решти розмови.</p><p class="quote px" data-raw>${esc(text)}</p><button class="main px" id="nx" data-a="sendai">Надіслати скаргу</button><button class="ghost px" id="bk" data-a="coach">До розмови</button>`,
    push: () => `<div class="row"><h2>Нагадування</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><p class="lead">Не більше одного на день, друге лише для серії. З 22:00 до 8:00 тихо. Спокуси в сповіщеннях не згадуємо.</p>
      <div class="flip px still"><label for="rt">Час нагадування</label><input type="time" id="rt" min="08:00" max="21:30" step="1800" value="${esc(S.set.time)}" required></div>
      ${Object.entries(PUSH).map(([k, [n, d]]) => `<button class="flip px" id="pk-${k}" role="switch" aria-checked="${!(ACC.a.off || []).includes(k)}" data-a="pushkind" data-v="${k}"><span><b>${n}</b>${d}</span><i class="px"></i></button>`).join('')}<button class="ghost px" id="poff" data-a="pushoff">Вимкнути всі нагадування</button>`,
    feedback: () => `<div class="row"><h2>Твій відгук</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
      <h3>Наскільки цікаво грати?</h3>${choice('Наскільки цікаво грати?', ['1', '2', '3', '4', '5'].map(n => [n, n]), S.fb.fun, 'fb', 'fun')}
      <h3>Хочеш грати далі?</h3>${choice('Хочеш грати далі?', [['yes', 'Так'], ['maybe', 'Не знаю'], ['no', 'Ні']], S.fb.on, 'fb', 'on')}
      <label for="fgood">Що сподобалося?</label><textarea class="px" id="fgood" rows="3" maxlength="600">${esc(S.fb.good)}</textarea>
      <label for="fbad">Що заважало або було незрозуміло?</label><textarea class="px" id="fbad" rows="3" maxlength="600">${esc(S.fb.bad)}</textarea>
      <p class="lead tight">До відгуку додамо твій рівень, кількість днів і квестів, тип пристрою та розмір екрана. ${ACC.on ? '' : 'Надішли його тому, хто дав тобі посилання.'}</p>
      <button class="main px" id="nx" data-a="sendfb">Надіслати відгук</button>${ACC.on ? '' : '<button class="ghost px" id="fcopy" data-a="copyfb">Скопіювати текст</button>'}`,
    restart: () => `<h2>Почати спочатку?</h2><p>${S.demo ? 'Зміни в прикладі зникнуть.' : `Усі рівні, речі, квести й вигляд героя зникнуть. ${ACC.linked() ? '' : 'Повернути їх не вийде без коду збереження.'}`}</p><button class="ghost px red" id="ry" data-a="reset">Стерти й почати з 1 рівня</button>${ACC.linked() ? '' : '<button class="ghost px" id="rd" data-a="demo">Відкрити приклад із 7 рівнем</button>'}${close('Скасувати')}`,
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
      ${ACC.on ? `<h3>Акаунт</h3>${ACC.linked() ? `<button class="flip px" id="sac" data-a="acc"><span><b>${ACC.note ? 'Потрібна увага' : 'Героя збережено на сервері'}</b>${ACC.note ? NOTE[ACC.note] : 'Вхід, запасний код, твої дані'}</span><em>Відкрити</em></button>` : '<button class="main px" id="sac" data-a="acc">Створити акаунт</button><button class="ghost px" id="sin" data-a="acc" data-v="in">Увійти</button><p class="lead tight">Герой не зникне й відкриється на іншому пристрої.</p>'}` : ''}
      <h3>Вигляд</h3><b class="lab">Тема</b>${choice('Тема', [['auto', 'Як у системі'], ['light', 'Світла'], ['dark', 'Темна']], S.set.theme, 'set', 'theme')}
      <b class="lab">Мова</b>${choice('Мова', [['uk', 'Українська'], ['en', 'English']], S.set.lang, 'set', 'lang')}
      ${flip('motion', 'Анімації', 'Рух героя, удари й смуги')}${flip('taunts', 'Репліки боса', 'Бос дражнить тебе під час бою')}
      <h3>Гра</h3>${flip('sound', 'Звуки', 'Удари, монети й нові рівні')}${flip('rest', 'Режим відпочинку', 'Серія, HP і рівні збережуться, поки ти у відпустці чи хворієш')}
      <button class="flip px" id="sbad" data-a="bad"><span><b>Спокуси</b>${badOn() ? `Увімкнено, у списку ${S.bad.list.length}` : 'Вимкнено'}</span><em>Налаштувати</em></button>${aiFlip()}
      ${ACC.on ? `<h3>Нагадування</h3>${S.set.remind && ACC.a.push ? `<button class="flip px" id="f-remind" data-a="push"><span><b>Щодня о ${S.set.time}</b>Час і види сповіщень</span><em>Змінити</em></button>` : `<button class="flip px" id="f-remind" role="switch" aria-checked="false" data-a="pushon"><span><b>Щоденне нагадування</b>Якщо лишилися незакриті квести</span><i class="px"></i></button>${IOS && !standalone() ? '<p class="lead tight">На iPhone нагадування працюють, коли гру додано на початковий екран.</p>' : ''}`}` : ''}
      ${S.demo ? '' : `<h3>Твій прогрес</h3><div class="flip px still"><span><b>Активних днів: ${S.visits.length} з ${daysFrom(S.first, dayKey()) + 1}</b>Виконано квестів: ${S.total}</span></div>`}
      <button class="main px" id="fbs" data-a="feedback">Написати відгук</button>${installUI()}
      <h3>Дані</h3>${ACC.linked() ? '' : '<button class="ghost px" id="sbk" data-a="backup">Код збереження</button>'}<button class="ghost px" id="ra" data-a="restart">Почати спочатку</button>
      <h3>З’явиться пізніше</h3><ul class="soon"><li>${IC.lock}Підписка Plus</li></ul>`,
    guide: () => `<div class="row"><h2>Посібник</h2><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div><p class="lead">Торкнись розділу, щоб прочитати.</p>
      ${GUIDE({ acc: ACC.on, XP_DAY, DIFF, LV, PART, PART_COINS, GOAL_MAX, GOAL_COINS, GOAL_DAYS, HP, MISS, FREEZE_DAYS, FREEZE_MAX, LAP_UP, WEAK_X, DARE, REGEN, BAD_MAX, CLEAN, bosses: BOSSES.length, nodes: NODES.length, extra: Object.values(SK).filter(s => !s.base).length }, S.set.lang === 'en').map(([i, h, rows], n) => `<details class="px" ${n ? '' : 'open'}><summary id="gd${n}">${IC[i]}<b data-raw>${h}</b></summary><div>${rows.map(r => typeof r === 'string' ? `<p data-raw>${r}</p>` : `<p><b data-raw>${r[0]}</b><span data-raw>${r[1]}</span></p>`).join('')}</div></details>`).join('')}
      <button class="ghost px" id="gb" data-a="settings">До налаштувань</button>`,
    coach: s => { const C = S.coach, first = aiOpen() && !C.ok; return `<div class="row who3">${pic('pet', petId())}<h2 data-raw>${esc(petName())}</h2><button class="box px" id="copt" data-a="coachopt" aria-expanded="${!!s.opt}" aria-label="Налаштування розмови">${IC.more}</button><button class="box px" id="mx" data-a="close" aria-label="Закрити">${IC.cross}</button></div>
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
    chest: ({ c, open }) => `<div class="pic glow">${pic('chest', open ? 1 : '')}</div><h2>${open ? 'Твоя здобич' : c.why || `${BOSS[c.from].name}: перемога!`}</h2>${open ? `<div class="loot"><span class="px">${COIN}<b>${c.coins}</b></span>${c.item ? `<span class="px">${pic(...c.item.split(':'))}<b>${item(c.item).name}</b></span>` : ''}</div><button class="main px" id="nx" data-a="close">Забрати</button>` : `<p>Усередині монети${c.boss ? ' і випадкова річ' : ''}.</p>${c.from && S.set.taunts ? `<p class="quote px">${TAUNTS[c.from].end[0]}</p>` : ''}<button class="main px" id="nx" data-a="openchest">Відкрити скриню</button>${close('Пізніше')}`}`,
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
  function unpack(code) {
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, '')), c => c.charCodeAt(0)))), out = clean(raw);
    return { ...out, set: S.set, tried: Object.fromEntries(TODO.filter(([k]) => raw.tried?.[k]).map(([k]) => [k, 1])) };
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
    $('#note').textContent = S.demo ? 'Квести, рівні й монети тут вигадані для прикладу. Зміни зберігаються лише у твоєму браузері.' : ACC.linked() ? 'Прогрес зберігається в акаунті. Квести, цілі та спокуси бачиш лише ти.' : 'Прогрес зберігається лише в цьому браузері. Код збереження є в налаштуваннях.';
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

  // Акаунт створено раніше за героя або гру почато спочатку: віддаємо нового героя серверу
  async function born() {
    try {
      const w = ACC.a.wait; if (ACC.linked()) { const r = await ACC.replace({ ...S, coach: undefined }); ACC.link({ ...r, code: 1, push: ACC.a.push }); }
      else if (w && ACC.on) { await ACC.boot(); const r = await ACC.start({ ...S, coach: undefined }, w.age, w.parent); delete ACC.a.wait; ACC.link({ ...r, code: 1 }); step('saved', { code: r.code, fresh: true }); }
    } catch { toast('Героя збережено лише на пристрої. Відкрий акаунт у налаштуваннях'); }
  }
  /* Дії гравця. Що змінюється в грі, вирішує rules.js, тут лише звук, написи й рух. */
  const go = (t, x) => { const a = { t, ...x, at: time() }, r = run(S, a); if (!r) return null; if (!S.demo && !S.intro) ACC.push(a); if (r.up) beep('level'); if (r.ids?.length) gifts.push({ k: 'ach', ids: r.ids }); return r; };
  const newId = list => ACC.linked() ? 1000 + Math.floor(Math.random() * 1e12) : Math.max(0, ...list.map(x => x.id)) + 1; // в акаунті квести можуть додати два пристрої одночасно
  // Хмаринка боса: з’являється сама час від часу та після удару
  function talk(kind) {
    if (!taunting() || S.intro) return;
    speech = kind === null ? '' : kind ? speak(S.boss.id, kind) : nowSay(); const e = $('#say'); if (!e) return;
    e.uk = null; e.textContent = tr(speech); e.hidden = !speech; clearTimeout(talk.t); talk.t = setTimeout(() => talk(speech ? null : ''), speech ? 8000 : 14000);
  }
  const float = (t, cls = '') => { const e = document.createElement('span'); e.className = `dmg ${cls}`; e.textContent = t; $('.stage')?.append(e); };
  function slip(id) {
    const r = !roll() && go('slip', { id }); if (!r) return;
    log = S.hp <= 0 ? ZERO : `${r.b.name}: −${r.loss} HP. Чесно відмічено.`; beep('slip'); draw(); if (r.loss) float(`−${r.loss}`, 'hurt');
  }
  function addBad(name, hp) { go('bad', { id: newId(S.bad.list), name, hp }); draw(); }
  const FULL = `Активних цілей уже ${GOAL_MAX}. Спершу виконай або прибери одну`;
  function addGoal(k, text) {
    const t = text.trim().slice(0, 60); if (!t) return;
    if (active(k).length >= GOAL_MAX) return toast(FULL);
    if (active(k).some(g => [g.t, tr(g.t)].includes(t))) return toast('Така ціль уже є');
    if (go('goal', { s: k, id: newId(goalsOf(k)), text: t })) S.tried.goal = 1; draw();
  }
  function checkGoal(k, id) {
    const r = go('hitgoal', { s: k, id, on: !goalsOf(k).find(g => g.id === id).done }); if (!r) return toast(FULL);
    if (r.undo) return draw(); if (!r.up) beep('level'); draw(); toast(r.pay ? 'Ціль досягнуто! Скриня чекає в квестах' : 'Ціль досягнуто!');
  }
  function tick(id) {
    if (roll()) return; // настала нова доба: спершу ранок
    const m = S.qs.find(x => x.id === id), r = m && go('tick', { id, on: !m.done }); if (!r) return draw();
    if (r.undo) { log = S.coins < 0 ? 'Удар скасовано. Ці монети вже витрачено, тож баланс нижче нуля.' : 'Удар скасовано.'; draw(); return; }
    S.tried.tick = 1; hit = 5; if (!r.up) beep('hit'); log = `Удар на ${r.dmg}!${r.dared ? ` Виклик виконано: +${DARE.coins} монет.` : r.weak ? ' Слабке місце!' : ''} ${SK[r.skill].name}: +${r.xp} XP.${r.part > 0 ? ` Поділка скіла: +${PART_COINS} монет.` : ''}`;
    if (r.lv) toast(`${SK[r.skill].name}: рівень ${r.lv}`);
    if (r.beat) log = r.lap ? `Усіх босів здолано! Починається коло ${r.lap + 1}, HP босів більше.` : `Боса здолано! Наступний: ${BOSS[S.boss.id].name}.`;
    draw(); talk(S.boss.hp === bossMax() || allDone() ? '' : rage() ? 'low' : 'hit');
    float(`−${r.dmg}`);
    clearTimeout(timer); timer = setTimeout(() => { if (!sheet && S.tab === 'today' && !full) pop(true); }, 1100);
  }

  // Підсумок закритого дня словами
  const REST = 'Режим відпочинку: серію і здоров’я збережено.';
  const dayText = r => r.fell ? r.fell.length ? 'HP впало до нуля, і всі скіли втратили 1 рівень. Рівень героя, монети й речі лишилися.' : 'HP впало до нуля. Герой відпочив і починає знову.'
    : r.missed ? r.rest ? REST : r.used ? 'Заморозка врятувала серію.' : (r.missed > 1 ? `Пропущено днів: ${r.missed}. Герой втратив ${r.lost} HP.` : `Без квестів герой втратив ${r.lost} HP.`) + (r.heal ? ` Бос відновив ${r.heal} HP.` : '')
    : r.free ? r.rest ? REST : 'Вільний день: HP і серія збереглися.' : r.clean ? `День без зривів: +${CLEAN.hp} HP і ${CLEAN.coins} монет.` : 'Герой відпочив і готовий до справ.';
  const morning = r => { const text = dayText(r); log = r.won && !r.missed ? `Серія ${S.streak} днів: +1 заморозка в запас.` : text; return { k: 'morning', ...r, text, say: speak(S.boss.id, S.sad ? 'back' : 'idle') }; };
  // Справжня гра: перевірити, чи настала нова доба
  function roll() {
    if (S.demo || S.intro || sheet || full) return;
    const r = go('roll'); if (!r) return;
    clearTimeout(timer); S.tab = 'today'; tryOn = null; show(morning(r)); return true;
  }
  const clear = s => { clearTimeout(timer); speech = ''; clearTimeout(talk.t); talk.t = setTimeout(() => talk(''), 1200); use(S = s); tryOn = sheet = null; gifts = []; full = false; style = ''; log = ''; hit = 0; draw(false); };

  const DO = {
    acc: v => { if (ACC.linked() && v !== 'in') { step('me'); ACC.boot().then(() => { if (sheet?.k === 'acc' && !sheet.busy) draw(); }).catch(() => {}); return; } if (ACC.a.young === dayKey()) return step('young'); step(v === 'in' ? 'in' : 'age', { then: '' }); ACC.boot().catch(() => {}); },
    comeback: () => act(async () => ACC.link(await ACC.hello())), accstep: v => step(v), google: () => act(async () => { await ACC.google(); await entered(); }), addgoogle: () => act(async () => { await ACC.addGoogle(); toast('Google додано'); }),
    useacc: () => { const { r } = sheet; ACC.link(r); toast('Герой з акаунта'); }, usehere: () => act(async () => { const { r } = sheet, x = await ACC.replace({ ...S, coach: undefined }); ACC.link({ ...r, ...x }); toast('Герой із цього пристрою'); }),
    undelete: () => act(async () => { const r = await ACC.op('undelete'); ACC.link({ ...sheet.r, ...r }); toast('Акаунт повернуто'); }),
    checkmail: () => act(async () => { if (await ACC.refresh()) { toast('Пошту підтверджено'); await ACC.sync(); } else sheet.err = 'Пошту ще не підтверджено. Відкрий посилання з листа.'; }),
    mailagain: () => act(async () => { await ACC.verify(); toast('Лист надіслано'); }), setpass: () => act(async () => { await ACC.forgot(ACC.user.email); toast('Надіслали лист, щоб поставити пароль'); }),
    newcode: () => act(async () => { const { code } = await ACC.op('code'); step('saved', { code, fresh: false }); }), copycode: async () => { try { await navigator.clipboard.writeText($('#rcode').textContent); toast('Код скопійовано'); } catch { toast('Перепиши код вручну'); } },
    exportme: () => act(async () => { await ACC.sync(); const d = await ACC.op('export'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'my-hero-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('Дані збережено у файл'); }),
    accout: () => act(async () => { if (ACC.a.push && ACC.linked()) await ACC.api('push', { on: false, token: ACC.a.token }).catch(() => {}); await ACC.out(ACC.note === 'login' || ACC.note === 'deleted'); clear({ ...newborn(), set: { ...S.set, remind: false } }); toast('Ти вже не в акаунті'); }),
    delacc: () => act(async () => { await ACC.sync(); await ACC.op('delete'); await ACC.out(true); clear({ ...newborn(), set: { ...S.set, remind: false } }); toast('Акаунт видалено. 14 днів його можна повернути'); }),
    skip: v => { if (v === 'nag') S.nag = S.visits.length > 2 ? 2 : 1; else if (v === 'push') S.nagPush = 1; else if (v === 'never') S.fb.no = 1; else S.fb.skip = fbDay(); draw(); },
    player: v => show({ k: 'player', row: board[v] }), reportname: async id => { sheet = null; draw(); try { await ACC.api('report', { kind: 'name', id }); toast('Дякуємо, перевіримо'); } catch { toast('Не вдалося. Спробуй ще раз'); } },
    flagai: v => show({ k: 'reportai', text: S.coach.log.find(m => m.id === +v).t }), sendai: async () => { const { text } = sheet; DO.coach(); try { await ACC.api('report', { kind: 'ai', text }); toast('Дякуємо, перевіримо'); } catch { toast('Не вдалося. Спробуй ще раз'); } },
    push: () => show({ k: 'push' }), pushon: () => pushOn(), pushoff: () => { sheet = null; pushOff(); }, pushkind: k => { const o = ACC.a.off || []; ACC.a.off = o.includes(k) ? o.filter(x => x !== k) : [...o, k]; ACC.keep(); draw(); ACC.api('push', { off: ACC.a.off }).catch(() => {}); },
    step: v => { $('#toast').className = ''; S.intro.step = +v; if (+v === 3) { const ok = offers().map(o => o.key); S.intro.quests = S.intro.quests?.filter(k => ok.includes(k)); if (!S.intro.quests?.length || S.intro.for !== S.intro.skills.join()) S.intro.quests = suggest(); S.intro.for = S.intro.skills.join(); } draw(false); },
    introskill: k => { const p = S.intro.skills; if (p.includes(k)) S.intro.skills = p.filter(x => x !== k); else if (p.length < OWN_MAX) p.push(k); else toast('Для старту досить двох. Решту додаси згодом'); draw(); },
    introquest: k => { const p = S.intro.quests; if (p.includes(k)) S.intro.quests = p.filter(x => x !== k); else if (p.length < Q_MAX) p.push(k); else toast('П’ять квестів це максимум для старту'); draw(); },
    begin: () => {
      const I = S.intro; I.skills.forEach(k => S.sk[k] = 0); S.qs = offers().filter(o => I.quests.includes(o.key)).map((o, i) => ({ id: i + 1, name: o.name, skill: o.k, diff: o.diff, done: false }));
      S.card.pick = [...I.skills, 'health', 'power', 'mind', 'order', 'social', 'money'].slice(0, 6); S.intro = null; S.tab = 'today'; S.tried = {}; S.day = S.first = dayKey(); S.visits = [S.day]; navigator.storage?.persist?.().catch(() => {});
      log = 'Диван-ненажера краде твій час. Виконай квест, щоб ударити!'; draw(false); born(); talk(''); $('.tick')?.focus({ preventScroll: true });
    },
    install: async () => { const e = installer; installer = null; try { e.prompt(); await e.userChoice; } catch {} draw(); },
    feedback: () => show({ k: 'feedback' }), fb: v => { const [k, x] = v.split(','); S.fb[k] = S.fb[k] === x ? '' : x; draw(); },
    sendfb: async () => {
      if (ACC.on) { const { fun, on, good, bad } = S.fb; if (!fun && !on && !good.trim() && !bad.trim()) return toast('Напиши хоч слово або постав оцінку'); try { await ACC.api('feedback', { fun, on, good, bad, info: fbText().split('\n').slice(-2).join('; ') }, { open: !ACC.linked() }); fbDone('Дякуємо за відгук'); } catch { toast('Не вдалося. Спробуй ще раз'); } return; }
      if (!navigator.share) return DO.copyfb();
      try { await navigator.share({ text: fbText().split('\n').map(tr).join('\n') }); fbDone('Дякуємо за відгук'); } catch (e) { if (e.name !== 'AbortError') DO.copyfb(); }
    },
    copyfb: async () => {
      const text = fbText().split('\n').map(tr).join('\n');
      try { await navigator.clipboard.writeText(text); fbDone('Відгук скопійовано. Встав його в чат'); } catch { const t = $('#fbad'); if (t) { t.insertAdjacentHTML('afterend', '<textarea class="px" id="fall" rows="6" readonly aria-label="Текст відгуку"></textarea>'); $('#fall').value = text; $('#fall').select(); } toast('Скопіюй виділений текст вручну'); }
    },
    demo: () => clear({ ...fresh(), set: S.set }), restart: () => show({ k: 'restart' }), later: () => show({ k: 'later' }), streak: () => show({ k: 'streak' }), backup: () => show({ k: 'backup' }),
    copy: async () => { try { await navigator.clipboard.writeText($('#bc').value); toast('Код скопійовано'); } catch { $('#bc').focus(); $('#bc').select(); toast('Скопіюй виділений код вручну'); } },
    tab: v => { speech = ''; clearTimeout(talk.t); if (v === 'today') talk.t = setTimeout(() => talk(''), 1200); $('#toast').className = ''; S.tab = v; tryOn = null; style = ''; log = ''; draw(false); if (v === 'card') { part = ''; loadBoard(); } },
    part: v => { part = v; draw(false); if (!v) loadBoard(); }, by: v => { by = v; draw(); }, rerate: () => loadBoard(),
    leave: async () => { S.rate = { on: false }; draw(); toast(await loadBoard() ? 'Твій запис видалено' : 'Запис зникне, коли з’явиться інтернет'); },
    tick: v => tick(+v),
    edit: v => show({ k: 'edit', m: S.qs.find(m => m.id === +v) || { id: 0, name: '', skill: 'health', diff: 'mid' } }),
    del: v => { go('unquest', { id: +v }); sheet = null; draw(); toast('Квест видалено'); },
    goalidea: v => addGoal(sheet.id, SK[sheet.id].path[v]), goal: v => checkGoal(sheet.id, +v), goaldel: v => { go('ungoal', { s: sheet.id, id: +v }); draw(); },
    close: () => { const k = sheet; sheet = null; draw(); if (k) pop(); },
    end: () => show({ k: 'end' }),
    next: () => { const r = morning(go('next')); sheet = null; if (r.fell) return show(r); draw(false); pop(); },
    bosses: () => show({ k: 'bosses' }), node: v => show({ k: 'node', id: v }), tree: () => { sheet = null; DO.tab('ach'); },
    slip: v => slip(+v),
    unslip: v => { if (roll() || !go('unslip', { id: +v })) return; log = 'Зрив скасовано.'; draw(); if (!$(`#u${v}`)) $(`#b${v}`).focus({ preventScroll: true }); },
    bad: () => show({ k: 'bad' }), badadd: v => addBad(...BAD[v]),
    baddel: v => { go('unbad', { id: +v }); draw(); },
    badhp: v => { const [id, h] = v.split(',').map(Number); go('badhp', { id, hp: h }); draw(); },
    badon: () => { go('badon', { on: 1 }); S.tried.bad = 1; sheet = null; draw(); toast('Спокуси під квестами'); },
    badoff: () => { go('badon', { on: 0 }); sheet = null; draw(); toast('Спокуси вимкнено, список збережено'); },
    chest: () => show({ k: 'chest', c: S.chests[0] }),
    openchest: () => { beep('coin'); const { c } = go('chest'); S.tried.chest = 1; show({ k: 'chest', c, open: true, shown: true }); },
    slot: v => { S.slot = v; tryOn = null; draw(); }, style: v => { style = v; tryOn = null; draw(false); },
    try: v => { tryOn = v; draw(); },
    look: v => { const [k, x] = v.split(','); S.look[k] = isNaN(x) ? x : +x; S.tried.look = 1; draw(); },
    random: () => { const any = a => a[Math.floor(Math.random() * a.length)], n = a => Math.floor(Math.random() * a.length), sex = any(['m', 'f']); S.look = { sex, skin: any(SKIN_ORDER.slice(0, 8)), hair: any(Object.keys(HAIR)), color: n(HAIRC), eyes: n(EYES), beard: sex === 'm' ? any(Object.keys(BEARDS)) : 'none' }; S.tried.look = 1; draw(); },
    petpick: v => { S.eq.pet = v; tryOn = null; draw(); }, morepets: () => { style = ''; S.slot = 'pet'; draw(false); },
    trywear: v => { const i = item('wear:' + v); if (v === 'none' || S.own.includes(i.key)) { tryOn = null; DO.petlook('wear,' + v); } else { tryOn = i.key; draw(); } },
    petlook: v => { const [k, x] = v.split(','), id = S.eq.pet; S.pets[id] = { ...petLook(id), [k]: isNaN(x) ? x : +x }; S.tried.look = 1; draw(); },
    settings: () => show({ k: 'settings' }), guide: () => show({ k: 'guide' }),
    coach: () => { greet(); S.coach.unread = 0; show({ k: 'coach', text: '' }); }, coachask: k => ask(tr(ASKS[k]), k), coachopt: () => { sheet.opt = !sheet.opt; draw(); },
    coachai: v => { S.coach.ok = +v; draw(); }, coachh: id => show({ k: 'skill', id, pick: [0], from: 'coach' }),
    coachclear: () => { Object.assign(S.coach, { log: [], seen: '', later: null, last: null }); sheet.opt = false; greet(); draw(); toast('Розмову очищено'); },
    coachq: v => { const [id, i] = v.split(',').map(Number), q = S.coach.log.find(m => m.id === id).q[i]; if (!go('quest', { ...q, id: newId(S.qs) })) return toast(MANY); S.coach.last = { n: q.name, d: now() }; draw(); toast(q.days && !q.days.includes(wday(now())) ? 'Квест з’явиться у свій день' : 'Квест на дошці'); },
    set: v => { const [k, x] = v.split(','); S.set[k] = x; if (k === 'lang') log = ''; draw(); },
    flip: k => { if (k === 'rest') go('rest', { on: !S.set.rest }); else S.set[k] = !S.set[k]; draw(); if (k === 'sound') beep('coin'); },
    on: () => { const i = item(tryOn); S.eq[i.slot] = i.id; tryOn = null; S.tried.wear = 1; draw(); },
    off: () => { delete S.eq[item(tryOn).slot]; tryOn = null; draw(); },
    buy: () => { const r = go('buy', { key: tryOn }); if (!r) return; beep('coin'); tryOn = null; S.tried.wear = 1; draw(); if (gifts.length) pop(); else toast(`${r.i.name}: твоє`); },
    wearnow: v => { const i = item(v); S.eq[i.slot] = i.id; S.tried.wear = 1; sheet = null; draw(); pop(); },
    catalog: () => show({ k: 'catalog' }), group: v => { group = v; draw(); }, skill: id => show({ k: 'skill', id, pick: [0] }),
    idea: v => { const s = SK[sheet.id], i = +v; if (S.sk[s.id] != null) { addQ(s, i); draw(); } else { sheet.pick = sheet.pick.includes(i) ? sheet.pick.filter(x => x !== i) : [...sheet.pick, i]; draw(); } },
    learn: () => { const s = SK[sheet.id]; go('learn', { s: s.id }); sheet.pick.forEach(i => addQ(s, i)); if (S.card.pick.length < 6) S.card.pick.push(s.id); S.tried.skill = 1; sheet = null; S.tab = 'skills'; draw(false); if (gifts.length) pop(); else toast(`${s.name}: новий скіл`); },
    forget: v => { go('forget', { s: v }); sheet = null; draw(); toast('Скіл прибрано, прогрес збережено'); },
    full: () => { full = true; $('#toast').className = ''; S.tried.card = 1; draw(); $('#fx').focus(); }, unfull: () => { full = false; draw(); $('#open')?.focus({ preventScroll: true }); },
    share: () => {
      const file = picture(); S.tried.card = 1; save(); if (!navigator.canShare?.({ files: [file] })) return DO.savepic(file);
      navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') DO.savepic(file); });
    },
    savepic: f => { const file = f instanceof File ? f : picture(); URL.revokeObjectURL(picUrl); picUrl = URL.createObjectURL(file); S.tried.card = 1; show({ k: 'pic', file, url: picUrl }); },
    download: () => { const a = document.createElement('a'); a.href = sheet.url; a.download = sheet.file.name; a.click(); toast('Картинку збережено в завантаження'); },
    copypic: async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': sheet.file })]); toast('Картинку скопійовано'); } catch { toast('Не вдалося скопіювати. Завантаж картинку'); } },
    pick: k => { const p = S.card.pick; if (p.includes(k)) S.card.pick = p.filter(x => x !== k); else if (p.length < 6) p.push(k); else toast('На картці вміщається шість'); draw(); },
    reset: () => clear({ ...newborn(), set: S.set }),
  };
  let picUrl = '';
  async function join(name) {
    if (!name || busy) return; S.name = name; joinName = null; S.rate = { on: true }; draw();
    if (await loadBoard() && !why) toast('Ти в рейтингу');
  }
  const fbDone = t => { S.fb.sent = Math.max(1, S.visits.length); sheet = null; draw(); toast(t); };
  const addQ = (s, i) => { const [name, diff] = s.ideas[i]; if (!S.qs.some(q => q.name === name)) go('quest', { id: newId(S.qs), name, skill: s.id, diff }); };
  const MANY = `На дошці вміщається ${Q_ALL} квестів`;

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) DO[b.dataset.a](b.dataset.v); else if (e.target.id === 'over') full ? DO.unfull() : DO.close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (full) DO.unfull(); else if (sheet) DO.close(); } });
  document.addEventListener('input', e => {
    const { id, value } = e.target, p = S.eq.pet;
    if (id === 'fgood' || id === 'fbad') { S.fb[id.slice(1)] = value; save(); }
    if (id === 'hn') { S.name = value.trim(); save(); } if (id === 'pn') { S.pets[p] = { ...petLook(p), name: value.trim() }; save(); } if (['hn', 'pn'].includes(id)) { const c = $('.cap'), t = capText(); if (c) { c.textContent = t; c.hidden = !t; } } if (id === 'rt' && value) { S.set.time = value; save(); }
    if (id === 'jn') joinName = value; if (id === 'am') sheet.mail = value; if (id === 'cm') sheet.text = value; if (e.target.id === 'ct') { S.card.title = e.target.value; cards(); save(); } });
  document.addEventListener('change', e => { const { name, value } = e.target; if (name === 'wh') for (const k of ['days', 'week']) $('#w-' + k).hidden = value !== k; if (name === 'wh' || name === 'dy') $('#werr').textContent = ''; });
  document.addEventListener('submit', e => {
    e.preventDefault(); if (e.target.id === 'rf') { try { const n = unpack($('#rc').value); clear(n); toast('Героя відновлено'); roll(); } catch { $('#rerr').textContent = tr('Код не підійшов. Скопіюй його повністю й спробуй ще раз.'); } return; }
    if (e.target.id === 'af') { if (!sheet.busy) FORM[sheet.step](); return; }
    if (e.target.id === 'jf') { join($('#jn').value.trim()); return; }
    if (e.target.id === 'cf') { ask($('#cm').value); return; }
    if (e.target.id === 'gf') { addGoal(sheet.id, $('#gn').value); return; }
    if (e.target.id === 'bf') { const n = $('#bn').value.trim(); if (n) { $('#bn').value = ''; addBad(n, 1); } return; }
    const F = new FormData(e.target), m = sheet.m, name = $('#mn').value.trim(); if (!name) return;
    const x = { name: name === tr(m.name) ? m.name : name, skill: F.get('sk') || m.skill, diff: F.get('df') || m.diff, days: undefined, n: undefined }, wh = F.get('wh'), dy = F.getAll('dy').map(Number);
    if (wh === 'days') { if (!dy.length) { $('#werr').textContent = tr('Обери хоча б один день.'); return; } if (dy.length < 7) x.days = dy; } if (wh === 'week') x.n = +F.get('wn');
    if (!go('quest', { ...x, id: m.id || newId(S.qs) })) return toast(MANY);
    sheet = null; draw(); toast(m.id ? 'Збережено' : x.days && !x.days.includes(wday(now())) ? 'Квест з’явиться у свій день' : 'Квест на дошці');
  });

  // Версія 2 мала у 5 разів більший XP. Рівні героя й скілів при переході не змінюються.
  const convert = s => {
    const sk = x => { const l = Math.floor(x / 100), p = x % 100; return l ? (l - 1) * LV + Math.max(1, p) : Math.floor(p / 5); }, all = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, sk(x)]));
    return { ...s, v: 3, xp: Math.floor(s.xp / 5), boss: { ...s.boss, hp: Math.max(1, Math.ceil(s.boss.hp / 5)) }, sk: all(s.sk), gone: all(s.gone) };
  };
  // Що account.js бере з гри й що їй повертає
  let opened = ''; const HERE = ['tab', 'slot', 'tried', 'coach', 'nag', 'nagPush'];
  const GAME = {
    state: () => S, lang: () => S.set.lang, changed: () => { if (sheet?.k === 'settings' || (sheet?.k === 'acc' && sheet.step === 'me' && !sheet.busy)) draw(); },
    // Стан із сервера правильний. Поки людина щось пише, екран не чіпаємо: наступна відповідь принесе те саме.
    adopt: (next, first) => {
      const s = { ...newborn(), intro: null, ...Object.fromEntries(HERE.filter(k => S[k] !== undefined && !(first && S.demo)).map(k => [k, S[k]])), ...next };
      if (first) return clear({ ...s, tab: 'today' }); if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && !['checkbox', 'radio'].includes(document.activeElement.type)) return;
      use(S = s); draw(); roll();
    },
    // Відкрите сповіщення й запитання улюбленця на завтра. Запитання йде на сервер, лише коли ввімкнено нагадування.
    extra: () => { const l = S.coach.later, t = l?.t || ''; return { ...(opened ? { open: opened } : {}), ...(ACC.a.push && (ACC.a.asked || '') !== t ? { later: l ? { t } : null } : {}) }; },
    sent: () => { opened = ''; if (ACC.a.push) ACC.a.asked = S.coach.later?.t || ''; },
  };
  const start = d => {
    let s = d?.v ? d : null; try { s ??= JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (s?.v === 2) s = convert(s);
    if (s?.v === 3) s = { ...s, v: 4, xp: longer(s.xp) };
    if (s?.v === 4) { const f = fresh(); S = { ...f, goals: {}, got: [], best: s.streak || 0, ...s, own: [...new Set([...f.own, ...(s.own || [])])], look: { ...f.look, ...s.look }, fb: { ...f.fb, ...s.fb }, coach: { ...f.coach, ...s.coach }, set: { ...f.set, ...s.set } }; }
    use(S); // версія 3 мала коротшу криву рівнів, longer лишає той самий рівень
    draw(false); talk.t = setTimeout(() => talk(''), 1200); if (!S.demo && !S.intro && !S.visits.includes(dayKey()) && S.day === dayKey()) S.visits.push(dayKey()); roll();
    if (S.tab === 'card') loadBoard();
    if (ACC.linked() && !S.demo && !S.intro && S.tz && S.tz !== ACC.tz()) go('zone', { tz: ACC.tz() });
    const n = new URLSearchParams(location.search).get('n'); if (n) { opened = n; history.replaceState(null, '', location.pathname); }
    ACC.init(GAME);
  };
  document.fonts?.ready.then(cards); document.fonts?.addEventListener?.('loadingdone', cards);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) roll(); });
  setInterval(roll, 60000);
  if (WEB) {
    document.documentElement.classList.add('web');
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (S.intro?.step === 0 || sheet?.k === 'settings') draw(); });
    addEventListener('appinstalled', () => { installer = null; draw(); });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { if (e.data?.open) { opened = e.data.open; ACC.sync(); } }); }
  }
  const hot = window.claude?.hot; hot?.snapshot?.(() => S); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
