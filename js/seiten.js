'use strict';
/* POSTZENTRALE · Rahmen, Start, Beiträge, Kalender, Profil */

/* ================= Rahmen ================= */

const ICON = {
  uebersicht: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  beitraege: 'M4 6h16M4 12h16M4 18h10',
  kalender: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  raster: 'M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16',
  auswertung: 'M5 20V10M11 20V4M17 20v-7M2 20h20',
  zahlen: 'M3 17l6-6 4 4 8-9M15 6h6v6',
  finanzen: 'M4 7h16v12H4zM4 7l11-3v3M16 13h.01',
  buchungen: 'M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2zM9 9h6M9 13h6',
  plan: 'M4 20V4M4 20h16M8 16l4-4 3 2 5-7',
  euer: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  klammer: 'M19 11l-7.5 7.5a4.5 4.5 0 01-6.4-6.4L13 4.3a3 3 0 014.2 4.2l-7.6 7.6a1.4 1.4 0 01-2-2L14 7.6',
  ziele: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01',
  einstellungen: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 104 0 2 2 0 00-4 0zM6 17a2 2 0 104 0 2 2 0 00-4 0z',
  Reel: 'M4 4h16v16H4zM10 9l5 3-5 3z', Karussell: 'M4 7h12v13H4zM8 4h12v13', Bild: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4', Story: 'M7 3h10v18H7z',
  plus: 'M12 5v14M5 12h14', links: 'M15 5l-7 7 7 7', rechts: 'M9 5l7 7-7 7', zu: 'M6 6l12 12M18 6L6 18', lupe: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4', hoch: 'M12 19V6M6 12l6-6 6 6',
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const NAV = [['uebersicht', 'Start'], ['', 'Planen'], ['beitraege', 'Beiträge'], ['kalender', 'Kalender'], ['raster', 'Profil'],
  ['', 'Zahlen'], ['zahlen', 'Shop'], ['auswertung', 'Instagram'], ['ziele', 'Ziele'], ['', 'Finanzen'], ['finanzen', 'Übersicht'], ['buchungen', 'Buchungen'], ['plan', 'Finanzplan'], ['euer', 'EÜR'], ['', ''], ['einstellungen', 'Einstellungen']];
/* Auf dem Handy stehen zusammengehörige Seiten als Reiter nebeneinander */
const BEREICHE = [['Beiträge', [['beitraege', 'Liste'], ['kalender', 'Kalender'], ['raster', 'Profil']]], ['Zahlen', [['zahlen', 'Shop'], ['auswertung', 'Instagram'], ['ziele', 'Ziele']]], ['Finanzen', [['finanzen', 'Übersicht'], ['buchungen', 'Buchungen'], ['plan', 'Plan'], ['euer', 'EÜR']]]];
const bereich = seite => BEREICHE.find(([, l]) => l.some(([k]) => k === seite));

function renderNav() {
  const f = S.videos.filter(v => stand(v) === 'faellig').length, o = offeneBelege().length;
  $('#nav').innerHTML = NAV.filter(([k]) => !k || navDa(k)).map(([k, t]) => k
    ? `<a href="#/${k}" ${S.seite === k ? 'class="an" aria-current="page"' : ''}>${icon(k)}<span>${t}</span>${k === 'beitraege' && f ? `<em title="überfällig">${f}</em>` : k === 'buchungen' && o ? `<em title="Rechnungen ohne Buchung">${o}</em>` : ''}</a>`
    : `<div class="nav-t">${t}</div>`).join('');
  $('#seiteFuss').innerHTML = `<span data-ab="${AB.zustand}">${abText()}</span>`;
  const b = bereich(S.seite);
  $('#leiste').innerHTML = [['uebersicht', 'Start'], ['beitraege', 'Beiträge'], ['+'], [navDa('zahlen') ? 'zahlen' : 'auswertung', 'Zahlen'], ['finanzen', 'Finanzen']].map(([k, t]) => {
    if (k === '+') return `<button class="l-plus" data-akt="schnell" aria-label="Neu anlegen">${icon('plus')}</button>`;
    const an = k === S.seite || (b && b[0] === t);
    return `<button data-akt="leiste" data-k="${k}" ${an ? 'class="an" aria-current="page"' : ''}>${icon(k)}<span>${t}</span>${k === 'beitraege' && f ? `<em>${f}</em>` : k === 'finanzen' && o ? `<em>${o}</em>` : ''}</button>`;
  }).join('');
}
AKT.leiste = z => { if (S.seite === z.dataset.k) window.scrollTo({ top: 0, behavior: 'smooth' }); else location.hash = '#/' + z.dataset.k; };

function kopf(s) {
  const b = bereich(S.seite), unter = s.unter?.() || '', rechts = s.rechts?.() || '';
  const reiter = b ? b[1].filter(([k]) => navDa(k)) : [];
  return `<header class="kopf"><div class="kopf-t">${b ? `<h1 class="nur-schmal">${b[0]}</h1><h1 class="nur-breit">${esc(s.titel)}</h1>` : `<h1>${esc(s.titel)}</h1>`}${unter ? `<p>${unter}</p>` : ''}</div>
    ${reiter.length > 1 ? `<nav class="reiter nur-schmal" aria-label="${b[0]}">${reiter.map(([k, t]) => `<a href="#/${k}" ${S.seite === k ? 'class="an" aria-current="page"' : ''}>${t}</a>`).join('')}</nav>` : ''}
    ${rechts ? `<div class="kopf-r">${rechts}</div>` : ''}</header>`;
}
function render() {
  renderNav();
  const s = SEITEN[S.seite];
  document.title = `${s.kurz || s.titel} · hinoko`;
  $('#inhalt').innerHTML = startHinweis() + kopf(s) + s.render();
  s.nach?.();
  const n = S.videos.filter(v => stand(v) === 'faellig').length;
  try { (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {}); } catch { /* nicht unterstützt */ }
}

/* ---------- gemeinsame Bausteine ---------- */

const bild = (v, klasse = '') => `<span class="bild ${klasse} ${thumb(cover(v)) ? '' : 'ohne'}" ${bg(cover(v))}>${thumb(cover(v)) ? '' : icon(v.art)}</span>`;
const saeule = v => v.saeule === 'fr' ? '' : `<i class="punkt" style="background:var(--${v.saeule})"></i>${esc(SAEULEN[v.saeule])}`;
const wann = v => v.plan.datum ? `${fmtTag.format(tag(v.plan.datum))}${v.plan.zeit ? ' · ' + v.plan.zeit : ''}` : 'Ohne Termin';
const standPille = v => `<span class="stand ${stand(v)}">${STAND[stand(v)]}</span>`;
function zeile(v) {
  const st = stand(v), f = fehlt(v).filter(x => x !== 'Termin'), an = S.wahl.has(v.id);
  const rest = st === 'gepostet' ? (summe(v, 'aufrufe') ? `${fmtZahl(summe(v, 'aufrufe'))} Aufrufe` : hatZahlen(v) || S.insta ? '' : 'Zahlen fehlen') : f.length ? `Fehlt: ${f.join(', ')}` : st === 'entwurf' ? 'Alles da' : '';
  return `<div class="z ${an ? 'gewaehlt' : ''}" data-akt="${S.wahlAn ? 'waehl' : 'auf'}" data-id="${v.id}" tabindex="0" role="${S.wahlAn ? 'checkbox' : 'button'}" ${S.wahlAn ? `aria-checked="${an}"` : ''} aria-label="${esc(v.titel)}">
    ${S.wahlAn ? '<i class="haken"></i>' : ''}${bild(v)}<div class="z-t"><b>${esc(v.titel)}</b><span>${esc(v.art)}${v.saeule === 'fr' ? '' : ' · ' + saeule(v)}</span></div>
    <div class="z-d"><span>${wann(v)}</span>${v.plan.datum ? `<small>${relTag(v.plan.datum)}</small>` : ''}</div><div class="z-s">${standPille(v)}${rest ? `<small>${esc(rest)}</small>` : ''}</div></div>`;
}

/* ================= Start ================= */

const offeneMitTermin = () => S.videos.filter(v => v.plan.datum && !hatGepostet(v)).sort(nachTermin);
const ideen = () => S.videos.filter(v => !v.plan.datum && !hatGepostet(v)).sort((a, b) => b.nr - a.nr);
const in28 = () => { const ab = iso(plusTage(new Date(), -27)); return alleBeitraege().filter(v => hatGepostet(v) && gepostetAm(v) >= ab); };
/* Sendetage der nächsten zwei Wochen, an denen noch nichts geplant ist */
function freieTage() {
  const belegt = new Set(S.videos.map(v => v.plan.datum)), aus = [];
  for (let i = 0; i < 14; i++) { const d = plusTage(new Date(), i); if (sendetage().includes(wtag(d)) && !belegt.has(iso(d))) aus.push(iso(d)); }
  return aus;
}
/* Was als Nächstes zu tun ist. „ohne“ steht schon groß oben auf der Startseite. */
function brauchtDich(ohne) {
  const aus = [], in7 = iso(plusTage(new Date(), 7)), h = heute();
  for (const v of offeneMitTermin()) {
    if (v === ohne) continue;
    const st = stand(v), f = fehlt(v);
    if (st === 'faellig') aus.push({ titel: v.titel, text: `Überfällig seit ${fmtTag.format(tag(v.plan.datum))}`, akt: 'posten', id: v.id, knopf: 'Posten', heiss: true });
    else if (v.plan.datum <= in7 && f.length) aus.push({ titel: v.titel, text: `${gross(relTag(v.plan.datum))}. Fehlt noch: ${f.join(', ')}`, akt: 'auf', id: v.id, knopf: 'Öffnen' });
    else if (v.plan.datum <= in7 && st === 'entwurf') aus.push({ titel: v.titel, text: `${gross(relTag(v.plan.datum))}. Alles da, nur noch freigeben`, akt: 'sofortBereit', id: v.id, knopf: 'Freigeben' });
  }
  if (offeneBelege().length) aus.push({ titel: mehrzahl(offeneBelege().length, 'Rechnung', 'Rechnungen'), text: 'Eingelesen, aber noch keiner Ausgabe zugeordnet', akt: 'geh', ziel: '#/buchungen', knopf: 'Zuordnen' });
  if (!S.insta) S.videos.filter(v => hatGepostet(v) && !hatZahlen(v) && v.art !== 'Story' && v.plan.datum && abstand(v.plan.datum) <= -3 && abstand(v.plan.datum) > -45).sort(nachTermin)
    .forEach(v => aus.push({ titel: v.titel, text: 'Gepostet, aber noch ohne Zahlen', akt: 'zahlenEin', id: v.id, knopf: 'Eintragen' }));
  const frei = freieTage();
  if (S.videos.length && frei.length) aus.push({ titel: `${mehrzahl(frei.length, 'freier Sendetag', 'freie Sendetage')}`, text: frei.slice(0, 3).map(d => fmtTag.format(tag(d))).join(', ') + (frei.length > 3 ? ' …' : ''), akt: 'tagWahl', datum: frei[0], knopf: 'Füllen' });
  const f = S.konten.ig?.folger || [], letzter = f.length ? f.map(x => x.d).sort().pop() : '';
  if (!S.insta && S.videos.some(hatGepostet) && (!letzter || abstand(letzter) < -30)) aus.push({ titel: 'Followerzahl', text: letzter ? `Zuletzt eingetragen am ${fmtKurz.format(tag(letzter))}` : 'Noch nie eingetragen', akt: 'follower', knopf: 'Eintragen' });
  const a = fiListe('ausgaben')[0]?.d; if (a && abstand(a) < -40) aus.push({ titel: 'Ausgaben', text: `Seit dem ${fmtKurz.format(tag(a))} ist nichts erfasst`, akt: 'geh', ziel: '#/buchungen', knopf: 'Nachtragen' });
  return aus;
}
const brZeile = b => `<li><div><b>${esc(b.titel)}</b><span>${esc(b.text)}</span></div><button class="knopf klein ${b.heiss ? '' : 'leise'}" data-akt="${b.akt}" ${b.id ? `data-id="${b.id}"` : ''} ${b.k ? `data-k="${b.k}"` : ''} ${b.ziel ? `data-ziel="${b.ziel}"` : ''} ${b.datum ? `data-datum="${b.datum}"` : ''}>${b.knopf}</button></li>`;

function stHeld(v) {
  if (!v) {
    const l = ideen().length;
    return `<section class="held st-held leerheld"><div><span class="sh-label">Als Nächstes</span><h2>${S.videos.length ? 'Gerade ist nichts geplant' : 'Womit fängst du an?'}</h2>
      <p>${l ? `${mehrzahl(l, 'Entwurf wartet', 'Entwürfe warten')} auf einen Termin.` : 'Halte die erste Idee fest. Ein Titel genügt, der Rest kommt später.'}</p>
      <div class="reihe">${l ? '<button class="knopf" data-akt="verteilen">Termine verteilen</button><button class="knopf hell" data-akt="neu">Neue Idee</button>' : '<button class="knopf" data-akt="neu">Idee festhalten</button>'}</div></div></section>`;
  }
  const st = stand(v), f = fehlt(v), n = abstand(v.plan.datum), zeit = v.plan.zeit ? ` um ${v.plan.zeit} Uhr` : '';
  const text = st === 'faellig' ? `War für ${n === 0 ? 'heute' : n === -1 ? 'gestern' : fmtLang.format(tag(v.plan.datum))}${zeit} geplant.`
    : `${n < 2 ? gross(relTag(v.plan.datum)) : gross(fmtLang.format(tag(v.plan.datum)))}${zeit}${n >= 2 ? `, ${relTag(v.plan.datum)}` : ''}.`;
  const lage = f.length ? `Es fehlt noch: ${f.join(', ')}.` : st === 'entwurf' ? 'Alles da, nur noch freigeben.' : st === 'bereit' ? 'Alles ist bereit.' : '';
  const knopf = !f.length && (st === 'faellig' || (n === 0 && st === 'bereit')) ? `<button class="knopf" data-akt="posten" data-id="${v.id}">Jetzt posten</button><button class="knopf hell" data-akt="auf" data-id="${v.id}">Öffnen</button>`
    : f.length ? `<button class="knopf" data-akt="auf" data-id="${v.id}">Weitermachen</button>`
    : st === 'entwurf' ? `<button class="knopf" data-akt="sofortBereit" data-id="${v.id}">Freigeben</button><button class="knopf hell" data-akt="auf" data-id="${v.id}">Öffnen</button>`
    : `<button class="knopf" data-akt="auf" data-id="${v.id}">Öffnen</button>`;
  return `<section class="held st-held"><button class="st-bild" data-akt="auf" data-id="${v.id}" aria-label="${esc(v.titel)} öffnen">${bild(v)}</button>
    <div><span class="sh-label">${st === 'faellig' ? 'Überfällig' : 'Als Nächstes'}</span><h2>${esc(v.titel)}</h2><p>${text}${lage ? `<br>${esc(lage)}` : ''}</p><div class="reihe">${knopf}</div></div></section>`;
}
function stTage() {
  let h = '';
  for (let i = 0; i < 14; i++) {
    const d = plusTage(new Date(), i), k = iso(d), l = S.videos.filter(v => v.plan.datum === k).sort(nachTermin), v = l[0], frei = !v && sendetage().includes(wtag(d));
    h += `<button class="tg ${i ? '' : 'heute'} ${frei ? 'frei' : ''}" data-akt="${v ? 'auf' : 'tagWahl'}" ${v ? `data-id="${v.id}"` : ''} data-datum="${k}" aria-label="${fmtLang.format(d)}: ${v ? `${esc(v.titel)}, ${STAND[stand(v)]}` : 'frei, Beitrag einplanen'}">
      <small>${WT[wtag(d)]}</small><b>${d.getDate()}</b>${v ? bild(v) : `<span class="bild leer">${frei ? icon('plus') : ''}</span>`}${v ? `<i class="lage ${stand(v)}"></i>` : ''}${l.length > 1 ? `<em>${l.length}</em>` : ''}</button>`;
  }
  return h;
}
function stZahlen() {
  const n = in28().length, soll = MARKE.ziel28 || 12, aus = [];
  const l = buchungen(), j = heute().slice(0, 4);
  if (S.shop) {
    const z = navDa('ziele') && naechstesZiel(), b = beutelSchnitt(), m = shopMonate().pop();
    if (z) aus.push(['#/ziele', 'Beutel im Monat', komma(b, Number.isInteger(b) ? 0 : 1), `Ziel ${z.beutel} bis Ende ${mLang(z.bis)}`, b / z.beutel]);
    aus.push(['#/zahlen', `Umsatz im ${mLang(m.m).split(' ')[0]}`, eur(m.umsatz || 0), `${mehrzahl(m.bestellungen || 0, 'Bestellung', 'Bestellungen')}, Stand ${fmtKurz.format(tag(shopStand(m.m)))}`]);
  }
  if (l.length) { const e = l.filter(x => x.d.startsWith(j)).reduce((a, x) => a + (x.art === 'ein' ? 1 : -1) * wert(x), 0); aus.push(['#/finanzen', `Ergebnis ${j}`, plusMinus(e), 'Einnahmen minus erfasste Ausgaben']); }
  aus.push(['#/auswertung', 'Beiträge in 28 Tagen', n, `Ziel ${soll}`, n / soll]);
  return aus.map(([u, t, w, s, p]) => `<a class="sh-karte" href="${u}"><span class="sh-label">${t}</span><strong>${w}</strong>${p === undefined ? '' : `<span class="sh-spur"><i style="width:${Math.min(100, p * 100)}%"></i></span>`}<span class="sh-neben">${s}</span></a>`).join('');
}
SEITEN.uebersicht = {
  get titel() { return `${gruss()}${MARKE.vorname ? ', ' + MARKE.vorname : ''}`; }, kurz: 'Start',
  unter: () => `${fmtLang.format(new Date())}${MARKE.saison ? `<span class="saison">${esc(MARKE.saison.name)}</span>` : ''}`,
  rechts: () => `<a class="rund nur-schmal zahnrad" href="#/einstellungen" aria-label="Einstellungen">${icon('einstellungen')}</a>`,
  render() {
    const v = offeneMitTermin()[0], br = brauchtDich(v), l = ideen(), n = S.alleAufgaben ? 99 : 4;
    return `<div class="st">
      ${stHeld(v)}
      <section class="sh-karte st-br"><h2>Zu tun</h2>${br.length ? `<ul class="br">${br.slice(0, n).map(brZeile).join('')}</ul>${br.length > n ? `<button class="sh-link" data-akt="alleAufgaben">${br.length - n} weitere zeigen</button>` : ''}` : '<p class="ruhig">Nichts offen. Schön.</p>'}</section>
      <section class="st-tage"><div class="abschnitt"><h2>Die nächsten zwei Wochen</h2><a class="sh-link" href="#/kalender">Kalender</a></div><div class="tage">${stTage()}</div></section>
      <section class="st-zahl">${stZahlen()}</section>
      ${S.eingang.length ? `<section class="st-ein"><div class="abschnitt"><h2>Vorschläge</h2><span class="ruhig">${S.eingang.length}</span></div><div class="vorschlaege">${S.eingang.slice(0, 6).map(x => `<button class="vs" data-akt="eingang" data-id="${esc(x.id)}"><small>${esc([x.art, SAEULEN[x.saeule]].filter(Boolean).join(' · '))}</small><b>${esc(x.titel)}</b><span>${esc((x.caption || x.notiz || '').slice(0, 140))}</span></button>`).join('')}</div></section>` : ''}
      <section class="st-ideen"><div class="abschnitt"><h2>Ideen und Entwürfe</h2><button class="sh-link" data-akt="neu">Neue Idee</button></div>
        ${l.length ? `<div class="liste">${l.slice(0, 5).map(zeile).join('')}</div>${l.length > 5 ? `<button class="sh-link" data-akt="filter" data-stand="ohne">Alle ${l.length} zeigen</button>` : ''}` : '<p class="ruhig">Noch keine. Ideen ohne Termin sammeln sich hier.</p>'}</section></div>`;
  },
};
AKT.alleAufgaben = () => { S.alleAufgaben = true; bleib(); };
AKT.filter = z => { S.fStand = z.dataset.stand; S.fSaeule = ''; S.suche = ''; location.hash = '#/beitraege'; };
AKT.sofortBereit = z => { const v = S.videos.find(x => x.id === z.dataset.id); v.plan.bereit = true; merke(v, 'Freigegeben'); speichern(v, true); bleib(); toast(`${v.titel} ist bereit.`); };

/* Vorbereitete Beiträge aus eingang.json im privaten Repository */
AKT.eingang = async z => {
  const x = S.eingang.find(y => y.id === z.dataset.id); if (!x) return;
  const w = await dialog(`<form method="dialog"><h2>${esc(x.titel)}</h2><p class="ruhig">${esc([x.art, SAEULEN[x.saeule], x.datum && /^\d{4}-\d\d-\d\d$/.test(x.datum) ? fmtTag.format(tag(x.datum)) : ''].filter(Boolean).join(' · '))}</p>
    ${x.caption ? `<p class="text">${esc(x.caption)}</p>` : ''}${x.notiz ? `<p class="text ruhig">${esc(x.notiz)}</p>` : ''}
    <div class="reihe ende"><button class="knopf leise" value="weg">Verwerfen</button><button class="knopf" value="ja">Übernehmen</button></div></form>`, 'breit');
  if (w === 'weg') { const e = S.einstellungen.eingang ??= {}; (e.weg ??= []).push(x.id); S.eingang = S.eingang.filter(y => y !== x); speichereEinstellungen(); bleib(); return; }
  if (w !== 'ja') return;
  const datum = /^\d{4}-\d\d-\d\d$/.test(x.datum || '') && x.datum >= heute() ? x.datum : '';
  try { const j = await sende('/api/frei', { ...x, id: eingangId(x), datum, zeit: datum ? x.zeit || S.einstellungen.zeit || '18:00' : '' });
    for (const b of AB.cfg ? [].concat(x.bild || []) : []) {   // Bilder liegen im Ordner eingang/ desselben Repositorys
      try { const r = await gh('/contents/' + ghPfad('eingang/' + b), { headers: { Accept: 'application/vnd.github.raw+json' } }); await sende(`/api/medien/${j.id}?name=${encodeURIComponent(b)}`, new Blob([await r.blob()], { type: /\.png$/i.test(b) ? 'image/png' : 'image/jpeg' }), true); } catch (e) { toast(`${b}: ${e.message}`); }
    }
    await neuLaden();
    const v = S.videos.find(y => y.id === j.id); if (v && !v.plan.cover && v.art !== 'Reel' && medien(v)[0]?.typ === 'bild') { v.plan.cover = medien(v)[0].p; speichern(v, true); }
    bleib(); oeffne(j.id); } catch (e) { toast(e.message); }
};

/* ================= Beiträge ================= */

const GRUPPEN = [['faellig', 'Überfällig'], ['plan', 'Geplant'], ['ohne', 'Ohne Termin'], ['weg', 'Gepostet']];
const gruppe = v => hatGepostet(v) ? 'weg' : stand(v) === 'faellig' ? 'faellig' : v.plan.datum ? 'plan' : 'ohne';
function gefiltert(stufe = S.fStand) {
  const s = S.suche.trim().toLowerCase();
  const l = alleBeitraege().filter(v => (stufe === 'alle' || gruppe(v) === stufe) && (!S.fSaeule || v.saeule === S.fSaeule) && (!s || `${v.titel} ${v.art} ${caption(v)} ${v.plan.notiz || ''}`.toLowerCase().includes(s)));
  const rang = v => GRUPPEN.findIndex(([k]) => k === gruppe(v));
  return l.sort((a, b) => rang(a) - rang(b) || (gruppe(a) === 'weg' ? nachTermin(b, a) : gruppe(a) === 'ohne' ? b.nr - a.nr : nachTermin(a, b)));
}
function beitragsListe() {
  const l = gefiltert();
  if (!l.length) return `<div class="leer"><b>${S.videos.length ? 'Nichts gefunden' : 'Noch keine Beiträge'}</b><p>${S.videos.length ? 'Kein Beitrag passt zu Suche und Filter.' : 'Halte die erste Idee fest. Ein Titel genügt.'}</p>${S.videos.length ? '<button class="knopf leise" data-akt="filterWeg">Filter zurücksetzen</button>' : '<button class="knopf" data-akt="neu">Idee festhalten</button>'}</div>`;
  return GRUPPEN.map(([k, t]) => { const g = l.filter(v => gruppe(v) === k); return g.length ? `<section class="gruppe"><h2>${t}<span>${g.length}</span></h2><div class="liste">${g.map(zeile).join('')}</div></section>` : ''; }).join('');
}
SEITEN.beitraege = {
  titel: 'Beiträge',
  rechts: () => S.videos.length ? `<button class="knopf leise" data-akt="wahlAn">${S.wahlAn ? 'Fertig' : 'Auswählen'}</button>` : '',
  render() {
    const n = k => gefiltert(k).length, da = Object.entries(SAEULEN).filter(([k]) => S.videos.some(v => v.saeule === k));
    return `${alleBeitraege().length ? `<div class="werkzeug"><label class="suche">${icon('lupe')}<input type="search" data-ein="suche" value="${esc(S.suche)}" placeholder="Suchen" aria-label="Beiträge suchen"></label>
        <div class="chips">${[['alle', 'Alle'], ...GRUPPEN].filter(([k]) => k === 'alle' || S.fStand === k || n(k)).map(([k, t]) => `<button class="chip ${S.fStand === k ? 'an' : ''}" aria-pressed="${S.fStand === k}" data-akt="fStand" data-stand="${k}">${t}</button>`).join('')}
        ${da.length > 1 ? `<select class="chip ${S.fSaeule ? 'an' : ''}" data-wechsel="fSaeule" aria-label="Nach Säule filtern"><option value="">Alle Säulen</option>${da.map(([k, t]) => `<option value="${k}" ${S.fSaeule === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}</div></div>` : ''}
      <div id="bListe">${beitragsListe()}</div>
      ${S.wahlAn ? `<div class="sammel"><b>${S.wahl.size} gewählt</b><button class="knopf klein leise" data-akt="schieb" data-n="-1">1 Tag früher</button><button class="knopf klein leise" data-akt="schieb" data-n="1">1 Tag später</button><button class="knopf klein leise" data-akt="schieb" data-n="7">1 Woche später</button><button class="knopf klein leise" data-akt="sammelTerminWeg">Termin entfernen</button></div>` : ''}`;
  },
};
EIN.suche = z => { S.suche = z.value; $('#bListe').innerHTML = beitragsListe(); };
EIN.fSaeule = z => { S.fSaeule = z.value; bleib(); };
AKT.fStand = z => { S.fStand = z.dataset.stand; bleib(); };
AKT.filterWeg = () => { S.fStand = 'alle'; S.fSaeule = S.suche = ''; bleib(); };
AKT.wahlAn = () => { S.wahlAn = !S.wahlAn; S.wahl.clear(); bleib(); };
AKT.waehl = z => { const id = z.dataset.id; S.wahl.has(id) ? S.wahl.delete(id) : S.wahl.add(id); bleib(); $(`.z[data-id="${id}"]`)?.focus({ preventScroll: true }); };
const gewaehlt = () => S.videos.filter(v => S.wahl.has(v.id) && v.plan.datum && !hatGepostet(v));
AKT.schieb = async z => {
  const n = Number(z.dataset.n), l = gewaehlt();
  if (!l.length) return toast(S.wahl.size ? 'Die gewählten Beiträge haben keinen offenen Termin.' : 'Wähle zuerst Beiträge aus.');
  l.forEach(v => { v.plan.datum = iso(plusTage(tag(v.plan.datum), n)); merke(v, 'Termin verschoben'); });
  bleib(); await speichereViele(l); toast(`${mehrzahl(l.length, 'Termin', 'Termine')} verschoben.`);
};
AKT.sammelTerminWeg = async () => {
  const l = gewaehlt(); if (!l.length) return toast(S.wahl.size ? 'Die gewählten Beiträge haben keinen offenen Termin.' : 'Wähle zuerst Beiträge aus.');
  l.forEach(v => { v.plan.datum = ''; v.plan.zeit = ''; merke(v, 'Termin entfernt'); });
  bleib(); await speichereViele(l); toast(`${mehrzahl(l.length, 'Termin', 'Termine')} entfernt.`);
};

/* ================= Kalender ================= */

const kalKarte = v => `<button class="kalk ${stand(v)}" draggable="${!hatGepostet(v)}" data-akt="auf" data-id="${v.id}" aria-label="${esc(v.titel)}, ${wann(v)}, ${STAND[stand(v)]}">${bild(v)}<span><b>${esc(v.titel)}</b><small>${v.plan.zeit || esc(v.art)}</small></span><i class="lage ${stand(v)}"></i></button>`;
function kalTag(d, fremd) {
  const k = iso(d), da = alleBeitraege().filter(v => v.plan.datum === k).sort(nachTermin), frei = !da.length && k >= heute() && sendetage().includes(wtag(d));
  return `<div class="tag ${fremd ? 'fremd' : ''} ${k === heute() ? 'heute' : ''} ${k < heute() ? 'war' : ''} ${frei ? 'frei' : ''} ${da.length > 1 ? 'mehrere' : ''}" data-datum="${k}"><span class="n">${d.getDate()}</span>${da.map(kalKarte).join('')}${da.length || k < heute() ? '' : `<button class="tag-plus" data-akt="tagWahl" data-datum="${k}" aria-label="${fmtLang.format(d)}: Beitrag einplanen">${icon('plus')}</button>`}</div>`;
}
SEITEN.kalender = {
  titel: 'Kalender',
  rechts: () => ideen().length ? '<button class="knopf leise" data-akt="verteilen">Termine verteilen</button>' : '',
  render() {
    S.monat ??= new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const m = S.monat, start = montag(m), letzter = new Date(m.getFullYear(), m.getMonth() + 1, 0), wochen = Math.ceil((wtag(m) + letzter.getDate()) / 7), ohne = ideen();
    let zellen = WT.map(t => `<div class="wt">${t}</div>`).join('');
    for (let i = 0; i < wochen * 7; i++) { const d = plusTage(start, i); zellen += kalTag(d, d.getMonth() !== m.getMonth()); }
    const imMonat = alleBeitraege().filter(v => v.plan.datum?.startsWith(iso(m).slice(0, 7))).sort(nachTermin), jetzt = iso(m).slice(0, 7) === heute().slice(0, 7);
    return `<div class="kal-kopf"><h2>${fmtMonat.format(m)}</h2>${jetzt ? '' : '<button class="knopf klein leise" data-akt="kalHeute">Heute</button>'}<button class="rund" data-akt="kalNav" data-r="-1" aria-label="Voriger Monat">${icon('links')}</button><button class="rund" data-akt="kalNav" data-r="1" aria-label="Nächster Monat">${icon('rechts')}</button></div>
      <div class="kal-wrap"><div class="kal">${zellen}</div>
      <section class="ablage tag" data-datum=""><h2>Ohne Termin</h2>${ohne.map(kalKarte).join('') || '<p class="ruhig">Alles hat einen Termin.</p>'}</section></div>
      <p class="ruhig nur-breit kal-tipp">Zieh eine Karte auf einen Tag. Liegt dort schon ein Beitrag, tauschen die beiden. Umrandete Tage sind deine Sendetage.</p>
      ${imMonat.length ? `<section class="gruppe nur-schmal"><h2>Im ${fmtMonat.format(m).split(' ')[0]}</h2><div class="liste">${imMonat.map(zeile).join('')}</div></section>` : ''}`;
  },
};
AKT.kalHeute = () => { S.monat = null; bleib(); };
AKT.kalNav = z => { S.monat = new Date(S.monat.getFullYear(), S.monat.getMonth() + Number(z.dataset.r), 1); bleib(); $(`[data-akt=kalNav][data-r="${z.dataset.r}"]`)?.focus({ preventScroll: true }); };
async function setzeTermin(v, ziel) {
  const alt = v.plan.datum;
  if (ziel === alt || hatGepostet(v)) return;
  const liste = [v];
  if (ziel && alt) S.videos.filter(x => x !== v && x.plan.datum === ziel && !hatGepostet(x)).forEach(x => { x.plan.datum = alt; merke(x, 'Termin getauscht'); liste.push(x); });
  v.plan.datum = ziel;
  if (ziel && !v.plan.zeit) v.plan.zeit = S.einstellungen.zeit || '18:00';
  if (!ziel) v.plan.zeit = '';
  merke(v, ziel ? `Termin: ${fmtKurz.format(tag(ziel))}` : 'Termin entfernt');
  bleib();
  await speichereViele(liste);
}
let gezogen = null;
const inhalt = $('#inhalt'), zielWeg = () => $$('.tag.ziel').forEach(x => x.classList.remove('ziel'));
inhalt.addEventListener('dragstart', e => { const k = e.target.closest?.('.kalk'); if (k) { gezogen = k.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', gezogen); } });
inhalt.addEventListener('dragover', e => { const t = e.target.closest?.('.tag'); if (t && gezogen) { e.preventDefault(); zielWeg(); t.classList.add('ziel'); } });
inhalt.addEventListener('dragend', () => { gezogen = null; zielWeg(); });
inhalt.addEventListener('drop', e => {
  const t = e.target.closest?.('.tag'); if (!t || !gezogen) return;
  e.preventDefault();
  const v = S.videos.find(v => v.id === gezogen); gezogen = null;
  if (v) setzeTermin(v, t.dataset.datum);
});

/* Einen Tag füllen: Entwurf nehmen, geplanten Beitrag herziehen oder etwas Neues anlegen */
AKT.tagWahl = async z => {
  const datum = z.dataset.datum, ohne = ideen(), plan = offeneMitTermin().filter(v => v.plan.datum !== datum);
  const liste = l => l.map(v => `<button value="${v.id}">${bild(v)}<span><b>${esc(v.titel)}</b><small>${esc(v.art)}${v.plan.datum ? ` · ${wann(v)}` : ''}</small></span></button>`).join('');
  const w = await dialog(`<form method="dialog"><h2>${fmtLang.format(tag(datum))}</h2>
    <div class="m-wahl"><button value="neu"><span><b>Neuer Beitrag</b><small>Direkt für diesen Tag</small></span></button></div>
    ${ohne.length ? `<h3>Ohne Termin</h3><div class="m-wahl">${liste(ohne)}</div>` : ''}${plan.length ? `<h3>Hierher verschieben</h3><div class="m-wahl">${liste(plan)}</div>` : ''}
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`);
  if (w === 'neu') return AKT.neu({ dataset: { datum } });
  const v = S.videos.find(x => x.id === w); if (!v) return;
  await setzeTermin(v, datum); toast(`${v.titel}: ${fmtTag.format(tag(datum))}`);
};

/* Alle ohne Termin auf die nächsten freien Sendetage legen */
AKT.verteilen = async () => {
  const l = ideen().reverse(), tage = sendetage();
  if (!l.length) return toast('Alle Beiträge haben schon einen Termin.');
  const ok = await dialog(`<form method="dialog"><h2>Termine verteilen</h2>
    <p>${mehrzahl(l.length, 'Beitrag kommt', 'Beiträge kommen')} auf die nächsten freien Sendetage. Bestehende Termine bleiben.</p>
    <label class="m-feld">Ab<input type="date" id="tStart" value="${iso(plusTage(new Date(), 1))}" min="${heute()}" required></label>
    <label class="m-feld">Uhrzeit<input type="time" id="tZeit" value="${S.einstellungen.zeit || '18:00'}" required></label>
    <div class="m-feld">Sendetage<div class="chipwahl woche">${WT.map((t, i) => `<label><input type="checkbox" name="wt" value="${i}" ${tage.includes(i) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Verteilen</button></div></form>`);
  const d = $('#dlg'), start = $('#tStart', d)?.value;
  if (ok !== 'ja' || !start) return;
  const zeit = $('#tZeit', d).value || '18:00', wahl = $$('input[name=wt]:checked', d).map(x => Number(x.value));
  if (!wahl.length) return toast('Bitte mindestens einen Sendetag wählen.');
  const belegt = new Set(S.videos.map(v => v.plan.datum));
  let t = tag(start);
  for (const v of l) {
    while (belegt.has(iso(t)) || !wahl.includes(wtag(t))) t = plusTage(t, 1);
    v.plan.datum = iso(t); v.plan.zeit = zeit; belegt.add(iso(t)); merke(v, `Termin: ${fmtKurz.format(t)}`);
  }
  S.einstellungen.zeit = zeit; S.einstellungen.tage = wahl;
  speichereEinstellungen(); bleib();
  await speichereViele(l); toast(`${mehrzahl(l.length, 'Beitrag', 'Beiträge')} verteilt, der letzte am ${fmtKurz.format(t)}.`);
};

/* ================= Profil ================= */

SEITEN.raster = {
  titel: 'Profil',
  render() {
    const l = alleBeitraege().filter(v => v.art !== 'Story' && v.plan.pl.ig.opt.feed !== false && (v.plan.datum || S.rasterAlle)).sort((a, b) => !a.plan.datum - !b.plan.datum ? (!a.plan.datum ? -1 : 1) : a.plan.datum ? nachTermin(b, a) : b.nr - a.nr);
    const k = S.konten.ig, f = folgerListe().pop(), ohneTermin = S.videos.some(v => !v.plan.datum && v.art !== 'Story');
    return `<div class="profil"><div class="ig-kopf"><img src="icon-180.png" alt="" width="76" height="76"><div><b>${esc(k.name || MARKE.handle || '')}</b><div class="ig-zahlen"><span><b>${l.length}</b> Beiträge</span>${f ? `<span><b>${fmtZahl(f.n)}</b> Follower</span>` : ''}</div></div>
        <p><b>${esc(MARKE.name || '')}</b>${(MARKE.bio || []).map(z => `<br>${esc(z)}`).join('')}</p></div>
      ${l.length ? `<div class="ig-gitter">${l.map(v => `<button class="ig-kachel ${hatGepostet(v) ? 'da' : ''} ${thumb(cover(v)) ? '' : 'ohne'}" data-akt="auf" data-id="${v.id}" ${bg(cover(v))} aria-label="${esc(v.titel)}, ${wann(v)}">${thumb(cover(v)) ? '' : `<b>${esc(v.titel)}</b>`}${hatGepostet(v) ? '' : `<i>${v.plan.datum ? fmtKurz.format(tag(v.plan.datum)) : 'offen'}</i>`}</button>`).join('')}</div>` : '<div class="leer"><b>Noch leer</b><p>Beiträge mit Termin erscheinen hier so, wie sie später in deinem Profil stehen.</p></div>'}
      ${l.length ? '<p class="ruhig">So sieht dein Profil aus, wenn alles gepostet ist. Kacheln mit Datum kommen noch.</p>' : ''}
      ${ohneTermin ? `<label class="schalter"><input type="checkbox" data-wechsel="rasterAlle" ${S.rasterAlle ? 'checked' : ''}>Auch Entwürfe ohne Termin zeigen</label>` : ''}</div>`;
  },
};
EIN.rasterAlle = z => { S.rasterAlle = z.checked; bleib(); };
