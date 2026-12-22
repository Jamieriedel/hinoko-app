'use strict';
/* POSTZENTRALE · Look „Glas und Stein“.
   Diese Datei lädt nach allen Bereichen und vor start.js. Sie ersetzt die Übersicht (Fächer zum Swipen, Kalender-Streifen,
   Karten), die Beiträge-Liste, den Seitenkopf und die Zahlen in der Navigation. Alle Aktionen (data-akt) bleiben die alten. */

const G = { fi: null, band: '14', pfHolt: false, pfZeit: 0, koHolt: false, tuHolt: false, raum: '', raumN: 0 };
const G_PFEIL = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const G_ZURUECK = '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
try { S.bAnsicht = localStorage.getItem('pz-bAnsicht') || 'liste'; } catch { S.bAnsicht = 'liste'; }

/* ---------- Kopf, Navigation, Hintergrund ---------- */

function gRaum(p) {
  if (!p || p === G.raum) return;
  if (!thumb(p)) return;
  G.raum = p;
  const l = $$('.raum i');
  if (!l.length) return;
  const neu = l[G.raumN = 1 - G.raumN], alt = l[1 - G.raumN], url = thumb(p, 400), bild = new Image();
  bild.onload = () => { if (G.raum !== p) return; neu.style.backgroundImage = `url('${url}')`; neu.classList.add('an'); alt.classList.remove('an'); };
  bild.src = url;
}
const gUngelesen = () => 0;
const gAufgaben = () => brauchtDich().filter(b => b.art !== 'leis').length;

function renderNav() {
  const faellig = S.videos.filter(v => stand(v) === 'faellig').length, post = gUngelesen();
  const zahl = {
    beitraege: faellig ? `<span class="zahl-k rot" title="überfällig">${faellig}</span>` : `<span class="zahl-k">${S.videos.length}</span>`,
    kalender: `<span class="zahl-k" title="mit Termin">${S.videos.filter(v => v.plan.datum).length}</span>`,
  };
  $('#nav').innerHTML = NAV.filter(([k]) => navDa(k)).map(([k, t]) => t
    ? `<a href="#/${k}" class="${S.seite === k ? 'an' : ''}"><svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${t}</span>${zahl[k] || ''}</a>`
    : `<div class="vorzeile">${k}</div>`).join('');
  const fertig = S.videos.filter(v => stand(v) === 'gepostet').length, alle = S.videos.length || 1;
  $('#seiteFuss').innerHTML = `<span>${fertig} von ${S.videos.length} gepostet</span><div class="balken"><i style="width:${fertig / alle * 100}%"></i></div>
    <span data-ab="${AB.zustand}">${abText()}</span>`;
  const a = gAufgaben();
  if ($('#gGlocke em')) $('#gGlocke em').textContent = a || '';
  if ($('#gPost em')) $('#gPost em').textContent = post || '';
}
function gKopf(s) {
  const vor = s.vorzeile ? s.vorzeile() : '', pille = s.pille ? s.pille() : '', rechts = s.kopfRechts ? s.kopfRechts() : '';
  return `<section class="g-kopf"><div>${vor ? `<div class="g-vor"><i class="puls"></i><span>${esc(vor)}</span></div>` : ''}
    <h1 class="g-gross">${esc(s.titel)}${pille ? `<span class="g-pille">${esc(pille)}</span>` : ''}</h1></div>${rechts ? `<div class="g-rechts">${rechts}</div>` : ''}</section>`;
}
function render() {
  renderNav();
  const s = SEITEN[S.seite];
  $('#obenTitel').innerHTML = `<i class="puls"></i><span>${esc(fmtLang.format(new Date()))}</span>`;
  $('#inhalt').innerHTML = (S.seite === 'uebersicht' ? '' : gKopf(s)) + s.render();
  if (s.nach) s.nach();
}
AKT.gBraucht = () => {
  const zeig = () => $('#uBraucht')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (S.seite === 'uebersicht') zeig(); else { location.hash = '#/uebersicht'; setTimeout(zeig, 250); }
};
AKT.gFilter = z => { S.fStand = z.dataset.stand; S.fSaeule = ''; S.suche = ''; $('#suche').value = ''; location.hash = '#/beitraege'; if (S.seite === 'beitraege') render(); };

/* ================= Übersicht ================= */

