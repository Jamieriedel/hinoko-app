'use strict';
/* Zentrale · Projekte: alles, woran gerade gearbeitet wird, auch neben hinoko.
   Startwerte stehen unter „projekte“ in strategie.json, eigene Änderungen liegen wie bei den Vorhaben in S.einstellungen.strategie.
   Liegt ein Projekt auf GitHub, holt die App die letzten Änderungen von dort. Sie werden nur auf dem Gerät gemerkt. */

const projekte = () => stListe('projekte');
const prVon = id => id === 'hinoko' ? HINOKO : projekte().find(p => p.id === id);
const PR = { stand: null, laeuft: false };
const PR_STAND = { aktiv: 'Aktiv', pause: 'Pausiert', fertig: 'Fertig' };
const prArt = p => PR_STAND[p.s] ? p.s : 'aktiv';
const prLink = u => /^https?:\/\//i.test(u || '') ? u : '';
/* Teilen sich zwei Projekte ein Repository, hat eines einen Ordner („pfad“). Was darin passiert, zählt nur dort, alles andere beim Nachbarn. */
const prKey = p => p.repo + (p.pfad ? ':' + p.pfad : '');
const prNachbarn = p => p.pfad || !p.repo ? [] : projekte().filter(q => q.pfad && q.repo === p.repo);
const prStand = p => { const s = PR.stand?.[prKey(p)]; if (!s?.l) return s; const fremd = new Set(prNachbarn(p).flatMap(q => (PR.stand[prKey(q)]?.l || []).map(x => x.s))); return { ...s, l: s.l.filter(x => !x.s || !fremd.has(x.s)).slice(0, 5) }; };
const prLetzte = p => prStand(p)?.l?.[0];
/* Zuletzt bearbeitete zuerst, danach die ohne GitHub in ihrer Reihenfolge */
const prListe = s => projekte().filter(p => prArt(p) === s).map((p, i) => [p, i]).sort((a, b) => (prLetzte(b[0])?.d || '').localeCompare(prLetzte(a[0])?.d || '') || a[1] - b[1]).map(x => x[0]);

function prZeile(p) {
  const l = prLetzte(p), x = vhAufgaben(p.id).filter(y => !y.f), n = x.find(y => y.d && y.d <= heute()) || x[0];
  const u = n ? `Als Nächstes: ${n.t}` : l ? l.t : p.w || 'Noch keine Aufgaben';
  return `<li><a class="r" href="#/projekt/${esc(p.id)}"><span class="r-t"><b>${esc(p.t)}</b><small class="pr-u">${esc(u)}</small></span>${l ? `<span class="r-w pr-w">${gross(relTag(l.d))}</span>` : ''}${pfeil()}</a></li>`;
}
SEITEN.projekte = {
  eng: true, titel: 'Projekte',
  unter: () => `${mehrzahl(prListe('aktiv').length, 'aktives Projekt', 'aktive Projekte')}`,
  render() {
    const a = prListe('aktiv'), klapp = (s, t) => { const l = prListe(s); return l.length ? `<details class="klapp"><summary>${t} (${l.length})</summary><ul class="rl">${l.map(prZeile).join('')}</ul></details>` : ''; };
    return `${block('Aktiv', a.map(prZeile).join('') || '<li class="r-leer">Gerade ist nichts aktiv.</li>', '<button class="sh-link" data-akt="prNeu">Neu</button>')}${klapp('pause', 'Pausiert')}${klapp('fertig', 'Fertig')}
      <details class="klapp"><summary>Woher weiß die App, wer arbeitet?</summary><p>Von GitHub. Arbeitet ein Claude-Chat an einem Projekt, lädt er seinen Stand in einen eigenen Zweig hoch. Jeder Zweig mit einem Stand aus der letzten Stunde ist ein Agent, und das Projekt steht im Licht. Nach zwölf Stunden ohne neuen Stand schläft es.</p><p>Wer noch nichts hochgeladen hat, zählt nicht mit. Und wer gerade fertig ist, zählt noch bis zu einer Stunde.</p></details>`;
  },
  nach: () => { prHolen(); },
};

