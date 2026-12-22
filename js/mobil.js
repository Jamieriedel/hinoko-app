'use strict';
/* POSTZENTRALE · App-Teil: untere Leiste, Schnellzugriff, Teilen, Kalender, Abgleich einrichten, Einstellungen */

const istApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const istIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const uhrzeit = z => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' }).format(z);

/* ---------- untere Leiste ---------- */

const LEISTE = [['uebersicht', 'Start'], ['beitraege', 'Beiträge'], ['+'], ['zahlen', 'Zahlen'], ['mehr', 'Mehr']];
ICON.mehr = 'M5 12h.01M12 12h.01M19 12h.01';
function renderLeiste() {
  const drin = { finanzen: 'zahlen', ziele: 'zahlen' }[S.seite] || S.seite;
  const an = k => k === drin || (k === 'mehr' && !LEISTE.some(([x]) => x === drin));
  $('#leiste').innerHTML = LEISTE.map(([k, t]) => k === '+'
    ? '<button class="l-plus" data-akt="schnell" aria-label="Neu anlegen"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>'
    : `<button data-akt="${k === 'mehr' ? 'menue' : 'leiste'}" data-k="${k}" class="${an(k) ? 'an' : ''}" ${an(k) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg><span>${t}</span></button>`).join('');
}
AKT.leiste = z => { const k = z.dataset.k === 'zahlen' && !navDa('zahlen') ? 'auswertung' : z.dataset.k; if (S.seite === k) window.scrollTo({ top: 0, behavior: 'smooth' }); else location.hash = '#/' + k; };
/* Zahlen, Finanzen und Ziele gehören zusammen und sind auf dem Handy nebeneinander erreichbar */
const gleiche = () => ['zahlen', 'finanzen', 'ziele'].includes(S.seite) && navDa('finanzen')
  ? `<nav class="m-reiter" aria-label="Auswertung">${[['zahlen', 'Shop'], ['finanzen', 'Finanzen'], ['ziele', 'Ziele']].map(([k, t]) => `<a href="#/${k}" class="${S.seite === k ? 'an' : ''}">${t}</a>`).join('')}</nav>` : '';

/* ---------- Schnell anlegen ---------- */

AKT.schnell = async () => {
  const ok = await dialog(`<form method="dialog"><h2>Was gibt es Neues?</h2><div class="m-wahl">
    <button value="idee"><b>Idee festhalten</b><span>Nur ein Titel, den Rest machst du später</span></button>
    <button value="beitrag"><b>Beitrag anlegen</b><span>Mit Medien, Caption und Termin</span></button>
    ${S.finanzen ? '<button value="ausgabe"><b>Ausgabe eintragen</b><span>Auf Wunsch mit Foto vom Beleg</span></button><button value="einnahme"><b>Einnahme eintragen</b><span>Barverkauf oder Direktverkauf</span></button>' : ''}</div>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`, 'blatt');
  if (ok === 'idee') AKT.idee(); if (ok === 'beitrag') AKT.neu(); if (ok === 'ausgabe') AKT.fiNeu(); if (ok === 'einnahme') AKT.fiNeuEin();
};
AKT.idee = async () => {
  const ok = await dialog(`<form method="dialog"><h2>Idee festhalten</h2><label class="m-feld">Worum geht es?<input type="text" id="iT" maxlength="60" required autocomplete="off"></label>
    <label class="m-feld">Notiz<textarea id="iN" rows="4" placeholder="Stichworte, Aufhänger, Link"></textarea></label>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`, 'blatt');
  const t = $('#iT')?.value.trim(); if (ok !== 'ja' || !t) return;
  try { await sende('/api/frei', { titel: t, art: 'Reel', saeule: 'fr', notiz: $('#iN').value.trim() }); await neuLaden(); render(); toast('Idee liegt bei den Beiträgen als Entwurf.'); } catch (e) { toast(e.message); }
};

/* ---------- Dateien weitergeben ---------- */

