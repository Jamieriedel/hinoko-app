'use strict';
/* Zentrale · Buchungen und Rechnungen. Grundlage sind finanzen.json und die Zahlungen aus shop.json,
   eigene Einträge liegen in S.einstellungen.finanz. Alles zählt am Tag der Zahlung (Zufluss und Abfluss). */

const FINANZ_LEER = { kategorien: [], ausgaben: [], einnahmen: [], weg: [], ziele: [], grenze: 25000 };
/* Zeilen der Anlage EÜR: Bezeichnung, Zeile 2025, Zeile ab 2026 */
const EUER = {
  waren: ['Waren, Rohstoffe und Hilfsstoffe', 27, 29], fremd: ['Bezogene Fremdleistungen', 29, 30], afa: ['AfA auf bewegliche Wirtschaftsgüter', 33, 34],
  gwg: ['Geringwertige Wirtschaftsgüter', 36, 37], tele: ['Telekommunikation', 43, 44], reise: ['Übernachtungs- und Reisenebenkosten', 44, 45], fortb: ['Fortbildungskosten', 45, 46],
  recht: ['Rechts- und Steuerberatung, Buchführung', 46, 47], beitr: ['Beiträge, Gebühren, Abgaben und Versicherungen', 49, 50], edv: ['Laufende EDV-Kosten', 50, 51],
  arbeit: ['Arbeitsmittel', 51, 52], verp: ['Verpackung und Transport', 53, 54], werb: ['Werbekosten', 54, 55], uebrig: ['Übrige unbeschränkt abziehbare Betriebsausgaben', 60, 61],
  bewirt: ['Bewirtungsaufwendungen, zu 70 % abziehbar', 63, 64], fahrt: ['Fahrtkosten, Fahrzeug nicht im Betriebsvermögen', 71, 72],
};
const KAT = [['Wareneinkauf Kaffee', 'waren'], ['Becher & Journal', 'waren'], ['Druck & Etiketten', 'waren'], ['Verpackung', 'verp'], ['Porto', 'verp'], ['Zahlungsgebühren', 'uebrig'], ['Werbung', 'werb'], ['Design & Branding', 'werb'],
  ['Software & Abos', 'edv'], ['Telefon & Internet', 'tele'], ['Büro & Material', 'arbeit'], ['Ausstattung', 'gwg'], ['Recht & Compliance', 'beitr'], ['Versicherung & Beiträge', 'beitr'], ['Steuer & Beratung', 'recht'], ['Fortbildung', 'fortb'],
  ['Reise', 'reise'], ['Fahrten mit dem Privatauto', 'fahrt'], ['Bewirtung', 'bewirt'], ['Sonstiges', 'uebrig']];
const kategorien = () => [...new Set([...KAT.map(k => k[0]), ...(S.finanzen.kategorien || [])])];
const gruppeVon = x => x.g || KAT.find(k => k[0] === x.k)?.[1] || 'uebrig';
const GWG_GRENZE = 952;   // 800 € netto entsprechen 952 € mit 19 % Umsatzsteuer
const RHYTHMUS = [[0, 'Einmalig'], [1, 'Jeden Monat'], [3, 'Alle 3 Monate'], [12, 'Jedes Jahr']];