function uFaecherListe() {
  const offen = S.videos.filter(v => v.plan.datum && stand(v) !== 'gepostet').sort(nachTermin);
  return offen.length ? offen : S.videos.filter(v => v.plan.cover).slice(0, 12);
}
function uStart(liste) {
  const h = heute();
  let i = liste.findIndex(v => v.plan.datum >= h);
  if (i < 0) i = Math.max(0, liste.length - 1);
  return i;
}
const uWann = v => v.plan.datum ? `${fmtTag.format(tag(v.plan.datum))}${v.plan.zeit ? ' · ' + v.plan.zeit : ''}` : 'noch kein Termin';
const uMarke = v => !v.plan.datum ? `Nr. ${v.nr}` : relTag(v.plan.datum).replace(/^./, c => c.toUpperCase()) + (v.plan.zeit && Math.abs(Math.round((tag(v.plan.datum) - tag(heute())) / 864e5)) < 2 ? ' ' + v.plan.zeit : '');
const uNetze = v => `<div class="g-netze">${PLS.map(k => `<i class="${v.plan.pl[k].an ? (v.plan.gepostet[k] ? 'ok' : '') : 'aus'}" title="${PL[k].name}${v.plan.gepostet[k] ? ': gepostet' : v.plan.pl[k].an ? '' : ': aus'}">${PL[k].kurz}</i>`).join('')}</div>`;

function uRing(v) {
  const n = Math.round((tag(v.plan.datum) - tag(heute())) / 864e5), st = stand(v);
  const anteil = st === 'faellig' ? 1 : Math.max(.04, 1 - Math.min(n, 14) / 14);
  const innen = st === 'faellig' ? '<b class="wort">Über</b><small>fällig</small>' : n === 0 ? `<b class="wort">Heute</b><small>${v.plan.zeit || ''}</small>` : n === 1 ? `<b class="wort">Morgen</b><small>${v.plan.zeit || ''}</small>` : `<b>${n}</b><small>Tage</small>`;
  return `<div class="u-ring ${st === 'faellig' ? 'rot' : ''}"><svg viewBox="0 0 100 100"><circle class="b" cx="50" cy="50" r="45"/><circle class="w" cx="50" cy="50" r="45" style="stroke-dashoffset:${282.74 * (1 - anteil)}"/></svg><div>${innen}</div></div>`;
}
function uPost(v) {
  const st = stand(v), fehlt = pruefe(v).filter(p => !p.ok).map(p => p.kurz);
  const chips = st === 'faellig' ? '<span class="w">Überfällig</span>' : (fehlt.length ? fehlt.map(f => `<span class="w">${esc(f)} fehlt</span>`).join('') : '<span class="s">Alles da</span>') + `<span>${STAND[st]}</span>`;
  return `<article class="u-post" data-akt="auf" data-id="${v.id}" tabindex="0" role="button" aria-label="${esc(v.titel)} öffnen">
    <div class="tb ${v.plan.cover ? '' : 'ohne'}" ${bg(v.plan.cover, 360)}>${v.plan.cover ? '' : 'noch kein Titelbild'}</div>
    <div class="text"><div class="ob"><div><h3>${esc(v.titel)}</h3><div class="u-meta">Nr. ${v.nr} · ${SAEULEN[v.saeule] || ''}${v.frei ? '' : ' · Hook ' + esc(v.plan.hook || 'A')}</div></div><span class="g-kn">${G_PFEIL}</span></div>
      <div class="u-satz">${esc((v.plan.caption || '').split('\n')[0] || v.untertitel || 'Noch keine Caption')}</div>
      <div class="u-chips">${chips}</div>
      <div class="fuss"><div>${uNetze(v)}<div class="u-wann">${uWann(v)}</div></div>${uRing(v)}</div></div></article>`;
}
function uBandListe() {
  const h = heute(), in14 = iso(plusTage(new Date(), 13));
  const offen = S.videos.filter(v => v.plan.datum && stand(v) !== 'gepostet').sort(nachTermin);
  if (G.band === 'faellig') return offen.filter(v => stand(v) === 'faellig');
  if (G.band === 'alle') return offen;
  return offen.filter(v => v.plan.datum >= h && v.plan.datum <= in14);
}
function uKontenInnen() {
  const k = PLS.map(p => [p, S.konten[p] || {}]), bereit = k.filter(([, c]) => c.status === 'bereit').length;
  return `<div class="u-gr">${bereit}<small>von ${k.length} bereit</small></div><div class="u-ut">${k.filter(([, c]) => c.status === 'fehlt').length} fehlen noch</div>
    <div class="u-staebe">${k.map(([p, c]) => `<i class="${c.status === 'bereit' ? 's' : c.status === 'fehlt' ? 'aus' : ''}" style="height:${c.status === 'bereit' ? 36 : 14}px" title="${PL[p].name}"></i>`).join('')}<span>je Plattform</span></div>`;
}
function uZahlenInnen() {
  const vor28 = iso(plusTage(new Date(), -28)), g = S.videos.filter(v => hatGepostet(v) && gepostetAm(v) >= vor28);
  const auf = g.reduce((s, v) => s + summe(v, 'aufrufe'), 0);
  return `<div class="u-gr">${kurzZahl(auf)}<small>Aufrufe</small></div><div class="u-ut">${g.length} ${g.length === 1 ? 'Beitrag' : 'Beiträge'} in 28 Tagen</div>
    <div class="u-spur"><i style="width:${Math.min(100, g.length / (MARKE.ziel28 || 28) * 100)}%"></i></div><div class="u-spurtext"><span>${g.length} gepostet</span><span>Ziel ${MARKE.ziel28 || 28}</span></div>`;
}

