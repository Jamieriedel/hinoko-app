'use strict';
/* hinoko · Büro: jedes Projekt hat ein Zimmer mit eigenen Agenten.
   Ob dort gearbeitet wird, zeigt GitHub: Wer in der letzten Stunde etwas hochgeladen hat, sitzt am Schreibtisch. Jeder Zweig (Branch) zählt als ein Agent.
   Alle Figuren haben denselben Körper wie Mo, Pi und Blu aus der Friends App, Farbe und Zubehör kommen vom Projekt. */

const BU = { daten: null, laeuft: false, uhr: 0 };
const STUNDE = 36e5;
const HINOKO = { id: 'hinoko', s: 'aktiv', t: 'hinoko', repo: 'Jamieriedel/hinoko-app', ziel: '#/strategie' };

/* ---------- Wer wohnt wo ---------- */

const BU_ART = [
  { k: 'hinoko', test: /hinoko/i, wand: '#4A2412', boden: '#2E1509', namen: ['Funke'], farben: ['#FFFFF9'] },
  { k: 'friends', test: /friends|lange-leitung/i, wand: '#FFC933', boden: '#E9AC12', namen: ['Pi', 'Mo', 'Blu'], farben: ['#2B1840', '#FF7A59', '#6C9BFF'], immer: 3 },
  { k: 'wavr', test: /wavr|jailr/i, wand: '#2A2E36', boden: '#17191D', namen: ['Cue', 'Drop', 'Loop'], farben: ['#E9E8E4', '#C9C7C0', '#F7F6F2'] },
  { k: 'buch', test: /g(ä|ae)stebuch/i, wand: '#F0E5D4', boden: '#CDB99F', namen: ['Rille', 'Nadel', 'Platte'], farben: ['#5A3527', '#A85A1C', '#38211A'] },
  { k: 'dart', test: /\bdarts?\b/i, wand: '#1F5A43', boden: '#123B2B', namen: ['Bull', 'Triple', 'Check'], farben: ['#E0493C', '#F3E7CF', '#C4342A'] },
  { k: 'foto', test: /jamieriedel|foto|lens/i, wand: '#DCE3E0', boden: '#B4BFBB', namen: ['Linse', 'Blende', 'Fokus'], farben: ['#7F9A92', '#5F7A73', '#A3B8B1'] },
];
const BU_FREI = [['#6E5A8C', '#4C3D63', '#E3C7F2'], ['#2F6B7A', '#1E4A55', '#BDE6EE'], ['#8A4B5B', '#5F303D', '#FFC9D3'], ['#6B6F3C', '#494C27', '#E8EBB4']];
function buArt(p) {
  const a = BU_ART.find(x => x.test.test(p.t)) || BU_ART.find(x => p.repo && x.test.test(p.repo.split('/')[1])); if (a) return a;
  const [wand, boden, f] = BU_FREI[[...p.id].reduce((n, c) => n + c.charCodeAt(0), 0) % BU_FREI.length];
  return { k: 'frei', wand, boden, namen: [p.t.slice(0, 1).toUpperCase() + 'ino', 'Zwo', 'Trio'], farben: [f, f, f], buchstabe: p.t.slice(0, 1).toUpperCase() };
}
const buZimmer = () => { const l = projekte().filter(p => prArt(p) === 'aktiv'); return l.some(p => p.repo.toLowerCase() === HINOKO.repo.toLowerCase()) ? l : [HINOKO, ...l]; };

/* ---------- Zustand eines Zimmers ---------- */

