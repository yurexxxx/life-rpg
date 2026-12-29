// Піксельна графіка. Кожен спрайт: палітра (літера -> колір) і рядки пікселів.
// Світлий край, тінь і контур рахуються самі, тому в рядках лише базові кольори.
// Колір із "!" на початку малюється як є, без тіні.

const HW = 46, HH = 44, GROUND = 18;

/* Кольори */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const ramps = {};
const ramp = h => ramps[h] ??= h[0] === '!' ? [h.slice(1), h.slice(1), h.slice(1), mix(h.slice(1), '#1c1033', .72)] : [mix(h, '#fff3c9', .38), h, mix(h, '#3a1c6e', .34), mix(h, '#1c1033', .74)];

/* Збирання спрайта */
function bake({ p, d = [], f, line = true }, W = HW, H = HH) {
  const g = Array.from({ length: H }, () => Array(W).fill('')), put = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < W) g[j][i] = c; };
  for (const [x, y, rows] of d) rows.trim().split(/\s+/).forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') put(x + i, y + j, 1, 1, c); }));
  f?.(put, (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) put(cx + x, cy + y, 1, 1, c); });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), at = (x, y) => g[y]?.[x] || '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = at(x, y); let col;
    if (k) { const r = ramp(p[k]); col = !at(x + 1, y) || !at(x, y + 1) ? r[2] : !at(x - 1, y) || !at(x, y - 1) ? r[0] : r[1]; }
    else if (line) { const n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1); if (n) col = ramp(p[n])[3]; }
    if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  }
  return cv;
}
const cache = {};
const get = (key, make, W, H) => cache[key] ??= bake(make(), W, H);

