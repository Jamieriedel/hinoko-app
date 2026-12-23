'use strict';
/* POSTZENTRALE · Liest Rechnungen als PDF: Vorschaubild der ersten Seite, Betrag, Datum und Absender.
   Alles passiert auf dem Gerät. Die Bibliothek (pdf.js von Mozilla) wird erst geladen, wenn sie gebraucht wird. */

let _pdfjs;
const pdfjs = () => _pdfjs ??= import(new URL('pdf/pdf.min.mjs', document.baseURI)).then(l => { l.GlobalWorkerOptions.workerSrc = new URL('pdf/pdf.worker.min.mjs', document.baseURI).href; return l; }).catch(e => { _pdfjs = null; throw e; });
async function pdfLesen(blob) {
  const l = await pdfjs(), doc = await l.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false, disableFontFace: false }).promise;
  try {
    const seite = await doc.getPage(1), v = seite.getViewport({ scale: 1 }), s = seite.getViewport({ scale: Math.min(3, 1000 / v.width) }), c = document.createElement('canvas');
    c.width = Math.round(s.width); c.height = Math.round(s.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await seite.render({ canvasContext: x, viewport: s }).promise;
    const zeilen = [];
    for (let i = 1; i <= Math.min(doc.numPages, 4); i++) {
      const t = await (i === 1 ? seite : await doc.getPage(i)).getTextContent(), reihen = new Map();
      for (const e of t.items) { if (!e.str?.trim()) continue; const y = Math.round(e.transform[5] / 3); (reihen.get(y) || reihen.set(y, []).get(y)).push([e.transform[4], e.str]); }
      for (const [, r] of [...reihen].sort((a, b) => b[0] - a[0])) zeilen.push(r.sort((a, b) => a[0] - b[0]).map(e => e[1]).join(' ').replace(/\s+/g, ' ').trim());
    }
    return { klein: await alsJpeg(c, .82), w: c.width, h: c.height, zeilen };
  } finally { doc.destroy(); }
}

const MONATE = { jan: 1, feb: 2, mär: 3, mar: 3, maer: 3, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
function alleDaten(z) {
  const aus = [], nimm = (j, m, t) => { j = +j; m = +m; t = +t; if (j < 100) j += 2000; const d = new Date(j, m - 1, t); if (j > 2019 && d.getMonth() === m - 1 && d.getDate() === t && d <= plusTage(new Date(), 1)) aus.push(iso(d)); };
  for (const m of z.matchAll(/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})\b/g)) nimm(m[3], m[2], m[1]);
  for (const m of z.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) nimm(m[1], m[2], m[3]);
  for (const m of z.matchAll(/\b(\d{1,2})\.?\s+([A-Za-zÄä]{3,9})\.?,?\s+(\d{4})\b/g)) { const n = MONATE[m[2].toLowerCase().slice(0, 3)]; if (n) nimm(m[3], n, m[1]); }
  for (const m of z.matchAll(/\b([A-Za-zÄä]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})\b/g)) { const n = MONATE[m[1].toLowerCase().slice(0, 3)]; if (n) nimm(m[3], n, m[2]); }
  return aus;
}
function alleBetraege(z) {
  return [...z.matchAll(/(?<![\d.,])(\d{1,3}(?:[.\s]\d{3})+,\d{2}|\d+,\d{2}|\d{1,3}(?:,\d{3})+\.\d{2}|\d+\.\d{2})(?![\d.,]*\d)(?!\s?%)/g)].map(m => {
    const s = m[1].replace(/\s/g, ''); return cent(Number(/,\d{2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')));
  }).filter(n => n > 0 && n < 1e5);
}
const ENDE = /gesamt(betrag|summe|preis)?|rechnungsbetrag|endbetrag|zahlbetrag|zu zahlen|zahlungsbetrag|bruttobetrag|summe brutto|brutto|total|amount (due|paid)|betrag|summe/i;
const ENDE_SICHER = /rechnungsbetrag|gesamtbetrag|endbetrag|zahlbetrag|zu zahlen|gesamtsumme|bruttobetrag|amount (due|paid)|total (due|paid|amount)|grand total/i;
const NICHT = /netto|zwischensumme|subtotal|mwst|ust\b|umsatzsteuer|\bvat\b|\btax\b|steuerbetrag|rabatt|discount/i;
const EIGEN = /riedel|hinoko/i;
function erkenne(zeilen, datei = '') {
  const aus = {}, max = l => l.length ? Math.max(...l) : 0;
  // Betrag: sichere Schlagwörter zuerst, der Wert steht manchmal erst in der nächsten Zeile
  const werte = r => zeilen.flatMap((z, i) => r.test(z) && !(NICHT.test(z) && !/brutto|gesamt|total/i.test(z)) ? (alleBetraege(z).length ? alleBetraege(z) : alleBetraege(zeilen[i + 1] || '')) : []);
  aus.b = max(werte(ENDE_SICHER)) || max(werte(ENDE)) || max(zeilen.flatMap(z => /€|eur/i.test(z) ? alleBetraege(z) : []));
  const mit = r => zeilen.flatMap((z, i) => r.test(z) ? [...alleDaten(z), ...(alleDaten(z).length ? [] : alleDaten(zeilen[i + 1] || ''))] : []);
  aus.d = mit(/rechnungsdatum|invoice date|date of issue|ausstellungsdatum|belegdatum|bezahlt am|date paid/i)[0] || mit(/datum|date/i)[0] || zeilen.flatMap(alleDaten)[0] || '';
  const text = zeilen.join('\n'), bekannt = [...new Set(buchungen().filter(x => !x.shop).map(x => x.l).filter(Boolean)), 'Shopify', 'DHL', 'Deutsche Post', 'Flyeralarm', 'OpenAI', 'Anthropic', 'Canva', 'Higgsfield', 'PayPal', 'Google', 'Meta', 'Amazon', 'IKEA'];
  aus.l = bekannt.find(n => zeilen.slice(0, 14).some(z => z.toLowerCase().includes(n.toLowerCase()))) || bekannt.find(n => (text + ' ' + datei).toLowerCase().includes(n.toLowerCase()))
    || (zeilen.slice(0, 14).find(z => /\b(gmbh|ag|ug|kg|e\.\s?k|ltd|limited|inc|llc|b\.v|gbr|ohg|s\.à r\.l)(?![a-zäöü])/i.test(z) && !EIGEN.test(z)) || zeilen.slice(0, 3).find(z => /[a-zäöü]{3}/i.test(z) && !/rechnung|invoice|beleg|quittung|receipt|seite|page|\d{4}/i.test(z) && !EIGEN.test(z)) || '').replace(/\s*[·|,•–-].*$/, '').slice(0, 40) || '';
  return Object.fromEntries(Object.entries(aus).filter(([, w]) => w));
}
