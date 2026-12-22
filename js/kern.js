'use strict';
/* POSTZENTRALE · Kern: Daten, Regeln, Speichern, Navigation.
   Daten kommen aus speicher.js (/api/stand) und liegen auf dem Gerät. */

const PL = {
  ig: { name: 'Instagram', kurz: 'IG', max: 2200, tags: 30, hoch: 'https://www.instagram.com/', hochText: 'Instagram öffnen, dann „Erstellen“' },
  fb: { name: 'Facebook', kurz: 'FB', max: 5000, hoch: 'https://business.facebook.com/latest/reels_composer', hochText: 'Meta Business Suite öffnen' },
  tt: { name: 'TikTok', kurz: 'TT', max: 2200, hoch: 'https://www.tiktok.com/tiktokstudio/upload', hochText: 'TikTok Studio öffnen' },
  yt: { name: 'YouTube Shorts', kurz: 'YT', max: 5000, titel: 100, hoch: 'https://www.youtube.com/upload', hochText: 'YouTube Studio öffnen' },
};
const PLS = Object.keys(PL);
const SAEULEN = {};        // kommt aus marke.json (Kürzel -> Name), dazu immer fr = Eigener Beitrag
let MARKE = {};
const STAND = { entwurf: 'Entwurf', bereit: 'Bereit', faellig: 'Überfällig', teil: 'Teils gepostet', gepostet: 'Gepostet' };
const ZAHLEN = [['aufrufe', 'Aufrufe'], ['likes', 'Likes'], ['kommentare', 'Kommentare'], ['geteilt', 'Geteilt'], ['gespeichert', 'Gespeichert']];
const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const KONTEN_VOR = Object.fromEntries(['ig', 'fb', 'tt', 'yt'].map(k => [k, { name: '', link: '', status: 'fehlt', notiz: '', folger: [] }]));

const S = {
  videos: [], einstellungen: {}, konten: {}, sicherungen: [], seite: 'uebersicht', suche: '',
  fStand: 'alle', fSaeule: '', bAnsicht: 'raster', bSort: 'nr', wahl: new Set(),
  monat: null, kalArt: matchMedia('(max-width:860px)').matches ? 'woche' : 'monat', woche: null, offen: null, tab: 'ig', rasterArt: '', awPl: 'alle', awSort: 'datum',
};
const SEITEN = {};          // name -> { titel, vorzeile(), render(), nach() }
const AKT = {}, EIN = {};   // Klick-Aktionen und Eingaben, über data-akt / data-ein / data-wechsel

/* ---------- kleine Helfer ---------- */

const $ = (s, w = document) => w.querySelector(s);
const $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const thumb = p => dateiAdresse(p, true);
const dateiUrl = p => dateiAdresse(p);
const bg = (p, w) => p && thumb(p) ? `style="background-image:url('${thumb(p, w)}')"` : '';
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tag = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
const plusTage = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const heute = () => iso(new Date());
const montag = d => plusTage(d, -((d.getDay() + 6) % 7));
const fmtTag = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
const fmtKurz = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });
const fmtLang = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtMonat = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
const fmtZahl = n => new Intl.NumberFormat('de-DE').format(Math.round(n || 0));
const kurzZahl = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' Mio.' : n >= 10000 ? Math.round(n / 1000) + ' Tsd.' : fmtZahl(n);
function relTag(datum) {
  const n = Math.round((tag(datum) - tag(heute())) / 864e5);
  return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n > 1 ? `in ${n} Tagen` : `vor ${-n} Tagen`;
}

/* ---------- Regeln ---------- */

