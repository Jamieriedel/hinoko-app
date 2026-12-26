'use strict';
/* hinoko · Zentrale: was in den Projekten gerade passiert (gezeichnet in welt.js, Figuren in figuren.js, Aufträge in post.js).
   Ob dort gearbeitet wird, zeigt GitHub: Wer in der letzten Stunde etwas hochgeladen hat, arbeitet. Jeder Zweig (Branch) zählt als ein Agent.  */

const BU = { daten: null, laeuft: false, uhr: 0 };
const STUNDE = 36e5;
const HINOKO = { id: 'hinoko', s: 'aktiv', t: 'hinoko', repo: 'Jamieriedel/hinoko-app', w: 'Der Shop und diese App.', url: 'https://hinoko.coffee/' };

const buZimmer = () => { const l = projekte().filter(p => prArt(p) === 'aktiv'); return l.some(p => p.repo?.toLowerCase() === HINOKO.repo.toLowerCase()) ? l : [HINOKO, ...l]; };

/* ---------- Zustand eines Zimmers ---------- */

const buVor = z => { const m = Math.max(0, Math.round((Date.now() - z) / 6e4)); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : relTag(iso(new Date(z))); };
function buLage(p) {
  const d = BU.daten?.[p.repo], c = prLetzte(p), jetzt = Date.now();
  if (!p.repo) { const n = vhAufgaben(p.id).find(x => !x.f); return { p, st: poWartet(p.id) ? 'post' : 'pause', wer: [], text: n ? `Als Nächstes: ${n.t}` : p.w || 'Noch nichts geplant.', z: 0 }; }
  const nachbarn = prNachbarn(p), in_ = (x, q) => x.o.some(f => f === q.pfad || f.startsWith(q.pfad + '/'));
  let l = (d?.l || []).filter(x => p.pfad ? x.o && in_(x, p) : !nachbarn.length || x.o && !nachbarn.some(q => in_(x, q)));
  if (!l.length && c?.z) l = [{ ast: 'main', z: c.z, t: c.t }];
  if (!l.length) return { p, st: d?.zu || prStand(p)?.zu ? 'zu' : 'schlaf', wer: [], text: d?.zu || prStand(p)?.zu ? 'Tür zu: privates Repository' : c ? c.t : navigator.onLine ? 'Schaut nach …' : 'Offline', z: c ? +tag(c.d) : 0 };
  let wer = l.filter(x => jetzt - x.z < STUNDE);
  if (wer.length > 1) wer = wer.filter(x => !['main', 'master'].includes(x.ast));   // der Hauptzweig ist nur das Ergebnis der anderen
  wer = wer.slice(0, 3);
  return { p, st: wer.length ? 'arbeit' : poWartet(p.id) ? 'post' : jetzt - l[0].z < 12 * STUNDE ? 'pause' : 'schlaf', wer, text: (wer[0] || l[0]).t || c?.t || buAst(l[0].ast), z: l[0].z };
}
const buAst = a => gross(a.replace(/^claude\//, '').replace(/-[a-z0-9]{5,6}$/, '').replace(/[-_/]+/g, ' '));
const buWort = { arbeit: 'arbeitet', post: 'hat Post', pause: 'macht Pause', schlaf: 'schläft', zu: 'Tür zu' };
/* ---------- Seiten ---------- */

/* Was die Figur auf der Projektseite sagt */
function buSagt(o) {
  if (o.st === 'post') return 'Dein Auftrag ist da.';
  if (o.st === 'arbeit') return `Bin dran: ${o.text}`;
  if (o.st === 'zu') return 'Mein Repository ist privat. Gib dem Schlüssel der App Zugriff, dann siehst du, was ich mache.';
  return o.z ? `Zuletzt ${relTag(iso(new Date(o.z)))}: ${o.text}` : o.text;
}
function buKopf(p) {
  const o = buLage(p);
  return `<button class="ze-gross" data-akt="stups" aria-label="${esc(p.t)} antippen">${weSolo(o)}</button><p class="ze-sagt">${esc(buSagt(o))}</p>`;
}
/* ---------- Was gerade passiert, von GitHub ---------- */

/* Mit dem Schlüssel aus dem Abgleich erlaubt GitHub mehr Anfragen. Kennt er ein Repository nicht, geht es ohne. */
async function buApi(pfad) {
  const hol = kopf => echtFetch(`https://api.github.com/repos/${pfad}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', ...kopf } });
  let r = AB.cfg ? await hol({ Authorization: `Bearer ${AB.cfg.token}` }) : await hol({});
  if (AB.cfg && [401, 403, 404].includes(r.status)) r = await hol({});
  return r;
}
async function buRepo(repo, alt) {
  const r = await buApi(`${repo}/activity?per_page=40`);
  if (r.status === 404) return { zu: true };
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const nach = new Map();
  for (const x of await r.json()) { const ast = String(x.ref || '').replace('refs/heads/', ''); if (x.activity_type !== 'branch_deletion' && ast && !nach.has(ast)) nach.set(ast, { ast, z: Date.parse(x.timestamp), sha: x.after }); }
  const l = [...nach.values()].sort((a, b) => b.z - a.z).slice(0, 6), kennt = new Map((alt?.l || []).filter(x => x.t && x.o).map(x => [x.sha, x]));
  for (const [i, x] of l.entries()) {   // Text nur für das Neueste und für alle, die gerade arbeiten
    if (kennt.has(x.sha)) ({ t: x.t, o: x.o } = kennt.get(x.sha));
    else if (!i || Date.now() - x.z < STUNDE) try { const c = await buApi(`${repo}/commits/${encodeURIComponent(x.sha)}`); if (c.ok) { const j = await c.json(); x.o = [...new Set((j.files || []).map(f => f.filename.split('/').slice(0, 2).join('/')))].slice(0, 40); x.t = j.commit.message.replace(/^Merge pull request.*\n+/, '').split('\n')[0].slice(0, 160); } } catch { /* dann zeigt die App den Namen des Zweigs */ }
  }
  return { l };
}
const buStand = () => buZimmer().map(p => { const o = buLage(p); return o.st + o.wer.length; }).join();   // ändert sich auch, wenn nur Zeit vergeht
async function buHolen() {
  clearTimeout(BU.uhr); BU.uhr = setTimeout(() => { if (['projekt', 'uebersicht'].includes(S.seite) && !document.hidden) buHolen(); }, 180000);
  if (BU.laeuft) return;
  BU.laeuft = true;
  const vorher = JSON.stringify(BU.daten);
  try {
    BU.daten ??= await kvLies('buero') || {};
    const jetzt = Date.now(), frist = AB.cfg && S.seite === 'uebersicht' ? 15e4 : 6e5, dran = [...new Set(buZimmer().map(p => p.repo).filter(Boolean))].filter(r => !(jetzt - (BU.daten[r]?.zeit || 0) < frist));
    if (dran.length && navigator.onLine) {
      await Promise.all(dran.map(async r => { try { BU.daten[r] = { ...await buRepo(r, BU.daten[r]), zeit: jetzt }; } catch { BU.daten[r] = { ...BU.daten[r], zeit: jetzt - frist + 12e4 }; } }));
      await kvSchreib('buero', BU.daten);
    }
  } catch (e) { console.warn('Büro', e?.message); } finally { BU.laeuft = false; }
  if (['projekt', 'uebersicht'].includes(S.seite) && !beschaeftigt() && (JSON.stringify(BU.daten) !== vorher || S.seite === 'uebersicht' && BU.alt !== buStand())) { BU.alt = buStand(); bleib(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && ['projekt', 'uebersicht'].includes(S.seite)) buHolen(); });
