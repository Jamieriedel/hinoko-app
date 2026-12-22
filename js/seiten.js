'use strict';
/* POSTZENTRALE · Seiten: Übersicht, Beiträge, Kalender, Profil-Raster */

const nachTermin = (a, b) => (a.plan.datum + (a.plan.zeit || '')).localeCompare(b.plan.datum + (b.plan.zeit || '')) || a.nr - b.nr;
const mitTermin = () => S.videos.filter(v => v.plan.datum).sort(nachTermin);

/* ================= Übersicht ================= */

function brauchtDich() {
  const aus = [], h = heute(), in7 = iso(plusTage(new Date(), 7));
  S.videos.filter(v => stand(v) === 'faellig').sort(nachTermin).forEach(v => {
    const offen = PLS.filter(k => v.plan.pl[k].an && !v.plan.gepostet[k]).map(k => PL[k].name);
    aus.push({ art: 'rot', titel: `${v.titel} ist überfällig`, text: `Geplant für ${fmtTag.format(tag(v.plan.datum))}, ${v.plan.zeit || ''} Uhr. Offen: ${offen.join(', ')}.`, akt: 'posten', id: v.id, knopf: 'Jetzt posten' });
  });
  S.videos.filter(v => v.plan.datum >= h && v.plan.datum <= in7 && !hatGepostet(v) && stand(v) !== 'faellig' && !(v.plan.bereit && allesOk(v))).sort(nachTermin).forEach(v => {
    const fehlt = pruefe(v).filter(p => !p.ok).map(p => p.kurz);
    aus.push({ art: '', titel: `${v.titel} geht ${relTag(v.plan.datum)} raus`, text: fehlt.length ? `Es fehlt noch: ${fehlt.join(', ')}.` : 'Alles da. Nur noch auf „Bereit“ setzen.', akt: 'auf', id: v.id, knopf: 'Öffnen' });
  });
  const geplant = mitTermin().filter(v => v.plan.datum >= h);
  if (!S.videos.some(v => v.plan.datum)) {
    aus.push({ art: '', titel: 'Noch kein Video hat einen Termin', text: 'Verteile die Videos in einem Schritt auf Tage. Danach kannst du im Kalender schieben.', akt: 'verteilen', knopf: 'Termine verteilen' });
  } else if (geplant.length) {
    const belegt = new Set(geplant.map(v => v.plan.datum)), ende = geplant[geplant.length - 1].plan.datum, luecken = [];
    for (let i = 0; i < 14; i++) { const d = iso(plusTage(new Date(), i)); if (d > ende) break; if (!belegt.has(d)) luecken.push(fmtKurz.format(tag(d))); }
    if (luecken.length) aus.push({ art: 'leis', titel: `${luecken.length} ${luecken.length === 1 ? 'Tag' : 'Tage'} ohne Video in den nächsten zwei Wochen`, text: luecken.slice(0, 6).join(', ') + (luecken.length > 6 ? ' …' : ''), akt: 'geh', ziel: '#/kalender', knopf: 'Kalender' });
    let lauf = 1;
    for (let i = 1; i < geplant.length; i++) {
      lauf = geplant[i].saeule === geplant[i - 1].saeule ? lauf + 1 : 1;
      if (lauf === 3) { aus.push({ art: 'leis', titel: `Dreimal ${SAEULEN[geplant[i].saeule]} hintereinander`, text: `${fmtKurz.format(tag(geplant[i - 2].plan.datum))} bis ${fmtKurz.format(tag(geplant[i].plan.datum))}. Ein anderes Thema dazwischen hält den Mix frisch.`, akt: 'geh', ziel: '#/kalender', knopf: 'Kalender' }); break; }
    }
  }
  const ohne = S.videos.filter(v => !v.frei && schnitt(v) === 'fehlt').length;
  if (ohne) aus.push({ art: 'leis', titel: `${ohne} Videos sind noch nicht geschnitten`, text: 'Lade das fertige Video im Beitrag hoch.', akt: 'filter', stand: 'ohne', knopf: 'Ansehen' });
  return aus;
}

/* Die Übersicht steht in glas.js. */

AKT.filter =z => { S.fStand = z.dataset.stand; S.fSaeule = ''; location.hash = '#/beitraege'; };

/* ================= Beiträge ================= */

