'use strict';
/* hinoko · Studio: ein dunkler Raum mit allen Projekten. Licht hat, wer arbeitet.
   Vorne im Scheinwerfer stehen die, die gerade dran sind. Dahinter im Halbdunkel, wer heute schon etwas getan hat. Ganz hinten schläft der Rest.
   Die Figuren kommen aus figuren.js, ihr Zustand aus zentrale.js. */

const WELT = 'Studio';
const WE = { wo: {}, wahl: null, reihe: [], w: 400, h: 500 };
const WE_LICHT = { hinoko: '#E8503A', wavr: '#FF8A2B', buch: '#F0C79A', dart: '#46B384', foto: '#EBD3A6', friends: '#FFC933', frei: '#B79AE0' };
const weMedien = matchMedia('(min-width:760px)'), weRuhig = matchMedia('(prefers-reduced-motion:reduce)');
weMedien.addEventListener('change', () => { WE.wo = {}; if (S.seite === 'zentrale') bleib(); });

/* Dunkle Figuren bekommen eine Kante, damit man sie im Dunkeln sieht */
function weBild(k, i, st, p) {
  if (k === 'friends') { const b = bogen(0, [50, 42, 42][i], [82, 64, 60][i], ['#FF7A59', '#2B1840', '#6C9BFF'][i], st, i).replace(/ 30V/, ' 0V').replace(/V30z/, 'V0z'); return i === 1 ? b.replace('stroke="none"', 'stroke="#7F62B8" stroke-width="2"') : b; }
  const b = FIGUR[k].bild(st, () => st, p);
  if (k === 'wavr') return b.replaceAll('#11100F', '#FF8A2B').replaceAll('#FFF4DD', '#17100B');
  if (k === 'buch') return b.replaceAll('#38211A', '#A85A1C').replace('</g>', `</g><circle cx="0" cy="-48" r="37.500" fill="none" stroke="#F0E5D4" stroke-opacity=".5" stroke-width="1.500"/>`);
  if (k === 'dart') return b.replaceAll('#14110E', '#4A423A');
  return b;
}

/* ---------- Aufstellung ---------- */