const FI = { jahr: 'alle', filter: 'alle', suche: '', mehr: false };
const eur2 = n => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0);
const cent = n => Math.round(n * 100) / 100;
const fiEigen = () => { const e = S.einstellungen.finanz ??= {}; for (const k of ['ausgaben', 'einnahmen', 'weg', 'ziele', 'dauer']) e[k] ??= []; for (const k of ['stand', 'belege', 'plan', 'angaben']) e[k] ??= {}; return e; };
const neueId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
const fmtVoll = d => new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(tag(d));
const wert = x => cent(x.b * (x.ant ?? 100) / 100);   // nur der Anteil, der zu hinoko gehört
/* „12,50“, „12.50“ und „1.234,50 €“ */
const betrag = s => { s = String(s || '').replace(/[^\d.,]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return cent(Number(s)); };

/* ---------- alle Buchungen ---------- */

/* Wiederkehrende Posten werden bis heute automatisch gebucht. Einzelne lassen sich entfernen, der Rest läuft weiter. */
const fiDauer = () => fiEigen().dauer.flatMap(x => {
  const { ab, bis, ...rest } = x, aus = [], s = tag(ab), ende = bis && bis < heute() ? bis : heute();
  for (let i = 0; i < 240; i++) {
    const n = i * (x.r || 1), letzter = new Date(s.getFullYear(), s.getMonth() + n + 1, 0).getDate(), d = iso(new Date(s.getFullYear(), s.getMonth() + n, Math.min(s.getDate(), letzter)));
    if (d > ende) break;
    aus.push({ ...rest, id: `${x.id}_${d.slice(0, 7)}`, d, dauer: x.id });
  }
  return aus;
});
function shopBuchungen() {
  if (!S.shop) return [];
  const z = S.shop.zahlungen;
  if (!z) return shopMonate().filter(m => m.brutto || m.umsatz).map(m => ({ id: 'm' + m.m, d: iso(new Date(mTag(m.m).getFullYear(), mTag(m.m).getMonth() + 1, 0)), t: `Shop, ${mLang(m.m)}`, b: m.brutto ?? m.umsatz, art: 'ein', shop: true }));
  const geb = {};
  for (const x of z) if (x.g) { const g = geb[x.d.slice(0, 7)] ??= { b: 0, d: x.d }; g.b += x.g; if (x.d > g.d) g.d = x.d; }
  return [...z.map(x => ({ id: x.id, d: x.d, t: x.b < 0 ? `Erstattung ${x.n}` : `Bestellung ${x.n}`, b: x.b, art: 'ein', shop: true, weg: x.w === 'paypal' ? 'PayPal' : x.w === 'shopify_payments' ? 'Shopify Payments' : x.w })),
    ...Object.entries(geb).map(([m, g]) => ({ id: 'g' + m, d: g.d, t: 'Gebühren Shopify Payments', k: 'Zahlungsgebühren', b: cent(g.b), art: 'aus', shop: true }))];
}
/* Gehört eine Buchung zu einem anderen Projekt, steht dessen Kennung in pj. Ohne pj zählt sie zu hinoko. */
function alleBuchungen() {
  const e = fiEigen(), weg = new Set(e.weg), alle = [];
  for (const x of [...S.finanzen.ausgaben, ...e.ausgaben, ...fiDauer()]) if (!weg.has(x.id)) alle.push({ ...x, art: 'aus' });
  for (const x of [...S.finanzen.einnahmen, ...e.einnahmen]) if (!weg.has(x.id)) alle.push({ ...x, art: 'ein' });
  for (const x of alle) x.beleg = e.belege[x.id] || x.beleg || '';
  return [...alle, ...shopBuchungen()].sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
}
const buchungen = () => alleBuchungen().filter(x => !x.pj);   // nur hinoko: Grundlage für Finanzplan, Ziele und EÜR
const prBuchungen = id => id === 'hinoko' ? buchungen() : alleBuchungen().filter(x => x.pj === id);
const pjName = id => projekte().find(p => p.id === id)?.t || 'Früheres Projekt';
const fiListe = art => buchungen().filter(x => x.art === (art === 'ausgaben' ? 'aus' : 'ein') && !x.shop);
const brauchtBeleg = x => x.art === 'aus' && !x.shop && !x.beleg;
const buName = x => [x.l, x.t].filter(Boolean).join(' · ');
const jahre = () => [...new Set([...buchungen().map(x => x.d.slice(0, 4)), heute().slice(0, 4)])].sort().reverse();

/* ---------- Rechnungen ---------- */

const offeneBelege = () => { const zu = new Set(alleBuchungen().map(x => x.beleg).filter(Boolean)); return (S.belege || []).filter(b => !zu.has(b.p)); };
/* Passt eine Rechnung zu einer Buchung ohne Beleg? Der Betrag muss stimmen, das Datum darf 45 Tage abweichen. */
function passend(b, liste = alleBuchungen().filter(brauchtBeleg)) {
  const e = b.erk || {}; if (!e.b) return null;
  const nah = x => e.d ? Math.abs((tag(x.d) - tag(e.d)) / 864e5) : 20, gleich = x => e.l && buName(x).toLowerCase().includes(e.l.toLowerCase().split(/\s/)[0]);
  return liste.filter(x => Math.abs(x.b - e.b) < .011 && nah(x) <= 45).sort((x, y) => (gleich(y) ? 60 : 0) - (gleich(x) ? 60 : 0) + nah(x) - nah(y))[0] || null;
}
const belegName = b => b.erk?.l || b.name.replace(/\.[^.]+$/, '');
const belegText = b => [b.erk?.b ? eur2(b.erk.b) : 'Betrag nicht erkannt', b.erk?.d ? fmtVoll(b.erk.d) : ''].filter(Boolean).join(' · ');
function belegEingang() {
  const l = offeneBelege(); if (!l.length) return '';
  const frei = alleBuchungen().filter(brauchtBeleg), treffer = l.map(b => { const x = passend(b, frei); if (x) frei.splice(frei.indexOf(x), 1); return x; }), n = treffer.filter(Boolean).length;
  return `<section class="sh-karte"><div class="sh-reihe"><h2>Rechnungen zuordnen</h2><span class="luft"></span>${n > 1 ? `<button class="knopf klein" data-akt="belegeAlle">${n} passende zuordnen</button>` : ''}</div>
    <ul class="bel">${l.map((b, i) => { const x = treffer[i]; return `<li><button class="bild ${vorschau(b.p) ? '' : 'ohne'}" ${bg(b.p)} data-akt="belegAuf" data-p="${esc(b.p)}" aria-label="Rechnung ansehen">${vorschau(b.p) ? '' : icon('euer')}</button>
      <div><b>${esc(belegName(b))}</b><span>${esc(belegText(b))}</span>${x ? `<small>Passt zu ${esc(buName(x))}, ${fmtVoll(x.d)}</small>` : ''}</div>
      <div class="reihe">${x ? `<button class="knopf klein" data-akt="belegZu" data-p="${esc(b.p)}" data-id="${x.id}">Zuordnen</button>` : `<button class="knopf klein" data-akt="belegNeu" data-p="${esc(b.p)}">Ausgabe anlegen</button>`}<button class="link" data-akt="belegWahl" data-p="${esc(b.p)}">Andere wählen</button></div></li>`; }).join('')}</ul></section>`;
}
const belegSetzen = (id, p) => { const e = fiEigen(); if (p) e.belege[id] = p; else delete e.belege[id]; };
AKT.belegZu = z => { belegSetzen(z.dataset.id, z.dataset.p); fiSpeichern('Rechnung zugeordnet.'); };
AKT.belegeAlle = () => { const frei = alleBuchungen().filter(brauchtBeleg); let n = 0; for (const b of offeneBelege()) { const x = passend(b, frei); if (x) { frei.splice(frei.indexOf(x), 1); belegSetzen(x.id, b.p); n++; } } fiSpeichern(`${mehrzahl(n, 'Rechnung', 'Rechnungen')} zugeordnet.`); };
AKT.belegNeu = z => { const b = S.belege.find(y => y.p === z.dataset.p), e = b?.erk || {}; fiForm(true, null, { b: e.b, d: e.d, t: belegName(b || { name: '' }), beleg: z.dataset.p, pj: hierPj() }); };
AKT.belegWahl = async z => {
  const b = S.belege.find(y => y.p === z.dataset.p); if (!b) return;
  const e = b.erk || {}, l = alleBuchungen().filter(brauchtBeleg).sort((x, y) => (e.b ? Math.abs(x.b - e.b) - Math.abs(y.b - e.b) : 0) || y.d.localeCompare(x.d)).slice(0, 40);
  const w = await dialog(`<form method="dialog"><h2>${esc(belegName(b))}</h2><p>${esc(belegText(b))}</p><div class="m-wahl"><button value="_neu"><span><b>Neue Ausgabe anlegen</b><small>Mit den Werten aus der Rechnung</small></span></button>
    ${l.map(x => `<button value="${esc(x.id)}"><span style="flex:1"><b>${esc(buName(x))}</b><small>${fmtVoll(x.d)}${x.pj ? ` · ${esc(pjName(x.pj))}` : ''}</small></span><b>${eur2(x.b)}</b></button>`).join('')}</div><div class="reihe ende"><button class="knopf rot" value="_weg">Rechnung löschen</button><button class="knopf leise" value="">Abbrechen</button></div></form>`, 'breit');
  if (w === '_neu') return AKT.belegNeu(z);
  if (w === '_weg') { await allesGespeichert(); await dateiEntfernen(b.p); await neuLaden(); bleib(); return toast('Rechnung gelöscht.'); }
  if (w) AKT.belegZu({ dataset: { id: w, p: b.p } });
};
AKT.belegAuf = async z => {
  const p = z.dataset.p, b = (S.belege || []).find(y => y.p === p), pdf = /\.pdf$/i.test(p), url = pdf ? vorschau(p) : await dateiAdresse(p);
  if (!url && !PZ.dateien.has(p)) return toast('Die Rechnung wird noch von deinem anderen Gerät geholt.');
  await dialog(`<form method="dialog" class="m-foto"><h2>${esc(b ? belegName(b) : 'Rechnung')}</h2>${url ? `<img src="${url}" alt="Rechnung">` : '<p>Keine Vorschau möglich.</p>'}<div class="reihe ende"><button type="button" class="knopf leise" data-akt="belegTeilen" data-p="${esc(p)}">${teiltDateien() ? 'Teilen' : 'Sichern'}</button><button class="knopf" value="">Schließen</button></div></form>`, 'breit');
};
AKT.belegTeilen = z => gibDateien([z.dataset.p]);
/* Nimmt PDFs und Fotos an, egal ob ausgewählt, fotografiert oder hineingezogen. Eine einzelne landet direkt im ausgefüllten Formular. */
let liestGerade = false;
async function belegeAufnehmen(dateien) {
  const l = [...dateien].filter(f => /^image\/|pdf$/.test(f.type) || /\.(pdf|jpe?g|png|heic|webp)$/i.test(f.name)); if (!l.length) return toast('Das geht nur mit PDF oder Bild.');
  if (liestGerade) return toast('Ich lese noch die letzte.'); liestGerade = true;
  if ($('#dlg').open) $('#dlg').close('');
  document.body.insertAdjacentHTML('beforeend', '<div class="re-liest" role="status"><i></i><span></span></div>');
  const box = $('.re-liest'), sag = t => { $('span', box).textContent = t; }, neu = []; let doppelt = 0, fehler = '';
  try {
    for (const [i, f] of l.entries()) {
      if ((S.belege || []).some(b => b.gr === f.size && b.name === saubererName(f.name).replace(/\.(jpe?g|png|heic|webp)$/i, '.jpg'))) { doppelt++; continue; }
      sag(l.length > 1 ? `Lese ${i + 1} von ${l.length} …` : 'Lese die Rechnung …');
      try { neu.push(await dateiNeu('beleg', 'offen', f.name, f)); } catch (e) { fehler = `${f.name}: ${e.message}`; }
    }
    await neuLaden();
  } finally { liestGerade = false; box.remove(); }
  if (fehler) toast(fehler);
  if (neu.length === 1) {
    const b = S.belege.find(x => x.p === neu[0]), x = b && passend(b);
    if (S.seite === 'buchungen' || S.seite === 'finanzen' || hierPj()) bleib(); else location.hash = '#/finanzen';
    if (!x) { if (!b?.erk?.b) toast('Den Betrag konnte ich nicht sicher lesen, trag ihn kurz ein.'); return AKT.belegNeu({ dataset: { p: neu[0] } }); }
    if (await frage('Passt das zusammen?', `Die Rechnung über ${eur2(b.erk.b)} gehört wohl zu ${esc(buName(x))} vom ${fmtVoll(x.d)}.`, 'Zuordnen', '')) return AKT.belegZu({ dataset: { id: x.id, p: neu[0] } });
    return;
  }
  if (S.seite !== 'buchungen') location.hash = '#/buchungen'; else bleib();
  if (!fehler) toast(neu.length ? `${mehrzahl(neu.length, 'Rechnung', 'Rechnungen')} eingelesen${doppelt ? `, ${doppelt} schon vorhanden` : ''}.` : 'Die hab ich schon.');
}
EIN.belegeLesen = z => { const l = [...z.files]; z.value = ''; if (l.length) return belegeAufnehmen(l); };
const einleseKnopf = (klasse = '') => `<label class="knopf ${klasse}">Rechnungen einlesen<input type="file" accept="application/pdf,image/*" multiple data-wechsel="belegeLesen"></label>`;
/* Großes Feld auf der Finanzseite */
const belegFeld = () => `<section class="re-feld"><div><b>Rechnung rein, fertig</b><small>Foto oder PDF. Betrag, Datum und Absender lese ich aus.<span class="nur-maus"> Du kannst sie auch einfach ins Fenster ziehen.</span></small></div>
  <div class="reihe zwei"><label class="knopf nur-finger">Fotografieren<input type="file" accept="image/*" capture="environment" data-wechsel="belegeLesen"></label><label class="knopf">PDF oder Bild<input type="file" accept="application/pdf,image/*" multiple data-wechsel="belegeLesen"></label></div></section>`;
/* Überall in der App hineinziehen. Im Beitragseditor gilt dessen eigenes Feld. */
let zieht = 0;
const zugDatei = e => !S.offen && e.dataTransfer?.types?.includes('Files');
addEventListener('dragenter', e => { if (zugDatei(e)) { zieht++; document.body.classList.add('re-zieht'); } });
addEventListener('dragleave', e => { if (zugDatei(e) && --zieht <= 0) { zieht = 0; document.body.classList.remove('re-zieht'); } });
addEventListener('dragover', e => { if (zugDatei(e)) e.preventDefault(); });
addEventListener('drop', e => { if (!zugDatei(e)) return; e.preventDefault(); zieht = 0; document.body.classList.remove('re-zieht'); if (e.dataTransfer.files.length) belegeAufnehmen(e.dataTransfer.files); });

/* ================= Buchungen ================= */

function buZeile(x) {
  const ohne = brauchtBeleg(x), fest = x.shop;
  return `<div class="bu ${x.art}"><time>${fmtKurz.format(tag(x.d))}</time><${fest ? 'div' : `button data-akt="fiAendern" data-id="${esc(x.id)}"`} class="bu-t"><b>${esc(buName(x))}</b><small>${esc(x.art === 'ein' ? x.weg || 'Bar oder direkt' : x.k || 'Ohne Kategorie')}${x.dauer ? ' · läuft weiter' : ''}${x.ant < 100 ? ` · ${x.ant} % von ${eur2(x.b)}` : ''}${x.p ? ` · <em>${esc(x.p)}</em>` : ''}</small></${fest ? 'div' : 'button'}>
    ${x.beleg ? `<button class="bu-b da" data-akt="belegAuf" data-p="${esc(x.beleg)}" aria-label="Rechnung ansehen">${icon('klammer')}</button>` : ohne ? `<button class="bu-b" data-akt="fiAendern" data-id="${esc(x.id)}" aria-label="Rechnung fehlt, hinzufügen">${icon('klammer')}</button>` : '<i></i>'}<strong>${x.art === 'ein' ? (x.b < 0 ? '−' : '+') : '−'}${eur2(Math.abs(wert(x)))}</strong></div>`;
}
const imJahr = d => FI.jahr === 'alle' || d.startsWith(FI.jahr);
const jahrWahl = (mitAlle = true) => `<select class="chip" data-wechsel="fiJahr" aria-label="Jahr">${[...(mitAlle ? [['alle', 'Alle Jahre']] : []), ...jahre().map(x => [x, x])].map(([k, t]) => `<option value="${k}" ${FI.jahr === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
EIN.fiJahr = z => { FI.jahr = z.value; FI.mehr = false; bleib(); };
function buListe() {
  const s = FI.suche.trim().toLowerCase(), l = buchungen().filter(x => imJahr(x.d) && (FI.filter === 'alle' || (FI.filter === 'ohne' ? brauchtBeleg(x) : x.art === FI.filter)) && (!s || `${buName(x)} ${x.k || ''} ${x.weg || ''} ${komma(x.b, 2)}`.toLowerCase().includes(s)));
  if (!l.length) return `<div class="leer"><b>Keine Buchungen</b><p>${FI.filter === 'ohne' ? 'Zu jeder Ausgabe liegt eine Rechnung vor.' : 'In dieser Auswahl gibt es nichts.'}</p></div>`;
  const sicht = FI.mehr ? l : l.slice(0, 60), monate = [...new Set(sicht.map(x => x.d.slice(0, 7)))];
  return monate.map(m => { const g = sicht.filter(x => x.d.startsWith(m)), sum = l.filter(x => x.d.startsWith(m)).reduce((a, x) => a + (x.art === 'ein' ? 1 : -1) * wert(x), 0); return `<section class="gruppe"><h2>${mLang(m)}<span>${sum < 0 ? '−' : '+'}${eur2(Math.abs(sum))}</span></h2>${g.map(buZeile).join('')}</section>`; }).join('')
    + (l.length > sicht.length ? `<button class="sh-link" data-akt="fiMehr">Alle ${l.length} zeigen</button>` : '');
}
SEITEN.buchungen = {
  titel: 'Buchungen',
  rechts: () => jahrWahl(),
  render() {
    const ohne = buchungen().filter(x => imJahr(x.d) && brauchtBeleg(x)).length;
    return `<div class="reihe bu-tat"><button class="knopf" data-akt="fiNeu">Ausgabe</button><button class="knopf leise" data-akt="fiNeuEin">Einnahme</button>${einleseKnopf('leise')}</div>
      <div class="sh">${belegEingang()}</div>
      <div class="werkzeug"><label class="suche">${icon('lupe')}<input type="search" data-ein="buSuche" value="${esc(FI.suche)}" placeholder="Suchen" aria-label="Buchungen suchen"></label>
        <div class="chips">${[['alle', 'Alle'], ['aus', 'Ausgaben'], ['ein', 'Einnahmen'], ['ohne', `Ohne Rechnung${ohne ? ` ${ohne}` : ''}`]].map(([k, t]) => `<button class="chip ${FI.filter === k ? 'an' : ''}" aria-pressed="${FI.filter === k}" data-akt="buFilter" data-k="${k}">${t}</button>`).join('')}</div></div>
      <div id="buListe">${buListe()}</div>${buchungen().length ? '<button class="sh-link" data-akt="fiCsv">Alle Buchungen als Tabelle</button>' : ''}`;
  },
};
EIN.buSuche = z => { FI.suche = z.value; $('#buListe').innerHTML = buListe(); };
AKT.buFilter = z => { FI.filter = z.dataset.k; FI.mehr = false; if (S.seite === 'buchungen') bleib(); else location.hash = '#/buchungen'; };
AKT.fiMehr = () => { FI.mehr = !FI.mehr; bleib(); };
const fiSpeichern = t => { speichereEinstellungen(); bleib(); toast(t); };

/* ---------- Eintragen und ändern ---------- */

/* Auf der Seite eines Projekts landet Neues gleich dort */
const hierPj = () => S.seite === 'projekt' && S.param !== 'hinoko' ? S.param : '';
async function fiForm(aus, x, vor = {}) {
  const v = x || vor, namen = [...new Set(alleBuchungen().filter(y => y.art === (aus ? 'aus' : 'ein') && !y.shop).map(y => y.t))].slice(0, 80), offen = aus && !v.beleg ? offeneBelege() : [], tief = !!(x && (x.g || x.nd || x.ant < 100)), pj = v.pj || '', pjs = projekte().filter(p => prArt(p) === 'aktiv' || p.id === pj);
  const kat = v.k || (vor.t && kategorieVon(vor.t)) || (vor.beleg || pj ? 'Sonstiges' : 'Wareneinkauf Kaffee');
  const ok = await dialog(`<form method="dialog"><h2>${x ? `${aus ? 'Ausgabe' : 'Einnahme'} ändern` : aus ? 'Neue Ausgabe' : 'Neue Einnahme'}</h2>
    <label class="m-feld gross">Betrag in Euro<input type="text" id="fB" inputmode="decimal" value="${v.b ? komma(v.b, 2) : ''}" placeholder="0,00" autocomplete="off" required></label>
    <label class="m-feld">Wofür<input type="text" id="fT" maxlength="80" list="fL" data-ein="fiName" value="${esc(v.t || '')}" placeholder="${pj ? (aus ? 'z. B. Hosting' : 'z. B. Honorar') : aus ? 'z. B. DHL Porto' : 'z. B. Barverkauf Markt'}" autocomplete="off" required></label><datalist id="fL">${namen.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="m-zwei"><label class="m-feld">Bezahlt am<input type="date" id="fD" value="${v.d || heute()}" max="${heute()}" required></label>
    ${aus ? `<label class="m-feld">Kategorie<select id="fK">${kategorien().map(k => `<option ${k === kat ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>` : ''}</div>
    ${pjs.length ? `<label class="m-feld">Projekt<select id="fP" data-wechsel="fiProjekt"><option value="">hinoko</option>${pjs.map(p => `<option value="${esc(p.id)}" ${p.id === pj ? 'selected' : ''}>${esc(p.t)}</option>`).join('')}</select></label>` : ''}
    ${aus ? `${x ? '' : `<label class="m-feld">Wiederholung<select id="fR">${RHYTHMUS.map(([n, t]) => `<option value="${n}">${t}</option>`).join('')}</select></label>`}
      ${v.beleg ? `<div class="m-feld">Rechnung<div class="reihe"><button type="button" class="knopf klein leise" data-akt="belegTeilen" data-p="${esc(v.beleg)}">${teiltDateien() ? 'Teilen' : 'Sichern'}</button><label class="schalter"><input type="checkbox" id="fL0">Zuordnung lösen</label></div></div>`
        : `${offen.length ? `<label class="m-feld">Rechnung aus dem Eingang<select id="fO"><option value="">Keine</option>${offen.map(b => `<option value="${esc(b.p)}">${esc(belegName(b))}, ${esc(belegText(b))}</option>`).join('')}</select></label>` : ''}<label class="m-feld">Rechnung oder Foto<input type="file" id="fF" accept="application/pdf,image/*"></label>`}
      <details class="klapp" id="fS" ${tief ? 'open' : ''} ${pj ? 'hidden' : ''}><summary>Für die Steuer</summary>
        <div class="m-zwei"><label class="m-feld">Anteil hinoko in %<input type="number" id="fA" min="1" max="100" step="1" inputmode="numeric" value="${v.ant ?? 100}"></label>
        <label class="m-feld">Abschreiben über<select id="fN">${[['', 'Nicht abschreiben'], ['1', '1 Jahr (Computer, Software)'], ...[3, 5, 7, 8, 10, 13].map(n => [String(n), `${n} Jahre`])].map(([w, t]) => `<option value="${w}" ${String(v.nd || '') === w ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <label class="m-feld">Zeile in der EÜR<select id="fG"><option value="">Wie Kategorie</option>${Object.entries(EUER).filter(([k]) => k !== 'afa').map(([k, [t]]) => `<option value="${k}" ${v.g === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></details>` : ''}
    <div class="reihe ende">${x ? '<button class="knopf rot" value="weg" formnovalidate>Entfernen</button>' : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') return 'weg';
  const f = id => $('#dlg #' + id), t = f('fT')?.value.trim(), b = betrag(f('fB')?.value); if (ok !== 'ja' || !t) return;
  if (!(b > 0)) return toast('Der Betrag war nicht lesbar. Nichts gespeichert.');
  const neu = { id: neueId(), d: f('fD').value || heute(), t, b }, e = fiEigen(), art = aus ? 'ausgaben' : 'einnahmen', r = Number(f('fR')?.value) || 0, datei = f('fF')?.files[0];
  if (x?.l) neu.l = x.l;
  if (f('fP')?.value) neu.pj = f('fP').value; else if (!f('fP') && pj) neu.pj = pj;
  let beleg = f('fL0')?.checked ? '' : v.beleg || f('fO')?.value || '';
  if (aus) {
    neu.k = f('fK').value;
    const ant = Math.min(100, Math.max(1, Math.round(Number(f('fA').value) || 100))); if (ant < 100) neu.ant = ant;
    if (f('fN').value) neu.nd = Number(f('fN').value); if (f('fG').value) neu.g = f('fG').value;
  }
  if (datei) { toast('Rechnung wird gelesen …'); try { beleg = await dateiNeu('beleg', 'offen', datei.name || 'Rechnung.jpg', datei); await neuLaden(); } catch (err) { return toast(err.message); } }
  const e2 = fiEigen();   // nach dem Neuladen frisch holen
  if (r) { const { d, ...rest } = neu; e2.dauer.push({ ...rest, ab: d, r }); if (beleg) e2.belege[`${neu.id}_${d.slice(0, 7)}`] = beleg; return fiSpeichern('Wird ab jetzt automatisch gebucht.'); }
  if (x) { const i = e2[art].findIndex(y => y.id === x.id); if (i >= 0) { neu.id = x.id; e2[art][i] = neu; } else { e2.weg.push(x.id); delete e2.belege[x.id]; e2[art].push(neu); } } else e2[art].push(neu);
  belegSetzen(neu.id, beleg);
  fiSpeichern(x ? 'Geändert.' : aus ? 'Ausgabe gespeichert.' : 'Einnahme gespeichert.');
}
/* Kategorie vom letzten Mal vorschlagen, sonst nach bekannten Namen */
const NAMEN = [[/kaffee|bohnen|röst/i, 'Wareneinkauf Kaffee'], [/dhl|deutsche post|porto|hermes|dpd/i, 'Porto'], [/flyeralarm|etikett|label|druck/i, 'Druck & Etiketten'], [/karton|verpackung|packpapier/i, 'Verpackung'], [/shopify|openai|chatgpt|anthropic|claude|canva|higgsfield|adobe|google|microsoft|app/i, 'Software & Abos'], [/paypal|gebühr/i, 'Zahlungsgebühren'], [/instagram|meta|anzeige|werbung/i, 'Werbung'], [/recht|lucid|dpma|zentrale stelle/i, 'Recht & Compliance'], [/telekom|vodafone|o2|internet/i, 'Telefon & Internet']];
function kategorieVon(t) {
  const s = t.trim().toLowerCase(); if (!s) return '';
  const alt = alleBuchungen().find(x => x.art === 'aus' && !x.shop && (x.t.toLowerCase() === s || (x.l && s.includes(x.l.toLowerCase()))));
  return alt?.k || NAMEN.find(([r]) => r.test(t))?.[1] || '';
}
EIN.fiName = z => { const k = kategorieVon(z.value); if (k && $('#fK')) $('#fK').value = k; };
EIN.fiProjekt = z => { const s = $('#fS'); if (s) s.hidden = !!z.value; };
AKT.fiNeu = () => fiForm(true, null, { pj: hierPj() });
AKT.fiNeuEin = () => fiForm(false, null, { pj: hierPj() });
AKT.fiAendern = async z => {
  const x = alleBuchungen().find(y => y.id === z.dataset.id), e = fiEigen(); if (!x || x.shop) return;
  if (x.dauer) {
    const w = await dialog(`<form method="dialog"><h2>${esc(x.t)}</h2><p>${eur2(x.b)}, ${(RHYTHMUS.find(r => r[0] === (x.r || 1)) || RHYTHMUS[1])[1].toLowerCase()}.</p><div class="m-wahl">${x.beleg ? '<button value="beleg"><span><b>Rechnung ansehen</b></span></button>' : '<button value="datei"><span><b>Rechnung hinzufügen</b><small>Für diese Buchung</small></span></button>'}<button value="einer"><span><b>Nur ${mLang(x.d.slice(0, 7))} entfernen</b><small>Die anderen bleiben</small></span></button><button value="ende"><span><b>Ab ${mLang(x.d.slice(0, 7))} beenden</b><small>Frühere Buchungen bleiben</small></span></button></div><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`);
    if (w === 'beleg') return AKT.belegAuf({ dataset: { p: x.beleg } });
    if (w === 'datei') {
      await dialog(`<form method="dialog"><h2>Rechnung zu ${esc(x.t)}</h2><label class="m-feld">Datei oder Foto<input type="file" id="fF" accept="application/pdf,image/*"></label><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
      const d = $('#dlg #fF')?.files[0]; if (!d) return;
      try { const p = await dateiNeu('beleg', 'offen', d.name, d); await neuLaden(); belegSetzen(x.id, p); return fiSpeichern('Rechnung zugeordnet.'); } catch (err) { return toast(err.message); }
    }
    if (w === 'einer') e.weg.push(x.id); else if (w === 'ende') e.dauer.find(y => y.id === x.dauer).bis = iso(plusTage(tag(x.d), -1)); else return;
    return fiSpeichern(w === 'einer' ? 'Buchung entfernt.' : 'Läuft nicht weiter.');
  }
  const art = x.art === 'aus' ? 'ausgaben' : 'einnahmen';
  if (await fiForm(x.art === 'aus', x) !== 'weg' || !await frage('Buchung entfernen?', `${esc(x.t)} vom ${fmtVoll(x.d)} über ${eur2(x.b)} zählt dann nicht mehr mit.${x.beleg ? ' Die Rechnung kommt zurück in den Eingang.' : ''}`, 'Entfernen')) return;
  const i = e[art].findIndex(y => y.id === x.id);
  if (i >= 0) e[art].splice(i, 1); else e.weg.push(x.id);
  delete e.belege[x.id];
  fiSpeichern('Buchung entfernt.');
};
