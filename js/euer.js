'use strict';
/* Zentrale · Einnahmen-Überschuss-Rechnung für Kleinunternehmer, als PDF und als Mappe mit allen Rechnungen.
   Eine Rechenhilfe, keine Steuerberatung. Grundlage ist der Tag der Zahlung. */

const EU = { jahr: '', offen: '' };
/* Bis Juli geht es meist noch um das Vorjahr */
const euJahr = () => { if (!EU.jahr) { const j = heute().slice(0, 4), v = String(j - 1); EU.jahr = heute().slice(5, 7) < '08' && jahre().includes(v) ? v : j; } return EU.jahr; };
const euZeile = (g, j) => EUER[g][Number(j) <= 2025 ? 1 : 2];
/* Anteil einer Anschaffung, der auf ein Jahr entfällt: linear, ab dem Monat des Kaufs. Bei einem Jahr voll im Jahr des Kaufs. */
function afaAnteil(x, j) {
  const b = wert(x), kauf = tag(x.d), n = x.nd * 12; if (x.nd === 1) return x.d.startsWith(j) ? b : 0;
  const start = kauf.getFullYear() * 12 + kauf.getMonth(), von = Math.max(start, j * 12), bis = Math.min(start + n, j * 12 + 12);
  if (bis <= von) return 0;
  const bisher = m => cent(b * (m - start) / n); return cent(bisher(bis) - bisher(von));   // Rundungsreste landen im letzten Jahr
}
function euer(j) {
  const l = buchungen(), z = {}, ein = l.filter(x => x.art === 'ein' && x.d.startsWith(j)), dazu = (g, x, b) => { const e = z[g] ??= { summe: 0, posten: [] }; e.summe = cent(e.summe + b); e.posten.push({ ...x, anteil: b }); };
  for (const x of l) if (x.art === 'aus') {
    if (x.nd) { const a = afaAnteil(x, Number(j)); if (a) dazu('afa', x, a); continue; }
    if (!x.d.startsWith(j)) continue;
    const g = gruppeVon(x); dazu(g, x, g === 'bewirt' ? cent(wert(x) * .7) : wert(x));
  }
  const einSumme = cent(ein.reduce((a, x) => a + x.b, 0)), zeilen = Object.entries(z).map(([g, e]) => ({ g, nr: euZeile(g, j), t: EUER[g][0], ...e })).sort((a, b) => a.nr - b.nr), ausSumme = cent(zeilen.reduce((a, x) => a + x.summe, 0));
  return { jahr: j, ein, einSumme, zeilen, ausSumme, gewinn: cent(einSumme - ausSumme) };
}
/* Was vor der Abgabe zu prüfen ist */
function euerPruefung(j) {
  const l = buchungen().filter(x => x.d.startsWith(j)), aus = l.filter(x => x.art === 'aus'), eigen = aus.filter(x => !x.shop), p = [], sum = a => eur2(a.reduce((s, x) => s + x.b, 0));
  const ohne = aus.filter(brauchtBeleg), fragen = eigen.filter(x => x.p), teuer = eigen.filter(x => x.b > GWG_GRENZE && !x.nd && gruppeVon(x) === 'gwg'), pp = l.filter(x => x.weg === 'PayPal' && x.b > 0), best = l.filter(x => x.shop && x.art === 'ein' && x.b > 0).length;
  if (ohne.length) p.push({ t: `${mehrzahl(ohne.length, 'Ausgabe', 'Ausgaben')} ohne Rechnung`, u: `Zusammen ${sum(ohne)}`, akt: 'buFilter', k: 'ohne', knopf: 'Ansehen' });
  if (offeneBelege().length) p.push({ t: `${mehrzahl(offeneBelege().length, 'Rechnung', 'Rechnungen')} noch nicht zugeordnet`, u: 'Sie fehlen vielleicht als Ausgabe', akt: 'geh', ziel: '#/buchungen', knopf: 'Zuordnen' });
  if (pp.length && !eigen.some(x => x.k === 'Zahlungsgebühren')) p.push({ t: 'PayPal-Gebühren fehlen', u: `${pp.length} Zahlungen über ${sum(pp)}. Die Gebühren stehen in deinem PayPal-Bericht`, akt: 'fiNeu', knopf: 'Eintragen' });
  if (best && !eigen.some(x => x.k === 'Porto')) p.push({ t: 'Kein Porto gebucht', u: `${mehrzahl(best, 'Bestellung', 'Bestellungen')} in ${j}`, akt: 'fiNeu', knopf: 'Eintragen' });
  for (const x of teuer) p.push({ t: `${x.t} über ${eur2(x.b)}`, u: 'Über 800 € netto wird meist über mehrere Jahre abgeschrieben', akt: 'fiAendern', id: x.id, knopf: 'Ändern' });
  for (const x of fragen) p.push({ t: x.t, u: x.p, akt: 'fiAendern', id: x.id, knopf: 'Klären' });
  const rand = eigen.filter(x => x.d.slice(5) >= '12-22' || x.d.slice(5) <= '01-10'); if (rand.length) p.push({ t: 'Zahlungen um den Jahreswechsel', u: `${rand.map(x => `${x.t} ${fmtKurz.format(tag(x.d))}`).slice(0, 3).join(', ')}. Regelmäßige Zahlungen können zum anderen Jahr gehören`, leise: true });
  return p;
}
SEITEN.euer = {
  titel: 'EÜR',
  rechts: () => `<select class="chip" data-wechsel="euJahr" aria-label="Jahr">${jahre().map(x => `<option ${x === euJahr() ? 'selected' : ''}>${x}</option>`).join('')}</select>`,
  render() {
    const j = euJahr(), e = euer(j), p = euerPruefung(j), lauf = j === heute().slice(0, 4), a = fiEigen().angaben;
    const posten = l => `<div class="eu-p">${l.map(x => `<div><span>${fmtKurz.format(tag(x.d))}</span><span>${esc(buName(x))}${x.anteil !== undefined && Math.abs(x.anteil - x.b) > .004 ? ` <small>von ${eur2(x.b)}</small>` : ''}</span><b>${eur2(x.anteil ?? x.b)}</b></div>`).join('')}</div>`;
    const zeile = (k, nr, t, s, l) => `<details class="eu-z" data-k="${k}" ${EU.offen === k ? 'open' : ''}><summary><small>${nr}</small><span>${esc(t)}</span><b>${eur2(s)}</b></summary>${posten(l)}</details>`;
    return `<div class="sh"><div class="sh-oben eu-oben"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">${e.gewinn < 0 ? 'Verlust' : 'Gewinn'} ${j}${lauf ? ', bisher' : ''}</span><strong>${e.gewinn < 0 ? '−' : ''}${eur2(Math.abs(e.gewinn))}</strong><span class="sh-neben">Einnahmen minus Ausgaben, nach Tag der Zahlung</span></div></div>
          <div class="eu-zwei"><div><span class="sh-label">Einnahmen</span><b>${eur2(e.einSumme)}</b></div><div><span class="sh-label">Ausgaben</span><b>${eur2(e.ausSumme)}</b></div></div>
          <div class="reihe"><button class="knopf" data-akt="euPdf">EÜR als PDF</button><button class="knopf hell" data-akt="euMappe">Mappe mit Rechnungen</button></div></section>
        <section class="sh-karte"><h2>Vor der Abgabe</h2>${p.length ? `<ul class="br">${p.map(x => x.knopf ? brZeile({ titel: x.t, text: x.u, akt: x.akt, id: x.id, ziel: x.ziel, knopf: x.knopf, k: x.k }) : `<li><div><b>${esc(x.t)}</b><span>${esc(x.u)}</span></div></li>`).join('')}</ul>` : '<p class="ruhig">Alles vollständig, soweit die App es sehen kann.</p>'}</section></div>
      <section class="sh-karte"><h2>Anlage EÜR ${j}</h2><div class="eu-kopf"><small>Zeile</small><span></span></div>
        ${zeile('ein', 12, 'Betriebseinnahmen als Kleinunternehmer', e.einSumme, e.ein)}<div class="eu-s"><small>23</small><span>Summe Betriebseinnahmen</span><b>${eur2(e.einSumme)}</b></div>
        ${e.zeilen.map(z => zeile(z.g, z.nr, z.t, z.summe, z.posten)).join('')}<div class="eu-s"><small>${Number(j) <= 2025 ? 75 : 76}</small><span>Summe Betriebsausgaben</span><b>${eur2(e.ausSumme)}</b></div>
        <div class="eu-s gross"><small></small><span>${e.gewinn < 0 ? 'Verlust' : 'Gewinn'}</span><b>${e.gewinn < 0 ? '−' : ''}${eur2(Math.abs(e.gewinn))}</b></div>
        <p class="sh-neben" style="margin-top:16px">Zeilennummern nach dem Vordruck ${Number(j) <= 2025 ? '2025' : '2026'}${Number(j) > 2026 ? `, der für ${j} kann abweichen` : ''}. Die Zuordnung ist ein Vorschlag und ersetzt keine Steuerberatung. Übertragen musst du die Werte in ELSTER selbst.</p></section>
      <section class="sh-karte"><h2>Angaben für das PDF</h2><div class="m-zwei"><label class="m-feld">Name<input type="text" data-wechsel="euAngabe" data-k="name" value="${esc(a.name || '')}" placeholder="Vor- und Nachname" autocomplete="name"></label><label class="m-feld">Steuernummer<input type="text" data-wechsel="euAngabe" data-k="nr" value="${esc(a.nr || '')}" placeholder="freiwillig" autocomplete="off"></label></div></section></div>`;
  },
};
EIN.euJahr = z => { EU.jahr = z.value; EU.offen = ''; bleib(); };
EIN.euAngabe = z => { fiEigen().angaben[z.dataset.k] = z.value.trim(); speichereEinstellungen(); };
document.addEventListener('toggle', e => { if (e.target.matches?.('.eu-z')) { if (e.target.open) EU.offen = e.target.dataset.k; else if (EU.offen === e.target.dataset.k) EU.offen = ''; } }, true);