/* ---------- Finanzen eines Projekts: eingenommen, ausgegeben, was übrig bleibt ---------- */

const prSumme = id => { const l = prBuchungen(id), s = a => cent(l.filter(x => x.art === a).reduce((n, x) => n + wert(x), 0)), ein = s('ein'), aus = s('aus'); return { l, ein, aus, erg: cent(ein - aus) }; };
const PF = { mehr: '' };
const geldZeile = x => `<li class="r">${x.shop ? '<span class="r-t">' : `<button class="r-t" data-akt="fiAendern" data-id="${esc(x.id)}">`}<b>${esc(buName(x))}</b><small>${wannKurz(x.d)}${x.dauer ? ' · läuft weiter' : ''}</small>${x.shop ? '</span>' : '</button>'}${x.beleg ? `<button class="bu-b da" data-akt="belegAuf" data-p="${esc(x.beleg)}" aria-label="Rechnung ansehen">${icon('klammer')}</button>` : ''}<span class="r-w ${x.art === 'ein' ? 'gut' : ''}">${x.art === 'ein' && x.b >= 0 ? '+' : '−'}${eur2(Math.abs(wert(x)))}</span></li>`;
function prGeld(p) {
  const { l, ein, aus, erg } = prSumme(p.id), alle = PF.mehr === p.id, hin = p.id === 'hinoko';
  return `<section class="bl gd"><div class="bl-k"><h2>Finanzen</h2>${hin ? '<a class="sh-link" href="#/finanzen">Alles</a>' : l.length ? '<button class="sh-link" data-akt="prCsv">Als Tabelle</button>' : ''}</div>
    ${l.length ? `<div class="gd-s"><div><small>Eingenommen</small><b>${eur2(ein)}</b></div><div><small>Ausgegeben</small><b>${eur2(aus)}</b></div><div><small>Übrig</small><b class="${erg < 0 ? 'warn' : 'gut'}">${erg < 0 ? '−' : ''}${eur2(Math.abs(erg))}</b></div></div>` : '<p class="ruhig gd-l">Trag ein, was das Projekt kostet und einbringt. Monatliche Kosten laufen von selbst weiter.</p>'}
    <div class="reihe gd-k"><button class="knopf leise" data-akt="fiNeu">Ausgabe</button><button class="knopf leise" data-akt="fiNeuEin">Einnahme</button><label class="knopf leise">Rechnung<input type="file" accept="application/pdf,image/*" multiple data-wechsel="belegeLesen"></label></div>
    ${l.length ? `<ul class="rl">${l.slice(0, alle ? 500 : 4).map(geldZeile).join('')}</ul>${l.length > 4 && !hin && !alle ? `<button class="sh-link" data-akt="prGeldMehr">Alle ${l.length} zeigen</button>` : ''}` : ''}</section>`;
}
AKT.prGeldMehr = () => { PF.mehr = S.param; bleib(); };
AKT.prCsv = () => { const p = prVon(S.param); if (p) gibBlobs([[projektCsv(p), `${saubererName(p.t)}-Finanzen-${heute()}.csv`]]); };
const projektCsv = p => alsCsv([['Datum', 'Art', 'Beschreibung', 'Kategorie', 'Betrag', 'Rechnung'], ...[...prBuchungen(p.id)].reverse().map(x => [fmtVoll(x.d), x.art === 'ein' ? 'Einnahme' : 'Ausgabe', buName(x), x.k || '', komma(x.art === 'ein' ? x.b : -wert(x), 2), x.beleg ? 'ja' : ''])]);

