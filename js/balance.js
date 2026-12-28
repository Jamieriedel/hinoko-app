'use strict';
/* Agentenzentrale · Balance: Wochenblick über vier Bereiche und der Feierabend.
   S.einstellungen.balance = { namen: { menschen: 'Vivi' }, tage: [{ id: Tag, m: { ruhe: 1 } }], still: { ruhe: Tag }, rh: { ruhe: 'n2' }, fokus: { w: Montag, m: { ruhe: 1, projekte: -1 } } }
   Rhythmus: p2 = höchstens zwei Tage Pause, n1 = mindestens einmal pro Woche, aus = egal. Bewegung lässt sich auch im Trainingsplan einstellen. Der Fokus gilt nur für die laufende Woche.
   Projekte und Bewegung füllen sich selbst: aus erledigten Aufgaben und aus dem Training. Alles lässt sich auch antippen.
   S.einstellungen.feierabend = Zeitpunkt. Er gilt bis fünf Uhr morgens, auf allen Geräten.
   Mit Absicht ohne Punkte, Prozente und Serien: Balance soll keine Aufgabe werden. */

const BEREICHE = [['projekte', 'Projekte', '#EA9770'], ['bewegung', 'Bewegung', '#BBCBBC'], ['menschen', 'Menschen', '#EFADAF'], ['ruhe', 'Ruhe', '#B7C4EA']];
const BAL_RAT = { bewegung: 'Eine Runde um den Block reicht schon.', menschen: 'Wer würde sich über eine Nachricht von dir freuen?', ruhe: 'Such dir einen Abend ohne Plan aus.' };
const balDaten = () => { const b = S.einstellungen.balance ??= {}; b.namen ??= {}; b.tage ??= []; b.still ??= {}; b.rh ??= {}; return b; };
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
/* ---------- Rhythmus und Fokus ---------- */

