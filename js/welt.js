'use strict';
/* Zentrale · Reihe: alle aktiven Projekte stehen nebeneinander auf der Startseite, jedes immer am selben Platz.
   Licht hat, wer arbeitet. Punkte unter dem Namen zählen die Agenten. Ein Tipp wählt aus, darunter steht, was los ist.
   Die Figuren kommen aus figuren.js, ihr Zustand aus zentrale.js. */

const WE = { wahl: null };
const WE_LICHT = { hinoko: '#E8503A', wavr: '#FF8A2B', buch: '#F0C79A', dart: '#46B384', foto: '#EBD3A6', friends: '#FFC933', jalr: '#C8FF2E', paar: '#FF8FA8', frei: '#B79AE0' };

/* Dunkle Figuren bekommen eine Kante, damit man sie im Dunkeln sieht */
function weBild(k, i, st, p) {
  if (k === 'friends') { const b = bogen(0, [50, 42, 42][i], [82, 64, 60][i], ['#FF7A59', '#2B1840', '#6C9BFF'][i], st, i).replace(/ 30V/, ' 0V').replace(/V30z/, 'V0z'); return i === 1 ? b.replace('stroke="none"', 'stroke="#7F62B8" stroke-width="2"') : b; }
  const b = FIGUR[k].bild(st, () => st, p);
  if (k === 'wavr') return b.replaceAll('#11100F', '#FF8A2B').replaceAll('#FFF4DD', '#17100B');
  if (k === 'buch') return b.replaceAll('#38211A', '#A85A1C').replace('</g>', `</g><circle cx="0" cy="-48" r="37.500" fill="none" stroke="#F0E5D4" stroke-opacity=".5" stroke-width="1.500"/>`);
  if (k === 'dart') return b.replaceAll('#14110E', '#4A423A');
  return b;
}

/* Ein Scheinwerfer: Kegel von oben und ein Lichtfleck am Boden */
const weStrahl = (x, y, s, f, i = 0) => { const v = `url(#we-k-${f.slice(1)})`, k = (o, u) => fl(`M${x - o * s} ${y - 215 * s}h${2 * o * s}L${x + u * s} ${y}a${u * s} ${u * .2 * s} 0 01${-2 * u * s} 0z`, v); return `<g class="we-an" style="animation-delay:${i * .22}s"><g class="we-licht" style="transform-origin:${x}px ${y - 215 * s}px;animation-delay:-${i * 1.7}s">${k(20, 70)}${k(12, 54)}${k(6, 36)}</g><ellipse cx="${x}" cy="${y}" rx="${74 * s}" ry="${15 * s}" fill="${f}" opacity=".12" stroke="none"/><ellipse cx="${x}" cy="${y}" rx="${54 * s}" ry="${10.5 * s}" fill="${f}" opacity=".26" stroke="none"/></g>`; };
const weDefs = farben => `<defs>${wavrVerlauf.replace(/<\/?defs>/g, '')}${[...new Set(farben)].map(f => `<linearGradient id="we-k-${f.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f}" stop-opacity="0"/><stop offset=".45" stop-color="${f}" stop-opacity=".05"/><stop offset="1" stop-color="${f}" stop-opacity=".17"/></linearGradient>`).join('')}</defs>`;

