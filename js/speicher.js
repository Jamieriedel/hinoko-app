'use strict';
/* Zentrale · Speicher auf dem Gerät.
   Ersetzt den früheren Python-Server: Alles liegt in der IndexedDB dieses Browsers. Aufrufe an /api/… landen hier,
   die Oberfläche merkt davon nichts. Der Abgleich zwischen Geräten steht in abgleich.js. */

const echtFetch = window.fetch.bind(window);
const DBNAME = 'hinoko-postzentrale';
let _db;
const db = () => _db ??= new Promise((ja, nein) => {
  const r = indexedDB.open(DBNAME, 2);
  r.onupgradeneeded = e => {   // dateien: Angaben und kleines Vorschaubild, inhalt: die eigentliche Datei
    if (e.oldVersion < 1) { r.result.createObjectStore('kv'); r.result.createObjectStore('dateien', { keyPath: 'p' }); }
    const inhalt = r.result.createObjectStore('inhalt');
    if (e.oldVersion === 1) r.transaction.objectStore('dateien').openCursor().onsuccess = x => { const c = x.target.result; if (!c) return; const { blob, ...rest } = c.value; if (blob) inhalt.put(blob, rest.p); c.update(rest); c.continue(); };
  };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); _db = null; }; ja(r.result); };
  r.onerror = () => { _db = null; nein(r.error); };
});
async function dbTu(laden, art, fn) {
  const d = await db();
  return new Promise((ja, nein) => {
    const t = d.transaction(laden, art), r = fn(t.objectStore(laden));
    t.oncomplete = () => ja(r?.result); t.onerror = t.onabort = () => nein(t.error || new Error('Speichern abgebrochen'));
  });
}
const kvLies = k => dbTu('kv', 'readonly', s => s.get(k));
const kvSchreib = (k, w) => dbTu('kv', 'readwrite', s => s.put(w, k));
const kvWeg = k => dbTu('kv', 'readwrite', s => s.delete(k));

const LEER = () => ({ videos: {}, frei: {}, medien: {}, konten: {}, einstellungen: { zeit: '18:00' } });
const klon = x => x === undefined ? undefined : structuredClone(x);
const gleich = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a).filter(x => a[x] !== undefined), l = Object.keys(b).filter(x => b[x] !== undefined);
  return k.length === l.length && k.every(x => gleich(a[x], b[x]));
};

/* ---------- Drei-Wege-Vergleich ----------
   basis = letzter gemeinsamer Stand, a = hier, b = andere Seite. Was nur eine Seite geändert hat, gilt.
   Haben beide dasselbe Feld geändert, entscheidet „vorzug“, bei Beiträgen die jüngere Änderung. */
const istObj = x => x && typeof x === 'object' && !Array.isArray(x);
function vereine(basis, a, b, vorzug = 'a', pfad = '') {
  if (gleich(a, b) || gleich(b, basis)) return klon(a);
  if (gleich(a, basis)) return klon(b);
  if (istObj(a) && istObj(b)) {
    if (a.geaendert && b.geaendert) vorzug = a.geaendert >= b.geaendert ? 'a' : 'b';
    const aus = {}, ba = istObj(basis) ? basis : {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const w = vereine(ba[k], a[k], b[k], vorzug, k);
      if (w !== undefined) aus[k] = w;
    }
    return aus;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const alle = [...a, ...b], ba = Array.isArray(basis) ? basis : [];
    if (pfad === 'verlauf') return [...new Map(alle.map(x => [x.t + x.was, x])).values()].sort((x, y) => x.t.localeCompare(y.t)).slice(-40);
    if (pfad === 'weg') return [...new Set(alle)];
    const s = alle.every(x => istObj(x) && x.id) ? 'id' : pfad === 'folger' ? 'd' : '';
    if (s) {
      const m = l => Object.fromEntries(l.map(x => [x[s], x]));
      return Object.values(vereine(m(ba), m(a), m(b), vorzug)).sort((x, y) => String(x[s]).localeCompare(String(y[s])));
    }
  }
  if (a === undefined || b === undefined) return klon(a ?? b);   // eine Seite gelöscht, die andere geändert: Änderung behalten
  return klon(vorzug === 'a' ? a : b);
}

/* ---------- Plan lesen und schreiben, immer nacheinander ---------- */