/* Герой */
// Нові кольори лише дописувати в кінець: у збереженнях лежать номери. SKIN_ORDER задає порядок показу.
const SKIN = ['#ffd9b8', '#f0b88c', '#c98455', '#8a5232', '#ffe9da', '#dfa070', '#a9673f', '#5f3a28', '#8fbf73', '#8fb4ea'];
const SKIN_ORDER = [4, 0, 1, 5, 2, 6, 3, 7, 8, 9];
const EYES = ['#2b1a3d', '#7a4424', '#2f74d6', '#2a8f55', '#6c7a92', '#8a4fd0'];
const PETC = [null, '#9a86ea', '#ec7aa0', '#eab54a', '#58b887', '#55a6e6', '#f1ecfa', '#4a4460'];
const HAIRC = ['#5b3420', '#2b2233', '#e0a035', '#c4502e', '#b9b4c9', '#e2679c', '#3f8fd9', '#8f5a38', '#f3cf86', '#f1ecf7', '#4fae72', '#8a5ad8'];
const SWEEP = [[12, 8, `......hhhhhhhh...... ....hhhhhhhhhhhh.... ...hhhhhhhhhhhhhh... ..hhhhhhhhhhhhhhhh.. ..hhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhhh..hhhhhhhhh. .hhhhh......hhhhhhh. .hhh..........hhhhh. .hh.............hhh. .h...............hh. ..................h.`]];
const HAIR = {
  short: { front: [[12, 8, `......hhhhhhh....... ....hhhhhhhhhhhh.... ...hhhhhhhhhhhhhh... ..hhhhhhhhhhhhhhhh.. ..hhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhh.hhhhhh.hhhh. .hhh.....hh.....hhh. .hh..............hh. .h................h.`]] },
  long: { back: [[11, 12, Array(6).fill('.hhhhhhhhhhhhhhhhhhhh.').join(' ') + ' ' + Array(11).fill('hhhhhhhhhhhhhhhhhhhhhh').join(' ') + ' .hhhhhh........hhhhhh. ..hhh............hhh..']], front: [[12, 8, `.....hhhhhhhhhh..... ...hhhhhhhhhhhhhh... ..hhhhhhhhhhhhhhhh.. ..hhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhhhh..hhhhhhhh. .hhhhhh......hhhhhh. .hhhh..........hhhh. .hh..............hh. .hh..............hh. .hh..............hh. .hh..............hh.`]] },
  bob: { front: [[12, 8, `.....hhhhhhhhhh..... ...hhhhhhhhhhhhhh... ..hhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. hhhhhhhhhhhhhhhhhhhh hhhhhhhhhhhhhhhhhhhh hhhhhhhhhhhhhhhhhhhh hhhhhhhhhhhhhhhhhhhh hhh..............hhh hhh..............hhh hhh..............hhh hhh..............hhh hhh..............hhh hhhh............hhhh .hhh............hhh.`]] },
  curly: { front: [[10, 5, `.......hhh..hhhh........ .....hhhhhhhhhhhhhh..... ....hhhhhhhhhhhhhhhh.... ..hhhhhhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhhhhhh. ..hhhhhhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhhhhhh. hhhhhhhhhhhhhhhhhhhhhhhh hhhhhhhhhhhhhhhhhhhhhhhh .hhhhhhhhhhhhhhhhhhhhhh. .hhhhhhh.hhhh.hhhhhhhhh. hhhhhh....hh....hhhhhhhh hhhhh..............hhhhh .hhh................hhh. hhhh................hhhh hhhh................hhhh .hh..................hh.`]] },
  buzz: { front: [[13, 10, `....hhhhhhhhhh.... ..hhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhh. .hh............hh. .h..............h.`]] },
  spiky: { front: [[12, 5, `.....h....h....h.... ..h..hh..hhh..hh..h. ..hh.hhh.hhhh.hhhhh. ..hhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. hhhhhhhhhhhhhhhhhhhh .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhh.hhhh.hhhh.hhh. .hhh...hh...hh..hhh. .hh..............hh. .h................h.`]] },
  pony: { back: [[5, 11, `....hhhhh. ...hhhhhhh ..hhhhhhhh .hhhhhhhh. .hhhhhhh.. hhhhhhh... hhhhhh.... hhhhhh.... .hhhhh.... .hhhhhh... ..hhhhh... ...hhhh... ....hh....`]], front: SWEEP },
  bun: { back: [[17, 2, `...hhhh... .hhhhhhhh. .hhhhhhhh. hhhhhhhhhh hhhhhhhhhh .hhhhhhhh. .hhhhhhhh.`]], front: SWEEP },
  braids: { front: [[12, 8, `.....hhhhhhhhhh..... ...hhhhhhhhhhhhhh... ..hhhhhhhhhhhhhhhh.. ..hhhhhhhhhhhhhhhh.. .hhhhhhhhhhhhhhhhhh. .hhhhhhhhhhhhhhhhhh. .hhhhhhhh..hhhhhhhh. .hhhhhh......hhhhhh. .hhhh..........hhhh. .hh..............hh. .hh..............hh.`], [10, 18, `.hhh. hhhh. hhhhh .hhh. hhhh. hhhhh .hhh. hhhh. hhhhh .hhh. .rrr. .hhh. ..h..`], [29, 18, `.hhh. .hhhh hhhhh .hhh. .hhhh hhhhh .hhh. .hhhh hhhhh .hhh. .rrr. .hhh. ..h..`]] },
  mohawk: { front: [[17, 3, `...hhhh... ..hhhhhh.. .hhhhhhhh. .hhhhhhhh. .hhhhhhhh. ..hhhhhh.. ..hhhhhh.. ..hhhhhh.. ..hhhhhh.. ..hhhhhh.. ..hhhhhh.. ...hhhh... ....hh....`]] },
  osel: { front: [[19, 8, `..hhhhh...... .hhhhhhhh.... .hhhhhhhhhh.. ..hhhhhhhhhh. .....hhhhhhhh ........hhhhh .........hhhh .........hhhh .........hhh. .........hhh. .........hh.. .........hh.. ..........h..`]] },
  bald: { front: [] },
};
// Борода й вуса малюються поверх обличчя
const BEARDS = {
  none: null,
  mous: [[18, 21, `.hh..hh. hhhhhhhh hh....hh h......h`]],
  full: [[14, 19, `h..............h hh............hh hhh..hhhhhh..hhh hhhhhh....hhhhhh hhhhhhh..hhhhhhh .hhhhhhhhhhhhhh. ..hhhhhhhhhhhh.. ....hhhhhhhh....`]],
};
const HEAD = [[14, 12, `....ssssssss.... ..ssssssssssss.. .ssssssssssssss. .ssssssssssssss. ssssssssssssssss ssssssssssssssss ssssssssssssssss ssssssssssssssss ssssssssssssssss ssssssssssssssss .ssssssssssssss. ..ssssssssssss.. ....ssssssss....`]];
const FACE = {
  ok: (q) => { for (const x of [17, 25]) { q(x, 18, 2, 3, 'e'); q(x, 18, 1, 1, 'w'); } q(21, 22, 2, 1, 'm'); },
  happy: (q) => { for (const x of [16, 24]) { q(x, 20, 1, 1, 'e'); q(x + 1, 19, 2, 1, 'e'); q(x + 3, 20, 1, 1, 'e'); } q(20, 22, 4, 1, 'm'); q(21, 23, 2, 1, 't'); },
  sleepy: (q) => { for (const x of [16, 24]) q(x, 20, 4, 1, 'e'); q(21, 22, 2, 1, 'm'); },
  sad: (q) => { for (const x of [17, 25]) { q(x, 18, 2, 3, 'e'); q(x, 19, 1, 1, 'w'); } q(16, 17, 2, 1, 'e'); q(26, 17, 2, 1, 'e'); q(21, 22, 2, 1, 'm'); q(20, 23, 1, 1, 'm'); q(23, 23, 1, 1, 'm'); },
};
const BODY = {
  linen: { p: { t: '#7fb3d9', e: '#7a4a2b', p: '#5a5470', o: '#6b4028' }, r: `.....tttttt..... ..tttttttttttt.. .tttttttttttttt. .tt.tttttttt.tt. .tt.tttttttt.tt. .tt.tttttttt.tt. .tt.tttttttt.tt. .ss.eeeeeeee.ss. .ss.pppppppp.ss. ....pppppppp.... ....pppppppp.... ....ppp..ppp.... ....ppp..ppp.... ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...` },
  leather: { p: { t: '#efe3cf', v: '#a5673a', l: '!#f6d9a4', e: '#5e3620', y: '!#ffcf40', p: '#6d5a4a', o: '#5e3620' }, r: `.....vvvvvv..... ..ttvvvvvvvvtt.. .tttvvvllvvvttt. .tt.vvvvvvvv.tt. .tt.vvvllvvv.tt. .tt.vvvvvvvv.tt. .tt.vvvllvvv.tt. .ss.eeeyyeee.ss. .ss.vvvvvvvv.ss. ....vvppppvv.... ....pppppppp.... ....ppp..ppp.... ....ppp..ppp.... ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...` },
  vyshyvanka: { p: { t: '#fbf8f2', r: '!#d8243c', k: '!#2b2233', z: '#c92a3e', p: '#2f63b8', o: '#8a2f2a' }, r: `.....ttrrtt..... ..ttttrkkrtttt.. .tttttkrrkttttt. .tt.ttrkkrtt.tt. .rr.ttkrrktt.rr. .tt.ttrkkrtt.tt. .rr.tttttttt.rr. .ss.zzzzzzzz.ss. .ss.zzzzzzzz.ss. ....pppppppp.... ...pppppppppp... ...pppp..pppp... ...pppp..pppp... ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...` },
  knight: { p: { m: '#aab6cf', n: '#6d7796', y: '#ffc93c' }, r: `.....yyyyyy..... .mmmmmmmmmmmmmm. mmmmmmmyymmmmmmm mmm.mmyyyymm.mmm .mm.mmmyymmm.mm. .nn.mmmmmmmm.nn. .mm.nmmmmmmn.mm. .mm.yyyyyyyy.mm. .mm.mmmnnmmm.mm. ....mmmnnmmm.... ....mmm..mmm.... ....mmm..mmm.... ....yyy..yyy.... ....mmm..mmm.... ...mmmm..mmmm... ...mmmm..mmmm...` },
  robe: { p: { v: '#7446c9', y: '#ffc93c', o: '#40306b' }, r: `.....yyyyyy..... ..vvvvvyyvvvvv.. .vvvvvvyyvvvvvv. .vv.vvvyyvvv.vv. .vv.vvvyyvvv.vv. .vvv.vvyyvv.vvv. .yyy.vvyyvv.yyy. .ss.yyyyyyyy.ss. .ss.vvvyyvvv.ss. ...vvvvyyvvvv... ...vvvvyyvvvv... ..vvvvvyyvvvvv.. ..vvvvvyyvvvvv.. ..vvvvvyyvvvvv.. ..yyyyyyyyyyyy.. ...ooo....ooo...` },
};
// Жіноча фігура: окремий крій для сорочок, решта одягу вужча в талії та ширша в стегнах
const BODY_F = {
  linen: `.....tttttt..... ..tttttttttttt.. ..tttttttttttt.. .tt.tttttttt.tt. .tt..tttttt..tt. .tt..eeeeee..tt. .tt.tttttttt.tt. .ss.tttttttt.ss. .sstttttttttt... ...tttttttttt... ...tttttttttt... ....ppp..ppp.... ....ppp..ppp.... ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...`,
  vyshyvanka: `.....ttrrtt..... ..ttttrkkrtttt.. ..tttrkrrkrttt.. .rr.ttrkkrtt.rr. .tt..tkrrkt..tt. .rr..zzzzzz..rr. .tt.zzkzzkzz.tt. .ss.zzzzzzzz.ss. .sszzkzzzzkzz... ...zzzzzzzzzz... ..zzkzzkzzkzzz.. ..zzzzzzzzzzzz.. ..yyyyyyyyyyyy.. ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...`,
};
BODY.vyshyvanka.p.y = '!#ffcf40';
const cut = (id, sex) => sex !== 'f' ? BODY[id].r : BODY_F[id] ??= BODY[id].r.trim().split(/\s+/).map((r, y) => {
  const a = [...r]; if ((y === 4 || y === 5) && a[3] === '.' && a[12] === '.') a[4] = a[11] = '.';
  if ((y === 9 || y === 10) && a[3] === '.' && a[12] === '.') { a[3] = a[4]; a[12] = a[11]; } return a.join('');
}).join(' ');
// cut: з якого рядка видно волосся; hide: волосся сховане повністю
const HATS = {
  band: { p: { r: '#e04848' }, d: [[13, 14, `rrrrrrrrrrrrrrrrrr rrrrrrrrrrrrrrrrrr`], [31, 14, `rr.. .rrr ..rr .rr.`]] },
  hood: { hide: 1, p: { g: '#3f9a5c', j: '#246341' }, d: [[11, 6, `.........gggg......... .......gggggggg....... .....gggggggggggg..... ....gggggggggggggg.... ...gggggggggggggggg... ..gggggggggggggggggg.. .gggggggggggggggggggg. .gggggjjjjjjjjjjggggg. .gggjj..........jjggg. .ggj..............jgg. .ggj..............jgg. .ggj..............jgg. .ggj..............jgg. .ggj..............jgg. .ggj..............jgg. .ggj..............jgg. .gggj............jggg. ..gggjj........jjggg.. ...gggggjjjjjjggggg... .....gggggggggggg.....`]] },
  wreath: { p: { r: '#e5384f', w: '#ffffff', y: '!#ffcf40', g: '#3f9a4c', b: '#3b82e0', q: '#ffc93c' }, d: [[31, 16, `rbq rbq rbq rbq rbq rbq rbq rbq rbq r.q r.q`], [11, 11, `...rr...ww...rr...ww.. .wwryrgwwywgryrgwwyww. .wywrgggwwggrrgggwwyw. .wwgggggggggggggggggw. ..gg.gg.gg..gg.gg.gg..`]] },
  helmet: { hide: 1, p: { m: '#aab6cf', y: '#ffc93c', n: '#7e89a8', r: '#e04848' }, d: [[19, 1, `...rrrr. .rrrrrrr rrrrrrrr rrr..rrr rr....rr`], [12, 6, `.......mmmmmm....... .....mmmmmmmmmm..... ...mmmmmmmmmmmmmm... ..mmmmmmmmmmmmmmmm.. ..mmmmmmmmmmmmmmmm.. .mmmmmmmmmmmmmmmmmm. .mmmmmmmmmmmmmmmmmm. .mmmmmmmmmmmmmmmmmm. .yyyyyyyyyyyyyyyyyy. .mmmmmmmmnnmmmmmmmm. .mmm.....nn.....mmm. .mm......nn......mm. .mm..............mm. .mm..............mm. .mm..............mm. .mmm............mmm. ..mmm..........mmm..`]] },
  wizard: { cut: 14, p: { v: '#7446c9', u: '#ffc93c', Y: '!#ffe27a' }, d: [[9, 1, `...............vvvv....... .............vvvvvvvv..... ............vvvvvv..vv.... ...........vvvvvvv........ ..........vvvvvvvvv....... .........vvvvvvvvvv....... ........vvvvvvvvvvvv...... .......vvvvvvYvvvvvvv..... .......vvvvvYYYvvvvvv..... ......vvvvvvvYvvvvvvvv.... ......uuuuuuuuuuuuuuuu.... ..vvvvvvvvvvvvvvvvvvvvvv.. vvvvvvvvvvvvvvvvvvvvvvvvvv ..vvvvvvvvvvvvvvvvvvvvvv..`]] },
  crown: { cut: 12, p: { k: '#ffc93c', r: '!#e5384f', b: '!#3b9be8' }, d: [[14, 5, `k......kk......k kk....kkkk....kk kkk..kkkkkk..kkk kkkkkkkkkkkkkkkk kkrrkkkbbkkkrrkk kkrrkkkbbkkkrrkk kkkkkkkkkkkkkkkk`]] },
};
// Зброя йде по діагоналі від руки (28,33) вгору праворуч
const blade = (q, a, b, c, from = 5, to = 23, bend = 0) => { for (let i = from; i <= to; i++) { const x = 29 + (i >> 1) - Math.round(bend * ((i - from) / 9) ** 2), y = 33 - i, tip = i > to - 2; q(x, y, tip ? 2 : 3, 1, b); q(x, y, 1, 1, a); if (!tip) q(x + 2, y, 1, 1, c); } };
const hilt = (q, g, h) => { q(28, 33, 2, 3, h); q(29, 30, 2, 3, h); q(27, 29, 8, 2, g); };
const ARMS = {
  wood: { p: { a: '!#dca770', b: '!#b87a46', c: '!#8a5530', g: '#8a5530', h: '#5e3620' }, f: q => { blade(q, 'a', 'b', 'c', 5, 20); hilt(q, 'g', 'h'); } },
  iron: { p: { a: '!#ffffff', b: '!#c5d0e6', c: '!#8591b3', g: '#ffc93c', h: '#7a4a2b' }, f: q => { blade(q, 'a', 'b', 'c'); hilt(q, 'g', 'h'); } },
  sabre: { p: { a: '!#ffffff', b: '!#d3dcef', c: '!#8591b3', g: '#e0a035', h: '#2b2233', r: '#e04848' }, f: q => { blade(q, 'a', 'b', 'c', 5, 24, 1.6); hilt(q, 'g', 'h'); q(27, 36, 2, 3, 'r'); } },
  staff: { p: { h: '#8a5530', g: '#ffc93c', o: '#36d1c4', w: '!#eafffb' }, f: (q, disc) => { for (let i = -6; i < 19; i++) q(29 + (i >> 1), 33 - i, 2, 1, 'h'); q(36, 14, 6, 2, 'g'); disc(39, 10, 3, 'o'); q(37, 8, 2, 1, 'w'); q(37, 9, 1, 1, 'w'); } },
  flame: { p: { a: '!#fff3b0', b: '!#ffb02e', c: '!#f2542d', g: '#7446c9', h: '#40306b', r: '!#f2542d' }, f: q => { for (let i = 6; i < 25; i++) { const x = 29 + (i >> 1), y = 33 - i; q(x - (i % 4 < 2 ? 1 : 0), y, 4 + (i % 5 < 2 ? 1 : 0), 1, 'r'); } blade(q, 'a', 'b', 'c', 5, 22); hilt(q, 'g', 'h'); } },
};
const heater = c => `${c.repeat(12)} ${c.repeat(12)} ${c.repeat(12)} ${c.repeat(12)} ${c.repeat(12)} ${c.repeat(12)} ${c.repeat(12)} .${c.repeat(10)}. .${c.repeat(10)}. ..${c.repeat(8)}.. ...${c.repeat(6)}... ....${c.repeat(4)}.... .....${c.repeat(2)}.....`;
const SHIELD = {
  round: { p: { h: '#a5673a', r: '#6d7796', m: '#c5d0e6' }, f: (q, disc) => { disc(12, 32, 6, 'r'); disc(12, 32, 4, 'h'); q(12, 28, 1, 9, 'h'); disc(12, 32, 1, 'm'); } },
  tome: { p: { k: '#c92a3e', w: '#fbf3de', l: '!#b59a7a', y: '!#ffcf40' }, d: [[5, 27, `.kkkkkkkkkkkk. kwwwwwkkwwwwwk kwllwwkkwllwwk kwwwwwkkwwwwwk kwlllwkkwlllwk kwwwwwkkwwwwwk kwllwwkkwllwwk kwwwwwkkwwwwwk .kkkkkkkkkkkk.`]] },
  knight: { p: { b: '#2f63b8', y: '!#ffcf40' }, d: [[6, 25, heater('b')]], f: q => { q(11, 26, 2, 10, 'y'); q(7, 29, 10, 2, 'y'); } },
  silver: { p: { m: '#cfd9ee', s: '!#ffcf40' }, d: [[6, 25, heater('m')], [8, 28, `...ss... ...ss... ssssssss .ssssss. ..ssss.. .ss..ss.`]] },
};
const cape = (c, star) => ({ back: { p: { c, y: '!#ffe27a' }, f: q => { for (let y = 25; y < 40; y++) { const k = Math.min(6, (y - 25) >> 1); q(14 - k, y, 16 + 2 * k, 1, 'c'); } if (star) for (const [x, y] of [[10, 34], [12, 38], [32, 33], [34, 37], [30, 38], [14, 30]]) q(x, y, 1, 1, 'y'); } }, front: { p: { c, y: '!#ffcf40' }, d: [[15, 24, `.cccccccccccc. ccccccyycccccc`]] } });
const CAPES = { red: cape('#d63a45'), stars: cape('#2b3a94', 1) };

