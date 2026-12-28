'use strict';
/* Zentrale · Kern: Daten, Regeln, Speichern, Seitenwechsel.
   Die Daten kommen aus speicher.js (/api/stand) und liegen auf dem Gerät. */

const IG = { max: 2200, tags: 30, hoch: 'https://www.instagram.com/' };
const SAEULEN = {};        // kommt aus marke.json (Kürzel -> Name), dazu immer fr = Ohne Säule
const ARTEN_ALLE = ['Reel', 'Karussell', 'Bild', 'Story'];
let MARKE = {};
const STAND = { entwurf: 'Entwurf', bereit: 'Bereit', faellig: 'Überfällig', gepostet: 'Gepostet' };
const ZAHLEN = [['aufrufe', 'Aufrufe'], ['likes', 'Likes'], ['kommentare', 'Kommentare'], ['geteilt', 'Geteilt'], ['gespeichert', 'Gespeichert']];
const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const S = {
  videos: [], einstellungen: {}, konten: {}, sicherungen: [], eingang: [], seite: 'uebersicht', suche: '',
  fStand: 'alle', fSaeule: '', wahlAn: false, wahl: new Set(), monat: null, offen: null, rasterAlle: false,
  shop: null, insta: null, igNur: [], belege: [], finanzen: null, strategie: null, param: '',   // igNur: Beiträge bei Instagram, die hier nicht geplant waren
};
const SEITEN = {};          // name -> { titel, unter(), rechts(), render(), nach() }
const AKT = {}, EIN = {};   // Klick-Aktionen und Eingaben, über data-akt / data-ein / data-wechsel

/* ---------- kleine Helfer ---------- */

const $ = (s, w = document) => w.querySelector(s);
const $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const thumb = vorschau;
const bg = p => p && thumb(p) ? `style="background-image:url('${thumb(p)}')"` : '';
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tag = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
const plusTage = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const heute = () => iso(new Date());
const montag = d => plusTage(d, -((d.getDay() + 6) % 7));
const wtag = d => (d.getDay() + 6) % 7;
const fmtKurz = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });
const fmtTag = { format: d => `${WT[wtag(d)]} ${fmtKurz.format(d)}` };
const fmtLang = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtMonat = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
const fmtZahl = n => new Intl.NumberFormat('de-DE').format(Math.round(n || 0));
const kurzZahl = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' Mio.' : n >= 10000 ? Math.round(n / 1000) + ' Tsd.' : fmtZahl(n);
const abstand = datum => Math.round((tag(datum) - tag(heute())) / 864e5);
const gross = s => s.replace(/^./, c => c.toUpperCase());
const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
function relTag(datum) {
  const n = abstand(datum);
  return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n > 1 ? `in ${n} Tagen` : `vor ${-n} Tagen`;
}

/* ---------- Regeln ---------- */

