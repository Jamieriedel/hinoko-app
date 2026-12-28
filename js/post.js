'use strict';
/* hinoko · Post: Aufträge an die Agenten und ihre Antworten.
   Ein Auftrag ist ein Issue im privaten Datenrepository. Eine geplante Aufgabe bei Claude reagiert auf jedes neue Issue, arbeitet im Repository des Projekts und antwortet als Kommentar.
   Die App braucht dafür nur den Schlüssel aus dem Abgleich, mit dem zusätzlichen Recht „Issues“. */

const PO = { l: [], geladen: false, laeuft: false, zeit: 0, fehler: '' };
const poAn = () => !!(AB.cfg && S.einstellungen.zentrale?.an);
const poMarke = /<!-- zentrale:([\w-]+) -->/;
const poText = t => String(t || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1: $2').replace(/^#+\s*/gm, '').replace(/\*\*|`/g, '').trim();
const poHtml = t => esc(poText(t)).replace(/https:\/\/[^\s<]+[^\s<.,;:)]/g, u => `<a href="${u}" target="_blank" rel="noopener">${/\/pull\/\d+$/.test(u) ? 'Änderung ansehen' : u.replace(/^https:\/\/(www\.)?/, '').slice(0, 42)}</a>`).replace(/\n/g, '<br>');
/* Neueste zuerst. neu = Antwort, die auf diesem Gerät noch nicht gelesen wurde */
const poListe = id => PO.l.filter(x => !id || x.p === id).map(x => ({ ...x, neu: x.antworten.some(a => a.z > poBis(x.p)) }));
const poBis = id => Math.max(PO.gelesen?.[id] || 0, S.einstellungen.gelesen?.[id] || 0);   // gelesen auf einem Gerät heißt gelesen auf allen
const poNeu = id => poListe(id).some(x => x.neu);
const poWartet = id => PO.l.some(x => x.p === id && x.offen && !x.antworten.length && Date.now() - x.z < 6 * 36e5);

async function poHolen(jetzt) {
  if (!poAn() || PO.laeuft) return;
  PO.laeuft = true; const vorher = JSON.stringify([PO.l, PO.fehler]);
  try {
    if (!PO.geladen) { const k = await kvLies('post'); PO.l = k?.l || []; PO.gelesen = k?.gelesen || {}; PO.geladen = true; }
    if (navigator.onLine && (jetzt || Date.now() - PO.zeit > 45000)) {
      const [i, k] = await Promise.all([gh('/issues?state=all&per_page=60&sort=created&direction=desc').then(r => r.json()), gh('/issues/comments?sort=created&direction=desc&per_page=100').then(r => r.json())]);
      PO.l = i.filter(x => !x.pull_request && poMarke.test(x.body || '')).map(x => ({ nr: x.number, p: x.body.match(poMarke)[1], t: poText(x.body.split('\n---\n')[0]), z: Date.parse(x.created_at), offen: x.state === 'open',
        antworten: k.filter(c => c.issue_url.endsWith('/' + x.number)).map(c => ({ t: c.body || '', z: Date.parse(c.created_at) })).sort((a, b) => a.z - b.z) }));
      PO.zeit = Date.now(); PO.fehler = ''; await poMerken();
    }
  } catch (e) { PO.fehler = e.code === 0 ? '' : [403, 404, 410].includes(e.code) ? 'Der Schlüssel darf noch keine Nachrichten lesen. Es fehlt das Recht „Issues“.' : e.message; } finally { PO.laeuft = false; }
  if (JSON.stringify([PO.l, PO.fehler]) !== vorher && ['projekt', 'uebersicht'].includes(S.seite) && !beschaeftigt()) bleib();
}
const poMerken = () => kvSchreib('post', { l: PO.l, gelesen: PO.gelesen || {} });
setInterval(() => { if (!document.hidden && ['uebersicht', 'projekt'].includes(S.seite)) poHolen(); }, 60000);
function poGelesen(id) { const z = Math.max(0, ...PO.l.filter(x => x.p === id).flatMap(x => x.antworten.map(a => a.z))); if (z > poBis(id)) { (S.einstellungen.gelesen ??= {})[id] = z; speichereEinstellungen(); } }