const PZ = { dateien: new Map(), urls: new Map(), inhalt: new Map(), fern: 0, geladen: { videos: {}, einstellungen: {}, konten: {} }, marke: null, kette: Promise.resolve() };
const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('hinoko-postzentrale') : null;
if (kanal) kanal.onmessage = async () => { await ladeDateien(); fernGeaendert(); };
function fernGeaendert() { PZ.fern++; window.dispatchEvent(new Event('pz-fern')); }
function gesperrt(fn) {
  const los = () => navigator.locks ? navigator.locks.request('hinoko-plan', fn) : fn();
  const p = PZ.kette.then(los, los); PZ.kette = p.catch(() => {}); return p;
}
async function liesPlan() { const p = await kvLies('plan'); return { ...LEER(), ...(p || {}) }; }
/* Ändert den Plan. still = kommt vom Abgleich und stößt keinen neuen an. */
function aenderePlan(fn, still) {
  return gesperrt(async () => {
    const plan = await liesPlan();
    await tagesSicherung(plan);
    const erg = await fn(plan);
    await kvSchreib('plan', plan);
    kanal?.postMessage(1);
    if (!still) window.dispatchEvent(new Event('pz-geaendert'));
    return erg;
  });
}
const jetztIso = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19); };
async function tagesSicherung(plan, jetzt) {
  const liste = await kvLies('sicherungen') || [], name = 'plan-' + (jetzt ? jetztIso().replace(/:/g, '') : jetztIso().slice(0, 10));
  if (liste.some(s => s.name === name) || (!jetzt && !Object.keys(plan.frei).length && !plan.einstellungen.finanz && !plan.einstellungen.training && !plan.einstellungen.balance)) return;
  liste.unshift({ name, plan: klon(plan) });
  await kvSchreib('sicherungen', liste.slice(0, 20));
}

/* ---------- Dateien: Bilder, Videos, Belege ---------- */

/* Bilder liegen als Bytes in der Datenbank, weil Safari Blobs dort nicht in jedem Modus annimmt. Beim Start werden nur die
   Vorschaubilder geladen, die ganzen Dateien erst, wenn sie gebraucht werden. */
