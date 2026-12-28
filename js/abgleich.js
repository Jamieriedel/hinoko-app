'use strict';
/* Zentrale · Abgleich über ein privates GitHub-Repository.
   plan.json: alles aus der App. bilder/: verkleinerte Bilder und Belege. shop.json, instagram.json, finanzen.json, strategie.json und eingang.json (vorbereitete Beiträge): werden nur gelesen.
   Videos bleiben auf dem Gerät. Der Zugangsschlüssel liegt nur in der Datenbank dieses Browsers und geht nur an api.github.com. */

const AB = { cfg: null, laeuft: null, nochmal: false, zustand: 'aus', text: '', zeit: 0, uhr: 0 };
const b64ein = t => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const blob64 = b => new Promise((ja, nein) => { const r = new FileReader(); r.onload = () => ja(r.result.split(',')[1]); r.onerror = () => nein(r.error); r.readAsDataURL(b); });
class AbFehler extends Error { constructor(t, code) { super(t); this.code = code; } }

/* Nur Kopfzeilen, die GitHub Browsern laut Dokumentation erlaubt (Authorization, Content-Type). Jede weitere würde die Anfrage blockieren. */
async function gh(pfad, o = {}, cfg = AB.cfg) {
  let r;
  try {
    r = await echtFetch(`https://api.github.com/repos/${cfg.repo}${pfad}`, { cache: 'no-store', ...o,
      headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', ...(o.headers || {}) } });
  } catch { throw new AbFehler('Keine Verbindung. Alles ist hier gespeichert und wird später abgeglichen.', 0); }
  if (r.ok) return r;
  const t = r.status === 401 ? 'Der Zugangsschlüssel ist ungültig oder abgelaufen.' : r.status === 404 ? 'Nicht gefunden' : r.status === 403 || r.status === 429 ? 'GitHub lehnt den Zugriff ab. Prüfe, ob der Schlüssel „Contents: Read and write“ hat.' : `GitHub meldet Fehler ${r.status}.`;
  throw new AbFehler(t, r.status);
}
const ghPfad = p => p.split('/').map(encodeURIComponent).join('/');
async function ghListe(ordner) {
  try { const l = await (await gh('/contents' + (ordner ? '/' + ordner : ''))).json(); return Object.fromEntries(l.map(x => [x.name, x.sha])); }
  catch (e) { if (e.code === 404) return {}; throw e; }
}
async function ghText(p) { return (await gh('/contents/' + ghPfad(p), { headers: { Accept: 'application/vnd.github.raw+json' } })).text(); }
async function ghSchreib(p, inhalt, sha, nachricht) {
  return (await (await gh('/contents/' + ghPfad(p), { method: 'PUT', body: JSON.stringify({ message: nachricht, content: inhalt, ...(sha ? { sha } : {}) }) })).json()).content.sha;
}
const bildName = p => p.replace(/\//g, '__');

function abZeig(zustand, text = '') { AB.zustand = zustand; AB.text = text; window.dispatchEvent(new Event('pz-abgleich')); }
function gleicheAb(sofort) {
  if (!AB.cfg) return Promise.resolve();
  clearTimeout(AB.uhr);
  if (!sofort) { AB.uhr = setTimeout(() => gleicheAb(true), 1500); return Promise.resolve(); }
  if (AB.laeuft) { AB.nochmal = true; return AB.laeuft; }
  const los = () => abgleich();
  AB.laeuft = (navigator.locks ? navigator.locks.request('hinoko-abgleich', los) : los())
    .then(() => { AB.zeit = Date.now(); abZeig('gut'); })
    .catch(e => { if (!(e instanceof AbFehler)) console.error(e); abZeig(e.code === 0 ? 'offline' : 'fehler', e.message); })
    .finally(() => { AB.laeuft = null; if (AB.nochmal) { AB.nochmal = false; if (AB.zustand === 'gut') gleicheAb(); } });
  abZeig('laeuft');
  return AB.laeuft;
}
async function abgleich() {
  let fern = false;
  for (let versuch = 0; ; versuch++) {
    const wurzel = await ghListe(''), info = await kvLies('abgleich') || {};
    // Shop, Finanzen und vorbereitete Beiträge: nur lesen
    for (const k of ['shop', 'finanzen', 'strategie', 'eingang', 'instagram']) {
      const sha = wurzel[k + '.json'];
      if (sha && sha !== info[k]) { await kvSchreib(k, JSON.parse(await ghText(k + '.json'))); info[k] = sha; fern = true; await kvSchreib('abgleich', info); }
    }
    const hier = await liesPlan(), basis = await kvLies('basis');
    if (wurzel['plan.json'] === info.plan && basis && gleich(hier, basis)) break;
    const dort = wurzel['plan.json'] ? JSON.parse(await ghText('plan.json')) : null;
    let neu = hier;
    if (dort) {
      neu = await aenderePlan(p => {
        const v = vereine(basis || LEER(), p, { ...LEER(), ...dort }, basis ? 'a' : 'b');
        if (!gleich(v, p)) { fern = true; for (const k of Object.keys(p)) delete p[k]; Object.assign(p, v); }
        return klon(v);
      }, true);
    }
    let sha = wurzel['plan.json'];
    if (!dort || !gleich(neu, { ...LEER(), ...dort })) {
      try { sha = await ghSchreib('plan.json', b64ein(JSON.stringify(neu, null, 1)), sha, 'Plan aktualisiert'); }
      catch (e) { if ((e.code === 409 || e.code === 422) && versuch < 4) { await new Promise(r => setTimeout(r, 400 * (versuch + 1))); continue; } throw e; }
    }
    await kvSchreib('basis', neu); info.plan = sha; await kvSchreib('abgleich', info);
    break;
  }
  if (fern) { kanal?.postMessage(1); fernGeaendert(); }
  if (await bilderAbgleich()) { kanal?.postMessage(1); fernGeaendert(); }
}
async function bilderAbgleich() {
  const plan = await liesPlan(), soll = Object.entries(plan.medien).filter(([, m]) => m.typ !== 'film');
  // Dateien, die auf einem anderen Gerät entfernt wurden
  let neu = await instaBilder();
  const basis = await kvLies('basis');
  for (const d of [...PZ.dateien.values()]) if (d.art !== 'ig' && !plan.medien[d.p] && basis && !basis.medien?.[d.p] && Date.now() / 1000 - d.m > 60) { await dateiWeg(d.p); neu = true; }
  if (!soll.length) return neu;
  const offen = soll.filter(([p]) => !PZ.dateien.has(p) || !PZ.dateien.get(p).oben);
  if (!offen.length) return neu;
  const dort = await ghListe('bilder');
  for (const [p, m] of offen) {
    const n = bildName(p), d = PZ.dateien.get(p);
    if (d) { if (!dort[n]) { try { await ghSchreib('bilder/' + n, await blob64(await dateiInhalt(p)), null, 'Bild ergänzt'); } catch (e) { if (e.code !== 422) throw e; } } if (PZ.dateien.has(p)) await dateiSchreib({ ...d, oben: true }); }
    else if (dort[n]) {
      const roh = await (await gh('/contents/' + ghPfad('bilder/' + n), { headers: { Accept: 'application/vnd.github.raw+json' } })).blob();
      const blob = new Blob([roh], { type: m.typ === 'pdf' ? 'application/pdf' : 'image/jpeg' });
      await dateiSchreib({ ...m, p, blob, klein: m.typ === 'pdf' ? await pdfLesen(blob).then(x => x.klein, () => undefined) : (await bildAufbereiten(blob)).klein, oben: true }); neu = true;
    }
  }
  return neu;
}
/* Vorschaubilder der Instagram-Beiträge, die der tägliche Abruf im Ordner instagram/ ablegt */
async function instaBilder() {
  const soll = new Set(((await kvLies('instagram'))?.posts || []).map(p => p.bild).filter(Boolean)); let neu = false;
  for (const d of [...PZ.dateien.values()]) if (d.art === 'ig' && !soll.has(d.name)) { await dateiWeg(d.p); neu = true; }
  for (const n of soll) {
    if (PZ.dateien.has('ig/' + n)) continue;
    try { const r = await gh('/contents/instagram/' + ghPfad(n), { headers: { Accept: 'application/vnd.github.raw+json' } }); await dateiSchreib({ p: 'ig/' + n, art: 'ig', id: 'ig', typ: 'bild', name: n, m: Math.floor(Date.now() / 1000), klein: new Blob([await r.blob()], { type: 'image/jpeg' }) }); neu = true; }
    catch (e) { if (e.code !== 404) throw e; }
  }
  return neu;
}
async function verbinde(repo, token) {
  repo = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$|\/$/g, ''); token = token.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Das Repository bitte als „Name/Repository“ angeben.');
  if (!token) throw new Error('Der Zugangsschlüssel fehlt.');
  const cfg = { repo, token };
  let r;
  try { r = await (await gh('', {}, cfg)).json(); }
  catch (e) { throw e.code === 404 ? new Error('Der Schlüssel hat keinen Zugriff auf dieses Repository.') : e; }
  if (!r.private) throw new Error('Dieses Repository ist öffentlich. Deine Zahlen gehören in ein privates.');
  const alt = await kvLies('zugang');
  if (alt?.repo !== repo) { await kvWeg('basis'); await kvWeg('abgleich'); }
  await kvSchreib('zugang', cfg); AB.cfg = cfg;
  await gleicheAb(true);
  if (AB.zustand !== 'gut') throw new Error(AB.text);
}
async function trenne() { await kvWeg('zugang'); AB.cfg = null; abZeig('aus'); }

window.addEventListener('pz-geaendert', () => gleicheAb());
window.addEventListener('online', () => gleicheAb(true));
/* Beim Wechsel zurück in die App sofort, solange sie zu sehen ist alle 30 Sekunden */
const abFrisch = () => { if (!document.hidden && Date.now() - AB.zeit > 5000) gleicheAb(true); };
document.addEventListener('visibilitychange', abFrisch); window.addEventListener('focus', abFrisch);
setInterval(() => { if (!document.hidden && navigator.onLine) gleicheAb(true); }, 30000);
