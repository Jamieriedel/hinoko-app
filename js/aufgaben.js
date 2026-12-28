'use strict';
/* Zentrale · Aufgaben, Startseite „Heute“ und „Planung“.
   Grundlage ist strategie.json aus dem privaten Repository, eigene Änderungen liegen in S.einstellungen.strategie und überdecken sie je Eintrag. */

const stEigen = () => { const e = S.einstellungen.strategie ??= {}; for (const k of ['aufgaben', 'vorhaben', 'projekte', 'weg', 'checks']) e[k] ??= []; e.modell ??= {}; return e; };
function stListe(art) {
  const e = stEigen(), grund = S.strategie?.[art] || [], eigen = new Map(e[art].map(x => [x.id, x])), aus = [];
  for (const x of grund) if (!e.weg.includes(x.id)) aus.push(eigen.get(x.id) || x);
  const nur = e[art].filter(x => !grund.some(g => g.id === x.id));
  return art === 'aufgaben' ? [...nur.reverse(), ...aus] : [...aus, ...nur];   // eigene Aufgaben zuerst, die neueste oben
}
function stSetz(art, x) { const l = stEigen()[art], i = l.findIndex(y => y.id === x.id); if (i >= 0) l[i] = x; else l.push(x); }
function stWeg(art, id) { const e = stEigen(); e[art] = e[art].filter(x => x.id !== id); if (S.strategie?.[art]?.some(x => x.id === id)) e.weg.push(id); }
const stSpeichern = t => { speichereEinstellungen(); bleib(); if (t) toast(t); };

const aufgaben = () => stListe('aufgaben');
const offeneAufgaben = () => aufgaben().filter(x => !x.f);
const vorhaben = () => stListe('vorhaben');
const fokus = () => vorhaben().filter(x => x.s === 'fokus');
const wannKurz = d => { const n = abstand(d); return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n === -1 ? 'Gestern' : Math.abs(n) < 300 ? fmtTag.format(tag(d)) : fmtVoll(d); };

/* ---------- Zeilen: überall dieselbe Form ---------- */

const pfeil = () => `<svg class="r-pf" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON.rechts}"/></svg>`;
/* Eine Zeile, die irgendwohin führt */
const wegZeile = ({ ziel, akt, t, u = '', w = '', heiss }) => `<li><${ziel ? `a href="${ziel}"` : `button data-akt="${akt}"`} class="r"><span class="r-t"><b>${esc(t)}</b>${u ? `<small class="${heiss ? 'warn' : ''}">${esc(u)}</small>` : ''}</span>${w === '' ? '' : `<span class="r-w">${esc(w)}</span>`}${pfeil()}</${ziel ? 'a' : 'button'}></li>`;
function aufZeile(x, ohneVorhaben) {
  const v = !ohneVorhaben && (vorhaben().find(y => y.id === x.v) || prVon(x.v)), spaet = !x.f && x.d && x.d < heute();
  return `<li class="r ${x.f ? 'aus' : ''}"><button class="kreis" data-akt="aufAb" data-id="${x.id}" role="checkbox" aria-checked="${!!x.f}" aria-label="${esc(x.t)} erledigt"></button>
    <button class="r-t" data-akt="aufAuf" data-id="${x.id}"><b>${esc(x.t)}</b>${v || x.n ? `<small>${esc(v ? v.t : x.n)}</small>` : ''}</button>${x.d ? `<span class="r-w ${spaet ? 'warn' : ''}">${wannKurz(x.f || x.d)}</span>` : ''}</li>`;
}
function postZeile(v) {
  const st = stand(v), f = fehlt(v).filter(x => x !== 'Termin'), text = st === 'gepostet' ? 'Gepostet' : f.length ? `Fehlt: ${f.join(', ')}` : st === 'bereit' ? 'Bereit' : st === 'faellig' ? 'Jetzt posten' : 'Noch freigeben';
  return `<li class="r">${bild(v, 'r-b')}<button class="r-t" data-akt="auf" data-id="${v.id}"><b>${esc(v.titel)}</b><small>${esc(v.art)} · ${esc(text)}</small></button>${v.plan.datum ? `<span class="r-w ${st === 'faellig' ? 'warn' : ''}">${wannKurz(v.plan.datum)}</span>` : ''}</li>`;
}
const block = (titel, inhalt, rechts = '') => inhalt ? `<section class="bl">${titel ? `<div class="bl-k"><h2>${titel}</h2>${rechts}</div>` : ''}<ul class="rl">${inhalt}</ul></section>` : '';