SEITEN.projekt = {
  eng: true, get titel() { return prVon(S.param)?.t || 'Projekt'; },
  render() {
    const p = prVon(S.param), s = prArt(p), l = vhAufgaben(p.id), offen = l.filter(x => !x.f), f = l.filter(x => x.f), st = prStand(p), url = prLink(p.url);
    const aend = !p.repo ? '' : st?.l?.length ? st.l.slice(0, 5).map(x => `<li class="r"><span class="r-t pr-v"><b>${esc(x.t)}</b></span><span class="r-w pr-w">${gross(relTag(x.d))}</span></li>`).join('')
      : `<li class="r-leer">${st?.zu ? `${esc(p.repo.split('/')[1])} ist privat. Gib dem Schlüssel der App auf GitHub auch Zugriff auf dieses Repository, dann stehen die Änderungen hier.` : !st && navigator.onLine ? 'Wird geladen …' : 'Gerade nicht erreichbar.'}</li>`;
    return `<div class="h2 pr-s"><div class="h-p">${buKopf(p)}
      ${p.w && buSagt(buLage(p)) !== p.w ? `<p class="lead">${esc(p.w)}</p>` : ''}
      ${url || p.repo ? `<div class="reihe pr-l">${url ? `<a class="knopf" href="${esc(url)}" target="_blank" rel="noopener">Öffnen</a>` : ''}${p.repo ? `<a class="knopf leise" href="https://github.com/${esc(p.repo)}" target="_blank" rel="noopener">GitHub</a>` : ''}</div>` : ''}</div>
      <div class="h-z">${p.repo ? poFaden(p) : ''}
      ${block('Aufgaben', offen.map(x => aufZeile(x, true)).join('') || `<li class="r-leer">${l.length ? 'Alles erledigt.' : 'Was ist der nächste Schritt?'}</li>`)}
      ${schnellFeld(p.id)}
      ${f.length ? `<details class="klapp"><summary>Erledigt (${f.length})</summary><ul class="rl">${f.map(x => aufZeile(x, true)).join('')}</ul></details>` : ''}
      ${prGeld(p)}</div>
      <div class="h-s">${block('Zuletzt geändert', aend)}
      ${p === HINOKO ? '' : `<div class="reihe vh-k">${s === 'aktiv' ? '<button class="knopf leise" data-akt="prStatus" data-s="pause">Pausieren</button><button class="knopf leise" data-akt="prStatus" data-s="fertig">Fertig</button>' : '<button class="knopf" data-akt="prStatus" data-s="aktiv">Weitermachen</button>'}<button class="link" data-akt="prAendern">Bearbeiten</button></div>`}</div></div>`;
  },
  nach: () => { prHolen(); buHolen(); poHolen(); poGelesen(S.param); },
};
AKT.prStatus = z => { const p = prVon(S.param), s = z.dataset.s; if (!p) return; stSetz('projekte', { ...p, s }); stSpeichern({ aktiv: 'Wieder aktiv.', pause: 'Pausiert.', fertig: 'Fertig.' }[s]); };

