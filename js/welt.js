'use strict';
/* hinoko · Funkental: die Welt der Projekte. Jedes Projekt hat ein Zuhause, in der Mitte brennt das Lagerfeuer.
   Wer arbeitet, steht vor seinem Haus. Wer Pause hat, sitzt am Feuer oder spaziert über die Wiese. Wer lange nichts getan hat, schläft daheim.
   Tageszeit und Jahreszeit sind echt. Die Figuren kommen aus figuren.js, ihr Zustand aus zentrale.js. */

const WELT = 'Funkental';
const WE = { wo: {}, wahl: null, reihe: [] };
/* Plätze: x und y sind die Mitte der Türschwelle, s die Größe */
const WE_KARTE = {
  hoch: { w: 400, h: 676, wald: 166, feuer: [200, 482, .92], streck: 1.056,
    haus: { foto: [84, 222, .74], wavr: [298, 218, .78], buch: [84, 390, .82], friends: [322, 404, .84], hinoko: [90, 618, .98], dart: [312, 624, .96] },
    frei: [[196, 306, .66], [200, 602, .8], [36, 300, .6], [366, 300, .6]],
    baum: [[20, 190, .5], [142, 192, .46], [196, 186, .5], [222, 196, .4], [376, 186, .5], [18, 310, .62], [386, 318, .6], [178, 268, .5], [14, 500, .8], [390, 516, .8], [204, 664, .7]], weg: 'M200 640C170 560 240 540 206 470C180 420 120 420 96 392M206 470C250 420 300 420 318 396M200 440C190 360 230 330 200 290C180 250 120 250 92 232M200 300C230 262 270 262 292 242' },
  breit: { w: 760, h: 470, wald: 150, feuer: [380, 352, .95],
    haus: { foto: [122, 218, .82], wavr: [648, 210, .88], buch: [222, 306, .88], friends: [540, 326, .9], hinoko: [118, 416, 1.02], dart: [640, 420, 1] },
    frei: [[380, 214, .7], [380, 446, .8], [40, 300, .7], [724, 306, .7]],
    baum: [[40, 176, .5], [196, 184, .5], [300, 178, .46], [330, 190, .5], [452, 180, .46], [500, 186, .5], [716, 180, .54], [22, 330, .8], [740, 330, .8], [300, 452, .8], [470, 454, .84]], weg: 'M380 470C360 420 400 390 380 350C340 330 280 330 244 308M380 350C430 330 480 330 516 312M340 330C240 300 180 260 130 226M420 330C510 300 560 270 598 232M350 356C270 380 190 400 140 420M410 356C490 380 560 404 620 422' },
};
const WE_ZEIT = { winter: ['#B9CCE0', '#D3E0EC', '#EAF0F5', '#F6F9FB', '#4B7A72'], fruehling: ['#A5CFA0', '#8CC287', '#76B474', '#CDB58E', '#5B9A62'], sommer: ['#A8C987', '#8DB96C', '#76A957', '#D2B783', '#4F8A4E'], herbst: ['#D9B07C', '#CC9A5E', '#BB8449', '#DDC29A', '#C1623F'] };
const weJahr = () => ['winter', 'winter', 'fruehling', 'fruehling', 'fruehling', 'sommer', 'sommer', 'sommer', 'herbst', 'herbst', 'herbst', 'winter'][new Date().getMonth()];
const weTag = () => { const h = new Date().getHours(), k = weJahr() === 'winter'; return h < 6 || h >= (k ? 19 : 22) ? 'nacht' : h < 9 ? 'morgen' : h < (k ? 16 : 19) ? 'tag' : 'abend'; };
const WE_LICHT = { nacht: { himmel: ['#0B1030', '#2B2F63'], ton: '#141B45', a: .7 }, morgen: { himmel: ['#8FB4DE', '#FFD9B8'], ton: '#F2A98A', a: .16 }, tag: { himmel: ['#7DB9EA', '#DDF0FB'], ton: '#FFFFFF', a: 0 }, abend: { himmel: ['#3B2B63', '#F08A5B'], ton: '#5A2F5E', a: .36 } };
const misch = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

