'use strict';
/* Zentrale · Am Mac: als eigene App ins Dock legen, Tasten, Zahl am Symbol */

const istMac = () => /^Mac/.test(navigator.platform) && !(navigator.maxTouchPoints > 1);
const istSafari = () => /^((?!chrome|chromium|android|edg).)*safari/i.test(navigator.userAgent);
const macLink = () => istMac() && !istApp() ? '<button class="link leise mac-l" data-akt="macEin">Als Mac-App ins Dock</button>' : '';
AKT.macEin = async () => {
  if (MI.prompt) return AKT.installieren();   // Chrome und Edge fragen selbst nach
  dialog(istSafari() ? `<form method="dialog"><h2>Als Mac-App ins Dock</h2><ol class="m-schritte"><li>Oben in der Menüleiste <b>Ablage</b> öffnen und <b>Zum Dock hinzufügen</b> wählen.</li><li>Auf <b>Hinzufügen</b> klicken.</li><li>Die Zentrale aus dem Dock öffnen und dort den <b>Abgleich einrichten</b>. Die App hat einen eigenen Speicher.</li></ol><p class="ruhig">Fehlt der Menüpunkt, ist dein macOS älter als Sonoma. Dann geht es mit Chrome.</p><div class="reihe ende"><button class="knopf" value="">Verstanden</button></div></form>`
    : `<form method="dialog"><h2>Als Mac-App ins Dock</h2><ol class="m-schritte"><li>In Chrome rechts oben auf die <b>drei Punkte</b> klicken.</li><li><b>Streamen, speichern und teilen</b>, dann <b>Seite als App installieren</b>.</li><li>Im Dock mit rechts auf die Zentrale klicken, <b>Optionen</b>, <b>Im Dock behalten</b>.</li></ol><p class="ruhig">Deine Daten sind sofort da, die App teilt sich den Speicher mit Chrome. Steht dort „In Agentenzentrale öffnen“, ist sie schon installiert.</p><div class="reihe ende"><button class="knopf" value="">Verstanden</button></div></form>`);
};

/* Die Zahl am Symbol erlauben Apples Web-Apps erst, wenn Mitteilungen erlaubt sind. Die App selbst schickt keine. */
const zahlKnopf = () => istApp() && navigator.setAppBadge && window.Notification?.permission === 'default' ? '<p class="ruhig">Am Symbol kann stehen, wie viel überfällig ist. Dafür fragt das Gerät nach Mitteilungen, geschickt wird keine.</p><div class="reihe"><button class="knopf leise" data-akt="zahlAn">Zahl am Symbol zeigen</button></div>' : '';
AKT.zahlAn = async () => { const r = await Notification.requestPermission().catch(() => ''); render(); toast(r === 'granted' ? 'Überfälliges steht jetzt am Symbol.' : 'Nicht erlaubt. Ändern kannst du das in den Einstellungen des Geräts.'); };

const TASTEN = [['1 bis 4', 'Heute, Planung, Finanzen, Strategie'], ['N', 'Neu anlegen'], ['A', 'Neue Aufgabe'], ['/', 'Suchen'], [',', 'Einstellungen'], ['?', 'Diese Übersicht']];
AKT.tasten = () => dialog(`<form method="dialog"><h2>Tasten</h2><table class="sh-tab zweier tasten"><tbody>${TASTEN.map(([k, t]) => `<tr><td>${t}</td><td><kbd>${k}</kbd></td></tr>`).join('')}</tbody></table><div class="reihe ende"><button class="knopf" value="">Schließen</button></div></form>`);
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || $('#dlg').open || S.offen || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName)) return;
  const t = e.key, n = NAV[Number(t) - 1];
  if (n) location.hash = '#/' + n[0];
  else if (t === 'n') AKT.schnell(); else if (t === 'a') AKT.aufNeu(); else if (t === ',') location.hash = '#/einstellungen'; else if (t === '?') AKT.tasten(); else return;
  e.preventDefault();
});
