'use strict';
/* Agentenzentrale · Balance: Wochenblick über vier Bereiche und der Feierabend.
   S.einstellungen.balance = { namen: { menschen: 'Vivi' }, tage: [{ id: Tag, m: { ruhe: 1 } }], still: { ruhe: Tag } }
   Projekte und Bewegung füllen sich selbst: aus erledigten Aufgaben und aus dem Training. Alles lässt sich auch antippen.
   S.einstellungen.feierabend = Zeitpunkt. Er gilt bis fünf Uhr morgens, auf allen Geräten.
   Mit Absicht ohne Punkte, Prozente und Serien: Balance soll keine Aufgabe werden. */

const BEREICHE = [['projekte', 'Projekte', '#EA9770'], ['bewegung', 'Bewegung', '#BBCBBC'], ['menschen', 'Menschen', '#EFADAF'], ['ruhe', 'Ruhe', '#B7C4EA']];
const BAL_RAT = { bewegung: 'Eine Runde um den Block reicht schon.', menschen: 'Wer würde sich über eine Nachricht von dir freuen?', ruhe: 'Such dir einen Abend ohne Plan aus.' };
const balDaten = () => { const b = S.einstellungen.balance ??= {}; b.namen ??= {}; b.tage ??= []; b.still ??= {}; return b; };
const balName = k => balDaten().namen[k] || BEREICHE.find(b => b[0] === k)[1];
const balHeute = () => iso(new Date(Date.now() - 5 * 36e5));   // vor fünf Uhr morgens zählt noch der Abend davor
const balAuto = (k, d) => k === 'projekte' ? aufgaben().some(x => x.f === d) : k === 'bewegung' ? trDaten().logs.some(l => l.d === d) : false;
const balDa = (k, d) => balAuto(k, d) || !!balDaten().tage.find(t => t.id === d)?.m[k];

/* ---------- Wochenblick ---------- */