function gefiltert() {
  const s = S.suche.trim().toLowerCase();
  return S.videos.filter(v => {
    if (S.fSaeule && v.saeule !== S.fSaeule) return false;
    if (s && !(`${v.nr} ${v.titel}`.toLowerCase().includes(s) || (s.length > 2 && (v.plan.caption || '').toLowerCase().includes(s)))) return false;
    const st = stand(v);
    if (S.fStand === 'alle') return true;
    if (S.fStand === 'ohne') return schnitt(v) !== 'fertig';
    if (S.fStand === 'gepostet') return st === 'gepostet' || st === 'teil';
    return st === S.fStand;
  }).sort(S.bSort === 'termin' ? (a, b) => (!a.plan.datum - !b.plan.datum) || nachTermin(a, b) : (a, b) => a.nr - b.nr);
}
function renderRaster(liste) {
  return `<div class="raster ${S.wahl.size ? 'auswahl-an' : ''}">${liste.map(v => {
    const st = stand(v);
    return `<div class="karte ${S.wahl.has(v.id) ? 'gewaehlt' : ''}" data-akt="auf" data-id="${v.id}" tabindex="0" role="button" aria-label="${esc(v.titel)}">
      <div class="bild ${v.plan.cover ? '' : 'leer'}" ${bg(v.plan.cover, 360)}>${v.plan.cover ? '' : `<span class="name">${esc(v.titel)}</span>`}<span class="nr">${v.nr}</span><span class="stand ${st}">${STAND[st]}</span>
        <span class="haken" data-akt="waehl" data-id="${v.id}" title="Auswählen">✓</span></div>
      <div class="unten"><div class="t">${punkt(v.saeule)}${esc(v.titel)}</div>${wann(v)}<div class="marken">${marken(v)}</div></div></div>`;
  }).join('')}</div>`;
}
function renderListe(liste) {
  return `<table class="liste"><thead><tr><th><input type="checkbox" data-wechsel="waehlAlle" ${liste.length && liste.every(v => S.wahl.has(v.id)) ? 'checked' : ''} aria-label="Alle auswählen"></th><th>Nr.</th><th></th><th>Titel</th><th>Termin</th><th>Stand</th><th>Video und Plattformen</th><th>Caption</th></tr></thead><tbody>${liste.map(v => {
    const st = stand(v);
    return `<tr data-akt="auf" data-id="${v.id}" tabindex="0" class="${S.wahl.has(v.id) ? 'gewaehlt' : ''}"><td data-akt="nix"><input type="checkbox" data-wechsel="waehlEins" data-id="${v.id}" ${S.wahl.has(v.id) ? 'checked' : ''} aria-label="Auswählen"></td><td>${v.nr}</td><td><div class="mini" ${bg(v.plan.cover, 120)}></div></td>
      <td><b>${punkt(v.saeule)} ${esc(v.titel)}</b></td><td>${wann(v)}</td><td><span class="stand ${st}">${STAND[st]}</span></td>
      <td><div class="marken">${marken(v)}</div></td><td><div class="cap">${esc((v.plan.caption || '').split('\n')[0])}</div></td></tr>`;
  }).join('')}</tbody></table>`;
}
SEITEN.beitraege = {
  titel: 'Beiträge',
  vorzeile: () => `${S.videos.length} Beiträge · ${PLS.map(k => PL[k].name).join(', ')}`,
  render() {
    const n = f => S.videos.filter(f).length;
    const chips = [['alle', 'Alle', S.videos.length], ['entwurf', 'Entwurf', n(v => stand(v) === 'entwurf')], ['bereit', 'Bereit', n(v => stand(v) === 'bereit')],
      ['faellig', 'Überfällig', n(v => stand(v) === 'faellig')], ['gepostet', 'Gepostet', n(v => ['gepostet', 'teil'].includes(stand(v)))], ['ohne', 'Ohne fertiges Video', n(v => schnitt(v) !== 'fertig')]];
    const liste = gefiltert();
    [...S.wahl].forEach(id => { if (!S.videos.some(v => v.id === id)) S.wahl.delete(id); });
    return `<div class="leiste"><div class="chips">${chips.map(([k, t, w]) => `<button class="chip ${S.fStand === k ? 'an' : ''}" data-akt="fStand" data-stand="${k}">${t}<b>${w}</b></button>`).join('')}
        ${Object.entries(SAEULEN).filter(([k]) => S.videos.some(v => v.saeule === k)).map(([k, t], i) => `<button class="chip ${i ? '' : 'trenner'} ${S.fSaeule === k ? 'an' : ''}" data-akt="fSaeule" data-saeule="${k}">${punkt(k)}&nbsp; ${t}</button>`).join('')}</div>
      <span class="luft"></span>
      <select data-wechsel="bSort" aria-label="Sortieren"><option value="nr" ${S.bSort === 'nr' ? 'selected' : ''}>Reihenfolge 1 bis ${S.videos.length}</option><option value="termin" ${S.bSort === 'termin' ? 'selected' : ''}>Nach Termin</option></select>
      <div class="umschalt"><button class="${S.bAnsicht === 'raster' ? 'an' : ''}" data-akt="bAnsicht" data-art="raster">Raster</button><button class="${S.bAnsicht === 'liste' ? 'an' : ''}" data-akt="bAnsicht" data-art="liste">Liste</button></div></div>
      ${liste.length ? (S.bAnsicht === 'liste' ? renderListe(liste) : renderRaster(liste)) : '<div class="leer"><b>Nichts gefunden</b>Kein Beitrag passt zu diesem Filter.</div>'}
      ${S.wahl.size ? `<div class="sammel"><b>${S.wahl.size} gewählt</b>
        <button class="knopf leise klein-k" data-akt="schieb" data-n="-1">1 Tag früher</button><button class="knopf leise klein-k" data-akt="schieb" data-n="1">1 Tag später</button><button class="knopf leise klein-k" data-akt="schieb" data-n="7">1 Woche später</button>
        <button class="knopf leise klein-k" data-akt="sammelTerminWeg">Termin entfernen</button>
        ${PLS.map(k => `<button class="knopf leise klein-k" data-akt="sammelPl" data-pl="${k}" title="${PL[k].name} für die Auswahl an- oder ausschalten">${PL[k].kurz} an/aus</button>`).join('')}
        <span class="luft"></span><button class="knopf klein-k" data-akt="wahlWeg">Auswahl aufheben</button></div>` : ''}`;
  },
};
AKT.nix = () => {};
AKT.fStand = z => { S.fStand = z.dataset.stand; render(); };
AKT.fSaeule = z => { S.fSaeule = S.fSaeule === z.dataset.saeule ? '' : z.dataset.saeule; render(); };
AKT.bAnsicht = z => { S.bAnsicht = z.dataset.art; render(); };
EIN.bSort = z => { S.bSort = z.value; render(); };
AKT.waehl = z => { const id = z.dataset.id; S.wahl.has(id) ? S.wahl.delete(id) : S.wahl.add(id); render(); };
EIN.waehlEins = z => AKT.waehl(z);
EIN.waehlAlle = z => { gefiltert().forEach(v => z.checked ? S.wahl.add(v.id) : S.wahl.delete(v.id)); render(); };
AKT.wahlWeg = () => { S.wahl.clear(); render(); };
const gewaehlt = () => S.videos.filter(v => S.wahl.has(v.id));
AKT.schieb = async z => {
  const n = Number(z.dataset.n), l = gewaehlt().filter(v => v.plan.datum && !hatGepostet(v));
  if (!l.length) return toast('In der Auswahl hat kein offenes Video einen Termin.');
  l.forEach(v => { v.plan.datum = iso(plusTage(tag(v.plan.datum), n)); merke(v, 'Termin verschoben'); });
  render(); await speichereViele(l); toast(`${l.length} ${l.length === 1 ? 'Termin' : 'Termine'} verschoben.`);
};
AKT.sammelTerminWeg = async () => {
  const l = gewaehlt().filter(v => v.plan.datum && !hatGepostet(v));
  l.forEach(v => { v.plan.datum = ''; v.plan.zeit = ''; merke(v, 'Termin entfernt'); });
  render(); await speichereViele(l); toast(`${l.length} ${l.length === 1 ? 'Termin' : 'Termine'} entfernt.`);
};
AKT.sammelPl = async z => {
  const k = z.dataset.pl, l = gewaehlt().filter(v => !v.plan.gepostet[k]), an = l.some(v => !v.plan.pl[k].an);
  l.forEach(v => { v.plan.pl[k].an = an; merke(v, `${PL[k].name} ${an ? 'an' : 'aus'}`); });
  render(); await speichereViele(l); toast(`${PL[k].name} für ${l.length} Beiträge ${an ? 'an' : 'aus'}.`);
};

