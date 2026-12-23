'use strict';
/* POSTZENTRALE · Finanzplan: geplante Einnahmen und Ausgaben je Jahr, daneben die Wirklichkeit.
   Liegt in S.einstellungen.finanz.plan[jahr] = { beutel: { '01': n }, preis, posten: [{ id, art, t, k, b, r, m }] } */

const PLAN = { jahr: '' };
const M12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const planJahr = () => PLAN.jahr ||= String(new Date().getFullYear() + (new Date().getMonth() > 9 ? 1 : 0));
const planVon = j => fiEigen().plan[j];
const beutelPreis = p => p?.preis ?? S.finanzen.beutel?.preis ?? 19.9;
/* Was ein verkaufter Beutel kostet, nach Kategorie */
const beutelKosten = () => (S.finanzen.beutel?.kosten || []).map(([t, b]) => [/kaffee/i.test(t) ? 'Wareneinkauf Kaffee' : /label|etikett/i.test(t) ? 'Druck & Etiketten' : /gebühr/i.test(t) ? 'Zahlungsgebühren' : 'Sonstiges', b]);
/* In welchen Monaten ein Posten anfällt: r = 0 einmalig, sonst alle r Monate ab Monat m */
const faellt = (x, i) => { const s = (x.m || 1) - 1; return x.r ? i >= s && (i - s) % x.r === 0 : i === s; };
function planRechnen(j) {
  const p = planVon(j) || { beutel: {}, posten: [] }, ein = Array(12).fill(0), aus = Array(12).fill(0), kat = {}, plus = (k, i, b) => { aus[i] += b; kat[k] = (kat[k] || 0) + b; };
  let beutel = 0;
  M12.forEach((m, i) => { const n = Number(p.beutel?.[m]) || 0; beutel += n; ein[i] += n * beutelPreis(p); for (const [k, b] of beutelKosten()) plus(k, i, n * b); });
  for (const x of p.posten || []) for (let i = 0; i < 12; i++) if (faellt(x, i)) { if (x.art === 'ein') ein[i] += x.b; else plus(x.k, i, x.b); }
  const s = l => l.reduce((a, b) => a + b, 0);
  return { ein, aus, kat, beutel, einSumme: s(ein), ausSumme: s(aus), ergebnis: s(ein) - s(aus) };
}
/* Vorschlag aus den letzten zwölf Monaten: Regelmäßiges als Monatsposten, der Rest als Jahressumme je Kategorie */
function planVorschlag(j) {
  const ab = iso(plusTage(new Date(), -365)), l = buchungen().filter(x => x.art === 'aus' && !x.shop && x.d >= ab), posten = [], gruppen = {}, rest = {}, mitBeutel = beutelKosten().length ? new Set(beutelKosten().map(x => x[0])) : new Set();
  for (const x of l) (gruppen[(x.l || '') + '|' + x.t] ??= []).push(x);
  for (const g of Object.values(gruppen)) {
    if (g.length >= 6) posten.push({ id: neueId() + posten.length, art: 'aus', t: buName(g[0]), k: g[0].k, b: g[0].b, r: 1, m: 1 });
    else for (const x of g) if (!mitBeutel.has(x.k)) rest[x.k] = (rest[x.k] || 0) + wert(x);
  }
  for (const [k, b] of Object.entries(rest)) if (b >= 5) posten.push({ id: neueId() + posten.length, art: 'aus', t: `${k}, wie zuletzt`, k, b: cent(b / 12), r: 1, m: 1 });
  return { beutel: planBeutel(j), preis: beutelPreis(), posten };
}
/* Beutel je Monat aus den Zielen, dazwischen gleichmäßig ansteigend. Ohne Ziele der bisherige Schnitt. */
function planBeutel(j) {
  const w = S.finanzen.weg || [], start = S.shop ? beutelSchnitt() : 0, nr = m => { const [y, x] = m.split('-').map(Number); return y * 12 + x - 1; }, jetzt = nr(heute().slice(0, 7)), punkte = [[jetzt, start], ...w.map(x => [nr(x.bis), x.beutel]).filter(x => x[0] > jetzt)];
  return Object.fromEntries(M12.map(m => { const n = nr(`${j}-${m}`), i = punkte.findIndex(p => p[0] >= n); if (i < 0) return [m, punkte[punkte.length - 1][1]]; if (!i) return [m, Math.round(start)]; const [a, b] = [punkte[i - 1], punkte[i]]; return [m, Math.round(a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]))]; }));
}
const rhythmusText = x => x.r === 1 ? `jeden Monat${x.m > 1 ? ` ab ${mKurz(`2026-${M12[x.m - 1]}`)}` : ''}` : x.r === 3 ? 'alle 3 Monate' : x.r === 12 || !x.r ? `im ${new Intl.DateTimeFormat('de-DE', { month: 'long' }).format(new Date(2026, (x.m || 1) - 1, 1))}` : '';
const planSumme = x => M12.reduce((a, _, i) => a + (faellt(x, i) ? x.b : 0), 0);
const plusMinus = n => `${n < 0 ? '−' : ''}${eur(Math.abs(n))}`;
SEITEN.plan = {
  titel: 'Finanzplan',
  rechts: () => { const j = new Date().getFullYear(); return `<select class="chip" data-wechsel="planJahr" aria-label="Jahr">${[j, j + 1, j + 2].map(x => `<option ${String(x) === planJahr() ? 'selected' : ''}>${x}</option>`).join('')}</select>`; },
  render() {
    const j = planJahr(), p = planVon(j);
    if (!p) return `<section class="held st-held leerheld"><div><span class="sh-label">${j}</span><h2>Dein Finanzplan</h2><p>${buchungen().length ? 'Ich kann aus deinen Zielen und den Ausgaben der letzten zwölf Monate einen ersten Entwurf machen. Danach änderst du, was nicht passt.' : 'Trag ein, was du einnehmen und ausgeben willst. Die App vergleicht das mit deinen Buchungen.'}</p>
      <div class="reihe">${buchungen().length ? '<button class="knopf" data-akt="planStart" data-v="1">Entwurf erstellen</button>' : ''}<button class="knopf ${buchungen().length ? 'hell' : ''}" data-akt="planStart">Leer beginnen</button></div></div></section>`;
    const r = planRechnen(j), ist = buchungen().filter(x => x.d.startsWith(j)), istKat = {}, istEin = ist.filter(x => x.art === 'ein').reduce((a, x) => a + x.b, 0);
    for (const x of ist) if (x.art === 'aus') istKat[x.k || 'Sonstiges'] = (istKat[x.k || 'Sonstiges'] || 0) + wert(x);
    const kat = [...new Set([...Object.keys(r.kat), ...Object.keys(istKat)])].map(k => [k, r.kat[k] || 0, istKat[k] || 0]).sort((a, b) => Math.max(b[1], b[2]) - Math.max(a[1], a[2])), istAus = kat.reduce((a, x) => a + x[2], 0);
    const zeile = x => `<div class="bu"><button data-akt="planPosten" data-id="${x.id}" class="bu-t" style="grid-column:1/3"><b>${esc(x.t)}</b><small>${esc([x.k, rhythmusText(x)].filter(Boolean).join(' · '))}</small></button><i></i><strong>${eur(planSumme(x))}<small>${x.r && x.r < 12 ? `${eur2(x.b)} je Mal` : ''}</small></strong></div>`;
    return `<div class="sh"><div class="sh-oben"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">Geplantes Ergebnis ${j}</span><strong>${plusMinus(r.ergebnis)}</strong><span class="sh-neben">${r.ergebnis >= 0 ? 'Gewinn' : 'Verlust'} vor Steuern</span></div>
          <div class="sh-legende"><span><i style="background:${FARBE_EIN}"></i>Einnahmen</span><span><i style="background:${FARBE_AUS}"></i>Ausgaben</span></div></div><div class="sh-chart" id="plChart"></div></section>
        <div class="sh-seite"><section class="sh-karte"><span class="sh-label">Einnahmen geplant</span><strong>${eur(r.einSumme)}</strong><span class="sh-neben">${fmtZahl(r.beutel)} Beutel</span></section>
          <section class="sh-karte"><span class="sh-label">Ausgaben geplant</span><strong>${eur(r.ausSumme)}</strong><span class="sh-neben">im Schnitt ${eur(r.ausSumme / 12)} im Monat</span></section>
          <section class="sh-karte"><span class="sh-label">Ohne Verlust ab</span><strong>${(() => { const je = beutelPreis(p) - beutelKosten().reduce((a, x) => a + x[1], 0), fix = (p.posten || []).reduce((a, x) => a + (x.art === 'ein' ? -1 : 1) * planSumme(x), 0); return je > 0 ? fmtZahl(Math.max(0, Math.ceil(fix / je / 12))) : '–'; })()} Beuteln</strong><span class="sh-neben">im Monat, bei diesem Plan</span></section></div></div>
      <section class="sh-karte"><div class="sh-reihe"><h2>Beutel im Monat</h2><span class="luft"></span><label class="sh-ist">Preis <input type="text" inputmode="decimal" data-wechsel="planPreis" value="${komma(beutelPreis(p), 2)}" aria-label="Preis je Beutel"> €</label></div>
        <div class="pl-monate">${M12.map(m => `<label><span>${mKurz(`${j}-${m}`)}</span><input type="number" min="0" step="1" inputmode="numeric" data-wechsel="planBeutel" data-m="${m}" value="${p.beutel?.[m] ?? ''}" placeholder="0"></label>`).join('')}</div>
        ${beutelKosten().length ? `<p class="sh-neben">Je Beutel rechnet der Plan ${eur2(beutelKosten().reduce((a, x) => a + x[1], 0))} für Kaffee, Label und Gebühren mit ein. Versand ist nicht enthalten.</p>` : ''}</section>
      <div class="sh-unten gleich"><section class="sh-karte"><div class="sh-reihe"><h2>Geplante Ausgaben</h2><span class="luft"></span><button class="knopf klein" data-akt="planPosten" data-art="aus">Neu</button></div>${(p.posten || []).filter(x => x.art !== 'ein').sort((a, b) => planSumme(b) - planSumme(a)).map(zeile).join('') || '<p class="ruhig">Noch keine.</p>'}</section>
        <section class="sh-karte"><div class="sh-reihe"><h2>Weitere Einnahmen</h2><span class="luft"></span><button class="knopf klein" data-akt="planPosten" data-art="ein">Neu</button></div>${(p.posten || []).filter(x => x.art === 'ein').map(zeile).join('') || '<p class="ruhig">Zum Beispiel ein Markt oder ein Bürokunde.</p>'}</section></div>
      <section class="sh-karte"><h2>Plan und Wirklichkeit</h2>${ist.length ? '' : `<p class="ruhig" style="margin-bottom:12px">Für ${j} gibt es noch keine Buchungen.</p>`}<table class="sh-tab zweier"><thead><tr><th></th><th>Plan</th><th>Gebucht</th><th>Offen</th></tr></thead><tbody>
        ${[['Einnahmen', r.einSumme, istEin], ...kat].map(([k, a, b], i) => `<tr class="${i ? '' : 'summe'}"><td>${esc(k)}</td><td>${eur(a)}</td><td>${eur(b)}</td><td class="${i && b > a + .5 ? 'warn' : ''}">${i && b > a + .5 ? `${eur(b - a)} drüber` : eur(Math.max(0, a - b))}</td></tr>`).join('')}
        <tr class="summe"><td>Ergebnis</td><td>${plusMinus(r.ergebnis)}</td><td>${plusMinus(istEin - istAus)}</td><td></td></tr></tbody></table></section>
      <div><button class="link leise" data-akt="planWeg">Plan ${j} löschen</button></div></div>`;
  },
  nach() { const j = planJahr(); if (planVon(j)) { const r = planRechnen(j); doppelSaeulen($('#plChart'), M12.map(m => `${j}-${m}`), [{ name: 'Einnahmen', farbe: FARBE_EIN, w: r.ein }, { name: 'Ausgaben', farbe: FARBE_AUS, w: r.aus }]); } },
};
EIN.planJahr = z => { PLAN.jahr = z.value; bleib(); };
AKT.planStart = z => { fiEigen().plan[planJahr()] = z.dataset.v ? planVorschlag(planJahr()) : { beutel: {}, preis: beutelPreis(), posten: [] }; fiSpeichern(z.dataset.v ? 'Entwurf steht. Ändere, was nicht passt.' : 'Plan angelegt.'); };
EIN.planBeutel = z => { const p = planVon(planJahr()); (p.beutel ??= {})[z.dataset.m] = z.value === '' ? 0 : Math.max(0, Math.round(Number(z.value))); const m = z.dataset.m; speichereEinstellungen(); bleib(); if (document.activeElement === document.body) { const n = $(`[data-wechsel=planBeutel][data-m="${M12[M12.indexOf(m) + 1]}"]`); if (matchMedia('(pointer: fine)').matches) n?.focus(); } };
EIN.planPreis = z => { const b = betrag(z.value); if (b > 0) { planVon(planJahr()).preis = b; speichereEinstellungen(); } bleib(); };
AKT.planPosten = async z => {
  const p = planVon(planJahr()), x = (p.posten ??= []).find(y => y.id === z.dataset.id), art = x?.art || z.dataset.art;
  const ok = await dialog(`<form method="dialog"><h2>${art === 'ein' ? 'Geplante Einnahme' : 'Geplante Ausgabe'}</h2><label class="m-feld gross">Betrag in Euro<input type="text" id="pB" inputmode="decimal" value="${x ? komma(x.b, 2) : ''}" placeholder="0,00" autocomplete="off" required></label>
    <label class="m-feld">Wofür<input type="text" id="pT" maxlength="80" value="${esc(x?.t || '')}" placeholder="${art === 'ein' ? 'z. B. Weihnachtsmarkt' : 'z. B. Etiketten Blütezeit'}" autocomplete="off" required></label>
    ${art === 'ein' ? '' : `<label class="m-feld">Kategorie<select id="pK">${kategorien().map(k => `<option ${k === x?.k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>`}
    <div class="m-zwei"><label class="m-feld">Wie oft<select id="pR">${RHYTHMUS.filter(r => r[0] !== 12).map(([n, t]) => `<option value="${n}" ${(x ? x.r : 0) === n ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="m-feld">Ab oder im<select id="pM">${M12.map((m, i) => `<option value="${i + 1}" ${(x?.m || 1) === i + 1 ? 'selected' : ''}>${new Intl.DateTimeFormat('de-DE', { month: 'long' }).format(new Date(2026, i, 1))}</option>`).join('')}</select></label></div>
    <div class="reihe ende">${x ? '<button class="knopf rot" value="weg" formnovalidate>Entfernen</button>' : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') { p.posten = p.posten.filter(y => y !== x); return fiSpeichern('Entfernt.'); }
  const t = $('#dlg #pT')?.value.trim(), b = betrag($('#dlg #pB')?.value); if (ok !== 'ja' || !t) return;
  if (!(b > 0)) return toast('Der Betrag war nicht lesbar. Nichts gespeichert.');
  const neu = { id: x?.id || neueId(), art, t, b, r: Number($('#dlg #pR').value), m: Number($('#dlg #pM').value), ...(art === 'ein' ? {} : { k: $('#dlg #pK').value }) };
  if (x) p.posten[p.posten.indexOf(x)] = neu; else p.posten.push(neu);
  fiSpeichern('Gespeichert.');
};
AKT.planWeg = async () => { if (await frage('Plan löschen?', `Der Finanzplan ${planJahr()} verschwindet. Deine Buchungen bleiben.`, 'Löschen')) { delete fiEigen().plan[planJahr()]; fiSpeichern('Plan gelöscht.'); } };