/* ---------- PDF, ohne Bibliothek ---------- */

const PDF_B = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const CP = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '−': 150 };
const pdfZeichen = t => [...String(t).replace(/\u00a0|\u202f/g, ' ')].map(c => CP[c] ?? (c.charCodeAt(0) < 256 && c.length === 1 ? c.charCodeAt(0) : 63));
const pdfBreite = (t, g) => pdfZeichen(t).reduce((a, c) => a + (c >= 32 && c < 127 ? PDF_B[c - 32] : c === 150 ? 556 : c === 196 ? 667 : c === 214 ? 778 : c === 220 ? 722 : c === 223 ? 611 : 556), 0) / 1000 * g;
class Pdf {
  constructor(titel) { this.titel = titel; this.seiten = []; this.neu(); }
  neu() { this.s = []; this.seiten.push(this.s); this.y = 60; }
  /* y zählt von oben in Punkt, A4 ist 595 × 842 */
  text(t, x, g = 10, { fett, rechts, grau = 0, max } = {}) {
    t = String(t); if (max && pdfBreite(t, g) > max) { while (t && pdfBreite(t + '…', g) > max) t = t.slice(0, -1); t += '…'; }
    const b = pdfBreite(t, g), roh = pdfZeichen(t).map(c => c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : c < 128 ? String.fromCharCode(c) : '\\' + c.toString(8).padStart(3, '0')).join('');
    this.s.push(`BT ${grau} g /${fett ? 'F2' : 'F1'} ${g} Tf ${(rechts ? x - b : x).toFixed(2)} ${(842 - this.y).toFixed(2)} Td (${roh}) Tj ET`);
  }
  linie(grau = .8, dick = .5) { this.s.push(`${grau} G ${dick} w 50 ${(842 - this.y).toFixed(2)} m 545 ${(842 - this.y).toFixed(2)} l S`); }
  platz(h) { if (this.y + h > 780) { this.neu(); return true; } }
  absatz(t, g = 9, grau = .35) { let z = ''; for (const w of t.split(' ')) { if (pdfBreite(`${z} ${w}`, g) > 490) { this.text(z, 50, g, { grau }); this.y += g * 1.45; z = w; } else z = z ? `${z} ${w}` : w; } this.text(z, 50, g, { grau }); this.y += g * 1.45; }
  blob() {
    const o = [], n = this.seiten.length; this.seiten.forEach((s, i) => { this.s = s; this.y = 812; this.text(this.titel, 50, 8, { grau: .5 }); this.text(`Seite ${i + 1} von ${n}`, 545, 8, { grau: .5, rechts: true }); });
    o.push('<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) >>', `<< /Type /Pages /Count ${n} /Kids [${this.seiten.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    this.seiten.forEach((s, i) => { const c = s.join('\n'); o.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`); });
    let t = '%PDF-1.4\n'; const wo = o.map((x, i) => { const p = t.length; t += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), xref = t.length;
    t += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${wo.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${o.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([t], { type: 'application/pdf' });
  }
}
/* Laufende Nummern der Rechnungen, in PDF, Tabelle und Mappe gleich */
const belegNummern = e => { const n = new Map(), l = [...new Map(e.zeilen.flatMap(z => z.posten).map(x => [x.id, x])).values()].filter(x => x.beleg).sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id)); for (const x of l) if (!n.has(x.beleg)) n.set(x.beleg, String(n.size + 1).padStart(3, '0')); return n; };
function euerPdf(j) {
  const e = euer(j), a = fiEigen().angaben, p = new Pdf(`hinoko®, EÜR ${j}`), nr = belegNummern(e), lauf = j === heute().slice(0, 4), minus = b => `${b < 0 ? '–' : ''}${eur2(Math.abs(b))}`;
  p.text('Einnahmen-Überschuss-Rechnung', 50, 20, { fett: true }); p.y += 22;
  p.text(`hinoko®, ${lauf ? `01.01.${j} bis ${fmtVoll(heute())}, vorläufig` : `Kalenderjahr ${j}`}`, 50, 11, { grau: .3 }); p.y += 16;
  if (a.name || a.nr) { p.text([a.name, a.nr && `Steuernummer ${a.nr}`].filter(Boolean).join(', '), 50, 10, { grau: .3 }); p.y += 14; }
  p.text('Gewinnermittlung nach § 4 Abs. 3 EStG, Kleinunternehmer nach § 19 UStG', 50, 10, { grau: .3 }); p.y += 34;
  const reihe = (z, t, b, fett) => { p.platz(22); p.text(z, 50, 9, { grau: .45 }); p.text(t, 90, 10.5, { fett, max: 340 }); p.text(minus(b), 545, 10.5, { fett, rechts: true }); p.y += 7; p.linie(fett ? .3 : .88, fett ? .8 : .5); p.y += 15; };
  p.text('Zeile', 50, 8, { grau: .5 }); p.text('Betrag', 545, 8, { grau: .5, rechts: true }); p.y += 16;
  reihe('12', 'Betriebseinnahmen als umsatzsteuerlicher Kleinunternehmer', e.einSumme); reihe('23', 'Summe Betriebseinnahmen', e.einSumme, true); p.y += 8;
  for (const z of e.zeilen) reihe(String(z.nr), z.t, z.summe);
  reihe(Number(j) <= 2025 ? '75' : '76', 'Summe Betriebsausgaben', e.ausSumme, true); p.y += 10;
  p.text(e.gewinn < 0 ? 'Verlust' : 'Gewinn', 90, 14, { fett: true }); p.text(minus(e.gewinn), 545, 14, { fett: true, rechts: true }); p.y += 36;
  p.absatz(`Zeilennummern nach dem amtlichen Vordruck Anlage EÜR ${Number(j) <= 2025 ? '2025' : '2026'}. Erstellt am ${fmtVoll(heute())} mit der App „Zentrale“ aus den dort erfassten Zahlungen. Die Zuordnung ist eine Arbeitshilfe und ersetzt keine Steuerberatung.`);
  const liste = (titel, l) => {
    if (p.platz(70)) p.y = 60; p.y += 14; p.text(titel, 50, 11.5, { fett: true }); p.y += 7; p.linie(.3, .8); p.y += 14;
    for (const x of [...l].sort((u, v) => u.d.localeCompare(v.d))) { p.platz(16); const b = x.anteil ?? x.b; p.text(fmtVoll(x.d), 50, 9); p.text(buName(x) + (x.anteil !== undefined && Math.abs(x.anteil - x.b) > .004 ? `, anteilig von ${eur2(x.b)}` : ''), 112, 9, { max: 300 }); if (x.beleg) p.text(`Beleg ${nr.get(x.beleg)}`, 425, 9, { grau: .4 }); p.text(minus(b), 545, 9, { rechts: true }); p.y += 14; }
  };
  p.neu(); p.text('Einzelaufstellung', 50, 16, { fett: true }); p.y += 12;
  liste('Betriebseinnahmen', e.ein); for (const z of e.zeilen) liste(`Zeile ${z.nr}: ${z.t}`, z.posten);
  return p.blob();
}
AKT.euPdf = () => gibBlobs([[euerPdf(euJahr()), `hinoko-EUER-${euJahr()}.pdf`]]);