/* Wer steht gerade im Mittelpunkt? Der letzte Tipp, sonst eine neue Antwort, sonst wer zuletzt gearbeitet hat */
const weWahl = l => l.find(o => o.p.id === WE.wahl) || l.find(o => poNeu(o.p.id)) || [...l].sort((a, b) => b.wer.length - a.wer.length || b.z - a.z)[0];
function weReihe() {
  const l = buZimmer().map(buLage), wahl = weWahl(l), proZeile = l.length > 6 ? Math.ceil(l.length / 2) : l.length, zeilen = Math.ceil(l.length / proZeile), H = 196, b = 384 / proZeile, s = Math.min(1, b / 98), oben = Math.max(0, Math.round(142 - 112 * s - 14));   // über den Figuren nur so viel Platz, wie sie brauchen
  const platz = l.map((o, i) => ({ o, k: figurArt(o.p), x: 8 + b * (i % proZeile + .5), y: Math.floor(i / proZeile) * H + 142 })), hell = platz.filter(a => a.o.st === 'arbeit');
  return `<div class="welt"><svg viewBox="0 ${oben} 400 ${zeilen * H - oben}" width="400" height="${zeilen * H - oben}" role="group" aria-label="Projekte">${weDefs(hell.map(a => WE_LICHT[a.k]))}
    ${hell.map((a, i) => weStrahl(a.x, a.y, s * .82, WE_LICHT[a.k], i)).join('')}
    ${platz.map(({ o, k, x, y }) => { const st = o.st === 'zu' ? 'schlaf' : o.st === 'post' ? 'pause' : o.st, an = o === wahl, n = o.wer.length; return `<g class="we-p ${an ? 'an' : ''}" data-akt="weTipp" data-p="${esc(o.p.id)}" role="button" tabindex="0" aria-pressed="${an}" aria-label="${esc(`${o.p.t}, ${buWort[o.st]}`)}">${re(x - b / 2, y - 128, b, 178, 14, 'transparent')}<ellipse class="we-fleck" cx="${x.toFixed(1)}" cy="${y}" rx="${46 * s}" ry="${8 * s}" fill="${WE_LICHT[k]}" stroke="none"/>
      <g transform="translate(${x.toFixed(1)} ${y}) scale(${(k === 'friends' ? s * .74 : k === 'dart' ? s * .86 : k === 'paar' ? s * .94 : s).toFixed(3)})"><g class="we-f ${st} f-${k}"><g class="fi">${k === 'friends' ? [1, 2, 0].map(i => `<g transform="translate(${[0, -36, 36][i]} 0)">${weBild(k, i, st === 'arbeit' && [0, 1, 2].indexOf(i) >= n ? 'pause' : st, o.p)}</g>`).join('') : weBild(k, 0, st, o.p)}</g></g></g>
      <text x="${x.toFixed(1)}" y="${y + 27}" text-anchor="middle" font-size="${proZeile > 5 ? 11.3 : 12.5}" font-weight="600" stroke="none">${esc(o.p.t)}</text>${n ? Array.from({ length: n }, (_, i) => kr((x + (i - (n - 1) / 2) * 9).toFixed(1), y + 39, 2.8, '#7FE3B4', `class="we-dot" style="animation-delay:${i * .3}s"`)).join('') : poNeu(o.p.id) ? kr(x.toFixed(1), y + 39, 3.2, '#E8503A') : ''}</g>`; }).join('')}
  </svg><div id="weInfo">${weInfo(wahl)}</div></div>`;
}
function weInfo(o) {
  if (!o) return '';
  const neu = poListe(o.p.id).find(x => x.neu), zeilen = neu ? [['Neue Antwort', poText(neu.antworten.at(-1).t), buVor(neu.antworten.at(-1).z)]] : o.wer.length ? o.wer.map(w => ['', w.t || buAst(w.ast), buVor(w.z)]) : [['', buSagt(o), '']];
  return `<a class="we-i" href="#/projekt/${esc(o.p.id)}"><span><b>${esc(o.p.t)}<i>${neu ? 'Neue Antwort' : o.wer.length > 1 ? `${o.wer.length} Agenten arbeiten` : o.p.repo || o.st === 'post' ? buWort[o.st] : ''}</i></b>${zeilen.map(([, t, z]) => `<small><span>${esc(t)}</span>${z ? `<em>${z}</em>` : ''}</small>`).join('')}</span>${pfeil()}</a>`;
}
/* Dieselbe Bühne für ein einzelnes Projekt */
function weSolo(o) {
  const k = figurArt(o.p), F = FIGUR[k], n = Math.min(3, Math.max(F.immer || 1, o.wer.length)), s = n > 1 ? .95 : 1.15, l = Array.from({ length: n }, (_, i) => ({ i, st: o.st === 'arbeit' && i >= o.wer.length ? 'pause' : o.st === 'zu' ? 'schlaf' : o.st, x: 200 + (i - (n - 1) / 2) * 88 }));
  return `<svg class="we-solo" viewBox="0 0 400 190" width="400" height="190" aria-hidden="true">${weDefs([WE_LICHT[k]])}${l.filter(a => a.st === 'arbeit').map(a => weStrahl(a.x, 166, s, WE_LICHT[k], a.i)).join('')}${l.map(a => `<g transform="translate(${a.x} 166) scale(${s})"><g class="we-f ${a.st} f-${k}"><g class="fi">${weBild(k, a.i, a.st === 'post' ? 'pause' : a.st, o.p)}</g></g></g>`).join('')}</svg>`;
}
const weHuepf = g => { g.classList.remove('stups'); void g.getBoundingClientRect(); g.classList.add('stups'); try { navigator.vibrate?.(12); } catch { /* egal */ } };
/* Erster Tipp wählt aus, der zweite öffnet das Projekt */
AKT.weTipp = z => {
  if (z.classList.contains('an') && WE.wahl) { location.hash = '#/projekt/' + z.dataset.p; return; }
  WE.wahl = z.dataset.p; $$('.we-p').forEach(g => { const an = g === z; g.classList.toggle('an', an); g.setAttribute('aria-pressed', an); }); weHuepf($('.we-f', z));
  $('#weInfo').innerHTML = weInfo(buLage(prVon(z.dataset.p)));
};
AKT.stups = z => $$('.we-f', z).forEach(weHuepf);
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.we-p')) { e.preventDefault(); AKT.weTipp(e.target); } });