SEITEN.uebersicht = {
  titel: 'Übersicht',
  vorzeile: () => fmtLang.format(new Date()),
  render() {
    const n = f => S.videos.filter(f).length, alle = S.videos.length || 1;
    const h = heute(), in7 = iso(plusTage(new Date(), 6));
    const woche = S.videos.filter(v => v.plan.datum >= h && v.plan.datum <= in7 && stand(v) !== 'gepostet').length;
    const naechstes = mitTermin().find(v => termin(v) >= new Date() && stand(v) !== 'gepostet');
    const unter = naechstes
      ? `${relTag(naechstes.plan.datum).replace(/^./, c => c.toUpperCase())} um ${naechstes.plan.zeit || '18:00'} Uhr geht <b>${esc(naechstes.titel)}</b> raus. ${allesOk(naechstes) ? (naechstes.plan.bereit ? 'Alles ist bereit.' : 'Alles ist da, es fehlt nur dein „bereit“.') : 'Es fehlt noch: ' + pruefe(naechstes).filter(p => !p.ok).map(p => p.kurz).join(', ') + '.'}`
      : 'Noch kein Video hat einen Termin. Verteile die Termine in einem Schritt.';
    const pille = woche ? `${woche} ${woche === 1 ? 'Beitrag' : 'Beiträge'} diese Woche` : 'Woche noch frei';

    // Fächer
    const fl = uFaecherListe();
    let fi = fl.findIndex(v => v.id === G.fi);
    if (fi < 0) fi = uStart(fl);
    G.fi = fl[fi]?.id || null;
    const blaetter = fl.map((v, i) => `<button type="button" class="u-blatt ${v.plan.cover ? '' : 'ohne'}" data-i="${i}" data-id="${v.id}" tabindex="-1" ${bg(v.plan.cover, 360)} aria-label="${esc(v.titel)}"><span>${esc(uMarke(v))}</span>${v.plan.cover ? '' : `<b>${esc(v.titel)}</b>`}</button>`).join('');

    // Kalender-Streifen: 14 Tage
    let tage = '';
    for (let i = 0; i < 14; i++) {
      const d = plusTage(new Date(), i), k = iso(d), v = S.videos.filter(x => x.plan.datum === k).sort(nachTermin)[0];
      tage += v
        ? `<button type="button" class="u-tag ${i ? '' : 'heute'} ${stand(v)}" data-akt="uTag" data-id="${v.id}" title="${esc(v.titel)} · ${STAND[stand(v)]}"><span class="bild ${v.plan.cover ? '' : 'ohne'}" ${bg(v.plan.cover, 240)}></span><b>${d.getDate()}</b><small>${WT[(d.getDay() + 6) % 7]}</small></button>`
        : `<button type="button" class="u-tag ${i ? '' : 'heute'}" data-akt="tagWahl" data-datum="${k}" title="Beitrag auf diesen Tag legen"><span class="bild ohne">+</span><b>${d.getDate()}</b><small>${WT[(d.getDay() + 6) % 7]}</small></button>`;
    }

    // Zahlen
    const werte = [[n(v => schnitt(v) === 'fertig'), 'Video fertig', 'alle'], [n(v => v.plan.datum), 'mit Termin', 'alle'], [n(v => v.plan.bereit), 'bereit', 'bereit'], [n(v => stand(v) === 'gepostet'), 'gepostet', 'gepostet']];
    const seg = [['d', 'entwurf', 'Entwurf'], ['s', 'bereit', 'Bereit'], ['', 'faellig', 'Überfällig'], ['g', 'gepostet', 'Gepostet']]
      .map(([kl, st, t]) => [kl, st, t, n(v => st === 'gepostet' ? ['gepostet', 'teil'].includes(stand(v)) : stand(v) === st)]).filter(x => x[3]);

    // Band
    const band = uBandListe(), nB = f => S.videos.filter(f).length;
    const fz = { 14: nB(v => v.plan.datum >= h && v.plan.datum <= iso(plusTage(new Date(), 13)) && stand(v) !== 'gepostet'), faellig: nB(v => stand(v) === 'faellig'), alle: nB(v => v.plan.datum && stand(v) !== 'gepostet') };

    // Karten
    const br = brauchtDich();
    const stufen = [[n(v => schnitt(v) === 'fertig'), 'Video fertig', 'alle'], [n(v => v.plan.cover), 'mit Titelbild', 'alle'], [n(v => v.plan.datum), 'mit Termin', 'alle'], [n(v => v.plan.bereit), 'bereit', 'bereit'], [n(v => stand(v) === 'gepostet'), 'gepostet', 'gepostet']];
    const balken = [...S.videos].sort((a, b) => a.nr - b.nr).map(v => {
      const st = stand(v), p = pruefe(v), ok = p.filter(x => x.ok).length / p.length;
      const hoch = st === 'gepostet' ? 100 : Math.max(8, Math.round(ok * 82) + (v.plan.bereit ? 8 : 0));
      return `<i class="${st === 'gepostet' || st === 'teil' ? 'g' : st === 'faellig' ? 'r' : st === 'bereit' ? 's' : ''}" style="height:${hoch}%" data-akt="auf" data-id="${v.id}" title="${v.nr} ${esc(v.titel)} · ${STAND[st]}"></i>`;
    }).join('');
    const imPlan = S.videos.filter(v => v.plan.datum || hatGepostet(v)), basis = imPlan.length ? imPlan : S.videos;
    const mix = Object.keys(SAEULEN).map(k => [k, basis.filter(v => v.saeule === k).length]).filter(([, w]) => w);
    const vor28 = iso(plusTage(new Date(), -28));
    const lief = S.videos.filter(v => hatGepostet(v) && summe(v, 'aufrufe') > 0 && gepostetAm(v) >= vor28).sort((a, b) => summe(b, 'aufrufe') - summe(a, 'aufrufe'));

    return `
      <section class="u-buehne rein"><div class="u-feld">
        <div class="u-sp">
          <div><h1 class="u-gross gruss">${gruss()},<br>${esc(MARKE.vorname || '')}</h1><div class="u-pillen"><span class="g-pille">${pille}</span>${MARKE.saison ? `<span class="g-pille saison">${esc(MARKE.saison.name)} · ${esc(MARKE.saison.zeit)}</span>` : ''}</div><p class="u-unter">${unter}</p></div>
          <article class="u-glas dunkel"><div class="u-kopf"><h2>Kalender</h2><span class="u-blase" id="uBlase"></span></div><div class="u-tage" id="uTage">${tage}</div></article>
        </div>
        <div class="u-mitte">
          ${fl.length ? `<div class="u-faecher" id="uFaecher" tabindex="0" role="listbox" aria-label="Die nächsten Videos. Mit den Pfeiltasten oder durch Ziehen blättern.">${blaetter}</div>
          <div class="u-boden"></div>
          <div class="u-wahl"><button type="button" class="u-nav" data-akt="uVor" data-n="-1" aria-label="Vorheriges Video">${G_ZURUECK}</button>
            <div class="u-wahl-t"><b id="uTitel"></b><small id="uInfo"></small></div>
            <button type="button" class="u-nav" data-akt="uVor" data-n="1" aria-label="Nächstes Video">${G_PFEIL}</button></div>
          <div class="u-punkte" id="uPunkte">${fl.map((v, i) => `<button type="button" data-akt="uGeh" data-i="${i}" aria-label="${esc(v.titel)}"></button>`).join('')}</div>
          <div class="u-tat" id="uTat"></div>
          <div class="u-hilfe"><i class="puls"></i><span>Ziehen, wischen oder Pfeiltasten</span></div>`
          : `<div class="leer"><b>Noch nichts geplant</b>Sobald Videos einen Termin haben, blätterst du hier durch die nächsten.<br><br><button class="knopf" data-akt="verteilen">Termine verteilen</button></div>`}
        </div>
        <div class="u-sp" style="justify-content:flex-end">
          <article class="u-glas"><div class="u-kopf"><h2>Beiträge</h2><a class="u-pfeil" href="#/beitraege" aria-label="Zu den Beiträgen">${G_PFEIL}</a></div>
            <div class="u-werte">${werte.map(([w, t, st]) => `<button type="button" data-akt="gFilter" data-stand="${st}"><span class="n">${w}<sup>/${S.videos.length}</sup></span><small>${t}</small></button>`).join('')}</div>
            <div class="u-seg">${seg.map(([kl, st, t, w]) => `<button type="button" class="${kl}" style="flex:${w} 1 0" data-akt="gFilter" data-stand="${st}" title="${w} ${t}">${w / alle < .16 ? w : w + ' ' + t}</button>`).join('')}</div></article>
          <div class="u-zwei">
            <a class="u-glas u-klein" href="#/konten"><div class="u-kopf"><h2>Konten</h2><span class="u-pfeil">${G_PFEIL}</span></div>${uKontenInnen()}</a>
            <a class="u-glas u-klein" href="#/auswertung"><div class="u-kopf"><h2>Instagram</h2><span class="u-pfeil">${G_PFEIL}</span></div>${uZahlenInnen()}</a>
          </div>
        </div>
      </div></section>

      <div class="u-filter rein" style="animation-delay:.12s">
        ${[['14', 'Nächste 14 Tage'], ['faellig', 'Überfällig'], ['alle', 'Alle mit Termin']].map(([k, t]) => `<button type="button" class="u-fp ${G.band === k ? 'an' : ''}" data-akt="uBand" data-k="${k}">${t} <b>${fz[k]}</b></button>`).join('')}
        <button type="button" class="u-fp" data-akt="verteilen">Termine verteilen</button>
        <div class="u-blaettern"><button type="button" class="u-nav" data-akt="uBandVor" data-n="-1" aria-label="Zurück">${G_ZURUECK}</button>
          <span><b id="uBandNr">${band.length ? '01' : '00'}</b> / ${String(band.length).padStart(2, '0')}</span>
          <button type="button" class="u-nav" data-akt="uBandVor" data-n="1" aria-label="Weiter">${G_PFEIL}</button></div>
      </div>
      <div class="u-reihe rein" style="animation-delay:.2s">
        ${band.length ? `<div class="u-band" id="uBand">${band.map(uPost).join('')}</div>` : `<div class="u-leerband"><div><b>${G.band === 'faellig' ? 'Nichts ist überfällig' : 'In diesem Zeitraum ist nichts geplant'}</b></div></div>`}
      </div>

      <div class="u-abschnitt"><h2>Auf einen Blick</h2><span>${fmtLang.format(new Date())}</span></div>
      <div class="u-raster">
        <article class="gk hell s2"><div class="gk-kopf"><div><div class="gk-titel">Stand der Beiträge</div><div class="gk-unter">Ein Balken je Beitrag, Nummer 1 bis ${S.videos.length}. Je höher, desto weiter. Ein Klick öffnet ihn.</div></div><a class="u-pfeil" href="#/beitraege" aria-label="Zu den Beiträgen">${G_PFEIL}</a></div>
          <div class="u-diagramm">${balken}</div>
          <div class="u-leg"><span><i></i>Entwurf</span><span><i class="s"></i>Bereit</span><span><i class="g"></i>Gepostet</span><span><i class="r"></i>Überfällig</span></div>
          <div class="u-kacheln">${stufen.map(([w, t, st]) => `<button type="button" class="u-kachel" data-akt="gFilter" data-stand="${st}"><b>${w}<small> / ${S.videos.length}</small></b><span>${t}</span><div class="balken"><i style="width:${w / alle * 100}%"></i></div></button>`).join('')}</div></article>

        <article class="gk s2" id="uBraucht"><div class="gk-kopf"><div><div class="gk-titel">Braucht dich</div><div class="gk-unter">Das Dringendste zuerst.</div></div><span class="gk-zahl">${br.length}</span></div>
          <div class="u-liste">${br.slice(0, 6).map(b => `<div class="u-lz"><i class="u-pkt ${b.art === 'rot' ? 'rot' : b.art === 'leis' ? '' : 'gelb'}"></i><div class="tx"><b>${esc(b.titel)}</b><span title="${esc(b.text)}">${esc(b.text)}</span></div>
            <button class="knopf ${b.art === 'rot' ? '' : 'leise'} klein-k" data-akt="${b.akt}" ${b.id ? `data-id="${b.id}"` : ''} ${b.ziel ? `data-ziel="${b.ziel}"` : ''} ${b.stand ? `data-stand="${b.stand}"` : ''}>${b.knopf}</button></div>`).join('')
            || '<div class="leer"><b>Nichts braucht dich</b>Nichts ist überfällig und die nächsten sieben Tage sind bereit.</div>'}</div>
          ${br.length > 6 ? `<p class="klein">Dazu ${br.length - 6 === 1 ? 'kommt 1 weiterer Punkt' : `kommen ${br.length - 6} weitere Punkte`}. Sie rücken nach, sobald die ersten erledigt sind.</p>` : ''}</article>

        <article class="gk"><div class="gk-kopf"><div><div class="gk-titel">Was lief</div><div class="gk-unter">Die letzten 28 Tage, nach Aufrufen.</div></div><a class="u-pfeil" href="#/auswertung" aria-label="Zur Auswertung">${G_PFEIL}</a></div>
          ${lief.length ? `<div class="top3" style="margin-top:12px">${lief.slice(0, 3).map(v => `<button class="top" data-akt="auf" data-id="${v.id}"><span class="mini" ${bg(v.plan.cover, 120)}></span>
            <span><b>${esc(v.titel)}</b><span>${fmtKurz.format(tag(v.plan.datum))} · ${fmtZahl(interaktion(v))} Reaktionen</span></span><em>${kurzZahl(summe(v, 'aufrufe'))}</em></button>`).join('')}</div>`
            : '<div class="leer"><b>Noch keine Zahlen</b>Nach dem Posten trägst du Aufrufe und Likes beim Beitrag ein.</div>'}</article>

        <article class="gk"><div class="gk-kopf"><div><div class="gk-titel">Themen-Mix</div><div class="gk-unter">${imPlan.length ? 'Geplante und gepostete Videos' : 'Alle Videos'} nach Säule.</div></div></div>
          <div class="mix" style="margin-top:16px">${mix.map(([k, w]) => `<i style="width:${w / basis.length * 100}%;background:var(--${k})" title="${SAEULEN[k]}: ${w}"></i>`).join('')}</div>
          <div class="legende">${mix.map(([k, w]) => `<span>${punkt(k)}${SAEULEN[k]} <b>${w}</b></span>`).join('')}</div></article>
      </div>`;
  },
  nach() { uFaecherStart(); uBandStart(); },
};