const drawn = (x, k, make) => x.drawImage(get(k, make), 0, 0);
function hero(eq, look, mood = 'ok', bob = 0) {
  const key = 'H' + JSON.stringify([eq.head, eq.body, eq.arm, eq.shield, eq.cape, look, mood, bob]);
  if (cache[key]) return cache[key];
  const cv = document.createElement('canvas'); cv.width = HW; cv.height = HH;
  const x = cv.getContext('2d'), skin = SKIN[look.skin], hair = HAIR[look.hair], hp = { h: HAIRC[look.color], r: '#e5384f' }, sex = look.sex || 'm', eye = EYES[look.eyes || 0], beard = BEARDS[look.beard || 'none'], hat = HATS[eq.head], body = eq.body || 'linen';
  const up = fn => { x.save(); x.translate(0, bob); fn(); x.restore(); };
  if (eq.cape) drawn(x, 'cb' + eq.cape, () => CAPES[eq.cape].back);
  if (hair.back && !hat?.hide) up(() => drawn(x, 'hb' + look.hair + look.color, () => ({ p: hp, d: hair.back })));
  drawn(x, 'b' + body + sex + skin, () => ({ p: { ...BODY[body].p, s: skin }, d: [[14, 25, cut(body, sex)]] }));
  if (eq.cape) drawn(x, 'cf' + eq.cape, () => CAPES[eq.cape].front);
  up(() => {
    drawn(x, 'h' + skin, () => ({ p: { s: skin }, d: HEAD }));
    drawn(x, 'f' + mood + skin + eye + sex, () => ({ line: false, p: { e: '!#2b1a3d', w: '!#ffffff', i: '!' + eye, m: '!' + (sex === 'f' ? mix(skin, '#d8244f', .75) : mix(skin, '#7a1f3d', .7)), t: '!#ff7d8f', b: '!' + mix(skin, '#ff5a6e', .4) }, f: q => { q(15, 21, 2, 1, 'b'); q(27, 21, 2, 1, 'b'); FACE[mood](q);
      const open = mood === 'ok' || mood === 'sad'; if (open) for (const e of [17, 25]) { q(e + 1, 19, 1, 2, 'i'); q(e, 20, 1, 1, 'i'); }
      if (sex === 'f') { q(open ? 16 : 15, open ? 18 : 19, 1, 1, 'e'); q(open ? 27 : 28, open ? 18 : 19, 1, 1, 'e'); } } }));
    if (beard) drawn(x, 'br' + look.beard + look.color, () => ({ line: false, p: hp, d: beard }));
    if (!hat?.hide) {
      const c = hat?.cut || 0; x.save(); x.beginPath(); x.rect(0, c, HW, HH); x.clip();
      drawn(x, 'hf' + look.hair + look.color, () => ({ p: hp, d: hair.front })); x.restore();
    }
    if (hat) drawn(x, 'hat' + eq.head, () => hat);
  });
  if (eq.shield) up(() => drawn(x, 's' + eq.shield, () => SHIELD[eq.shield]));
  if (eq.arm) up(() => { drawn(x, 'a' + eq.arm, () => ARMS[eq.arm]); });
  if (eq.arm) drawn(x, 'hand' + (body === 'knight' ? 'k' : skin), () => ({ p: { s: body === 'knight' ? '#aab6cf' : skin }, d: [[27, 32, 'sss sss']] }));
  return cache[key] = cv;
}