/* ---------- Mappe als ZIP, ohne Bibliothek ---------- */

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
async function zip(dateien) {
  const teile = [], ende = [], jetzt = new Date(), dos = [(jetzt.getHours() << 11) | (jetzt.getMinutes() << 5), ((jetzt.getFullYear() - 1980) << 9) | ((jetzt.getMonth() + 1) << 5) | jetzt.getDate()]; let wo = 0;
  const kopf = (...f) => { const b = new Uint8Array(f.reduce((a, [n]) => a + n, 0)), v = new DataView(b.buffer); let i = 0; for (const [n, w] of f) { n === 2 ? v.setUint16(i, w, true) : v.setUint32(i, w, true); i += n; } return b; };
  for (const [n, blob] of dateien) {
    const na = new TextEncoder().encode(n), b = new Uint8Array(await blob.arrayBuffer()), c = crc32(b), mitte = [[2, 20], [2, 0x800], [2, 0], [2, dos[0]], [2, dos[1]], [4, c], [4, b.length], [4, b.length], [2, na.length], [2, 0]];
    teile.push(kopf([4, 0x04034b50], ...mitte), na, b);
    ende.push(kopf([4, 0x02014b50], [2, 20], ...mitte, [2, 0], [2, 0], [2, 0], [4, 0], [4, wo]), na);
    wo += 30 + na.length + b.length;
  }
  const g = ende.reduce((a, b) => a + b.length, 0);
  return new Blob([...teile, ...ende, kopf([4, 0x06054b50], [2, 0], [2, 0], [2, dateien.length], [2, dateien.length], [4, g], [4, wo], [2, 0])], { type: 'application/zip' });
}
function buchungsCsv(l, nr = new Map()) {
  return alsCsv([['Datum', 'Art', 'Beschreibung', 'Kategorie', 'Zeile EÜR', 'Betrag', 'Anteil hinoko %', 'Beleg'], ...[...l].sort((a, b) => a.d.localeCompare(b.d)).map(x => [fmtVoll(x.d), x.art === 'ein' ? 'Einnahme' : 'Ausgabe', buName(x), x.k || x.weg || '', x.art === 'ein' ? 12 : euZeile(x.nd ? 'afa' : gruppeVon(x), x.d.slice(0, 4)), komma(x.b, 2), x.art === 'aus' ? x.ant ?? 100 : '', nr.get(x.beleg) || ''])]);
}
AKT.euMappe = async () => {
  const j = euJahr(), e = euer(j), nr = belegNummern(e), da = new Map(e.zeilen.flatMap(z => z.posten).map(x => [x.beleg, x])), dateien = [[`hinoko-EUER-${j}.pdf`, euerPdf(j)], [`Buchungen-${j}.csv`, buchungsCsv(buchungen().filter(x => x.d.startsWith(j)), nr)]]; let fehlt = 0;
  toast('Mappe wird gepackt …');
  for (const [p, n] of nr) { const b = await dateiInhalt(p), x = da.get(p); if (!b) { fehlt++; continue; } dateien.push([`Belege/${n}_${x.d}_${saubererName(buName(x).replace(/ · /g, ' ')).replace(/[ ,()]+/g, '-').slice(0, 40).replace(/[-.]+$/, '')}.${/\.pdf$/i.test(p) ? 'pdf' : 'jpg'}`, b]); }
  await gibBlobs([[await zip(dateien), `hinoko-Steuer-${j}.zip`]]);
  if (fehlt) toast(`${mehrzahl(fehlt, 'Rechnung liegt', 'Rechnungen liegen')} noch auf dem anderen Gerät und ${fehlt === 1 ? 'fehlt' : 'fehlen'} in der Mappe.`);
};
AKT.fiCsv = () => gibBlobs([[buchungsCsv(buchungen()), `hinoko-Buchungen-${heute()}.csv`]]);