/* ---------- Aufgaben anlegen und ändern ---------- */

/* „Etiketten bestellen morgen“ oder „… 12.01.“: Steht am Ende ein Tag, wird er zum Termin */
function leseTermin(t) {
  const m = t.match(/^(.+?)\s+(?:am |bis |ab )?(heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?)$/i);
  if (!m) return { t };
  const h = new Date(), w = m[2].toLowerCase(), i = ['heute', 'morgen', 'übermorgen'].indexOf(w); let d;
  if (i >= 0) d = plusTage(h, i);
  else if (m[3]) { d = new Date(m[5] ? Number(m[5].length === 2 ? '20' + m[5] : m[5]) : h.getFullYear(), m[4] - 1, Number(m[3])); if (d.getDate() !== Number(m[3])) return { t }; if (!m[5] && iso(d) < heute()) d = new Date(d.getFullYear() + 1, m[4] - 1, Number(m[3])); }
  else d = plusTage(h, (['montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag', 'sonntag'].indexOf(w) - wtag(h) + 7) % 7 || 7);
  return { t: m[1], d: iso(d) };
}
const schnellFeld = (v = '') => `<form class="neu" data-v="${v}"><button class="kreis plus" aria-label="Aufgabe anlegen">${icon('plus')}</button><input type="text" maxlength="140" placeholder="Neue Aufgabe" aria-label="Neue Aufgabe" autocomplete="off" enterkeyhint="done"></form>`;
document.addEventListener('submit', e => {
  const f = e.target.closest('form.neu'); if (!f) return;
  e.preventDefault();
  const z = $('input', f), t = z.value.trim(); if (!t) { z.focus(); return; }
  const id = neueId(), vorher = S.seite === 'uebersicht' && !feierabend() ? prioListe().map(x => x.id) : null;
  stSetz('aufgaben', { id, ...leseTermin(t), ...(f.dataset.v ? { v: f.dataset.v } : {}) }); z.value = '';
  if (vorher) prioFest([...vorher, id]);   // auf der Startseite landet Neues in der Prioliste
  if (feierabend()) return stSpeichern('Notiert. Morgen ist es da.');
  stSpeichern(); $('form.neu input')?.focus({ preventScroll: true });
});
AKT.aufAb = z => {
  const x = aufgaben().find(y => y.id === z.dataset.id); if (!x) return;
  const { f, ...rest } = x; stSetz('aufgaben', f ? rest : { ...x, f: heute() });
  if (f) return stSpeichern('Wieder offen.');
  z.setAttribute('aria-checked', 'true'); speichereEinstellungen(); setTimeout(() => { if (!$('#dlg').open && !S.offen) bleib(); }, 420);
};
async function aufForm(x, vor = {}) {
  const prio = prioListe().map(z => z.id), aufPrio = x ? prio.includes(x.id) : S.seite === 'uebersicht';
  const y = x || vor, l = vorhaben().filter(v => v.s !== 'fertig' || v.id === y.v), pr = projekte().filter(p => prArt(p) !== 'fertig' || p.id === y.v), wahl = z => z.map(v => `<option value="${v.id}" ${v.id === y.v ? 'selected' : ''}>${esc(v.t)}</option>`).join('');
  const ok = await dialog(`<form method="dialog"><h2>${x ? 'Aufgabe' : 'Neue Aufgabe'}</h2>
    <label class="m-feld">Was ist zu tun?<input type="text" id="uT" maxlength="140" value="${esc(y.t || '')}" autocomplete="off" required></label>
    <div class="m-zwei"><label class="m-feld">Bis wann<input type="date" id="uD" value="${y.d || ''}"></label>
    <label class="m-feld">Gehört zu<select id="uV"><option value="">Nichts davon</option>${l.length ? `<optgroup label="Vorhaben">${wahl(l)}</optgroup>` : ''}${pr.length ? `<optgroup label="Projekte">${wahl(pr)}</optgroup>` : ''}</select></label></div>
    <label class="m-feld">Notiz<textarea id="uN" rows="2">${esc(y.n || '')}</textarea></label>
    <label class="schalter"><input type="checkbox" id="uP" ${aufPrio ? 'checked' : ''}>Auf der Prioliste</label>
    <div class="reihe ende">${x ? '<button class="knopf rot" value="weg" formnovalidate>Löschen</button>' : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') { stWeg('aufgaben', x.id); return stSpeichern('Gelöscht.'); }
  const t = $('#uT')?.value.trim(); if (ok !== 'ja' || !t) return;
  const neu = { ...(x || { id: neueId() }), t, d: $('#uD').value, v: $('#uV').value, n: $('#uN').value.trim() };
  for (const k of ['d', 'v', 'n']) if (!neu[k]) delete neu[k];
  const soll = $('#uP').checked; stSetz('aufgaben', neu); if (soll !== prio.includes(neu.id)) prioFest(soll ? [...prio, neu.id] : prio.filter(i => i !== neu.id));
  stSpeichern(x ? '' : 'Aufgabe angelegt.');
}
AKT.aufNeu = () => aufForm(null, ['vorhaben', 'projekt'].includes(S.seite) ? { v: S.param } : {});
AKT.aufAuf = z => { const x = aufgaben().find(y => y.id === z.dataset.id); if (x) aufForm(x); };

/* ================= Heute ================= */

/* Die Prioliste: Jamies eigene Reihenfolge (strategie.prio, nur Kennungen). Solange nichts sortiert ist, schlägt die App vor:
   was in den nächsten sieben Tagen ansteht, dann je Vorhaben im Fokus die erste offene Aufgabe. Heute Fälliges kommt immer dazu. */
function prioListe() {
  const offen = offeneAufgaben(), eigen = (stEigen().prio || []).map(id => offen.find(x => x.id === id)).filter(Boolean), nachTag = (a, b) => a.d.localeCompare(b.d);
  if (eigen.length) return [...eigen, ...offen.filter(x => x.d && x.d <= heute() && !eigen.includes(x)).sort(nachTag)];
  const in7 = iso(plusTage(new Date(), 7)), l = offen.filter(x => x.d && x.d <= in7).sort(nachTag);
  for (const v of fokus()) { const x = offen.find(y => y.v === v.id && !y.d); if (x && !l.includes(x)) l.push(x); }
  return l.slice(0, 5);
}
const prioFest = ids => { stEigen().prio = [...new Set(ids)]; };
const prioZeile = x => aufZeile(x).replace('<li class="r ', `<li data-z="${esc(x.id)}" class="r `).replace(/<\/li>$/, `${griff(x.t)}</li>`);
ZIEH.prio = ids => { prioFest(ids); stSpeichern(); };
/* Woran die App erinnert: Beiträge der nächsten Tage, Rechnungen, Monatscheck */
function erinnerungen() {
  const in3 = iso(plusTage(new Date(), 3)), letzte = fiListe('ausgaben')[0]?.d;
  const l = offeneMitTermin().filter(v => v.plan.datum <= in3 && !(stand(v) === 'bereit' && v.plan.datum > heute())).sort((a, b) => a.plan.datum.localeCompare(b.plan.datum)).map(postZeile);
  if (offeneBelege().length) l.push(wegZeile({ ziel: '#/buchungen', t: `${mehrzahl(offeneBelege().length, 'Rechnung', 'Rechnungen')} zuordnen`, u: 'Finanzen' }));
  if (letzte && abstand(letzte) < -40) l.push(wegZeile({ ziel: '#/buchungen', t: 'Ausgaben nachtragen', u: `Seit dem ${fmtVoll(letzte)} fehlt alles` }));
  if (igProblem()) l.push(wegZeile({ akt: 'igEin', t: 'Instagram neu verbinden', u: igProblem() }));
  if (checkFaellig()) l.push(wegZeile({ ziel: '#/check', t: `${mLang(checkFaellig()).split(' ')[0]} abschließen`, u: 'Monatscheck, etwa 10 Minuten' }));
  return l.join('');
}
const ergebnisJahr = j => cent(buchungen().filter(x => x.d.startsWith(j)).reduce((a, x) => a + (x.art === 'ein' ? 1 : -1) * wert(x), 0));
const schnittText = () => { const b = beutelSchnitt(); return Number.isInteger(b) ? String(b) : komma(b); };
function hLage() {
  const aus = [], j = heute().slice(0, 4);
  if (buchungen().length) aus.push(wegZeile({ ziel: '#/finanzen', t: `Ergebnis ${j}`, w: plusMinus(ergebnisJahr(j)) }));
  if (S.shop) { const m = shopMonate().pop(); aus.push(wegZeile({ ziel: '#/zahlen', t: `Umsatz im ${mLang(m.m).split(' ')[0]}`, w: eur(m.umsatz || 0) })); }
  if (alleBeitraege().some(hatGepostet)) aus.push(wegZeile({ ziel: '#/auswertung', t: 'Beiträge in 28 Tagen', w: in28().length }));
  return aus.join('');
}
SEITEN.uebersicht = {
  eng: true, kurz: 'Heute',
  get titel() { return `${feierabend() ? 'Feierabend' : gruss()}${MARKE.vorname ? ', ' + MARKE.vorname : ''}`; },
  unter: () => `<span class="nur-schmal">Agentenzentrale · </span>${fmtLang.format(new Date())}`,
  rechts: () => `<a class="rund nur-schmal" href="#/einstellungen" aria-label="Einstellungen">${icon('einstellungen')}</a>`,
  render() {
    if (feierabend()) return feierSeite();
    const z = navDa('ziele') && naechstesZiel(), l = prioListe();
    /* Reihenfolge nach Jamies Wunsch: Projekte, Prioliste, Training. Alles andere kommt danach. */
    return `<div class="h2"><div class="h-z">${block('Projekte', `<li>${weReihe()}</li>`, '<a class="sh-link" href="#/projekte">Alle</a>')}
      <section class="bl"><div class="bl-k"><h2>Prioliste</h2><a class="sh-link" href="#/planung">Alle Aufgaben</a></div><ul class="rl" data-zieh="prio">${l.map(prioZeile).join('') || '<li class="r-leer">Nichts offen. Schön.</li>'}</ul>${schnellFeld()}</section></div>
      <div class="h-p">${trHeute()}${balWoche()}<button class="knopf leise breit ba-f" data-akt="feierAn">Feierabend machen</button></div>
      <div class="h-s">${block('Erinnerungen', erinnerungen())}${block('Stand', (z ? wegZeile({ ziel: '#/strategie', t: `Ziel bis Ende ${mLang(z.bis)}`, u: checkFokus() || '', w: `${schnittText()} von ${z.beutel} Beuteln` }) : '') + hLage())}</div></div>`;
  },
  nach: () => { if (feierabend()) return; prHolen(); buHolen(); poHolen(); },
};

/* ================= Planung ================= */

const PL = { art: 'alles', mehr: new Set() };
function plGruppen() {
  const h = heute(), so = iso(plusTage(montag(new Date()), 6)), so2 = iso(plusTage(montag(new Date()), 13)), g = { spaet: [], heute: [], woche: [], naechste: [], spaeter: [], ohne: [] };
  const wohin = d => !d ? 'ohne' : d < h ? 'spaet' : d === h ? 'heute' : d <= so ? 'woche' : d <= so2 ? 'naechste' : 'spaeter';
  const wartet = new Set([...vorhaben().filter(v => v.s === 'spaeter'), ...projekte().filter(p => prArt(p) === 'pause')].map(v => v.id));   // was zu „Später“ oder einem pausierten Projekt gehört, steht nur dort
  if (PL.art !== 'posts') for (const x of offeneAufgaben()) if (x.d || !wartet.has(x.v)) g[wohin(x.d)].push([x.d || '', aufZeile(x)]);
  if (PL.art !== 'aufgaben') { for (const v of offeneMitTermin()) g[wohin(v.plan.datum)].push([v.plan.datum, postZeile(v)]); for (const v of ideen()) g.ohne.push(['', postZeile(v)]); }
  for (const k of Object.keys(g)) if (k !== 'ohne') g[k].sort((a, b) => a[0].localeCompare(b[0]));
  return g;
}
SEITEN.planung = {
  eng: true, titel: 'Planung',
  rechts: () => `<a class="rund" href="#/kalender" aria-label="Kalender" title="Kalender">${icon('kalender')}</a>`,
  render() {
    const g = plGruppen(), frei = freieTage().length, fertig = aufgaben().filter(x => x.f).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 30);
    const teil = (k, t) => { const n = k === 'ohne' ? 6 : 12, l = g[k], alle = PL.mehr.has(k); return l.length ? block(t, l.slice(0, alle ? 999 : n).map(x => x[1]).join('')) + (l.length > n && !alle ? `<button class="sh-link mehr" data-akt="plMehr" data-k="${k}">${l.length - n} weitere</button>` : '') : ''; };
    const l = [['spaet', 'Überfällig'], ['heute', 'Heute'], ['woche', 'Diese Woche'], ['naechste', 'Nächste Woche'], ['spaeter', 'Später'], ['ohne', 'Ohne Termin']].map(([k, t]) => teil(k, t)).join('');
    return `<div class="wahl" role="group" aria-label="Anzeigen">${[['alles', 'Alles'], ['aufgaben', 'Aufgaben'], ['posts', 'Beiträge']].map(([k, t]) => `<button class="${PL.art === k ? 'an' : ''}" aria-pressed="${PL.art === k}" data-akt="plArt" data-k="${k}">${t}</button>`).join('')}</div>
      ${PL.art === 'posts' ? '<button class="knopf leise breit" data-akt="neu">Neuer Beitrag</button>' : schnellFeld()}
      ${PL.art !== 'aufgaben' && S.eingang.length ? block('Vorschläge', S.eingang.slice(0, 6).map(x => `<li><button class="r vs" data-akt="eingang" data-id="${esc(x.id)}"><span class="r-t"><b>${esc(x.titel)}</b><small>${esc([x.art, SAEULEN[x.saeule]].filter(Boolean).join(' · '))}</small></span>${pfeil()}</button></li>`).join('')) : ''}
      ${l || '<div class="leer"><b>Nichts geplant</b><p>Schreib oben hinein, was ansteht. „Etiketten bestellen 12.01.“ setzt den Termin gleich mit.</p></div>'}
      ${PL.art !== 'posts' && fertig.length ? `<details class="klapp"><summary>Erledigt</summary><ul class="rl">${fertig.map(x => aufZeile(x)).join('')}</ul></details>` : ''}
      ${PL.art === 'aufgaben' ? '' : block('Instagram', wegZeile({ ziel: '#/kalender', t: 'Kalender', u: frei ? `${mehrzahl(frei, 'freier Sendetag', 'freie Sendetage')} in zwei Wochen` : 'Zwei Wochen sind voll' }) + wegZeile({ ziel: '#/beitraege', t: 'Alle Beiträge', w: S.videos.length || '' }) + wegZeile({ ziel: '#/raster', t: 'Profilvorschau' }))}`;
  },
};
AKT.plArt = z => { PL.art = z.dataset.k; bleib(); };
AKT.plMehr = z => { PL.mehr.add(z.dataset.k); bleib(); };