function ergaenze(v) {
  const p = v.plan;
  p.pl ??= {};
  for (const k of PLS) { p.pl[k] ??= { an: true }; p.pl[k].komm ??= ''; p.pl[k].opt ??= {}; }
  p.gepostet ??= {}; p.links ??= {}; p.zahlen ??= {}; p.verlauf ??= [];
  return v;
}
const termin = v => v.plan.datum ? new Date(`${v.plan.datum}T${v.plan.zeit || '18:00'}`) : null;
function stand(v) {
  const aktiv = PLS.filter(k => v.plan.pl[k].an), fertig = aktiv.filter(k => v.plan.gepostet[k]);
  if (aktiv.length && fertig.length === aktiv.length) return 'gepostet';
  const t = termin(v);
  if (t && t < new Date()) return 'faellig';
  if (fertig.length) return 'teil';
  return v.plan.bereit ? 'bereit' : 'entwurf';
}
const passt = (f, hook) => f.art !== 'alt' && (!f.hook || f.hook === hook);
function uploadDatei(v) {
  const h = v.plan.hook;
  if (v.plan.datei) { const f = v.filme.find(f => f.p === v.plan.datei); if (f) return f; }
  return v.filme.find(f => f.ok && f.hook === h) || v.filme.find(f => f.ok && passt(f, h)) || null;
}
function vorschauDatei(v) {
  const k = v.filme.filter(f => passt(f, v.plan.hook) && f.h > 0);
  const genau = k.filter(f => f.hook === v.plan.hook);
  return (genau.length ? genau : k).sort((a, b) => a.mb - b.mb)[0] || null;
}
function schnitt(v) {
  if (v.frei) return v.filme.length || v.bilder.length ? 'fertig' : 'fehlt';
  if (v.filme.some(f => f.ok)) return 'fertig';
  return v.filme.length ? 'vorschau' : 'fehlt';
}
function textFuer(v, k) {
  const p = v.plan.pl[k];
  return k !== 'ig' && p.eigen ? (p.text || '') : (v.plan.caption || '');
}
function ytTitel(v) {
  const p = v.plan.pl.yt;
  if (p.eigen && p.titel) return p.titel;
  let t = (v.plan.caption || '').split('\n')[0].trim();
  if (t.length > 100) t = t.slice(0, 97).replace(/\s+\S*$/, '') + '…';
  return t;
}
const hashtags = t => (t.match(/#[\p{L}\p{N}_]+/gu) || []).length;
function grenzen(v) {
  const fehler = [];
  for (const k of PLS) {
    if (!v.plan.pl[k].an) continue;
    const t = textFuer(v, k);
    if (t.length > PL[k].max) fehler.push(`${PL[k].name}: Text zu lang`);
    if (PL[k].tags && hashtags(t) > PL[k].tags) fehler.push(`${PL[k].name}: zu viele Hashtags`);
    if (k === 'yt' && ytTitel(v).length > 100) fehler.push('YouTube: Titel zu lang');
  }
  return fehler;
}
function pruefe(v) {
  const g = grenzen(v), f = uploadDatei(v);
  const medien = v.frei ? !!(v.filme.length || v.bilder.length) : !!f;
  const liste = [
    { ok: medien, kurz: v.frei ? 'Medien' : 'fertiges Video', text: medien ? (v.frei ? 'Medien liegen vor' : 'Fertiges Video gewählt') : v.frei ? 'Noch kein Video oder Bild hochgeladen' : `Fertiges Video für Hook ${v.plan.hook} fehlt` },
    { ok: !!(v.plan.caption || '').trim() || (v.frei && v.art === 'Story'), kurz: 'Caption', text: 'Caption steht' },
  ];
  if (!v.frei || v.art === 'Reel') liste.push({ ok: !!v.plan.cover, kurz: 'Titelbild', text: 'Titelbild gewählt' });
  liste.push(
    { ok: !!(v.plan.datum && v.plan.zeit), kurz: 'Termin', text: 'Tag und Uhrzeit gesetzt' },
    { ok: PLS.some(k => v.plan.pl[k].an), kurz: 'Plattform', text: 'Mindestens eine Plattform an' },
    { ok: !g.length, kurz: 'Textlänge', text: g.length ? g.join(', ') : 'Texte passen in die Grenzen' },
  );
  return liste;
}
const allesOk = v => pruefe(v).every(p => p.ok);
const summe = (v, feld, nur) => PLS.reduce((s, k) => s + ((!nur || nur === 'alle' || nur === k) ? Number(v.plan.zahlen[k]?.[feld]) || 0 : 0), 0);
const interaktion = (v, nur) => summe(v, 'likes', nur) + summe(v, 'kommentare', nur) + summe(v, 'geteilt', nur) + summe(v, 'gespeichert', nur);
const gepostetAm = v => v.plan.datum || '';
const hatGepostet = v => PLS.some(k => v.plan.gepostet[k]);

/* ---------- Speichern ---------- */

function merke(v, was) {
  const l = v.plan.verlauf, jetzt = new Date();
  const t = `${iso(jetzt)}T${String(jetzt.getHours()).padStart(2, '0')}:${String(jetzt.getMinutes()).padStart(2, '0')}`;
  if (l.length && l[l.length - 1].was === was && l[l.length - 1].t.slice(0, 13) === t.slice(0, 13)) { l[l.length - 1].t = t; return; }
  l.push({ t, was });
  if (l.length > 40) l.splice(0, l.length - 40);
}
function zeigGespeichert(t) { $('#gespeichert').textContent = t; $('#gespeichertOben').textContent = t; }
const warte = new Map();
const unterwegs = new Set();   // Speicherungen, die der Server noch nicht bestätigt hat
let aenderungen = 0;
function speichern(v, sofort) {
  aenderungen++;
  if (v.plan.bereit && !allesOk(v)) v.plan.bereit = false;
  clearTimeout(warte.get(v.id));
  zeigGespeichert('Speichert …');
  const los = () => {
    warte.delete(v.id);
    const p = fetch(`/api/video/${v.id}`, { method: 'POST', body: JSON.stringify(v.plan), })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(() => { if (!warte.size) zeigGespeichert('Gespeichert ✓'); })
      .catch(() => { zeigGespeichert('Nicht gespeichert!'); toast('Speichern hat nicht geklappt. Ist der Speicher voll?'); })
      .finally(() => unterwegs.delete(p));
    unterwegs.add(p);
  };
  if (sofort) los(); else warte.set(v.id, setTimeout(los, 500));
}
function allesRaus() {
  for (const [id, t] of warte) { clearTimeout(t); const v = S.videos.find(v => v.id === id); warte.delete(id); if (v) speichern(v, true); }
}
function speichereViele(liste) {
  if (!liste.length) return Promise.resolve();
  const paket = {};
  liste.forEach(v => { if (v.plan.bereit && !allesOk(v)) v.plan.bereit = false; paket[v.id] = v.plan; });
  zeigGespeichert('Speichert …');
  return fetch('/api/viele', { method: 'POST', body: JSON.stringify(paket) })
    .then(r => { if (!r.ok) throw 0; zeigGespeichert('Gespeichert ✓'); })
    .catch(() => { zeigGespeichert('Nicht gespeichert!'); toast('Speichern hat nicht geklappt.'); });
}
async function sende(url, daten, roh) {
  const r = await fetch(url, { method: 'POST', body: roh ? daten : JSON.stringify(daten ?? {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.fehler || 'Das hat nicht geklappt.');
  return j;
}
const navDa = k => k === 'zahlen' ? !!S.shop : ['finanzen', 'ziele'].includes(k) ? !!(S.shop && S.finanzen) : true;
function speichereEinstellungen() {
  aenderungen++; zeigGespeichert('Speichert …');
  const p = sende('/api/einstellungen', S.einstellungen).then(() => zeigGespeichert('Gespeichert ✓')).catch(e => { zeigGespeichert('Nicht gespeichert!'); toast(e.message); }).finally(() => unterwegs.delete(p));
  unterwegs.add(p); return p;
}
function speichereKonten() { zeigGespeichert('Speichert …'); return sende('/api/konten', S.konten).then(() => zeigGespeichert('Gespeichert ✓')).catch(e => toast(e.message)); }
async function neuLaden() {
  // Erst alles speichern, dann lesen. Kam währenddessen eine Änderung dazu, noch einmal lesen, sonst überschreibt der alte Stand sie.
  let j, vorher;
  do {
    allesRaus(); await Promise.all(unterwegs);
    vorher = aenderungen;
    j = await (await fetch('/api/stand')).json();
  } while (vorher !== aenderungen);
  MARKE = j.marke || {};
  const an = (MARKE.plattformen || []).filter(k => PL[k]);
  PLS.splice(0, PLS.length, ...(an.length ? an : Object.keys(PL)));   // nur aktive Plattformen aus marke.json
  for (const k of Object.keys(SAEULEN)) delete SAEULEN[k];
  for (const s of MARKE.saeulen || []) { SAEULEN[s.k] = s.name; if (s.farbe) document.documentElement.style.setProperty('--' + s.k, s.farbe); }
  SAEULEN.fr = 'Ohne Säule';
  if (MARKE.akzent) document.documentElement.style.setProperty('--gelb', MARKE.akzent);
  for (const [k, w] of Object.entries(MARKE.konten || {})) if (KONTEN_VOR[k]) Object.assign(KONTEN_VOR[k], w);
  document.title = `Postzentrale · ${MARKE.name || ''}`;
  const setz = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t || ''; };
  setz('markeSlogan', MARKE.slogan || MARKE.name);
  setz('ichName', MARKE.name); setz('ichHandle', MARKE.handle);
  setz('ichKurz', (MARKE.name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
  S.shop = j.shop || null;
  S.finanzen = j.finanzen || null;
  MARKE.saison = (MARKE.saisons || []).find(s => s.monate.includes(new Date().getMonth() + 1));
  if (MARKE.saison) document.documentElement.style.setProperty('--saison', MARKE.saison.farbe);
  S.videos = j.videos.map(ergaenze);
  S.einstellungen = { ...(MARKE.tage ? { tage: MARKE.tage } : {}), ...(j.einstellungen || {}) };
  S.sicherungen = j.sicherungen || [];
  S.konten = {};
  for (const k of PLS) S.konten[k] = { ...structuredClone(KONTEN_VOR[k]), ...(j.konten?.[k] || {}) };
}
const gruss = () => { const s = new Date().getHours(); return s < 5 ? 'Gute Nacht' : s < 11 ? 'Guten Morgen' : s < 18 ? 'Guten Tag' : 'Guten Abend'; };
/* Markenregeln aus marke.json: nur Hinweise, sie blockieren nichts. */
const markenHinweise = t => (MARKE.hinweise || []).filter(r => { try { return new RegExp(r.muster, 'iu').test(t); } catch { return false; } }).map(r => r.text);
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3400); }

/* ---------- Dialog ---------- */

function dialog(html, klasse = '') {
  const d = $('#dlg');
  d.className = klasse; d.innerHTML = html; d.returnValue = '';
  d.showModal();
  return new Promise(fertig => d.addEventListener('close', () => fertig(d.returnValue), { once: true }));
}

/* ---------- gemeinsame Bausteine ---------- */

function wann(v) {
  if (!v.plan.datum) return '<div class="wann fehlt">noch kein Termin</div>';
  return `<div class="wann">${fmtTag.format(tag(v.plan.datum))}${v.plan.zeit ? ' · ' + v.plan.zeit : ''}</div>`;
}
function marken(v) {
  const s = schnitt(v);
  const a = s === 'fertig' ? `<span class="marke-k gut">${v.frei ? 'Medien da' : 'Video fertig'}</span>` : s === 'vorschau' ? '<span class="marke-k warn">nur Vorschau</span>' : `<span class="marke-k">${v.frei ? 'keine Medien' : 'kein Video'}</span>`;
  return a + PLS.map(k => `<span class="marke-k ${v.plan.pl[k].an ? (v.plan.gepostet[k] ? 'gut' : '') : 'aus'}" title="${PL[k].name}">${PL[k].kurz}</span>`).join('');
}
const punkt = k => `<i class="saeule" style="background:var(--${k})"></i>`;
function kalKarte(v, akt = 'auf', extra = '') {
  return `<button class="kalk" ${akt === 'auf' ? 'draggable="true"' : ''} data-akt="${akt}" data-id="${v.id}" ${extra} style="border-left-color:var(--${v.saeule})"><span class="mini" ${bg(v.plan.cover, 120)}></span>
    <span class="tt">${v.nr} ${esc(v.titel)}<small>${v.plan.datum && v.plan.zeit ? v.plan.zeit + ' · ' : ''}${STAND[stand(v)]}</small></span></button>`;
}
function miniKarte(v) {
  const st = stand(v);
  return `<button class="mini-karte" data-akt="auf" data-id="${v.id}" ${bg(v.plan.cover, 240)} title="${esc(v.titel)} · ${STAND[st]}"><i class="punkt ${st}"></i><span class="u">${esc(v.titel)}<small>${v.plan.zeit || ''}</small></span></button>`;
}

/* ---------- Navigation ---------- */

const ICON = {
  uebersicht: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  beitraege: 'M4 6h16M4 12h16M4 18h10',
  kalender: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  raster: 'M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16',
  auswertung: 'M5 20V10M11 20V4M17 20v-7M2 20h20',
  zahlen: 'M3 17l6-6 4 4 8-9M15 6h6v6',
  finanzen: 'M4 7h16v12H4zM4 7l11-3v3M16 13h.01',
  ziele: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01',
  konten: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  import: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  einstellungen: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 104 0 2 2 0 00-4 0zM6 17a2 2 0 104 0 2 2 0 00-4 0z',
};
const NAV = [['Planen'], ['uebersicht', 'Übersicht'], ['beitraege', 'Beiträge'], ['kalender', 'Kalender'], ['raster', 'Profil-Raster'],
  ['Auswerten'], ['auswertung', 'Auswertung'], ['zahlen', 'Zahlen'], ['finanzen', 'Finanzen'], ['ziele', 'Ziele'], ['Einrichten'], ['konten', 'Konten'], ['import', 'Import und Export'], ['einstellungen', 'Einstellungen']];

function renderNav() {
  const faellig = S.videos.filter(v => stand(v) === 'faellig').length;
  const zahl = { beitraege: faellig ? `<span class="zahl-k rot" title="überfällig">${faellig}</span>` : `<span class="zahl-k">${S.videos.length}</span>`,
    kalender: `<span class="zahl-k" title="mit Termin">${S.videos.filter(v => v.plan.datum).length}</span>` };
  $('#nav').innerHTML = NAV.filter(([k]) => navDa(k)).map(([k, t]) => t
    ? `<a href="#/${k}" class="${S.seite === k ? 'an' : ''}"><svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>${t}${zahl[k] || ''}</a>`
    : `<div class="vorzeile">${k}</div>`).join('');
  const fertig = S.videos.filter(v => stand(v) === 'gepostet').length, alle = S.videos.length || 1;
  $('#seiteFuss').innerHTML = `<span>${fertig} von ${S.videos.length} gepostet</span><div class="balken"><i style="width:${fertig / alle * 100}%"></i></div>
    <span data-ab="${AB.zustand}">${abText()}</span>`;
}
function render() {
  renderNav();
  const s = SEITEN[S.seite];
  $('#obenTitel').innerHTML = `<div class="vorzeile">${esc(s.vorzeile ? s.vorzeile() : '')}</div><h1>${esc(s.titel)}</h1>`;
  $('#inhalt').innerHTML = s.render();
  if (s.nach) s.nach();
}
function route() {
  const [, seite, param] = location.hash.split('/');
  if (seite === 'beitrag' && S.videos.some(v => v.id === param)) { if (S.offen !== param) oeffne(param, true); return; }
  if (S.offen) schliesse(true);
  S.seite = SEITEN[seite] && navDa(seite) ? seite : 'uebersicht';
  document.body.classList.remove('menue-offen');
  render();
  window.scrollTo(0, 0);
}

document.addEventListener('click', e => {
  const z = e.target.closest('[data-akt]');
  if (z && AKT[z.dataset.akt]) AKT[z.dataset.akt](z, e);
  else if (document.body.classList.contains('menue-offen') && !e.target.closest('.seite')) document.body.classList.remove('menue-offen');
});
document.addEventListener('input', e => { const n = e.target.dataset?.ein; if (n && EIN[n]) EIN[n](e.target, e); });
document.addEventListener('change', e => { const n = e.target.dataset?.wechsel; if (n && EIN[n]) EIN[n](e.target, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('div[data-akt][tabindex], tr[data-akt][tabindex]')) e.target.click();
});

AKT.auf = z => oeffne(z.dataset.id);
AKT.geh = z => { location.hash = z.dataset.ziel; };
AKT.menue = () => document.body.classList.toggle('menue-offen');
AKT.dlgZu = () => $('#dlg').close('');
