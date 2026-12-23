'use strict';
/* POSTZENTRALE · Finanzen und Ziele. Grundstock ist finanzen.json; was du in der App
   ergänzt, änderst oder entfernst, liegt in den Einstellungen (S.einstellungen.finanz). */

const FI = { jahr: 'alle', mehr: false };
const eur2 = n => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0);
const fiEigen = () => { const e = S.einstellungen.finanz ??= {}; e.ausgaben ??= []; e.einnahmen ??= []; e.weg ??= []; e.ziele ??= []; e.stand ??= {}; e.dauer ??= []; return e; };
/* Monatliche Posten werden bis heute automatisch gebucht. Einzelne Monate lassen sich entfernen, der Rest läuft weiter. */
const fiDauer = () => fiEigen().dauer.flatMap(x => {
  const aus = [], s = tag(x.ab), ende = x.bis && x.bis < heute() ? x.bis : heute();
  for (let i = 0; i < 240; i++) {
    const letzter = new Date(s.getFullYear(), s.getMonth() + i + 1, 0).getDate(), d = iso(new Date(s.getFullYear(), s.getMonth() + i, Math.min(s.getDate(), letzter)));
    if (d > ende) break;
    aus.push({ id: `${x.id}_${d.slice(0, 7)}`, d, t: x.t, k: x.k, b: x.b, dauer: x.id });
  }
  return aus;
});
const fiListe = art => { const e = fiEigen(); return [...S.finanzen[art], ...e[art], ...(art === 'ausgaben' ? fiDauer() : [])].filter(x => !e.weg.includes(x.id)).sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id)); };
const imJahr = m => FI.jahr === 'alle' || m.startsWith(FI.jahr);
const neueId = () => 'n' + Date.now().toString(36);
const fmtVoll = d => new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(tag(d));

