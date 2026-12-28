'use strict';
/* Zentrale · App-Teil: Schnellzugriff, Teilen, Kalender, Abgleich einrichten, Einstellungen */

const istApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const istIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const uhrzeit = z => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' }).format(z);

/* ---------- Schnell anlegen ---------- */

AKT.schnell = async () => {
  const ok = await dialog(`<form method="dialog"><h2>Neu</h2><div class="m-wahl">
    ${[['aufgabe', 'planung', 'Aufgabe'], ['neu', 'Bild', 'Beitrag'], ['ausgabe', 'buchungen', 'Ausgabe'], ['einnahme', 'finanzen', 'Einnahme'], ['training', 'training', 'Training'], ['sport', 'ziele', 'Kurs oder anderer Sport'], ['feier', 'uebersicht', 'Feierabend']].map(([k, i, t]) => `<button value="${k}">${icon(i)}<b>${t}</b></button>`).join('')}
    <label class="m-label">${icon('klammer')}<b>Rechnung einlesen</b><input type="file" accept="application/pdf,image/*" multiple data-wechsel="belegeLesen"></label></div>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`);
  ({ aufgabe: AKT.aufNeu, neu: AKT.neu, ausgabe: AKT.fiNeu, einnahme: AKT.fiNeuEin, training: AKT.trLos, sport: AKT.trSport, feier: AKT.feierAn })[ok]?.();
};

/* ---------- Dateien weitergeben ---------- */

