'use strict';
/* POSTZENTRALE · Start */

$('#suche').addEventListener('input', e => {
  S.suche = e.target.value;
  if (S.offen) return;
  if (S.seite !== 'beitraege' && S.suche) { S.seite = 'beitraege'; S.fStand = 'alle'; history.replaceState(null, '', '#/beitraege'); }
  if (S.seite === 'beitraege') render();
});
window.addEventListener('hashchange', route);

/* ---------- Selbst nachladen ----------
   Kommen neue Daten vom Abgleich oder aus einem zweiten Fenster, zeichnet sich die Seite neu.
   Nie mitten in der Arbeit: nicht bei offenem Editor oder Dialog, nicht beim Tippen, nicht solange noch etwas speichert. */
const NACH = { basis: null, laeuft: false, warten: false };
async function version() { const r = await fetch('/api/version'); if (!r.ok) throw 0; return r.json(); }
function beschaeftigt() {
  const a = document.activeElement;
  return !!(S.offen || $('#dlg').open || warte.size || (a && a.matches('input, textarea, select, [contenteditable]'))
    || document.querySelector('.sp-feld:not([hidden])'));
}
async function nachsehen() {
  if (NACH.laeuft || document.hidden) return;
  NACH.laeuft = true;
  try {
    const v = await version();
    if (!NACH.basis) { NACH.basis = v; return; }
    const neuApp = v.app !== NACH.basis.app, neuDaten = v.daten !== NACH.basis.daten || v.start !== NACH.basis.start;
    if (!neuApp && !neuDaten) return;
    if (beschaeftigt()) { NACH.warten = true; return; }
    if (neuApp) { location.reload(); return; }
    const y = window.scrollY;
    await neuLaden();
    if (typeof VB !== 'undefined') { VB.daten = null; VB.fehler = ''; }
    NACH.basis = v; NACH.warten = false;
    render(); window.scrollTo(0, y);
    zeigGespeichert('Aktualisiert ✓');
  } catch { /* Server kurz weg (Neustart): beim nächsten Mal */ } finally { NACH.laeuft = false; }
}
setInterval(nachsehen, 4000);
window.addEventListener('pz-fern', () => setTimeout(nachsehen, 50));
window.addEventListener('focus', nachsehen);
document.addEventListener('visibilitychange', () => { if (!document.hidden) nachsehen(); });
document.addEventListener('focusout', () => { if (NACH.warten) setTimeout(nachsehen, 400); });

(async () => {
  try {
    await ladeDateien();
    AB.cfg = await kvLies('zugang') || null; if (AB.cfg) AB.zustand = 'gut';
    NACH.basis = await version();
    await neuLaden();
    route();
    navigator.storage?.persist?.().catch(() => {});
    gleicheAb(true);
    const neu = new URLSearchParams(location.search).get('neu');   // Kurzbefehle am App-Symbol
    if (neu) { history.replaceState(null, '', location.pathname + location.hash); ({ idee: AKT.idee, ausgabe: S.finanzen && AKT.fiNeu })[neu]?.(); }
  } catch (err) {
    console.error(err);
    $('#inhalt').innerHTML = '<p class="lade">Die App konnte ihren Speicher nicht öffnen. Schließe sie ganz und öffne sie neu. Im privaten Modus läuft sie nicht.</p>';
  }
})();