const prRepo = t => { const r = t.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/\.git$|\/+$/g, ''); return /^[\w.-]+\/[\w.-]+$/.test(r) ? r : ''; };
async function prForm(p) {
  const ok = await dialog(`<form method="dialog"><h2>${p ? 'Projekt' : 'Neues Projekt'}</h2><label class="m-feld">Name<input type="text" id="pT" maxlength="60" value="${esc(p?.t || '')}" autocomplete="off" required></label>
    <label class="m-feld">Worum geht es?<textarea id="pW" rows="2" maxlength="300">${esc(p?.w || '')}</textarea></label>
    <label class="m-feld">Link<input type="text" id="pU" inputmode="url" value="${esc(p?.url || '')}" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"></label>
    <label class="m-feld">GitHub-Repository<input type="text" id="pR" placeholder="Name/Repository" value="${esc(p?.repo || '')}" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"></label>
    <div class="reihe ende">${p ? '<button class="knopf rot" value="weg" formnovalidate>Löschen</button>' : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') {
    const l = vhAufgaben(p.id), n = l.filter(x => !x.f).length, g = prBuchungen(p.id).length;
    if (g) return void dialog(`<form method="dialog"><h2>Hier hängt noch Geld dran</h2><p>Zu ${esc(p.t)} gibt es ${mehrzahl(g, 'Buchung', 'Buchungen')}. Stell das Projekt auf „Fertig“, dann bleibt alles erhalten. Oder entferne zuerst die Buchungen.</p><div class="reihe ende"><button class="knopf" value="">Verstanden</button></div></form>`);
    if (!await frage('Projekt löschen?', n ? `${mehrzahl(n, 'offene Aufgabe bleibt', 'offene Aufgaben bleiben')} in der Planung, ohne Projekt.` : 'Es verschwindet nur aus dieser Übersicht.', 'Löschen')) return;
    for (const { v: _, ...x } of l) stSetz('aufgaben', x);
    stWeg('projekte', p.id); speichereEinstellungen(); location.hash = '#/projekte'; return toast('Gelöscht.');
  }
  const t = $('#pT')?.value.trim(); if (ok !== 'ja' || !t) return;
  const u = $('#pU').value.trim(), r = $('#pR').value, repo = prRepo(r), neu = { ...(p || { id: neueId(), s: 'aktiv' }), t, w: $('#pW').value.trim(), url: u && !/^https?:\/\//i.test(u) ? 'https://' + u : u, repo };
  stSetz('projekte', neu); stSpeichern(r.trim() && !repo ? 'Gespeichert, aber das Repository passt nicht. Schreib es als Name/Repository.' : p ? '' : 'Projekt angelegt.');
}
AKT.prNeu = () => prForm();
AKT.prAendern = () => prForm(prVon(S.param));

/* ---------- Letzte Änderungen von GitHub ---------- */

/* Öffentliche Repositories gehen ohne Schlüssel. Nur wenn GitHub „nicht gefunden“ meldet, fragt die App mit dem Schlüssel aus dem Abgleich. */
async function prCommits(key) {
  const [repo, pfad] = key.split(':');
  const hol = kopf => echtFetch(`https://api.github.com/repos/${repo}/commits?per_page=30${pfad ? `&path=${encodeURIComponent(pfad)}` : ''}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', ...kopf } });
  let r = await hol({});
  if (r.status === 404 && AB.cfg) r = await hol({ Authorization: `Bearer ${AB.cfg.token}` });
  if ([401, 403, 404].includes(r.status) && r.headers.get('x-ratelimit-remaining') !== '0') return { zu: true };
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return { l: (await r.json()).filter(c => c.commit?.author?.date && !/^Merge /.test(c.commit.message))
    .slice(0, 25).map(c => ({ s: c.sha?.slice(0, 10), d: iso(new Date(c.commit.author.date)), z: Date.parse(c.commit.author.date), t: c.commit.message.split('\n')[0].slice(0, 160) })) };
}
async function prHolen() {
  if (PR.laeuft) return;
  PR.laeuft = true;
  const vorher = JSON.stringify(PR.stand);
  try {
    PR.stand ??= await kvLies('projektstand') || {};
    const jetzt = Date.now(), dran = [...new Set([HINOKO, ...projekte().filter(p => prArt(p) !== 'fertig')].filter(p => p.repo).map(prKey))].filter(r => !(jetzt - (PR.stand[r]?.zeit || 0) < 9e5));
    if (dran.length && navigator.onLine) {
      await Promise.all(dran.map(async r => { try { PR.stand[r] = { ...await prCommits(r), zeit: jetzt }; } catch { PR.stand[r] = { ...PR.stand[r], zeit: jetzt - 78e4 }; } }));   // bei Fehlern in zwei Minuten noch einmal
      await kvSchreib('projektstand', PR.stand);
    }
  } catch (e) { console.warn('Projektstand', e?.message); } finally { PR.laeuft = false; }
  if (JSON.stringify(PR.stand) !== vorher && ['uebersicht', 'projekte', 'projekt'].includes(S.seite) && !beschaeftigt()) bleib();
}