/* Was im Shop einging: inklusive Versand. Fehlt der Wert, zählt der Nettoumsatz. */
const shopEin = m => m.brutto ?? m.umsatz ?? 0;
function fiMonate() {
  const aus = fiListe('ausgaben'), ein = fiListe('einnahmen'), shop = Object.fromEntries(shopMonate().map(m => [m.m, m]));
  const erster = [...aus, ...ein].map(x => x.d.slice(0, 7)).concat(Object.keys(shop)).sort()[0], l = [];
  for (let d = mTag(erster); iso(d) <= heute(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const m = iso(d).slice(0, 7), s = x => x.filter(y => y.d.startsWith(m)).reduce((a, y) => a + y.b, 0);
    l.push({ m, ein: (shop[m] ? shopEin(shop[m]) : 0) + s(ein), aus: s(aus) });
  }
  return l;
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

/* ================= Finanzen ================= */

const FARBE_EIN = '#2F6DA8', FARBE_AUS = '#E8503A';
SEITEN.finanzen = {
  titel: 'Finanzen',
  rechts: () => { const j = [...new Set(fiMonate().map(m => m.m.slice(0, 4)))]; return `<select class="chip" data-wechsel="fiJahr" aria-label="Zeitraum">${[['alle', 'Gesamt'], ...j.map(x => [x, x])].map(([k, t]) => `<option value="${k}" ${FI.jahr === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`; },
  render() {
    const mon = fiMonate(), l = mon.filter(m => imJahr(m.m)), ein = l.reduce((a, m) => a + m.ein, 0), aus = l.reduce((a, m) => a + m.aus, 0), erg = ein - aus;
    const liste = fiListe('ausgaben'), jahrListe = liste.filter(x => imJahr(x.d)), kat = S.finanzen.kategorien.map(k => [k, jahrListe.filter(x => x.k === k).reduce((a, x) => a + x.b, 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    const b = S.finanzen.beutel, kosten = b.kosten.reduce((a, x) => a + x[1], 0), jetzt = heute().slice(0, 4), einJahr = mon.filter(m => m.m.startsWith(jetzt)).reduce((a, m) => a + m.ein, 0), g = S.finanzen.grenze;
    const letzte = liste[0]?.d, tageAlt = letzte ? Math.round((tag(heute()) - tag(letzte)) / 864e5) : 0, sicht = FI.mehr ? jahrListe : jahrListe.slice(0, 8);
    const andere = fiListe('einnahmen').filter(x => imJahr(x.d));
    return `<div class="sh">
      ${tageAlt > 40 ? `<div class="sh-warn"><p><b>Seit dem ${fmtVoll(letzte)} ist keine Ausgabe erfasst.</b> Das Ergebnis sieht dadurch besser aus, als es ist.</p><button class="sh-link" data-akt="fiNeu">Ausgabe eintragen</button></div>` : ''}
      <div class="sh-oben"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">Ergebnis ${FI.jahr === 'alle' ? 'seit Gründung' : FI.jahr}</span><strong>${erg < 0 ? '−' : ''}${eur(Math.abs(erg))}</strong><span class="sh-neben">Einnahmen minus erfasste Ausgaben</span></div>
          <div class="sh-legende"><span><i style="background:${FARBE_EIN}"></i>Einnahmen</span><span><i style="background:${FARBE_AUS}"></i>Ausgaben</span></div></div><div class="sh-chart" id="fiChart"></div></section>
        <div class="sh-seite">
          <section class="sh-karte"><span class="sh-label">Einnahmen</span><strong>${eur(ein)}</strong><span class="sh-neben">Shop mit Versand${andere.length ? ' und bar' : ''}</span></section>
          <section class="sh-karte"><span class="sh-label">Ausgaben</span><strong>${eur(aus)}</strong><span class="sh-neben">${jahrListe.length} Posten</span></section>
          <section class="sh-karte"><span class="sh-label">Kleinunternehmergrenze ${jetzt}</span><strong>${komma(einJahr / g * 100)} %</strong><div class="sh-spur"><i style="width:${Math.min(100, einJahr / g * 100)}%"></i></div><span class="sh-neben">${eur(einJahr)} von ${eur(g)}</span></section></div></div>
      <div class="sh-unten gleich">
        <section class="sh-karte"><h2>Wofür das Geld ausgegeben wurde</h2><ul class="sh-quellen">${kat.map(([k, w]) => `<li><span>${esc(k)}</span><b>${eur(w)}</b><div class="sh-spur"><i style="width:${w / kat[0][1] * 100}%"></i></div></li>`).join('') || '<li>Noch keine Ausgaben.</li>'}</ul></section>
        <section class="sh-karte"><h2>Was ein Beutel bringt</h2><table class="sh-tab zweier"><tbody><tr><td>Verkaufspreis</td><td>${eur2(b.preis)}</td></tr>${b.kosten.map(([t, w]) => `<tr><td>${esc(t)}</td><td>− ${eur2(w)}</td></tr>`).join('')}<tr class="summe"><td>Bleibt vor Versand</td><td>${eur2(b.preis - kosten)}</td></tr></tbody></table>
          <p class="sh-neben" style="margin-top:14px">Rechenwert im Schnitt mit Versand: ${eur(b.rechenwert).replace(',00', '')} pro Beutel. Bei ${eur(b.fixkosten).replace(',00', '')} Fixkosten im Monat sind rund ${Math.ceil(b.fixkosten / b.rechenwert)} Beutel nötig, damit sie gedeckt sind.</p></section></div>
      <section class="sh-karte"><div class="sh-reihe"><h2>Ausgaben</h2><span class="luft"></span><button class="knopf leise klein" data-akt="fiCsv">Als CSV</button><button class="knopf klein" data-akt="fiNeu">Neu</button></div>
        <div class="sh-posten">${sicht.map(x => fiZeile(x, 'ausgaben')).join('') || '<p class="sh-neben">Keine Ausgaben in diesem Zeitraum.</p>'}</div>
        ${jahrListe.length > 8 ? `<button class="sh-link" data-akt="fiMehr">${FI.mehr ? 'Weniger zeigen' : `Alle ${jahrListe.length} zeigen`}</button>` : ''}</section>
      <section class="sh-karte"><div class="sh-reihe"><h2>Einnahmen außerhalb des Shops</h2><span class="luft"></span><button class="knopf leise klein" data-akt="fiNeuEin">Neu</button></div>
        <div class="sh-posten">${andere.map(x => fiZeile(x, 'einnahmen')).join('') || '<p class="sh-neben">Keine in diesem Zeitraum.</p>'}</div></section></div>`;
  },
  nach() { const l = fiMonate().filter(m => imJahr(m.m)); doppelSaeulen($('#fiChart'), l.map(m => m.m), [{ name: 'Einnahmen', farbe: FARBE_EIN, w: l.map(m => m.ein) }, { name: 'Ausgaben', farbe: FARBE_AUS, w: l.map(m => m.aus) }]); },
};
function fiZeile(x, art) {
  return `<div class="sh-p"><time>${fmtVoll(x.d)}</time><button class="sh-ptext" data-akt="fiAendern" data-art="${art}" data-id="${x.id}"><b>${esc([x.l, x.t].filter(Boolean).join(' · '))}</b><small>${esc(x.k || 'Bar oder direkt')}${x.dauer ? ' · monatlich' : ''}${x.p ? ` · <em>${esc(x.p)}</em>` : ''}</small></button>${x.beleg ? `<button class="m-beleg" data-akt="fiBeleg" data-p="${esc(x.beleg)}">Beleg</button>` : ''}<strong>${eur2(x.b)}</strong></div>`;
}
EIN.fiJahr = z => { FI.jahr = z.value; FI.mehr = false; bleib(); };
AKT.fiMehr = () => { FI.mehr = !FI.mehr; bleib(); };
const fiSpeichern = t => { speichereEinstellungen(); bleib(); toast(t); };
/* „12,50“, „12.50“ und „1.234,50 €“ */
const betrag = s => { s = String(s || '').replace(/[^\d.,]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return Math.round(Number(s) * 100) / 100; };
async function fiForm(aus, x) {
  const alt = fiListe(aus ? 'ausgaben' : 'einnahmen'), namen = [...new Set(alt.map(y => y.t))].slice(0, 60);
  const ok = await dialog(`<form method="dialog"><h2>${x ? (aus ? 'Ausgabe' : 'Einnahme') + ' ändern' : aus ? 'Neue Ausgabe' : 'Neue Einnahme'}</h2>
    <label class="m-feld gross">Betrag in Euro<input type="text" id="fB" inputmode="decimal" value="${x ? komma(x.b, 2) : ''}" placeholder="0,00" autocomplete="off" required></label>
    <label class="m-feld">Wofür<input type="text" id="fT" maxlength="80" list="fL" data-ein="fiName" value="${esc(x?.t || '')}" placeholder="${aus ? 'z. B. DHL Porto' : 'z. B. Barverkauf Markt'}" autocomplete="off" required></label><datalist id="fL">${namen.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="m-zwei"><label class="m-feld">Datum<input type="date" id="fD" value="${x?.d || heute()}" max="${heute()}" required></label>
    ${aus ? `<label class="m-feld">Kategorie<select id="fK">${S.finanzen.kategorien.map(k => `<option ${k === x?.k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>` : ''}</div>
    ${aus && !x ? '<label class="schalter"><input type="checkbox" id="fM">Wiederholt sich jeden Monat</label>' : ''}
    ${aus ? `<label class="m-feld">${x?.beleg ? 'Beleg ersetzen' : 'Foto vom Beleg'}<input type="file" id="fF" accept="image/*"></label>` : ''}
    <div class="reihe ende">${x ? '<button class="knopf rot" value="weg" formnovalidate>Entfernen</button>' : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') return 'weg';
  const t = $('#fT')?.value.trim(), b = betrag($('#fB')?.value);
  if (ok !== 'ja' || !t) return;
  if (!(b > 0)) return toast('Der Betrag war nicht lesbar. Nichts gespeichert.');
  const neu = { ...(x || {}), id: neueId(), d: $('#fD').value || heute(), t, b, ...(aus ? { k: $('#fK').value } : {}) }, foto = $('#fF')?.files[0], e = fiEigen(), art = aus ? 'ausgaben' : 'einnahmen', monatlich = $('#fM')?.checked;
  if (foto) { try { neu.beleg = await dateiNeu('beleg', neu.id, foto.name || 'Beleg.jpg', foto); } catch (err) { return toast(err.message); } }
  if (monatlich) { const { d, ...rest } = neu; e.dauer.push({ ...rest, ab: d }); return fiSpeichern('Wird ab jetzt jeden Monat gebucht.'); }
  if (x) { const i = e[art].findIndex(y => y.id === x.id); if (i >= 0) { neu.id = x.id; e[art][i] = neu; } else { e.weg.push(x.id); e[art].push(neu); } if (foto && x.beleg) dateiEntfernen(x.beleg).catch(() => {}); }
  else e[art].push(neu);
  fiSpeichern(x ? 'Geändert.' : aus ? 'Ausgabe gespeichert.' : 'Einnahme gespeichert.');
}
/* Bekannter Name: Kategorie vom letzten Mal vorschlagen */
EIN.fiName = z => { const k = fiListe('ausgaben').find(x => x.t.toLowerCase() === z.value.trim().toLowerCase())?.k; if (k && $('#fK')) $('#fK').value = k; };
AKT.fiNeu = () => fiForm(true);
AKT.fiNeuEin = () => fiForm(false);
AKT.fiAendern = async z => {
  const art = z.dataset.art, x = fiListe(art).find(y => y.id === z.dataset.id), e = fiEigen(); if (!x) return;
  if (x.dauer) {
    const w = await dialog(`<form method="dialog"><h2>${esc(x.t)}</h2><p>Monatlicher Posten über ${eur2(x.b)}.</p><div class="m-wahl"><button value="einer"><span><b>Nur ${mLang(x.d.slice(0, 7))} entfernen</b><small>Die anderen Monate bleiben</small></span></button><button value="ende"><span><b>Ab ${mLang(x.d.slice(0, 7))} beenden</b><small>Frühere Buchungen bleiben</small></span></button></div><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`);
    if (w === 'einer') e.weg.push(x.id); else if (w === 'ende') e.dauer.find(y => y.id === x.dauer).bis = iso(plusTage(tag(x.d), -1)); else return;
    return fiSpeichern(w === 'einer' ? 'Monat entfernt.' : 'Läuft nicht weiter.');
  }
  if (await fiForm(art === 'ausgaben', x) !== 'weg' || !await frage('Posten entfernen?', `${esc(x.t)} vom ${fmtVoll(x.d)} über ${eur2(x.b)} zählt dann nicht mehr mit.`, 'Entfernen')) return;
  const i = e[art].findIndex(y => y.id === x.id);
  if (i >= 0) e[art].splice(i, 1); else e.weg.push(x.id);
  fiSpeichern('Posten entfernt.');
  if (x.beleg) dateiEntfernen(x.beleg).catch(() => {});
};
AKT.fiBeleg = async z => {
  const url = await dateiAdresse(z.dataset.p); if (!url) return toast('Der Beleg wird noch von deinem anderen Gerät geholt.');
  await dialog(`<form method="dialog" class="m-foto"><img src="${url}" alt="Beleg"><div class="reihe ende"><button type="button" class="knopf leise" data-akt="fiBelegTeilen" data-p="${esc(z.dataset.p)}">Teilen</button><button class="knopf" value="">Schließen</button></div></form>`);
};
AKT.fiBelegTeilen = z => gibDateien([z.dataset.p]);
AKT.fiCsv = () => ladeHerunter(alsCsv([['Art', 'Datum', 'Kategorie', 'Lieferant', 'Beschreibung', 'Betrag'], ...fiListe('ausgaben').map(x => ['Ausgabe', fmtVoll(x.d), x.k, x.l, x.t, komma(x.b, 2)]),
  ...fiListe('einnahmen').map(x => ['Einnahme', fmtVoll(x.d), 'Bar oder direkt', '', x.t, komma(x.b, 2)]), ...shopMonate().filter(m => shopEin(m)).map(m => ['Einnahme', mLang(m.m), 'Onlineshop', 'Shopify', 'Monatssumme mit Versand', komma(shopEin(m), 2)])]), `hinoko-finanzen-${heute()}.csv`);

/* ================= Ziele ================= */

const naechstesZiel = () => { const w = S.finanzen.weg, m = heute().slice(0, 7); return w.find(x => x.bis >= m) || w[w.length - 1]; };
const ziBis = m => new Date(mTag(m).getFullYear(), mTag(m).getMonth() + 1, 0);
const ziListe = () => { const e = fiEigen(); return [...S.finanzen.ziele, ...e.ziele].filter(z => !e.weg.includes(z.id)).map(z => ({ ...z, ist: e.stand[z.id] ?? z.ist ?? null })); };
const beutelSchnitt = () => { const l = shopMonate().filter(m => m.beutel !== null).slice(-3); return l.length ? l.reduce((a, m) => a + m.beutel, 0) / l.length : 0; };
SEITEN.ziele = {
  titel: 'Ziele',
  render() {
    const w = S.finanzen.weg, jetzt = heute().slice(0, 7), n = naechstesZiel(), schnitt = beutelSchnitt(), p = Math.min(100, schnitt / n.beutel * 100), tage = Math.max(0, Math.round((ziBis(n.bis) - tag(heute())) / 864e5));
    const gruppen = [...new Set(ziListe().map(z => z.bis))].sort(), ganz = x => Number.isInteger(x) ? String(x) : komma(x);
    const zeile = z => { const ja = z.soll === 1, fertig = (z.ist || 0) >= z.soll;
      return `<li class="${fertig ? 'fertig' : ''}">${ja ? `<label class="sh-haken"><input type="checkbox" data-wechsel="ziHaken" data-id="${z.id}" ${fertig ? 'checked' : ''}><span>${esc(z.t)}</span></label>`
        : `<span>${esc(z.t)}</span><label class="sh-ist"><input type="number" min="0" step="1" data-wechsel="ziIst" data-id="${z.id}" value="${z.ist ?? ''}" placeholder="?" aria-label="Aktueller Stand: ${esc(z.t)}"> von ${fmtZahl(z.soll)}</label>`}
        <button class="sh-x" data-akt="ziWeg" data-id="${z.id}" aria-label="${esc(z.t)} entfernen" title="Entfernen">×</button>${ja ? '' : `<div class="sh-spur"><i style="width:${Math.min(100, (z.ist || 0) / z.soll * 100)}%"></i></div>`}</li>`; };
    return `<div class="sh"><div class="sh-oben"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">Nächstes Ziel bis Ende ${mLang(n.bis)}</span><strong>${n.beutel} Beutel im Monat</strong><span class="sh-neben">Aktuell ${ganz(schnitt)} im Schnitt der letzten drei Monate</span></div></div>
        <div class="sh-spur gross"><i style="width:${p}%"></i></div><div class="sh-chart" id="ziChart"></div></section>
      <div class="sh-seite"><section class="sh-karte"><span class="sh-label">Es fehlen noch</span><strong>${ganz(Math.max(0, Math.round((n.beutel - schnitt) * 10) / 10))}</strong><span class="sh-neben">Beutel im Monat</span></section>
        <section class="sh-karte"><span class="sh-label">Zeit bis dahin</span><strong>${tage} Tage</strong><span class="sh-neben">bis ${fmtVoll(iso(ziBis(n.bis)))}</span></section>
        <section class="sh-karte"><span class="sh-label">Fixkosten gedeckt ab</span><strong>${Math.ceil(S.finanzen.beutel.fixkosten / S.finanzen.beutel.rechenwert)} Beuteln</strong><span class="sh-neben">im Monat</span></section></div></div>
      <section class="sh-karte"><h2>Der Weg bis ${w[w.length - 1].bis.slice(0, 4)}</h2><ol class="sh-weg">${w.map(x => `<li class="${x === n ? 'an' : x.bis < jetzt ? 'war' : ''}"><small>Ende ${mLang(x.bis)}</small><b>${x.beutel}</b><span>Beutel im Monat</span>${x.t ? `<p>${esc(x.t)}</p>` : ''}</li>`).join('')}</ol>
        <p class="sh-neben">${esc(S.finanzen.pruefpunkt || '')}</p></section>
      <div class="sh-unten gleich">${gruppen.map(g => `<section class="sh-karte"><h2>Bis Ende ${mLang(g)}</h2><ul class="sh-ziele">${ziListe().filter(z => z.bis === g).map(zeile).join('')}</ul></section>`).join('')}</div>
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