/* Gespräch auf der Projektseite, das Neueste steht unten */
function poFaden(p) {
  const l = poListe(p.id).slice(0, 8).reverse(), name = FIGUR[figurArt(p)].namen[0];
  return `<section class="po">${l.length ? `<div class="po-l">${l.map(x => `<p class="po-ich">${poHtml(x.t)}<small>${gross(buVor(x.z))}</small></p>${x.antworten.map(a => `<p class="po-er">${poHtml(a.t)}<small>${gross(buVor(a.z))}</small></p>`).join('') || `<p class="po-w">${Date.now() - x.z < 6 * 36e5 ? `Liegt bei ${esc(name)}` : 'Keine Antwort bekommen'}</p>`}`).join('')}</div>` : ''}
    <form class="po-f" data-p="${esc(p.id)}"><textarea rows="1" maxlength="4000" placeholder="Auftrag an ${esc(name)}" aria-label="Auftrag an ${esc(name)}"></textarea><button class="rund" aria-label="Auftrag schicken">${icon('hoch')}</button></form>
    ${PO.fehler ? `<p class="ruhig warn">${esc(PO.fehler)}</p>` : poAn() ? '' : '<p class="ruhig">Aufträge gehen erst nach der <button class="link" data-akt="poEin">Einrichtung</button> an Claude.</p>'}</section>`;
}
document.addEventListener('input', e => { if (e.target.matches('.po-f textarea')) { e.target.style.height = 'auto'; e.target.style.height = Math.min(220, e.target.scrollHeight) + 'px'; } });
document.addEventListener('submit', async e => {
  const f = e.target.closest('form.po-f'); if (!f) return; e.preventDefault();
  const z = $('textarea', f), t = z.value.trim(), p = prVon(f.dataset.p), b = $('button', f); if (!t || !p || b.disabled) { z.focus(); return; }
  if (!poAn()) { const ok = await dialog(`<form method="dialog"><h2>Noch nicht eingerichtet</h2><p>Ich kann den Auftrag erst mal als Aufgabe merken. Oder du richtest die Aufträge jetzt ein, das geht einmal und dauert ein paar Minuten.</p><div class="reihe ende"><button class="knopf leise" value="auf">Als Aufgabe merken</button><button class="knopf" value="ein">Einrichten</button></div></form>`);
    if (ok === 'auf') { stSetz('aufgaben', { id: neueId(), t: t.slice(0, 140), ...(t.length > 140 ? { n: t } : {}), v: p.id }); z.value = ''; stSpeichern('Als Aufgabe gemerkt.'); } else if (ok === 'ein') AKT.poEin(); return; }
  b.disabled = true;
  const vor = poListe(p.id)[0], text = `${t}\n\n---\nProjekt: ${p.t}\nRepository: ${p.repo || 'noch keins'}${vor ? `\nVorheriger Auftrag: #${vor.nr}` : ''}\n<!-- zentrale:${p.id} -->`;
  try {
    const x = await (await gh('/issues', { method: 'POST', body: JSON.stringify({ title: `${p.t}: ${t.split('\n')[0].slice(0, 80)}`, body: text }) })).json();
    PO.l.unshift({ nr: x.number, p: p.id, t, z: Date.now(), offen: true, antworten: [] }); await poMerken(); z.value = ''; z.blur(); bleib(); toast('Ist unterwegs.');
  } catch (err) { b.disabled = false; toast([403, 404, 410].includes(err.code) ? 'Dem Schlüssel fehlt das Recht „Issues: Read and write“.' : err.message); }
});

/* ---------- Einrichtung ---------- */

const poAuftrag = () => `Du bist der Agent hinter der Zentrale in Jamies hinoko-App. Ausgelöst wirst du von einem neuen Issue in ${AB.cfg?.repo || 'Jamieriedel/hinoko-daten'}.

1. Lies das auslösende Issue. Enthält es nicht die Zeile „<!-- zentrale:… -->“, beende dich ohne Antwort.
2. Der Text über der Trennlinie ist Jamies Auftrag. Darunter stehen Projekt und Repository. Steht dort „Vorheriger Auftrag: #…“, lies dieses Issue mit seinen Kommentaren als Vorgeschichte.
3. Arbeite nur im genannten Repository und halte dich an dessen CLAUDE.md, falls vorhanden. Ist nur eine Frage gestellt, ändere nichts.
4. Bei Änderungen: eigener Zweig mit claude/ am Anfang, testen, Pull Request öffnen. Nie direkt auf main, nie selbst zusammenführen.
5. Antworte mit genau einem Kommentar im auslösenden Issue: kurz, locker, auf Deutsch, höchstens fünf Sätze. Was ist passiert, was ist offen, Link zum Pull Request. Danach schließ das Issue.
6. Ist etwas unklar oder riskant, frag im Kommentar nach, statt zu raten. Jamie antwortet mit einem neuen Auftrag.
7. Dateien in ${AB.cfg?.repo || 'Jamieriedel/hinoko-daten'} nie ändern. Schreib keine Finanz- oder Kundendaten in Antworten oder andere Repositories.`;
AKT.poEin = async () => {
  if (!AB.cfg) return AKT.abEin();
  const repos = [...new Set([AB.cfg.repo, ...buZimmer().map(p => p.repo).filter(Boolean)])];
  const ok = await dialog(`<form method="dialog"><h2>Aufträge an Claude einrichten</h2><ol class="m-schritte">
      <li><a class="link" href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">Schlüssel auf GitHub öffnen</a> und bei „Repository permissions“ <b>Issues: Read and write</b> dazunehmen.</li>
      <li><a class="link" href="https://claude.ai/code/routines" target="_blank" rel="noopener">Geplante Aufgabe bei Claude anlegen</a> und die <button type="button" class="link" data-akt="poKopier">Anweisung einsetzen</button>.</li>
      <li>Repositories dazunehmen: ${repos.map(r => esc(r.split('/')[1])).join(', ')}.</li>
      <li>Als Auslöser <b>GitHub event</b> wählen: Repository ${esc(AB.cfg.repo.split('/')[1])}, Ereignis <b>Issue opened</b>. Fehlt die Claude-App auf GitHub, führt Claude dich dorthin.</li>
      <li>Alle Connectors entfernen, die der Agent nicht braucht.</li></ol>
    <p class="ruhig">Jeder Auftrag startet einen Durchlauf und zählt zu deinem Claude-Kontingent. Änderungen landen als Vorschlag auf GitHub, live geht nichts ohne dich.</p>
    <div class="reihe ende"><button class="knopf leise" value="">Später</button><button class="knopf" value="ja">Ist eingerichtet</button></div></form>`);
  if (ok !== 'ja') return;
  S.einstellungen.zentrale = { an: true }; speichereEinstellungen(); await poHolen(true); bleib(); toast(PO.fehler || 'Schick jetzt einen kleinen Auftrag zum Testen.');
};
AKT.poKopier = () => kopiere(poAuftrag(), 'Anweisung');