/* ---------- Fächer: blättern durch Ziehen, Wischen, Pfeile, Punkte, Tasten ---------- */

function uSetz(i, versatz = 0) {
  const f = $('#uFaecher');
  if (!f) return;
  const bl = $$('.u-blatt', f), n = bl.length;
  i = Math.max(0, Math.min(n - 1, i));
  bl.forEach((b, j) => {
    const o = j - i - versatz, a = Math.abs(o);
    b.style.setProperty('--o', o.toFixed(3)); b.style.setProperty('--a', Math.min(a, 3).toFixed(3));
    b.style.zIndex = String(50 - Math.round(a * 4));
    b.classList.toggle('m', j === i && !versatz); b.classList.toggle('weg', a > 2.6);
  });
  if (versatz) return;
  f.dataset.i = i;
  const v = S.videos.find(x => x.id === bl[i].dataset.id);
  if (!v) return;
  G.fi = v.id;
  const st = stand(v);
  $('#uTitel').textContent = v.titel;
  $('#uInfo').textContent = `${uWann(v)} · ${STAND[st]}`;
  $$('#uPunkte button').forEach((p, j) => p.classList.toggle('an', j === i));
  $$('.u-wahl .u-nav').forEach(k => { k.disabled = Number(k.dataset.n) < 0 ? i === 0 : i === n - 1; });
  $('#uTat').innerHTML = `<button class="knopf klein-k" data-akt="auf" data-id="${v.id}">Öffnen</button>`
    + (st === 'faellig' ? `<button class="knopf leise klein-k" data-akt="posten" data-id="${v.id}">Jetzt posten</button>` : '')
    + `<a class="knopf leise klein-k" href="#/kalender">Im Kalender</a>`;
  $$('#uTage .u-tag').forEach(t => t.classList.toggle('an', t.dataset.id === v.id));
  $('#uBlase').textContent = v.plan.datum ? `${fmtTag.format(tag(v.plan.datum))} · ${v.titel}${v.plan.zeit ? ' · ' + v.plan.zeit : ''}` : v.titel;
  gRaum(v.plan.cover);
}
function uFaecherStart() {
  const f = $('#uFaecher');
  if (!f) { gRaum(S.videos.find(v => v.plan.cover)?.plan.cover); return; }
  const bl = $$('.u-blatt', f);
  uSetz(Math.max(0, bl.findIndex(b => b.dataset.id === G.fi)));
  const jetzt = () => Number(f.dataset.i) || 0;
  let zug = null, rad = 0;
  f.addEventListener('pointerdown', e => {
    if (e.button) return;
    zug = { x: e.clientX, i: jetzt(), weit: false, ziel: e.target.closest('.u-blatt') };
    f.setPointerCapture(e.pointerId);
  });
  f.addEventListener('pointermove', e => {
    if (!zug) return;
    const dx = e.clientX - zug.x;
    if (!zug.weit && Math.abs(dx) < 7) return;
    zug.weit = true; f.classList.add('zieht');
    const v = Math.max(-zug.i - .35, Math.min(bl.length - 1 - zug.i + .35, -dx / 98));
    zug.v = v; uSetz(zug.i, v);
  });
  const ende = e => {
    if (!zug) return;
    const z = zug; zug = null;
    f.classList.remove('zieht');
    if (z.weit) { uSetz(Math.round(z.i + (z.v || 0))); return; }
    if (e.type !== 'pointerup' || !z.ziel) return;
    const j = Number(z.ziel.dataset.i);
    if (j === z.i) oeffne(z.ziel.dataset.id); else uSetz(j);
  };
  f.addEventListener('pointerup', ende);
  f.addEventListener('pointercancel', ende);
  f.addEventListener('wheel', e => {
    const quer = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
    if (!quer) return;
    e.preventDefault();
    if (Date.now() - rad < 260 || Math.abs(quer) < 8) return;
    rad = Date.now(); uSetz(jetzt() + (quer > 0 ? 1 : -1));
  }, { passive: false });
  f.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); uSetz(jetzt() + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); uSetz(jetzt() - 1); }
    else if (e.key === 'Home') { e.preventDefault(); uSetz(0); }
    else if (e.key === 'End') { e.preventDefault(); uSetz(bl.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffne(bl[jetzt()].dataset.id); }
  });
}
AKT.uVor = z => uSetz((Number($('#uFaecher')?.dataset.i) || 0) + Number(z.dataset.n));
AKT.uGeh = z => uSetz(Number(z.dataset.i));
AKT.uTag = z => {
  const i = $$('#uFaecher .u-blatt').findIndex(b => b.dataset.id === z.dataset.id);
  if (i < 0) return oeffne(z.dataset.id);
  if (z.classList.contains('an')) return oeffne(z.dataset.id);
  uSetz(i);
};

