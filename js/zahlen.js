'use strict';
/* POSTZENTRALE · Zahlen: Shop-Dashboard. Grundlage ist inhalte/shop.json (nur Summen, keine Kundendaten),
   eigene Monatswerte liegen in den Einstellungen. Es zählt je Monat der neuere Stand. */

const SH = { spanne: 12, mass: 'umsatz' };
const eur = n => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 }).format(n || 0);
const komma = (n, s = 1) => n.toFixed(s).replace('.', ',');
const mTag = m => tag(m + '-01');
const mKurz = m => new Intl.DateTimeFormat('de-DE', { month: 'short' }).format(mTag(m)).replace('.', '');
const mLang = m => fmtMonat.format(mTag(m));
const proz = (a, b) => b ? Math.round(a / b * 100) : 0;
const eigeneShop = () => { const e = S.einstellungen.shop ??= {}; e.monate ??= {}; return e; };

function shopMonate() {
  const basis = Object.fromEntries(S.shop.monate.map(m => [m.m, m])), eigen = eigeneShop().monate, aus = [];
  for (let d = mTag(S.shop.monate[0].m); iso(d) <= heute(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const m = iso(d).slice(0, 7), e = eigen[m];
    const w = e && (!basis[m] || e.t >= S.shop.stand) ? { ...basis[m], ...e } : basis[m] || {};
    aus.push({ m, umsatz: w.umsatz ?? null, bestellungen: w.bestellungen ?? null, besuche: w.besuche ?? null, brutto: w.brutto ?? null, beutel: w.beutel ?? null,
      beitraege: S.videos.filter(v => hatGepostet(v) && gepostetAm(v).startsWith(m)).length });
  }
  return aus;
}
const shopSumme = l => { const s = f => l.reduce((a, m) => a + (m[f] || 0), 0); return { umsatz: s('umsatz'), bestellungen: s('bestellungen'), besuche: s('besuche'), beitraege: s('beitraege') }; };

const SH_MASS = { umsatz: ['Umsatz', eur], bestellungen: ['Bestellungen', fmtZahl], besuche: ['Besuche', fmtZahl] };
const SH_TITEL = { umsatz: 'Nettoumsatz', bestellungen: 'Bestellungen', besuche: 'Besuche im Shop' };
const shListe = alle => SH.spanne ? alle.slice(-SH.spanne) : alle;

/* Säulen in echter Pixelbreite, damit die Schrift auf jedem Gerät gleich groß bleibt */
function shopChart() {
  const feld = $('#shChart'); if (!feld) return;
  const f = SH.mass, fmt = SH_MASS[f][1], alle = shopMonate(), d = shListe(alle).filter(m => m[f] !== null), W = Math.max(260, feld.clientWidth), H = 236;
  if (!d.length) { feld.innerHTML = '<p class="klein">Noch keine Werte in diesem Zeitraum.</p>'; return; }
  const roh = schoenesMax(Math.max(...d.map(m => m[f]))), top = Math.max(f === 'umsatz' ? 1 : 2, roh), l = 42, o = 14, u = 28, h = H - o - u;
  const s = (W - l) / d.length, bw = Math.min(26, s * .56), jede = Math.ceil(d.length / Math.floor((W - l) / 34)), lauf = heute().slice(0, 7);
  const stufen = f !== 'umsatz' && top % 2 ? [0, 1] : [0, .5, 1];
  feld.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${SH_TITEL[f]} je Monat">
    ${stufen.map(p => `<line x1="${l}" x2="${W}" y1="${o + h * (1 - p)}" y2="${o + h * (1 - p)}"/><text x="${l - 10}" y="${o + h * (1 - p) + 4}" text-anchor="end">${kurzZahl(top * p)}</text>`).join('')}
    ${d.map((m, i) => { const x = l + i * s + (s - bw) / 2, b = m[f] ? Math.max(3, m[f] / top * h) : 0, y = o + h - b, r = Math.min(5, b);
      return `<g class="m ${m.m === lauf ? 'lauf' : ''}" data-i="${i}" tabindex="0" aria-label="${mLang(m.m)}: ${fmt(m[f])}"><rect class="ziel" x="${l + i * s}" y="0" width="${s}" height="${H}" rx="8"/>
        ${b ? `<path d="M${x},${o + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${o + h}Z"/>` : ''}
        ${(d.length - 1 - i) % jede === 0 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${mKurz(m.m)}</text>` : ''}</g>`; }).join('')}</svg><div class="sh-tipp" hidden></div>`;
  const tipp = $('.sh-tipp', feld);
  const zeig = g => { const i = +g.dataset.i, m = d[i];
    tipp.innerHTML = `<b>${fmt(m[f])}</b>${mLang(m.m)}${m.m === lauf ? ', läuft noch' : ''}`; tipp.hidden = false;
    tipp.style.left = Math.min(W - tipp.offsetWidth, Math.max(0, l + (i + .5) * s - tipp.offsetWidth / 2)) + 'px'; };
  $$('g.m', feld).forEach(g => { g.onpointerenter = g.onfocus = () => zeig(g); g.onblur = () => { tipp.hidden = true; }; });
  feld.onpointerleave = () => { tipp.hidden = true; };
}
function shopOben() {
  const alle = shopMonate(), n = SH.spanne, w = shopSumme(shListe(alle)), vor = n ? alle.slice(-2 * n, -n) : [], v = n && vor.length === n ? shopSumme(vor) : null;
  const f = SH.mass, fmt = SH_MASS[f][1], jetzt = alle[alle.length - 1], ziel = Number(eigeneShop().ziel) || 0, p = proz(jetzt.umsatz, ziel);
  const quote = x => x.besuche ? komma(x.bestellungen / x.besuche * 100) + ' %' : '–', schnitt = x => x.bestellungen ? eur(x.umsatz / x.bestellungen) : '–';
  const davor = t => v ? `Zeitraum davor: ${t(v)}` : '';
  return `<section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">${SH_TITEL[f]}</span><strong>${fmt(w[f])}</strong><span class="sh-neben">${davor(x => fmt(x[f])) || (n ? `Letzte ${n} Monate` : `Seit ${mLang(alle[0].m)}`)}</span></div>
      <div class="sh-wahl" role="group" aria-label="Kennzahl">${Object.entries(SH_MASS).map(([k, [t]]) => `<button class="${k === f ? 'an' : ''}" aria-pressed="${k === f}" data-akt="shopMass" data-k="${k}">${t}</button>`).join('')}</div></div>
      <div class="sh-chart" id="shChart"></div></section>
    <div class="sh-seite">
      <section class="sh-karte"><span class="sh-label">Ø Bestellwert</span><strong>${schnitt(w)}</strong><span class="sh-neben">${davor(schnitt) || `aus ${fmtZahl(w.bestellungen)} Bestellungen`}</span></section>
      <section class="sh-karte"><span class="sh-label">Kaufquote</span><strong>${quote(w)}</strong><span class="sh-neben">${davor(quote) || 'Bestellungen je Besuch'}</span></section>
      <section class="sh-karte"><span class="sh-label">Ziel ${mLang(jetzt.m)}</span>${ziel ? `<strong>${p} %</strong><div class="sh-spur"><i style="width:${Math.min(100, p)}%"></i></div><span class="sh-neben">${eur(jetzt.umsatz)} von ${eur(ziel)}</span>` : '<button class="sh-link" data-akt="shopZielHin">Monatsziel festlegen</button>'}</section>
    </div>`;
}
function shopFakten() {
  const alle = shopMonate(), jetzt = alle[alle.length - 1], sp = S.shop, pg = sp.produkte.reduce((s, x) => s + x.umsatz, 0), p = [...sp.produkte].sort((a, b) => b.umsatz - a.umsatz)[0];
  const qg = sp.quellen.reduce((s, x) => s + x.besuche, 0), so = sp.quellen.find(x => x.name === 'Social Media'), aus = [];
  if (jetzt.bestellungen !== null) aus.push([fmtZahl(jetzt.bestellungen), `${jetzt.bestellungen === 1 ? 'Bestellung' : 'Bestellungen'} im ${mLang(jetzt.m).split(' ')[0]}`, jetzt.besuche ? `bei ${fmtZahl(jetzt.besuche)} Besuchen bisher` : 'bisher']);
  if (p) aus.push([proz(p.umsatz, pg) + ' %', `des Umsatzes mit ${p.name}`, 'seit Start']);
  if (so) aus.push([proz(so.besuche, qg) + ' %', 'der Besuche über Social Media', 'messbar, letzte 90 Tage bis zum Stand']);
  return aus.map(([a, b, c]) => `<div><strong>${a}</strong><p>${esc(b)}<small>${esc(c)}</small></p></div>`).join('');
}
SEITEN.zahlen = {
  titel: 'Zahlen',
  kopfRechts: () => `<div class="umschalt">${[[3, '3 Monate'], [12, '12 Monate'], [0, 'Seit Start']].map(([n, t]) => `<button class="${SH.spanne === n ? 'an' : ''}" data-akt="shopSpanne" data-n="${n}">${t}</button>`).join('')}</div>`,
  render() {
    const alle = shopMonate(), sp = S.shop, max = Math.max(...sp.produkte.map(p => p.umsatz), 1), qg = sp.quellen.reduce((s, q) => s + q.besuche, 0);
    const feld = (m, f, t, s) => `<td><input type="number" min="0" step="${s}" data-wechsel="shopWert" data-m="${m.m}" data-feld="${f}" value="${m[f] ?? ''}" aria-label="${t} ${mLang(m.m)}"></td>`;
    const namen = [...new Set([...sp.produkte, ...sp.lager].map(x => x.name))];
    const zeilen = namen.map(n => ({ n, p: sp.produkte.find(x => x.name === n), l: sp.lager.find(x => x.name === n) }));
    return `<div class="sh"><div class="sh-oben" id="shopOben">${shopOben()}</div>
      <section class="sh-fakten" id="shFakten">${shopFakten()}</section>
      <div class="sh-unten">
        <section class="sh-karte"><h2>Produkte</h2><table class="sh-tab"><thead><tr><th>Seit Start</th><th></th><th>Umsatz</th><th>Verkauft</th><th>Lager</th></tr></thead><tbody>
          ${zeilen.map(({ n, p, l }) => { const farbe = (MARKE.saisons || []).find(s => s.name === n)?.farbe || '#B9A998'; return `<tr class="${p ? '' : 'ruhig'}"><td><i style="background:${farbe}"></i>${esc(n)}</td><td><div class="sh-spur"><i style="width:${p ? Math.max(1, p.umsatz / max * 100) : 0}%;background:${farbe}"></i></div></td><td>${p ? eur(p.umsatz) : '–'}</td><td>${p ? p.stueck : '–'}</td><td>${l ? l.stueck : '–'}</td></tr>`; }).join('')}</tbody></table></section>
        <section class="sh-karte"><h2>Woher Besuche kommen</h2><ul class="sh-quellen">${sp.quellen.map(q => `<li><span>${esc(q.name)}</span><b>${proz(q.besuche, qg) || '< 1'} %</b><div class="sh-spur"><i style="width:${q.besuche / qg * 100}%"></i></div></li>`).join('')}</ul>
          <p class="sh-neben">Besuche aus der Instagram-App stehen teils unter „Direkt“.</p></section></div>
      ${S.konten.ig.folger.length > 1 ? `<section class="sh-karte"><h2>Follower</h2><div style="max-width:560px">${linienDiagramm(S.konten.ig.folger)}</div></section>` : ''}
      <details class="sh-karte sh-daten" id="shDaten"><summary>Werte und Ziel bearbeiten<span>Shopify-Stand ${new Intl.DateTimeFormat('de-DE').format(tag(sp.stand))}</span></summary>
        <label class="reihe">Monatsziel Nettoumsatz in Euro <input type="number" id="shZiel" min="0" step="1" data-wechsel="shopZiel" value="${eigeneShop().ziel ?? ''}" placeholder="noch keins"></label>
        <p class="sh-neben">Umsatz nach Rabatten und Retouren. „Mit Versand“ und „Beutel“ speisen Finanzen und Ziele. „Beiträge“ zählt nur, was in dieser App als gepostet markiert ist.</p>
        <div style="overflow-x:auto"><table class="sh-tab ein"><thead><tr><th>Monat</th><th>Umsatz €</th><th>mit Versand €</th><th>Bestellungen</th><th>Beutel</th><th>Besuche</th><th>Beiträge</th></tr></thead><tbody>
        ${[...alle].reverse().map(m => `<tr><td>${mLang(m.m)}</td>${feld(m, 'umsatz', 'Nettoumsatz', '0.01')}${feld(m, 'brutto', 'Umsatz mit Versand', '0.01')}${feld(m, 'bestellungen', 'Bestellungen', '1')}${feld(m, 'beutel', 'Verkaufte Beutel', '1')}${feld(m, 'besuche', 'Besuche', '1')}<td>${m.beitraege}</td></tr>`).join('')}</tbody></table></div></details></div>`;
  },
  nach: () => shopChart(),
};
const shopNeu = () => { $('#shopOben').innerHTML = shopOben(); $('#shFakten').innerHTML = shopFakten(); shopChart(); };
window.addEventListener('resize', () => { if (S.seite === 'zahlen') shopChart(); });
AKT.shopMass = z => { SH.mass = z.dataset.k; shopNeu(); $(`[data-akt=shopMass][data-k=${SH.mass}]`)?.focus(); };
AKT.shopZielHin = () => { $('#shDaten').open = true; $('#shZiel').scrollIntoView({ block: 'center' }); $('#shZiel').focus(); };
AKT.shopSpanne = z => { SH.spanne = Number(z.dataset.n); render(); };
EIN.shopZiel = z => { eigeneShop().ziel = z.value === '' ? '' : Math.max(0, Number(z.value)); speichereEinstellungen(); shopNeu(); };
EIN.shopWert = z => {
  const m = shopMonate().find(x => x.m === z.dataset.m), wert = z.value === '' ? null : Math.max(0, Number(z.value));
  eigeneShop().monate[m.m] = { umsatz: m.umsatz, bestellungen: m.bestellungen, besuche: m.besuche, brutto: m.brutto, beutel: m.beutel, [z.dataset.feld]: wert, t: heute() };
  speichereEinstellungen(); shopNeu();
};