const alsBlob = (x, typ) => x instanceof Blob ? x : new Blob([x], { type: typ });
async function ladeDateien() {
  const alle = await dbTu('dateien', 'readonly', s => s.getAll()) || [];
  PZ.dateien = new Map(alle.map(d => [d.p, d.klein ? { ...d, klein: alsBlob(d.klein, 'image/jpeg') } : d]));
}
const adresse = (k, blob) => { if (!PZ.urls.has(k)) PZ.urls.set(k, URL.createObjectURL(blob)); return PZ.urls.get(k); };
const vorschau = p => { const d = PZ.dateien.get(p); return d?.klein ? adresse(p + '|k', d.klein) : ''; };
async function dateiInhalt(p) {
  if (PZ.inhalt.has(p)) return PZ.inhalt.get(p);
  const d = PZ.dateien.get(p), x = d && await dbTu('inhalt', 'readonly', s => s.get(p));
  return x ? alsBlob(x, d.typ === 'film' ? d.mime || 'video/mp4' : d.typ === 'pdf' ? 'application/pdf' : 'image/jpeg') : null;
}
async function dateiAdresse(p) { if (PZ.urls.has(p)) return PZ.urls.get(p); const b = await dateiInhalt(p); return b ? adresse(p, b) : ''; }
async function dateiSchreib({ blob, klein, ...d }) {
  const leg = w => dbTu('inhalt', 'readwrite', s => s.put(w, d.p));
  try {
    const k = klein ? { klein: await klein.arrayBuffer() } : {};
    if (blob && d.typ === 'film') { d.mime = blob.type; try { await leg(blob); } catch (e) { if (e?.name === 'QuotaExceededError') throw e; await leg(await blob.arrayBuffer()); } }
    else if (blob) await leg(await blob.arrayBuffer());
    await dbTu('dateien', 'readwrite', s => s.put({ ...d, ...k }));
  } catch (e) { throw new Error(e?.name === 'QuotaExceededError' ? 'Der Speicher auf diesem Gerät ist voll.' : 'Die Datei konnte nicht gespeichert werden.'); }
  PZ.dateien.set(d.p, { ...d, klein });
}
async function dateiWeg(p) {
  await dbTu('dateien', 'readwrite', s => s.delete(p)); await dbTu('inhalt', 'readwrite', s => s.delete(p)); PZ.dateien.delete(p); PZ.inhalt.delete(p);
  for (const k of [p, p + '|k']) if (PZ.urls.has(k)) { URL.revokeObjectURL(PZ.urls.get(k)); PZ.urls.delete(k); }
}
const alsJpeg = (c, q) => new Promise((ja, nein) => c.toBlob(b => b ? ja(b) : nein(new Error('Das Bild konnte nicht verarbeitet werden.')), 'image/jpeg', q));
function zeichne(quelle, w, h, max) {
  const f = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(h * f));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(quelle, 0, 0, c.width, c.height);
  return c;
}
async function bildLaden(blob) {
  const url = URL.createObjectURL(blob), b = new Image();
  try { b.src = url; await b.decode(); return b; }
  catch { throw new Error('Dieses Bild lässt sich hier nicht öffnen. Bitte JPG, PNG oder WebP nehmen.'); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 4000); }
}
async function bildAufbereiten(blob, max = 2160) {
  const b = await bildLaden(blob), w = b.naturalWidth, h = b.naturalHeight;
  const gross = blob.type === 'image/jpeg' && Math.max(w, h) <= max && blob.size < 3e6 ? new Blob([blob], { type: 'image/jpeg' }) : await alsJpeg(zeichne(b, w, h, max), .9);
  return { blob: gross, klein: await alsJpeg(zeichne(b, w, h, 720), .82), w, h };
}
function filmLaden(url) {
  return new Promise((ja, nein) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    const aus = setTimeout(() => nein(new Error('Das Video lässt sich hier nicht lesen.')), 15000);
    v.onloadedmetadata = () => { clearTimeout(aus); ja(v); }; v.onerror = () => { clearTimeout(aus); nein(new Error('Das Video lässt sich hier nicht lesen.')); };
    v.src = url; v.load();
  });
}
async function filmBild(p, t) {
  const url = await dateiAdresse(p); if (!url) throw new Error('Das Video liegt auf einem anderen Gerät.');
  const v = await filmLaden(url);
  try { await v.play(); v.pause(); } catch { /* manche Browser erlauben das nicht, der Sprung unten reicht dann */ }
  await new Promise((ja, nein) => { const aus = setTimeout(() => nein(new Error('Das Videobild konnte nicht geholt werden.')), 8000); v.onseeked = () => { clearTimeout(aus); setTimeout(ja, 60); }; v.currentTime = Math.min(Math.max(t, .05), Math.max(.05, (v.duration || 1) - .05)) + (Math.abs(v.currentTime - t) < .001 ? .001 : 0); });
  return new Promise((ja, nein) => zeichne(v, v.videoWidth, v.videoHeight, 1920).toBlob(b => b ? ja(b) : nein(new Error('Das Videobild konnte nicht geholt werden.')), 'image/jpeg', .92));
}
const saubererName = n => n.replace(/[^\w .,()\-äöüÄÖÜß]/g, '_').slice(-70);
const neuerPfad = (art, id, name) => `${art}/${id}/${Date.now().toString(36)}-${saubererName(name)}`;
/* Legt eine Datei ab und trägt sie in den Plan ein, damit auch andere Geräte davon wissen. */
async function dateiNeu(art, id, name, roh) {
  let d; const extra = {};
  if (roh.type === 'application/pdf' || /\.pdf$/i.test(name)) {
    if (art !== 'beleg') throw new Error('PDF geht nur bei Rechnungen.');
    d = { p: neuerPfad(art, id, name.replace(/\.[^.]+$/, '') + '.pdf'), typ: 'pdf', blob: roh, w: 0, h: 0, d: 0 };
    try { const p = await pdfLesen(roh); Object.assign(d, { klein: p.klein, w: p.w, h: p.h }); extra.erk = erkenne(p.zeilen, name); } catch (e) { console.warn('PDF nicht lesbar', e?.message); }
  } else
  if (/^video\//.test(roh.type) || /\.(mp4|mov)$/i.test(name)) {
    const url = URL.createObjectURL(roh); let v = {};
    try { v = await filmLaden(url); } catch { /* Maße bleiben leer, das Video lässt sich trotzdem teilen */ }
    d = { p: neuerPfad(art, id, name), typ: 'film', blob: roh, w: v.videoWidth || 0, h: v.videoHeight || 0, d: Math.round((v.duration || 0) * 10) / 10 };
    URL.revokeObjectURL(url);
  } else {
    const b = await bildAufbereiten(roh, art === 'beleg' ? 1800 : 2160);
    d = { p: neuerPfad(art, id, name.replace(/\.[^.]+$/, '') + '.jpg'), typ: 'bild', ...b, d: 0 };
    if (art === 'beleg') try { extra.erk = erkenne(await bildLesen(b.blob), ''); } catch (e) { console.warn('Foto nicht lesbar', e?.message); }
  }
  if (art === 'beleg') extra.gr = roh.size;
  Object.assign(d, extra, { id, art, name: saubererName(d.typ === 'bild' ? name.replace(/\.[^.]+$/, '') + '.jpg' : name), s: d.blob.size, m: Math.floor(Date.now() / 1000) });
  await dateiSchreib(d);
  const { blob, klein, p, ...meta } = d;
  await aenderePlan(plan => { plan.medien[p] = meta; });
  return p;
}
async function dateiEntfernen(p) { await dateiWeg(p); await aenderePlan(plan => { delete plan.medien[p]; for (const e of Object.values(plan.videos)) { if (e.cover === p) e.cover = ''; if (e.datei === p) e.datei = ''; if (e.reihe) e.reihe = e.reihe.filter(x => x !== p); } }); }

