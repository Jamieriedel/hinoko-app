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
  if (!p.repo) return { p, st: poWartet(p.id) ? 'post' : 'schlaf', wer: [], text: 'Wartet auf sein Repository', z: 0 };
  let l = d?.l || [];
  if (!l.length && c?.z) l = [{ ast: 'main', z: c.z, t: c.t }];
  if (!l.length) return { p, st: d?.zu || PR.stand?.[p.repo]?.zu ? 'zu' : 'schlaf', wer: [], text: d?.zu || PR.stand?.[p.repo]?.zu ? 'Tür zu: privates Repository' : c ? c.t : navigator.onLine ? 'Schaut nach …' : 'Offline', z: c ? +tag(c.d) : 0 };
  let wer = l.filter(x => jetzt - x.z < STUNDE);
  if (wer.length > 1) wer = wer.filter(x => !['main', 'master'].includes(x.ast));   // der Hauptzweig ist nur das Ergebnis der anderen
  wer = wer.slice(0, 3);
  return { p, st: wer.length ? 'arbeit' : poWartet(p.id) ? 'post' : jetzt - l[0].z < 12 * STUNDE ? 'pause' : 'schlaf', wer, text: (wer[0] || l[0]).t || c?.t || buAst(l[0].ast), z: l[0].z };
}
const buAst = a => gross(a.replace(/^claude\//, '').replace(/-[a-z0-9]{5,6}$/, '').replace(/[-_/]+/g, ' '));
const buWort = { arbeit: 'arbeitet', post: 'hat Post', pause: 'macht Pause', schlaf: 'schläft', zu: 'Tür zu' };
function buSumme(l) {
  const n = l.reduce((a, x) => a + x.wer.length, 0), pa = l.filter(x => x.st === 'pause').length;
  return n ? `${mehrzahl(n, 'Agent arbeitet', 'Agenten arbeiten')} gerade` : pa ? 'Gerade ist Kaffeepause' : 'Gerade schlafen alle';
}

/* ---------- Seiten ---------- */

SEITEN.zentrale = {
  eng: true, titel: WELT, unter: () => buSumme(buZimmer().map(buLage)),
  render() {
    const l = buZimmer().map(buLage), post = poListe().filter(x => x.neu || !x.antworten.length).slice(0, 4), an = l.filter(o => o.wer.length), rest = l.filter(o => !o.wer.length).sort((a, b) => b.z - a.z);
    return `${weSzene(l)}
      ${block('Post', post.map(x => `<li><a class="r" href="#/projekt/${esc(x.p)}">${figurKlein(buP(x.p), x.neu ? 'pause' : 'post')}<span class="r-t"><b>${esc(x.neu ? `Antwort: ${buP(x.p).t}` : buP(x.p).t)}</b><small class="pr-u">${esc(x.neu ? poText(x.antworten.at(-1).t) : x.t)}</small></span><span class="r-w pr-w">${gross(buVor(x.neu ? x.antworten.at(-1).z : x.z))}</span>${pfeil()}</a></li>`).join(''))}
      ${block('Gerade dran', an.flatMap(o => o.wer.map((w, i) => `<li><a class="r" href="#/projekt/${esc(o.p.id)}">${figurKlein(o.p, 'arbeit', i)}<span class="r-t"><b>${esc(FIGUR[figurArt(o.p)].namen[i] || o.p.t)} · ${esc(o.p.t)}</b><small class="pr-u">${esc(w.t || buAst(w.ast))}</small></span><span class="r-w pr-w gut">${gross(buVor(w.z))}</span>${pfeil()}</a></li>`)).join(''))}
      ${block(an.length ? 'Die anderen' : 'Zuletzt', rest.map(o => `<li><a class="r" href="#/projekt/${esc(o.p.id)}">${figurKlein(o.p, o.st)}<span class="r-t"><b>${esc(o.p.t)}</b><small class="pr-u">${esc(o.text)}</small></span>${o.z ? `<span class="r-w pr-w">${gross(buVor(o.z))}</span>` : ''}${pfeil()}</a></li>`).join(''))}
      <details class="klapp"><summary>Woher weiß die App, wer arbeitet?</summary><p>Von GitHub. Arbeitet ein Claude-Chat an einem Projekt, lädt er seinen Stand in einen eigenen Zweig hoch. Jeder Zweig mit einem Stand aus der letzten Stunde ist ein Agent vor seinem Haus. Was er macht, steht in seiner letzten Notiz.</p><p>Danach geht er ans Feuer, nach zwölf Stunden schläft er. Wer noch nichts hochgeladen hat, ist hier nicht zu sehen. Und wer gerade fertig ist, steht noch bis zu einer Stunde da.</p></details>`;
  },
  nach: () => { weStart(); prHolen(); buHolen(); poHolen(); },
};
const buP = id => prVon(id) || HINOKO;
/* Was die Figur auf der Projektseite sagt */
function buSagt(o) {
  if (o.st === 'post') return 'Dein Auftrag ist da.';
  if (o.st === 'arbeit') return `Bin dran: ${o.text}`;
  if (o.st === 'zu') return 'Mein Repository ist privat. Gib dem Schlüssel der App Zugriff, dann siehst du, was ich mache.';
  if (!o.p.repo) return 'Ich hab noch kein Repository. Trag es unter „Bearbeiten“ ein.';
  return o.z ? `Zuletzt ${relTag(iso(new Date(o.z)))}: ${o.text}` : o.text;
}
function buKopf(p) {
  const o = buLage(p);
  return `<button class="ze-gross" data-akt="stups" aria-label="${esc(p.t)} antippen">${buehne(p, o.st, Math.max(1, o.wer.length), true)}</button><p class="ze-blase">${esc(buSagt(o))}</p>`;
}
/* Streifen auf der Startseite */
function buStreifen() {
  const l = buZimmer().map(buLage), n = poListe().filter(x => x.neu).length;
  return `<a class="ze-str" href="#/zentrale"><span class="ze-koepfe">${l.slice(0, 6).map(o => figurKlein(o.p, o.st)).join('')}</span><span class="ze-str-t"><b>${WELT}</b><small>${n ? mehrzahl(n, 'neue Antwort', 'neue Antworten') : buSumme(l)}</small></span>${pfeil()}</a>`;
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
  const l = [...nach.values()].sort((a, b) => b.z - a.z).slice(0, 6), kennt = new Map((alt?.l || []).filter(x => x.t).map(x => [x.sha, x.t]));
  for (const [i, x] of l.entries()) {   // Text nur für das Neueste und für alle, die gerade arbeiten
    if (kennt.has(x.sha)) x.t = kennt.get(x.sha);
    else if (!i || Date.now() - x.z < STUNDE) try { const c = await buApi(`${repo}/commits/${encodeURIComponent(x.sha)}`); if (c.ok) x.t = (await c.json()).commit.message.replace(/^Merge pull request.*\n+/, '').split('\n')[0].slice(0, 160); } catch { /* dann zeigt die App den Namen des Zweigs */ }
  }
  return { l };
}
async function buHolen() {
  clearTimeout(BU.uhr); BU.uhr = setTimeout(() => { if (['zentrale', 'projekt', 'uebersicht'].includes(S.seite) && !document.hidden) buHolen(); }, 180000);
  if (BU.laeuft) return;
  BU.laeuft = true;
  const vorher = JSON.stringify(BU.daten);
  try {
    BU.daten ??= await kvLies('buero') || {};
    const jetzt = Date.now(), frist = AB.cfg && S.seite === 'zentrale' ? 15e4 : 6e5, dran = [...new Set(buZimmer().map(p => p.repo).filter(Boolean))].filter(r => !(jetzt - (BU.daten[r]?.zeit || 0) < frist));
    if (dran.length && navigator.onLine) {
      await Promise.all(dran.map(async r => { try { BU.daten[r] = { ...await buRepo(r, BU.daten[r]), zeit: jetzt }; } catch { BU.daten[r] = { ...BU.daten[r], zeit: jetzt - frist + 12e4 }; } }));
      await kvSchreib('buero', BU.daten);
    }
  } catch (e) { console.warn('Büro', e?.message); } finally { BU.laeuft = false; }
  if (['zentrale', 'projekt', 'uebersicht'].includes(S.seite) && !beschaeftigt() && (JSON.stringify(BU.daten) !== vorher || S.seite === 'zentrale' && BU.alt !== buSumme(buZimmer().map(buLage)))) { BU.alt = buSumme(buZimmer().map(buLage)); bleib(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && ['zentrale', 'projekt', 'uebersicht'].includes(S.seite)) buHolen(); });
