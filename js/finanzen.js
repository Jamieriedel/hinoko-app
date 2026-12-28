'use strict';
/* Zentrale · Finanzen, Verlauf und messbare Ziele. Die Buchungen selbst stehen in buchung.js. */

const FARBE_EIN = '#2F6DA8', FARBE_AUS = '#E8503A';
function fiMonate() {
  const l = buchungen(); if (!l.length) return [];
  const aus = []; let d = mTag(l[l.length - 1].d.slice(0, 7));
  for (; iso(d) <= heute(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const m = iso(d).slice(0, 7), g = l.filter(x => x.d.startsWith(m)), s = a => g.filter(x => x.art === a).reduce((n, x) => n + wert(x), 0);
    aus.push({ m, ein: s('ein'), aus: s('aus') });
  }
  return aus;
}
/* Einnahmen und Ausgaben nebeneinander */
function doppelSaeulen(feld, monate, reihen) {
  if (!feld) return;
  const W = Math.max(240, feld.clientWidth), H = 232, l = 46, o = 16, u = 28, h = H - o - u, s = (W - l) / monate.length, top = schoenesMax(Math.max(1, ...reihen.flatMap(r => r.w))), bw = Math.max(3, Math.min(14, (s * .66 - 2) / 2));
  const jede = Math.ceil(monate.length / Math.floor((W - l) / 38)), y = w => o + h * (1 - w / top);
  feld.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="Einnahmen und Ausgaben je Monat">
    ${[0, .5, 1].map(p => `<line x1="${l}" x2="${W}" y1="${y(top * p)}" y2="${y(top * p)}"/><text x="${l - 10}" y="${y(top * p) + 4}" text-anchor="end">${kurzZahl(top * p)}</text>`).join('')}
    ${monate.map((m, i) => `<g class="m" data-i="${i}" tabindex="0" role="img" aria-label="${mLang(m)}: ${reihen.map(r => `${r.name} ${eur2(r.w[i])}`).join(', ')}"><rect class="ziel" x="${l + i * s}" y="0" width="${s}" height="${H}" rx="8"/>
      ${reihen.map((r, k) => { const w = r.w[i], b = w > 0 ? Math.max(3, w / top * h) : 0, x = l + i * s + (s - 2 * bw - 2) / 2 + k * (bw + 2), a = o + h - b, e = Math.min(4, b, bw / 2);
        return b ? `<path style="fill:${r.farbe}" d="M${x},${o + h}V${a + e}Q${x},${a} ${x + e},${a}H${x + bw - e}Q${x + bw},${a} ${x + bw},${a + e}V${o + h}Z"/>` : ''; }).join('')}
      ${(monate.length - 1 - i) % jede === 0 ? `<text x="${l + (i + .5) * s}" y="${H - 8}" text-anchor="middle">${mKurz(m)}</text>` : ''}</g>`).join('')}</svg>`;
  tipps(feld, i => `${mLang(monate[i])}${reihen.map(r => `<span><i style="background:${r.farbe}"></i>${r.name} <b>${eur2(r.w[i])}</b></span>`).join('')}`, i => l + (i + .5) * s);
}

/* ================= Finanzen: das Wichtigste auf einen Blick ================= */

SEITEN.finanzen = {
  eng: true, titel: 'Finanzen',
  render() {
    const alle = buchungen(), j = alle.length && !alle.some(x => x.d.startsWith(heute().slice(0, 4))) ? alle[0].d.slice(0, 4) : heute().slice(0, 4), l = alle.filter(x => x.d.startsWith(j)), s = a => l.filter(x => x.art === a).reduce((n, x) => n + wert(x), 0);
    const andere = projekte().map(p => [p, prSumme(p.id)]).filter(([p, g]) => prArt(p) === 'aktiv' || g.l.length), pro = andere.length ? block('Andere Projekte', andere.sort((a, b) => b[1].l.length - a[1].l.length).map(([p, g]) => wegZeile({ ziel: '#/projekt/' + p.id, t: p.t, u: g.l.length ? `${eur2(g.ein)} rein, ${eur2(g.aus)} raus` : 'Noch nichts gebucht', w: g.l.length ? plusMinus(g.erg) : '' })).join('')) : '';
    const knoepfe = `${belegFeld()}<div class="re-hand"><button class="link" data-akt="fiNeu">Ausgabe von Hand eintragen</button></div>`;
    if (!alle.length) return `<p class="lead">Trag deine erste Ausgabe ein oder lies eine Rechnung ein.</p>${knoepfe}${pro}`;
    const letzte = fiListe('ausgaben')[0]?.d, alt = letzte && abstand(letzte) < -40, ohne = l.filter(brauchtBeleg).length, offen = offeneBelege().length, pj = planJahr(), pl = planVon(pj), pr = euerPruefung(euJahr()).length, e = cent(s('ein') - s('aus'));
    return `<div class="h2 fi-s"><div class="h-z"><section class="held hz"><span class="sh-label">${andere.length ? 'hinoko, Ergebnis' : 'Ergebnis'} ${j}</span><strong>${plusMinus(e)}</strong><div class="hz-zwei"><span>Eingenommen <b>${eur(s('ein'))}</b></span><span>Ausgegeben <b>${eur(s('aus'))}</b></span></div>${alt ? `<p>Zu gut gerechnet: Seit dem ${fmtVoll(letzte)} ist keine Ausgabe erfasst.</p>` : ''}</section>
      ${knoepfe}</div>
      <div class="h-p">${block('Zuletzt', alle.slice(0, 4).map(x => `<li class="r">${x.shop ? `<span class="r-t"><b>${esc(buName(x))}</b><small>${wannKurz(x.d)}</small></span>` : `<button class="r-t" data-akt="fiAendern" data-id="${x.id}"><b>${esc(buName(x))}</b><small>${wannKurz(x.d)}</small></button>`}<span class="r-w ${x.art === 'ein' ? 'gut' : ''}">${x.art === 'ein' ? '+' : '−'}${eur2(Math.abs(wert(x)))}</span></li>`).join(''))}</div>
      <div class="h-s">${block('', wegZeile({ ziel: '#/buchungen', t: 'Buchungen und Rechnungen', u: offen ? `${mehrzahl(offen, 'Rechnung', 'Rechnungen')} zuordnen` : ohne ? `${ohne} ohne Rechnung in ${j}` : 'Alles belegt', heiss: !!offen })
        + wegZeile({ ziel: '#/plan', t: 'Finanzplan', u: pl ? `${pj}: ${plusMinus(planRechnen(pj).ergebnis)} geplant` : `Noch keiner für ${pj}` })
        + wegZeile({ ziel: '#/euer', t: 'Steuer und EÜR', u: pr ? `${euJahr()}: ${mehrzahl(pr, 'Punkt', 'Punkte')} zu klären` : `${euJahr()}: vollständig` })
        + wegZeile({ ziel: '#/verlauf', t: 'Verlauf und Kosten' }))}</div>${pro ? `<div class="h-u">${pro}</div>` : ''}</div>`;
  },
};

/* ================= Verlauf und Kosten ================= */

SEITEN.verlauf = {
  titel: 'Verlauf',
  rechts: () => buchungen().length ? jahrWahl() : '',
  render() {
    const alle = buchungen(), l = alle.filter(x => imJahr(x.d));
    if (!alle.length) return '<p class="lead">Noch keine Buchungen.</p>';
    const s = f => l.filter(f).reduce((a, x) => a + wert(x), 0), ein = s(x => x.art === 'ein'), aus = s(x => x.art === 'aus'), erg = ein - aus, kat = {}, jetzt = heute().slice(0, 4), g = S.finanzen.grenze || 25000;
    for (const x of l) if (x.art === 'aus') kat[x.k || 'Sonstiges'] = (kat[x.k || 'Sonstiges'] || 0) + wert(x);
    const k = Object.entries(kat).sort((a, b) => b[1] - a[1]), einJahr = alle.filter(x => x.art === 'ein' && x.d.startsWith(jetzt)).reduce((a, x) => a + x.b, 0), ohne = l.filter(brauchtBeleg).length, b = S.finanzen.beutel;
    return `<div class="sh">
      <div class="sh-oben"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">Ergebnis ${FI.jahr === 'alle' ? 'seit Gründung' : FI.jahr}</span><strong>${plusMinus(erg)}</strong><span class="sh-neben">Einnahmen minus erfasste Ausgaben</span></div>
          <div class="sh-legende"><span><i style="background:${FARBE_EIN}"></i>Einnahmen</span><span><i style="background:${FARBE_AUS}"></i>Ausgaben</span></div></div><div class="sh-chart" id="fiChart"></div></section>
        <div class="sh-seite">
          <section class="sh-karte"><span class="sh-label">Einnahmen</span><strong>${eur(ein)}</strong><span class="sh-neben">${S.shop ? 'Shop mit Versand und direkt' : 'direkt verkauft'}</span></section>
          <section class="sh-karte"><span class="sh-label">Ausgaben</span><strong>${eur(aus)}</strong>${ohne ? `<button class="sh-link" data-akt="buFilter" data-k="ohne">${ohne} ohne Rechnung</button>` : '<span class="sh-neben">alle mit Rechnung</span>'}</section>
          <section class="sh-karte"><span class="sh-label">Kleinunternehmergrenze ${jetzt}</span><strong>${komma(einJahr / g * 100)} %</strong><div class="sh-spur"><i style="width:${Math.min(100, einJahr / g * 100)}%"></i></div><span class="sh-neben">${eur(einJahr)} von ${eur(g)}, nur hinoko. Andere Selbstständigkeit zählt mit.</span></section></div></div>
      <div class="sh-unten gleich">
        <section class="sh-karte"><h2>Wofür das Geld ging</h2><ul class="sh-quellen">${k.map(([n, w]) => `<li><span>${esc(n)}</span><b>${eur(w)}</b><div class="sh-spur"><i style="width:${w / k[0][1] * 100}%"></i></div></li>`).join('') || '<li>Noch keine Ausgaben.</li>'}</ul></section>
        ${b ? `<section class="sh-karte"><h2>Was ein Beutel bringt</h2><table class="sh-tab zweier"><tbody><tr><td>Verkaufspreis</td><td>${eur2(b.preis)}</td></tr>${b.kosten.map(([t, w]) => `<tr><td>${esc(t)}</td><td>− ${eur2(w)}</td></tr>`).join('')}<tr class="summe"><td>Bleibt vor Versand</td><td>${eur2(b.preis - b.kosten.reduce((a, x) => a + x[1], 0))}</td></tr></tbody></table>
          <p class="sh-neben" style="margin-top:14px">Rechenwert im Schnitt mit Versand: ${eur(b.rechenwert).replace(',00', '')} pro Beutel. Bei ${eur(b.fixkosten).replace(',00', '')} Fixkosten im Monat sind rund ${Math.ceil(b.fixkosten / b.rechenwert)} Beutel nötig, damit sie gedeckt sind.</p></section>` : ''}</div></div>`;
  },
  nach() { const l = fiMonate().filter(m => imJahr(m.m)); doppelSaeulen($('#fiChart'), l.map(m => m.m), [{ name: 'Einnahmen', farbe: FARBE_EIN, w: l.map(m => m.ein) }, { name: 'Ausgaben', farbe: FARBE_AUS, w: l.map(m => m.aus) }]); },
};

/* ================= Ziele ================= */

const naechstesZiel = () => { const w = S.finanzen.weg, m = heute().slice(0, 7); return w.find(x => x.bis >= m) || w[w.length - 1]; };
const ziListe = () => { const e = fiEigen(); return [...S.finanzen.ziele, ...e.ziele].filter(z => !e.weg.includes(z.id)).map(z => ({ ...z, ist: e.stand[z.id] ?? z.ist ?? null })); };
const beutelSchnitt = () => { const l = shopMonate().filter(m => m.beutel !== null).slice(-3); return l.length ? l.reduce((a, m) => a + m.beutel, 0) / l.length : 0; };
SEITEN.ziele = {
  titel: 'Messbare Ziele',
  render() {
    const w = S.finanzen.weg, jetzt = heute().slice(0, 7), n = naechstesZiel(), schnitt = beutelSchnitt(), p = Math.min(100, schnitt / n.beutel * 100);
    const gruppen = [...new Set(ziListe().map(z => z.bis))].sort(), ganz = x => Number.isInteger(x) ? String(x) : komma(x);
    const zeile = z => { const ja = z.soll === 1, fertig = (z.ist || 0) >= z.soll;
      return `<li class="${fertig ? 'fertig' : ''}">${ja ? `<label class="sh-haken"><input type="checkbox" data-wechsel="ziHaken" data-id="${z.id}" ${fertig ? 'checked' : ''}><span>${esc(z.t)}</span></label>`
        : `<span>${esc(z.t)}</span><label class="sh-ist"><input type="number" inputmode="numeric" min="0" step="1" data-wechsel="ziIst" data-id="${z.id}" value="${z.ist ?? ''}" placeholder="?" aria-label="Aktueller Stand: ${esc(z.t)}"> von ${fmtZahl(z.soll)}</label>`}
        <button class="sh-x" data-akt="ziWeg" data-id="${z.id}" aria-label="${esc(z.t)} entfernen" title="Entfernen">×</button>${ja ? '' : `<div class="sh-spur"><i style="width:${Math.min(100, (z.ist || 0) / z.soll * 100)}%"></i></div>`}</li>`; };
    return `<div class="sh"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">Nächstes Ziel bis Ende ${mLang(n.bis)}</span><strong>${n.beutel} Beutel im Monat</strong><span class="sh-neben">Aktuell ${ganz(schnitt)} im Schnitt der letzten drei Monate</span></div></div>
        <div class="sh-spur gross"><i style="width:${p}%"></i></div><div class="sh-chart" id="ziChart"></div></section>
      <div class="sh-unten gleich">${gruppen.map(g => `<section class="sh-karte"><h2>Bis Ende ${mLang(g)}</h2><ul class="sh-ziele">${ziListe().filter(z => z.bis === g).map(zeile).join('')}</ul></section>`).join('')}</div>
      <section class="sh-karte"><h2>Der Weg bis ${w[w.length - 1].bis.slice(0, 4)}</h2><ol class="sh-weg">${w.map(x => `<li class="${x === n ? 'an' : x.bis < jetzt ? 'war' : ''}"><small>Ende ${mLang(x.bis)}</small><b>${x.beutel}</b><span>Beutel im Monat</span>${x.t ? `<p>${esc(x.t)}</p>` : ''}</li>`).join('')}</ol>
        <p class="sh-neben">${esc(S.finanzen.pruefpunkt || '')}</p></section>
      <button class="knopf leise" style="justify-self:start" data-akt="ziNeu">Eigenes Ziel hinzufügen</button></div>`;
  },
  nach() {
    const n = naechstesZiel(), l = shopMonate().slice(-12), lauf = heute().slice(0, 7);
    saeulen($('#ziChart'), l.map(m => ({ w: m.beutel || 0, kurz: mKurz(m.m), lang: mLang(m.m) + (m.m === lauf ? ', läuft noch' : ''), blass: m.m === lauf })), { titel: 'Verkaufte Beutel je Monat', linie: n.beutel <= 40 ? { w: n.beutel, name: 'Ziel ' + n.beutel } : null });
  },
};
const ziStand = (id, w) => { fiEigen().stand[id] = w; speichereEinstellungen(); bleib(); };
EIN.ziHaken = z => ziStand(z.dataset.id, z.checked ? 1 : 0);
EIN.ziIst = z => ziStand(z.dataset.id, z.value === '' ? null : Math.max(0, Number(z.value)));
AKT.ziWeg = async z => {
  const x = ziListe().find(y => y.id === z.dataset.id), e = fiEigen(); if (!x) return;
  if (!await frage('Ziel entfernen?', `„${esc(x.t)}“ verschwindet aus der Liste.`, 'Entfernen')) return;
  const i = e.ziele.findIndex(y => y.id === x.id); if (i >= 0) e.ziele.splice(i, 1); else e.weg.push(x.id);
  fiSpeichern('Ziel entfernt.');
};
AKT.ziNeu = async () => {
  const ok = await dialog(`<form method="dialog"><h2>Eigenes Ziel</h2><label class="m-feld">Ziel<input type="text" id="gT" maxlength="70" placeholder="z. B. Instagram-Follower" autocomplete="off" required></label>
    <div class="m-zwei"><label class="m-feld">Zielwert<input type="number" id="gS" min="1" step="1" inputmode="numeric" value="1" required></label>
    <label class="m-feld">Bis Ende<select id="gB">${Array.from({ length: 25 }, (_, i) => { const n = new Date(), m = iso(new Date(n.getFullYear(), n.getMonth() + i, 1)).slice(0, 7); return `<option value="${m}" ${m === naechstesZiel().bis ? 'selected' : ''}>${mLang(m)}</option>`; }).join('')}</select></label></div><p class="ruhig">Bei 1 wird daraus ein Punkt zum Abhaken.</p>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  const t = $('#gT')?.value.trim(), s = Number($('#gS')?.value), b = $('#gB')?.value;
  if (ok !== 'ja' || !t || !(s >= 1) || !/^\d{4}-\d{2}$/.test(b)) return;
  fiEigen().ziele.push({ id: neueId(), t, soll: s, bis: b }); fiSpeichern('Ziel gespeichert.');
};