/* Auf dem Handy öffnet sich das Teilen-Menü, am Rechner landet die Datei im Download-Ordner. */
const teiltDateien = () => matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] });
async function gibDateien(pfade) {
  const l = [];
  for (const p of pfade) { const d = PZ.dateien.get(p), b = PZ.inhalt.get(p) || (d && await dateiInhalt(p)); if (b) l.push([d, b]); }
  if (!l.length) return toast('Die Datei liegt auf einem anderen Gerät.');
  const files = l.map(([d, b], i) => new File([b], (l.length > 1 ? `${i + 1}-` : '') + d.name.replace(/\.[^.]+$/, '') + (d.typ === 'pdf' ? '.pdf' : d.typ === 'film' ? (/quicktime/.test(b.type) || /\.mov$/i.test(d.name) ? '.mov' : '.mp4') : '.jpg'), { type: b.type || 'image/jpeg' }));
  if (teiltDateien() && navigator.canShare({ files })) { navigator.share({ files }).catch(e => { if (e.name !== 'AbortError') toast('Teilen hat nicht geklappt.'); }); return; }
  files.forEach((f, i) => setTimeout(() => ladeHerunter(f, f.name), i * 300));
}
/* Erzeugte Dateien: am Handy ins Teilen-Menü (dort auch „In Dateien sichern“), am Rechner in die Downloads */
async function gibBlobs(l) {
  const files = l.map(([b, n]) => new File([b], n, { type: b.type }));
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  files.forEach((f, i) => setTimeout(() => ladeHerunter(f, f.name), i * 300));
}
function ladeHerunter(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
/* ---------- Termine in den Kalender ---------- */

function baueIcs(liste) {
  const z = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), zwei = n => String(n).padStart(2, '0');
  const utc = d => `${d.getUTCFullYear()}${zwei(d.getUTCMonth() + 1)}${zwei(d.getUTCDate())}T${zwei(d.getUTCHours())}${zwei(d.getUTCMinutes())}00Z`;
  const falte = s => { const aus = []; let t = '', n = 0; for (const c of s) { const l = new TextEncoder().encode(c).length; if (n + l > 73) { aus.push(t); t = ' '; n = 1; } t += c; n += l; } return [...aus, t].join('\r\n'); };
  const ganztags = x => ['BEGIN:VEVENT', `UID:${x.id}@hinoko-aufgabe`, `DTSTAMP:${utc(new Date())}`, `DTSTART;VALUE=DATE:${x.d.replace(/-/g, '')}`, falte(`SUMMARY:${z(x.t)}`), ...(x.n ? [falte(`DESCRIPTION:${z(x.n)}`)] : []), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Heute fällig', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jamie Riedel//Zentrale//DE', 'CALSCALE:GREGORIAN', ...liste.flatMap(v => { if (!v.plan) return ganztags(v); const s = termin(v); return ['BEGIN:VEVENT', `UID:${v.id}@hinoko-postzentrale`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(s)}`, `DTEND:${utc(new Date(+s + 9e5))}`,
    falte(`SUMMARY:${z(`Posten: ${v.titel}`)}`), falte(`DESCRIPTION:${z(v.plan.caption || 'Noch keine Caption')}`), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Jetzt posten', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
const kommende = () => offeneMitTermin().filter(v => termin(v) > new Date());
AKT.inKalender = z => {
  const l = z.dataset.id ? S.videos.filter(v => v.id === z.dataset.id && v.plan.datum) : [...kommende(), ...offeneAufgaben().filter(x => x.d >= heute())];
  if (!l.length) return toast('Dafür braucht es einen Termin in der Zukunft.');
  ladeHerunter(new Blob([baueIcs(l)], { type: 'text/calendar;charset=utf-8' }), l.length > 1 ? 'zentrale-termine.ics' : 'zentrale-termin.ics');
};

/* ---------- Abgleich: Zustand und Einrichtung ---------- */

const abText = () => ({ aus: 'Nur auf diesem Gerät', laeuft: 'Gleicht ab …', offline: 'Offline, wird später abgeglichen', fehler: 'Abgleich gestört', gut: AB.zeit ? `Abgeglichen um ${uhrzeit(AB.zeit)}` : 'Verbunden' })[AB.zustand];
function abAnzeigen() { const w = $('#abWarnung'); if (w) w.outerHTML = abWarnung(); $$('[data-ab]').forEach(e => { e.textContent = abText(); e.dataset.ab = AB.zustand; }); const f = $('#abFehler'); if (f) { f.textContent = ['fehler', 'offline'].includes(AB.zustand) ? AB.text : ''; f.hidden = !f.textContent; } }
window.addEventListener('pz-abgleich', abAnzeigen);
const SCHLUESSEL = 'https://github.com/settings/personal-access-tokens/new?name=zentrale&description=Abgleich%20der%20Zentrale&contents=write&expires_in=365';
AKT.abEin = async () => {
  const neu = !AB.cfg, einf = !!navigator.clipboard?.readText;
  const ok = await dialog(`<form method="dialog" autocomplete="off"><h2>${neu ? 'Dieses Gerät verbinden' : 'Neuer Schlüssel'}</h2>
    ${neu ? `<p><b>Läuft die Zentrale schon auf einem anderen Gerät?</b> Dort: Einstellungen, <b>Weiteres Gerät verbinden</b>, Schlüssel kopieren. Dann hier einsetzen.</p>` : ''}
    <label class="m-feld">Zugangsschlüssel<input type="password" id="aT" placeholder="github_pat_…" autocomplete="off" required></label>
    ${einf ? '<div class="reihe ab-e"><button type="button" class="knopf leise" data-akt="abEinsetzen">Einsetzen</button></div>' : ''}
    <details class="klapp" ${neu ? '' : 'open'}><summary>Ich brauche einen neuen Schlüssel</summary><ol class="m-schritte">
      <li><a class="link" href="${SCHLUESSEL}" target="_blank" rel="noopener">Schlüssel auf GitHub anlegen</a></li>
      <li>Bei „Repository access“ <b>hinoko-daten</b> wählen, bei „Permissions“ <b>Contents: Read and write</b>. Für Aufträge an Claude auch <b>Issues: Read and write</b>.</li>
      <li>Schlüssel kopieren und oben einsetzen.</li></ol>
      <label class="m-feld">Privates Repository<input type="text" id="aR" value="${esc(AB.cfg?.repo || 'Jamieriedel/hinoko-daten')}" autocapitalize="off" autocorrect="off" spellcheck="false" required></label></details>
    <p class="ruhig">Der Schlüssel bleibt auf diesem Gerät und geht nur an GitHub.</p>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Verbinden</button></div></form>`);
  const r = $('#aR')?.value, t = $('#aT')?.value; $('#dlg').innerHTML = '';
  if (ok !== 'ja') return;
  toast('Verbinde …');
  let text = 'Verbunden. Projekte, Aufgaben und Finanzen sind da.';
  try { await verbinde(r, t); } catch (e) { text = e.message; }
  await neuLaden(); if (text.startsWith('Verbunden') && S.seite === 'einstellungen') location.hash = '#/uebersicht'; else render();
  toast(text);
};
AKT.abEinsetzen = async () => { try { const t = (await navigator.clipboard.readText()).trim(); if (/^(github_pat_|gh[a-z]_)\w+$/.test(t)) $('#aT').value = t; else toast('In der Zwischenablage liegt kein Schlüssel. Kopier ihn am anderen Gerät noch einmal.'); } catch { $('#aT')?.focus(); toast('Setz ihn von Hand ein: ins Feld klicken und einfügen.'); } };
/* Zweites Gerät: Der Schlüssel wandert über Apples gemeinsame Zwischenablage, nie über einen Link oder ins Netz */
AKT.abTeilen = () => dialog(`<form method="dialog"><h2>Weiteres Gerät verbinden</h2><ol class="m-schritte">
    <li><button type="button" class="knopf" data-akt="abKopier">Schlüssel kopieren</button></li>
    <li>Am anderen Gerät die Zentrale öffnen und auf <b>Abgleich einrichten</b> gehen.</li><li><b>Einsetzen</b>, dann <b>Verbinden</b>.</li></ol>
    <p class="ruhig">iPhone und Mac teilen sich die Zwischenablage, wenn beide mit demselben Apple-Account angemeldet, in der Nähe und WLAN und Bluetooth an sind. Mach es gleich, nach kurzer Zeit verfällt sie. Schick den Schlüssel nicht per Nachricht.</p><div class="reihe ende"><button class="knopf leise" value="">Schließen</button></div></form>`);
AKT.abKopier = async z => { try { await navigator.clipboard.writeText(AB.cfg.token); z.textContent = 'Kopiert'; toast('Jetzt am anderen Gerät einsetzen.'); } catch { toast('Kopieren hat nicht geklappt.'); } };
AKT.abJetzt = async () => { await allesGespeichert(); await gleicheAb(true); toast(AB.zustand === 'gut' ? 'Alles abgeglichen.' : AB.text); };
AKT.abAus = async () => { if (await frage('Verbindung trennen?', 'Deine Daten bleiben auf diesem Gerät und im Repository. Der Schlüssel wird hier gelöscht.', 'Trennen')) { await trenne(); render(); } };
/* Instagram: Den Schlüssel erzeugt nur Jamie selbst, er landet als Geheimnis im privaten Repository und nie in der App. */
AKT.igEin = () => { const repo = 'https://github.com/' + esc(AB.cfg?.repo || 'Jamieriedel/hinoko-daten'), a = (u, t) => `<a class="link" href="${u}" target="_blank" rel="noopener">${t}</a>`; dialog(`<form method="dialog"><h2>Instagram verbinden</h2><ol class="m-schritte">
    <li>Dein Instagram-Konto muss ein <b>Business- oder Creator-Konto</b> sein.</li>
    <li>${a('https://developers.facebook.com/apps/', 'Bei Meta eine App anlegen')}. Anwendungsfall: <b>Manage messaging &amp; content on Instagram</b>. Dein Unternehmensportfolio auswählen.</li>
    <li><b>Use cases → Customize → API setup with Unified login → Create new configuration.</b> Unter „Edit permissions“ <b>instagram_manage_insights</b> ergänzen, dann „Use this configuration“.</li>
    <li><b>Generate access tokens → Add account:</b> hinoko.coffee einladen. Die Einladung ${a('https://www.instagram.com/', 'auf Instagram im Browser')} annehmen: Einstellungen → Website-Berechtigungen → Apps und Websites → Tester-Einladungen. Danach <b>Generate token</b> und kopieren.</li>
    <li>${a(repo + '/settings/secrets/actions/new', 'Als Geheimnis auf GitHub speichern')}, Name: <b>IG_TOKEN</b>.</li>
    <li>${a(repo + '/actions/workflows/instagram.yml', 'Den ersten Abruf starten')} mit „Run workflow“. Danach läuft er jeden Morgen.</li></ol>
    <p class="ruhig">Am besten am Mac, einmalig etwa 30 Minuten.${AB.cfg ? '' : ' Damit die Zahlen hier erscheinen, muss auch der Abgleich eingerichtet sein.'}</p><div class="reihe ende"><button class="knopf" value="">Schließen</button></div></form>`, 'breit'); };
/* Meldet sich, bevor der Schlüssel abläuft oder wenn der tägliche Abruf stockt */
const igProblem = () => !S.insta ? '' : S.insta.ablauf && abstand(S.insta.ablauf) <= 14 ? `Der Schlüssel gilt bis ${fmtVoll(S.insta.ablauf)}` : abstand(S.insta.stand.slice(0, 10)) < -3 ? `Seit dem ${fmtVoll(S.insta.stand.slice(0, 10))} kommt nichts Neues` : '';
/* Sichtbar auf jeder Seite, sobald der Abgleich wirklich gestört ist. Offline ist keine Störung. */
const abWarnung = () => `<div id="abWarnung">${AB.cfg && AB.zustand === 'fehler' ? `<section class="sh-warn"><p><b>Der Abgleich ist gestört.</b> ${esc(AB.text)}</p><button class="sh-link" data-akt="${/schlüssel/i.test(AB.text) ? 'abEin' : 'abJetzt'}">${/schlüssel/i.test(AB.text) ? 'Neuen Schlüssel eintragen' : 'Noch einmal versuchen'}</button></section>` : ''}</div>`;

/* ---------- Sicherung als Datei ---------- */

AKT.sichExport = async () => {
  allesRaus(); await Promise.all(unterwegs);
  const d = { art: 'hinoko-postzentrale', stand: new Date().toISOString(), plan: await liesPlan(), shop: S.shop, finanzen: S.finanzen, strategie: S.strategie };
  ladeHerunter(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }), `zentrale-sicherung-${heute()}.json`);
};
async function planErsetzen(plan) {
  await allesGespeichert(); await sende('/api/sicherung');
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
    let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('Das ist keine Sicherung der Agentenzentrale.'); }
    if (d.videos && d.einstellungen) d = { art: 'hinoko-postzentrale', plan: d };          // plan.json aus der früheren Mac-Version
    if (d.art !== 'hinoko-postzentrale' || !(d.plan || d.shop || d.finanzen || d.strategie)) throw new Error('Das ist keine Sicherung der Agentenzentrale.');
    if (d.plan && !await frage('Sicherung einspielen?', `${mehrzahl(Object.keys(d.plan.frei || {}).length, 'Beitrag', 'Beiträge')} und deine Eingaben ersetzen den jetzigen Stand${AB.cfg ? ' auf allen Geräten' : ''}. Vorher wird er gesichert.`, 'Einspielen', '')) return;
    if (d.shop?.monate) await kvSchreib('shop', d.shop); if (d.finanzen?.ausgaben) await kvSchreib('finanzen', d.finanzen); if (d.strategie?.vorhaben) await kvSchreib('strategie', d.strategie);
    if (d.plan) await planErsetzen(d.plan); else { await neuLaden(); render(); }
    toast('Eingespielt.');
  } catch (e) { toast(e.message); }
};
AKT.sichZurueck = async z => {
  const s = (await kvLies('sicherungen') || []).find(x => x.name === z.dataset.n); if (!s) return;
  if (await frage('Auf diesen Stand zurück?', `Alles, was du danach geändert hast, wird ersetzt${AB.cfg ? ', auf allen Geräten' : ''}. Der jetzige Stand wird vorher gesichert.`, 'Zurückspielen', '')) { await planErsetzen(s.plan); toast('Zurückgespielt.'); }
};
AKT.sichern = async () => { await allesGespeichert(); const j = await sende('/api/sicherung'); S.sicherungen = j.sicherungen; render(); toast('Sicherung angelegt.'); };

/* ---------- Einstellungen ---------- */

const sichName = n => { const m = n.match(/^plan-(\d{4}-\d\d-\d\d)(?:T(\d\d)(\d\d))?/); return m ? `${fmtTag.format(tag(m[1]))}${m[2] ? `, ${m[2]}:${m[3]} Uhr` : ''}` : n; };
SEITEN.einstellungen = {
  titel: 'Einstellungen',
  render() {
    const tage = sendetage(), k = S.konten.ig;
    return `<div class="sh"><div class="sh-unten gleich">
      <section class="sh-karte"><h2>Abgleich</h2>${AB.cfg
        ? `<p class="m-zustand"><i data-ab="${AB.zustand}">${abText()}</i></p><p class="ruhig">${esc(AB.cfg.repo)}. Videos bleiben auf dem Gerät, auf dem du sie hinzugefügt hast.</p><p class="m-fehler" id="abFehler" ${['fehler', 'offline'].includes(AB.zustand) ? '' : 'hidden'}>${esc(AB.text)}</p>
          <div class="reihe"><button class="knopf" data-akt="abJetzt">Jetzt abgleichen</button><button class="knopf leise" data-akt="abTeilen">Weiteres Gerät verbinden</button><button class="link" data-akt="abEin">Neuer Schlüssel</button><button class="link" data-akt="abAus">Trennen</button></div>`
        : `<p>Verbinde die App mit deinem privaten GitHub-Repository. Dann siehst du auf iPhone und Mac denselben Stand.</p><div class="reihe"><button class="knopf" data-akt="abEin">Abgleich einrichten</button></div>`}</section>
      <section class="sh-karte"><h2>Automatisch</h2><ul class="auto">
          <li class="${S.shop ? 'da' : ''}"><div><b>Shopify</b><span>${S.shop ? `Stand ${fmtVoll(S.shop.stand)}. Neu jeden Montagmorgen` : AB.cfg ? 'Noch keine Zahlen im Repository' : 'Erscheint, sobald der Abgleich eingerichtet ist'}</span></div></li>
          <li class="${S.insta ? 'da' : ''}"><div><b>Instagram</b><span>${S.insta ? `Stand ${fmtVoll(S.insta.stand.slice(0, 10))}, ${mehrzahl(S.insta.posts.length, 'Beitrag', 'Beiträge')}. Neu jeden Morgen${igProblem() ? `. ${igProblem()}` : ''}` : 'Noch nicht eingerichtet'}</span></div>${S.insta && !igProblem() ? '' : '<button class="knopf klein leise" data-akt="igEin">Einrichten</button>'}</li></ul></section>
      <section class="sh-karte"><h2>Sendeplan</h2><p class="ruhig">An diesen Tagen willst du posten. Daran misst die App freie Tage.</p>
        <div class="chipwahl woche">${WT.map((t, i) => `<label><input type="checkbox" data-wechsel="einstTag" value="${i}" ${tage.includes(i) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <label class="m-feld">Übliche Uhrzeit<input type="time" data-wechsel="einstZeit" value="${S.einstellungen.zeit || '18:00'}"></label>
        <div class="reihe"><button class="knopf leise" data-akt="inKalender">Termine in meinen Kalender</button></div><p class="ruhig">Dein Handy erinnert dich dann zur Sendezeit.</p></section>
      <section class="sh-karte"><h2>Instagram</h2>
        <label class="m-feld">Name<input type="text" data-wechsel="konto" data-feld="name" value="${esc(k.name || '')}" placeholder="@name" autocapitalize="off" autocorrect="off"></label>
        <label class="m-feld">Link zum Profil<input type="url" data-wechsel="konto" data-feld="link" value="${esc(k.link || '')}" placeholder="https://"></label>
        <label class="m-feld">Baustein für Captions<textarea rows="3" data-wechsel="einstBaustein" placeholder="Zum Beispiel deine festen Hashtags">${esc(S.einstellungen.baustein || '')}</textarea></label><p class="ruhig">Den Baustein hängst du im Beitrag mit einem Tipp an die Caption.</p></section>
      <section class="sh-karte"><h2>Diese App</h2>${istApp() ? `<p>Läuft als eigene App ${istMac() ? 'auf deinem Mac' : 'auf deinem Homebildschirm'}.</p>${zahlKnopf()}` : istMac() ? '<div class="reihe"><button class="knopf" data-akt="macEin">Als Mac-App ins Dock</button></div>' : installText()}<p class="ruhig" id="mSpeicher"></p>
        <div class="reihe"><button class="knopf leise" data-akt="appNeu">Nach Update suchen</button><button class="link nur-maus" data-akt="tasten">Tasten</button></div></section>
      <section class="sh-karte"><h2>Sicherungen</h2><p class="ruhig">Einmal am Tag von selbst, außerdem vor jedem Löschen und Einspielen.</p>
        <ul class="m-sich">${S.sicherungen.slice(0, 5).map(n => `<li><span>${esc(sichName(n))}</span><button class="link" data-akt="sichZurueck" data-n="${esc(n)}">Zurückspielen</button></li>`).join('') || '<li>Noch keine Sicherung.</li>'}</ul>
        <div class="reihe"><button class="knopf leise" data-akt="sichern">Jetzt sichern</button><button class="knopf leise" data-akt="sichExport">Als Datei</button><label class="knopf leise">Datei einspielen<input type="file" accept=".json,application/json" data-wechsel="sichImport"></label></div></section>
      <section class="sh-karte"><h2>Beiträge als Tabelle</h2><p class="ruhig">Exportieren, in Numbers oder Excel Termine und Captions ändern, wieder einlesen. Du siehst jede Änderung vorher.</p>
        <div class="reihe"><button class="knopf leise" data-akt="exportCsv">Exportieren</button><label class="knopf leise">Einlesen<input type="file" accept=".csv,text/csv" data-wechsel="csvDatei"></label></div></section></div></div>`;
  },
  async nach() {
    abAnzeigen();
    const s = await navigator.storage?.estimate?.().catch(() => null), fest = await navigator.storage?.persisted?.().catch(() => false), e = $('#mSpeicher');
    if (s && e) e.textContent = `Belegt ${(s.usage / 1048576).toFixed(s.usage > 1e8 ? 0 : 1).replace('.', ',')} MB auf diesem Gerät.${fest ? '' : ' Der Browser darf den Speicher bei Platzmangel leeren, nutze deshalb den Abgleich.'}`;
  },
};
const installText = () => istIos() ? '<p>In Safari auf <b>Teilen</b> und dann <b>Zum Home-Bildschirm</b> tippen. Richte den Abgleich danach in der neuen App ein, sie hat einen eigenen Speicher.</p>'
  : MI.prompt ? '<p><button class="knopf" data-akt="installieren">App installieren</button></p>' : '<p>Im Menü des Browsers auf „App installieren“ tippen.</p>';
const MI = { prompt: null };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); MI.prompt = e; if (S.seite === 'einstellungen') render(); });
AKT.installieren = async () => { const p = MI.prompt; MI.prompt = null; if (p) await p.prompt(); render(); };

/* Hinweis, solange noch keine Daten da sind */
function startHinweis() {
  if (AB.cfg) return abWarnung();
  if (S.shop || !['uebersicht', 'strategie', 'projekte', 'finanzen'].includes(S.seite)) return '';
  if (istIos() && !istApp()) return `<section class="m-start"><div><b>Zuerst auf den Homebildschirm</b>${installText()}</div></section>`;
  return '<section class="m-start"><div><b>Dieses Gerät ist noch nicht verbunden</b><p>Danach sind deine Projekte, Agenten, Aufgaben und Finanzen auch hier.</p></div><button class="knopf" data-akt="abEin">Abgleich einrichten</button></section>';
}

EIN.einstZeit = z => { S.einstellungen.zeit = z.value || '18:00'; speichereEinstellungen(); toast('Gespeichert.'); };
EIN.einstTag = () => { S.einstellungen.tage = $$('input[data-wechsel=einstTag]:checked').map(x => Number(x.value)); speichereEinstellungen(); };
EIN.einstBaustein = z => { S.einstellungen.baustein = z.value.trim(); speichereEinstellungen(); toast('Gespeichert.'); };
EIN.konto = z => { S.konten.ig[z.dataset.feld] = z.value.trim(); speichereKonten(); toast('Gespeichert.'); };

/* ---------- Aktualisierung der App ---------- */

const SW = { reg: null, neu: false };
function appFrisch() { if (SW.neu && !beschaeftigt()) location.reload(); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let erst = !navigator.serviceWorker.controller;   // der allererste Start ist kein Update
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { SW.reg = r; }).catch(e => console.warn('Offline-Modus nicht verfügbar', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (erst) { erst = false; return; } SW.neu = true; setTimeout(appFrisch, 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { SW.reg?.update().catch(() => {}); appFrisch(); } });
}
AKT.appNeu = async () => { try { await SW.reg?.update(); toast(SW.reg?.installing || SW.reg?.waiting ? 'Update wird geladen …' : 'Du hast die neueste Version.'); } catch { toast('Dafür brauchst du Internet.'); } };