/* ---------- Band der nächsten Posts: wischen, ziehen, blättern ---------- */

let uZug = null;
window.addEventListener('pointermove', e => {
  const b = uZug && $('#uBand');
  if (!b) return;
  const dx = e.clientX - uZug.x;
  if (!uZug.weit && Math.abs(dx) < 7) return;
  uZug.weit = true; b.classList.add('zieht'); b.scrollLeft = uZug.s - dx;
});
window.addEventListener('pointerup', () => {
  const z = uZug, b = $('#uBand');
  uZug = null;
  if (!z || !z.weit || !b) return;
  b.classList.remove('zieht');
  b.dataset.gezogen = '1'; setTimeout(() => delete b.dataset.gezogen, 60);
  b.scrollTo({ left: Math.round(b.scrollLeft / z.schritt) * z.schritt, behavior: 'smooth' });
});
function uBandStart() {
  const b = $('#uBand');
  if (!b) return;
  const schritt = () => (b.firstElementChild?.getBoundingClientRect().width || 440) + 16;
  const zeig = () => { const e = $('#uBandNr'); if (e) e.textContent = String(Math.min(b.children.length, Math.round(b.scrollLeft / schritt()) + 1)).padStart(2, '0'); };
  b.addEventListener('scroll', zeig, { passive: true });
  b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) uZug = { x: e.clientX, s: b.scrollLeft, weit: false, schritt: schritt() }; });
  b.addEventListener('click', e => { if (b.dataset.gezogen) { e.stopPropagation(); e.preventDefault(); } }, true);
  b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.u-post')) e.target.click(); });
}
AKT.uBandVor = z => { const b = $('#uBand'); if (b) b.scrollBy({ left: Number(z.dataset.n) * ((b.firstElementChild?.getBoundingClientRect().width || 440) + 16), behavior: 'smooth' }); };
AKT.uBand = z => { G.band = z.dataset.k; const y = window.scrollY; render(); window.scrollTo(0, y); };