AKT.balTag = z => {
  const { k, d } = z.dataset, b = balDaten(); if (balAuto(k, d)) return toast(k === 'projekte' ? 'Kommt aus deinen erledigten Aufgaben.' : 'Kommt aus deinem Training.');
  let t = b.tage.find(x => x.id === d); if (!t) b.tage.push(t = { id: d, m: {} });
  if (t.m[k]) delete t.m[k]; else t.m[k] = 1;
  speichereEinstellungen(); bleib();
};
/* Höchstens ein Hinweis, frühestens nach einer Woche, und nach „Okay“ sieben Tage Ruhe */
function balHinweis() {
  const b = balDaten(), h = balHeute(), seit = d => Math.round((tag(h) - tag(d)) / 864e5), start = b.tage.map(t => t.id).sort()[0];
  if (!start || seit(start) < 7) return null;
  const darf = k => !b.still[k] || seit(b.still[k]) >= 7, letzte7 = Array.from({ length: 7 }, (_, i) => iso(plusTage(tag(h), -i))), viel = letzte7.filter(d => balDa('projekte', d)).length;
  if (viel >= 6 && darf('projekte')) return { k: 'projekte', t: `${balName('projekte')} gab’s an ${viel} der letzten 7 Tage. Ein Tag ohne wäre nur fair.` };
  const l = ['menschen', 'ruhe', 'bewegung'].filter(darf).map(k => { let n = 0; while (n < seit(start) && !balDa(k, iso(plusTage(tag(h), -n)))) n++; return { k, n }; }).filter(x => x.n >= 7).sort((x, y) => y.n - x.n)[0];
  return l ? { k: l.k, t: `${balName(l.k)} kam seit ${l.n} Tagen nicht vor.${b.namen[l.k] ? '' : ' ' + BAL_RAT[l.k]}` } : null;
}
AKT.balOk = z => { balDaten().still[z.dataset.k] = balHeute(); speichereEinstellungen(); bleib(); };
function balWoche() {
  const h = balHeute(), mo = montag(tag(h)), tage = Array.from({ length: 7 }, (_, i) => iso(plusTage(mo, i))), w = balHinweis();
  return `<section class="bl"><div class="bl-k"><h2>Deine Woche</h2><button class="sh-link" data-akt="balNamen">Ändern</button></div>
    <div class="ba-g"><span></span>${tage.map((d, i) => `<span class="ba-t ${d === h ? 'jetzt' : ''}">${WT[i]}</span>`).join('')}
    ${BEREICHE.map(([k, , f]) => `<b>${esc(balName(k))}</b>${tage.map((d, i) => d > h ? '<i class="zu"></i>' : `<button data-akt="balTag" data-k="${k}" data-d="${d}" aria-pressed="${balDa(k, d)}" aria-label="${esc(balName(k))}, ${WT[i]}" style="--f:${f}"></button>`).join('')}`).join('')}</div>
    ${w ? `<div class="ba-h"><p>${esc(w.t)}</p><button data-akt="balOk" data-k="${w.k}">Okay</button></div>` : ''}</section>`;
}
AKT.balNamen = async () => {
  const ok = await dialog(`<form method="dialog"><h2 tabindex="-1" autofocus>Was dir wichtig ist</h2><p>Vier Bereiche, die du im Blick behalten willst. Der erste füllt sich aus erledigten Aufgaben, der zweite aus dem Training.</p>${BEREICHE.map(([k, t]) => `<label class="m-feld">${t}<input type="text" id="bN-${k}" maxlength="14" value="${esc(balName(k))}" placeholder="${t}" autocomplete="off"></label>`).join('')}<div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok !== 'ja') return;
  const n = {}; for (const [k, t] of BEREICHE) { const w = $('#bN-' + k).value.trim(); if (w && w !== t) n[k] = w; }
  balDaten().namen = n; speichereEinstellungen(); bleib();
};

/* ---------- Feierabend ---------- */

function feierabend() {
  const t = S.einstellungen?.feierabend; if (!t) return false;
  const an = new Date(t), bis = new Date(an); bis.setHours(5, 0, 0, 0); if (bis <= an) bis.setDate(bis.getDate() + 1);
  return Date.now() >= an - 6e5 && Date.now() < bis;
}
/* Was im Feierabend offen bleibt: Startseite, Training und Einstellungen */
const feierErlaubt = s => !feierabend() || !s || s === 'uebersicht' || s === 'einstellungen' || (SEITEN[s] && kraftSeite(s));
AKT.feierAn = () => { S.einstellungen.feierabend = new Date().toISOString(); speichereEinstellungen(); if (location.hash && location.hash !== '#/uebersicht') location.hash = '#/uebersicht'; else route(); };
AKT.feierAus = () => { S.einstellungen.feierabend = ''; speichereEinstellungen(); route(); };
function feierSeite() {
  const h = balHeute();
  return `<div class="h2"><div class="h-z"><section class="held hz kr-held"><div><span class="sh-label">Bis morgen früh</span><h2>Für heute reicht’s.</h2><p>Aufgaben, Zahlen und Projekte sind weg. Deine Agenten kommen ohne dich klar.</p></div><svg class="kr-fig f-hinoko ba-n" viewBox="-50 -104 100 108" width="84" height="91" aria-hidden="true"><g class="we-f schlaf f-hinoko"><g class="fi">${weBild('hinoko', 0, 'schlaf')}</g></g></svg></section>
      <section class="bl"><div class="bl-k"><h2>Was war heute dabei?</h2></div><div class="ba-c">${BEREICHE.map(([k, , f]) => `<button data-akt="balTag" data-k="${k}" data-d="${h}" aria-pressed="${balDa(k, h)}" style="--f:${f}">${esc(balName(k))}</button>`).join('')}</div></section>
      <section class="bl"><div class="bl-k"><h2>Noch was im Kopf?</h2></div>${schnellFeld()}<p class="ruhig">Schreib’s auf und lass es los. Morgen steht es bei deinen Aufgaben.</p></section></div>
    <div class="h-p">${balWoche()}<div class="reihe"><a class="knopf leise" href="#/training">Training</a><button class="link leise" data-akt="feierAus">Doch noch mal rein</button></div></div></div>`;
}
/* Morgens um fünf geht es von selbst wieder auf */
let feierWar = null;
setInterval(() => { if (!S.einstellungen) return; const j = feierabend(); if (feierWar !== null && j !== feierWar && !beschaeftigt()) { feierWar = j; route(); } else if (feierWar === null) feierWar = j; }, 15000);
