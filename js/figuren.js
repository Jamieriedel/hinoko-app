'use strict';
/* Zentrale · Figuren: jedes Logo als lebendige Figur. Die Füße stehen auf dem Nullpunkt.
   Zustände: arbeit, pause, schlaf. Die Augen folgen dem Finger über --px und --py. */

const kr = (x, y, r, f, mehr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="none" ${mehr}/>`;
const re = (x, y, w, h, r, f, mehr = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="none" ${mehr}/>`;
const li = (d, f, w = 2.5, mehr = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" ${mehr}/>`;
const fl = (d, f, mehr = '') => `<path d="${d}" fill="${f}" stroke="none" ${mehr}/>`;
const beine = (x, y, f, w = 4.5) => li(`M${-x} ${y}V-3h-5M${x} ${y}V-3h5`, f, w);
/* Augen: offen mit Pupillen, die mitschauen, oder geschlossen */
const augen = (st, l, { r = 8, p = 4.4, lid = '#fff' } = {}) => st === 'schlaf'
  ? li(l.map(([x, y]) => `M${x - r * .8} ${y}q${r * .8} ${r * .75} ${r * 1.6} 0`).join(''), lid, 2.8)
  : `<g class="fi-lid" style="transform-origin:0 ${l[0][1]}px">${l.map(([x, y]) => kr(x, y, r, '#fff')).join('')}<g class="fi-pup">${l.map(([x, y]) => kr(x, y, p, '#17100B') + kr(x + p * .35, y - p * .4, p * .3, '#fff')).join('')}</g></g>`;

const H_PFAD = 'M-25.4 -80.4L-27.3 -78.4L-24.7 -75.8L-23.4 -72.5L-22.4 -52.4L-22.7 -24.7L-24.7 -2.6L-22.1 -1L-18.8 -1L-10.5 -2.3L-12.5 -19.4L-12.2 -40.5L-9.6 -43.8L-5.6 -46.1L-2.3 -47.1L2.3 -47.1L5.6 -45.8L7.9 -43.5L10.2 -37.6L10.2 -4L12.2 -1.3L15.2 -.3L19.1 -.7L23.4 -2.3L26 -4.6L23.4 -6.6L21.4 -11.2L21.4 -38.9L20.8 -43.5L18.8 -48.1L15.2 -52L11.5 -54L9.2 -54.7L1.6 -54.7L-3.6 -52.7L-11.9 -46.4L-11.9 -82.4L-13.2 -83.7L-16.8 -83.3z';
const WELLE = [16, 34, 56, 38, 68, 46, 24, 40, 14];
const bogen = (x, w, h, f, st, n) => { const r = w / 2, k = w / 46, y = -h + r; return `<g class="fi-hopp" style="animation-delay:-${n * .37}s">${fl(`M${x - r} 30V${y}a${r} ${r} 0 01${w} 0V30z`, f)}<g transform="translate(${x} 0)">${augen(st, [[-7.500 * k, y], [7.500 * k, y]], { r: 6.200 * k, p: 3.500 * k })}${st === 'schlaf' ? '' : `<ellipse class="fi-mund" cx="0" cy="${y + 13 * k}" rx="${4 * k}" ry="${3.2 * k}" fill="#1D102B" stroke="none"/>`}</g></g>`; };

const FIGUR = {
  /* Das h aus dem Logo bleibt unverändert, der rote Punkt ist der Funke und hat das Gesicht */
  hinoko: { namen: ['Funke'], wand: '#110800',
    bild: st => fl(H_PFAD, '#FFFFF9') + `<g class="fi-funke">${kr(28, -73, 16, '#E8503A')}${augen(st, [[22, -75], [35, -75]], { r: 5.6, p: 3.2, lid: '#110800' })}${st === 'schlaf' ? '' : li('M25.500 -65.500q3 2.500 6 0', '#110800', 2)}</g>` },
  /* Die Wellenform aus dem App-Symbol */
  wavr: { namen: ['Cue', 'Drop', 'Loop'], wand: 'url(#fi-wavr)',
    bild: st => beine(15, -26, '#11100F') + WELLE.map((h, i) => re(-43 + i * 10, -48 - h / 2, 6.5, h, 3.25, '#11100F', `class="fi-balken" style="animation-delay:-${(i * .37 % 1).toFixed(2)}s"`)).join('') + augen(st, [[-10, -52], [10, -52]], { r: 9.5, p: 5.2, lid: '#FFF4DD' }) },
  /* Die Kamera aus dem Logo, das Objektiv ist ein großes Auge */
  foto: { namen: ['Linse', 'Blende', 'Fokus'], wand: '#2A2521',
    bild: st => beine(17, -16, '#C8A97E') + fl('M-37 -62a8 8 0 018-8h11l6-9h24l6 9h11a8 8 0 018 8v40a8 8 0 01-8 8h-58a8 8 0 01-8-8z', '#FBFAF7', 'stroke-linejoin="round"') + li('M-37 -62a8 8 0 018-8h11l6-9h24l6 9h11a8 8 0 018 8v40a8 8 0 01-8 8h-58a8 8 0 01-8-8z', '#B8955F', 3.5) + kr(27, -60, 3, '#B8955F', 'class="fi-rot"')
      + kr(0, -41, 20, '#B8955F') + kr(0, -41, 16.5, st === 'schlaf' ? '#E9DDC8' : '#fff') + (st === 'schlaf' ? li('M-10 -42q10 8 20 0', '#8A6B3C', 3) : `<g class="fi-lid" style="transform-origin:0 -41px"><g class="fi-pup">${kr(0, -41, 10, '#8A6B3C') + kr(0, -41, 6, '#17100B') + kr(3, -44.500, 2.4, '#fff')}</g></g>`)
      + `<g class="fi-blitz">${fl('M0 -104l3.500 8.500 8.500 3.500-8.500 3.500-3.500 8.500-3.500-8.500-8.500-3.500 8.500-3.500z', '#FFE9B8')}</g>` },
  /* Die Schallplatte aus dem Buch: Der Tonarm legt sich beim Arbeiten auf */
  buch: { namen: ['Rille', 'Nadel', 'Platte'], wand: '#F0E5D4',
    bild: st => beine(13, -14, '#38211A') + kr(0, -48, 38, '#14110E') + [33, 28.5, 24].map(r => `<circle cx="0" cy="-48" r="${r}" fill="none" stroke="#3A322B" stroke-width="1"/>`).join('') + `<g class="fi-dreh">${li('M-30 -58a31.600 31.600 0 0118-19.500M30 -38a31.600 31.600 0 01-18 19.500', 'rgba(255,255,255,.4)', 3)}</g>`
      + kr(0, -36, 11, '#C2321A') + kr(0, -36, 2, '#F0E5D4') + augen(st, [[-12, -61], [12, -61]], { r: 9.5, p: 5.2 })
      + `<g class="fi-arm">${li('M50 -84L46 -44L31 -34', '#8D7A62', 3.2)}${re(26, -38, 9, 6, 2, '#38211A', 'transform="rotate(-30 30 -35)"')}${kr(50, -84, 5, '#6B5243')}</g>` },
  /* Ein dicker Dartpfeil, der auf seiner Spitze hüpft */
  dart: { namen: ['Bull', 'Triple', 'Check'], wand: '#1F5A43',
    bild: st => li('M0 0V-22', '#D9D3C4', 3.5) + fl('M-9 -34L-2.500 -19h5L9 -34z', '#14110E') + re(-15, -72, 30, 40, 9, '#F3E7CF') + fl('M-15 -45h30v4a9 9 0 01-9 9h-12a9 9 0 01-9-9z', '#14110E') + li('M-13 -41h26M-11 -36.500h22', '#6B6257', 1.6) + re(-3, -82, 6, 12, 1.5, '#14110E')
      + fl('M0 -80L-24 -90V-114L0 -104z', '#E0493C') + fl('M0 -80L24 -90V-114L0 -104z', '#B8322A') + li('M0 -80V-104', '#7E1F19', 1.6) + augen(st, [[-7.500, -58], [7.500, -58]], { r: 7.2, p: 4.1, lid: '#14110E' }) },
  /* Mo, Pi und Blu gibt es schon, sie bleiben, wie sie sind */
  friends: { namen: ['Mo', 'Pi', 'Blu'], immer: 3, wand: '#FFC933',
    bild: (st, wer) => bogen(-38, 42, 58, '#2B1840', wer(1), 1) + bogen(38, 42, 54, '#6C9BFF', wer(2), 2) + bogen(0, 50, 84, '#FF7A59', wer(0), 0) },
  /* Die zwei aus dem Symbol der Couple App, über ihnen das Herz */
  paar: { namen: ['Herz'], wand: '#F6BFC6',
    bild: st => [[-21, 38, 58, '#FF8D8D', -1], [21, 35, 50, '#C98BBD', 1]].map(([x, w, h, f, r]) => { const k = w / 38, y = -h + w / 2; return `<g class="fi-lehn ${r < 0 ? 'li' : 're'}">${fl(`M${x - w / 2} 0V${y}a${w / 2} ${w / 2} 0 01${w} 0V0z`, f)}${kr(x - 12.500 * k, y + 8.500, 3.4, '#FF6F8E', 'opacity=".75"') + kr(x + 12.500 * k, y + 8.500, 3.4, '#FF6F8E', 'opacity=".75"')}${augen(st, [[x - 7 * k, y + 1], [x + 7 * k, y + 1]], { r: 5.4, p: 3.2, lid: '#2A1420' })}${li(`M${x - 2.6} ${y + 10}q2.600 2.400 5.200 0`, '#2A1420', 1.6)}</g>`; }).join('')
      + `<g class="fi-herz">${fl('M0 -58C-14 -69-23 -77-23 -87C-23 -100-6 -102 0 -90C6 -102 23 -100 23 -87C23 -77 14 -69 0 -58z', '#D9376E')}<ellipse cx="-11" cy="-90" rx="4.500" ry="3" fill="#fff" opacity=".6" stroke="none"/></g>` },
  /* Das Λ aus JΛLR. Die Augen sitzen dort, wo der Querstrich fehlt */
  jalr: { namen: ['Lambda'], wand: '#060607',
    bild: st => `<g class="fi-neon">` + li('M-27 -4L0 -70L27 -4', '#C8FF2E', 22, 'stroke-linejoin="round" opacity=".07"') + li('M-27 -4L0 -70L27 -4', '#C8FF2E', 14, 'stroke-linejoin="round" opacity=".13"') + li('M-27 -4L0 -70L27 -4', '#C8FF2E', 8.5, 'stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="8"') + '</g>' + augen(st, [[-8.500, -26], [8.500, -26]], { r: 8, p: 4.4, lid: '#C8FF2E' }) },
  /* Die Kugelhantel vom Training. Sie steht nicht in der Projektreihe, sondern in ihrer eigenen Karte. */
  kraft: { namen: ['Kugel'], wand: '#2B332C',
    bild: st => li('M-17 -52C-25 -78 -20 -92 0 -92S25 -78 17 -52', '#7E9A82', 10, 'stroke-linecap="round"') + fl('M-22 -4C-36 -14 -38 -34 -29 -47C-21 -59 21 -59 29 -47C38 -34 36 -14 22 -4C18 -1 -18 -1 -22 -4z', '#BBCBBC') + fl('M-25 -40C-21 -48 -13 -51 -6 -52', 'none', 'style="stroke:#fff;stroke-opacity:.55;stroke-width:3.5;stroke-linecap:round"')
      + augen(st, [[-11, -31], [11, -31]], { r: 8.5, p: 4.7, lid: '#17100B' }) + (st === 'schlaf' ? '' : `<ellipse class="fi-mund" cx="0" cy="-15" rx="4.500" ry="3" fill="#17100B" stroke="none"/>`) },
  frei: { namen: ['Neu', 'Zwo', 'Drei'], wand: '#3A2E4A',
    bild: (st, wer, p) => { const f = ['#E3C7F2', '#BDE6EE', '#FFC9D3', '#E8EBB4'][[...String(p?.id)].reduce((n, c) => n + c.charCodeAt(0), 0) % 4]; return beine(14, -16, f) + re(-32, -78, 64, 64, 17, f) + augen(st, [[-12, -56], [12, -56]], { r: 9, p: 5, lid: '#1B120B' }) + `<text x="0" y="-24" text-anchor="middle" fill="#1B120B" stroke="none" font-size="19" font-weight="700">${esc(String(p?.t || '?').slice(0, 1).toUpperCase())}</text>`; } },
};
const FIGUR_TEST = [['hinoko', /hinoko/i], ['jalr', /^j[aΛλ]lr/iu], ['paar', /couple|pärchen/i], ['friends', /friends|lange-leitung/i], ['wavr', /wavr|jailr/i], ['buch', /g(ä|ae)stebuch/i], ['dart', /\bdarts?\b/i], ['foto', /jamieriedel|foto|lens/i]];
const figurArt = p => (FIGUR_TEST.find(([, t]) => t.test(p.t)) || FIGUR_TEST.find(([, t]) => p.repo && t.test(p.repo.split('/')[1])) || ['frei'])[0];

const wavrVerlauf = '<defs><linearGradient id="fi-wavr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0443A"/><stop offset="1" stop-color="#FFB224"/></linearGradient></defs>';
/* Nur die Figur auf einer Kachel in der Farbe des Projekts, wie ein App-Symbol */
const figurKlein = (p, st, i = 0) => { const k = figurArt(p); return `<svg class="fi-k ${st} f-${k}" viewBox="0 0 100 100" width="48" height="48" aria-hidden="true">${wavrVerlauf}${re(0, 0, 100, 100, 26, FIGUR[k].wand)}<g transform="translate(50 ${k === 'friends' ? 104 : 90}) scale(${k === 'dart' ? .68 : k === 'friends' ? 1 : .76})"><g class="fi">${k === 'friends' ? bogen(0, 62, 82, ['#FF7A59', '#2B1840', '#6C9BFF'][i] || '#FF7A59', st, 0) : FIGUR[k].bild(st, () => st, p)}</g></g></svg>`; };

/* Augen folgen Finger und Maus */
let blickRaf = 0;
function figurBlick(e) {
  if (blickRaf || !$('.fi-k,.we-f')) return;
  blickRaf = requestAnimationFrame(() => { blickRaf = 0; $$('.fi-k,.we-f').forEach(s => { const r = s.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = 3.2 * Math.min(1, d / 50); s.style.setProperty('--px', `${dx / d * k}px`); s.style.setProperty('--py', `${dy / d * k}px`); }); });
}
addEventListener('pointermove', figurBlick, { passive: true }); addEventListener('pointerdown', figurBlick, { passive: true });
