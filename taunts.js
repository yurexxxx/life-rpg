// Що кажуть боси. Кожна фраза: українською та англійською, до 60 знаків, щоб влізла в хмаринку.
// Правила тону: бос дражнить і хвалиться, але не ображає людину, її тіло чи хворобу.
// Димна Пачка, Зелений Змій і Однорукий Бандит ніколи не пропонують закурити, випити чи зіграти: вони лише бояться програти.
// idle: просто дражнить, hit: отримав удар, low: мало HP, late: вечір, а квести лишилися, back: після пропущеного дня, end: останні слова.
const TAUNTS = {
  sofa: {
    idle: [['Я м’який, а квести тверді. Подумай про це.', 'I’m soft and quests are hard. Think about it.'], ['Лише п’ять хвилин. Я саме нагрівся.', 'Just five minutes. I’m all warmed up.'], ['Твій меч важкий. Поклади його на мене.', 'That sword looks heavy. Rest it on me.']],
    hit: [['Ай! То була моя улюблена подушка!', 'Ouch! That was my favourite cushion!'], ['Гей, обережно з пружинами!', 'Hey, watch the springs!']],
    low: [['З мене вже сиплеться поролон...', 'I’m losing my stuffing here...'], ['Ще удар, і я розкладуся!', 'One more hit and I’ll fold!']],
    late: ['Вечір. Квести чекають, а я ближче.', 'It’s evening. Quests can wait, I’m right here.'], back: ['Учора ми чудово полежали. Повторимо?', 'We had a great lie-down yesterday. Again?'], end: ['Гаразд, вставай. Твоя взяла.', 'Fine, get up. You win.'],
  },
  phone: {
    idle: [['Ще одне відео. Воно коротке, чесно.', 'One more video. It’s short, honest.'], ['Квести нецікаві. У них навіть лайків немає.', 'Quests are dull. They don’t even get likes.'], ['Гортай. Кінця все одно немає.', 'Keep scrolling. There’s no end anyway.']],
    hit: [['Мій екран! Гарантія це не покриває!', 'My screen! Warranty won’t cover that!'], ['Стій, у мене було 99 сповіщень!', 'Stop, I had 99 notifications!']],
    low: [['Заряд 5%... Де мій кабель?', 'Battery at 5%... Where’s my cable?'], ['Не вимикай мене! Я ж цікава!', 'Don’t switch me off! I’m interesting!']],
    late: ['Уже вечір? А ми лише почали гортати.', 'Evening already? We’ve barely started scrolling.'], back: ['Цілий день удвох. Алгоритм щасливий.', 'A whole day together. The algorithm is happy.'], end: ['Стрічка... таки має... кінець.', 'The feed... does have... an end.'],
  },
  sugar: {
    idle: [['Дисципліна? На смак так собі.', 'Discipline? Tastes a bit bland.'], ['Я барон. А в тебе лише список справ.', 'I’m a baron. You just have a to-do list.'], ['Після квестів солодкого не хочеться. Жах!', 'After quests nobody craves me. Awful!']],
    hit: [['Моя глазур! Її робили три години!', 'My icing! That took three hours!'], ['Ти знаєш, скільки коштує цей циліндр?', 'Do you know what this top hat costs?']],
    low: [['Я кришуся! Викличте кондитера!', 'I’m crumbling! Call a pastry chef!'], ['Барони не плачуть. Це сироп.', 'Barons don’t cry. That’s syrup.']],
    late: ['Вечір, а список повний. Солодко мені.', 'It’s evening and your list is full. Sweet.'], back: ['Учора без квестів. Мій найкращий день!', 'No quests yesterday. My best day ever!'], end: ['Гірка... гірка поразка...', 'A bitter... bitter defeat...'],
  },
  burger: {
    idle: [['Корона в мене. А в тебе що, список?', 'I’ve got the crown. You’ve got a list?'], ['Швидко буває лише в мене. Квести довгі.', 'Only I am fast. Quests take ages.'], ['Готую перемогу. Буде за три хвилини.', 'Cooking up a win. Ready in three minutes.']],
    hit: [['Соус! Мій королівський соус!', 'The sauce! My royal sauce!'], ['Варто, до мене! Ой, це ж картопля.', 'Guards! Oh wait, those are fries.']],
    low: [['Булка тріщить! Король у небезпеці!', 'My bun is cracking! The king’s in danger!'], ['Забирай салат, лиши мені корону!', 'Take the lettuce, leave me the crown!']],
    late: ['Кухня зачиняється, а квести ще сирі.', 'Kitchen’s closing and your quests are still raw.'], back: ['Учора королівство відпочивало. Дякую!', 'The kingdom rested yesterday. Thank you!'], end: ['Короля... з’їли...', 'The king... is toast...'],
  },
  owl: {
    idle: [['Пугу! Ранок це міф.', 'Hoo! Mornings are a myth.'], ['О третій ночі думається краще. Ага.', 'Thinking works best at 3 a.m. Sure.'], ['Бачу незроблені справи. Очі ж великі.', 'I see undone tasks. These eyes are big.']],
    hit: [['Гей! Я ще не прокинувся!', 'Hey! I’m not awake yet!'], ['Моє пір’я! Воно ж для краси!', 'My feathers! Those are for show!']],
    low: [['Очі злипаються... Це пастка?', 'My eyes are closing... Is this a trap?'], ['Тільки не режим сну! Не режим!', 'Not a bedtime! Anything but that!']],
    late: ['Мій час! Зробиш квест чи далі сидимо?', 'My time! Do a quest, or stay up with me?'], back: ['Учора тихо, як уночі. Обожнюю.', 'Yesterday was quiet as night. Love it.'], end: ['Добраніч... нарешті...', 'Good night... at last...'],
  },
  later: {
    idle: [['Спокійно, до завтра ще цілий день.', 'Relax, tomorrow is a whole day away.'], ['Почнеш у понеділок. Який? Не питай.', 'Start on Monday. Which one? Don’t ask.'], ['Я б тебе переміг, але зроблю це потім.', 'I’d beat you, but I’ll do it later.']],
    hit: [['Зараз?! Ми ж домовлялися на потім!', 'Now?! We agreed on later!'], ['Дзінь! Це був нечесний час!', 'Ding! That was unfair timing!']],
    low: [['Дай відстрочку! Хоч п’ять хвилин!', 'Give me an extension! Five minutes!'], ['Мій час спливає. Буквально.', 'My time is running out. Literally.']],
    late: ['Вечір. Ще трохи, і «потім» переможе.', 'Evening. A bit more and “later” wins.'], back: ['Учора стало «потім». Горджуся нами.', 'Yesterday became “later”. So proud of us.'], end: ['Програю... але потім. Ой.', 'I’ll lose... but later. Oops.'],
  },
  smoke: {
    idle: [['Напускаю диму, щоб квестів не було видно.', 'I blow smoke so you can’t see your quests.'], ['Без мене в тебе більше сили. Тсс, таємниця.', 'You’re stronger without me. Shh, a secret.'], ['Кожен твій квест мене мне. Не треба.', 'Every quest crumples me. Please don’t.']],
    hit: [['Кхе! Мене геть зім’яло!', 'Cough! You crumpled me!'], ['Моя кришечка! Тепер я не закриваюся!', 'My lid! Now I won’t close!']],
    low: [['Я майже порожня... Не викидай мене!', 'I’m almost empty... Don’t bin me!'], ['Повітря свіжішає. Мені зле!', 'The air’s getting fresher. I feel sick!']],
    late: ['Ще є час на квест. Сподіваюся, ти забудеш.', 'There’s still time for a quest. Please forget.'], back: ['Учора тихо. Я вже думала, ти здаєшся.', 'Quiet yesterday. I thought you’d given up.'], end: ['Мене... викинули. Дихай.', 'I’ve been... thrown out. Breathe.'],
  },
  snake: {
    idle: [['Я слизький. Квестом мене не влучиш.', 'I’m slippery. A quest won’t hit me.'], ['С-с-сьогодні без подвигів, добре?', 'No heroics today, all right?'], ['Друзі поруч? Тоді мені тут незатишно.', 'Friends around? Then I’m uncomfortable.']],
    hit: [['Мій хвіст! Я на ньому стою!', 'My tail! I’m standing on that!'], ['Ш-ш-ш! Це було дуже тверезо!', 'Hiss! That was very sober of you!']],
    low: [['Я вже без шкіри! Відпусти!', 'I’ve shed all my skin! Let go!'], ['Пробка вилетіла. Погано справи.', 'My cork popped. This looks bad.']],
    late: ['Вечір мій. Якщо ти не зробиш квест.', 'The evening’s mine. Unless you do a quest.'], back: ['Без тебе вчора було с-с-спокійно.', 'It was so peaceful without you yesterday.'], end: ['Повзу геть... Ясна голова виграла.', 'Slithering off... The clear head wins.'],
  },
  slots: {
    idle: [['Шанси проти тебе. А квест виграє завжди.', 'Odds are against you. Quests always pay.'], ['Я нечесний. Квести чесні. Прикро.', 'I cheat. Quests don’t. Annoying.'], ['Три сімки в мене намальовані. Ніхто не знав.', 'My three sevens are painted on. Shh.']],
    hit: [['Мій важіль! Це єдина рука!', 'My lever! It’s my only arm!'], ['Дзень! З мене сиплються монети!', 'Clink! My coins are falling out!']],
    low: [['Банк порожній! Закриваємося!', 'The bank’s empty! We’re closing!'], ['Такого розкладу я не планував!', 'I didn’t plan on these odds!']],
    late: ['Квестів сьогодні вже не буде. Правда ж?', 'No more quests tonight. Right?'], back: ['Учора виграв я. Жодного ж удару не було.', 'I won yesterday. You never swung.'], end: ['Казино... зачинено... назавжди.', 'The casino... is closed... for good.'],
  },
  shadow: {
    idle: [['А раптом не вийде? Краще не пробуй.', 'What if it fails? Better not try.'], ['Я виросла з усіх твоїх «не зможу».', 'I grew from every “I can’t” of yours.'], ['Рівні? Це просто цифри. Правда ж?', 'Levels? Just numbers. Right?']],
    hit: [['Це... випадковість. Так?', 'That was... luck. Right?'], ['Звідки в тебе стільки світла?', 'Where do you get all that light?']],
    low: [['Я меншаю... Ти справді це робиш.', 'I’m shrinking... You’re really doing it.'], ['Не дивись на свої рівні! Не дивись!', 'Don’t look at your levels! Don’t!']],
    late: ['Уже пізно. Чи ні? Я сама не певна.', 'It’s too late. Or not? Even I’m unsure.'], back: ['Бачиш, один пропуск. Я ж казала.', 'See, one missed day. I told you.'], end: ['То ти... таки можеш...', 'So you... can do it...'],
  },
};
// Спільні фрази: усі квести закрито, і щоденний виклик
const DONE_TAUNTS = [['Усі квести? За один день? Нечесно!', 'Every quest? In one day? Not fair!'], ['Я ще повернуся. Завтра. Мабуть.', 'I’ll be back. Tomorrow. Probably.'], ['Іди вже відпочивай. Прошу.', 'Go and rest already. Please.']];
const DARE_TAUNTS = {
  n: ['Стільки квестів за день? Не вірю.', 'That many quests in a day? I doubt it.'], weak: ['Тільки не цей скіл! Тобто... не вийде!', 'Not that skill! I mean... you can’t!'],
  hard: ['Важкий квест? Ти обереш легкий.', 'A hard quest? You’ll pick an easy one.'], mix: ['Два різні скіли? Це вже занадто.', 'Two different skills? That’s too much.'], one: ['Хоча б один квест? Не вірю.', 'Even one quest? I doubt it.'],
};
Object.assign(EN, Object.fromEntries([...Object.values(TAUNTS).flatMap(b => [...b.idle, ...b.hit, ...b.low, b.late, b.back, b.end]), ...DONE_TAUNTS, ...Object.values(DARE_TAUNTS)]));
