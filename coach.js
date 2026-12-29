// Улюбленець-коуч без ШІ: вітання дня й поради з цифр самої гри. Працює офлайн і тоді, коли сервер недоступний.
// F: зріз гри з app.js. Кожна відповідь { t: текст, q: квести-пропозиції, h: пропозиції хобі }.
const COACH = (() => {
  // Які хобі пасують до сильного базового скіла
  const NEAR = { health: ['yoga', 'cook', 'swim', 'garden'], power: ['run', 'swim', 'dance', 'yoga'], mind: ['code', 'write', 'eng', 'photo'], order: ['garden', 'design', 'music', 'drive'], social: ['speak', 'dance', 'eng', 'music'], money: ['ai', 'cook', 'code', 'design'] };
  const day = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const L = F => (uk, en) => F.en ? en : uk;

  // Вітання: спершу обіцяне запитання, потім те, що справді сталося, інакше одне зі звичайних
  function hello(F) {
    const l = L(F);
    if (F.later) return F.later;
    if (F.rest) return l('Відпочивай, серія почекає. Як самопочуття сьогодні?', 'Take your time, the streak will wait. How are you feeling today?');
    if (F.sad) return l('Учора не склалося, буває. Що завадило? Можемо зробити план легшим.', 'Yesterday did not work out, it happens. What got in the way? We can make the plan lighter.');
    const list = [l('Як минає день? Розкажи, що вже вдалося.', 'How is your day going? Tell me what has worked so far.'), l('Що сьогодні найважливіше?', 'What matters most today?'), l('Скільки сил маєш сьогодні: багато, середньо чи майже нуль?', 'How much energy do you have today: plenty, some or almost none?')];
    if (F.added) list.push(...Array(3).fill(l(`Як тобі квест «${F.added}»? Виходить чи варто спростити?`, `How is the quest “${F.added}” going? Does it work or should we make it easier?`)));
    if (F.goals.length) { const g = F.goals[day(F.now) % F.goals.length]; list.push(l(`Як просувається ціль «${g.t}»?`, `How is your goal “${g.t}” coming along?`)); }
    if (F.streak >= 7) list.push(l(`Серія вже ${F.streak}. Як тобі темп: легко чи на межі?`, `Your streak is ${F.streak}. How does the pace feel: easy or right at the limit?`));
    if (F.weak && !F.weak.quests) list.push(l(`Скіл «${F.weak.name}» зараз без квестів. Хочеш, щось підберу?`, `The skill “${F.weak.name}” has no quests right now. Shall I pick something?`));
    return list[day(F.now) % list.length];
  }

  // Ідея квесту для скіла, якої ще немає на дошці
  const idea = (F, s, easy) => { const free = s.ideas.filter(([n]) => !F.have.includes(n)), x = easy && free.find(([, d]) => d === 'easy') || free[0]; return x && { name: x[0], skill: s.id, diff: x[1], ...(easy || x[1] !== 'hard' ? {} : { n: 3 }) }; };
  const line = F => [F.weak, ...F.sk.filter(s => !s.quests), ...[...F.sk].sort((a, b) => a.xp - b.xp)].filter((s, i, a) => s && a.indexOf(s) === i);
  const quests = (F, n, easy) => line(F).map(s => idea(F, s, easy)).filter(Boolean).slice(0, n);

  function how(F) {
    const l = L(F), t = [];
    if (!F.strong) t.push(l('Ми лише починаємо, тому цифр ще мало. Виконай кілька квестів, і я побачу, куди росте герой.', 'We are just starting, so there is little data yet. Complete a few quests and I will see where your hero is growing.'));
    else {
      t.push(l(`Найсильніший скіл зараз «${F.strong.name}», рівень ${F.strong.lv}.`, `Your strongest skill right now is “${F.strong.name}”, level ${F.strong.lv}.`));
      if (F.weak && F.weak.id !== F.strong.id) t.push(l(`Найбільше відстає «${F.weak.name}», рівень ${F.weak.lv}${F.weak.quests ? '' : ', і для нього немає жодного квесту'}.`, `The one furthest behind is “${F.weak.name}”, level ${F.weak.lv}${F.weak.quests ? '' : ', and it has no quests'}.`));
    }
    if (!F.plan) t.push(l('На дошці порожньо. Почни з одного легкого квесту.', 'The board is empty. Start with one easy quest.'));
    else if (F.stable != null) t.push(F.stable < 50 ? l(`Стабільність ${F.stable}%: план більший, ніж виходить. Прибери один квест або роби його кілька разів на тиждень.`, `Stability is ${F.stable}%: the plan is bigger than what you manage. Remove a quest or do it a few times a week instead.`)
      : F.stable < 85 ? l(`Стабільність ${F.stable}%, це робочий темп. Нових квестів поки не більше одного.`, `Stability is ${F.stable}%, a working pace. Add no more than one new quest for now.`)
        : l(`Стабільність ${F.stable}%, запас є. Можна додати квест або взяти важчий.`, `Stability is ${F.stable}%, so there is room. You can add a quest or take a harder one.`));
    return { t: t.join(' '), q: F.stable != null && F.stable < 50 ? [] : quests(F, 1, true) };
  }
  function quest(F) {
    const l = L(F), q = quests(F, 2, F.stable != null && F.stable < 50);
    return q.length ? { t: l('Дивлюся на скіли, яким зараз найменше уваги. Ось що пасує:', 'I looked at the skills that get the least attention. These would fit:'), q } : { t: l('Усі мої готові ідеї вже на твоїй дошці. Додай свій квест кнопкою «Новий квест».', 'All my ready ideas are already on your board. Add your own with the “New quest” button.') };
  }
  function hobby(F) {
    const l = L(F), own = F.sk.map(s => s.id), base = F.sk.filter(s => NEAR[s.id]).sort((a, b) => b.xp - a.xp), out = [];
    for (const s of base) for (const k of NEAR[s.id]) if (!own.includes(k) && !out.some(o => o.skill === k)) out.push({ skill: k, why: l(`Пасує до твого скіла «${s.name}»`, `Goes well with your skill “${s.name}”`) });
    const i = out.length ? F.asked * 2 % out.length : 0, h = [...out.slice(i), ...out.slice(0, i)].slice(0, 2);
    return h.length ? { t: l('Ось що може тобі сподобатися. Торкнись, щоб подивитися, з чого почати:', 'You might like these. Tap one to see how to start:'), h } : { t: l('Ти вже береш усе, що я міг би порадити. Краще поглибити те, що є.', 'You already do everything I could suggest. Better to go deeper into what you have.') };
  }
  const tired = F => { const l = L(F); return { t: l('Тоді сьогодні досить одного легкого квесту: він збереже серію і здоров’я. Якщо хворієш або потрібна пауза, увімкни режим відпочинку в налаштуваннях.', 'Then one easy quest is enough today: it keeps your streak and health. If you are ill or need a break, turn on rest mode in the settings.') + (F.easy ? l(` Найлегше зараз: «${F.easy}».`, ` The easiest one now: “${F.easy}”.`) : ''), q: F.easy ? [] : quests(F, 1, true) }; };

  return { hello, how, quest, hobby, tired };
})();