/* ---------- Häuser, Nullpunkt an der Tür, etwa 120 breit und 105 hoch ---------- */

function weHaus(k, o, dunkel) {
  const an = o.st === 'arbeit', zu = o.st === 'zu', glas = an || (dunkel && o.st !== 'schlaf' && !zu) ? '#FFD98A' : dunkel ? '#2A2F55' : '#9FC3D6', fenster = (x, y, w = 14, h = 15) => re(x, y, w, h, 2.5, glas) + li(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, 'rgba(27,18,11,.45)', 1.4);
  const rauch = (x, y) => an ? `<g class="we-rauch">${[0, 1, 2].map(i => kr(x, y, 5, 'rgba(255,255,255,.65)', `style="animation-delay:-${i * 1.1}s"`)).join('')}</g>` : '';
  switch (k) {
    case 'hinoko': return re(-52, -58, 104, 58, 5, '#3A1E0E') + re(-40, -46, 80, 25, 3, an || dunkel ? '#FFE0A3' : '#F4E3C6') + re(-46, -22, 92, 6, 2, '#A06A3C') + re(-30, -36, 9, 14, 2, '#5B83BB') + re(-18, -36, 9, 14, 2, '#EFADAF') + re(-6, -36, 9, 14, 2, '#E8A36E') + re(6, -36, 9, 14, 2, '#C1623F') + re(23, -31, 11, 9, 2, '#FFFFF9')
      + [0, 1, 2, 3, 4, 5, 6, 7].map(i => fl(`M${-60 + i * 15} -66h15v11a7.500 7.500 0 01-15 0z`, i % 2 ? '#FFFFF9' : '#E8503A')).join('') + re(-60, -72, 120, 8, 3, '#2A1509') + kr(0, -88, 18, '#160B03') + `<g transform="translate(-2 -74) scale(.33)">${fl(H_PFAD, '#FFFFF9')}${kr(28, -73, 9, '#E8503A')}</g>` + rauch(38, -80);
    case 'wavr': return (an ? `<g class="we-strahlen">${fl('M-40 -84L-74 0h34z', 'rgba(255,178,36,.32)') + fl('M0 -84L-20 0h40z', 'rgba(255,255,255,.26)') + fl('M40 -84L40 0h34z', 'rgba(240,68,58,.34)')}</g>` : '') + re(-50, -84, 100, 78, 4, 'url(#fi-wavr)') + WELLE.map((h, i) => re(-38 + i * 8.8, -46 - h * .32, 5, h * .64, 2.5, 'rgba(17,16,15,.8)', an ? `class="fi-balken" style="animation-delay:-${i * .17}s"` : '')).join('')
      + li('M-54 -6V-88H54V-6', '#17191D', 6) + li('M-54 -88L54 -88', '#5A5D66', 2) + [-40, 0, 40].map(x => fl(`M${x - 6} -86h12l-2 8h-8z`, '#17191D')).join('') + [-68, 52].map(x => re(x, -44, 18, 38, 3, '#17191D') + kr(x + 9, -33, 5, '#5A5D66') + kr(x + 9, -17, 6.5, '#5A5D66')).join('') + re(-72, -8, 144, 9, 3, '#2A2E36');
    case 'buch': return re(26, -100, 11, 26, 2, '#7A3F20') + rauch(31, -106) + re(-46, -60, 92, 60, 3, '#F0E5D4') + fl('M-58 -58L0 -104L58 -58z', '#A85A1C') + li('M-58 -58L0 -104L58 -58', '#7A3F20', 4) + kr(0, -74, 12, '#14110E') + kr(0, -74, 4.5, '#C2321A') + kr(0, -74, 1.2, '#F0E5D4') + fl('M-13 0V-36a13 13 0 0126 0V0z', '#38211A') + re(-6, -32, 12, 16, 1, '#FAF3E8') + kr(0, -25, 3.6, '#38211A') + kr(9, -13, 1.6, '#E0A15F') + fenster(-37, -44) + fenster(23, -44);
    case 'friends': return li('M0 -84V-104', '#6B4A1E', 3) + fl('M1 -104l20 6-20 7z', '#FF7A59') + fl('M-62 0L0 -86L62 0z', '#FFC933') + fl('M-34 0L0 -86L-13 0zM34 0L0 -86L13 0z', '#FFE08A') + fl('M-15 0L0 -52L15 0z', dunkel || an ? '#5A3A10' : '#7A5215') + (an || dunkel ? fl('M-9 0L0 -34L9 0z', '#FFE0A3') : '') + li('M-62 0L0 -86L62 0', '#E9AC12', 3) + [[-46, '#2B1840'], [-31, '#FF7A59'], [31, '#6C9BFF'], [46, '#2B1840']].map(([x, f]) => fl(`M${x - 5} ${-86 + Math.abs(x) * 1.39 - 3}h10l-5 10z`, f)).join('');
    case 'dart': return re(-50, -56, 100, 56, 4, '#1F5A43') + li('M-50 -40h100M-50 -26h100M-50 -12h100', '#184A37', 1.6) + re(-56, -62, 112, 9, 3, '#14110E') + `<g transform="translate(0 -80)">${kr(0, 0, 22, '#14110E') + kr(0, 0, 18, '#F3E7CF') + kr(0, 0, 14, '#1C7A4F') + kr(0, 0, 10, '#F3E7CF') + kr(0, 0, 6, '#1C7A4F') + kr(0, 0, 3, '#E0493C')}</g>` + re(-12, -38, 24, 38, 3, '#7E1F19') + kr(7, -18, 1.7, '#F2C14E') + fenster(-40, -42, 18, 17) + fenster(22, -42, 18, 17);
    case 'foto': return (an || dunkel && !zu && o.st !== 'schlaf' ? `<g class="we-leucht">${fl('M0 -92L-110 -112V-72z', 'rgba(255,233,184,.35)') + fl('M0 -92L110 -112V-72z', 'rgba(255,233,184,.35)')}</g>` : '') + fl('M-22 0L-13 -80H13L22 0z', '#FBFAF7') + fl('M-19.700 -20L-17.500 -40H17.500L19.700 -20zM-15.200 -60L-13.500 -74H13.500L15.200 -60z', '#B8955F') + re(-17, -84, 34, 5, 2, '#2A2521') + re(-11, -101, 22, 17, 3, an || dunkel ? '#FFE9B8' : '#CFE2EA') + kr(0, -92, 6, '#2A2521') + kr(0, -92, 3, '#FFE9B8') + fl('M-15 -101h30L0 -114z', '#2A2521') + fl('M-7 0V-13a7 7 0 0114 0V0z', '#2A2521');
    default: { const f = ['#8E6BB0', '#3D8494', '#B05D72', '#7F8545'][[...String(o.p.id)].reduce((n, c) => n + c.charCodeAt(0), 0) % 4]; return re(-40, -52, 80, 52, 4, f) + fl('M-50 -50L0 -88L50 -50z', misch(f, '#1B120B', .4)) + re(-10, -32, 20, 32, 3, '#1B120B') + fenster(-32, -40) + fenster(18, -40) + `<text x="0" y="-57" text-anchor="middle" font-size="18" font-weight="700" fill="#FFFFF9" stroke="none">${esc(o.p.t.slice(0, 1).toUpperCase())}</text>`; }
  }
}
function weBaum(x, y, s, zeit, f, nacht) {
  const stamm = misch('#6B4A2E', '#141B45', nacht);
  if (zeit === 'winter') { const w = misch('#FFFFFF', '#141B45', nacht * .5); return `<g transform="translate(${x} ${y}) scale(${s})">${re(-4, -12, 8, 12, 1, stamm)}${[[0, 34, 30], [-20, 28, 28], [-38, 21, 26]].map(([v, b, h]) => fl(`M${-b} ${v - 10}L0 ${v - 10 - h}L${b} ${v - 10}z`, f) + fl(`M${-b * .5} ${v - 10 - h * .5}L0 ${v - 10 - h}L${b * .5} ${v - 10 - h * .5}q${-b * .25} 7 ${-b * .5} 0t${-b * .5} 0z`, w)).join('')}</g>`; }
  return `<g transform="translate(${x} ${y}) scale(${s})">${re(-4.500, -26, 9, 26, 2, stamm)}${kr(0, -48, 26, f)}${kr(-17, -36, 17, f)}${kr(18, -37, 16, f)}${zeit === 'fruehling' ? [[-12, -52], [8, -60], [16, -42], [-20, -36], [2, -40]].map(([a, b]) => kr(a, b, 4, '#EFADAF')).join('') : ''}</g>`;
}