function ergaenze(v) {
  const p = v.plan;
  p.pl ??= {}; p.pl.ig ??= { an: true }; p.pl.ig.komm ??= ''; p.pl.ig.opt ??= {};
  p.gepostet ??= {}; p.links ??= {}; p.zahlen ??= {}; p.verlauf ??= [];
  return v;
}
const termin = v => v.plan.datum ? new Date(`${v.plan.datum}T${v.plan.zeit || '18:00'}`) : null;
const hatGepostet = v => !!(v.plan.gepostet.ig || v.ig);
const gepostetAm = v => v.ig?.d || v.plan.datum || '';
const alleBeitraege = () => [...S.videos, ...S.igNur];
function stand(v) {
  if (hatGepostet(v)) return 'gepostet';
  const t = termin(v);
  return t && t < new Date() ? 'faellig' : v.plan.bereit ? 'bereit' : 'entwurf';
}
const nachTermin = (a, b) => (a.plan.datum + (a.plan.zeit || '')).localeCompare(b.plan.datum + (b.plan.zeit || '')) || a.nr - b.nr;
/* Alles, was gepostet wird, in der Reihenfolge des Karussells. Titelbilder gehören nicht dazu. */
function medien(v) {
  const l = [...v.filme, ...v.bilder.filter(b => b.quelle === 'medien')], r = v.plan.reihe || [], wo = m => { const i = r.indexOf(m.p); return i < 0 ? 999 : i; };
  return l.map((m, i) => [m, i]).sort((a, b) => wo(a[0]) - wo(b[0]) || a[1] - b[1]).map(x => x[0]);
}
const caption = v => v.plan.caption || '';
const hashtags = t => (t.match(/#[\p{L}\p{N}_]+/gu) || []).length;
function pruefe(v) {
  const t = caption(v), l = [{ ok: medien(v).length > 0, kurz: 'Medien', text: 'Video oder Bild liegt vor' }];
  if (v.art !== 'Story') l.push({ ok: !!t.trim(), kurz: 'Caption', text: 'Caption steht' });
  if (v.art === 'Reel') l.push({ ok: !!v.plan.cover, kurz: 'Titelbild', text: 'Titelbild gewählt' });
  l.push({ ok: !!(v.plan.datum && v.plan.zeit), kurz: 'Termin', text: 'Tag und Uhrzeit gesetzt' });
  if (t.length > IG.max) l.push({ ok: false, kurz: 'kürzere Caption', text: `Caption ist ${t.length - IG.max} Zeichen zu lang` });
  if (hashtags(t) > IG.tags) l.push({ ok: false, kurz: 'weniger Hashtags', text: `Instagram erlaubt höchstens ${IG.tags} Hashtags` });
  return l;
}
const fehlt = v => pruefe(v).filter(p => !p.ok).map(p => p.kurz);
const allesOk = v => !fehlt(v).length;
/* Zahlen aus dem täglichen Abruf gehen vor, sonst gelten die eingetragenen */
const summe = (v, feld) => Number((v.ig || v.plan.zahlen.ig)?.[feld]) || 0;
const hatZahlen = v => !!v.ig || summe(v, 'aufrufe') > 0;
const reaktionen = v => summe(v, 'likes') + summe(v, 'kommentare') + summe(v, 'geteilt') + summe(v, 'gespeichert');
/* Markiert als gepostet. Ohne Termin oder mit einem Termin in der Zukunft gilt heute, beim Posten über den Assistenten immer. */
function alsGepostet(v, ja, jetzt) {
  const d = new Date();
  if (ja) {
    if (jetzt || !v.plan.datum || v.plan.datum > heute()) { v.plan.datum = heute(); v.plan.zeit = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
    v.plan.gepostet.ig = true;
  } else delete v.plan.gepostet.ig;
  merke(v, ja ? 'Gepostet' : 'Nicht gepostet');
}

/* ---------- Speichern ---------- */

function merke(v, was) {
  const l = v.plan.verlauf, jetzt = new Date();
  const t = `${iso(jetzt)}T${String(jetzt.getHours()).padStart(2, '0')}:${String(jetzt.getMinutes()).padStart(2, '0')}`;
  if (l.length && l[l.length - 1].was === was && l[l.length - 1].t.slice(0, 13) === t.slice(0, 13)) { l[l.length - 1].t = t; return; }
  l.push({ t, was });
  if (l.length > 40) l.splice(0, l.length - 40);
}
function zeigGespeichert(t) { $('#gespeichert').textContent = t; }
const warte = new Map();
const unterwegs = new Set();   // Speicherungen, die noch nicht bestätigt sind
let aenderungen = 0;
function unterwegsBis(p) { unterwegs.add(p); p.finally(() => unterwegs.delete(p)); return p; }
function speichern(v, sofort) {
  aenderungen++;
  if (v.plan.bereit && !allesOk(v)) v.plan.bereit = false;
  clearTimeout(warte.get(v.id));
  zeigGespeichert('Speichert …');
  const los = () => {
    warte.delete(v.id);
    unterwegsBis(sende(`/api/video/${v.id}`, v.plan).then(() => { if (!warte.size) zeigGespeichert('Gespeichert'); }).catch(nichtGespeichert));
  };
  if (sofort) los(); else warte.set(v.id, setTimeout(los, 500));
}
const nichtGespeichert = () => { zeigGespeichert('Nicht gespeichert'); toast('Speichern hat nicht geklappt. Ist der Speicher voll?'); };
function allesRaus() {
  for (const [id, t] of warte) { clearTimeout(t); const v = S.videos.find(v => v.id === id); warte.delete(id); if (v) speichern(v, true); }
}
const allesGespeichert = async () => { allesRaus(); await Promise.all(unterwegs); };
function speichereViele(liste) {
  if (!liste.length) return Promise.resolve();
  aenderungen++;
  liste.forEach(v => { if (v.plan.bereit && !allesOk(v)) v.plan.bereit = false; });
  return unterwegsBis(sende('/api/viele', Object.fromEntries(liste.map(v => [v.id, v.plan]))).catch(nichtGespeichert));
}
async function sende(url, daten, roh) {
  const r = await fetch(url, { method: 'POST', body: roh ? daten : JSON.stringify(daten ?? {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.fehler || 'Das hat nicht geklappt.');
  return j;
}
function speichereEinstellungen() { aenderungen++; return unterwegsBis(sende('/api/einstellungen', S.einstellungen).catch(nichtGespeichert)); }
function speichereKonten() { aenderungen++; return unterwegsBis(sende('/api/konten', S.konten).catch(nichtGespeichert)); }
async function neuLaden() {
  // Erst alles speichern, dann lesen. Kam währenddessen eine Änderung dazu, noch einmal lesen, sonst überschreibt der alte Stand sie.
  let j, vorher;
  do {
    await allesGespeichert();
    vorher = aenderungen;
    j = await (await fetch('/api/stand')).json();
  } while (vorher !== aenderungen);
  MARKE = j.marke || {};
  const wurzel = document.documentElement.style;
  for (const k of Object.keys(SAEULEN)) delete SAEULEN[k];
  for (const s of MARKE.saeulen || []) { SAEULEN[s.k] = s.name; if (s.farbe) wurzel.setProperty('--' + s.k, s.farbe); }
  SAEULEN.fr = 'Ohne Säule';
  if (MARKE.akzent) wurzel.setProperty('--funke', MARKE.akzent);
  MARKE.saison = (MARKE.saisons || []).find(s => s.monate.includes(new Date().getMonth() + 1));
  if (MARKE.saison) wurzel.setProperty('--saison', MARKE.saison.farbe);
  S.shop = j.shop || null;
  S.finanzen = { ...FINANZ_LEER, ...(j.finanzen || {}) };
  S.strategie = j.strategie || null;
  S.belege = j.belege || [];
  S.insta = j.insta?.posts ? j.insta : null;
  S.videos = j.videos.map(ergaenze);
  S.einstellungen = { ...(MARKE.tage ? { tage: MARKE.tage } : {}), ...(j.einstellungen || {}) };
  S.eingang = (j.eingang?.vorschlaege || []).filter(x => x?.id && x.titel && !S.videos.some(v => v.id === eingangId(x)) && !(S.einstellungen.eingang?.weg || []).includes(x.id));
  S.sicherungen = j.sicherungen || [];
  S.konten = { ig: { folger: [], ...(MARKE.konten?.ig || {}), ...(j.konten?.ig || {}) } };
  mischeInsta();
}
/* Beiträge aus dem Instagram-Abruf den geplanten zuordnen: über den Link, den Anfang der Caption oder, wenn schon als gepostet markiert, Tag und Format */
function mischeInsta() {
  S.igNur = []; if (!S.insta) return;
  const kurz = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 50), link = t => String(t || '').match(/\/(?:p|reel|tv)\/([\w-]+)/)?.[1] || '', frei = new Set(S.videos);
  const nimm = (p, test) => { const v = [...frei].find(test); if (v) { v.ig = p; frei.delete(v); } return !!v; };
  let rest = [...S.insta.posts];
  for (const test of [p => v => link(p.link) && link(v.plan.links.ig) === link(p.link), p => v => kurz(p.t).length > 14 && kurz(caption(v)) === kurz(p.t), p => v => v.plan.gepostet.ig && v.plan.datum === p.d && v.art === p.art]) rest = rest.filter(p => !nimm(p, test(p)));
  S.igNur = rest.map(p => ergaenze({ id: 'ig:' + p.id, nr: 0, titel: (p.t || '').split('\n').find(z => z.trim())?.slice(0, 80) || `${p.art} vom ${fmtKurz.format(tag(p.d))}`, art: p.art, saeule: 'fr', filme: [], bilder: [], ig: p,
    plan: { datum: p.d, zeit: p.z || '', caption: p.t || '', cover: p.bild ? 'ig/' + p.bild : '', links: { ig: p.link } } }));
  for (const v of S.videos) if (v.ig && !v.plan.cover && v.ig.bild) v.igBild = 'ig/' + v.ig.bild;
}
/* Follower im Verlauf: abgerufen und von Hand eingetragen, je Tag ein Wert */
const folgerListe = () => [...new Map([...S.konten.ig.folger, ...(S.insta?.verlauf || [])].map(x => [x.d, x])).values()].sort((a, b) => a.d.localeCompare(b.d));
const cover = v => v.plan.cover || v.igBild || '';
const eingangId = x => 'ei' + String(x.id).replace(/\W/g, '');
const gruss = () => { const s = new Date().getHours(); return s < 5 ? 'Gute Nacht' : s < 11 ? 'Guten Morgen' : s < 18 ? 'Guten Tag' : 'Guten Abend'; };
const sendetage = () => S.einstellungen.tage || [0, 1, 2, 3, 4, 5, 6];
/* Markenregeln aus marke.json: nur Hinweise, sie blockieren nichts. */
const markenHinweise = t => (MARKE.hinweise || []).filter(r => { try { return new RegExp(r.muster, 'iu').test(t); } catch { return false; } }).map(r => r.text);
let toastT;
function toast(t) {   // im offenen Dialog zeigen, sonst läge die Meldung hinter ihm
  const e = $('#toast'); ($('#dlg').open ? $('#dlg') : document.body).append(e); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3400);
}

/* ---------- Dialog ---------- */

function dialog(html, klasse = '') {
  const d = $('#dlg');
  if (d.open) d.close('');
  document.body.append($('#toast'));
  d.className = klasse; d.innerHTML = html; d.returnValue = '';
  /* Auf dem Handy springt die Tastatur sonst über die Felder, die man gerade ändern will. Nur bei einem einzigen Feld ist sie gleich da. */
  if (matchMedia('(pointer:coarse)').matches && $$('input:not([type=radio],[type=checkbox],[type=file]),textarea', d).length > 1) { const h = $('h2', d); if (h) { h.tabIndex = -1; h.autofocus = true; } }
  d.showModal(); d.scrollTop = 0;
  return new Promise(fertig => d.addEventListener('close', () => { document.body.append($('#toast')); fertig(d.returnValue); }, { once: true }));
}
const frage = (titel, text, knopf, klasse = 'rot') => dialog(`<form method="dialog"><h2>${titel}</h2><p>${text}</p><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf ${klasse}" value="ja">${knopf}</button></div></form>`).then(w => w === 'ja');
const chipWahl = (name, werte, an) => `<div class="chipwahl" role="radiogroup">${werte.map(([w, t]) => `<label><input type="radio" name="${name}" value="${esc(w)}" ${w === an ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;

/* ---------- Sortieren am Griff ----------
   <ul data-zieh="name"><li data-z="…"> … griff() </li></ul>. Beim Loslassen bekommt ZIEH[name] die neue Reihenfolge der data-z.
   Verschoben werden die Nachbarn, nie die gezogene Zeile selbst, sonst verliert der Browser den Finger. Mit Pfeiltasten geht es auch. */
const ZIEH = {};
const griff = name => `<button type="button" class="griff" aria-label="${esc(name)} verschieben"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg></button>`;
const ziehNeu = ul => ZIEH[ul.dataset.zieh]?.($$(':scope > [data-z]', ul).map(x => x.dataset.z), ul);
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('.griff'), li = g?.closest('[data-z]'), ul = li?.parentElement; if (!ul || e.button) return;
  e.preventDefault(); g.setPointerCapture(e.pointerId); li.classList.add('zieht');
  let y = e.clientY, start = y, rolle = 0, war = false;
  const lege = () => {
    for (;;) {
      const dy = y - start, vor = li.previousElementSibling, nach = li.nextElementSibling, oben = li.offsetTop;
      if (nach?.dataset.z && dy > nach.offsetHeight / 2) ul.insertBefore(nach, li); else if (vor?.dataset.z && -dy > vor.offsetHeight / 2) ul.insertBefore(vor, li.nextSibling); else break;
      start += li.offsetTop - oben; war = true;
    }
    li.style.transform = `translateY(${y - start}px)`;
  };
  const zug = ev => { y = ev.clientY; lege(); };
  rolle = setInterval(() => { const d = y < 90 ? -9 : y > innerHeight - 120 ? 9 : 0, v = scrollY; if (d) { scrollBy(0, d); start -= scrollY - v; lege(); } }, 16);
  const ende = () => { clearInterval(rolle); g.removeEventListener('pointermove', zug); g.removeEventListener('pointerup', ende); g.removeEventListener('pointercancel', ende); li.classList.remove('zieht'); li.style.transform = ''; if (war) ziehNeu(ul); };
  g.addEventListener('pointermove', zug); g.addEventListener('pointerup', ende); g.addEventListener('pointercancel', ende);
});
document.addEventListener('keydown', e => {
  const li = e.target.closest?.('.griff')?.closest('[data-z]'); if (!li || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault(); const n = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling; if (!n?.dataset.z) return;
  if (e.key === 'ArrowUp') li.parentElement.insertBefore(n, li.nextSibling); else li.parentElement.insertBefore(n, li);
  const z = li.dataset.z, name = li.parentElement.dataset.zieh; ziehNeu(li.parentElement); $(`[data-zieh="${name}"] [data-z="${CSS.escape(z)}"] .griff`)?.focus();
});

/* ---------- Seitenwechsel ---------- */

const navDa = k => k === 'zahlen' ? !!S.shop : k === 'ziele' ? !!(S.shop && S.finanzen.weg.length) : true;
const ALT = { zentrale: 'uebersicht', konten: 'auswertung', import: 'einstellungen' };   // frühere Adressen
function route() {
  let [, seite, param] = location.hash.split('/');
  if (!feierErlaubt(seite)) seite = 'uebersicht';
  if (seite === 'beitrag' && S.videos.some(v => v.id === param)) { if (S.offen !== param) oeffne(param, true); return; }
  if (S.offen) schliesse(true);
  seite = ALT[seite] || seite;
  if (seite === 'vorhaben') { S.param = param || ''; if (!vorhaben().some(v => v.id === S.param)) seite = 'strategie'; }
  if (seite === 'projekt') { S.param = param || ''; if (!prVon(S.param)) seite = 'projekte'; }
  if (['einheit', 'trplan', 'trlog', 'uebung'].includes(seite)) { S.param = param || ''; if (!trGibts(seite, S.param)) seite = 'training'; }
  const neu = SEITEN[seite] && navDa(seite) ? seite : 'uebersicht';
  if (neu !== S.seite) { S.wahlAn = false; S.wahl.clear(); }
  S.seite = neu;
  render();
  window.scrollTo(0, 0);
}
/* Neu zeichnen, ohne dass die Seite springt */
function bleib() { const y = window.scrollY; render(); window.scrollTo(0, y); }

document.addEventListener('click', e => {
  const z = e.target.closest('[data-akt]');
  if (z && AKT[z.dataset.akt]) AKT[z.dataset.akt](z, e);
  else if (e.target.id === 'dlg') {   // Tipp neben das Blatt schließt es, außer es steht schon Text drin
    const r = e.target.getBoundingClientRect(), daneben = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (daneben && !$$('input[type=text],input[type=number],input[type=password],textarea', e.target).some(x => x.value !== x.defaultValue)) e.target.close('');
  }
});
document.addEventListener('input', e => { const n = e.target.dataset?.ein; if (n && EIN[n]) EIN[n](e.target, e); });
document.addEventListener('change', e => { const n = e.target.dataset?.wechsel; if (n && EIN[n]) EIN[n](e.target, e); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[data-akt][tabindex]')) { e.preventDefault(); e.target.click(); }
});

AKT.auf = z => { const n = S.igNur.find(v => v.id === z.dataset.id); if (n) { if (/^https:\/\/(www\.)?instagram\.com\//.test(n.ig.link)) window.open(n.ig.link, '_blank', 'noopener'); } else oeffne(z.dataset.id); };
AKT.geh = z => { location.hash = z.dataset.ziel; };
