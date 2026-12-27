// Друга колекція: речі, улюбленці, прикраси для них і місця. Доповнює pixel.js, ціни лежать в app.js.
let CROWN, LOOK;
{
  // Рядки різної ширини, вирівняні по центру cx
  const blob = (q, y, ws, c, cx = 11) => ws.forEach((w, i) => q(cx - (w >> 1), y + i, w, 1, c));
  const flip = r => r.trim().split(/\s+/).map(s => [...s].reverse().join('')).join(' ');
  // Держак по діагоналі від руки, як у посоха
  const pole = (q, from, to, c) => { for (let i = from; i < to; i++) q(29 + (i >> 1), 33 - i, 2, 1, c); };

  /* Голова */
  Object.assign(HATS, {
    straw: { cut: 12, p: { s: '#e8c063', r: '#d8443c' }, f: q => { blob(q, 5, [8, 12, 14, 14, 14], 's', 22); blob(q, 10, [16, 16], 'r', 22); blob(q, 12, [26, 30, 24], 's', 22); } },
    cat: { p: { k: '#463a6b', p: '!#ff9fc0' }, f: q => { for (const x of [16, 28]) { blob(q, 2, [2, 2, 4, 4, 6, 6, 8, 8], 'k', x); blob(q, 5, [2, 2, 4, 4], 'p', x); } } },
    phones: { p: { k: '#39335c', r: '#ff5d73', w: '!#ffd3da' }, f: q => { q(16, 5, 12, 2, 'k'); q(13, 6, 4, 2, 'k'); q(27, 6, 4, 2, 'k'); q(11, 8, 3, 7, 'k'); q(30, 8, 3, 7, 'k'); q(9, 14, 5, 8, 'r'); q(30, 14, 5, 8, 'r'); q(10, 16, 1, 4, 'w'); q(33, 16, 1, 4, 'w'); } },
    pirate: { cut: 13, p: { k: '#2f2a4a', y: '#ffc93c', w: '!#ffffff', e: '!#2f2a4a' }, f: q => { blob(q, 2, [6, 12, 16, 20, 22, 24, 26, 28, 30], 'k', 22); blob(q, 11, [32, 30], 'y', 22); blob(q, 13, [18], 'k', 22); q(20, 4, 4, 3, 'w'); q(21, 7, 2, 1, 'w'); q(20, 5, 1, 1, 'e'); q(23, 5, 1, 1, 'e'); q(18, 8, 2, 1, 'w'); q(24, 8, 2, 1, 'w'); q(20, 9, 4, 1, 'w'); } },
    viking: { cut: 13, p: { m: '#aab6cf', y: '#ffc93c', w: '#fff1d6', n: '#7e89a8' }, d: [[4, 0, `.ww..... ww...... www..... www..... .www.... .wwwww.. ..wwwwww ....wwww`], [32, 0, flip(`.ww..... ww...... www..... www..... .www.... .wwwww.. ..wwwwww ....wwww`)]], f: q => { blob(q, 4, [8, 12, 14, 16, 18, 18, 18], 'm', 22); q(21, 4, 2, 8, 'n'); blob(q, 11, [20, 20], 'y', 22); q(21, 13, 2, 4, 'y'); } },
    astro: { p: { m: '#eef1fa', r: '#ff5d4a', w: '!#ffffff', b: '!#bfe9ff' }, f: q => {
      for (let y = 2; y < 28; y++) for (let x = 7; x < 37; x++) { const o = ((x - 21.5) / 13) ** 2 + ((y - 15) / 12) ** 2, i = ((x - 21.5) / 10.6) ** 2 + ((y - 15) / 9.8) ** 2; if (o <= 1 && i > 1) q(x, y, 1, 1, 'm'); }
      q(6, 12, 3, 7, 'r'); q(35, 12, 3, 7, 'r'); q(13, 9, 1, 4, 'w'); q(14, 7, 1, 2, 'w'); q(15, 6, 2, 1, 'w'); q(29, 20, 1, 2, 'b'); } },
    halo: { p: { y: '!#ffd94a', w: '!#fff6c9' }, f: q => { q(16, 1, 12, 1, 'w'); q(13, 2, 4, 1, 'y'); q(27, 2, 4, 1, 'y'); q(12, 3, 2, 1, 'y'); q(30, 3, 2, 1, 'y'); q(13, 4, 4, 1, 'y'); q(27, 4, 4, 1, 'y'); q(16, 5, 12, 1, 'y'); } },
    blaze: { cut: 11, p: { r: '!#f2402d', o: '!#ff8a1f', y: '!#ffe27a' }, f: q => { [5, 7, 6, 9, 11, 9, 8, 10, 12, 12, 10, 8, 9, 11, 9, 6, 7, 5].forEach((h, i) => { q(13 + i, 13 - h, 1, h, 'r'); if (h > 5) q(13 + i, 15 - h, 1, h - 2, 'o'); if (h > 7) q(13 + i, 18 - h, 1, h - 5, 'y'); }); q(13, 12, 18, 2, 'y'); } },
  });

  /* Одяг */
  Object.assign(BODY, {
    stripes: { p: { t: '#fbf8f2', r: '#e0564a', p: '#3f5f9e', o: '#6b4028' }, r: `.....tttttt..... ..rrrrrrrrrrrr.. .tttttttttttttt. .rr.rrrrrrrr.rr. .tt.tttttttt.tt. .ss.rrrrrrrr.ss. .ss.tttttttt.ss. .ss.rrrrrrrr.ss. .ss.pppppppp.ss. ....pppppppp.... ....pppppppp.... ....ppp..ppp.... ....ppp..ppp.... ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...` },
    hoodie: { p: { h: '#2fa88f', j: '#1f7d6b', w: '!#ffffff', p: '#454068', o: '#f1ecfa' }, r: `....hhhhhhhh.... ..hhhjjjjjjhhh.. .hhhhhwjjwhhhhh. .hh.hhwhhwhh.hh. .hh.hhhhhhhh.hh. .hh.hhhhhhhh.hh. .hh.hjjjjjjh.hh. .jj.hjjjjjjh.jj. .ss.jjjjjjjj.ss. ....pppppppp.... ....pppppppp.... ....ppp..ppp.... ....ppp..ppp.... ....ooo..ooo.... ...oooo..oooo... ...oooo..oooo...` },
    kimono: { p: { k: '#c2334d', w: '#fbf3f0', b: '#2f2a4a', y: '!#ffcf40', f: '!#ffc2d4', o: '#6b4028' }, r: `.....wkkkkw..... ..kkkkwkkwkkkk.. .kkkkkkwwkkkkkk. .kk.kkkwkkkk.kk. kkkkkkkwkkkfkkkk kfkkbbbbbbbbkkfk kkk.bbbyybbb.kkk www.bbbbbbbb.www .ss.kkkwkkkk.ss. ....kfkwkkkk.... ....kkkwkkkk.... ...kkkkwkkfkk... ...kfkkwkkkkk... ...wwwwwwwwww... ....ooo..ooo.... ...oooo..oooo...` },
    pirate: { p: { c: '#7b2f8f', w: '#fbf8f2', y: '!#ffcf40', p: '#5a5470', b: '#3a2a35' }, r: `.....wwwwww..... ..cccywwwwyccc.. .ccccywwwwycccc. .cc.cywwwwyc.cc. .cc.cywwwwyc.cc. .cc.cywwwwyc.cc. .yy.bbbyybbb.yy. .ss.cywwwwyc.ss. .ss.cyppppyc.ss. ...ccyppppycc... ...ccyppppycc... ...yypp..ppyy... ....bbb..bbb.... ....bbb..bbb.... ...bbbb..bbbb... ...bbbb..bbbb...` },
    space: { p: { m: '#eef1fa', g: '#8b94b5', r: '#ff5d4a', b: '!#49c7f2', k: '!#39d98a' }, r: `....gggggggg.... ..mmmmmmmmmmmm.. .mmmmmmmmmmmmmm. mmm.mmmmmmmm.mmm mmm.mggggggm.mmm rrr.mgkgbbgm.rrr mmm.mggggggm.mmm .mm.mmmmmmmm.mm. .ss.rrrrrrrr.ss. ....mmmmmmmm.... ...mmmmmmmmmm... ...mmmm..mmmm... ...rrrr..rrrr... ...mmmm..mmmm... ...gggg..gggg... ...gggg..gggg...` },
    drake: { p: { d: '#1f8a6d', e: '#36b98f', y: '#ffc93c', r: '!#ff4d5e' }, r: `.....yyyyyy..... yddddddrrddddddy yydddedrrdedddyy .yd.dedeeded.dy. .dd.ededdede.dd. .ed.dedeeded.de. .yy.ededdede.yy. .ss.yyyrryyy.ss. .ss.dedeeded.ss. ...ydedddddey... ...yddd..dddy... ....ddd..ddd.... ....yyy..yyy.... ....ddd..ddd.... ...dddd..dddd... ...yyyy..yyyy...` },
  });

  /* Зброя */
  Object.assign(ARMS, {
    pan: { p: { h: '#8a5530', k: '#3f3a56', n: '#6d6789', w: '!#ffffff', y: '!#ffc93c' }, f: (q, disc) => { pole(q, -2, 12, 'h'); disc(37, 16, 6, 'k'); disc(37, 16, 4, 'n'); q(35, 14, 5, 4, 'w'); q(36, 13, 3, 6, 'w'); q(34, 15, 7, 2, 'w'); q(36, 15, 3, 2, 'y'); } },
    axe: { p: { h: '#8a5530', m: '#cfd9ee', y: '#ffc93c' }, d: [[31, 9, `mmm.. mmmm. mmmmm mmmmm mmmmm mmmm. mmm..`], [40, 9, `..mmm .mmmm mmmmm mmmmm mmmmm .mmmm ..mmm`]], f: q => { pole(q, -6, 24, 'h'); q(35, 11, 6, 3, 'y'); } },
    wand: { p: { h: '#7446c9', y: '#ffd23f', w: '!#fff6c9', p: '!#ff9fc0' }, d: [[31, 8, `....yy.... ....yy.... ...yyyy... yyyyyyyyyy .yyyyyyyy. ..yyyyyy.. ..yyyyyy.. .yyy..yyy. .yy....yy.`]], f: q => { pole(q, -2, 16, 'h'); q(35, 11, 1, 2, 'w'); q(43, 6, 1, 3, 'p'); q(42, 7, 3, 1, 'p'); q(29, 15, 1, 3, 'p'); q(28, 16, 3, 1, 'p'); } },
    trident: { p: { h: '#2f63b8', g: '#ffc93c' }, d: [[32, 5, `.....g..... ....ggg.... g...ggg...g gg..ggg..gg gg..ggg..gg gg..ggg..gg gg..ggg..gg ggggggggggg .ggggggggg. ....ggg....`]], f: q => pole(q, -7, 19, 'h') },
    ice: { p: { a: '!#ffffff', b: '!#a8ecff', c: '!#4aa9e0', g: '#2f63b8', h: '#1f3f7a', s: '!#d8f8ff' }, f: q => { blade(q, 'a', 'b', 'c', 5, 25); for (const i of [9, 14, 19]) { const x = 29 + (i >> 1), y = 33 - i; q(x - 2, y - 2, 2, 2, 's'); q(x + 3, y - 1, 2, 2, 'c'); } hilt(q, 'g', 'h'); } },
    laser: { p: { a: '!#ffffff', b: '!#c9fff4', c: '!#5ff2c8', g: '#8b94b5', h: '#39335c', r: '!#1fb58d' }, f: q => { for (let i = 6; i < 26; i++) q(28 + (i >> 1), 33 - i, 5, 1, 'r'); blade(q, 'a', 'b', 'c', 5, 24); q(28, 33, 2, 3, 'h'); q(29, 28, 3, 5, 'h'); q(28, 27, 5, 2, 'g'); q(30, 30, 1, 1, 'c'); } },
  });

  /* Друга рука */
  Object.assign(SHIELD, {
    lantern: { p: { k: '#5a3a2a', y: '!#ffe27a', o: '!#ffb02e', w: '!#ffffff' }, d: [[7, 23, `....kk.... ...k..k... ...k..k... ..kkkkkk.. .kkkkkkkk. .kyyyyyyk. .kyyooyyk. .kyowwoyk. .kyowwoyk. .kyyooyyk. .kyyyyyyk. .kkkkkkkk. ..kkkkkk..`]] },
    pizza: { p: { c: '#ffd25e', o: '#c9803a', r: '!#d8443c', g: '!#4f9a3c' }, f: q => { q(4, 25, 16, 3, 'o'); for (let i = 0; i < 12; i++) q(5 + Math.ceil(i / 2), 28 + i, 14 - i, 1, 'c'); q(7, 29, 3, 2, 'r'); q(13, 30, 3, 2, 'r'); q(10, 34, 3, 2, 'r'); q(11, 29, 1, 1, 'g'); q(8, 33, 1, 1, 'g'); q(14, 34, 1, 1, 'g'); } },
    sun: { p: { y: '#ffc93c', o: '#ff8a1f', w: '!#fff3b0', k: '!#a8500a' }, f: (q, disc) => { for (const [x, y, w, h] of [[11, 22, 3, 21], [2, 31, 21, 3], [5, 25, 3, 3], [17, 25, 3, 3], [5, 37, 3, 3], [17, 37, 3, 3]]) q(x, y, w, h, 'o'); disc(12, 32, 6, 'y'); q(9, 30, 2, 2, 'k'); q(14, 30, 2, 2, 'k'); q(9, 34, 1, 1, 'k'); q(10, 35, 5, 1, 'k'); q(15, 34, 1, 1, 'k'); q(9, 27, 3, 1, 'w'); } },
    orb: { p: { v: '#6a4fd6', b: '!#49c7f2', w: '!#ffffff', p: '!#e58cff', y: '#ffc93c' }, f: (q, disc) => { disc(12, 31, 6, 'v'); q(8, 32, 6, 2, 'p'); q(11, 30, 5, 2, 'b'); q(13, 34, 3, 1, 'p'); q(9, 27, 3, 1, 'w'); q(8, 28, 1, 2, 'w'); q(15, 28, 1, 1, 'w'); q(8, 38, 9, 2, 'y'); q(6, 40, 13, 2, 'y'); } },
  });

  /* Спина */
  const wings = (y, rows, p) => ({ pair: 1, back: { p, d: [[1, y, rows], [30, y, flip(rows)]] }, front: { p: {}, d: [] } });
  Object.assign(CAPES, {
    green: cape('#3f8f4f'),
    pack: { back: { p: { b: '#b9713a', d: '#8a4f26', r: '#3f8f6a', y: '!#ffcf40' }, f: q => { q(12, 20, 20, 5, 'r'); q(10, 24, 24, 14, 'b'); q(8, 29, 3, 8, 'd'); q(33, 29, 3, 8, 'd'); q(10, 30, 24, 1, 'd'); q(12, 31, 2, 2, 'y'); q(30, 31, 2, 2, 'y'); } }, front: { p: { d: '#8a4f26' }, f: q => { q(17, 25, 2, 8, 'd'); q(25, 25, 2, 8, 'd'); } } },
    fly: wings(15, `..kkkk........ .kooookk...... kooyyoookk.... kooyyyooookk.. koooyyoooookk. .koooooooookkk ..kkooooookkkk ....kkkkkkkkkk ...kbbbbbkkkk. ..kbbwbbbbkk.. ..kbwwbbbkk... ..kbbbbbkk.... ...kbbbkk..... ....kkk.......`, { k: '#3a2a6b', o: '#ff8a3d', y: '!#ffe27a', b: '#49a7f2', w: '!#d8f4ff' }),
    angel: wings(12, `.ww........... wwww.......... wwwwww........ .wwwwwww...... wwwwwwwwww.... .wwwwwwwwwww.. .llwwwwwwwwwww ..wwwwwwwwwwww ..llwwwwwwwwww ...wwwwwwwwwww ....llwwwwwwww ......wwwwwwww ........llwwww ..........wwww`, { w: '#f7f9ff', l: '#c3d2f7' }),
    drake: wings(10, `..k........... .kkk.......... .kmkkk........ kkmmmkkk...... kmmmmmmkkkk... kmmkmmmmmmkkk. kmmkmmmmmmmkkk kmmkmmmkmmmmkk km.kmmmkmmmmkk k..kmm.kmmmkkk ...km..kmmm.kk ...k...kmm.... .......km..... .......k......`, { k: '#6b1f3a', m: '#e0503f' }),
  });

  /* Улюбленці. Очі всюди близько x=5 і x=14, щоб окуляри пасували кожному. */
  const eyes = (q, h, y, big = 2) => { for (const x of [5, 14]) if (h) { q(x - 1, y + 1, 1, 1, 'K'); q(x, y, 2, 1, 'K'); q(x + 2, y + 1, 1, 1, 'K'); } else { q(x, y, 2, big, 'K'); q(x, y, 1, 1, 'E'); } };
  const more = (base, fn) => ({ ...base, f: (q, disc) => { base.f(q, disc); fn(q, disc); } });
  Object.assign(PETS, {
    kitten: h => more(beast({ ...(h ? { E: '!#2b1a3d' } : {}), g: '#8389a8', q: '#8389a8', k: '#8389a8', w: '#f7f4ff', f: '#f7f4ff', K: '!#1f8a55', i: '#ff9fb5', s: '#5a5f80' }, [1, 1, `..g..............g.. .ggg............ggg. .giggg........gggig. ggiiggg......gggiigg ggiigggg....ggggiigg`], [[19, 8, `...gg. ...ggg ....gg ....gg ...ggg ..ggg. .ggg.. ggg...`]], h), q => { q(8, 6, 1, 3, 's'); q(10, 6, 2, 4, 's'); q(13, 6, 1, 3, 's'); }),
    pup: h => more(beast({ ...(h ? { E: '!#2b1a3d' } : {}), g: '#f0bf80', q: '#f0bf80', k: '#f0bf80', w: '#fff6e8', f: '#fff6e8', e: '#8a4f2c', r: '!#ff6d84' }, [5, 4, `...gggggg... .gggggggggg.`], [[20, 9, `..gg. ..ggg ...gg ..ggg .ggg. ggg..`]], h), q => { q(1, 5, 4, 2, 'e'); q(0, 7, 3, 7, 'e'); q(0, 14, 2, 2, 'e'); q(17, 5, 4, 2, 'e'); q(19, 7, 3, 7, 'e'); q(20, 14, 2, 2, 'e'); q(13, 8, 4, 2, 'e'); if (h) q(10, 16, 2, 2, 'r'); }),
    frog: h => ({ p: { ...RAW, g: '#5cbf4a', w: '#e6f7b8', K: '!#1c2b16', m: '!#2f7a2a', c: '!#ff9fb0' }, f: (q, disc) => { blob(q, 9, [16, 20, 22, 22, 22, 22, 20, 18, 18, 18, 18, 16], 'g'); disc(5, 8, 3, 'g'); disc(15, 8, 3, 'g'); blob(q, 16, [10, 12, 12, 12, 10], 'w'); q(0, 20, 6, 2, 'g'); q(16, 20, 6, 2, 'g'); if (!h) { q(4, 6, 4, 4, 'E'); q(13, 6, 4, 4, 'E'); q(5, 7, 2, 3, 'K'); q(14, 7, 2, 3, 'K'); } else eyes(q, 1, 7); q(5, 13, 1, 1, 'm'); q(6, 14, 10, 1, 'm'); q(16, 13, 1, 1, 'm'); q(1, 12, 3, 2, 'c'); q(18, 12, 3, 2, 'c'); } }),
    owl: h => ({ p: { ...RAW, g: '#8a5a3c', w: '#fff1dc', y: '#ffb02e', d: '#5e3a28', b: '#d9a878' }, f: (q, disc) => { q(1, 3, 4, 4, 'g'); q(17, 3, 4, 4, 'g'); blob(q, 5, [14, 18, 20, 20, 20, 20, 20, 20, 20, 18, 18, 18, 18, 16, 14], 'g'); disc(6, 10, 4, 'w'); disc(15, 10, 4, 'w'); blob(q, 15, [8, 10, 10, 8], 'b'); q(9, 16, 1, 1, 'd'); q(12, 16, 1, 1, 'd'); q(8, 18, 1, 1, 'd'); q(11, 18, 1, 1, 'd'); q(1, 12, 3, 7, 'd'); q(18, 12, 3, 7, 'd'); q(6, 20, 4, 2, 'y'); q(12, 20, 4, 2, 'y'); q(10, 11, 2, 3, 'y'); if (h) eyes(q, 1, 10); else { for (const x of [5, 14]) { q(x, 9, 3, 3, 'K'); q(x, 9, 1, 1, 'E'); } } } }),
    raccoon: h => beast({ g: '#8f8ba3', k: '#3b3550', q: '#3b3550', w: '#f4f0fc', f: '#3b3550', E: h ? '!#ffffff' : '!#ffffff' }, [1, 2, `.ggg............ggg. ggkgg..........ggkgg gkkkgg........ggkkkg gggggggggggggggggggg`], [[18, 6, `....gg. ...gggg ..kkkkk ..ggggg .kkkkk. .ggggg. .kkkk.. .gggg.. .kkk... .gg....`]], h),
    penguin: h => ({ p: { ...RAW, g: '#34406b', w: '#ffffff', y: '#ff9a2e', c: '!#ffb3c4' }, f: (q, disc) => { blob(q, 4, [8, 12, 16, 18, 18, 18, 18, 18, 18, 18, 20, 20, 20, 20, 18, 16, 12], 'g'); disc(7, 10, 3, 'w'); disc(14, 10, 3, 'w'); q(8, 10, 6, 4, 'w'); blob(q, 14, [12, 14, 14, 14, 12, 10], 'w'); q(0, 12, 3, 7, 'g'); q(19, 12, 3, 7, 'g'); q(5, 20, 5, 2, 'y'); q(12, 20, 5, 2, 'y'); eyes(q, h, 9, 3); q(9, 12, 4, 1, 'y'); q(10, 13, 2, 1, 'y'); q(4, 13, 2, 1, 'c'); q(16, 13, 2, 1, 'c'); } }),
    ghost: h => ({ p: { ...RAW, g: '#e4dcfb', K: '!#3a2a6b', c: '!#ffb3d9', m: '!#3a2a6b' }, f: q => { blob(q, 3, [8, 12, 14, 16, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18], 'g'); q(0, 12, 3, 3, 'g'); q(19, 10, 3, 3, 'g'); for (const [x, k] of [[2, 3], [8, 2], [14, 3]]) q(x, 18, 4, k, 'g'); q(18, 18, 2, 4, 'g'); q(20, 20, 3, 2, 'g'); if (h) eyes(q, 1, 9); else for (const x of [5, 14]) { q(x, 8, 2, 4, 'K'); q(x, 8, 1, 1, 'E'); } q(3, 12, 2, 1, 'c'); q(17, 12, 2, 1, 'c'); q(9, 12, 4, h ? 1 : 2, 'm'); q(10, 13, 2, 1, 'm'); } }),
    robot: h => ({ p: { ...RAW, g: '#a9b8d9', d: '#5d6a94', k: '!#1f2747', L: '!#5ff2e6', r: '#ff5d73', y: '!#ffcf40' }, f: q => { q(10, 1, 2, 4, 'd'); q(9, 0, 4, 2, 'r'); q(3, 4, 16, 12, 'g'); q(1, 7, 2, 5, 'd'); q(19, 7, 2, 5, 'd'); q(4, 6, 14, 8, 'k'); if (h) for (const x of [5, 14]) { q(x - 1 + (x < 9), 10, 1, 1, 'L'); q(x + (x < 9), 9, 1, 1, 'L'); q(x + 1 + (x < 9), 10, 1, 1, 'L'); } else { q(6, 8, 2, 3, 'L'); q(14, 8, 2, 3, 'L'); } q(9, 12, 4, 1, 'L'); q(6, 16, 10, 5, 'g'); q(3, 16, 2, 4, 'd'); q(17, 16, 2, 4, 'd'); q(9, 17, 2, 2, 'r'); q(12, 17, 2, 2, 'y'); q(5, 21, 5, 2, 'd'); q(12, 21, 5, 2, 'd'); } }),
    unicorn: h => more(beast({ ...(h ? { E: '!#4a2a7a' } : {}), g: '#fbf2ff', q: '#fbf2ff', k: '#fbf2ff', w: '#ffffff', n: '!#e58cb8', f: '#c79af0', K: '!#5a2fb0', y: '#ffc93c', a: '#ff8fc0', b: '#8fb8ff', c: '#ffd86b' }, [1, 2, `.gg..............gg. .ggg............ggg. .gggg..........gggg. ..gggggggggggggggg..`], [[19, 9, `..aaa. .aaaab .aabbb .abbbc aabbcc abbcc. .bcc.. .cc...`]], h), q => { q(10, 0, 2, 2, 'y'); q(9, 2, 4, 3, 'y'); q(9, 3, 1, 1, 'a'); q(4, 5, 5, 2, 'a'); q(3, 6, 3, 3, 'a'); q(8, 6, 3, 2, 'b'); q(12, 5, 4, 2, 'c'); q(2, 8, 2, 3, 'b'); }),
    phoenix: h => ({ p: { ...RAW, g: '#f2542d', o: '#ff9a2e', y: '#ffd84a', w: '#fff0b8', K: '!#4a1030' }, d: [[18, 5, `.....yy ....yoo ...yoog ..yoogg .yooggg yoogggo .oogggo ..oggoo ...ooo. ....oo.`]], f: (q, disc) => { q(10, 0, 2, 7, 'y'); q(7, 2, 2, 5, 'o'); q(13, 1, 2, 6, 'o'); q(5, 4, 2, 3, 'g'); q(16, 4, 1, 3, 'g'); blob(q, 6, [12, 16, 18, 18, 18, 18, 18, 18, 18, 16, 16, 14, 12, 10], 'g'); disc(6, 11, 3, 'w'); disc(15, 11, 3, 'w'); blob(q, 15, [8, 10, 8, 6], 'y'); q(0, 12, 3, 5, 'o'); q(0, 16, 2, 3, 'y'); q(9, 12, 4, 2, 'y'); q(10, 14, 2, 1, 'y'); eyes(q, h, 10, 3); q(6, 20, 4, 2, 'o'); q(12, 20, 4, 2, 'o'); q(18, 18, 4, 3, 'o'); q(21, 19, 3, 3, 'y'); } }),
  });
  const dark = c => mix(c, '#1c1033', .45), pale = c => mix(c, '#ffffff', .6);
  Object.assign(TINT, {
    kitten: c => ({ g: c, k: c, q: c, s: dark(c) }), pup: c => ({ g: c, k: c, q: c, e: dark(c) }), frog: c => ({ g: c, w: pale(c), m: '!' + dark(c) }), owl: c => ({ g: c, d: dark(c), b: pale(c) }),
    raccoon: c => ({ g: c }), penguin: c => ({ g: c }), ghost: c => ({ g: mix(c, '#ffffff', .45) }), robot: c => ({ g: c, d: dark(c) }), unicorn: c => ({ a: c, b: pale(c), f: c }), phoenix: c => ({ g: c, o: mix(c, '#ffd84a', .45), y: mix(c, '#fff0b8', .7) }),
  });
  // NECK: де нашийник, TOP: де бантик, CROWN: верх голови, LOOK: рядок очей
  Object.assign(NECK, { kitten: 17, pup: 17, frog: 16, owl: 15, raccoon: 17, penguin: 15, ghost: 15, robot: 15, unicorn: 17, phoenix: 16 });
  Object.assign(TOP, { kitten: 4, pup: 3, frog: 7, owl: 3, raccoon: 4, penguin: 3, ghost: 2, robot: 2, unicorn: 4, phoenix: 4 });
  CROWN = { chin: 9, fox: 6, slime: 9, dragon: 6, kitten: 6, pup: 5, frog: 9, owl: 6, raccoon: 6, penguin: 5, ghost: 4, robot: 4, unicorn: 6, phoenix: 7 };
  LOOK = { chin: 11, fox: 11, slime: 15, dragon: 11, kitten: 11, pup: 11, frog: 8, owl: 10, raccoon: 11, penguin: 10, ghost: 9, robot: 9, unicorn: 11, phoenix: 11 };
  Object.assign(TREAT, {
    bell: id => ({ p: { b: '#2f86e0', y: '#ffc93c', k: '!#8a5a10' }, f: q => { q(4, NECK[id], 14, 2, 'b'); q(9, NECK[id] + 1, 4, 4, 'y'); q(10, NECK[id] + 3, 2, 1, 'k'); } }),
    party: id => ({ p: { a: '#ff5d9e', y: '!#ffe27a', b: '!#6fe0ff' }, f: q => { const y = CROWN[id] - 6; blob(q, y, [2, 2, 4, 4, 6, 8, 10], 'a'); q(10, y - 1, 2, 2, 'y'); q(9, y + 3, 2, 1, 'y'); q(12, y + 4, 2, 1, 'b'); q(8, y + 5, 2, 1, 'b'); q(11, y + 6, 2, 1, 'y'); } }),
    flowers: id => ({ p: { g: '#3f9a4c', r: '#ff5d73', w: '#ffffff', y: '!#ffcf40', v: '#9a6af0' }, f: q => { const y = CROWN[id] - 2; q(4, y + 1, 14, 2, 'g'); [['r', 3], ['w', 7], ['v', 11], ['r', 15]].forEach(([c, x]) => { q(x, y, 4, 3, c); q(x + 1, y + 1, 2, 1, 'y'); }); } }),
    shades: id => ({ p: { k: '!#1c1830', w: '!#8fb8ff' }, f: q => { const y = LOOK[id] - 1; q(3, y, 16, 1, 'k'); q(3, y, 7, 3, 'k'); q(12, y, 7, 3, 'k'); q(4, y + 3, 5, 1, 'k'); q(13, y + 3, 5, 1, 'k'); q(4, y + 1, 2, 1, 'w'); q(13, y + 1, 2, 1, 'w'); } }),
    cloak: id => ({ p: { r: '#c92a4e', y: '#ffc93c' }, f: q => { const n = NECK[id]; q(3, n, 16, 2, 'r'); q(0, n + 1, 5, 6, 'r'); q(17, n + 1, 5, 6, 'r'); q(9, n, 4, 3, 'y'); } }),
    tophat: id => ({ p: { k: '#2f2a4a', r: '#e5384f' }, f: q => { const y = CROWN[id]; q(6, y - 7, 10, 7, 'k'); q(6, y - 2, 10, 2, 'r'); q(3, y, 16, 2, 'k'); } }),
    crown: id => ({ p: { k: '#ffc93c', r: '!#e5384f', b: '!#3b9be8' }, d: [[5, CROWN[id] - 5, `k....kk....k kk..kkkk..kk kkkkkkkkkkkk kkrkkbbkkrkk kkkkkkkkkkkk`]] }),
    sparkle: () => ({ line: false, p: { y: '!#ffe27a', w: '!#ffffff', p: '!#ff9fe0' }, f: q => { for (const [x, y, c] of [[2, 3, 'y'], [22, 5, 'p'], [23, 17, 'y'], [1, 18, 'p'], [12, 1, 'w']]) { q(x, y - 2, 1, 5, c); q(x - 2, y, 5, 1, c); q(x, y, 1, 1, 'w'); } for (const [x, y] of [[6, 1], [18, 2], [24, 11], [0, 11]]) q(x, y, 1, 1, 'w'); } }),
  });

  /* Місця */
  const rnd = (i, n) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return Math.floor((x - Math.floor(x)) * n); };
  const pen = c => (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const sky = (r, W, G, list) => list.forEach((f, i) => { const y = i * Math.ceil(G / list.length); r(0, y, W, G, f); for (let x = i % 2; i && x < W; x += 2) r(x, y - 1, 1, 1, f); });
  Object.assign(BG, {
    beach(c, W, H, G) {
      const r = pen(c); sky(r, W, G, ['#4fb8ee', '#74caf2', '#9bdcf6', '#c4ecf8']); r(W * .62, 8, 11, 11, '#fff3b0'); r(W * .62 - 1, 10, 13, 7, '#fff3b0');
      r(0, G - 15, W, 16, '#2a93d1'); r(0, G - 15, W, 1, '#8fdcf2'); for (let i = 0; i < W; i += 9) { r(i, G - 11 + i % 3, 4, 1, '#5fc0ea'); r(i + 5, G - 6 + i % 2, 3, 1, '#5fc0ea'); }
      r(0, G - 2, W, 2, '#ffffff'); r(0, G, W, H, '#f4d58d'); r(0, G, W, 1, '#fff0c0'); for (let i = 0; i < W; i += 6) r(i, G + 4 + (i * 7) % 13, 2, 1, '#dcb567');
      const x = 9; for (let y = 0; y < 30; y++) r(x + Math.sin(y / 11) * 3, G - y + 2, 3, 1, y % 4 ? '#a5673a' : '#7a4a2b');
      for (const [dx, dy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) for (let i = 0; i < 12; i++) r(x + 2 + dx * i, G - 28 + (dy ? i * .8 : i * i / 22 - 2), 2, 2, i % 3 ? '#36a05c' : '#258049');
      const u = W - 24; r(u + 9, G - 20, 1, 24, '#ffffff'); for (let y = 0; y < 7; y++) { const k = 3 + y * 1.4 | 0; for (let i = -k; i <= k; i++) r(u + 9 + i, G - 25 + y, 1, 1, ((i + 20) / 4 | 0) % 2 ? '#ff5d73' : '#ffffff'); }
      r(W * .5, G + 9, 4, 1, '#ff8a5a'); r(W * .5 + 1, G + 8, 2, 3, '#ff8a5a');
    },
    city(c, W, H, G) {
      const r = pen(c); sky(r, W, G, ['#1b1140', '#35195e', '#5a2277', '#8a2f86', '#c2437f']);
      for (let i = 0; i < 18; i++) r(rnd(i, W), rnd(i + 50, G * .4), 1, 1, '#ffd9f4');
      for (let x = -4, i = 0; x < W; i++) { const w = 11 + i * 5 % 7, h = 26 + i * 13 % 23; r(x, G - h, w, h, '#2a1850'); for (let y = G - h + 3; y < G - 2; y += 4) for (let k = 2; k < w - 2; k += 3) if ((x + y * 3 + k) % 5) r(x + k, y, 1, 2, '#6a3fa0'); x += w + 1; }
      for (let x = 2, i = 0; x < W; i++) { const w = 14 + i * 7 % 8, h = 14 + i * 11 % 20, col = ['#49f2e6', '#ff5dc8', '#ffe27a', '#7d8bff'][i % 4]; r(x, G - h, w, h, '#150c30'); r(x, G - h, w, 1, col); r(x, G - h, 1, h, col); for (let y = G - h + 4; y < G - 3; y += 5) for (let k = 3; k < w - 3; k += 4) if ((k + y + i) % 3) r(x + k, y, 2, 2, col); x += w + 3; }
      r(0, G, W, H, '#1c1538'); r(0, G, W, 1, '#ff5dc8'); for (let i = 0; i < W; i += 14) { r(i, G + 9, 7, 1, '#ffe27a'); r(i + 3, G + 3, 5, 1, '#49f2e655'); r(i + 9, G + 14, 4, 1, '#ff5dc855'); }
    },
    sea(c, W, H, G) {
      const r = pen(c); sky(r, W, G, ['#2fa7d9', '#2390c9', '#1a78b5', '#145f9c', '#104a82']);
      for (const x of [W * .2, W * .5, W * .8]) for (let y = 0; y < G * .7; y++) r(x + y * .4, y, 6, 1, '#ffffff14');
      for (let i = 0; i < 16; i++) { const x = rnd(i, W), y = rnd(i + 50, G - 6); r(x, y, 2, 2, '#bfeaff'); r(x + 1, y + 1, 1, 1, '#2390c9'); }
      for (const [x, y, f, g] of [[W * .3, 17, '#ffb02e', '#ffffff'], [W * .74, 11, '#ff5d73', '#ffd3da'], [W * .56, 31, '#ffe27a', '#ff8a1f']]) { r(x, y, 7, 4, f); r(x + 1, y - 1, 4, 6, f); r(x + 7, y - 1, 2, 2, f); r(x + 7, y + 3, 2, 2, f); r(x + 3, y - 1, 1, 6, g); r(x + 1, y + 1, 1, 1, '#1c1033'); }
      for (const [x, h] of [[4, 24], [9, 16], [W * .45, 14], [W - 8, 26], [W - 14, 17]]) for (let y = 0; y < h; y++) r(x + Math.sin(y / 3) * 1.6, G - y, 3, 1, y % 5 ? '#2fa06a' : '#1f7d52');
      for (const [x, f] of [[17, '#ff7da0'], [W - 28, '#b06af0']]) { r(x, G - 9, 3, 10, f); r(x - 4, G - 7, 3, 4, f); r(x - 4, G - 4, 5, 2, f); r(x + 4, G - 10, 3, 5, f); r(x + 2, G - 6, 4, 2, f); }
      r(0, G, W, H, '#e2c98f'); r(0, G, W, 1, '#fbe8b8'); for (let i = 0; i < W; i += 8) r(i, G + 4 + (i * 5) % 12, 3, 1, '#c4a566');
    },
    space(c, W, H, G) {
      const r = pen(c), ball = (cx, cy, k, f, d) => { for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) if (x * x + y * y <= k * k + k * .6) r(cx + x, cy + y, 1, 1, x + y > k * .5 ? d : f); };
      r(0, 0, W, H, '#0e0a26'); for (let i = 0; i < 60; i++) { const a = rnd(i, W), b = G * .15 + a * .28 + (i * 7) % 13; r(a, b, 5, 3, i % 2 ? '#2a1a5c' : '#3c1f6e'); }
      for (let i = 0; i < 48; i++) r(rnd(i, W), rnd(i + 90, G), 1, 1, ['#ffffff', '#bfd3ff', '#ffe9b8'][i % 3]); for (const [x, y] of [[W * .12, 9], [W * .55, 25], [W * .9, 34]]) { r(x - 1, y, 3, 1, '#fff'); r(x, y - 1, 1, 3, '#fff'); }
      const px = Math.round(W * .74); ball(px, 17, 9, '#ff9a5a', '#d45a6a'); r(px - 8, 14, 12, 2, '#ffc58a'); r(px - 7, 20, 13, 1, '#ffc58a'); for (let x = -15; x <= 15; x++) { const y = 17 - x * .3; if (Math.abs(x) > 8 || x * .3 < -1) r(px + x, y, 1, 2, '#ffe9b8'); else r(px + x, y + 1, 1, 1, '#ffe9b8'); }
      ball(Math.round(W * .24), 27, 5, '#4fb0f2', '#2a62b8'); r(W * .24 - 3, 25, 4, 2, '#5fcf7a'); r(W * .24, 29, 3, 1, '#5fcf7a');
      r(0, G, W, H, '#a7a3c9'); r(0, G, W, 1, '#dcd9f2'); for (let i = 3; i < W; i += 21) { const y = G + 4 + (i * 5) % 9; r(i, y, 9, 3, '#7f7aa8'); r(i + 1, y + 3, 7, 1, '#cfcbe8'); r(i + 13, y + 5, 3, 1, '#7f7aa8'); }
    },
  });
}