/* Auf dem Handy öffnet sich das Teilen-Menü, am Rechner landet die Datei im Download-Ordner. */
function gibDateien(pfade) {
  const dateien = pfade.map(p => PZ.dateien.get(p)).filter(Boolean);
  if (!dateien.length) return toast('Die Datei liegt auf einem anderen Gerät.');
  const files = dateien.map((d, i) => new File([d.blob], (dateien.length > 1 ? `${i + 1}-` : '') + d.name.replace(/\.[^.]+$/, '') + (d.typ === 'film' ? (/quicktime/.test(d.blob.type) || /\.mov$/i.test(d.name) ? '.mov' : '.mp4') : '.jpg'), { type: d.typ === 'film' ? (d.blob.type || 'video/mp4') : 'image/jpeg' }));
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files })) { navigator.share({ files }).catch(e => { if (e.name !== 'AbortError') toast('Teilen hat nicht geklappt.'); }); return; }
  files.forEach((f, i) => setTimeout(() => ladeHerunter(f, f.name), i * 300));
}
function ladeHerunter(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function postDateien(v) {
  const f = uploadDatei(v); if (f && v.art !== 'Bild') return [f.p];
  const m = v.bilder.filter(b => b.quelle === 'medien').map(b => b.p); return m.length ? m : f ? [f.p] : v.bilder.slice(0, 1).map(b => b.p);
}
AKT.dateiZeigen = z => { const v = aktuell(); gibDateien(z.dataset.p ? [z.dataset.p] : postDateien(v)); };
AKT.postTeilen = z => {
  const v = aktuell(), t = textFuer(v, z.dataset.pl);
  if (t && navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Text ist kopiert. In Instagram einfügen.'), () => toast('Text bitte einzeln kopieren.'));
  gibDateien(postDateien(v));
};
AKT.medienWeg = async z => {
  const ok = await dialog('<form method="dialog"><h2>Datei entfernen?</h2><p>Sie verschwindet aus diesem Beitrag. In deinen Fotos bleibt sie.</p><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf rot" value="ja">Entfernen</button></div></form>');
  if (ok !== 'ja') return;
  allesRaus(); await Promise.all(unterwegs); await dateiEntfernen(z.dataset.p); await neuLaden(); renderEditor(); toast('Datei entfernt.');
};

/* ---------- Termine in den Kalender ---------- */

function baueIcs(liste) {
  const z = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), zwei = n => String(n).padStart(2, '0');
  const utc = d => `${d.getUTCFullYear()}${zwei(d.getUTCMonth() + 1)}${zwei(d.getUTCDate())}T${zwei(d.getUTCHours())}${zwei(d.getUTCMinutes())}00Z`;
  const falte = s => { const aus = []; let t = '', n = 0; for (const c of s) { const l = new TextEncoder().encode(c).length; if (n + l > 73) { aus.push(t); t = ' '; n = 1; } t += c; n += l; } return [...aus, t].join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//hinoko//Postzentrale//DE', 'CALSCALE:GREGORIAN', ...liste.flatMap(v => { const s = termin(v); return ['BEGIN:VEVENT', `UID:${v.id}@hinoko-postzentrale`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(s)}`, `DTEND:${utc(new Date(+s + 9e5))}`,
    falte(`SUMMARY:${z(`Posten: ${v.titel}`)}`), falte(`DESCRIPTION:${z(v.plan.caption || 'Noch keine Caption')}`), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Jetzt posten', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
const kommende = () => S.videos.filter(v => v.plan.datum && termin(v) > new Date() && !hatGepostet(v)).sort((a, b) => termin(a) - termin(b));
AKT.inKalender = z => {
  const l = z.dataset.id ? S.videos.filter(v => v.id === z.dataset.id && v.plan.datum) : kommende();
  if (!l.length) return toast('Dafür braucht es einen Termin in der Zukunft.');
  ladeHerunter(new Blob([baueIcs(l)], { type: 'text/calendar;charset=utf-8' }), l.length > 1 ? 'hinoko-termine.ics' : 'hinoko-termin.ics');
};

/* ---------- Abgleich: Zustand und Einrichtung ---------- */

const abText = () => ({ aus: 'Nur auf diesem Gerät', laeuft: 'Gleicht ab …', offline: 'Offline, wird später abgeglichen', fehler: 'Abgleich gestört', gut: AB.zeit ? `Abgeglichen um ${uhrzeit(AB.zeit)}` : 'Verbunden' })[AB.zustand];
function abAnzeigen() { $$('[data-ab]').forEach(e => { e.textContent = abText(); e.dataset.ab = AB.zustand; }); const f = $('#abFehler'); if (f) { f.textContent = ['fehler', 'offline'].includes(AB.zustand) ? AB.text : ''; f.hidden = !f.textContent; } }
window.addEventListener('pz-abgleich', abAnzeigen);
const SCHLUESSEL = 'https://github.com/settings/personal-access-tokens/new?name=hinoko-app&description=Abgleich%20der%20hinoko-App&contents=write&expires_in=365';
AKT.abEin = async () => {
  const ok = await dialog(`<form method="dialog" autocomplete="off"><h2>Abgleich einrichten</h2><ol class="m-schritte">
      <li><a class="link" href="${SCHLUESSEL}" target="_blank" rel="noopener">Schlüssel auf GitHub anlegen</a></li>
      <li>Bei „Repository access“ nur <b>hinoko-daten</b> wählen, bei „Permissions“ <b>Contents: Read and write</b>.</li>
      <li>Schlüssel kopieren und hier einsetzen.</li></ol>
    <label class="m-feld">Privates Repository<input type="text" id="aR" value="${esc(AB.cfg?.repo || 'Jamieriedel/hinoko-daten')}" autocapitalize="off" autocorrect="off" spellcheck="false" required></label>
    <label class="m-feld">Zugangsschlüssel<input type="password" id="aT" placeholder="github_pat_…" autocomplete="off" required></label>
    <p class="klein">Der Schlüssel bleibt auf diesem Gerät und geht nur an GitHub.</p>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Verbinden</button></div></form>`, 'blatt');
  const r = $('#aR')?.value, t = $('#aT')?.value; $('#dlg').innerHTML = '';
  if (ok !== 'ja') return;
  toast('Verbinde …');
  try { await verbinde(r, t); await neuLaden(); render(); toast('Verbunden. Deine Daten sind da.'); } catch (e) { await neuLaden(); render(); toast(e.message); }
};
AKT.abJetzt = async () => { allesRaus(); await Promise.all(unterwegs); await gleicheAb(true); toast(AB.zustand === 'gut' ? 'Alles abgeglichen.' : AB.text); };
AKT.abAus = async () => {
  const ok = await dialog('<form method="dialog"><h2>Verbindung trennen?</h2><p>Deine Daten bleiben auf diesem Gerät und im Repository. Der Schlüssel wird hier gelöscht.</p><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf rot" value="ja">Trennen</button></div></form>');
  if (ok === 'ja') { await trenne(); render(); }
};

/* ---------- Sicherung als Datei ---------- */

AKT.sichExport = async () => {
  allesRaus(); await Promise.all(unterwegs);
  const d = { art: 'hinoko-postzentrale', stand: new Date().toISOString(), plan: await liesPlan(), shop: S.shop, finanzen: S.finanzen };
  ladeHerunter(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }), `hinoko-sicherung-${heute()}.json`);
};
async function planErsetzen(plan) {
  allesRaus(); await Promise.all(unterwegs); await sende('/api/sicherung');
  await aenderePlan(p => {
    const medien = { ...p.medien, ...(plan.medien || {}) };
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, LEER(), klon(plan), { medien });
    for (const id of Object.keys(p.videos)) if (!p.frei[id]) delete p.videos[id];
    for (const [k, m] of Object.entries(p.medien)) if (!p.frei[m.id] && m.art !== 'beleg') delete p.medien[k];
  });
  await neuLaden(); render();
}
EIN.sichImport = async z => {
  const f = z.files[0]; z.value = ''; if (!f) return;
  try {
    let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('Das ist keine Sicherung der Postzentrale.'); }
    if (d.videos && d.einstellungen) d = { art: 'hinoko-postzentrale', plan: d };          // plan.json aus der früheren Mac-Version
    if (d.art !== 'hinoko-postzentrale' || !(d.plan || d.shop || d.finanzen)) throw new Error('Das ist keine Sicherung der Postzentrale.');
    if (d.plan) {
      const ok = await dialog(`<form method="dialog"><h2>Sicherung einspielen?</h2><p>${Object.keys(d.plan.frei || {}).length} Beiträge und deine Eingaben ersetzen den jetzigen Stand${AB.cfg ? ' auf allen Geräten' : ''}. Vorher wird er gesichert.</p><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Einspielen</button></div></form>`);
      if (ok !== 'ja') return;
    }
    if (d.shop?.monate) await kvSchreib('shop', d.shop); if (d.finanzen?.ausgaben) await kvSchreib('finanzen', d.finanzen);
    if (d.plan) await planErsetzen(d.plan); else { await neuLaden(); render(); }
    toast('Eingespielt.');
  } catch (e) { toast(e.message); }
};
AKT.sichZurueck = async z => {
  const s = (await kvLies('sicherungen') || []).find(x => x.name === z.dataset.n); if (!s) return;
  const ok = await dialog(`<form method="dialog"><h2>Auf diesen Stand zurück?</h2><p>Alles, was du danach geändert hast, wird ersetzt${AB.cfg ? ', auf allen Geräten' : ''}. Der jetzige Stand wird vorher gesichert.</p><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Zurückspielen</button></div></form>`);
  if (ok === 'ja') { await planErsetzen(s.plan); toast('Zurückgespielt.'); }
};
AKT.sichern = async () => { allesRaus(); await Promise.all(unterwegs); const j = await sende('/api/sicherung'); S.sicherungen = j.sicherungen; render(); toast('Sicherung angelegt.'); };