const BAL_RH = { projekte: 'n1', bewegung: 'p2', menschen: 'n1', ruhe: 'n1' };
const balMontag = () => iso(montag(tag(balHeute())));
const balFokus = k => { const f = balDaten().fokus; return f?.w === balMontag() ? f.m?.[k] || 0 : 0; };
/* Mehr Fokus: ein Tag weniger Pause oder zwei Mal mehr pro Woche. Weniger: Diese Woche erinnert nichts daran. */
function balRhythmus(k) {
  const r = balDaten().rh[k] || BAL_RH[k], n = +r.slice(1), f = balFokus(k);
  return f < 0 || r === 'aus' ? null : r[0] === 'p' ? { p: f ? Math.max(1, n - 1) : n } : { n: f ? Math.min(7, n + 2) : n };
}
/* Tage seit dem letzten Mal, heute = 0 */
const balSeit = k => { const h = tag(balHeute()); for (let i = 0; i < 60; i++) if (balDa(k, iso(plusTage(h, -i)))) return i; return null; };
/* Wäre der Bereich heute gut? Bei „pro Woche“ so früh, dass es ohne Stress noch klappt: für ein Mal ab Freitag. */
function balDran(k) {
  const r = balRhythmus(k), seit = balSeit(k); if (!r || seit === 0) return null;
  if (r.p) return seit === null || seit > r.p ? { k, seit } : null;
  const h = balHeute(), mo = tag(balMontag()), i = Math.round((tag(h) - mo) / 864e5), n = Array.from({ length: i + 1 }, (_, j) => iso(plusTage(mo, j))).filter(d => balDa(k, d)).length;
  return n < r.n && 7 - i <= 2 * (r.n - n) + 1 ? { k, n, soll: r.n } : null;
}
/* Höchstens ein Hinweis auf einmal, Fokus zuerst. „Okay“ heißt: für heute gut. */
function balHinweis() {
  const b = balDaten(), h = balHeute(), l = ['bewegung', 'menschen', 'ruhe', 'projekte'].map(balDran).filter(x => x && b.still[x.k] !== h && !(x.k === 'bewegung' && x.seit === null)).sort((x, y) => balFokus(y.k) - balFokus(x.k))[0];
  if (l) {
    const n = balName(l.k), rat = b.namen[l.k] ? '' : ' ' + (BAL_RAT[l.k] || '');
    if (l.seit !== undefined) return { k: l.k, t: `${n}: seit ${mehrzahl(l.seit - 1, 'Tag', 'Tagen')} Pause. ${l.k === 'bewegung' && trNaechste() ? `Heute passt ${trNaechste().t}, notfalls in der kurzen Version.` : 'Heute wäre gut.'}` };
    return { k: l.k, t: (l.n ? `${n}: diese Woche ${l.n} von ${l.soll} Mal dabei.` : `${n}: diese Woche noch nicht dabei.`) + rat };
  }
  const viel = Array.from({ length: 7 }, (_, i) => iso(plusTage(tag(h), -i))).filter(d => balDa('projekte', d)).length;
  return viel >= 6 && balFokus('projekte') < 1 && b.still.projekte !== h ? { k: 'projekte', t: `${balName('projekte')}: an ${viel} der letzten 7 Tage dabei. Ein Tag ohne wäre nur fair.` } : null;
}
/* Für die Trainingskarte: Pause genießen oder wieder dran? */
function balPause() {
  const r = balRhythmus('bewegung'), seit = balSeit('bewegung'); if (!r?.p || seit === null) return '';
  if (seit > r.p) return seit === r.p + 1 ? 'Genug Pause, heute wäre gut' : `Seit ${seit - 1} Tagen Pause, heute wäre gut`;
  const bis = plusTage(tag(balHeute()), r.p + 1 - seit), n = r.p + 1 - seit;
  return `${seit ? 'Pause ist okay' : 'Heute schon bewegt'}, spätestens ${n === 1 ? 'morgen' : `am ${new Intl.DateTimeFormat('de-DE', { weekday: 'long' }).format(bis)}`} wieder`;
}
AKT.balOk = z => { balDaten().still[z.dataset.k] = balHeute(); speichereEinstellungen(); bleib(); };
function balWoche() {
  const h = balHeute(), mo = montag(tag(h)), tage = Array.from({ length: 7 }, (_, i) => iso(plusTage(mo, i))), frei = feierabend(), w = frei ? null : balHinweis(), dran = new Set(frei ? [] : BEREICHE.map(b => b[0]).filter(balDran)), mehr = BEREICHE.filter(b => balFokus(b[0]) > 0).map(b => balName(b[0])), weniger = BEREICHE.filter(b => balFokus(b[0]) < 0).map(b => balName(b[0]));
  return `<section class="bl"><div class="bl-k"><h2>Deine Woche</h2><button class="sh-link" data-akt="balNamen">Anpassen</button></div>
    <div class="ba-g"><span></span>${tage.map((d, i) => `<span class="ba-t ${d === h ? 'jetzt' : ''}">${WT[i]}</span>`).join('')}
    ${BEREICHE.map(([k, , f]) => `<b ${balFokus(k) > 0 ? `class="ba-m" style="--f:${f}"` : balFokus(k) < 0 ? 'class="ba-l"' : ''}>${esc(balName(k))}</b>${tage.map((d, i) => d > h ? '<i class="zu"></i>' : `<button data-akt="balTag" data-k="${k}" data-d="${d}" ${d === h && dran.has(k) ? 'class="dran"' : ''} aria-pressed="${balDa(k, d)}" aria-label="${esc(balName(k))}, ${WT[i]}${d === h && dran.has(k) ? ', wäre heute gut' : ''}" style="--f:${f}"></button>`).join('')}`).join('')}</div>
    ${mehr.length || weniger.length || dran.size ? `<p class="ba-z">${[mehr.length && `Mehr Fokus: ${esc(mehr.join(', '))}`, weniger.length && `Weniger: ${esc(weniger.join(', '))}`, dran.size && '<i></i>wäre heute gut'].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</p>` : ''}
    ${w ? `<div class="ba-h"><p>${esc(w.t)}</p><button data-akt="balOk" data-k="${w.k}">Okay</button></div>` : ''}</section>`;
}
AKT.balNamen = async () => {
  const b = balDaten(), rh = ['p1', 'p2', 'p3', 'p4', 'p5', 'p7', 'n1', 'n2', 'n3', 'n4', 'n5', 'aus'];
  const ok = await dialog(`<form method="dialog"><h2 tabindex="-1" autofocus>Was brauchst du gerade?</h2><p>Gilt bis Sonntag, danach ist wieder alles normal.</p>
    ${BEREICHE.map(([k]) => `<fieldset class="ba-w"><legend>${esc(balName(k))}</legend><div class="chipwahl">${[[-1, 'Weniger'], [0, 'Normal'], [1, 'Mehr']].map(([w, t]) => `<label><input type="radio" name="bF-${k}" value="${w}" ${balFokus(k) === w ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`).join('')}
    <details class="klapp"><summary>Was normal ist</summary><p>Pausentage sind das Maximum, „pro Woche“ ist das Minimum.</p>${BEREICHE.map(([k, t]) => `<div class="m-zwei ba-r"><label class="m-feld">${t}<input type="text" id="bN-${k}" maxlength="14" value="${esc(balName(k))}" placeholder="${t}" autocomplete="off"></label><label class="m-feld">Rhythmus<select id="bR-${k}">${rh.map(r => `<option value="${r}" ${(b.rh[k] || BAL_RH[k]) === r ? 'selected' : ''}>${r === 'aus' ? 'Egal' : r[0] === 'p' ? mehrzahl(+r[1], 'Tag Pause', 'Tage Pause') : `${r[1]}× pro Woche`}</option>`).join('')}</select></label></div>`).join('')}</details>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok !== 'ja') return;
  const n = {}, r = {}, m = {};
  for (const [k, t] of BEREICHE) { const w = $('#bN-' + k).value.trim(), z = $('#bR-' + k).value, f = Number($(`input[name="bF-${k}"]:checked`).value); if (w && w !== t) n[k] = w; if (z !== BAL_RH[k]) r[k] = z; if (f) m[k] = f; }
  b.namen = n; b.rh = r; b.fokus = { w: balMontag(), m }; b.still = {}; speichereEinstellungen(); bleib();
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