/* ---------- Antworten für die Oberfläche ---------- */

const leerEintrag = () => ({ hook: 'A', datei: '', cover: '', caption: '', datum: '', zeit: '', pl: { ig: { an: true } }, bereit: false, gepostet: {}, links: {}, notiz: '', geaendert: '' });
async function holStand() {
  PZ.marke ??= await (await echtFetch('marke.json')).json();
  const plan = await liesPlan();
  const videos = Object.entries(plan.frei).sort((a, b) => (a[1].angelegt || '').localeCompare(b[1].angelegt || '') || a[0].localeCompare(b[0])).map(([id, f], i) => ({
    nr: i + 1, id, saeule: f.saeule || 'fr', art: f.art || 'Reel', titel: f.titel || id, angelegt: f.angelegt || '', filme: [], bilder: [], plan: { ...leerEintrag(), ...klon(plan.videos[id] || {}) } }));
  const nach = Object.fromEntries(videos.map(v => [v.id, v]));
  for (const [p, m] of Object.entries(plan.medien).sort((a, b) => a[0].localeCompare(b[0]))) {
    const v = nach[m.id]; if (!v || m.art === 'beleg') continue;
    const da = PZ.dateien.has(p);
    if (m.typ === 'film') v.filme.push({ p, typ: 'film', name: m.name, d: m.d, mb: Math.round(m.s / 1048576), fern: !da });
    else v.bilder.push({ p, typ: 'bild', name: m.name, quelle: m.art, fern: !da });
  }
  for (const v of videos) { if (v.plan.cover && !plan.medien[v.plan.cover]) v.plan.cover = ''; if (v.plan.datei && !plan.medien[v.plan.datei]) v.plan.datei = ''; }
  PZ.geladen = { videos: Object.fromEntries(videos.map(v => [v.id, klon(v.plan)])), einstellungen: klon(plan.einstellungen), konten: klon(plan.konten) };
  PZ.medien = plan.medien;
  return { marke: klon(PZ.marke), shop: await kvLies('shop') || null, finanzen: await kvLies('finanzen') || null, eingang: await kvLies('eingang') || null, insta: await kvLies('instagram') || null, strategie: await kvLies('strategie') || null, videos,
    belege: Object.entries(plan.medien).filter(([, m]) => m.art === 'beleg').map(([p, m]) => ({ p, ...m, fern: !PZ.dateien.has(p) })).sort((a, b) => b.m - a.m), einstellungen: plan.einstellungen, konten: plan.konten,
    sicherungen: (await kvLies('sicherungen') || []).map(s => s.name) };
}
/* Die Oberfläche schickt immer ganze Einträge. Hat der Abgleich inzwischen etwas geändert, wird das hier nicht überschrieben. */
function eintragen(plan, id, neu) {
  neu.geaendert = jetztIso();
  plan.videos[id] = vereine(PZ.geladen.videos[id], neu, plan.videos[id], 'a') || neu; plan.videos[id].geaendert = neu.geaendert;
  PZ.geladen.videos[id] = klon(neu);
}
const saeuleOk = k => (PZ.marke?.saeulen || []).some(s => s.k === k) ? k : 'fr';
const ARTEN = ['Reel', 'Story', 'Karussell', 'Bild'];
class Fehler extends Error { constructor(t, code = 400) { super(t); this.code = code; } }

