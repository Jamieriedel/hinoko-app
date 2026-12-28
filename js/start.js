'use strict';
/* Zentrale · Start */

window.addEventListener('hashchange', route);

/* ---------- Selbst nachladen ----------
   Kommen neue Daten vom Abgleich oder aus einem zweiten Fenster, zeichnet sich die Seite neu.
   Nie mitten in der Arbeit: nicht bei offenem Editor oder Dialog, nicht beim Tippen, nicht solange noch etwas speichert. */
const NACH = { basis: null, laeuft: false, warten: false };
async function version() { const r = await fetch('/api/version'); if (!r.ok) throw 0; return r.json(); }
function beschaeftigt() {
  const a = document.activeElement;
  return !!(S.offen || $('#dlg').open || warte.size || (a && a.matches('input, textarea, select, [contenteditable]'))
    || S.wahlAn || $('.zieht'));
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
    await neuLaden();
    NACH.basis = v; NACH.warten = false;
    bleib();
  } catch { /* Server kurz weg (Neustart): beim nächsten Mal */ } finally { NACH.laeuft = false; }
}
setInterval(nachsehen, 4000);
window.addEventListener('pz-fern', () => setTimeout(nachsehen, 50));
window.addEventListener('focus', nachsehen);
let breite = innerWidth, breiteT;
window.addEventListener('resize', () => { if (innerWidth === breite) return; breite = innerWidth; clearTimeout(breiteT); breiteT = setTimeout(() => SEITEN[S.seite].nach?.(), 120); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) nachsehen(); });
document.addEventListener('focusout', () => { if (NACH.warten) setTimeout(nachsehen, 400); });

(async () => {
  try {
    await ladeDateien();
    AB.cfg = await kvLies('zugang') || null; if (AB.cfg) AB.zustand = 'gut';
    NACH.basis = await version();
    await laufDaten();
    await neuLaden();
    route();
    navigator.storage?.persist?.().catch(() => {});
    gleicheAb(true);
    const neu = new URLSearchParams(location.search).get('neu');   // Kurzbefehle am App-Symbol
    if (neu) { history.replaceState(null, '', location.pathname + location.hash); ({ aufgabe: AKT.aufNeu, idee: AKT.neu, ausgabe: AKT.fiNeu })[neu]?.(); }
  } catch (err) {
    console.error(err);
    $('#inhalt').innerHTML = '<p class="lade">Die App konnte ihren Speicher nicht öffnen. Schließe sie ganz und öffne sie neu. Im privaten Modus läuft sie nicht.</p>';
  }
})();