/* ---------- Bewohner ---------- */

/* Mo, Pi und Blu laufen hier einzeln herum */
const weBogen = (i, st) => bogen(0, [50, 42, 42][i], [82, 64, 60][i], ['#FF7A59', '#2B1840', '#6C9BFF'][i], st, i).replace(/ 30V/, ' 0V').replace(/V30z/, 'V0z');
function weLeute(l) {
  let sitz = 0; const aus = [];
  for (const o of l) {
    if (o.st === 'zu') continue;
    const k = figurArt(o.p), F = FIGUR[k], n = Math.min(3, Math.max(F.immer || 1, o.wer.length));
    for (let i = 0; i < n; i++) { const st = o.st === 'arbeit' && i >= o.wer.length ? 'pause' : o.st; aus.push({ id: `${o.p.id}-${i}`, o, k, i, n, st, name: F.namen[i] || o.p.t, tut: o.wer[i], sitz: st === 'pause' ? sitz++ : -1 }); }
  }
  return aus;
}
/* Kleiner hinten, größer vorne */
const weGross = (K, y) => .42 + .4 * Math.max(0, Math.min(1, (y - K.wald) / (K.h - K.wald)));
function weZiel(K, a, l) {
  if (a.sitz >= 0) {   // reihum ums Feuer, vorne bleibt der Blick frei
    const [fx, fy, s] = K.feuer, n = Math.max(3, l.filter(x => x.sitz >= 0).length), w = Math.PI * (1.14 - 1.28 * ((a.sitz + .5) / n));
    return [fx + Math.cos(w) * (K.w > 500 ? 98 : 92) * s, fy + 10 - Math.sin(w) * 36 * s];
  }
  const [x, y, s] = a.platz, d = a.k === 'wavr' ? [[0, 56], [-52, 46], [52, 46]] : a.n === 1 ? [[a.k === 'dart' ? -38 : 36, 14]] : a.n === 2 ? [[-40, 15], [42, 17]] : [[0, 32], [-58, 14], [60, 14]];
  return [x + d[a.i][0] * s, y + d[a.i][1] * s];
}
const weFigur = a => `<g class="we-f ${a.st} f-${a.k}" id="we-${esc(a.id)}" data-akt="weTipp" data-id="${esc(a.id)}"><circle cx="0" cy="-42" r="50" fill="transparent" stroke="none"/><ellipse cx="0" cy="1" rx="25" ry="5.500" fill="rgba(10,8,25,.28)" stroke="none"/><g class="fi">${a.k === 'friends' ? weBogen(a.i, a.st) : a.k === 'hinoko' ? FIGUR.hinoko.bild(a.st).replace('stroke="none"', 'stroke="#3A1E0E" stroke-width="5" stroke-linejoin="round" paint-order="stroke"') : FIGUR[a.k].bild(a.st, () => a.st, a.o.p)}</g>
  ${a.st === 'arbeit' ? `<g class="we-tippt" transform="translate(0 -118)">${re(-27, -15, 54, 28, 14, '#FFFFF9') + fl('M-7 12h14L0 22z', '#FFFFF9') + [-13, 0, 13].map((x, i) => kr(x, -1, 4, '#E8503A', `style="animation-delay:${i * .16}s"`)).join('')}</g>` : ''}${a.st === 'schlaf' ? '<g class="fi-zzz" fill="#FFFFF9" stroke="#1B2350" stroke-width="3" paint-order="stroke" font-weight="700"><text x="26" y="-74" font-size="18">z</text><text x="38" y="-92" font-size="24">z</text><text x="54" y="-114" font-size="32">z</text></g>' : ''}
  ${a.st === 'post' ? `<g class="fi-brief"><g transform="translate(0 -116) scale(1.25)">${re(-15, -10, 30, 21, 3, '#FFFFF9')}${li('M-14 -8L0 3L14 -8', '#E8503A', 2.4)}</g></g>` : ''}${a.st === 'pause' && a.k !== 'friends' ? `<g class="we-tasse" transform="translate(${a.k === 'wavr' ? 52 : 44} 0) scale(1.1)">${re(-8, -16, 16, 15, 4, '#FFFFF9')}${li('M8 -12q6 0 5 4t-5 3', '#FFFFF9', 2.4)}</g>` : ''}</g>`;