/* Улюбленці: спільна мордочка, різні палітри, вуха й хвости */
const PET = `gqqggggggggggggggqqg .gggggggggggggggggg. gggggggggkkggggggggg ggwwwwwggkkggwwwwwgg gwkkkkkwwggwwkkkkkwg gkkkkkkkwwwwkkkkkkkg gkkkkkkkwwwwkkkkkkkg gwkkkkkwwnnwwkkkkkwg .wwwwwwwwnnwwwwwwww. ..ggwwwwwwwwwwwwgg.. ....gggwwwwwwggg.... ...ggggwwwwwwgggg... ...gggwwwwwwwwggg... ...gggwwwwwwwwggg... ...fff.wwwwww.fff... ...ffff......ffff...`;
// Перефарбування: основний колір c, решта відтінків рахується від нього
const TINT = {
  chin: c => ({ g: c, t: mix(c, '#3a1c6e', .4) }), fox: c => ({ g: c, k: c, q: mix(c, '#1c1033', .62), f: mix(c, '#1c1033', .62) }),
  slime: c => ({ g: c, l: '!' + mix(c, '#ffffff', .72), m: '!' + mix(c, '#1c1033', .68) }), dragon: c => ({ g: c, k: c, f: mix(c, '#1c1033', .35) }),
};
const NECK = { chin: 16, fox: 17, slime: 19, dragon: 17 }, TOP = { chin: 5, fox: 4, slime: 7, dragon: 4 };
const TREAT = {
  scarf: id => ({ p: { r: '#e5384f' }, f: q => { q(id === 'slime' ? 3 : 4, NECK[id], id === 'slime' ? 16 : 14, 2, 'r'); q(13, NECK[id] + 2, 3, 3, 'r'); } }),
  bow: id => ({ p: { r: '#e5384f', k: '#ffc93c' }, d: [[7, TOP[id], `rr....rr rrrkkrrr rrrkkrrr rr....rr`]] }),
};
const petEyes = (q, happy) => { for (const x of [5, 14]) if (happy) { q(x - 1, 12, 1, 1, 'E'); q(x, 11, 1, 1, 'E'); q(x + 1, 11, 1, 1, 'E'); q(x + 2, 12, 1, 1, 'E'); } else { q(x, 11, 2, 2, 'K'); q(x, 11, 1, 1, 'E'); } };
const RAW = { E: '!#ffffff', K: '!#150f22', n: '!#231a33' };
const beast = (p, ears, tail, happy) => ({ p: { ...RAW, ...p }, d: [...tail, ears, [1, 6, PET]], f: q => petEyes(q, happy) });
const PETS = {
  chin: h => ({ p: { ...RAW, g: '#a9a6c4', q: '#f2a9b8', w: '#fbf8ff', n: '!#e0607e', f: '#d98fa4', t: '#6f6a90' }, d: [[18, 7, `...ttt. ..ttttt ..ttttt ..tttt. ..tttt. .tttt.. .tttt.. .ttt... ttt.... tt.....`], [1, 3, `.gggg..........gggg. gqqqgg........ggqqqg gqqqqg........gqqqqg gqqqqgg......ggqqqqg .gqqqggggggggggqqqg. ..gggggggggggggggg.. ..gggggggggggggggg.. .gggggggggggggggggg. .gggggggggggggggggg. .gggggggggggggggggg. .ggggggwwwwwwgggggg. ..gggwwwwnnwwwwggg.. ...gggwwwwwwwwggg... ..ggggwwwwwwwwgggg.. .ggggwwwwwwwwwwgggg. .ggffwwwwwwwwwwffgg. .ggggwwwwwwwwwwgggg. ..ggggwwwwwwwwgggg.. ...fff........fff...`]], f: q => { for (const x of [5, 14]) if (h) { q(x - 1, 12, 1, 1, 'K'); q(x, 11, 2, 1, 'K'); q(x + 2, 12, 1, 1, 'K'); } else { q(x, 10, 2, 3, 'K'); q(x, 10, 1, 1, 'E'); } } }),
  fox: h => beast({ ...(h ? { E: '!#2b1a3d' } : {}), g: '#ef7f35', q: '#5a2b20', k: '#ef7f35', w: '#fff4e6', f: '#5a2b20', t: '#fff4e6' }, [1, 2, `.g................g. ggg..............ggg gqgg............ggqg gqqgg..........ggqqg`], [[17, 11, `....ttt ...tttt ..ttggg ..ggggg .ggggg. .ggggg. .gggg.. .ggg...`]], h),
  slime: h => ({ p: { ...RAW, g: '#4cc98a', l: '!#c9ffe3', m: '!#17603f' }, d: [[2, 9, `......gggggg...... ....gggggggggg.... ...gggggggggggg... ..gggggggggggggg.. .gggggggggggggggg. .gggggggggggggggg. gggggggggggggggggg gggggggggggggggggg gggggggggggggggggg gggggggggggggggggg gggggggggggggggggg .gggggggggggggggg. ..gggggggggggggg..`]], f: q => { q(6, 11, 3, 1, 'l'); q(5, 12, 1, 2, 'l'); for (const x of [6, 13]) { q(x, 14, 2, h ? 1 : 3, 'K'); if (!h) q(x, 14, 1, 1, 'E'); } q(9, 17, 4, 1, 'm'); q(10, 18, 2, h ? 1 : 0, 'm'); } }),
  dragon: h => beast({ ...(h ? { E: '!#10333a' } : {}), g: '#2fb5b0', q: '#f7d774', k: '#2fb5b0', w: '#ffeaa8', f: '#1c7f83', t: '#f2683c', y: '#f7d774' }, [1, 1, `..y..............y.. ..yy............yy.. ...yy..........yy... ..gggg........gggg.. .gggggg......gggggg.`], [[17, 9, `....tt. ..ttttt .tttttt ttttttt tt.tt.t t..t..t`], [18, 17, `..gg. ...gg ..ggg gggg.`]], h),
};
function pet(id, happy, o = {}) {
  const c = PETC[o.c || 0], key = 'P' + [id, !!happy, o.c || 0]; get(key, () => { const s = PETS[id](happy); return c ? { ...s, p: { ...s.p, ...TINT[id](c) } } : s; }, 26, 24);
  if (!o.wear || !TREAT[o.wear]) return cache[key];
  return cache[key + o.wear] ??= (() => { const cv = document.createElement('canvas'); cv.width = 26; cv.height = 24; const x = cv.getContext('2d'); x.drawImage(cache[key], 0, 0); x.drawImage(get('T' + o.wear + id, () => TREAT[o.wear](id), 26, 24), 0, 0); return cv; })();
}

