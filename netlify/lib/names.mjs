// Ім’я в рейтингу бачать усі. Тут грубі слова трьома мовами й спроби видати себе за нас.
const SWAP = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const CYR = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', i: 'і', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у', 0: 'о', 1: 'і', 3: 'з', 4: 'а', 6: 'б', '@': 'а' };
const BAD = [
  /ху[йїяєюе](?!л)|хуйл|п[иіе]зд|бл[яа]д|бля(?=$|[^а-яіїєґ])|[йеє]б(а[тнл]|у[чн]|л[ао]н)|муд[аи]к|г[ао]ндон|п[иіе]д[оа]?р[аиі]?с?(?=$|[^а-яіїєґ])|підар|пидор|шлюх|курв|залуп|(?<![а-яіїєґ])манд[аую](?=$|[^а-яіїєґ])|дроч|сук[аи](?=$|[^а-яіїєґ])|ніг+ер|нигер|жид(?=$|[^а-яіїєґ])|кацап|хохол|москал/,
  /f+u+c*k|sh[i]t(?!ake)|bitch|(?<!s)cunt|n[i]gg|fag+(ot)?(?![a-z])|whore|slut|dick(?!ens)|cock(?!tail|pit|atoo)|pussy|porn|rape(?!r)|penis|vagina|hitler|nazi|(^|[^a-z])(ass|cum)([^a-z]|$)|suka(?![a-z])|blyat|blya(?![a-z])|pizd|xuy|huylo|huy(?![a-z])/,
  /гітлер|гитлер|порно|вбий себе|kill yourself/,
  /адмін|admin|модератор|moderator|підтримк|support|(^|\W)(claude|anthropic|google|firebase)(\W|$)/,
];
export function okName(name) {
  const n = name.normalize('NFKC').toLowerCase().replace(/ё/g, 'е'), lat = [...n].map(c => SWAP[c] ?? c).join(''), cyr = [...n].map(c => CYR[c] ?? c).join('');
  return !!n.trim() && [n, lat, cyr].flatMap(x => [x, x.replace(/[^\p{L}]/gu, ''), x.replace(/(.)\1+/gu, '$1')]).every(x => !BAD.some(r => r.test(x)));
}