/* ---------- Einstellungen ---------- */

const sichName = n => { const m = n.match(/^plan-(\d{4}-\d\d-\d\d)(?:T(\d\d)(\d\d))?/); return m ? `${fmtTag.format(tag(m[1]))}${m[2] ? `, ${m[2]}:${m[3]} Uhr` : ''}` : n; };
SEITEN.einstellungen = {
  titel: 'Einstellungen',
  render() {
    const tage = S.einstellungen.tage || [0, 1, 2, 3, 4, 5, 6];
    return `<div class="sh"><div class="sh-unten gleich">
      <section class="sh-karte"><h2>Abgleich zwischen Geräten</h2>${AB.cfg
        ? `<p class="m-zustand"><i data-ab="${AB.zustand}">${abText()}</i></p><p class="sh-neben">${esc(AB.cfg.repo)}</p><p class="m-fehler" id="abFehler" ${['fehler', 'offline'].includes(AB.zustand) ? '' : 'hidden'}>${esc(AB.text)}</p>
          <p class="sh-neben">Videos bleiben auf dem Gerät, auf dem du sie hinzugefügt hast.</p>
          <div class="reihe m-kn"><button class="knopf" data-akt="abJetzt">Jetzt abgleichen</button><button class="knopf leise" data-akt="abEin">Neuer Schlüssel</button><button class="link" data-akt="abAus">Trennen</button></div>`
        : `<p>Verbinde die App mit deinem privaten GitHub-Repository. Dann siehst du auf iPhone und Mac denselben Stand.</p><div class="reihe m-kn"><button class="knopf" data-akt="abEin">Abgleich einrichten</button></div>`}</section>
      <section class="sh-karte"><h2>Sendeplan</h2><p class="sh-neben">Vorgabe, wenn du Termine verteilst.</p>
        <label class="reihe" style="margin:14px 0">Uhrzeit <input type="time" data-wechsel="einstZeit" value="${S.einstellungen.zeit || '18:00'}"></label>
        <div class="reihe"><span class="wtage">${WT.map((t, i) => `<label><input type="checkbox" data-wechsel="einstTag" value="${i}" ${tage.includes(i) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</span></div>
        <div class="reihe m-kn"><button class="knopf leise" data-akt="inKalender">Alle Termine in meinen Kalender</button></div><p class="sh-neben">Dein Handy erinnert dich dann zur Sendezeit.</p></section>
      <section class="sh-karte"><h2>Sicherungen</h2><p class="sh-neben">Einmal am Tag von selbst, außerdem vor jedem Löschen und Einspielen.</p>
        <ul class="m-sich">${S.sicherungen.slice(0, 6).map(n => `<li><span>${esc(sichName(n))}</span><button class="link" data-akt="sichZurueck" data-n="${esc(n)}">Zurückspielen</button></li>`).join('') || '<li>Noch keine Sicherung.</li>'}</ul>
        <div class="reihe m-kn"><button class="knopf leise" data-akt="sichern">Jetzt sichern</button><button class="knopf leise" data-akt="sichExport">Als Datei speichern</button><label class="knopf leise">Datei einspielen<input type="file" accept=".json,application/json" data-wechsel="sichImport" hidden></label></div></section>
      <section class="sh-karte"><h2>Diese App</h2>${istApp() ? '<p>Läuft als App auf deinem Homebildschirm.</p>' : installText()}<p class="sh-neben" id="mSpeicher"></p>
        <div class="reihe m-kn"><button class="knopf leise" data-akt="appNeu">Nach Update suchen</button></div></section></div></div>`;
  },
  async nach() {
    abAnzeigen();
    const s = await navigator.storage?.estimate?.().catch(() => null), fest = await navigator.storage?.persisted?.().catch(() => false), e = $('#mSpeicher');
    if (s && e) e.textContent = `Belegt ${(s.usage / 1048576).toFixed(s.usage > 1e8 ? 0 : 1).replace('.', ',')} MB auf diesem Gerät.${fest ? '' : ' Der Browser darf den Speicher bei Platzmangel leeren, nutze deshalb den Abgleich.'}`;
  },
};
const installText = () => istIos() ? '<p>In Safari auf <b>Teilen</b> und dann <b>Zum Home-Bildschirm</b> tippen. Richte den Abgleich danach in der neuen App ein, sie hat einen eigenen Speicher.</p>'
  : MI.prompt ? '<p><button class="knopf" data-akt="installieren">App installieren</button></p>' : '<p>Am Mac in Safari: Ablage, dann „Zum Dock hinzufügen“. In Chrome: Menü, dann „App installieren“.</p>';
const MI = { prompt: null };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); MI.prompt = e; if (S.seite === 'einstellungen') render(); });
AKT.installieren = async () => { const p = MI.prompt; MI.prompt = null; if (p) await p.prompt(); render(); };

/* Hinweis, solange noch keine Daten da sind */
function startHinweis() {
  if (AB.cfg || S.finanzen || S.seite === 'einstellungen') return '';
  if (istIos() && !istApp()) return `<section class="m-start"><div><b>Zuerst auf den Homebildschirm</b>${installText()}</div></section>`;
  return '<section class="m-start"><div><b>Noch keine Daten auf diesem Gerät</b><p>Verbinde die App mit deinem privaten Repository, dann erscheinen Zahlen, Finanzen und Beiträge.</p></div><button class="knopf" data-akt="abEin">Abgleich einrichten</button></section>';
}

/* ---------- Aktualisierung der App ---------- */

const altRender = render;
render = function () {
  altRender(); renderLeiste();
  $('#inhalt').insertAdjacentHTML('afterbegin', startHinweis() + gleiche());
  const n = S.videos.filter(v => stand(v) === 'faellig').length;
  try { (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {}); } catch { /* nicht unterstützt */ }
};
const SW = { reg: null, neu: false };
function appFrisch() { if (SW.neu && !beschaeftigt()) location.reload(); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hatte = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { SW.reg = r; }).catch(e => console.warn('Offline-Modus nicht verfügbar', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hatte && !SW.neu) { SW.neu = false; return; } SW.neu = true; setTimeout(appFrisch, 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { SW.reg?.update().catch(() => {}); appFrisch(); } });
}
AKT.appNeu = async () => { try { await SW.reg?.update(); toast(SW.reg?.installing || SW.reg?.waiting ? 'Update wird geladen …' : 'Du hast die neueste Version.'); } catch { toast('Dafür brauchst du Internet.'); } };