/* Боси: те, що краде твій час */
const BOSS = {
  sofa: { name: 'Диван-ненажера', p: { a: '#b63a72', b: '#8f2559', c: '#d95a8f', k: '!#2a0f2e', w: '#fff8ec', r: '#e5384f', e: '!#fff27a', p: '!#2a0f2e', l: '#6b4028' }, f: (q, disc) => {
    q(8, 41, 4, 3, 'l'); q(44, 41, 4, 3, 'l'); q(10, 8, 36, 24, 'a'); q(12, 6, 32, 2, 'a'); q(15, 5, 26, 1, 'a');
    q(4, 20, 9, 22, 'c'); q(3, 23, 11, 5, 'c'); q(43, 20, 9, 22, 'c'); q(42, 23, 11, 5, 'c');
    q(13, 26, 30, 13, 'k'); q(13, 38, 30, 4, 'c'); q(16, 33, 22, 5, 'r'); q(19, 32, 15, 1, 'r'); q(27, 33, 1, 4, 'b');
    for (let i = 0; i < 7; i++) { q(14 + i * 4, 26, 3, 3, 'w'); q(15 + i * 4, 29, 1, 1, 'w'); q(14 + i * 4 + 1, 36, 2, 2, 'w'); }
    disc(20, 16, 4, 'e'); disc(36, 16, 4, 'e'); q(20, 15, 3, 4, 'p'); q(34, 15, 3, 4, 'p');
    for (let i = 0; i < 8; i++) { q(15 + i, 9 + (i >> 1), 2, 3, 'b'); q(40 - i, 9 + (i >> 1), 2, 3, 'b'); }
    q(27, 9, 2, 2, 'b'); q(27, 21, 2, 2, 'b');
  } },
  phone: { name: 'Стрічка-без-кінця', p: { b: '#3a3564', s: '!#49c7f2', d: '!#2b8fc4', w: '#ffffff', k: '!#1c1033', r: '#f0425a', e: '!#fff27a', a: '#5d56a0' }, f: (q, disc) => {
    q(9, 22, 6, 3, 'a'); q(7, 24, 3, 9, 'a'); q(5, 32, 6, 4, 'a'); q(41, 22, 6, 3, 'a'); q(46, 24, 3, 9, 'a'); q(45, 32, 6, 4, 'a');
    q(20, 40, 4, 4, 'a'); q(32, 40, 4, 4, 'a'); q(15, 3, 26, 38, 'b'); q(16, 2, 24, 40, 'b'); q(18, 7, 20, 30, 's');
    for (const y of [9, 34]) { q(20, y, 10, 1, 'w'); q(32, y, 4, 1, 'w'); }
    disc(23, 16, 3, 'e'); disc(33, 16, 3, 'e'); q(23, 15, 2, 3, 'k'); q(32, 15, 2, 3, 'k');
    for (let i = 0; i < 6; i++) { q(19 + i, 11 + (i >> 1), 2, 1, 'k'); q(36 - i, 11 + (i >> 1), 2, 1, 'k'); }
    q(20, 23, 16, 9, 'k'); for (let i = 0; i < 4; i++) { q(20 + i * 4, 23, 3, 2, 'w'); q(21 + i * 4, 25, 1, 1, 'w'); q(22 + i * 4, 30, 2, 2, 'w'); }
    q(26, 4, 4, 1, 'k'); disc(41, 5, 4, 'r'); q(40, 3, 2, 3, 'w'); q(40, 7, 2, 1, 'w');
  } },
};
const boss = id => get('B' + id, () => BOSS[id], 56, 46);

