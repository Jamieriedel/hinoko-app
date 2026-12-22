'use strict';
/* POSTZENTRALE · Auswertung, Konten, Import und Export, Einstellungen */

/* ---------- Diagramme (eine Reihe, eine Farbe, Werte per Hover und in der Tabelle) ---------- */

function schoenesMax(max) {
  if (max <= 0) return 1;
  const stufe = 10 ** Math.floor(Math.log10(max)), f = max / stufe;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * stufe;
}
function balkenDiagramm(daten, W = 720) {
  const H = 230, l = 46, r = 8, o = 18, u = 26, top = schoenesMax(Math.max(...daten.map(d => d.wert)));
  const schritt = (W - l - r) / daten.length, bw = Math.max(3, Math.min(38, schritt - 2)), hoehe = H - o - u;
  const jede = Math.ceil(daten.length / 16), bester = daten.reduce((a, d, i) => d.wert > daten[a].wert ? i : a, 0);
  const linien = [0, .5, 1].map(f => { const y = o + hoehe * (1 - f); return `<line x1="${l}" x2="${W - r}" y1="${y}" y2="${y}" stroke="var(--linie)" stroke-width="1"/><text x="${l - 6}" y="${y + 4}" text-anchor="end">${kurzZahl(top * f)}</text>`; }).join('');
  const balken = daten.map((d, i) => {
    const x = l + i * schritt + (schritt - bw) / 2, h = Math.max(d.wert ? 2 : 0, d.wert / top * hoehe), y = o + hoehe - h, e = Math.min(4, h, bw / 2);
    return `<g class="b" ${d.id ? `data-akt="auf" data-id="${d.id}"` : ''}><title>${esc(d.titel)}</title><rect x="${l + i * schritt}" y="${o}" width="${schritt}" height="${hoehe}" fill="transparent"/>
      <path d="M${x},${y + h}V${y + e}Q${x},${y} ${x + e},${y}H${x + bw - e}Q${x + bw},${y} ${x + bw},${y + e}V${y + h}Z" fill="var(--gelb)"/>
      ${i === bester && d.wert ? `<text class="wert" x="${x + bw / 2}" y="${y - 5}" text-anchor="middle">${kurzZahl(d.wert)}</text>` : ''}
      ${i % jede === 0 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${esc(d.label)}</text>` : ''}</g>`;
  }).join('');
  return `<svg class="diagramm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Balkendiagramm">${linien}${balken}</svg>`;
}
function linienDiagramm(punkte) {
  const W = 360, H = 150, l = 44, r = 46, o = 14, u = 24;
  const zeiten = punkte.map(p => tag(p.d).getTime()), min = Math.min(...punkte.map(p => p.n)), max = Math.max(...punkte.map(p => p.n));
  const unten = min === max ? min * .9 : min - (max - min) * .15, oben = min === max ? max * 1.1 || 1 : max + (max - min) * .15;
  const X = t => l + (zeiten.length > 1 ? (t - zeiten[0]) / (zeiten[zeiten.length - 1] - zeiten[0] || 1) : .5) * (W - l - r);
  const Y = n => o + (1 - (n - unten) / (oben - unten || 1)) * (H - o - u);
  const letzter = punkte[punkte.length - 1];
  return `<svg class="diagramm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf der Follower">
    ${[unten, oben].map(w => `<line x1="${l}" x2="${W - r}" y1="${Y(w)}" y2="${Y(w)}" stroke="var(--linie)"/><text x="${l - 6}" y="${Y(w) + 4}" text-anchor="end">${kurzZahl(w)}</text>`).join('')}
    <polyline fill="none" stroke="var(--gelb)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${punkte.map((p, i) => `${X(zeiten[i])},${Y(p.n)}`).join(' ')}"/>
    ${punkte.map((p, i) => `<g><title>${fmtKurz.format(tag(p.d))}: ${fmtZahl(p.n)} Follower</title><circle cx="${X(zeiten[i])}" cy="${Y(p.n)}" r="9" fill="transparent"/><circle cx="${X(zeiten[i])}" cy="${Y(p.n)}" r="4" fill="var(--gelb)" stroke="var(--flaeche)" stroke-width="2"/></g>`).join('')}
    <text class="wert" x="${X(zeiten[zeiten.length - 1]) + 9}" y="${Y(letzter.n) + 4}">${kurzZahl(letzter.n)}</text>
    <text x="${l}" y="${H - 6}">${fmtKurz.format(tag(punkte[0].d))}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${fmtKurz.format(tag(letzter.d))}</text></svg>`;
}
function hBalken(zeilen) {
  const max = Math.max(...zeilen.map(z => z.wert), 1);
  return zeilen.map(z => `<div class="hbal" title="${esc(z.name)}: ${fmtZahl(z.wert)} Aufrufe im Schnitt bei ${z.n} ${z.n === 1 ? 'Video' : 'Videos'}"><span>${z.punkt || ''} ${esc(z.name)} <small>(${z.n})</small></span><div class="spur"><i style="width:${z.wert / max * 100}%"></i></div><em>${kurzZahl(z.wert)}</em></div>`).join('');
}

/* ================= Auswertung ================= */

const awListe = () => S.videos.filter(v => S.awPl === 'alle' ? hatGepostet(v) : v.plan.gepostet[S.awPl]).sort(nachTermin);
function awOben() {
  const pl = S.awPl, liste = awListe(), mitZahlen = liste.filter(v => summe(v, 'aufrufe', pl) > 0);
  const ges = f => liste.reduce((s, v) => s + summe(v, f, pl), 0), aufrufe = ges('aufrufe');
  const reaktionen = liste.reduce((s, v) => s + interaktion(v, pl), 0);
  const kacheln = [[liste.length, 'gepostete Beiträge'], [kurzZahl(aufrufe), 'Aufrufe'], [kurzZahl(ges('likes')), 'Likes'], [kurzZahl(ges('kommentare')), 'Kommentare'],
    [kurzZahl(ges('geteilt') + ges('gespeichert')), 'geteilt und gespeichert'], [aufrufe ? (reaktionen / aufrufe * 100).toFixed(1).replace('.', ',') + ' %' : 'keine Daten', 'Reaktionen je Aufruf']];
  const schnitt2 = gruppe => { const l = mitZahlen.filter(gruppe); return { n: l.length, wert: l.length ? l.reduce((s, v) => s + summe(v, 'aufrufe', pl), 0) / l.length : 0 }; };
  const saeulen = Object.keys(SAEULEN).map(k => ({ name: SAEULEN[k], punkt: punkt(k), ...schnitt2(v => v.saeule === k) })).filter(z => z.n);
  const hooks = ['A', 'B', 'C'].map(h => ({ name: `Hook ${h}`, ...schnitt2(v => !v.frei && v.plan.hook === h) })).filter(z => z.n);
  return `<div class="kacheln">${kacheln.map(([w, t]) => `<div class="kachel"><b>${w}</b><span>${t}</span></div>`).join('')}</div>
    ${mitZahlen.length ? `<section class="kasten" style="margin-bottom:18px"><h2>Aufrufe je Beitrag</h2><p class="unter">In der Reihenfolge, in der sie rausgingen. Die Nummer unter dem Balken ist die Video-Nummer, ein Klick öffnet den Beitrag.</p>
        ${balkenDiagramm(mitZahlen.map(v => ({ id: v.id, label: String(v.nr), wert: summe(v, 'aufrufe', pl), titel: `${v.nr} ${v.titel} · ${fmtKurz.format(tag(v.plan.datum || heute()))} · ${fmtZahl(summe(v, 'aufrufe', pl))} Aufrufe` })))}</section>
      <div class="zwei" style="margin-bottom:18px">
        <section class="kasten"><h2>Welche Säule zieht</h2><p class="unter">Aufrufe im Schnitt je Video. In Klammern: Anzahl der Videos mit Zahlen.</p>${hBalken(saeulen)}</section>
        <section class="kasten"><h2>Welcher Hook zieht</h2><p class="unter">Aufrufe im Schnitt, je nachdem, mit welchem Hook das Video rausging.</p>${hooks.length ? hBalken(hooks) : '<p class="klein">Noch keine Zahlen.</p>'}
          ${mitZahlen.length < 9 ? '<p class="klein">Unter neun Videos ist der Vergleich noch Zufall. Er wird mit jedem Post verlässlicher.</p>' : ''}</section></div>`
    : `<div class="leer" style="margin-bottom:18px"><b>${liste.length ? 'Noch keine Zahlen eingetragen' : 'Noch nichts gepostet'}</b>${liste.length ? 'Trag unten die Aufrufe ein. Dann erscheinen hier die Diagramme.' : 'Sobald ein Beitrag als gepostet markiert ist, kannst du hier seine Zahlen eintragen und vergleichen.'}</div>`}`;
}
SEITEN.auswertung = {
  titel: 'Auswertung',
  vorzeile: () => 'Zahlen aus den Insights, von dir eingetragen',
  render() {
    const pl = S.awPl, liste = awListe();
    const verlauf = PLS.filter(k => S.konten[k].folger.length > 1);
    return `<div class="leiste"><div class="umschalt"><button class="${pl === 'alle' ? 'an' : ''}" data-akt="awPl" data-pl="alle">Alle Plattformen</button>${PLS.map(k => `<button class="${pl === k ? 'an' : ''}" data-akt="awPl" data-pl="${k}">${PL[k].name}</button>`).join('')}</div>
        <span class="luft"></span><button class="knopf leise" data-akt="exportCsv">Als CSV exportieren</button></div>
      <div id="awOben">${awOben()}</div>
      <section class="kasten" style="margin-bottom:18px"><h2>Zahlen je Beitrag</h2>
        <p class="unter">${pl === 'alle' ? 'Summen über alle Plattformen. Zum Eintragen oben eine Plattform wählen.' : `Werte für ${PL[pl].name} direkt in die Felder schreiben. Gespeichert wird von selbst.`}</p>
        ${liste.length ? `<div style="overflow-x:auto"><table class="liste"><thead><tr><th>Nr.</th><th>Titel</th><th>Gepostet</th>${ZAHLEN.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>
          ${liste.map(v => `<tr style="cursor:default"><td>${v.nr}</td><td><button class="link" style="color:var(--weiss);font-size:15px" data-akt="auf" data-id="${v.id}">${esc(v.titel)}</button></td><td>${v.plan.datum ? fmtKurz.format(tag(v.plan.datum)) : ''}</td>
            ${ZAHLEN.map(([n, t]) => pl === 'alle' ? `<td>${fmtZahl(summe(v, n))}</td>` : `<td><input type="number" min="0" inputmode="numeric" data-ein="awZahl" data-wechsel="awNeu" data-id="${v.id}" data-feld="${n}" value="${v.plan.zahlen[pl]?.[n] ?? ''}" aria-label="${t} ${esc(v.titel)}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        : '<p class="klein">Hier erscheint jeder Beitrag, sobald er als gepostet markiert ist.</p>'}</section>
      <section class="kasten"><h2>Follower</h2><p class="unter">Aus deinen Einträgen bei den Konten. Jedes Konto hat sein eigenes Diagramm.</p>
        ${verlauf.length ? `<div class="konten">${verlauf.map(k => `<div><b>${PL[k].name}</b>${linienDiagramm(S.konten[k].folger)}</div>`).join('')}</div>`
        : '<div class="leer"><b>Noch kein Verlauf</b>Trag bei den Konten ab und zu deine Followerzahl ein. Ab zwei Einträgen entsteht hier eine Linie.<br><a class="link" href="#/konten">Zu den Konten</a></div>'}</section>`;
  },
};
AKT.awPl = z => { S.awPl = z.dataset.pl; render(); };
EIN.awZahl = z => {
  const v = S.videos.find(v => v.id === z.dataset.id);
  (v.plan.zahlen[S.awPl] ??= {})[z.dataset.feld] = z.value === '' ? '' : Math.max(0, Number(z.value));
  v.plan.zahlen[S.awPl].stand = heute();
  speichern(v);
};
EIN.awNeu = () => { $('#awOben').innerHTML = awOben(); };

/* ================= Konten ================= */

const KSTATUS = { bereit: 'Angemeldet und bereit', anmelden: 'Anmeldung nötig', fehlt: 'Konto fehlt noch' };
SEITEN.konten = {
  titel: 'Konten',
  vorzeile: () => 'Wohin deine Beiträge gehen',
  render() {
    return `<div class="konten" style="margin-bottom:18px">${PLS.map(k => {
      const c = S.konten[k], f = [...c.folger].sort((a, b) => a.d.localeCompare(b.d)), letzter = f[f.length - 1];
      return `<section class="kasten konto"><h2><i class="saeule" style="background:var(--${k});width:11px;height:11px"></i>${PL[k].name}<span class="luft"></span><span class="stand ${c.status === 'bereit' ? 'gepostet' : c.status === 'anmelden' ? 'bereit' : 'entwurf'}" style="font-family:'Segoe UI',sans-serif;text-transform:none;letter-spacing:0">${KSTATUS[c.status]}</span></h2>
        <label>Name <input type="text" data-ein="konto" data-wechsel="kontoFest" data-pl="${k}" data-feld="name" value="${esc(c.name)}" placeholder="@name"></label>
        <label>Profil-Link <input type="url" data-ein="konto" data-wechsel="kontoFest" data-pl="${k}" data-feld="link" value="${esc(c.link)}" placeholder="https://"></label>
        <label>Stand <select data-wechsel="kontoStatus" data-pl="${k}">${Object.entries(KSTATUS).map(([w, t]) => `<option value="${w}" ${c.status === w ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Notiz <input type="text" data-ein="konto" data-wechsel="kontoFest" data-pl="${k}" data-feld="notiz" value="${esc(c.notiz)}"></label>
        <div class="reihe" style="justify-content:space-between;margin-top:14px"><b>Follower${letzter ? `: ${fmtZahl(letzter.n)}` : ''}</b>${c.link ? `<a class="link" href="${esc(c.link)}" target="_blank" rel="noopener">Profil öffnen</a>` : ''}</div>
        <div class="folger"><input type="date" id="fd-${k}" value="${heute()}" aria-label="Datum"><input type="number" id="fn-${k}" min="0" placeholder="Anzahl" aria-label="Followerzahl"><button class="knopf leise" data-akt="folgerPlus" data-pl="${k}">Eintragen</button></div>
        <p class="klein">${f.slice(-4).reverse().map(e => `${fmtKurz.format(tag(e.d))}: ${fmtZahl(e.n)} <button class="link" style="color:var(--leise);font-size:12px" data-akt="folgerWeg" data-pl="${k}" data-d="${e.d}" title="Eintrag entfernen">×</button>`).join(' · ') || 'Noch kein Eintrag.'}</p></section>`;
    }).join('')}</div>`;
  },
};
EIN.konto = z => { S.konten[z.dataset.pl][z.dataset.feld] = z.value; };
EIN.kontoFest = () => speichereKonten();
EIN.kontoStatus = z => { S.konten[z.dataset.pl].status = z.value; speichereKonten(); render(); };
AKT.folgerPlus = z => {
  const k = z.dataset.pl, d = $(`#fd-${k}`).value, n = $(`#fn-${k}`).value;
  if (!d || n === '') return toast('Bitte Datum und Anzahl eintragen.');
  const f = S.konten[k].folger.filter(e => e.d !== d);
  f.push({ d, n: Math.max(0, Math.round(Number(n))) });
  S.konten[k].folger = f.sort((a, b) => a.d.localeCompare(b.d));
  speichereKonten(); render();
};
AKT.folgerWeg = z => { const k = z.dataset.pl; S.konten[k].folger = S.konten[k].folger.filter(e => e.d !== z.dataset.d); speichereKonten(); render(); };

/* ================= Import und Export ================= */

const CSV_KOPF = ['ID', 'Nr', 'Titel', 'Säule', 'Datum', 'Zeit', 'Stand', 'Hook', 'Instagram', 'Facebook', 'TikTok', 'YouTube', 'Caption', 'Aufrufe', 'Likes', 'Kommentare', 'Geteilt', 'Gespeichert'];
function baueCsv() {
  const z = w => { const s = String(w ?? ''); return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const zeilen = [...S.videos].sort((a, b) => a.nr - b.nr).map(v => [v.id, v.nr, v.titel, SAEULEN[v.saeule], v.plan.datum, v.plan.zeit, STAND[stand(v)], v.frei ? '' : v.plan.hook,
    ...PLS.map(k => !v.plan.pl[k].an ? 'aus' : v.plan.gepostet[k] ? 'gepostet' : 'an'), v.plan.caption, ...ZAHLEN.map(([n]) => summe(v, n) || '')]);
  return '﻿' + [CSV_KOPF, ...zeilen].map(r => r.map(z).join(';')).join('\r\n');
}
AKT.exportCsv = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([baueCsv()], { type: 'text/csv;charset=utf-8' }));
  a.download = `postzentrale-${heute()}.csv`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('CSV gespeichert.');
};
function liesCsv(text) {
  text = text.replace(/^﻿/, '');
  const kopfzeile = text.split(/\r?\n/, 1)[0], trenn = (kopfzeile.match(/;/g) || []).length >= (kopfzeile.match(/,/g) || []).length ? ';' : ',';
  const zeilen = []; let zeile = [], feld = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { feld += '"'; i++; } else inQ = false; } else feld += c; }
    else if (c === '"') inQ = true;
    else if (c === trenn) { zeile.push(feld); feld = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; zeile.push(feld); feld = ''; if (zeile.some(f => f !== '')) zeilen.push(zeile); zeile = []; }
    else feld += c;
  }
  zeile.push(feld); if (zeile.some(f => f !== '')) zeilen.push(zeile);
  return zeilen;
}
function liesDatum(s) {
  s = s.trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) { m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); if (m) m = [0, m[3], m[2], m[1]]; }
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? iso(d) : null;
}
let importPlan = [];
function pruefeImport(zeilen) {
  const kopf = zeilen[0].map(s => s.trim().toLowerCase()), sp = n => kopf.indexOf(n);
  const iId = sp('id'), iNr = sp('nr'), iDatum = sp('datum'), iZeit = sp('zeit'), iCap = sp('caption');
  if (iId < 0 && iNr < 0) throw new Error('In der Datei fehlt die Spalte „ID“ oder „Nr“.');
  return zeilen.slice(1).map((z, i) => {
    const v = S.videos.find(v => (iId >= 0 && z[iId]?.trim() === v.id) || (iId < 0 && Number(z[iNr]) === v.nr));
    if (!v) return { zeile: i + 2, fehler: 'Beitrag nicht gefunden', roh: z[iId >= 0 ? iId : iNr] };
    const neu = {}, was = [];
    if (iDatum >= 0) {
      const roh = (z[iDatum] || '').trim(), d = roh ? liesDatum(roh) : '';
      if (d === null) return { zeile: i + 2, v, fehler: `Datum „${roh}“ nicht lesbar (TT.MM.JJJJ)` };
      if (d !== (v.plan.datum || '')) { neu.datum = d; was.push(d ? `Termin ${fmtKurz.format(tag(d))}` : 'Termin entfernt'); }
    }
    if (iZeit >= 0) {
      const roh = (z[iZeit] || '').trim(), m = roh.match(/^(\d{1,2})[:.](\d{2})/);
      if (roh && !m) return { zeile: i + 2, v, fehler: `Uhrzeit „${roh}“ nicht lesbar (HH:MM)` };
      const t = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
      if (t && t !== (v.plan.zeit || '')) { neu.zeit = t; was.push(`${t} Uhr`); }
    }
    if (iCap >= 0) { const c = (z[iCap] || '').replace(/\r\n/g, '\n').trim(); if (c && c !== (v.plan.caption || '').trim()) { neu.caption = c; was.push('Caption neu'); } }
    if (hatGepostet(v) && (neu.datum !== undefined || neu.zeit)) return { zeile: i + 2, v, fehler: 'Schon gepostet, Termin bleibt' };
    return { zeile: i + 2, v, neu, was };
  });
}
SEITEN.import = {
  titel: 'Import und Export',
  vorzeile: () => 'Den ganzen Plan in einer Tabelle bearbeiten',
  render() {
    const gut = importPlan.filter(r => r.was?.length), fehler = importPlan.filter(r => r.fehler);
    return `<div class="zwei" style="margin-bottom:18px">
      <section class="kasten"><h2>Export</h2><p class="unter">Alle Beiträge mit Termin, Stand, Caption und Zahlen als CSV. Öffnet sich in Excel und Numbers.</p>
        <button class="knopf" data-akt="exportCsv">CSV herunterladen</button></section>
      <section class="kasten"><h2>Import</h2><p class="unter">Am einfachsten: exportieren, in der Tabelle Datum, Zeit oder Caption ändern, wieder hochladen. Vor dem Übernehmen siehst du jede Änderung. Andere Spalten werden nicht angefasst.</p>
        <label class="knopf leise">CSV auswählen<input type="file" id="csvDatei" accept=".csv,text/csv" data-wechsel="csvDatei" hidden></label></section></div>
      ${importPlan.length ? `<section class="kasten"><h2>Vorschau</h2><p class="unter">${gut.length} ${gut.length === 1 ? 'Beitrag ändert' : 'Beiträge ändern'} sich, ${fehler.length} ${fehler.length === 1 ? 'Zeile hat' : 'Zeilen haben'} einen Fehler, der Rest bleibt gleich.</p>
        <div style="overflow-x:auto;max-height:50vh"><table class="liste"><thead><tr><th>Zeile</th><th>Beitrag</th><th>Was passiert</th></tr></thead><tbody>
          ${[...fehler, ...gut].map(r => `<tr style="cursor:default"><td>${r.zeile}</td><td>${r.v ? `${r.v.nr} ${esc(r.v.titel)}` : esc(r.roh || '')}</td><td>${r.fehler ? `<span style="color:var(--rot)">${esc(r.fehler)}</span>` : esc(r.was.join(' · '))}</td></tr>`).join('') || '<tr><td colspan="3">Die Datei enthält nichts Neues.</td></tr>'}</tbody></table></div>
        <div class="reihe ende"><button class="knopf leise" data-akt="importWeg">Verwerfen</button><button class="knopf" data-akt="importLos" ${gut.length ? '' : 'disabled'}>${gut.length} ${gut.length === 1 ? 'Änderung' : 'Änderungen'} übernehmen</button></div></section>` : ''}`;
  },
};
EIN.csvDatei = async z => {
  const d = z.files[0]; if (!d) return;
  try {
    const zeilen = liesCsv(await d.text());
    if (zeilen.length < 2) throw new Error('Die Datei ist leer.');
    importPlan = pruefeImport(zeilen);
  } catch (e) { importPlan = []; toast(e.message); }
  render();
};
AKT.importWeg = () => { importPlan = []; render(); };
AKT.importLos = async () => {
  const gut = importPlan.filter(r => r.was?.length);
  try { await sende('/api/sicherung'); } catch (e) { return toast('Die Sicherung vor dem Import hat nicht geklappt. Nichts geändert.'); }
  gut.forEach(r => {
    Object.assign(r.v.plan, r.neu);
    if (r.neu.datum && !r.v.plan.zeit) r.v.plan.zeit = S.einstellungen.zeit || '18:00';
    if (r.neu.datum === '') r.v.plan.zeit = '';
    merke(r.v, `Import: ${r.was.join(', ')}`);
  });
  await speichereViele(gut.map(r => r.v));
  importPlan = []; await neuLaden(); render();
  toast(`${gut.length} ${gut.length === 1 ? 'Änderung' : 'Änderungen'} übernommen. Der Stand davor liegt in den Sicherungen.`);
};

EIN.einstZeit = z => { S.einstellungen.zeit = z.value || '18:00'; speichereEinstellungen().then(() => toast('Uhrzeit gespeichert.')); };
EIN.einstTag = () => { S.einstellungen.tage = $$('input[data-wechsel=einstTag]:checked').map(x => Number(x.value)); speichereEinstellungen(); };