/* ================= Kalender ================= */

function kalTag(d, liste, fremd) {
  const k = iso(d), da = liste.filter(v => v.plan.datum === k).sort(nachTermin);
  return `<div class="tag ${fremd ? 'fremd' : ''} ${k === heute() ? 'heute' : ''}" data-datum="${k}"><span class="n"><span>${S.kalArt === 'woche' ? fmtTag.format(d) : d.getDate() + '.'}</span><button data-akt="tagWahl" data-datum="${k}" title="Beitrag auf diesen Tag legen">+</button></span>${da.map(v => kalKarte(v)).join('')}</div>`;
}
SEITEN.kalender = {
  titel: 'Kalender',
  vorzeile: () => `${S.videos.filter(v => v.plan.datum).length} von ${S.videos.length} mit Termin`,
  render() {
    const liste = S.fSaeule ? S.videos.filter(v => v.saeule === S.fSaeule) : S.videos;
    if (!S.monat) {
      const h = heute(), naechster = mitTermin().find(v => v.plan.datum >= h) || mitTermin()[0];
      const d = naechster ? tag(naechster.plan.datum) : new Date();
      S.monat = new Date(d.getFullYear(), d.getMonth(), 1); S.woche = montag(d);
    }
    let zellen = '', titel;
    if (S.kalArt === 'woche') {
      titel = `${fmtKurz.format(S.woche)} bis ${fmtKurz.format(plusTage(S.woche, 6))}${S.woche.getFullYear()}`.replace(/(\d{4})$/, ' $1');
      for (let i = 0; i < 7; i++) zellen += kalTag(plusTage(S.woche, i), liste, false);
    } else {
      const m = S.monat, start = montag(m), letzter = new Date(m.getFullYear(), m.getMonth() + 1, 0);
      const wochen = Math.ceil((((m.getDay() + 6) % 7) + letzter.getDate()) / 7);
      titel = fmtMonat.format(m);
      zellen = WT.map(t => `<div class="wt">${t}</div>`).join('');
      for (let i = 0; i < wochen * 7; i++) { const d = plusTage(start, i); zellen += kalTag(d, liste, d.getMonth() !== m.getMonth()); }
    }
    const ohne = liste.filter(v => !v.plan.datum);
    return `<div class="kal-kopf"><button class="rund" data-akt="kalNav" data-r="-1" title="Zurück">‹</button><h2>${titel}</h2><button class="rund" data-akt="kalNav" data-r="1" title="Vor">›</button>
        <button class="knopf leise klein-k" data-akt="kalHeute">Heute</button>
        <div class="umschalt"><button class="${S.kalArt === 'monat' ? 'an' : ''}" data-akt="kalArt" data-art="monat">Monat</button><button class="${S.kalArt === 'woche' ? 'an' : ''}" data-akt="kalArt" data-art="woche">Woche</button></div>
        <span class="luft"></span><button class="knopf" data-akt="verteilen">Termine verteilen</button></div>
      <p class="klein nur-maus" style="margin:-4px 0 12px">Karte auf einen Tag ziehen. Liegt dort schon ein Video, tauschen die beiden. Der Farbstreifen zeigt die Säule.</p>
      <div class="kal-wrap"><div class="kal ${S.kalArt}">${zellen}</div>
      <aside class="ablage tag" data-datum=""><h3>Ohne Termin (${ohne.length})</h3>${ohne.map(v => kalKarte(v)).join('') || '<span class="klein">Alles verteilt.</span>'}</aside></div>`;
  },
};
AKT.kalArt = z => { S.kalArt = z.dataset.art; render(); };
AKT.kalHeute = () => { const d = new Date(); S.monat = new Date(d.getFullYear(), d.getMonth(), 1); S.woche = montag(d); render(); };
AKT.kalNav = z => {
  const r = Number(z.dataset.r);
  if (S.kalArt === 'woche') { S.woche = plusTage(S.woche, 7 * r); S.monat = new Date(S.woche.getFullYear(), S.woche.getMonth(), 1); }
  else { S.monat = new Date(S.monat.getFullYear(), S.monat.getMonth() + r, 1); S.woche = montag(S.monat); }
  render();
};
async function setzeTermin(v, ziel) {
  const alt = v.plan.datum;
  if (ziel === alt) return;
  const liste = [v];
  if (ziel && alt) S.videos.filter(x => x !== v && x.plan.datum === ziel && !hatGepostet(x)).forEach(x => { x.plan.datum = alt; merke(x, 'Termin getauscht'); liste.push(x); });
  v.plan.datum = ziel;
  if (ziel && !v.plan.zeit) v.plan.zeit = S.einstellungen.zeit || '18:00';
  if (!ziel) v.plan.zeit = '';
  merke(v, ziel ? `Termin: ${fmtKurz.format(tag(ziel))}` : 'Termin entfernt');
  render();
  await speichereViele(liste);
}
let gezogen = null;
const inhalt = $('#inhalt');
inhalt.addEventListener('dragstart', e => { const k = e.target.closest?.('.kalk'); if (k) { gezogen = k.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', gezogen); } });
inhalt.addEventListener('dragover', e => { const t = e.target.closest?.('.tag'); if (t && gezogen) { e.preventDefault(); $$('.tag.ziel').forEach(x => x.classList.remove('ziel')); t.classList.add('ziel'); } });
inhalt.addEventListener('dragend', () => { gezogen = null; $$('.tag.ziel').forEach(x => x.classList.remove('ziel')); });
inhalt.addEventListener('drop', e => {
  const t = e.target.closest?.('.tag'); if (!t || !gezogen) return;
  e.preventDefault();
  const v = S.videos.find(v => v.id === gezogen); gezogen = null;
  if (v) setzeTermin(v, t.dataset.datum);
});

/* Ein Video auf einen Tag legen */
AKT.tagWahl = async z => {
  const datum = z.dataset.datum, ohne = S.videos.filter(v => !v.plan.datum && stand(v) !== 'gepostet');
  if (!ohne.length) return toast('Alle Beiträge haben schon einen Termin. Zieh im Kalender eine Karte auf den Tag.');
  await dialog(`<form method="dialog"><h2>${fmtLang.format(tag(datum))}</h2><p>Welcher Beitrag soll an diesem Tag raus?</p>
    <div class="wahl">${ohne.map(v => kalKarte(v, 'tagSetz', `data-datum="${datum}"`)).join('')}</div>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`);
};
AKT.tagSetz = (z, e) => {
  e.preventDefault(); $('#dlg').close('');
  const v = S.videos.find(v => v.id === z.dataset.id);
  setzeTermin(v, z.dataset.datum).then(() => toast(`${v.titel} liegt jetzt auf ${fmtTag.format(tag(z.dataset.datum))}.`));
};

/* Termine verteilen */
AKT.verteilen = async () => {
  const morgen = plusTage(new Date(), 1), tage = S.einstellungen.tage || [0, 1, 2, 3, 4, 5, 6];
  const ok = await dialog(`<form method="dialog"><h2>Termine verteilen</h2>
    <p>Setzt die Beiträge in ihrer Reihenfolge auf Tage. Gepostete und überfällige bleiben, wie sie sind.</p>
    <label class="zeile">Erster Tag <input type="date" id="tStart" value="${iso(morgen)}" required></label>
    <label class="zeile">Uhrzeit <input type="time" id="tZeit" value="${S.einstellungen.zeit || '18:00'}" required></label>
    <div class="zeile" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span>Sendetage</span><span class="wtage">${WT.map((t, i) => `<label><input type="checkbox" name="wt" value="${i}" ${tage.includes(i) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</span></div>
    <label class="zeile">Welche Beiträge <select id="tUmfang"><option value="leer">nur die ohne Termin</option><option value="alle">alle offenen neu verteilen</option></select></label>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Verteilen</button></div></form>`);
  const d = $('#dlg');
  if (ok !== 'ja' || !$('#tStart', d).value) return;
  const zeit = $('#tZeit', d).value || '18:00', alle = $('#tUmfang', d).value === 'alle';
  const sendetage = $$('input[name=wt]:checked', d).map(x => Number(x.value));
  if (!sendetage.length) return toast('Bitte mindestens einen Sendetag wählen.');
  const fest = v => ['gepostet', 'teil', 'faellig'].includes(stand(v));
  const dran = S.videos.filter(v => !fest(v) && (alle || !v.plan.datum)).sort((a, b) => a.nr - b.nr);
  const belegt = new Set(S.videos.filter(v => !dran.includes(v) && v.plan.datum).map(v => v.plan.datum));
  let tagD = tag($('#tStart', d).value);
  for (const v of dran) {
    while (belegt.has(iso(tagD)) || !sendetage.includes((tagD.getDay() + 6) % 7)) tagD = plusTage(tagD, 1);
    v.plan.datum = iso(tagD); v.plan.zeit = zeit; belegt.add(iso(tagD)); merke(v, `Termin: ${fmtKurz.format(tagD)}`);
    tagD = plusTage(tagD, 1);
  }
  S.einstellungen.zeit = zeit; S.einstellungen.tage = sendetage;
  speichereEinstellungen();
  S.monat = null;
  render();
  await speichereViele(dran);
  toast(dran.length ? `${dran.length} Beiträge verteilt. Der letzte geht am ${fmtKurz.format(plusTage(tagD, -1))} raus.` : 'Es gab nichts zu verteilen.');
};

/* ================= Profil-Raster ================= */

SEITEN.raster = {
  titel: 'Profil-Raster',
  vorzeile: () => 'So sieht dein Instagram-Profil aus, wenn alles gepostet ist',
  render() {
    const hatTermine = S.videos.some(v => v.plan.datum);
    const art = S.rasterArt || (hatTermine ? 'termin' : 'nr');
    let liste = S.videos.filter(v => v.plan.pl.ig.an && v.plan.pl.ig.opt.feed !== false && (!v.frei || v.art !== 'Story'));
    if (art === 'termin') liste = liste.filter(v => v.plan.datum).sort((a, b) => nachTermin(b, a));
    else liste = liste.sort((a, b) => b.nr - a.nr);
    const k = S.konten.ig, ohneBild = liste.filter(v => !v.plan.cover).length;
    return `<div class="profil-wrap">
      <div class="telefon"><div class="ig-kopf"><span class="bild"></span><div><b>${esc(k.name || MARKE.handle || '@name')}</b><div class="ig-zahlen"><span><b>${liste.length}</b> Beiträge</span>${k.folger.length ? `<span><b>${fmtZahl(k.folger[k.folger.length - 1].n)}</b> Follower</span>` : ''}</div></div>
          <p><b style="display:inline">${esc(MARKE.name || '')}${MARKE.slogan ? ' | ' + esc(MARKE.slogan) : ''}</b>${(MARKE.bio || []).map(z => '<br>' + esc(z)).join('')}</p></div>
        <div class="ig-gitter">${liste.map(v => `<button class="ig-kachel ${hatGepostet(v) ? '' : 'geplant'}" data-akt="auf" data-id="${v.id}" ${bg(v.plan.cover, 360)} title="${v.nr} ${esc(v.titel)}">${v.plan.cover ? '' : esc(v.titel)}<i>${v.plan.datum ? fmtKurz.format(tag(v.plan.datum)) : v.nr}</i></button>`).join('')
          || '<p class="klein" style="grid-column:1/-1;padding:30px;text-align:center">Noch kein Video hat einen Termin.</p>'}</div></div>
      <div class="stapel">
        <section class="kasten"><h2>Reihenfolge</h2><p class="unter">Das neueste Video steht oben links, genau wie im Profil. Titelbilder sind auf 3:4 beschnitten.</p>
          <div class="umschalt"><button class="${art === 'termin' ? 'an' : ''}" data-akt="rasterArt" data-art="termin">Nach Termin</button><button class="${art === 'nr' ? 'an' : ''}" data-akt="rasterArt" data-art="nr">Alle in Reihenfolge 1 bis ${S.videos.length}</button></div>
          ${art === 'termin' && !hatTermine ? '<div class="hinweis ruhig">Noch kein Video hat einen Termin. Schalte auf „Alle in Reihenfolge“ oder verteile zuerst die Termine.</div>' : ''}</section>
        <section class="kasten"><h2>Worauf du achtest</h2><p class="unter">Drei Dinge, die das Raster ruhig und wiedererkennbar machen.</p>
          <div class="braucht">
            <div class="br ${ohneBild ? '' : 'leis'}"><div><b>${ohneBild ? `${ohneBild} Kacheln ohne Titelbild` : 'Jede Kachel hat ein Titelbild'}</b><span>Ohne Titelbild nimmt Instagram ein Standbild aus dem Video.</span></div>${ohneBild ? '<button class="knopf leise klein-k" data-akt="filter" data-stand="alle">Beiträge</button>' : '<span></span>'}</div>
            <div class="br leis"><div><b>Die ersten neun zählen</b><span>Wer dein Profil öffnet, sieht drei Reihen. Sie sollten zeigen, wofür du stehst.</span></div><span></span></div>
            <div class="br leis"><div><b>Halb durchsichtig heißt geplant</b><span>Volle Kacheln sind schon gepostet. Ein Klick öffnet den Beitrag.</span></div><span></span></div>
          </div></section>
      </div></div>`;
  },
};
AKT.rasterArt = z => { S.rasterArt = z.dataset.art; render(); };