/* ---------- Die Szene ---------- */

const weMedien = matchMedia('(min-width:760px)'), weRuhig = matchMedia('(prefers-reduced-motion:reduce)');
weMedien.addEventListener('change', () => { WE.wo = {}; if (S.seite === 'zentrale') bleib(); });
function weSzene(lagen) {
  const K = WE_KARTE[weMedien.matches ? 'breit' : 'hoch'], zeit = weJahr(), tz = weTag(), L = WE_LICHT[tz], G = WE_ZEIT[zeit].map(f => misch(f, L.ton, L.a)), dunkel = tz === 'nacht' || tz === 'abend', frei = [...K.frei], belegt = new Set(), { w, h, wald: t } = K;
  const plaetze = new Map(lagen.map(o => { let k = figurArt(o.p); const p = K.haus[k] && !belegt.has(k) ? (belegt.add(k), K.haus[k]) : frei.shift(); return [o.p.id, p]; })), da = lagen.filter(o => plaetze.get(o.p.id));
  const leute = weLeute(da); leute.forEach(a => { a.platz = plaetze.get(a.o.p.id); }); leute.forEach(a => { a.ziel = weZiel(K, a, leute); }); WE.reihe = leute; WE.K = K;
  for (const id of Object.keys(WE.wo)) if (!leute.some(a => a.id === id)) delete WE.wo[id];
  const zufall = i => (Math.sin(i * 12.9898) * 43758.5453) % 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1 < 0 ? 1 : 0);
  const haeuser = [...da].sort((a, b) => plaetze.get(a.p.id)[1] - plaetze.get(b.p.id)[1]), [fx, fy, fs] = K.feuer;
  const schild = o => { const [x, y, s] = plaetze.get(o.p.id), b = [...o.p.t].reduce((n, c) => n + (/[WMÄAO]/.test(c) ? 10.5 : /[ilj.,' ]/.test(c) ? 3.8 : 7.300), 0) + 33, X = Math.max(b / 2 + 4, Math.min(w - b / 2 - 4, x)), Y = y - 122 * s, f = { arbeit: '#5FDDA8', post: '#E8503A', pause: '#F0B44C' }[o.st]; return `<g transform="translate(${X} ${Y})" class="we-schild" data-akt="weHaus" data-p="${esc(o.p.id)}">${re(-b / 2, -13, b, 25, 12.5, 'rgba(22,11,3,.82)')}${f ? kr(-b / 2 + 13, -.5, 4, f) : `<circle cx="${-b / 2 + 13}" cy="-.5" r="3.200" fill="none" stroke="#B9A998" stroke-width="1.600"/>`}<text x="${-b / 2 + 22}" y="4" font-size="13" font-weight="600" fill="#FFFFF9" stroke="none">${esc(o.p.t)}</text>${poNeu(o.p.id) ? kr(b / 2 - 1, -11, 5.5, '#E8503A') : ''}</g>`; };
  return `<div class="welt ${tz} ${zeit}"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${WELT}: ${esc(buSumme(lagen))}">
    <defs><linearGradient id="we-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.himmel[0]}"/><stop offset="1" stop-color="${L.himmel[1]}"/></linearGradient><radialGradient id="we-g"><stop offset="0" stop-color="#FFB24A" stop-opacity="${dunkel ? .62 : .26}"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient></defs>${wavrVerlauf}
    ${re(0, 0, w, t + 40, 0, 'url(#we-h)')}
    ${tz === 'nacht' ? Array.from({ length: 34 }, (_, i) => kr((zufall(i + 1) * w).toFixed(0), (zufall(i + 60) * (t - 30)).toFixed(0), (.7 + zufall(i + 120) * 1).toFixed(1), '#fff', i % 3 ? '' : `class="we-stern" style="animation-delay:-${i % 5}s"`)).join('') : ''}
    ${tz === 'nacht' ? kr(w * .8, 48, 20, '#F6EFD2') + kr(w * .8 - 9, 42, 17, L.himmel[0]) : kr(w * (tz === 'morgen' ? .2 : tz === 'abend' ? .82 : .72), tz === 'tag' ? 46 : 92, tz === 'tag' ? 21 : 26, tz === 'abend' ? '#FFD08A' : '#FFF0B8')}
    ${tz === 'nacht' ? '' : [[.1, 38, 1, 0], [.5, 70, .7, 14], [.86, 104, .8, 30]].map(([x, y, s, d]) => `<g class="we-wolke" style="animation-delay:-${d}s"><g transform="translate(${w * x} ${y}) scale(${s})" opacity="${tz === 'tag' ? .9 : .5}">${kr(0, 0, 13, '#fff') + kr(16, -6, 17, '#fff') + kr(34, 0, 13, '#fff') + re(-6, 0, 46, 13, 6.5, '#fff')}</g></g>`).join('')}
    ${fl(`M0 ${t}Q${w * .16} ${t - 44} ${w * .34} ${t - 8}T${w * .7} ${t - 14}T${w} ${t - 26}V${h}H0z`, G[0])}${fl(`M0 ${t + 26}Q${w * .22} ${t - 10} ${w * .5} ${t + 18}T${w} ${t + 10}V${h}H0z`, G[1])}${fl(`M0 ${t + 150}Q${w * .3} ${t + 108} ${w * .56} ${t + 134}T${w} ${t + 122}V${h}H0z`, G[2])}
    <rect class="we-wiese" x="0" y="${t}" width="${w}" height="${h - t}" fill="transparent" stroke="none"/>
    ${li(K.weg, G[3], 17, 'stroke-linecap="round" opacity=".8" pointer-events="none"' + (K.streck ? ` transform="scale(1 ${K.streck})"` : ''))}
    ${K.baum.map(([x, y, s]) => weBaum(x, y, s, zeit, G[4], L.a)).join('')}
    ${haeuser.map(o => { const [x, y, s] = plaetze.get(o.p.id); return `<g class="we-haus ${o.st}" data-akt="weHaus" data-p="${esc(o.p.id)}"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="1" rx="66" ry="8" fill="rgba(10,8,25,.2)" stroke="none"/>${weHaus(figurArt(o.p), o, dunkel)}${o.st === 'zu' ? `<g transform="translate(0 -18) rotate(-5)">${re(-24, -11, 48, 21, 3, '#A06A3C')}<text x="0" y="4.500" text-anchor="middle" font-size="14" font-weight="700" fill="#FFFFF9" stroke="none">privat</text></g>` : ''}</g></g>`; }).join('')}
    ${haeuser.map(schild).join('')}
    <circle cx="${fx}" cy="${fy - 14}" r="${w > 500 ? 150 : 128}" fill="url(#we-g)" stroke="none" pointer-events="none" class="we-schein"/>
    <g id="we-leute">${`<g class="we-feuer" data-y="${fy}" data-akt="weFeuer"><g transform="translate(${fx} ${fy}) scale(${fs})"><circle cx="0" cy="-20" r="40" fill="transparent" stroke="none"/><ellipse cx="0" cy="3" rx="32" ry="8" fill="rgba(10,8,25,.3)" stroke="none"/>${[-24, -13, 0, 13, 24].map((x, i) => `<ellipse cx="${x}" cy="${[2, 6, 8, 6, 2][i]}" rx="7" ry="4.500" fill="#8C8580" stroke="none"/>`).join('')}${li('M-19 1L17 -9M19 1L-17 -9', '#6B3F1E', 8, 'stroke-linecap="round"')}<g class="we-fl">${fl('M0 -4C-24 -6-22 -28-10 -40C-9 -30-3 -32-2 -56C14 -44 22 -26 18 -14C16 -6 8 -4 0 -4z', '#E8503A')}</g><g class="we-fl zwei">${fl('M0 -4C-14 -6-13 -20-5 -28C-4 -22 1 -24 2 -38C10 -28 13 -18 10 -11C8 -5 4 -4 0 -4z', '#FFB24A')}</g><g class="we-fl drei">${fl('M0 -4C-7 -5-7 -13-1 -20C5 -15 8 -8 4 -5z', '#FFF0B8')}</g><g class="we-glut">${[[-8, 0], [5, .7], [12, 1.5], [-3, 2.1], [0, 2.8]].map(([x, d]) => kr(x, -40, 2.2, '#FFB24A', `style="animation-delay:-${d}s"`)).join('')}</g></g></g>`}${leute.sort((a, b) => a.ziel[1] - b.ziel[1]).map(weFigur).join('')}</g>
    ${zeit === 'winter' ? `<g class="we-schnee" pointer-events="none">${Array.from({ length: 30 }, (_, i) => kr((zufall(i + 200) * w).toFixed(0), -8, (1.3 + zufall(i + 300) * 1.700).toFixed(1), '#fff', `style="animation-duration:${(9 + zufall(i + 400) * 9).toFixed(1)}s;animation-delay:-${(zufall(i + 500) * 18).toFixed(1)}s"`)).join('')}</g>` : ''}
  </svg><div id="weInfo">${weInfo()}</div></div>`;
}
/* Unten im Bild: wer ausgewählt ist und was er gerade macht */
function weInfo() {
  const a = WE.reihe.find(x => x.id === WE.wahl) || (WE.wahl?.startsWith('haus:') ? null : [...WE.reihe].filter(x => x.st === 'arbeit').sort((x, y) => y.tut.z - x.tut.z)[0]);
  const o = a?.o || (WE.wahl?.startsWith('haus:') ? buZimmer().map(buLage).find(x => 'haus:' + x.p.id === WE.wahl) : null);
  if (!o) return `<p class="we-i leer">Tipp jemanden an.</p>`;
  const tut = a?.tut, t = tut ? tut.t || buAst(tut.ast) : a?.st === 'pause' && o.st === 'arbeit' ? 'Schaut den anderen zu.' : buSagt(o);
  return `<a class="we-i" href="#/projekt/${esc(o.p.id)}">${figurKlein(o.p, a?.st || o.st, a?.i || 0)}<span><b>${esc(a ? `${a.name} · ${o.p.t}` : o.p.t)}</b><small>${esc(t)}</small></span>${tut ? `<em>${gross(buVor(tut.z))}</em>` : ''}${pfeil()}</a>`;
}
const weZeigInfo = () => { const i = $('#weInfo'); if (i) i.innerHTML = weInfo(); };

/* ---------- Leben ---------- */

const weSetz = (g, x, y) => { g.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${weGross(WE.K, y).toFixed(3)})`; g.dataset.y = y; };
function weGeh(a, x, y, tempo = 26) {
  const g = document.getElementById('we-' + a.id); if (!g) return;
  const [ax, ay] = WE.wo[a.id] || a.ziel, weit = Math.hypot(x - ax, y - ay); WE.wo[a.id] = [x, y];
  if (weit < 2 || weRuhig.matches) { g.style.transitionDuration = '0s'; return weSetz(g, x, y); }
  const s = Math.min(9, Math.max(.5, weit / tempo));
  g.style.transitionDuration = s + 's'; g.classList.add('geht'); weSetz(g, x, y); clearTimeout(g._uhr);
  g._uhr = setTimeout(() => { g.classList.remove('geht'); const p = g.parentNode; if (!p) return; const nach = [...p.children].find(k => k !== g && +k.dataset.y > y); if (nach !== g.nextElementSibling) p.insertBefore(g, nach || null); }, s * 1000);
}
/* Nach jedem Zeichnen: erst dorthin, wo alle zuletzt waren, dann zum neuen Platz */
function weStart() {
  const neu = [];
  for (const a of WE.reihe) { const g = document.getElementById('we-' + a.id); if (!g) continue; const alt = WE.wo[a.id]; g.style.transitionDuration = '0s'; weSetz(g, ...(alt || a.ziel)); if (!alt) WE.wo[a.id] = [...a.ziel]; else if (a.st !== a.war && WE.stand?.[a.id] !== a.st) neu.push(a); }
  WE.stand = Object.fromEntries(WE.reihe.map(a => [a.id, a.st]));
  if (neu.length) { document.getElementById('we-leute')?.getBoundingClientRect(); requestAnimationFrame(() => neu.forEach(a => weGeh(a, ...a.ziel, 40))); }
}
/* Alle paar Sekunden macht jemand einen kleinen Spaziergang */
setInterval(() => {
  if (S.seite !== 'zentrale' || document.hidden || weRuhig.matches || !WE.reihe.length || !WE.K) return;
  const l = WE.reihe.filter(a => a.st !== 'schlaf' && !document.getElementById('we-' + a.id)?.classList.contains('geht')), a = l[Math.floor(Math.random() * l.length)]; if (!a) return;
  if (a.st !== 'pause') return weGeh(a, a.ziel[0] + (Math.random() - .5) * 26, a.ziel[1] + Math.random() * 9, 16);
  const [fx, fy] = WE.K.feuer, weg = Math.hypot(WE.wo[a.id][0] - a.ziel[0], WE.wo[a.id][1] - a.ziel[1]) > 12;
  if (weg && Math.random() < .6) return weGeh(a, ...a.ziel);
  const w = Math.random() * Math.PI * 2; weGeh(a, Math.max(30, Math.min(WE.K.w - 30, fx + Math.cos(w) * (WE.K.w > 500 ? 190 : 118))), fy + 14 + Math.sin(w) * 62);
}, 2600);
const weHuepf = g => { g.classList.remove('stups'); void g.getBoundingClientRect(); g.classList.add('stups'); try { navigator.vibrate?.(12); } catch { /* egal */ } };
AKT.weTipp = z => { WE.wahl = z.dataset.id; weHuepf(z); weZeigInfo(); };
AKT.weHaus = z => { const l = WE.reihe.filter(a => a.o.p.id === z.dataset.p); WE.wahl = l.length === 1 ? l[0].id : 'haus:' + z.dataset.p; l.forEach(a => { const g = document.getElementById('we-' + a.id); if (g) weHuepf(g); }); weZeigInfo(); };
AKT.weFeuer = z => { weHuepf(z); WE.reihe.filter(a => a.st === 'pause').forEach(a => { const g = document.getElementById('we-' + a.id); if (g) weHuepf(g); }); };
/* Tipp auf die Wiese: Wer Pause hat, kommt angelaufen */
document.addEventListener('click', e => {
  if (!e.target.classList?.contains('we-wiese')) return;
  const s = e.target.ownerSVGElement, r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * WE.K.w, y = Math.max(WE.K.wald + 36, (e.clientY - r.top) / r.height * WE.K.h);
  s.insertAdjacentHTML('beforeend', `<circle class="we-ring" cx="${x}" cy="${y}" r="10" fill="none" stroke="#FFFFF9" stroke-width="2.500" pointer-events="none"/>`); setTimeout(() => $('.we-ring', s)?.remove(), 700);
  const l = WE.reihe.filter(a => a.st === 'pause'); l.forEach((a, i) => { const w = i / l.length * Math.PI * 2; weGeh(a, Math.max(24, Math.min(WE.K.w - 24, x + (l.length > 1 ? Math.cos(w) * 34 : 0))), Math.min(WE.K.h - 8, y + (l.length > 1 ? Math.sin(w) * 14 : 0)), 90); });
});