async function lokaleApi(adresse, o = {}) {
  const u = new URL(adresse, location.href), pfad = u.pathname, roh = o.body, j = () => JSON.parse(roh || '{}');
  let m;
  if (pfad === '/api/stand') return holStand();
  if (pfad === '/api/version') return { app: 'fest', daten: String(PZ.fern), start: '' };
  if ((m = pfad.match(/^\/api\/video\/(\w+)$/))) { const e = j(); await aenderePlan(p => { if (p.frei[m[1]]) eintragen(p, m[1], e); }); return { ok: true }; }
  if (pfad === '/api/viele') { const e = j(); await aenderePlan(p => { for (const [id, x] of Object.entries(e)) if (p.frei[id]) eintragen(p, id, x); }); return { ok: true }; }
  if (pfad === '/api/einstellungen' || pfad === '/api/konten') {
    const k = pfad.slice(5), neu = j();
    await aenderePlan(p => { p[k] = vereine(PZ.geladen[k], neu, p[k], 'a'); PZ.geladen[k] = klon(neu); }); return { ok: true };
  }
  if (pfad === '/api/sicherung') { await gesperrt(async () => tagesSicherung(await liesPlan(), true)); return { ok: true, sicherungen: (await kvLies('sicherungen') || []).map(s => s.name) }; }
  if (pfad === '/api/frei') {
    const e = j(), titel = String(e.titel || '').trim().slice(0, 60); if (!titel) throw new Fehler('Bitte einen Titel eingeben.');
    const id = /^ei\w{1,40}$/.test(e.id || '') ? e.id : 'fr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const mit = Object.fromEntries(['caption', 'datum', 'zeit'].filter(k => typeof e[k] === 'string').map(k => [k, e[k]]));
    await aenderePlan(p => { p.frei[id] = { titel, art: ARTEN.includes(e.art) ? e.art : 'Reel', saeule: saeuleOk(e.saeule), angelegt: new Date().toISOString() }; p.videos[id] = { ...leerEintrag(), ...mit, notiz: String(e.notiz || ''), geaendert: jetztIso() }; });
    return { ok: true, id };
  }
  if ((m = pfad.match(/^\/api\/frei\/(\w+)\/(titel|weg)$/))) {
    const [, id, was] = m, e = j();
    if (was === 'weg') {
      await gesperrt(async () => tagesSicherung(await liesPlan(), true));
      const weg = [...PZ.dateien.values()].filter(d => d.id === id).map(d => d.p);
      await aenderePlan(p => { delete p.frei[id]; delete p.videos[id]; for (const [k, x] of Object.entries(p.medien)) if (x.id === id) delete p.medien[k]; });
      for (const p of weg) await dateiWeg(p);
    } else await aenderePlan(p => { const f = p.frei[id]; if (!f) throw new Fehler('Diesen Beitrag gibt es nicht mehr.', 404); const t = String(e.titel || '').trim().slice(0, 60); if (t) f.titel = t; if (ARTEN.includes(e.art)) f.art = e.art; if ('saeule' in e) f.saeule = saeuleOk(e.saeule); });
    return { ok: true };
  }
  if ((m = pfad.match(/^\/api\/(?:medien\/(\w+)|cover\/(\w+)\/(bild|frame))$/))) {
    const id = m[1] || m[2], name = u.searchParams.get('name') || 'Datei';
    if (m[3] === 'frame') { const e = j(); return { ok: true, p: await dateiNeu('cover', id, `Videobild ${Number(e.t || 0).toFixed(1).replace('.', ',')}s.jpg`, await filmBild(e.p, Number(e.t || 0))) }; }
    if (!roh || !(/^(image|video)\//.test(roh.type) || /\.(jpe?g|png|webp|heic|mp4|mov)$/i.test(name))) throw new Fehler('Bitte ein Video (MP4, MOV) oder Bild (JPG, PNG, WebP).');
    return { ok: true, p: await dateiNeu(m[1] ? 'medien' : 'cover', id, name, roh) };
  }
  throw new Fehler('unbekannt', 404);
}
window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/api/')
  ? lokaleApi(u, o).then(d => new Response(JSON.stringify(d), { status: 200 }), e => { if (!(e instanceof Fehler)) console.error(e); return new Response(JSON.stringify({ fehler: e.message }), { status: e.code >= 400 ? e.code : 500 }); })
  : echtFetch(u, o);