/* Фони, малюються під будь-яку ширину */
const BG = {
  meadow(c, W, H, G) {
    const r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); }; r(0, 0, W, H, '#7fd0f2');
    r(0, G - 26, W, 40, '#a8e2f7'); for (let x = 0; x < W; x += 2) r(x, G - 27, 1, 1, '#a8e2f7');
    for (const [x, y, w] of [[W * .34 | 0, 13, 20], [W * .78 | 0, 23, 14]]) { r(x, y, w, 4, '#fff'); r(x + 4, y - 3, w - 10, 3, '#fff'); r(x, y + 3, w, 1, '#cfeefa'); }
    for (let x = 0; x < W; x++) { const a = Math.round(9 + 5 * Math.sin(x / 13) + 2 * Math.sin(x / 5)), b = Math.round(5 + 3 * Math.sin(x / 9 + 2)); r(x, G - a - 5, 1, a + 5, '#7ccf8a'); r(x, G - b, 1, b, '#4fb06a'); }
    for (const x of [3, W * .47 | 0, W - 13]) { r(x + 5, G - 8, 3, 9, '#7a4a2b'); r(x + 7, G - 8, 1, 9, '#5a3420'); for (let y = 0; y < 15; y++) { const k = [3, 5, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4, 2][y]; r(x + 6 - k, G - 22 + y, 2 * k + 1, 1, '#36a05c'); r(x + 6 + (k >> 1), G - 22 + y, k - (k >> 1) + 1, 1, '#258049'); if (y > 1 && y < 8) r(x + 7 - k, G - 22 + y, 3 + y % 2, 1, '#62c97c'); } }
    r(0, G, W, H, '#57b85f'); r(0, G, W, 2, '#8add7c'); r(0, G + 9, W, 1, '#3f9a50'); r(0, G + 10, W, H, '#469f57');
    for (let i = 0; i < W; i += 7) { const y = G + 3 + (i * 5) % 13; r(i, y, 1, 2, '#2f8045'); r(i + 2, y + 1, 1, 1, '#2f8045'); if (i % 3 === 0) { r(i + 4, y, 2, 2, ['#fff', '#ffd84a', '#ff9ab0'][i % 5 % 3]); } }
  },
  tavern(c, W, H, G) {
    const r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); }; r(0, 0, W, H, '#8a5436');
    for (let x = 0; x < W; x += 11) { r(x, 0, 1, G, '#5f3424'); r(x + 1, 0, 1, G, '#a56a45'); } r(0, 8, W, 4, '#5f3424'); r(0, 8, W, 1, '#b87a4e');
    const m = W >> 1; r(m - 13, 16, 26, 24, '#4a2719'); r(m - 11, 18, 22, 20, '#33407f'); r(m - 1, 18, 2, 20, '#4a2719'); r(m - 11, 27, 22, 2, '#4a2719'); r(m + 4, 21, 3, 3, '#fff2b8'); r(m - 7, 32, 1, 1, '#fff');
    for (const x of [8, W - 38]) for (const y of [26, 42]) { r(x, y, 30, 2, '#4a2719'); for (let i = 0; i < 6; i++) { const h = 5 + (i * 7 + y) % 4; r(x + 2 + i * 5, y - h, 3, h, ['#e5484d', '#3f9a5c', '#ffc93c', '#49a7e0', '#b86ad6'][(i + y) % 5]); r(x + 2 + i * 5, y - h, 1, h, '#ffffff66'); } }
    for (const x of [m - 22, m + 20]) { r(x, 24, 2, 5, '#fff3cf'); r(x, 21, 2, 3, '#ffb02e'); r(x - 1, 29, 4, 1, '#ffc93c'); }
    r(0, G, W, H, '#b87a46'); for (let y = G; y < H; y += 6) { r(0, y, W, 1, '#8a5530'); for (let x = (y * 7) % 23; x < W; x += 26) r(x, y, 1, 6, '#8a5530'); }
  },
  castle(c, W, H, G) {
    const r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); }; r(0, 0, W, H, '#1f2560'); r(0, G - 34, W, 40, '#343a86'); for (let x = 0; x < W; x += 2) r(x, G - 35, 1, 1, '#343a86');
    for (let i = 0; i < 26; i++) r((i * 37) % W, (i * 23) % (G - 22), 1, 1, i % 4 ? '#c9d2ff' : '#fff');
    const mx = W * .4 | 0; r(mx, 9, 10, 12, '#fff1c4'); r(mx - 1, 11, 12, 8, '#fff1c4'); r(mx + 2, 12, 2, 2, '#e6d49a'); r(mx + 6, 15, 3, 2, '#e6d49a');
    for (const [x, w, h] of [[4, 16, 34], [20, 22, 22], [42, 13, 30], [W - 60, 14, 26], [W - 46, 24, 20], [W - 22, 18, 36]]) { r(x, G - h, w, h, '#171a4a'); for (let i = 0; i < w; i += 4) r(x + i, G - h - 3, 2, 3, '#171a4a'); for (let y = G - h + 6; y < G - 6; y += 9) r(x + (w >> 1) - 1, y, 2, 4, '#ffcf5a'); }
    r(0, G, W, H, '#6c6f9c'); r(0, G, W, 1, '#9a9dca'); for (let y = G + 6; y < H; y += 6) r(0, y, W, 1, '#4b4e7c'); for (let y = G, k = 0; y < H; y += 6, k++) for (let x = k % 2 * 7; x < W; x += 14) r(x, y, 1, 6, '#4b4e7c');
  },
  peaks(c, W, H, G) {
    const r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); }; ['#f2737f', '#f78d80', '#fba888', '#ffc599', '#ffdcae'].forEach((f, i) => { const y = i * (G / 5 | 0); r(0, y, W, H, f); for (let x = i % 2; i && x < W; x += 2) r(x, y - 1, 1, 1, f); });
    r(W * .42 | 0, 24, 13, 13, '#fff4cf'); r((W * .42 | 0) - 2, 27, 17, 7, '#fff4cf');
    for (const [x, h, w, f] of [[W * .16, 38, 1.1, '#9a5f9c'], [W * .72, 44, 1, '#9a5f9c'], [W * .45, 24, 1.3, '#7c4a8a'], [W * .98, 28, 1.2, '#7c4a8a']]) for (let y = 0; y < h; y++) { const k = Math.round(y * w * .8) + (y * 3 % 4 > 1 ? 1 : 0); r(Math.round(x) - k, G - h + y, 2 * k + 1, 1, f); if (y < h * .32 + (y * 5 % 3)) r(Math.round(x) - k, G - h + y, 2 * k + 1, 1, '#fff'); else r(Math.round(x) + (k >> 2), G - h + y, k - (k >> 2) + 1, 1, '#0000001f'); }
    r(0, G, W, H, '#f4f6ff'); for (let i = 0; i < W; i += 9) r(i, G + 4 + (i * 5) % 11, 4, 1, '#c9d3f2');
  },
};