function weLeute(l) {
  const aus = [];
  for (const o of l) {
    const k = figurArt(o.p), F = FIGUR[k], n = Math.min(3, Math.max(F.immer || 1, o.wer.length));
    for (let i = 0; i < n; i++) aus.push({ id: `${o.p.id}-${i}`, o, k, i, st: o.st === 'arbeit' && i >= o.wer.length ? 'pause' : o.st === 'zu' ? 'schlaf' : o.st, name: F.namen[i] || o.p.t, tut: o.wer[i] });
  }
  return aus;
}
const weBreite = t => [...t].reduce((n, c) => n + (/[WMÄAO]/.test(c) ? 9.500 : /[ilj.,' ]/.test(c) ? 3.600 : 6.800), 0);
/* Stellt Leute in einer Reihe auf. Gleiche Projekte rücken zusammen und teilen sich ein Schild. */
function weReihe(l, y, s) {
  const gr = []; for (const a of l) { const g = gr.at(-1); if (g?.o === a.o) g.l.push(a); else gr.push({ o: a.o, l: [a] }); }
  const eng = 78 * s, luft = 26; for (const g of gr) g.b = Math.max(g.l.length * eng, weBreite(g.o.p.t) + 6);
  const ganz = gr.reduce((n, g) => n + g.b, 0) + luft * (gr.length - 1), f = Math.min(1, (WE.w - 60) / ganz); let x = (WE.w - ganz * f) / 2;
  for (const g of gr) { const m = x + g.b * f / 2; g.x = m; g.y = y; g.l.forEach((a, i) => { a.ziel = [m + (i - (g.l.length - 1) / 2) * eng * f, y, s * Math.max(.8, f)]; }); x += (g.b + luft) * f; }
  return gr;
}
function weStellen(lagen) {
  const breit = weMedien.matches, alle = weLeute(lagen), an = alle.filter(a => a.st === 'arbeit' || a.st === 'post'), mitte = alle.filter(a => a.st === 'pause'), hinten = alle.filter(a => a.st === 'schlaf'), max = breit ? 7 : 4, schilder = [];
  WE.w = breit ? 620 : 400; const teile = (l, n) => l.length ? Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, (i + 1) * n)) : [];
  let y = 40;
  for (const r of teile(hinten, breit ? 9 : 5)) { y += 62; schilder.push(...weReihe(r, y, .5)); y += 26; }
  for (const r of teile(mitte, breit ? 8 : 5)) { y += an.length ? 78 : 96; schilder.push(...weReihe(r, y, an.length ? .7 : .86)); y += 28; }
  for (const r of teile(an, max)) { y += an.length <= max ? 150 : 122; schilder.push(...weReihe(r, y, an.length <= max ? 1.12 : .92).map(g => ({ ...g, an: true }))); y += 30; }
  WE.h = Math.max(breit ? 360 : 400, y + 26); const rest = (WE.h - y - 26) / 2;   // wenige Leute stehen mittig
  if (rest > 0) { for (const a of alle) a.ziel[1] += rest; for (const g of schilder) g.y += rest; }
  WE.reihe = alle; return { an, schilder };
}
const weFigur = a => `<g class="we-f ${a.st} f-${a.k}" id="we-${esc(a.id)}" data-akt="weTipp" data-id="${esc(a.id)}"><circle cx="0" cy="-42" r="50" fill="transparent" stroke="none"/><g class="fi">${weBild(a.k, a.i, a.st === 'post' ? 'pause' : a.st, a.o.p)}</g>${a.st === 'post' ? kr(30, -88, 7, '#E8503A') : ''}</g>`;
/* Ein Scheinwerfer: Kegel von oben und ein Lichtfleck am Boden */
const weStrahl = (x, y, s, f, i = 0) => `<g class="we-licht" style="transform-origin:${x}px ${y - 230 * s}px;animation-delay:-${i * 1.7}s">${fl(`M${x - 16 * s} ${y - 230 * s}h${32 * s}L${x + 62 * s} ${y}a${62 * s} ${13 * s} 0 01${-124 * s} 0z`, `url(#we-k-${f.slice(1)})`)}</g><ellipse cx="${x}" cy="${y}" rx="${62 * s}" ry="${13 * s}" fill="${f}" opacity=".3" stroke="none"/>`;
const weDefs = farben => `<defs>${wavrVerlauf.replace(/<\/?defs>/g, '')}${[...new Set(farben)].map(f => `<linearGradient id="we-k-${f.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f}" stop-opacity="0"/><stop offset=".45" stop-color="${f}" stop-opacity=".08"/><stop offset="1" stop-color="${f}" stop-opacity=".34"/></linearGradient>`).join('')}</defs>`;

function weSzene(lagen) {
  const { an, schilder } = weStellen(lagen), { w, h } = WE;
  for (const id of Object.keys(WE.wo)) if (!WE.reihe.some(a => a.id === id)) delete WE.wo[id];
  const licht = a => WE_LICHT[a.k], hell = an.filter(a => a.st === 'arbeit');
  return `<div class="welt"><svg viewBox="0 0 ${w} ${h.toFixed(0)}" width="${w}" height="${h.toFixed(0)}" role="img" aria-label="${WELT}: ${esc(buSumme(lagen))}">${weDefs(hell.map(licht))}
    <rect class="we-boden" x="0" y="0" width="${w}" height="${h}" fill="transparent" stroke="none"/>
    <g pointer-events="none">${hell.map((a, i) => weStrahl(a.ziel[0], a.ziel[1], a.ziel[2], licht(a), i)).join('')}</g>
    <g id="we-leute">${[...WE.reihe].sort((a, b) => a.ziel[1] - b.ziel[1]).map(weFigur).join('')}</g>
    <g pointer-events="none">${schilder.map(g => `<text x="${g.x.toFixed(1)}" y="${(g.y + (g.an ? 30 : 21)).toFixed(1)}" text-anchor="middle" font-size="${g.an ? 15 : 12.5}" font-weight="${g.an ? 600 : 500}" fill="${g.an ? '#FFFFF9' : '#9C8C7E'}" stroke="none">${esc(g.o.p.t)}${poNeu(g.o.p.id) ? '<tspan fill="#E8503A"> ●</tspan>' : ''}</text>`).join('')}</g>
  </svg><div id="weInfo">${weInfo()}</div></div>`;
}
/* Dieselbe Bühne für ein einzelnes Projekt */
function weSolo(o) {
  const k = figurArt(o.p), F = FIGUR[k], n = Math.min(3, Math.max(F.immer || 1, o.wer.length)), s = n > 1 ? .95 : 1.15, l = Array.from({ length: n }, (_, i) => ({ i, st: o.st === 'arbeit' && i >= o.wer.length ? 'pause' : o.st === 'zu' ? 'schlaf' : o.st, x: 200 + (i - (n - 1) / 2) * 88 }));
  return `<svg class="we-solo" viewBox="0 0 400 190" width="400" height="190" aria-hidden="true">${weDefs([WE_LICHT[k]])}${l.filter(a => a.st === 'arbeit').map(a => weStrahl(a.x, 166, s, WE_LICHT[k], a.i)).join('')}${l.map(a => `<g transform="translate(${a.x} 166) scale(${s})"><g class="we-f ${a.st} f-${k}"><g class="fi">${weBild(k, a.i, a.st === 'post' ? 'pause' : a.st, o.p)}</g></g></g>`).join('')}</svg>`;
}
/* Unten im Bild: wer ausgewählt ist und was er gerade macht */
function weInfo() {
  const a = WE.reihe.find(x => x.id === WE.wahl) || WE.reihe.filter(x => x.st === 'arbeit').sort((x, y) => y.tut.z - x.tut.z)[0];
  if (!a) return '<p class="we-i leer">Gerade ist Ruhe.</p>';
  const o = a.o, t = a.tut ? a.tut.t || buAst(a.tut.ast) : a.st === 'pause' && o.st === 'arbeit' ? 'Schaut zu.' : buSagt(o);
  return `<a class="we-i" href="#/projekt/${esc(o.p.id)}"><span><b>${esc(a.name)} <i>${esc(o.p.t)}</i></b><small>${esc(t)}</small></span>${a.tut ? `<em>${gross(buVor(a.tut.z))}</em>` : ''}${pfeil()}</a>`;
}
const weZeigInfo = () => { const i = $('#weInfo'); if (i) i.innerHTML = weInfo(); };

/* ---------- Bewegung ---------- */

const weSetz = (g, x, y, s) => { g.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`; };
function weGeh(a, x, y, s, tempo = 60) {
  const g = document.getElementById('we-' + a.id); if (!g) return;
  const [ax, ay] = WE.wo[a.id] || a.ziel, weit = Math.hypot(x - ax, y - ay); WE.wo[a.id] = [x, y, s];
  const t = weit < 2 || weRuhig.matches ? 0 : Math.min(4, Math.max(.5, weit / tempo));
  g.style.transitionDuration = t + 's'; weSetz(g, x, y, s); if (!t) return;
  g.classList.add('geht'); clearTimeout(g._uhr); g._uhr = setTimeout(() => g.classList.remove('geht'), t * 1000);
}
/* Nach jedem Zeichnen: erst dorthin, wo alle zuletzt waren, dann an den neuen Platz */
function weStart() {
  const neu = [];
  for (const a of WE.reihe) { const g = document.getElementById('we-' + a.id); if (!g) continue; const alt = WE.wo[a.id]; g.style.transitionDuration = '0s'; weSetz(g, ...(alt || a.ziel)); if (!alt) WE.wo[a.id] = [...a.ziel]; else if (alt.some((z, i) => Math.abs(z - a.ziel[i]) > .01)) neu.push(a); }
  if (neu.length) { document.getElementById('we-leute')?.getBoundingClientRect(); requestAnimationFrame(() => neu.forEach(a => weGeh(a, ...a.ziel))); }
}
const weHuepf = g => { g.classList.remove('stups'); void g.getBoundingClientRect(); g.classList.add('stups'); try { navigator.vibrate?.(12); } catch { /* egal */ } };
AKT.weTipp = z => { WE.wahl = z.dataset.id; weHuepf(z); weZeigInfo(); };
AKT.stups = z => $$('.we-f', z).forEach(weHuepf);
/* Tipp auf den Boden: Dort geht kurz ein Licht an, und wer gerade nichts zu tun hat, kommt rüber */
let weZurueck = 0;
document.addEventListener('click', e => {
  if (!e.target.classList?.contains('we-boden')) return;
  const svg = e.target.ownerSVGElement, r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * WE.w, y = Math.max(90, Math.min(WE.h - 24, (e.clientY - r.top) / r.height * WE.h)), l = WE.reihe.filter(a => a.st === 'pause');
  $('.we-spot', svg)?.remove(); document.getElementById('we-leute').insertAdjacentHTML('beforebegin', `<ellipse class="we-spot" cx="${x}" cy="${y}" rx="${46 + l.length * 12}" ry="${12 + l.length * 2}" fill="#FFFFF9" stroke="none" pointer-events="none"/>`);
  l.forEach((a, i) => weGeh(a, Math.max(24, Math.min(WE.w - 24, x + (i - (l.length - 1) / 2) * 44)), y + (i % 2) * 7, a.ziel[2], 170));
  clearTimeout(weZurueck); weZurueck = setTimeout(() => { $('.we-spot')?.remove(); if (S.seite === 'zentrale') WE.reihe.filter(a => a.st === 'pause').forEach(a => weGeh(a, ...a.ziel, 90)); }, 4200);
});