const buVor = z => { const m = Math.max(0, Math.round((Date.now() - z) / 6e4)); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : relTag(iso(new Date(z))); };
function buLage(p) {
  const art = buArt(p), d = BU.daten?.[p.repo], c = prLetzte(p), jetzt = Date.now();
  if (!p.repo) return { p, art, st: 'schlaf', wer: [], text: 'Wartet auf sein Repository', z: 0 };
  let l = d?.l || [];
  if (!l.length && c?.z) l = [{ ast: 'main', z: c.z, t: c.t }];
  if (!l.length) return { p, art, st: d?.zu || PR.stand?.[p.repo]?.zu ? 'zu' : 'schlaf', wer: [], text: d?.zu || PR.stand?.[p.repo]?.zu ? 'Tür zu: privates Repository' : c ? c.t : navigator.onLine ? 'Schaut nach …' : 'Offline', z: c ? +tag(c.d) : 0 };
  let wer = l.filter(x => jetzt - x.z < STUNDE);
  if (wer.length > 1) wer = wer.filter(x => !['main', 'master'].includes(x.ast));   // der Hauptzweig ist nur das Ergebnis der anderen
  wer = wer.slice(0, 3);
  return { p, art, st: wer.length ? 'arbeit' : jetzt - l[0].z < 12 * STUNDE ? 'pause' : 'schlaf', wer, text: (wer[0] || l[0]).t || c?.t || buAst(l[0].ast), z: l[0].z };
}
const buAst = a => gross(a.replace(/^claude\//, '').replace(/-[a-z0-9]{5,6}$/, '').replace(/[-_/]+/g, ' '));
const buWort = { arbeit: 'arbeitet', pause: 'macht Pause', schlaf: 'schläft', zu: 'Tür zu' };
function buSumme(l) {
  const n = l.reduce((a, x) => a + x.wer.length, 0), pa = l.filter(x => x.st === 'pause').length;
  return n ? `${mehrzahl(n, 'Agent arbeitet', 'Agenten arbeiten')} gerade` : pa ? 'Gerade ist Kaffeepause' : 'Gerade schlafen alle';
}

/* ---------- Zeichnen ---------- */

const kr = (x, y, r, f, mehr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="none" ${mehr}/>`;
const re = (x, y, w, h, r, f, mehr = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="none" ${mehr}/>`;
const li = (d, f, w = 2.5, mehr = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" ${mehr}/>`;
const scheibe = (x, y, r) => kr(x, y, r, '#14110E') + kr(x, y, r * .8, '#F3E7CF') + kr(x, y, r * .58, '#1C7A4F') + kr(x, y, r * .4, '#F3E7CF') + kr(x, y, r * .18, '#E0493C');
const platte = (x, y, r, f = '#A85A1C') => kr(x, y, r, '#14110E') + li(`M${x - r * .75} ${y}a${r * .75} ${r * .75} 0 0 1 ${r * .75} ${-r * .75}`, 'rgba(255,255,255,.28)', 1) + kr(x, y, r * .38, f) + kr(x, y, r * .09, '#F0E5D4');
/* Was die Figur am Körper trägt. Ursprung ist die Mitte des Kopfs, die Figur ist 56 breit. */
function zubehoer(art, i) {
  switch (art.k) {
    case 'wavr': return li('M-27 2v-4a27 27 0 0154 0v4', '#F0443A', 4.5) + re(-32, -2, 9, 17, 4.5, '#F0443A') + re(23, -2, 9, 17, 4.5, '#F0443A') + [[-9, 9], [-3, 5], [3, 12], [9, 6]].map(([x, h], n) => re(x - 1.7, 31 - h / 2 - 1, 3.4, h + 2, 1.7, '#0B0C0E', `class="bue-pegel" style="animation-delay:${n * .13}s"`)).join('');
    case 'buch': return `<g class="bue-dreh">${platte(0, 30, 12, ['#E0A15F', '#F0E5D4', '#A85A1C'][i])}</g>`;
    case 'dart': return scheibe(0, 30, 11) + li('M13 -21L22 -34', '#D9D3C4', 2.5) + `<path d="M20 -33l1-10 5 3 5 3-8 6z" fill="#FFC933" stroke="none"/>`;
    case 'foto': return li('M-24 12L-10 25M24 12L10 25', '#2B2622', 2.5) + re(-13, 23, 26, 17, 4, '#1F1C19') + re(-5, 19.5, 10, 6, 2, '#1F1C19') + kr(0, 31.5, 6, '#EDE7DF') + kr(0, 31.5, 4, '#3D5A66') + kr(-1.4, 30, 1.3, '#fff');
    case 'hinoko': return `<g transform="rotate(28 0 30)"><ellipse cx="0" cy="30" rx="7.5" ry="10.5" fill="#6B3518" stroke="none"/>${li('M0 20.5c-3.5 4 3.5 7 0 9.5s3.5 6 0 9.5', '#FFFFF9', 1.6)}</g>` + `<g class="bue-flamme"><path d="M0-31c-6-5-4-10 0-16 1 4 6 6 5 11-.4 3-2.500 5-5 5z" fill="#E8503A" stroke="none"/></g>`;
    case 'frei': return `<text x="0" y="37" text-anchor="middle" fill="#1b120b" stroke="none" font-size="20" font-weight="700">${esc(art.buchstabe)}</text>`;
    default: return '';
  }
}
/* Eine Figur: st = arbeit, pause, schlaf oder zu */
function figur(art, i, st, x, y, s = 1) {
  const f = art.farben[i], schlaf = st === 'schlaf', dunkel = ['#2B1840', '#38211A', '#5A3527'].includes(f), augen = schlaf
    ? li('M-15 1q5.500 5 11 0M4 1q5.500 5 11 0', dunkel ? '#FFFFF9' : '#1B120B', 2.4)
    : `<g class="bue-augen">${kr(-9, 0, 7, '#fff')}${kr(9, 0, 7, '#fff')}<g class="bue-blick">${kr(-7, 1, 3.7, '#1E1230')}${kr(11, 1, 3.7, '#1E1230')}</g></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="bue-fig ${st}" style="animation-delay:-${(i * .7).toFixed(1)}s"><path d="M-28 110V0a28 28 0 0156 0v110z" transform="translate(0 2)" fill="${f}" stroke="none"/>${augen}${zubehoer(art, i)}</g></g>`;
}
function deko(k) {
  switch (k) {
    case 'hinoko': return li('M134 46h52', '#8A4B2A', 4) + [['#5B83BB', 137], ['#EFADAF', 149], ['#E8A36E', 161], ['#C1623F', 173]].map(([f, x]) => re(x, 26, 10, 18, 2, f) + re(x + 2, 32, 6, 5, 1, '#FFFFF9')).join('');
    case 'friends': return re(136, 16, 48, 34, 5, '#fff') + [0, 1, 2, 3, 4].map(n => re(141 + n * 8, 22, 5.5, 23, 2, n === 3 ? '#FF7A59' : '#E6DDF2')).join('');
    case 'wavr': return re(128, 18, 60, 30, 5, '#0B0C0E') + [6, 14, 9, 20, 12, 22, 8, 16, 5].map((h, n) => re(134 + n * 5.6, 33 - h / 2, 3, h, 1.5, n < 5 ? '#4CD07D' : '#5a5d66')).join('');
    case 'buch': return re(138, 12, 42, 48, 2, '#FAF3E8') + platte(159, 33, 15) + li('M149 54h20', '#6B5243', 2);
    case 'dart': return scheibe(158, 34, 20) + li('M163 30l13-9', '#D9D3C4', 2.5) + kr(177, 20, 3, '#FFC933');
    case 'foto': return re(130, 14, 26, 34, 2, '#1F1C19') + re(133, 17, 20, 28, 1, '#E8C9A8') + kr(143, 28, 4, '#FBFAF7') + li('M133 42l7-8 5 5 3-3 5 6', '#7F9A92', 2.5) + re(162, 20, 24, 20, 2, '#1F1C19') + re(165, 23, 18, 14, 1, '#A9C4D6');
    default: return re(140, 18, 42, 30, 4, 'rgba(255,255,255,.22)') + li('M147 28h28M147 36h18', 'rgba(255,255,255,.55)', 3);
  }
}
function zimmer(o) {
  const { art, st, wer } = o, n = Math.max(art.immer || 1, Math.min(wer.length, art.farben.length)), h = new Date().getHours(), tagHell = h >= 7 && h < 18;
  const plaetze = n === 1 ? [[88, 69, 1]] : n === 2 ? [[66, 78, .86], [128, 78, .86]] : [[50, 84, .78], [100, 74, .9], [150, 84, .78]];
  const mitte = art.immer === 3 ? [1, 0, 2] : [0, 1, 2], arbeitet = i => mitte.indexOf(i) < wer.length;   // bei den dreien setzt sich Mo zuerst hin
  const jeder = i => st === 'arbeit' ? arbeitet(i) ? 'arbeit' : 'pause' : st;
  return `<svg class="bue-svg" viewBox="0 0 200 150" preserveAspectRatio="xMidYMax slice" width="200" height="150" aria-hidden="true">
    ${re(0, 0, 200, 150, 0, art.wand)}${re(0, 122, 200, 28, 0, art.boden)}
    ${re(14, 14, 40, 34, 4, tagHell ? '#BFE0F2' : '#141B3A')}${tagHell ? kr(43, 24, 5, '#FFE08A') : kr(42, 25, 5, '#F6EFD2') + kr(22, 22, 1, '#fff') + kr(29, 35, 1, '#fff') + kr(24, 41, .8, '#fff')}${li('M34 14v34M14 31h40', '#FFFFF9', 2.5)}<rect x="14" y="14" width="40" height="34" rx="4" fill="none" stroke="#FFFFF9" stroke-width="3"/>
    ${deko(art.k)}
    ${plaetze.map(([x, y, s], i) => figur(art, i, jeder(i), x, y, s)).join('')}
    ${re(30, 124, 7, 26, 0, '#6E4526')}${re(163, 124, 7, 26, 0, '#6E4526')}${re(14, 116, 172, 10, 4, '#A06A3C')}
    ${plaetze.map(([x, , s], i) => jeder(i) === 'arbeit' ? re(x - 21, 112, 42, 5, 2, '#1F1C19') + `<g class="bue-hand">${kr(x - 9, 111, 5 * s, art.farben[i])}</g><g class="bue-hand zwei">${kr(x + 9, 111, 5 * s, art.farben[i])}</g>` : '').join('')}
    ${st === 'pause' && n === 1 ? `<g class="bue-dampf">${li('M140 96q-4-5 0-9t0-9M147 96q-4-5 0-9t0-9', 'rgba(255,255,255,.75)', 2)}</g>` + re(135, 101, 17, 15, 4, '#FFFFF9') + li('M152 105q7 0 6 4t-6 4', '#FFFFF9', 2.5) + kr(143.5, 108.500, 2.5, '#E8503A') : ''}
    ${st === 'schlaf' ? re(0, 0, 200, 150, 0, '#0B0820', 'opacity=".5"') + `<g class="bue-zzz" fill="#FFFFF9" stroke="none" font-weight="700"><text x="${n === 1 ? 119 : 124}" y="66" font-size="12">z</text><text x="${n === 1 ? 115 : 117}" y="51" font-size="15">z</text><text x="${n === 1 ? 118 : 118}" y="33" font-size="19">z</text></g>` : ''}
    ${st === 'zu' ? [0, 1, 2, 3, 4, 5].map(i => re(0, i * 11, 200, 9.500, 0, '#C9B79C')).join('') : ''}
  </svg>`;
}
const kopfBild = (art, i, st) => `<svg class="bue-kopf" viewBox="-36 -48 72 98" width="36" height="49" aria-hidden="true">${figur(art, i, st, 0, 0)}</svg>`;

/* ---------- Seiten ---------- */

SEITEN.buero = {
  eng: true, titel: 'Büro', unter: () => buSumme(buZimmer().map(buLage)),
  render() {
    const l = buZimmer().map(buLage), reihe = [...l].sort((a, b) => b.wer.length - a.wer.length || b.z - a.z), ziel = p => p.ziel || `#/projekt/${esc(p.id)}`;
    const zeile = o => {
      const { art, p } = o, mitte = art.immer === 3 ? [1, 0, 2] : [0, 1, 2];
      if (!o.wer.length) return `<li><a class="r" href="${ziel(p)}">${kopfBild(art, mitte[0], o.st)}<span class="r-t"><b>${esc(p.t)}</b><small class="pr-u">${esc(o.text)}</small></span>${o.z ? `<span class="r-w pr-w">${gross(buVor(o.z))}</span>` : ''}${pfeil()}</a></li>`;
      return o.wer.map((w, i) => `<li><a class="r" href="${ziel(p)}">${kopfBild(art, mitte[i], 'arbeit')}<span class="r-t"><b>${art.namen[mitte[i]] || ''} · ${esc(p.t)}</b><small class="pr-u">${esc(w.t || buAst(w.ast))}</small></span><span class="r-w pr-w gut">${gross(buVor(w.z))}</span>${pfeil()}</a></li>`).join('');
    };
    const an = reihe.filter(o => o.wer.length), rest = reihe.filter(o => !o.wer.length);
    return `<div class="bue-haus">${l.map(o => { const namen = o.art.immer ? o.art.namen.join(', ').replace(/, ([^,]+)$/, ' und $1') : o.art.namen[0], wer = o.wer.length > 1 && !o.art.immer ? `${o.wer.length} arbeiten` : o.st === 'arbeit' && o.art.immer ? `${mehrzahl(o.wer.length, 'arbeitet', 'arbeiten')}` : buWort[o.st];
      return `<a class="bue-z ${o.st}" href="${ziel(o.p)}">${zimmer(o)}<span class="bue-t"><b>${esc(o.p.t)}</b><small><i></i><span>${o.art.immer && o.st === 'schlaf' ? 'schlafen' : o.art.immer && o.st === 'pause' ? 'machen Pause' : wer}</span></small></span><span class="nur-vor">${esc(namen)}</span></a>`; }).join('')}</div>
      ${block('Gerade dran', an.map(zeile).join(''))}
      ${block(an.length ? 'Alle anderen' : 'Zuletzt', rest.map(zeile).join(''))}
      <p class="ruhig">Am Schreibtisch sitzt, wer in der letzten Stunde etwas auf GitHub hochgeladen hat. Danach ist Kaffeepause, nach zwölf Stunden wird geschlafen.</p>`;
  },
  nach: () => { prHolen(); buHolen(); },
};
/* Streifen auf der Startseite */
function buStreifen() {
  const l = buZimmer().map(buLage);
  return `<a class="bue-str" href="#/buero"><span class="bue-koepfe">${l.slice(0, 7).map(o => kopfBild(o.art, o.art.immer === 3 ? 1 : 0, o.st)).join('')}</span><span class="bue-str-t"><b>Büro</b><small>${buSumme(l)}</small></span>${pfeil()}</a>`;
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
  clearTimeout(BU.uhr); BU.uhr = setTimeout(() => { if (['buero', 'uebersicht'].includes(S.seite) && !document.hidden) buHolen(); }, 180000);
  if (BU.laeuft) return;
  BU.laeuft = true;
  const vorher = JSON.stringify(BU.daten);
  try {
    BU.daten ??= await kvLies('buero') || {};
    const jetzt = Date.now(), frist = AB.cfg && S.seite === 'buero' ? 15e4 : 6e5, dran = [...new Set(buZimmer().map(p => p.repo).filter(Boolean))].filter(r => !(jetzt - (BU.daten[r]?.zeit || 0) < frist));
    if (dran.length && navigator.onLine) {
      await Promise.all(dran.map(async r => { try { BU.daten[r] = { ...await buRepo(r, BU.daten[r]), zeit: jetzt }; } catch { BU.daten[r] = { ...BU.daten[r], zeit: jetzt - frist + 12e4 }; } }));
      await kvSchreib('buero', BU.daten);
    }
  } catch (e) { console.warn('Büro', e?.message); } finally { BU.laeuft = false; }
  if (['buero', 'uebersicht'].includes(S.seite) && !beschaeftigt() && (JSON.stringify(BU.daten) !== vorher || S.seite === 'buero' && BU.alt !== buSumme(buZimmer().map(buLage)))) { BU.alt = buSumme(buZimmer().map(buLage)); bleib(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && ['buero', 'uebersicht'].includes(S.seite)) buHolen(); });
