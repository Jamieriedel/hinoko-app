'use strict';
/* Zentrale · Instagram-Zahlen, Follower, Beiträge als Tabelle */

function schoenesMax(max) {
  if (max <= 0) return 1;
  const stufe = 10 ** Math.floor(Math.log10(max)), f = max / stufe;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * stufe;
}
/* Säulen in echter Pixelbreite, damit die Schrift auf jedem Gerät gleich groß bleibt. d: [{ w, kurz, lang, blass, id }] */
function saeulen(feld, d, { fmt = fmtZahl, linie, namen = 34, titel = '' } = {}) {
  if (!feld) return;
  if (!d.length) { feld.innerHTML = '<p class="ruhig">Noch keine Werte in diesem Zeitraum.</p>'; return; }
  const W = Math.max(240, feld.clientWidth), H = 232, l = 44, o = 16, u = 28, h = H - o - u, s = (W - l) / d.length, bw = Math.min(26, s * .58);
  const top = schoenesMax(Math.max(1, ...d.map(x => x.w), linie?.w || 0)), y = w => o + h * (1 - w / top), jede = Math.ceil(d.length / Math.max(1, Math.floor((W - l) / namen)));
  feld.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="${esc(titel)}">
    ${[0, .5, 1].filter(p => fmt !== fmtZahl || Number.isInteger(top * p)).map(p => `<line x1="${l}" x2="${W}" y1="${y(top * p)}" y2="${y(top * p)}"/><text x="${l - 10}" y="${y(top * p) + 4}" text-anchor="end">${kurzZahl(top * p)}</text>`).join('')}
    ${d.map((m, i) => { const x = l + i * s + (s - bw) / 2, b = m.w > 0 ? Math.max(3, m.w / top * h) : 0, a = o + h - b, r = Math.min(5, b);
      return `<g class="m ${m.blass ? 'lauf' : ''}" data-i="${i}" tabindex="0" ${m.id ? `data-akt="auf" data-id="${m.id}" role="button"` : 'role="img"'} aria-label="${esc(m.lang)}: ${fmt(m.w)}"><rect class="ziel" x="${l + i * s}" y="0" width="${s}" height="${H}" rx="8"/>
        ${b ? `<path d="M${x},${o + h}V${a + r}Q${x},${a} ${x + r},${a}H${x + bw - r}Q${x + bw},${a} ${x + bw},${a + r}V${o + h}Z"/>` : ''}
        ${(d.length - 1 - i) % jede === 0 ? `<text x="${l + (i + .5) * s}" y="${H - 8}" text-anchor="middle">${esc(m.kurz)}</text>` : ''}</g>`; }).join('')}
    ${linie ? `<line class="sh-linie" x1="${l}" x2="${W}" y1="${y(linie.w)}" y2="${y(linie.w)}"/><text class="sh-lt" x="${W}" y="${y(linie.w) - 6}" text-anchor="end">${esc(linie.name)}</text>` : ''}</svg>`;
  tipps(feld, i => `<b>${fmt(d[i].w)}</b>${esc(d[i].lang)}`, i => l + (i + .5) * s);
}
function tipps(feld, html, mitte) {
  feld.insertAdjacentHTML('beforeend', '<div class="sh-tipp" hidden></div>');
  const tipp = $('.sh-tipp', feld), zeig = g => { const i = +g.dataset.i; tipp.innerHTML = html(i); tipp.hidden = false; tipp.style.left = Math.min(feld.clientWidth - tipp.offsetWidth, Math.max(0, mitte(i) - tipp.offsetWidth / 2)) + 'px'; };
  $$('g.m', feld).forEach(g => { g.onpointerenter = g.onfocus = () => zeig(g); g.onblur = () => { tipp.hidden = true; }; });
  feld.onpointerleave = () => { tipp.hidden = true; };
}
function verlaufsLinie(feld, punkte, { fmt = fmtZahl, titel = 'Follower im Verlauf' } = {}) {
  if (!feld || punkte.length < 2) return;
  const W = Math.max(240, feld.clientWidth), H = 170, l = 44, r = 14, o = 14, u = 28, zeit = punkte.map(p => tag(p.d).getTime()), min = Math.min(...punkte.map(p => p.n)), max = Math.max(...punkte.map(p => p.n));
  const luft = Math.max(2, (max - min) * .2), unten = Math.max(0, Math.floor(min - luft)), oben = Math.ceil(max + luft), X = t => l + (t - zeit[0]) / (zeit[zeit.length - 1] - zeit[0] || 1) * (W - l - r), Y = n => o + (1 - (n - unten) / (oben - unten)) * (H - o - u);
  feld.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="${titel}">${[unten, oben].map(w => `<line x1="${l}" x2="${W}" y1="${Y(w)}" y2="${Y(w)}"/><text x="${l - 10}" y="${Y(w) + 4}" text-anchor="end">${kurzZahl(w)}</text>`).join('')}
    <polyline points="${punkte.map((p, i) => `${X(zeit[i])},${Y(p.n)}`).join(' ')}"/>${punkte.map((p, i) => `<g class="m" data-i="${i}" tabindex="0" role="img" aria-label="${fmtKurz.format(tag(p.d))}: ${fmt(p.n)}"><circle class="ziel" cx="${X(zeit[i])}" cy="${Y(p.n)}" r="18"/><circle cx="${X(zeit[i])}" cy="${Y(p.n)}" r="4.5"/></g>`).join('')}
    <text x="${l}" y="${H - 6}">${fmtKurz.format(tag(punkte[0].d))}</text><text x="${W - 2}" y="${H - 6}" text-anchor="end">${fmtKurz.format(tag(punkte[punkte.length - 1].d))}</text></svg>`;
  tipps(feld, i => `<b>${fmt(punkte[i].n)}</b>${new Intl.DateTimeFormat('de-DE').format(tag(punkte[i].d))}`, i => X(zeit[i]));
}