/* Сцена: scale цілий, тож пікселі завжди рівні */
function paint(cv, o, t = 0) {
  const W = cv.width, H = cv.height, G = o.ground || H - GROUND, c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const bk = `G${o.bg}${W}x${H}x${G}`;
  if (!cache[bk]) { const b = document.createElement('canvas'); b.width = W; b.height = H; BG[o.bg](b.getContext('2d'), W, H, G); cache[bk] = b; }
  c.drawImage(cache[bk], 0, 0);
  const feet = G + 11, bob = Math.floor(t / 4) % 2, hit = o.hit ?? 0, sh = (x, w) => { c.fillStyle = '#1c103344'; c.fillRect(x + 2, feet - 1, w - 4, 3); c.fillRect(x, feet, w, 1); };
  const pair = !!o.boss, hx = pair ? Math.max(8, Math.round(W * .27) - 22) : Math.round(W / 2 - 23 + (o.pet ? 9 : 0)), lunge = hit > 3 ? 8 : hit > 1 ? 4 : 0;
  if (o.boss) {
    const b = boss(o.boss), bx = Math.min(W - 55, Math.round(W * .74) - 28) + (hit > 1 && hit < 5 ? hit % 2 * 3 : o.rage && t % 14 < 4 ? t % 2 : 0); sh(bx + 4, 48);
    c.drawImage(b, bx, feet - 44 + (hit ? 0 : 1 - bob));
    if (o.rage) { c.globalAlpha = .18 + .1 * (Math.floor(t / 5) % 2); c.drawImage(red(b), bx, feet - 44 + (hit ? 0 : 1 - bob)); c.globalAlpha = 1; }
    if (hit === 4) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .75; c.drawImage(white(b), bx, feet - 44); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  if (o.pet) { const px = pair ? hx - 10 : Math.max(0, hx - 23); sh(px + 3, 20); c.drawImage(pet(o.pet, o.mood === 'happy', o.petLook), px, feet - 22 - (hit > 2 ? 3 : 0)); }
  sh(hx + lunge + 13, 20); c.drawImage(hero(o.eq, o.look, o.mood, bob), hx + lunge, feet - 40);
  if (hit > 1) { c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const a = -1.1 + i * .14 - (5 - hit) * .25, x = Math.round(hx + lunge + 34 + 17 * Math.cos(a)), y = Math.round(feet - 20 + 17 * Math.sin(a)); c.fillRect(x, y, 2, i > 4 && i < 12 ? 3 : 1); } }
}
const chest = open => get('C' + open, () => ({ p: { h: '#a5673a', d: '#7a4a2b', y: '#ffc93c', k: '!#2a0f2e', g: '!#ffe27a', w: '!#ffffff' }, f: (q, disc) => {
  if (open) { q(3, 3, 26, 9, 'd'); q(3, 3, 26, 2, 'y'); q(3, 3, 3, 9, 'y'); q(26, 3, 3, 9, 'y'); q(4, 12, 24, 5, 'k'); for (let i = 0; i < 6; i++) disc(7 + i * 4, 13 - i % 2, 2, 'y'); q(9, 11, 1, 2, 'w'); q(21, 11, 1, 2, 'w'); } else { q(4, 6, 24, 3, 'h'); q(3, 8, 26, 7, 'h'); q(3, 14, 26, 1, 'd'); q(7, 6, 3, 9, 'y'); q(22, 6, 3, 9, 'y'); }
  q(3, 16, 26, 12, 'h'); q(3, 21, 26, 1, 'd'); q(3, 16, 26, 2, 'y'); q(7, 16, 3, 12, 'y'); q(22, 16, 3, 12, 'y'); q(3, 26, 26, 2, 'y'); if (!open) { q(13, 12, 6, 8, 'y'); q(15, 15, 2, 3, 'k'); }
} }), 32, 30);
const red = s => white(s, 'red', '#ff2020');
const white = (s, key = 'white', color = '#fff') => s[key] ??= (() => { const b = document.createElement('canvas'); b.width = s.width; b.height = s.height; const c = b.getContext('2d'); c.drawImage(s, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, 99, 99); return b; })();

/* Річ окремо для плитки: обрізати по краях */
function icon(cv, slot, id, look = {}) {
  let s;
  if (slot === 'bg') { cv.width = 60; cv.height = 40; const c = cv.getContext('2d'), b = document.createElement('canvas'); b.width = 120; b.height = 80; BG[id](b.getContext('2d'), 120, 80, 62); c.drawImage(b, 30, 24, 60, 40, 0, 0, 60, 40); return; }
  if (slot === 'chest') s = chest(id);
  else if (slot === 'boss') s = boss(id);
  else if (slot === 'pet') s = pet(id, false, look);
  else if (slot === 'body') s = get('ib' + id + look.sex, () => ({ p: BODY[id].p, d: [[14, 25, cut(id, look.sex).replace(/s/g, '.')]] }));
  else if (slot === 'cape') s = get('cb' + id, () => CAPES[id].back);
  else s = get({ head: 'hat', arm: 'a', shield: 's' }[slot] + id, () => ({ head: HATS, arm: ARMS, shield: SHIELD })[slot][id]);
  const { data } = s.getContext('2d').getImageData(0, 0, s.width, s.height); let a = 99, b = 99, e = 0, f = 0;
  for (let y = 0; y < s.height; y++) for (let x = 0; x < (slot === 'cape' && CAPES[id].pair ? 17 : s.width); x++) if (data[(y * s.width + x) * 4 + 3]) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); }
  cv.width = e - a + 1; cv.height = f - b + 1; cv.getContext('2d').drawImage(s, -a, -b); // крила: на плитці одне, щоб було більше
}