/* ================= Beiträge ================= */

function renderListe(liste) {
  return `<section class="b-tab"><div class="b-kopf"><input type="checkbox" data-wechsel="waehlAlle" ${liste.length && liste.every(v => S.wahl.has(v.id)) ? 'checked' : ''} aria-label="Alle auswählen"><span>Nr.</span><span>Bild</span><span>Beitrag</span><span>Thema</span><span>Termin</span><span>Fortschritt</span><span>Plattformen</span><span>Stand</span><span></span></div>
    ${liste.map(v => {
      const st = stand(v), p = pruefe(v), fehlt = p.filter(x => !x.ok).map(x => x.kurz);
      return `<div class="b-z ${S.wahl.has(v.id) ? 'gewaehlt' : ''}" data-akt="auf" data-id="${v.id}" tabindex="0" role="button" aria-label="${esc(v.titel)}">
        <span data-akt="nix"><input type="checkbox" data-wechsel="waehlEins" data-id="${v.id}" ${S.wahl.has(v.id) ? 'checked' : ''} aria-label="Auswählen"></span>
        <span class="nr">${String(v.nr).padStart(2, '0')}</span>
        <div class="tb ${v.plan.cover ? '' : 'ohne'}" ${bg(v.plan.cover, 120)}></div>
        <div class="ti"><b>${esc(v.titel)}</b><span>${esc((v.plan.caption || '').split('\n')[0] || v.untertitel || 'Noch keine Caption')}</span></div>
        <div class="sp-t">${punkt(v.saeule)} ${SAEULEN[v.saeule] || ''}<small>${v.frei ? esc(v.art || 'Eigener Beitrag') : 'Hook ' + esc(v.plan.hook || 'A')}</small></div>
        <div class="sp-t">${v.plan.datum ? `${fmtTag.format(tag(v.plan.datum))}${v.plan.zeit ? ' · ' + v.plan.zeit : ''}<small>${relTag(v.plan.datum)}</small>` : '<small>noch kein Termin</small>'}</div>
        <div><div class="b-schritte">${p.map(x => `<i class="${x.ok ? 'ok' : ''}" title="${esc(x.text)}"></i>`).join('')}</div><div class="b-schritt-t">${fehlt.length ? 'Fehlt: ' + esc(fehlt.join(', ')) : 'Alles da'}</div></div>
        ${uNetze(v)}
        <span class="stand ${st}">${STAND[st]}</span>
        <span class="g-kn">${G_PFEIL}</span></div>`;
    }).join('')}</section>`;
}
SEITEN.beitraege = {
  titel: 'Beiträge',
  vorzeile: () => `Alle Beiträge im Plan · ${PLS.map(k => PL[k].name).join(', ')}`,
  pille: () => `${S.videos.length} im Plan`,
  kopfRechts: () => `<div class="umschalt"><button class="${S.bAnsicht === 'liste' ? 'an' : ''}" data-akt="bAnsicht" data-art="liste">Liste</button><button class="${S.bAnsicht === 'raster' ? 'an' : ''}" data-akt="bAnsicht" data-art="raster">Raster</button></div>
    <button class="knopf" data-akt="neu">+ Neuer Beitrag</button>`,
  render() {
    const n = f => S.videos.filter(f).length;
    const kenns = [['alle', 'Alle', S.videos.length, 'im Plan'], ['entwurf', 'Entwurf', n(v => stand(v) === 'entwurf'), 'noch in Arbeit'], ['bereit', 'Bereit', n(v => stand(v) === 'bereit'), 'warten auf den Termin'],
      ['faellig', 'Überfällig', n(v => stand(v) === 'faellig'), 'Termin ist vorbei'], ['gepostet', 'Gepostet', n(v => ['gepostet', 'teil'].includes(stand(v))), 'ganz oder teils']];
    const ohne = n(v => schnitt(v) !== 'fertig');
    const liste = gefiltert();
    [...S.wahl].forEach(id => { if (!S.videos.some(v => v.id === id)) S.wahl.delete(id); });
    return `<div class="b-kenns">${kenns.map(([k, t, w, u]) => `<button type="button" class="b-kenn ${S.fStand === k ? 'an' : ''}" data-akt="fStand" data-stand="${k}"><span class="kz"><b>${w}</b><small>${k === 'alle' ? 'Beiträge' : 'von ' + S.videos.length}</small></span><span class="kt">${t}<span>${u}</span></span></button>`).join('')}</div>
      <div class="leiste"><div class="chips">
        ${Object.entries(SAEULEN).filter(([k]) => S.videos.some(v => v.saeule === k)).map(([k, t]) => `<button class="chip ${S.fSaeule === k ? 'an' : ''}" data-akt="fSaeule" data-saeule="${k}">${punkt(k)}&nbsp; ${t}</button>`).join('')}
        <button class="chip trenner ${S.fStand === 'ohne' ? 'an' : ''}" data-akt="fStand" data-stand="${S.fStand === 'ohne' ? 'alle' : 'ohne'}">Ohne fertiges Video<b>${ohne}</b></button></div>
      <span class="luft"></span>
      <span class="klein" style="margin:0">${liste.length} ${liste.length === 1 ? 'Beitrag' : 'Beiträge'}${S.suche ? ` für „${esc(S.suche)}“` : ''}</span>
      <select data-wechsel="bSort" aria-label="Sortieren"><option value="nr" ${S.bSort === 'nr' ? 'selected' : ''}>Reihenfolge 1 bis ${S.videos.length}</option><option value="termin" ${S.bSort === 'termin' ? 'selected' : ''}>Nach Termin</option></select></div>
      ${liste.length ? (S.bAnsicht === 'liste' ? renderListe(liste) : renderRaster(liste)) : '<div class="leer"><b>Nichts gefunden</b>Kein Beitrag passt zu diesem Filter.</div>'}
      ${S.wahl.size ? `<div class="sammel"><b>${S.wahl.size} gewählt</b>
        <button class="knopf leise klein-k" data-akt="schieb" data-n="-1">1 Tag früher</button><button class="knopf leise klein-k" data-akt="schieb" data-n="1">1 Tag später</button><button class="knopf leise klein-k" data-akt="schieb" data-n="7">1 Woche später</button>
        <button class="knopf leise klein-k" data-akt="sammelTerminWeg">Termin entfernen</button>
        ${PLS.map(k => `<button class="knopf leise klein-k" data-akt="sammelPl" data-pl="${k}" title="${PL[k].name} für die Auswahl an- oder ausschalten">${PL[k].kurz} an/aus</button>`).join('')}
        <span class="luft"></span><button class="knopf klein-k" data-akt="wahlWeg">Auswahl aufheben</button></div>` : ''}`;
  },
};
AKT.bAnsicht = z => { S.bAnsicht = z.dataset.art; try { localStorage.setItem('pz-bAnsicht', S.bAnsicht); } catch { /* ohne Merken */ } render(); };

/* Kopf-Zusätze für die übrigen Bereiche */
SEITEN.kalender.pille = () => `${S.videos.filter(v => v.plan.datum).length} mit Termin`;