/* ================= Instagram ================= */

const gepostete = () => alleBeitraege().filter(hatGepostet).sort((a, b) => gepostetAm(a).localeCompare(gepostetAm(b)) || nachTermin(a, b));
const prozent = (a, b) => b ? komma(a / b * 100) + ' %' : '–';
function vergleich(titel, gruppen) {
  const l = gruppen.filter(g => g.l.length).map(g => ({ ...g, w: g.l.reduce((a, v) => a + summe(v, 'aufrufe'), 0) / g.l.length })).sort((a, b) => b.w - a.w);
  if (l.length < 2) return '';
  return `<section class="sh-karte"><h2>${titel}</h2><ul class="sh-quellen">${l.map(g => `<li><span>${g.punkt || ''}${esc(g.name)} <small>${mehrzahl(g.l.length, 'Beitrag', 'Beiträge')}</small></span><b>${kurzZahl(g.w)}</b><div class="sh-spur"><i style="width:${l[0].w ? g.w / l[0].w * 100 : 0}%"></i></div></li>`).join('')}</ul></section>`;
}
SEITEN.auswertung = {
  titel: 'Instagram',
  rechts: () => S.konten.ig.link ? `<a class="knopf leise" href="${esc(S.konten.ig.link)}" target="_blank" rel="noopener">Profil öffnen</a>` : '',
  render() {
    const alle = gepostete(), mit = alle.filter(hatZahlen), auf = mit.reduce((a, v) => a + summe(v, 'aufrufe'), 0), re = mit.reduce((a, v) => a + reaktionen(v), 0), n = in28().length, soll = MARKE.ziel28 || 12;
    const f = folgerListe(), letzter = f[f.length - 1], vor = letzter && [...f].reverse().find(x => (tag(letzter.d) - tag(x.d)) / 864e5 >= 27) || (f.length > 1 ? f[0] : null), plus = vor && vor !== letzter ? letzter.n - vor.n : null;
    return `<div class="sh">${S.insta ? '' : '<div class="sh-warn"><p><b>Zahlen automatisch holen</b> statt eintippen: Aufrufe, Likes und Follower kommen dann jeden Morgen von selbst.</p><button class="sh-link" data-akt="igEin">Einrichten</button></div>'}<div class="sh-oben"><section class="sh-held"><div class="sh-kopf"><div><span class="sh-label">Aufrufe</span><strong>${kurzZahl(auf)}</strong><span class="sh-neben">${mit.length ? `aus ${mehrzahl(mit.length, 'Beitrag', 'Beiträgen')} mit Zahlen, im Schnitt ${kurzZahl(auf / mit.length)}` : S.insta ? 'Noch keine Beiträge' : 'Trag bei geposteten Beiträgen die Aufrufe ein'}</span></div></div><div class="sh-chart" id="igChart"></div></section>
        <div class="sh-seite">
          <section class="sh-karte"><span class="sh-label">Follower</span><strong>${letzter ? fmtZahl(letzter.n) : '–'}</strong><span class="sh-neben">${plus === null ? '' : `${plus >= 0 ? '+' : '−'}${fmtZahl(Math.abs(plus))} seit ${fmtKurz.format(tag(vor.d))}`}</span>${S.insta ? '' : '<button class="sh-link" data-akt="follower">Eintragen</button>'}</section>
          <section class="sh-karte"><span class="sh-label">Beiträge in 28 Tagen</span><strong>${n}</strong><div class="sh-spur"><i style="width:${Math.min(100, n / soll * 100)}%"></i></div><span class="sh-neben">Ziel ${soll}</span></section>
          <section class="sh-karte"><span class="sh-label">Reaktionen je Aufruf</span><strong>${prozent(re, auf)}</strong><span class="sh-neben">Likes, Kommentare, geteilt, gespeichert</span></section></div></div>
      <div class="sh-unten gleich">${vergleich('Welche Säule zieht', Object.entries(SAEULEN).map(([k, name]) => ({ name, punkt: k === 'fr' ? '' : `<i class="punkt" style="background:var(--${k})"></i>`, l: mit.filter(v => v.saeule === k) })))}${vergleich('Welches Format zieht', ARTEN_ALLE.map(name => ({ name, l: mit.filter(v => v.art === name) })))}</div>
      ${mit.length > 1 && mit.length < 9 ? '<p class="ruhig">Aufrufe im Schnitt je Beitrag. Unter neun Beiträgen ist der Vergleich noch Zufall.</p>' : ''}
      <section class="sh-karte"><h2>Zahlen je Beitrag</h2>${alle.length ? `<ul class="zl">${[...alle].reverse().map(v => `<li><button data-akt="${v.ig ? 'auf' : 'zahlenEin'}" data-id="${v.id}">${bild(v)}<span><b>${esc(v.titel)}</b><small>${gepostetAm(v) ? fmtKurz.format(tag(gepostetAm(v))) : ''} · ${esc(v.art)}</small></span>${hatZahlen(v) ? `<strong>${kurzZahl(summe(v, 'aufrufe'))}<small>${summe(v, 'aufrufe') ? `${prozent(reaktionen(v), summe(v, 'aufrufe'))} Reaktionen` : mehrzahl(reaktionen(v), 'Reaktion', 'Reaktionen')}</small></strong>` : '<em>Eintragen</em>'}</button></li>`).join('')}</ul>` : '<p class="ruhig">Sobald ein Beitrag als gepostet markiert ist, trägst du hier seine Zahlen ein.</p>'}</section>
      ${f.length ? `<section class="sh-karte"><h2>Follower im Verlauf</h2>${f.length > 1 ? '<div class="sh-chart dunkel" id="igFolger"></div>' : '<p class="ruhig">Ab dem zweiten Eintrag entsteht hier eine Linie.</p>'}
        ${S.konten.ig.folger.length ? `<details class="klapp"><summary>Eigene Einträge</summary><ul class="m-sich">${[...S.konten.ig.folger].reverse().map(e => `<li><span>${new Intl.DateTimeFormat('de-DE').format(tag(e.d))}: ${fmtZahl(e.n)}</span><button class="link" data-akt="folgerWeg" data-d="${e.d}">Entfernen</button></li>`).join('')}</ul></details>` : ''}</section>` : ''}</div>`;
  },
  nach() {
    const l = gepostete().filter(hatZahlen).slice(-20);
    saeulen($('#igChart'), l.map(v => ({ w: summe(v, 'aufrufe'), kurz: gepostetAm(v) ? fmtKurz.format(tag(gepostetAm(v))) : '', lang: v.titel, id: v.id })), { namen: 48, titel: 'Aufrufe je Beitrag' });
    verlaufsLinie($('#igFolger'), folgerListe().slice(-180));
  },
};
const zahlFeld = (n, t, w) => `<label class="m-feld">${t}<input type="number" min="0" step="1" inputmode="numeric" name="${n}" value="${w ?? ''}"></label>`;
AKT.zahlenEin = async z => {
  const v = S.videos.find(x => x.id === z.dataset.id); if (!v) return;
  const ok = await dialog(`<form method="dialog"><h2>${esc(v.titel)}</h2><p>Die Werte stehen in Instagram unter „Insights ansehen“.</p><div class="m-zwei">${ZAHLEN.map(([n, t]) => zahlFeld(n, t, v.plan.zahlen.ig?.[n])).join('')}</div>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok !== 'ja') return;
  const neu = Object.fromEntries(ZAHLEN.map(([n]) => { const w = $(`#dlg [name=${n}]`).value; return [n, w === '' ? '' : Math.max(0, Math.round(Number(w)))]; }));
  v.plan.zahlen.ig = { ...neu, stand: heute() }; merke(v, 'Zahlen eingetragen'); speichern(v, true);
  if (S.offen) renderEditor(); else bleib();
  toast('Zahlen gespeichert.');
};
AKT.follower = async () => {
  const f = S.konten.ig.folger, ok = await dialog(`<form method="dialog"><h2>Followerzahl</h2><div class="m-zwei"><label class="m-feld">Follower<input type="number" min="0" step="1" inputmode="numeric" id="foN" placeholder="${f.length ? f[f.length - 1].n : ''}" required></label><label class="m-feld">Datum<input type="date" id="foD" value="${heute()}" max="${heute()}" required></label></div>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  const n = $('#foN')?.value, d = $('#foD')?.value; if (ok !== 'ja' || n === '' || !d) return;
  S.konten.ig.folger = [...f.filter(e => e.d !== d), { d, n: Math.max(0, Math.round(Number(n))) }].sort((a, b) => a.d.localeCompare(b.d));
  speichereKonten(); bleib(); toast('Followerzahl gespeichert.');
};
AKT.folgerWeg = z => { S.konten.ig.folger = S.konten.ig.folger.filter(e => e.d !== z.dataset.d); speichereKonten(); bleib(); };

/* ================= Beiträge als Tabelle (CSV) ================= */

const csvFeld = w => { let s = String(w ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const alsCsv = zeilen => new Blob(['\ufeff' + zeilen.map(z => z.map(csvFeld).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
AKT.exportCsv = () => {
  ladeHerunter(alsCsv([['ID', 'Titel', 'Art', 'Säule', 'Datum', 'Zeit', 'Stand', 'Caption', ...ZAHLEN.map(([, t]) => t)],
    ...gefiltertAlle().map(v => [v.id, v.titel, v.art, SAEULEN[v.saeule], v.plan.datum, v.plan.zeit, STAND[stand(v)], caption(v), ...ZAHLEN.map(([n]) => summe(v, n) || '')])]), `hinoko-beitraege-${heute()}.csv`);
};
const gefiltertAlle = () => [...S.videos].sort((a, b) => a.nr - b.nr);
function liesCsv(text) {
  text = text.replace(/^\ufeff/, '');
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
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) { m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); if (m) m = [0, m[3], m[2], m[1]]; }
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? iso(d) : null;
}
function pruefeImport(zeilen) {
  const kopf = zeilen[0].map(s => s.trim().toLowerCase()), sp = n => kopf.indexOf(n), iId = sp('id'), iDatum = sp('datum'), iZeit = sp('zeit'), iCap = sp('caption');
  if (iId < 0) throw new Error('In der Datei fehlt die Spalte „ID“. Am besten zuerst exportieren.');
  const ohneStrich = s => s.replace(/^'(?=[=+\-@])/, '');
  return zeilen.slice(1).map((z, i) => {
    const v = S.videos.find(v => v.id === z[iId]?.trim()), neu = {}, was = [];
    if (!v) return { fehler: `Zeile ${i + 2}: Beitrag nicht gefunden` };
    const roh = iDatum >= 0 ? (z[iDatum] || '').trim() : null, d = roh === null ? v.plan.datum || '' : roh ? liesDatum(roh) : '';
    if (d === null) return { fehler: `${v.titel}: Datum „${roh}“ nicht lesbar` };
    if (d !== (v.plan.datum || '')) { neu.datum = d; was.push(d ? `Termin ${fmtTag.format(tag(d))}` : 'Termin entfernt'); }
    if (iZeit >= 0 && (z[iZeit] || '').trim()) {
      const m = z[iZeit].trim().match(/^(\d{1,2})[:.](\d{2})/), t = m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
      if (!t) return { fehler: `${v.titel}: Uhrzeit „${z[iZeit]}“ nicht lesbar` };
      if (t !== (v.plan.zeit || '')) { neu.zeit = t; was.push(`${t} Uhr`); }
    }
    if (iCap >= 0) { const c = ohneStrich(z[iCap] || '').replace(/\r\n/g, '\n').trim(); if (c && c !== caption(v).trim()) { neu.caption = c; was.push('neue Caption'); } }
    if (hatGepostet(v) && (neu.datum !== undefined || neu.zeit)) return { fehler: `${v.titel}: schon gepostet, Termin bleibt` };
    return { v, neu, was };
  });
}
EIN.csvDatei = async z => {
  const d = z.files[0]; z.value = ''; if (!d) return;
  let plan;
  try { const zeilen = liesCsv(await d.text()); if (zeilen.length < 2) throw new Error('Die Datei ist leer.'); plan = pruefeImport(zeilen); } catch (e) { return toast(e.message); }
  const gut = plan.filter(r => r.was?.length), schlecht = plan.filter(r => r.fehler);
  if (!gut.length && !schlecht.length) return toast('Die Datei enthält nichts Neues.');
  const ok = await dialog(`<form method="dialog"><h2>Tabelle einlesen</h2><p>${gut.length ? `${mehrzahl(gut.length, 'Beitrag ändert', 'Beiträge ändern')} sich.` : 'Es gibt nichts zu übernehmen.'} Der jetzige Stand wird vorher gesichert.</p>
    <ul class="m-sich">${schlecht.map(r => `<li class="warn">${esc(r.fehler)}</li>`).join('')}${gut.map(r => `<li><span>${esc(r.v.titel)}</span><span class="ruhig">${esc(r.was.join(', '))}</span></li>`).join('')}</ul>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja" ${gut.length ? '' : 'disabled'}>Übernehmen</button></div></form>`, 'breit');
  if (ok !== 'ja') return;
  try { await sende('/api/sicherung'); } catch { return toast('Die Sicherung davor hat nicht geklappt. Nichts geändert.'); }
  gut.forEach(({ v, neu, was }) => {
    Object.assign(v.plan, neu);
    if (v.plan.datum && !v.plan.zeit) v.plan.zeit = S.einstellungen.zeit || '18:00';
    if (!v.plan.datum) v.plan.zeit = '';
    merke(v, `Tabelle: ${was.join(', ')}`);
  });
  await speichereViele(gut.map(r => r.v)); await neuLaden(); bleib();
  toast(`${mehrzahl(gut.length, 'Beitrag', 'Beiträge')} geändert.`);
};