/* Однотонні значки 9×9 */
const bits = s => { const rows = s.trim().split(/\s+/), w = Math.max(...rows.map(r => r.length)); return `<svg class="ic" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${rows.map((r, y) => [...r].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };
const IC = Object.fromEntries(Object.entries({
  bell: '....#.... ..#####.. .#######. .#######. .#######. .#######. ######### ......... ...###...',
  health: '.##...##. ####.#### ######### ######### ######### .#######. ..#####.. ...###... ....#....',
  power: '......... .##...##. .##...##. ###...### ######### ###...### .##...##. .##...##. .........',
  mind: '......... ####.#### #..###..# #.#.#.#.# #...#...# #.#.#.#.# ###.#.### ..#####.. .........',
  order: '#.#######. ......... ......... #.####### ......... ......... #.#######',
  social: '.#######. ######### #.##.##.# ######### ######### .#######. ..##..... .##...... .#.......',
  money: '..#####.. .##...##. ##..#..## #..###..# #..#.#..# #..###..# ##..#..## .##...##. ..#####..',
  code: '......... ..#...#.. .#..#..#. #...#...# #...#...# #..#....# .#.#...#. ..#...#.. .........',
  design: '......##. .....#### ....###.# ...###.#. ..###.#.. .###.#... #.##..... ##....... ###......',
  ai: '..#.#.#.. ######### .#.....#. ##.###.## .#.###.#. ##.###.## .#.....#. ######### ..#.#.#..',
  video: '......... #########. #.#.#.#.# ######### #...#...# #...##..# #...#...# ######### .........',
  draw: '.......## ......### .....###. ....###.. ..####... .####.... #####.... ####..... .##......',
  music: '...###### ...###### ...#....# ...#....# ...#....# ...#....# .###..### ####.#### .##...##.',
  photo: '......... ..####... ######### ##.....## ##.###.## ##.###.## ##.....## ######### .........',
  write: '#######.. #.....##. #.###..#. #......#. #.####.#. #......#. #.####.#. #......#. ########.',
  run: '......... ####..... #..##.... #...###.. #.....### ######### #.#.#.### .######## .........',
  yoga: '...###... ...###... ....#.... .#######. #..###..# ...###... ..#####.. ####.#### .........',
  swim: '......##. ..##..##. .####.... ...####.. ......... ##..##..# .##..##.. ......... ##..##..#',
  dance: '....##... ....##... #..###... .#####.## ...##.##. ...##.... ..#..##.. .#....#.. ##....##.',
  cook: '..#...#.. ...#...#. ..#...#.. ......... ######### .#######. .#######. .#######. ..#####..',
  drive: '..#####.. .##...##. ##.....## #...#...# ######### #..###..# ##..#..## .##.#.##. ..#####..',
  garden: '.##....## ####..### .####.### ..###.##. ....###.. ....#.... ....#.... .#######. ..#####..',
  speak: '...###... ...###... ...###... .#.###.#. .#.###.#. .##...##. ..#####.. ....#.... ..#####..',
  check: '.......## ......### #....###. ##..###.. #####.... .###..... ..#......',
  plus: '...### ...### ######### ######### ######### ...### ...###', more: '## ## .. ## ## .. ## ##',
  chat: '.#######. ######### #.......# ######### #.....### ######### .#######. .##...... .#.......', back: '...##.... ..##..... .##...... ######### ######### .##...... ..##..... ...##....',
  gear: '...###... .#.###.#. .#######. ###...### ###...### ###...### .#######. .#.###.#. ...###...', dice: '######### #.......# #.#...#.# #.......# #...#...# #.......# #.#...#.# #.......# #########',
  undo: '...#..... ..##..... .######.. ..##...#. ...#....# ........# .......#. ..#####..', cross: '##...## ###.### .#####. ..###.. .#####. ###.### ##...##',
  share: '....#.... ...###... ..#####.. ....#.... .##.#.##. .#..#..#. .#.....#. .#.....#. .#######.',
  lock: '..###.. .#...#. .#...#. ####### ###.### ###.### #######',
  cup: '.#######. ######### #.#####.# #.#####.# .#######. ...###... ....#.... ...###... ..#####..',
  quest: '.#######. .#.....#. .#.###.#. .#.....#. .#.###.#. .#.....#. .#######.', skills: '.......## .......## ....##.## ....##.## .##.##.## .##.##.## .##.##.##',
  hero: '..#####.. .#######. ######### ######### #...#...# #...#...# ##.....## ##.....##', podium: '....#.... ...###... ....#.... ...###... ...###... ######... ######... ######### #########', card: '.######. .#....#. .#.##.#. .#.##.#. .#....#. .#.##.#. .######.',
  head: '..#####.. .#######. ######### ######### ##..#..## ##..#..## ##.....##', body: '.##...##. ######### ######### .#.###.#. ...###... ...###... ...###...', arm: '.......## ......##. .....##.. #...##... .###.... ..##..... .#..#.... #........', shield: '######### ####.#### ####.#### #.......# ####.#### .###.###. ..##.##.. ...###... ....#....', cape: '...###... .#######. .#######. .#######. ######### ######### #########', pet: '.##.##... .##.##.## ##.....## ##.###... ..#####.. .#######. .#######. ..##.##..', bg: '......... ......##. ......##. ...#..... ..###..#. .######## ######### ######### .........',
}).map(([k, v]) => [k, bits(v)]));
const COIN = '<svg class="ic" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="#a8650a" d="M2 0h5v1h1v1h1v5h-1v1h-1v1h-5v-1h-1v-1h-1v-5h1v-1h1z"/><path fill="#ffc93c" d="M2 1h5v1h1v5h-1v1h-5v-1h-1v-5h1z"/><path fill="#fff3b0" d="M2 1h4v1h-4zM1 2h1v3h-1z"/><path fill="#d18a12" d="M4 3h1v3h-1z"/></svg>';
const SNOW = '<svg class="ic" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="#3a9fe6" d="M4 0h1v9h-1zM0 4h9v1h-9zM1 1h1v1h-1zM7 1h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1zM2 2h1v1h-1zM6 2h1v1h-1zM2 6h1v1h-1zM6 6h1v1h-1zM3 3h3v3h-3z"/><path fill="#c9ecff" d="M4 3h1v3h-1zM3 4h3v1h-3z"/></svg>';
const FLAME = '<svg class="ic" viewBox="0 0 9 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#f2542d" d="M4 0h1v1h1v2h1v-1h1v2h1v4h-1v1h-1v1h-5v-1h-1v-1h-1v-3h1v-2h1v1h1v-3h1z"/><path fill="#ffc93c" d="M4 4h1v1h1v1h1v3h-1v1h-3v-1h-1v-2h1v-1h1z"/></svg>';
