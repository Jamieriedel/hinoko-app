'use strict';
/* Zentrale · Training: Trainingspläne, Training Satz für Satz, Verlauf.
   Pläne und fertige Einheiten liegen in S.einstellungen.training und gehen mit dem Abgleich auf alle Geräte.
   Die laufende Einheit liegt nur auf diesem Gerät (kv „training-lauf“), damit nicht jeder Satz einen Abgleich auslöst.
   plaene: [{ id, t, einheiten: [{ k, t, ueb: [{ u, s: Sätze, w: [von, bis] }] }] }]   logs: [{ id, d, z, min, p, e, t, ueb: [{ u, s: [[kg, wdh]] }], n }]
   In einer Übung steht g für das Gefühl danach (l locker, p passt, s am Limit). Andere Sportarten sind Einheiten mit art: 'sport' und leerer Übungsliste.
   ue: { Übung: { n: Notiz, s: Schritt in kg, z: Zielgewicht } }   koerper: [{ id: Tag, kg }]   ziel: Einheiten pro Woche
   Feste Wochentage gibt es nicht: Dran ist immer die Einheit nach der letzten. */

/* ---------- Übungen ---------- */

/* Kürzel | Name | Gruppe | Art. Art: k = Kurzhanteln (Gewicht je Hantel, zählt doppelt), g = eigenes Körpergewicht, s = Sekunden statt Wiederholungen */
const UEBUNGEN = `bank|Bankdrücken|Brust
schraegkh|Schrägbankdrücken Kurzhanteln|Brust|k
bankkh|Bankdrücken Kurzhanteln|Brust|k
schraeg|Schrägbankdrücken|Brust
brustm|Brustpresse|Brust
butterfly|Butterfly|Brust
kabelzug|Cable Cross|Brust
liege|Liegestütze|Brust|g
dipsb|Dips, vorgebeugt|Brust|g
latzug|Latzug|Rücken
ruderk|Rudern am Kabel|Rücken
ruderl|Rudern Langhantel|Rücken
ruderm|Rudermaschine, Brust gestützt|Rücken
ruderkh|Rudern Kurzhanteln|Rücken|k
klimm|Klimmzüge|Rücken|g
latueber|Überzüge am Kabel|Rücken
schulter|Schulterdrücken|Schultern
schulterkh|Schulterdrücken Kurzhanteln|Schultern|k
schulterm|Schulterpresse|Schultern
seit|Seitheben|Schultern|k
seitk|Seitheben am Kabel|Schultern
facepull|Face Pulls|Schultern
reverse|Reverse Butterfly|Schultern
beuge|Kniebeuge|Beine
presse|Beinpresse|Beine
frontb|Frontkniebeuge|Beine
hack|Hackenschmidt|Beine
goblet|Goblet Squat|Beine
strecker|Beinstrecker|Beine
ausfall|Ausfallschritte|Beine|k
bulgar|Bulgarian Split Squat|Beine|k
kreuz|Kreuzheben|Beinrückseite und Po
rumaen|Rumänisches Kreuzheben|Beinrückseite und Po
rumaenkh|Rumänisches Kreuzheben Kurzhanteln|Beinrückseite und Po|k
beuger|Beinbeuger|Beinrückseite und Po
hip|Hip Thrust|Beinrückseite und Po
hyper|Rückenstrecker|Beinrückseite und Po|g
wadens|Wadenheben stehend|Waden
wadensi|Wadenheben sitzend|Waden
wadenp|Wadenheben an der Beinpresse|Waden
curl|Bizepscurls Kurzhanteln|Bizeps|k
curlsz|Bizepscurls SZ-Stange|Bizeps
curlk|Bizepscurls am Kabel|Bizeps
hammer|Hammercurls|Bizeps|k
scott|Scottcurls|Bizeps
trizk|Trizepsdrücken am Kabel|Trizeps
trizue|Trizepsdrücken über Kopf|Trizeps
french|French Press|Trizeps
engbank|Enges Bankdrücken|Trizeps
dips|Dips|Trizeps|g
plank|Plank|Bauch|s
crunchk|Crunches am Kabel|Bauch
crunch|Crunches|Bauch|g
beinheb|Beinheben|Bauch|g`.split('\n').map(z => { const [id, t, g, a = ''] = z.split('|'); return { id, t, g, a }; });
/* Übungen mit 20-kg-Stange: Dafür rechnet die App aus, was auf jede Seite kommt */
const STANGE = new Set('bank schraeg ruderl schulter beuge frontb kreuz rumaen hip engbank'.split(' '));
const UE_GRUPPEN = [...new Set(UEBUNGEN.map(x => x.g))];

const ez = (k, t, ...ueb) => ({ k, t, ueb: ueb.map(z => { const [u, s, a, b] = z.split(' '); return { u, s: +s, w: [+a, +b] }; }) });
/* Die wichtigsten Übungen stehen vorn: „Wenig Zeit“ lässt nur die ersten drei übrig */
const VORLAGEN = [
  { id: 'gk', t: 'Ganzkörper', wie: '2 bis 3 Mal pro Woche', einheiten: [ez('a', 'Ganzkörper A', 'beuge 3 6 10', 'bank 3 6 10', 'ruderk 3 8 12', 'seit 2 12 15', 'plank 2 30 60'), ez('b', 'Ganzkörper B', 'kreuz 3 5 8', 'schulter 3 6 10', 'latzug 3 8 12', 'presse 2 10 15', 'beinheb 2 10 15')] },
  { id: 'ou', t: 'Oberkörper und Unterkörper', wie: '3 bis 4 Mal pro Woche', einheiten: [ez('o', 'Oberkörper', 'bank 3 6 10', 'ruderk 3 8 12', 'schulterkh 3 8 12', 'latzug 3 8 12', 'curl 2 10 15', 'trizk 2 10 15'), ez('u', 'Unterkörper', 'presse 4 8 12', 'beuger 3 10 15', 'wadens 3 10 15', 'strecker 3 10 15', 'crunchk 3 10 15')] },
  { id: 'ppl', t: 'Push, Pull, Beine', wie: '3 bis 6 Mal pro Woche', einheiten: [ez('p', 'Push', 'bank 3 6 10', 'schulter 3 8 12', 'schraegkh 3 8 12', 'seit 3 12 15', 'trizk 3 10 15'), ez('l', 'Pull', 'latzug 3 8 12', 'ruderk 3 8 12', 'facepull 3 12 15', 'curl 3 8 12', 'hammer 2 10 15'), ez('b', 'Beine', 'beuge 3 6 10', 'beuger 3 10 15', 'presse 3 8 12', 'wadens 3 10 15', 'beinheb 3 10 15')] },
];

/* ---------- Daten ---------- */

const TR = { lauf: null, mehr: false, uhr: 0, wach: null, form: null };
const trDaten = () => { const t = S.einstellungen.training ??= {}; for (const k of ['plaene', 'eigene', 'logs', 'koerper']) t[k] ??= []; t.ue ??= {}; return t; };
const ueVon = u => UEBUNGEN.find(x => x.id === u) || trDaten().eigene.find(x => x.id === u) || { id: u, t: 'Gelöschte Übung', g: '', a: '' };
const trPlaene = () => trDaten().plaene;
const trPlan = () => trPlaene().find(p => p.id === trDaten().aktiv) || trPlaene()[0];
const trLogs = () => [...trDaten().logs].sort((a, b) => (b.d + b.z).localeCompare(a.d + a.z) || b.id.localeCompare(a.id));   // neueste zuerst
const trPause = () => trDaten().pause ?? 90;
const trSpeichern = t => { speichereEinstellungen(); bleib(); if (t) toast(t); };
const trPlanFest = (p, t) => { p.geaendert = jetztIso(); trSpeichern(t); };

const kgText = n => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(n);
const volText = n => n >= 1e4 ? `${komma(n / 1000)} t` : `${fmtZahl(n)} kg`;
const satzText = (u, [kg, w]) => { const e = ueVon(u).a === 's' ? `${w} Sek.` : w; return kg ? `${kgText(kg)} × ${e}` : ueVon(u).a === 's' ? e : `${w} Wdh.`; };
/* „60 kg × 8, 8, 7“, solange das Gewicht gleich bleibt, sonst jeder Satz einzeln */
const saetzeText = (u, l) => l.length && l.every(s => s[0] === l[0][0]) ? `${l[0][0] ? `${kgText(l[0][0])} kg × ` : ''}${l.map(s => s[1]).join(', ')}${ueVon(u).a === 's' ? ' Sek.' : l[0][0] ? '' : ' Wdh.'}` : l.map(s => satzText(u, s)).join(', ');
const zielText = x => `${x.s} × ${x.w[0] === x.w[1] ? x.w[0] : `${x.w[0]} bis ${x.w[1]}`}${ueVon(x.u).a === 's' ? ' Sek.' : ''}`;
const volumen = l => l.ueb.reduce((n, x) => { const a = ueVon(x.u).a; return a === 's' ? n : n + x.s.reduce((m, [kg, w]) => m + kg * w * (a === 'k' ? 2 : 1), 0); }, 0);
const saetzeZahl = l => l.ueb.reduce((n, x) => n + x.s.length, 0);
/* Besser ist mehr Gewicht, bei gleichem Gewicht mehr Wiederholungen */
const besser = (a, b) => a[0] > b[0] || a[0] === b[0] && a[1] > b[1];
const topSatz = l => l.reduce((b, s) => !b || besser(s, b) ? s : b, null);
/* Alle Bestwerte in zeitlicher Folge. Das erste Mal zählt nicht, da gibt es nichts zu schlagen. */
function trBestwerte() {
  const top = {}, aus = [];
  for (const l of trLogs().reverse()) for (const x of l.ueb) { const s = topSatz(x.s); if (!s) continue; if (top[x.u] && besser(s, top[x.u])) aus.push({ l, u: x.u, s }); if (!top[x.u] || besser(s, top[x.u])) top[x.u] = s; }
  return aus.reverse();
}
const letztesMal = (u, ohne) => { for (const l of trLogs()) { if (l.id === ohne) continue; const x = l.ueb.find(y => y.u === u); if (x?.s.length) return { l, s: x.s }; } return null; };
function trNaechste(p = trPlan()) {
  if (!p?.einheiten.length) return null;
  const l = trLogs().find(x => x.p === p.id && p.einheiten.some(e => e.k === x.e)), i = l ? p.einheiten.findIndex(e => e.k === l.e) : -1;
  return p.einheiten.map((_, j) => p.einheiten[(i + 1 + j) % p.einheiten.length]).find(e => e.ueb.length) || null;   // leere Einheiten kommen nicht dran
}
const kraftLogs = () => trLogs().filter(l => l.ueb.length);
const ueSet = u => trDaten().ue[u] || {};
const schritt = u => ueSet(u).s || (ueVon(u).a === 'k' ? 2 : 2.5);
/* Wie die Übung im Plan steht, sonst mit üblichen Werten */
const ueZiel = u => [trPlan(), ...trPlaene()].flatMap(p => p?.einheiten || []).flatMap(e => e.ueb).find(x => x.u === u) || neueUeb(u);
/* Geschätzte Maximalkraft nach Epley. Macht Sätze mit verschiedenem Gewicht vergleichbar. */
const maxKraft = ([kg, w]) => w === 1 ? kg : kg * (1 + w / 30);
const seitText = (d, vor = 'Zuletzt ') => vor + relTag(d);

/* ---------- Die Kugelhantel: wach nach dem Training, schläft nach vier Tagen Pause ---------- */

const trZustand = () => { const l = trLogs()[0]; return TR.lauf ? 'arbeit' : l && -abstand(l.d) < (balRhythmus('bewegung')?.p ?? 2) + 2 ? 'pause' : 'schlaf'; };
const trFigur = (g = 64) => `<svg class="kr-fig ${trZustand()} f-kraft" viewBox="-50 -104 100 108" width="${g}" height="${Math.round(g * 1.08)}" aria-hidden="true"><g class="we-f ${trZustand()}"><g class="fi">${FIGUR.kraft.bild(trZustand())}</g></g></svg>`;

/* ================= Der Trainer =================
   Schaut auf die letzten Male und sagt, was heute dran ist. Regeln:
   - Alle Sätze am oberen Ende geschafft: mehr Gewicht. War es locker, reicht auch die untere Zahl. War es am Limit, das Gewicht erst einmal bestätigen.
   - Sonst: gleiches Gewicht, eine Wiederholung mehr.
   - Zweimal zu wenig geschafft oder vier Einheiten ohne Fortschritt: zehn Prozent runter und neu aufbauen.
   - Über drei Wochen Pause: mit neunzig Prozent wieder einsteigen. */

const rundKg = (kg, st) => cent(Math.max(st, Math.round(kg / st) * st));
const trHistorie = (u, ohne) => kraftLogs().filter(l => l.id !== ohne).map(l => { const x = l.ueb.filter(y => y.u === u); return { l, s: x.flatMap(y => y.s), g: x.at(-1)?.g }; }).filter(x => x.s.length);
/* Arbeitsgewicht: womit die meisten Sätze gemacht wurden, bei Gleichstand das schwerere. Steigt jeder Satz an, zählt der mittlere. */
const arbeit = s => { const n = new Map(); for (const [k] of s) n.set(k, (n.get(k) || 0) + 1); const m = Math.max(...n.values()), l = [...n].filter(x => x[1] === m).map(x => x[0]).sort((a, b) => a - b), kg = m === 1 && l.length > 2 ? l[l.length >> 1] : l.at(-1); return { kg, w: s.filter(x => x[0] === kg).map(x => x[1]) }; };
function trCoach(x, ohne) {
  const a = ueVon(x.u).a, h = trHistorie(x.u, ohne), v = h[0], st = schritt(x.u), [von, bis] = x.w, n = x.s, voll = l => Array.from({ length: n }, (_, i) => l[Math.min(i, l.length - 1)]);
  if (!v) return { art: 'neu', kg: 0, wdh: voll([von]), text: a === 's' ? 'Zum ersten Mal. Halte so lange, wie du sauber bleibst.' : a === 'g' ? 'Zum ersten Mal. Mach so viele, wie sauber gehen.' : 'Zum ersten Mal. Nimm ein Gewicht, bei dem du am Ende noch zwei schaffen würdest.' };
  const { kg, w } = arbeit(v.s), k = `${kgText(kg)} kg`, geschafft = w.length >= n && w.every(y => y >= bis), wochen = Math.floor(-abstand(v.l.d) / 7);
  if (a === 's') return geschafft ? { art: 'hoch', kg: 0, wdh: voll(w.map(y => y + 10)), text: `Letztes Mal überall ${bis} Sekunden. Versuch heute ${w[0] + 10}.` } : { art: 'halten', kg: 0, wdh: voll(w.map(y => Math.min(bis, y + 5))), text: `Versuch heute fünf Sekunden mehr. Ziel sind ${n} × ${bis}.` };
  if (wochen >= 3 && kg > 0) { const neu = rundKg(kg * .9, st); return { art: 'pause', kg: neu, wdh: voll([von]), text: `${wochen} Wochen Pause. Steig mit ${kgText(neu)} kg wieder ein, die Kraft kommt schnell zurück.` }; }
  const bestaetigt = h[1] && arbeit(h[1].s).kg === kg && arbeit(h[1].s).w.length >= n && arbeit(h[1].s).w.every(y => y >= bis);
  if (geschafft && v.g === 's' && !bestaetigt && kg > 0) return { art: 'halten', kg, wdh: voll([bis]), text: `${k} geschafft, aber am Limit. Bestätige das heute noch einmal, dann wird’s mehr.` };
  if (geschafft || v.g === 'l' && w.length >= n && w.every(y => y >= von)) {
    if (!kg) return { art: 'hoch', kg: 0, wdh: voll(w.map(y => y + 1)), text: `Letztes Mal ${geschafft ? `überall ${bis} geschafft` : 'war’s locker'}. Mach heute eine mehr oder häng Gewicht dran.` };
    const neu = cent(kg + st * (geschafft && v.g === 'l' && st / kg < .04 ? 2 : 1)), wz = Math.max(von, Math.min(bis, Math.floor(30 * (maxKraft([kg, Math.min(...w)]) / neu - 1))));
    return { art: 'hoch', kg: neu, wdh: voll([wz]), text: `${geschafft ? `Ziel erreicht: ${k} mit ${n} × ${bis}` : `${k} gingen letztes Mal locker`}. Versuch heute ${kgText(neu)} kg, ${von === bis ? `wieder ${n} × ${von}` : `mindestens ${von} pro Satz`}.` };
  }
  let g = 0; while (h[g] && arbeit(h[g].s).kg === kg) g++;
  const zuWenig = y => arbeit(y.s).w.filter(z => z < (von === bis ? von - 1 : von)).length * 2 >= arbeit(y.s).w.length, summe = y => arbeit(y.s).w.slice(0, n).reduce((p, q) => p + q, 0);
  if (kg > st && g >= 2 && (zuWenig(h[0]) && zuWenig(h[1]) || g >= 4 && summe(h[0]) <= summe(h[3]))) { const neu = rundKg(kg * .9, st); return { art: 'runter', kg: neu < kg ? neu : cent(kg - st), wdh: voll([bis]), text: `Du hängst bei ${k} fest. Geh heute auf ${kgText(neu < kg ? neu : cent(kg - st))} kg, mach saubere ${bis}, und greif dann neu an.` }; }
  const z = voll(w), i = z.indexOf(Math.min(...z)); if (z[i] < bis) z[i]++;
  return { art: 'halten', kg, wdh: z, text: w.length < n ? v.s.length < n ? `Letztes Mal ${v.s.length} von ${n} Sätzen. Mach heute alle ${n}${kg ? ` mit ${k}` : ''}.` : `Mach heute alle ${n} Sätze mit ${k}.` : kg ? `Bleib bei ${k} und hol eine Wiederholung mehr. Ab ${n} × ${bis} kommt Gewicht drauf.` : `Hol heute eine Wiederholung mehr. Ziel sind ${n} × ${bis}.` };
}
/* Während des Trainings: Der letzte Satz entscheidet, ob das Gewicht noch passt */
function trLive(x) {
  const d = x.f.at(-1), st = schritt(x.u); if (!d || !offen(x) || !d[0] || ueVon(x.u).a === 's') return null;
  if (d[1] < (x.w[0] === x.w[1] ? x.w[0] - 1 : x.w[0]) && d[0] > st) { const kg = Math.max(st, cent(d[0] - Math.max(st, rundKg(d[0] * .05, st)))); return { kg, wdh: x.w[0], text: `${d[1]} waren weniger als geplant. Geh für den nächsten Satz auf ${kgText(kg)} kg.` }; }
  if (d[1] >= x.w[1] + 3) return { kg: cent(d[0] + st), wdh: x.w[1], text: `Das war zu leicht für dich. Leg auf ${kgText(cent(d[0] + st))} kg drauf.` };
  return null;
}
/* Aufwärmsätze nur vor der ersten schweren Übung einer Muskelgruppe. Sie werden nicht mitgezählt. */
function aufwaermen(x) {
  const L = TR.lauf, u = ueVon(x.u), kg = L.kg; if (x.f.length || u.a || kg < 30 || L.alt || L.ueb.some(y => y !== x && y.f.length && ueVon(y.u).g === u.g)) return '';
  const st = schritt(x.u), l = [...(STANGE.has(x.u) && kg >= 50 ? [[20, 10]] : []), [rundKg(kg * .5, st), 8], [rundKg(kg * .75, st), 4]].filter(([k], i, m) => !i || k > m[i - 1][0]);
  return `Aufwärmen: ${l.map(([k, w]) => `${kgText(k)} kg × ${w}`).join(', ')}`;
}
function scheiben(u, kg) {
  if (!STANGE.has(u) || kg < 20) return '';
  let r = cent((kg - 20) / 2); if (!r) return 'Nur die Stange (20 kg)'; const l = [];
  for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (r >= p) { l.push(kgText(p)); r = cent(r - p); }
  return r ? '' : `Je Seite ${l.join(' + ')}`;
}
const trSagt = (t, g = 40) => `<div class="kr-c">${trFigur(g)}<p>${esc(t)}</p></div>`;
const GEFUEHL = [['l', 'Locker'], ['p', 'Passt'], ['s', 'Am Limit']];

/* ---------- Startseite „Heute“ ---------- */

function trHeute() {
  const p = trPlan(), e = trNaechste(), l = trLogs();
  const [t, u] = TR.lauf ? [TR.lauf.t, 'Läuft gerade'] : e ? [e.t, balPause() || (l.length ? seitText(l[0].d, 'Letztes Training ') : 'Deine erste Einheit')] : ['Dein erster Plan', 'Such dir eine Vorlage aus oder bau selbst'];
  const rest = p ? p.einheiten.filter(x => x !== e || TR.lauf).map(x => { const z = l.find(y => y.p === p.id && y.e === x.k); return `<li><button class="r" data-akt="trEinheit" data-k="${esc(x.k)}"><span class="r-t"><b>${esc(x.t)}</b><small>${z ? seitText(z.d) : mehrzahl(x.ueb.length, 'Übung', 'Übungen')}</small></span>${pfeil()}</button></li>`; }).join('') : '';
  return `<section class="bl"><div class="bl-k"><h2>Training</h2>${p ? `<a class="sh-link" href="#/trplan/${esc(p.id)}">Bearbeiten</a>` : ''}</div><div class="kr-h">${trFigur(58)}<a class="kr-h-t" href="#/${TR.lauf ? 'einheit' : 'training'}"><b>${esc(t)}</b><small>${esc(u)}</small></a>${TR.lauf || e ? `<button class="knopf klein kr-k" data-akt="trLos">${TR.lauf ? 'Weiter' : 'Start'}</button>` : '<a class="knopf klein kr-k" href="#/training">Ansehen</a>'}</div>
    ${rest || p ? `<ul class="rl">${rest}${wegZeile({ ziel: '#/training', t: 'Verlauf und Analyse' })}</ul>` : ''}</section>`;
}

/* ================= Übersicht ================= */

const vorlageZeile = v => `<li><button class="r" data-akt="trVorlage" data-id="${v.id}"><span class="r-t"><b>${esc(v.t)}</b><small>${esc(v.wie)}</small></span>${pfeil()}</button></li>`;
const logZeile = l => `<li><a class="r" href="#/trlog/${esc(l.id)}"><span class="r-t"><b>${esc(l.t)}</b><small>${wannKurz(l.d)}${l.min ? `, ${l.min} Min.` : ''}</small></span><span class="r-w">${l.art === 'sport' ? '' : volumen(l) ? volText(volumen(l)) : mehrzahl(saetzeZahl(l), 'Satz', 'Sätze')}</span>${pfeil()}</a></li>`;
const eigenerPlanZeile = () => wegZeile({ akt: 'trPlanNeu', t: 'Eigener Plan', u: 'Leer anfangen und selbst zusammenstellen' });

function trHeld() {
  const p = trPlan(), e = trNaechste(p), L = TR.lauf;
  if (L) return `<section class="held hz kr-held"><div><span class="sh-label">Läuft seit ${uhrzeit(new Date(L.start))}</span><h2>${esc(L.t)}</h2><p>${mehrzahl(L.ueb.reduce((n, x) => n + x.f.length, 0), 'Satz', 'Sätze')} geschafft</p></div>${trFigur(84)}<div class="reihe"><a class="knopf" href="#/einheit">Weiter</a></div></section>`;
  if (!e) return p ? `<section class="held hz kr-held"><div><span class="sh-label">${esc(p.t)}</span><h2>Hier fehlen noch Übungen</h2></div>${trFigur(84)}<div class="reihe"><a class="knopf" href="#/trplan/${esc(p.id)}">Plan füllen</a></div></section>`
    : `<section class="held hz kr-held"><div><span class="sh-label">Dein erster Plan</span><h2>Womit willst du anfangen?</h2><p>Jede Vorlage kannst du danach umbauen, wie du willst.</p></div>${trFigur(84)}</section>`;
  const vor = trLogs().find(l => l.p === p.id && l.e === e.k), mehr = e.ueb.map(x => [x, trCoach(x)]).filter(([, c]) => c.art === 'hoch' && c.kg).slice(0, 2);
  return `<section class="held hz kr-held"><div><span class="sh-label">Als Nächstes${vor ? `, ${seitText(vor.d, 'zuletzt ')}` : ''}</span><h2>${esc(e.t)}</h2><p>${esc(e.ueb.map(x => ueVon(x.u).t).join(', ') || 'Noch keine Übungen')}</p></div>${trFigur(84)}${mehr.length ? `<p class="kr-mehr"><b>Heute steigern:</b> ${mehr.map(([x, c]) => `${esc(ueVon(x.u).t)} auf ${kgText(c.kg)} kg`).join(', ')}</p>` : ''}
    <div class="reihe"><button class="knopf" data-akt="trLos">Los geht’s</button><button class="knopf leise" data-akt="trLos" data-kurz="1">Wenig Zeit</button></div></section>`;
}
SEITEN.training = {
  eng: true, titel: 'Training',
  render() {
    const p = trPlan(), l = trLogs(), ab = iso(plusTage(new Date(), -27)), l28 = l.filter(x => x.d >= ab), best = trBestwerte(), n = trNaechste(p);
    const einheit = e => { const z = l.find(x => x.p === p.id && x.e === e.k); return `<li><button class="r" data-akt="trEinheit" data-k="${esc(e.k)}"><span class="r-t"><b>${esc(e.t)}</b><small>${mehrzahl(e.ueb.length, 'Übung', 'Übungen')}${z ? `, ${seitText(z.d, 'zuletzt ')}` : ''}</small></span>${e === n ? '<span class="r-w">Dran</span>' : ''}${pfeil()}</button></li>`; };
    return `<div class="h2"><div class="h-z">${trHeld()}
      ${p ? block(esc(p.t), p.einheiten.map(einheit).join('') || '<li class="r-leer">Noch keine Einheit.</li>', `<a class="sh-link" href="#/trplan/${esc(p.id)}">Ändern</a>`) : block('Vorlagen', VORLAGEN.map(vorlageZeile).join('') + eigenerPlanZeile())}
      ${p ? `<div class="reihe zwei"><a class="knopf leise" href="#/trplaene">Andere Pläne</a><button class="knopf leise" data-akt="trFrei">Freies Training</button></div>` : ''}
      <button class="knopf leise breit kr-sp" data-akt="trSport">Kurs oder anderen Sport eintragen</button></div>
      <div class="h-p">${l.length ? `<section class="bl"><div class="bl-k"><h2>Letzte 28 Tage</h2></div><div class="gd-s"><div><small>Einheiten</small><b>${l28.length}</b></div><div><small>Volumen</small><b>${volText(l28.reduce((a, x) => a + volumen(x), 0))}</b></div><div><small>Bestwerte</small><b class="${best.some(b => b.l.d >= ab) ? 'gut' : ''}">${best.filter(b => b.l.d >= ab).length}</b></div></div></section>
        ${block('', wegZeile({ ziel: '#/tranalyse', t: 'Analyse', u: trErkenntnisse()[0] }))}` : ''}</div>
      <div class="h-s">${block('Neue Bestwerte', best.slice(0, 4).map(b => wegZeile({ ziel: '#/uebung/' + b.u, t: ueVon(b.u).t, u: wannKurz(b.l.d), w: satzText(b.u, b.s) })).join(''))}
      ${block('Letzte Einheiten', l.slice(0, TR.mehr ? 500 : 4).map(logZeile).join(''), l.length > 4 && !TR.mehr ? `<button class="sh-link" data-akt="trMehr">Alle ${l.length}</button>` : '')}
</div></div>`;
  },
};
AKT.trMehr = () => { TR.mehr = true; bleib(); };

/* ================= Pläne ================= */

SEITEN.trplaene = {
  eng: true, titel: 'Pläne',
  render() {
    const a = trPlan(), l = trPlaene();
    return `${block('Deine Pläne', l.map(p => wegZeile({ ziel: '#/trplan/' + p.id, t: p.t, u: p.einheiten.map(e => e.t).join(', ') || 'Noch leer', w: p === a ? 'Aktiv' : '' })).join(''))}${block('Vorlagen', VORLAGEN.map(vorlageZeile).join('') + eigenerPlanZeile())}`;
  },
};
const einheitListe = e => `<li class="kr-vor"><b>${esc(e.t)}</b><span>${e.ueb.map(x => `${esc(ueVon(x.u).t)} <i>${zielText(x)}</i>`).join('<br>') || 'Noch keine Übungen'}</span></li>`;
AKT.trVorlage = async z => {
  const v = VORLAGEN.find(x => x.id === z.dataset.id);
  const ok = await dialog(`<form method="dialog"><h2>${esc(v.t)}</h2><p>${esc(v.wie)}. Du kannst danach alles ändern.</p><ul class="rl">${v.einheiten.map(einheitListe).join('')}</ul><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Übernehmen</button></div></form>`);
  if (ok !== 'ja') return;
  const id = neueId(); trPlaene().push({ id, t: v.t, einheiten: klon(v.einheiten), geaendert: jetztIso() }); trDaten().aktiv = id; speichereEinstellungen(); toast('Plan übernommen.');
  if (S.seite === 'training') bleib(); else location.hash = '#/training';
};
const nameDialog = async (titel, wert, knopf, weg) => {
  const ok = await dialog(`<form method="dialog"><h2>${titel}</h2><label class="m-feld">Name<input type="text" id="tN" maxlength="50" value="${esc(wert)}" autocomplete="off" required></label><div class="reihe ende">${weg ? `<button class="knopf rot" value="weg" formnovalidate>${weg}</button>` : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">${knopf}</button></div></form>`);
  return ok === 'weg' ? { weg: true } : ok === 'ja' && $('#tN').value.trim() ? { t: $('#tN').value.trim() } : null;
};
AKT.trPlanNeu = async () => {
  const r = await nameDialog('Eigener Plan', '', 'Anlegen'); if (!r) return;
  const id = neueId(); trPlaene().push({ id, t: r.t, einheiten: [{ k: neueId(), t: 'Einheit 1', ueb: [] }], geaendert: jetztIso() }); trDaten().aktiv = id; speichereEinstellungen(); location.hash = '#/trplan/' + id;
};
SEITEN.trplan = {
  eng: true, get titel() { return trPlaene().find(p => p.id === S.param)?.t || 'Plan'; },
  unter: () => 'Antippen zum Ändern, am Griff rechts ziehen zum Sortieren.',
  render() {
    const p = trPlaene().find(x => x.id === S.param), aktiv = p === trPlan();
    return `${p.einheiten.map((e, i) => `<section class="bl"><div class="bl-k"><h2>${esc(e.t)}</h2><button class="sh-link" data-akt="trEhMehr" data-i="${i}" aria-label="${esc(e.t)}: umbenennen, verschieben oder löschen">Mehr</button></div><ul class="rl" data-zieh="ueb" data-i="${i}">${e.ueb.map((x, j) => `<li class="zi" data-z="${j}"><button class="zi-k" data-akt="trUeb" data-i="${i}" data-j="${j}"><span class="r-t"><b>${esc(ueVon(x.u).t)}</b><small>${esc(ueVon(x.u).g)}</small></span><span class="kr-pi">${zielText(x)}</span></button>${griff(ueVon(x.u).t)}</li>`).join('')}
        <li><button class="r kr-dazu" data-akt="trUebNeu" data-i="${i}">${icon('plus')}<span class="r-t"><b>Übung dazu</b></span></button></li></ul></section>`).join('')}
      <div class="reihe"><button class="knopf leise" data-akt="trEhNeu">Neue Einheit</button>${aktiv ? '' : '<button class="knopf" data-akt="trAktiv">Diesen Plan nutzen</button>'}</div>
      <section class="bl vh-k"><div class="bl-k"><h2>Höchstens Pause zwischen zwei Trainings</h2></div><div class="chipwahl">${[['p1', '1 Tag'], ['p2', '2 Tage'], ['p3', '3 Tage'], ['p4', '4 Tage'], ['p5', '5 Tage'], ['p7', '7 Tage'], ['aus', 'Egal']].map(([w, t]) => `<label><input type="radio" name="trR" value="${w}" data-wechsel="trRuhe" ${(balDaten().rh.bewegung || BAL_RH.bewegung) === w ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><p class="ruhig">Danach erinnert dich die App. Kurse und anderer Sport zählen mit.${balFokus('bewegung') ? ` Diese Woche steht Bewegung auf „${balFokus('bewegung') > 0 ? 'Mehr' : 'Weniger'}“, das geht vor.` : ''}</p></section>
      <section class="bl"><div class="bl-k"><h2>Pause zwischen den Sätzen</h2></div><div class="chipwahl">${[[0, 'Aus'], [60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00']].map(([w, t]) => `<label><input type="radio" name="trP" value="${w}" data-wechsel="trPause" ${trPause() === w ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></section>
      <div class="reihe"><button class="link" data-akt="trPlanName">Umbenennen</button><button class="link leise" data-akt="trPlanWeg">Plan löschen</button></div>`;
  },
};
const planHier = () => trPlaene().find(p => p.id === S.param);
EIN.trRuhe = z => { const b = balDaten(); b.rh.bewegung = z.value; delete b.still.bewegung; speichereEinstellungen(); toast(z.value === 'aus' ? 'Keine Erinnerung mehr.' : `Höchstens ${mehrzahl(+z.value.slice(1), 'Tag', 'Tage')} Pause.`); };
EIN.trPause = z => { trDaten().pause = Number(z.value); speichereEinstellungen(); };
AKT.trAktiv = () => { trDaten().aktiv = S.param; trSpeichern('Jetzt dein aktiver Plan.'); };
AKT.trPlanName = async () => { const p = planHier(), r = await nameDialog('Plan umbenennen', p.t, 'Speichern'); if (r) { p.t = r.t; trPlanFest(p); } };
AKT.trPlanWeg = async () => {
  const p = planHier(); if (!await frage('Plan löschen?', 'Deine fertigen Einheiten und Bestwerte bleiben erhalten.', 'Löschen')) return;
  const t = trDaten(); t.plaene = t.plaene.filter(x => x !== p); if (t.aktiv === p.id) t.aktiv = t.plaene[0]?.id || ''; speichereEinstellungen(); location.hash = '#/training'; toast('Gelöscht.');
};
AKT.trEhNeu = async () => { const p = planHier(), r = await nameDialog('Neue Einheit', `Einheit ${p.einheiten.length + 1}`, 'Anlegen'); if (r) { p.einheiten.push({ k: neueId(), t: r.t, ueb: [] }); trPlanFest(p); } };
AKT.trEhMehr = async z => {
  const p = planHier(), l = p.einheiten, i = +z.dataset.i, e = l[i];
  const ok = await dialog(`<form method="dialog"><h2>${esc(e.t)}</h2><div class="m-wahl"><button value="name"><b>Umbenennen</b></button>${i ? '<button value="hoch"><b>Weiter nach vorn</b></button>' : ''}${i < l.length - 1 ? '<button value="runter"><b>Weiter nach hinten</b></button>' : ''}<button value="weg"><b>Einheit löschen</b></button></div><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button></div></form>`);
  if (!ok) return;
  if (ok === 'name') { const r = await nameDialog('Einheit umbenennen', e.t, 'Speichern'); if (!r) return; e.t = r.t; }
  else if (ok === 'weg') { if (!await frage('Einheit löschen?', `„${esc(e.t)}“ verschwindet aus dem Plan. Dein Verlauf bleibt.`, 'Löschen')) return; l.splice(i, 1); }
  else { const k = i + (ok === 'hoch' ? -1 : 1); [l[i], l[k]] = [l[k], l[i]]; }
  trPlanFest(p);
};
ZIEH.ueb = (ids, ul) => { const p = planHier(), e = p.einheiten[+ul.dataset.i]; e.ueb = ids.map(j => e.ueb[+j]); trPlanFest(p); };

/* Übung aussuchen: Vorschläge aus derselben Gruppe zuerst, Suche über alle, eigene anlegen */
async function ueWahl(titel, gruppe, ohne = []) {
  const alle = [...trDaten().eigene, ...UEBUNGEN].filter(x => !ohne.includes(x.id)), gr = gruppe ? [gruppe, ...UE_GRUPPEN.filter(g => g !== gruppe)] : UE_GRUPPEN;
  const w = await dialog(`<form method="dialog" class="kr-wahl"><h2 tabindex="-1" autofocus>${titel}</h2><input type="search" id="ueS" data-ein="ueSuche" placeholder="Übung suchen" aria-label="Übung suchen" autocomplete="off">
    <div id="ueL">${gr.map((g, i) => `<details class="klapp" data-g ${gruppe && !i ? 'open' : ''}><summary>${esc(g)}</summary><div class="m-wahl">${alle.filter(x => x.g === g).map(x => `<button value="${esc(x.id)}"><b>${esc(x.t)}</b></button>`).join('')}</div></details>`).join('')}</div>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf leise" value="+">Eigene Übung</button></div></form>`);
  if (w !== '+') return w;
  const name = $('#ueS')?.value.trim() || '';
  const ok = await dialog(`<form method="dialog"><h2>Eigene Übung</h2><label class="m-feld">Name<input type="text" id="eN" maxlength="50" value="${esc(name)}" autocomplete="off" required></label>
    <label class="m-feld">Wofür<select id="eG">${gr.map(g => `<option>${esc(g)}</option>`).join('')}</select></label><label class="m-feld">Womit<select id="eA"><option value="">Stange, Maschine oder Kabel</option><option value="k">Zwei Kurzhanteln</option><option value="g">Eigenes Körpergewicht</option><option value="s">Auf Zeit</option></select></label>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Anlegen</button></div></form>`);
  const t = $('#eN')?.value.trim(); if (ok !== 'ja' || !t) return '';
  const x = { id: neueId(), t, g: $('#eG').value, a: $('#eA').value }; trDaten().eigene.push(x); speichereEinstellungen(); return x.id;
}
EIN.ueSuche = z => {
  const s = z.value.trim().toLowerCase();
  $$('#ueL details').forEach((d, i) => { let n = 0; $$('button', d).forEach(b => { const da = !s || b.textContent.toLowerCase().includes(s); b.hidden = !da; n += da; }); d.hidden = !n; if (s) d.open = true; });
};
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ueS') { e.preventDefault(); e.target.blur(); } });   // sonst nähme Enter einfach die erste Übung
const neueUeb = u => ({ u, s: 3, w: ueVon(u).a === 's' ? [30, 60] : [8, 12] });
AKT.trUebNeu = async z => { const p = planHier(), e = p.einheiten[+z.dataset.i], u = await ueWahl('Übung dazu', '', e.ueb.map(x => x.u)); if (u) { e.ueb.push(neueUeb(u)); trPlanFest(p); } };
/* Eine Übung im Plan ändern: nur Tippen, keine Tastatur. Was man sieht, gilt, egal wie das Fenster zugeht. */
const stufen = (name, k, wert) => `<div class="st"><span id="st-${k}">${name}</span><div role="group" aria-labelledby="st-${k}"><button type="button" data-akt="ueStufe" data-k="${k}" data-n="-1" aria-label="${name} weniger">−</button><b aria-live="polite">${wert}</b><button type="button" data-akt="ueStufe" data-k="${k}" data-n="1" aria-label="${name} mehr">+</button></div></div>`;
function ueForm() {
  const f = TR.form, e = f.sek ? 'Sekunden' : 'Wiederholungen';
  return `${stufen('Sätze', 's', f.s)}<div class="wahl st-w" role="group" aria-label="${e}">${[[true, 'Feste Zahl'], [false, 'Von bis']].map(([w, t]) => `<button type="button" class="${f.fest === w ? 'an' : ''}" aria-pressed="${f.fest === w}" data-akt="ueArt" data-n="${w ? 1 : ''}">${t}</button>`).join('')}</div>
    ${f.fest ? stufen(e, 'a', f.a) : stufen(`${e} von`, 'a', f.a) + stufen('bis', 'b', f.b)}<p class="ruhig">Schaffst du in allen Sätzen ${f.fest ? f.a : f.b}${f.sek ? ' Sekunden' : ''}, legt der Trainer eine Schippe drauf.</p>`;
}
AKT.ueStufe = z => {
  const f = TR.form, k = z.dataset.k, n = +z.dataset.n * (k !== 's' && f.sek ? 5 : 1); f[k] = Math.min(k === 's' ? 12 : 600, Math.max(k !== 's' && f.sek ? 5 : 1, f[k] + n));
  if (!f.fest && f.a > f.b) { if (k === 'a') f.b = f.a; else f.a = f.b; }
  $('#ueF').innerHTML = ueForm(); $(`#ueF [data-k="${k}"][data-n="${z.dataset.n}"]`).focus();
};
AKT.ueArt = z => { const f = TR.form; f.fest = !!z.dataset.n; if (!f.fest && f.b <= f.a) f.b = f.a + (f.sek ? 30 : 4); $('#ueF').innerHTML = ueForm(); };
AKT.trUeb = async z => {
  const p = planHier(), l = p.einheiten[+z.dataset.i].ueb, j = +z.dataset.j, x = l[j], sek = ueVon(x.u).a === 's', vorher = JSON.stringify(x), f = TR.form = { s: x.s, a: x.w[0], b: x.w[1], fest: x.w[0] === x.w[1], sek };
  const ok = await dialog(`<form method="dialog"><h2 tabindex="-1" autofocus>${esc(ueVon(x.u).t)}</h2><div id="ueF">${ueForm()}</div><div class="m-wahl"><button value="tausch"><b>Andere Übung nehmen</b></button></div>
    <div class="reihe ende"><button class="knopf rot" value="weg">Entfernen</button><button class="knopf" value="ja">Fertig</button></div></form>`);
  if (ok === 'weg') l.splice(j, 1);
  else {
    x.s = f.s; x.w = [f.a, f.fest ? f.a : f.b];
    if (ok === 'tausch') { const u = await ueWahl('Andere Übung', ueVon(x.u).g, l.map(y => y.u)); if (u) { if ((ueVon(u).a === 's') !== sek) x.w = neueUeb(u).w; x.u = u; } }
    if (JSON.stringify(x) === vorher) return;
  }
  trPlanFest(p, ok === 'weg' ? 'Entfernt.' : 'Gespeichert.');
};

/* Notiz, Schrittweite und Ziel je Übung */
AKT.trUeSet = async z => {
  const u = z.dataset.u, e = ueSet(u), a = ueVon(u).a, mitKg = a !== 's', st = schritt(u);
  const ok = await dialog(`<form method="dialog"><h2 tabindex="-1" autofocus>${esc(ueVon(u).t)}</h2><label class="m-feld">Notiz, zum Beispiel Sitz auf 4<textarea id="qN" rows="2" maxlength="200">${esc(e.n || '')}</textarea></label>
    ${mitKg ? `<div class="m-zwei"><label class="m-feld">Steigern um<select id="qS">${[...new Set([1, 1.25, 2, 2.5, 5, 10, st])].sort((x, y) => x - y).map(k => `<option value="${k}" ${k === st ? 'selected' : ''}>${kgText(k)} kg</option>`).join('')}</select></label><label class="m-feld">Zielgewicht in kg<input type="text" inputmode="decimal" id="qZ" value="${e.z ? kgText(e.z) : ''}" autocomplete="off"></label></div>` : ''}
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok !== 'ja') return;
  const n = $('#qN').value.trim(), zg = mitKg ? zahlAus($('#qZ').value || 'x') : NaN; trDaten().ue[u] = { ...(n ? { n } : {}), ...(mitKg ? { s: Number($('#qS').value) } : {}), ...(zg > 0 ? { z: zg } : {}) };
  speichereEinstellungen(); if (S.seite === 'einheit' && !TR.lauf.ueb[TR.lauf.an].f.length) setzWert(); bleib();
};

/* ================= Training ================= */

const laufFest = () => (TR.lauf ? kvSchreib('training-lauf', klon(TR.lauf)) : kvWeg('training-lauf')).catch(() => toast('Speichern hat nicht geklappt. Ist der Speicher voll?'));
const laufDaten = async () => { TR.lauf = await kvLies('training-lauf').catch(() => null) || null; };
const offen = x => !x.aus && x.f.length < x.s;
function starte(p, e, kurz) {
  if (TR.lauf) { location.hash = '#/einheit'; return; }
  TR.lauf = { p: p?.id || '', e: e?.k || '', t: e?.t || 'Freies Training', start: Date.now(), d: heute(), an: 0, ueb: (e?.ueb || []).map(x => ({ ...klon(x), f: [] })), pause: 0 };
  if (kurz) kuerze(true);
  setzWert(); laufFest();
  if (S.seite === 'einheit') bleib(); else location.hash = '#/einheit';
}
/* Wenig Zeit: Nur die ersten drei Übungen bleiben. Was schon angefangen ist, bleibt auch. */
function kuerze(an) { const L = TR.lauf; L.kurz = an; L.ueb.forEach((x, i) => { if (an && i > 2 && !x.f.length && !x.aus) x.aus = 'k'; else if (!an && x.aus === 'k') delete x.aus; }); if (L.ueb[L.an]?.aus) L.an = Math.max(0, L.ueb.findIndex(offen)); }
AKT.trLos = z => { if (TR.lauf) { location.hash = '#/einheit'; return; } const p = trPlan(), e = trNaechste(p); if (e) starte(p, e, !!z?.dataset.kurz); else location.hash = '#/training'; };
AKT.trFrei = () => starte();
AKT.trEinheit = async z => {
  const p = trPlan(), e = p.einheiten.find(x => x.k === z.dataset.k); if (!e) return;
  const ok = await dialog(`<form method="dialog"><h2>${esc(e.t)}</h2><ul class="rl">${e.ueb.map(x => { const v = letztesMal(x.u); return `<li class="r"><span class="r-t"><b>${esc(ueVon(x.u).t)}</b>${v ? `<small>${esc(saetzeText(x.u, v.s))}</small>` : ''}</span><span class="r-w">${zielText(x)}</span></li>`; }).join('') || '<li class="r-leer">Noch keine Übungen.</li>'}</ul><div class="reihe ende"><button class="knopf leise" value="plan">Bearbeiten</button><button class="knopf" value="ja">${TR.lauf ? 'Zum laufenden Training' : 'Starten'}</button></div></form>`);
  if (ok === 'plan') location.hash = '#/trplan/' + p.id;
  if (ok === 'ja') starte(p, e);
};

/* Womit der nächste Satz vorbelegt ist: was der Trainer vorschlägt */
function setzWert() {
  const L = TR.lauf, x = L?.ueb[L.an]; if (!x) return;
  if (L.aendern != null && x.f[L.aendern]) { [L.kg, L.wdh] = x.f[L.aendern]; return; }
  delete L.aendern;
  const i = x.f.length, c = trCoach(x, L.alt), da = x.f[i - 1], live = trLive(x);
  if (live) [L.kg, L.wdh] = [live.kg, live.wdh];
  else if (da && da[0] !== c.kg) [L.kg, L.wdh] = da;   // heute anders als vorgeschlagen: dabei bleiben
  else [L.kg, L.wdh] = [c.kg, c.wdh[Math.min(i, c.wdh.length - 1)]];
}
const minSek = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const regler = (id, name, wert, akt) => `<div class="kr-r"><span id="${id}L">${name}</span><div><button data-akt="${akt}" data-n="-1" aria-label="Weniger ${name}">−</button><input type="text" id="${id}" data-ein="trWert" inputmode="${id === 'krKg' ? 'decimal' : 'numeric'}" value="${wert}" aria-labelledby="${id}L" autocomplete="off" enterkeyhint="done"><button data-akt="${akt}" data-n="1" aria-label="Mehr ${name}">+</button></div></div>`;

/* Nach jeder Übung einmal kurz: Wie schwer war’s? Daran richtet der Trainer das nächste Mal aus. */
const gefuehlFrage = () => { const L = TR.lauf, x = L.ueb[L.frage]; return x && !x.g ? `<div class="kr-e"><span>${esc(ueVon(x.u).t)}: Wie schwer war’s?</span><div>${GEFUEHL.map(([k, t]) => `<button data-akt="trGef" data-k="${k}">${t}</button>`).join('')}</div></div>` : ''; };
AKT.trGef = z => { const L = TR.lauf, x = L.ueb[L.frage]; if (x) x.g = z.dataset.k; delete L.frage; laufFest(); bleib(); };
function laufKarte() {
  const L = TR.lauf, x = L.ueb[L.an], alle = L.ueb.filter(y => !y.aus);
  if (!x) return `<section class="held hz"><span class="sh-label">${esc(L.t)}</span><h2>Was machst du zuerst?</h2><div class="reihe kr-un"><button class="knopf" data-akt="trDazu">Übung wählen</button></div></section>`;
  if (!alle.some(offen) && L.aendern == null && !L.extra) return `<section class="held hz kr-held"><div><span class="sh-label">Alles geschafft</span><h2>Stark. Das war’s für heute.</h2><p>${mehrzahl(L.ueb.reduce((n, y) => n + y.f.length, 0), 'Satz', 'Sätze')}, ${volText(volumen(laufAlsLog()))}</p></div>${trFigur(84)}${gefuehlFrage()}<div class="reihe"><button class="knopf" data-akt="trFertig">Training speichern</button><button class="knopf leise" data-akt="trExtra">Noch ein Satz</button></div></section>`;
  const u = ueVon(x.u), v = letztesMal(x.u, L.alt), i = L.aendern ?? x.f.length, tipp = L.alt ? null : trLive(x) || trCoach(x, L.alt), warm = aufwaermen(x), notiz = ueSet(x.u).n, rest = Math.max(x.s, x.f.length + (L.extra ? 1 : 0));
  return `<section class="held hz kr-l"><span class="sh-label">Übung ${alle.indexOf(x) + 1} von ${alle.length}${L.alt ? '' : `, Ziel ${zielText(x)}`}</span><h2>${esc(u.t)}</h2>
    <p class="kr-vm">${L.alt ? 'Tipp auf einen Satz, um ihn zu ändern.' : v ? `Letztes Mal ${esc(saetzeText(x.u, v.s))}` : ''}</p>
    <div class="kr-p" id="krPause" ${L.pause > Date.now() ? '' : 'hidden'}><span>Pause <b id="krP">${minSek(Math.max(0, Math.ceil((L.pause - Date.now()) / 1000)))}</b></span><button data-akt="trPlus">+ 30 Sek.</button><button data-akt="trPauseWeg">Weiter</button></div>${gefuehlFrage()}${tipp ? trSagt(tipp.text) : ''}
    ${warm || notiz ? `<p class="kr-klein">${[notiz && `Notiz: ${esc(notiz)}`, warm].filter(Boolean).join('<br>')}</p>` : ''}
    <div class="kr-s" role="group" aria-label="Sätze">${Array.from({ length: rest }, (_, j) => j < x.f.length ? `<button class="da ${j === L.aendern ? 'an' : ''}" data-akt="trSatz" data-i="${j}" aria-label="Satz ${j + 1} ändern">${satzText(x.u, x.f[j])}</button>` : `<span class="${j === i ? 'an' : ''}">Satz ${j + 1}</span>`).join('')}</div>
    <div class="kr-rr">${u.a === 's' ? '' : regler('krKg', u.a === 'k' ? 'kg je Hantel' : u.a === 'g' ? 'kg extra' : 'kg', kgText(L.kg), 'trKg')}${regler('krWdh', u.a === 's' ? 'Sekunden' : 'Wiederholungen', L.wdh, 'trWdh')}</div><p class="kr-klein kr-sch" id="krSch">${scheiben(x.u, L.kg)}</p>
    ${L.aendern != null ? `<div class="reihe zwei kr-z"><button class="knopf leise" data-akt="trSatzWeg">Satz löschen</button><button class="knopf" data-akt="trSatzOk">Speichern</button></div>` : `<button class="knopf breit kr-ok" data-akt="trSatzOk">Satz ${i + 1} geschafft</button>`}
    <div class="kr-un reihe"><button class="link" data-akt="trTausch">Tauschen</button><button class="link" data-akt="trUeSet" data-u="${esc(x.u)}">Notiz</button><button class="link" data-akt="trAus">Überspringen</button></div></section>`;
}
const heuteKg = x => { const c = trCoach(x, TR.lauf?.alt); return c.kg && !TR.lauf?.alt ? `, heute ${kgText(c.kg)} kg` : ''; };
SEITEN.einheit = {
  eng: true, get titel() { return TR.lauf?.t || 'Training'; },
  unter: () => TR.lauf.alt ? `Vom ${fmtVoll(TR.lauf.d)}` : `<span id="krZeit">${laufZeit()}</span>`,
  rechts: () => `<button class="knopf leise" data-akt="trFertig">${TR.lauf.alt ? 'Fertig' : 'Beenden'}</button>`,
  render() {
    const L = TR.lauf;
    const zeileL = (x, i) => i === L.an ? '' : `<li><button class="r ${x.aus ? 'kr-aus' : ''}" data-akt="trZu" data-i="${i}"><span class="kr-hk ${!x.aus && !offen(x) ? 'da' : ''}"></span><span class="r-t"><b>${esc(ueVon(x.u).t)}</b><small>${x.f.length ? esc(saetzeText(x.u, x.f)) : x.aus ? 'Heute nicht' : `${zielText(x)}${heuteKg(x)}`}</small></span>${x.f.length && offen(x) ? `<span class="r-w">${x.f.length} von ${x.s}</span>` : ''}${pfeil()}</button></li>`;
    return `<div class="h2"><div class="h-z">${laufKarte()}</div><div class="h-p">${block('Alle Übungen', L.ueb.map(zeileL).join('') + (L.ueb.length ? `<li><button class="r kr-dazu" data-akt="trDazu">${icon('plus')}<span class="r-t"><b>Übung dazu</b></span></button></li>` : ''))}
      ${L.ueb.length > 3 && !L.alt ? `<label class="schalter"><input type="checkbox" data-wechsel="trKurz" ${L.kurz ? 'checked' : ''}>Wenig Zeit, nur die ersten drei</label>` : ''}</div></div>`;
  },
  nach: () => { wachBleiben(); trTick(); },
};
const laufZeit = () => { const m = Math.max(0, Math.floor((Date.now() - TR.lauf.start) / 6e4)); return m < 1 ? 'Gerade gestartet' : m > 240 ? `Gestartet ${relTag(TR.lauf.d)} um ${uhrzeit(new Date(TR.lauf.start))}` : `Seit ${m} Min.`; };
/* Einmal pro Sekunde nur die beiden Zahlen ändern, nicht die Seite neu zeichnen */
function trTick() {
  clearTimeout(TR.uhr); const L = TR.lauf; if (S.seite !== 'einheit' || !L) return;
  const z = $('#krZeit'); if (z) z.textContent = laufZeit();
  const rest = Math.ceil((L.pause - Date.now()) / 1000), p = $('#krPause');
  if (p) { if (L.pause && rest <= 0) { L.pause = 0; laufFest(); p.hidden = true; if (rest > -3) { try { navigator.vibrate?.([120, 80, 120]); } catch { /* egal */ } toast('Pause vorbei, weiter geht’s.'); } } else if (rest > 0) { p.hidden = false; $('#krP').textContent = minSek(rest); } else p.hidden = true; }
  TR.uhr = setTimeout(trTick, 1000);
}
/* Bildschirm bleibt an, solange das Training offen ist, falls das Gerät es kann */
async function wachBleiben() { if (TR.wach && !TR.wach.released || !navigator.wakeLock || document.hidden) return; try { TR.wach = await navigator.wakeLock.request('screen'); } catch { /* dann eben nicht */ } }
const schlafenDuerfen = () => { TR.wach?.release?.().catch(() => {}); TR.wach = null; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.seite === 'einheit' && TR.lauf) { wachBleiben(); trTick(); } });
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/einheit')) schlafenDuerfen(); });

const zahlAus = t => { const n = Number(String(t).trim().replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : NaN; };
EIN.trWert = z => { const n = zahlAus(z.value), kg = z.id === 'krKg'; if (!Number.isNaN(n)) TR.lauf[kg ? 'kg' : 'wdh'] = kg ? Math.min(999, cent(n)) : Math.min(9999, Math.round(n)); if (kg) zeigScheiben(); };
const zeigScheiben = () => { const e = $('#krSch'), L = TR.lauf; if (e) e.textContent = scheiben(L.ueb[L.an].u, L.kg); };
AKT.trKg = z => { const L = TR.lauf, s = schritt(L.ueb[L.an].u); L.kg = Math.min(999, Math.max(0, cent(L.kg + z.dataset.n * s))); $('#krKg').value = kgText(L.kg); zeigScheiben(); laufFest(); };
AKT.trWdh = z => { const L = TR.lauf, s = ueVon(L.ueb[L.an].u).a === 's' ? 5 : 1; L.wdh = Math.min(9999, Math.max(1, L.wdh + z.dataset.n * s)); $('#krWdh').value = L.wdh; laufFest(); };
const laufNeu = () => { setzWert(); laufFest(); bleib(); };
AKT.trSatzOk = () => {
  const L = TR.lauf, x = L.ueb[L.an], u = ueVon(x.u), kgE = $('#krKg'), wE = $('#krWdh');
  if (kgE && Number.isNaN(zahlAus(kgE.value || 'x')) || Number.isNaN(zahlAus(wE.value || 'x')) || L.wdh < 1) return toast('Da stimmt eine Zahl noch nicht.');
  if (!L.kg && !u.a || !L.kg && u.a === 'k') { kgE.focus(); return toast('Trag noch das Gewicht ein.'); }
  const s = [u.a === 's' ? 0 : L.kg, L.wdh];
  if (L.aendern != null) { x.f[L.aendern] = s; delete L.aendern; return laufNeu(); }
  const vorher = topSatz([...trDaten().logs.filter(l => l.id !== L.alt).flatMap(l => l.ueb.filter(y => y.u === x.u).flatMap(y => y.s))]), heuteTop = topSatz(x.f);
  x.f.push(s); delete x.aus; delete L.extra; delete L.frage;
  if (vorher && besser(s, vorher) && (!heuteTop || besser(s, heuteTop))) toast(`Neuer Bestwert: ${satzText(x.u, s)}`);
  try { navigator.vibrate?.(15); } catch { /* egal */ }
  if (!offen(x)) { if (!L.alt && !x.g) L.frage = L.an; const i = L.ueb.findIndex((y, j) => j > L.an && offen(y)), k = i >= 0 ? i : L.ueb.findIndex(offen); if (k >= 0) L.an = k; }
  L.pause = trPause() && L.ueb.some(offen) && !L.alt ? Date.now() + trPause() * 1000 : 0;
  laufNeu(); window.scrollTo({ top: 0 });
};
AKT.trSatz = z => { const L = TR.lauf, i = +z.dataset.i; if (L.aendern === i) delete L.aendern; else L.aendern = i; laufNeu(); };
AKT.trSatzWeg = () => { const L = TR.lauf; L.ueb[L.an].f.splice(L.aendern, 1); delete L.aendern; laufNeu(); };
AKT.trExtra = () => { TR.lauf.extra = true; laufNeu(); };
AKT.trZu = z => { const L = TR.lauf, i = +z.dataset.i; L.an = i; delete L.aendern; delete L.ueb[i].aus; L.extra = !offen(L.ueb[i]); laufNeu(); window.scrollTo({ top: 0 }); };
AKT.trAus = () => { const L = TR.lauf, x = L.ueb[L.an]; if (x.f.length) x.s = x.f.length; else x.aus = 'h'; delete L.aendern; delete L.extra; const i = L.ueb.findIndex((y, j) => j > L.an && offen(y)), k = i >= 0 ? i : L.ueb.findIndex(offen); if (k >= 0) L.an = k; laufNeu(); };
AKT.trPlus = () => { TR.lauf.pause = Math.max(Date.now(), TR.lauf.pause) + 3e4; laufFest(); trTick(); };
AKT.trPauseWeg = () => { TR.lauf.pause = 0; laufFest(); $('#krPause').hidden = true; };
EIN.trKurz = z => { kuerze(z.checked); z.blur(); laufNeu(); };
AKT.trDazu = async () => { const L = TR.lauf, u = await ueWahl('Übung dazu', '', L.ueb.map(x => x.u)); if (!u) return; L.ueb.push({ ...neueUeb(u), f: [] }); if (!L.ueb.some((x, i) => i < L.ueb.length - 1 && offen(x))) L.an = L.ueb.length - 1; laufNeu(); };
AKT.trTausch = async () => {
  const L = TR.lauf, x = L.ueb[L.an], alt = x.u, u = await ueWahl('Womit tauschen?', ueVon(alt).g, L.ueb.map(y => y.u)); if (!u) return;
  const e = trPlaene().find(p => p.id === L.p)?.einheiten.find(y => y.k === L.e), pu = e?.ueb.find(y => y.u === alt), w = (ueVon(u).a === 's') === (ueVon(alt).a === 's') ? x.w : neueUeb(u).w;
  if (x.f.length) { L.ueb.splice(L.an + 1, 0, { u, s: Math.max(1, x.s - x.f.length), w, f: [] }); x.s = x.f.length; L.an++; } else { x.u = u; x.w = w; delete x.g; }   // angefangene Sätze bleiben bei der alten Übung
  delete L.aendern;
  if (pu && !e.ueb.some(y => y.u === u)) { const ok = await dialog(`<form method="dialog"><h2>Auch im Plan tauschen?</h2><p>${esc(ueVon(u).t)} statt ${esc(ueVon(alt).t)}.</p><div class="reihe ende"><button class="knopf leise" value="">Nur heute</button><button class="knopf" value="ja">Ab jetzt immer</button></div></form>`); if (ok === 'ja') { pu.u = u; pu.w = w; trPlaene().find(p => p.id === L.p).geaendert = jetztIso(); speichereEinstellungen(); } }
  laufNeu();
};

/* ---------- Beenden ---------- */

const laufAlsLog = () => { const L = TR.lauf; return { p: L.p, e: L.e, t: L.t, d: L.d, ueb: L.ueb.filter(x => x.f.length).map(x => ({ u: x.u, s: x.f, ...(x.g ? { g: x.g } : {}) })) }; };
function laufEnde(ziel) { TR.lauf = null; laufFest(); schlafenDuerfen(); location.hash = ziel; }
AKT.trFertig = async () => {
  const L = TR.lauf, l = laufAlsLog(), alt = L.alt && trDaten().logs.find(x => x.id === L.alt);
  if (!l.ueb.length) { if (await frage(alt ? 'Änderungen verwerfen?' : 'Training verwerfen?', 'Du hast noch keinen Satz eingetragen.', 'Verwerfen')) laufEnde('#/training'); return; }
  const min = alt ? alt.min : Math.round((Date.now() - L.start) / 6e4);
  const ok = await dialog(`<form method="dialog"><h2>Training speichern</h2><p>${mehrzahl(saetzeZahl(l), 'Satz', 'Sätze')}${volumen(l) ? `, ${volText(volumen(l))} bewegt` : ''}</p><div class="m-zwei"><label class="m-feld">Datum<input type="date" id="fD" value="${L.d}" max="${heute()}" required></label><label class="m-feld">Minuten<input type="number" inputmode="numeric" id="fM" min="0" max="600" value="${min > 240 ? '' : min}"></label></div>
    <label class="m-feld">Notiz<textarea id="fN" rows="2" maxlength="400" placeholder="Wie lief’s?">${esc(alt?.n || '')}</textarea></label><div class="reihe ende"><button class="knopf rot" value="weg" formnovalidate>${alt ? 'Änderungen verwerfen' : 'Verwerfen'}</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') { if (await frage('Wirklich verwerfen?', alt ? 'Die Einheit bleibt, wie sie vorher war.' : `${mehrzahl(saetzeZahl(l), 'Satz geht', 'Sätze gehen')} verloren.`, 'Verwerfen')) laufEnde(alt ? '#/trlog/' + alt.id : '#/training'); return; }
  if (ok !== 'ja') return;
  const z = new Date(L.start), n = $('#fN').value.trim(), neu = { ...l, id: alt?.id || neueId(), d: $('#fD').value || L.d, z: alt?.z || `${String(z.getHours()).padStart(2, '0')}:${String(z.getMinutes()).padStart(2, '0')}`, min: Math.min(600, Math.max(0, Math.round(Number($('#fM').value)) || 0)), ...(n ? { n } : {}) };
  const t = trDaten(); t.logs = alt ? t.logs.map(x => x.id === alt.id ? neu : x) : [...t.logs, neu]; speichereEinstellungen();
  const b = alt ? 0 : trBestwerte().filter(x => x.l.id === neu.id).length; laufEnde('#/trlog/' + neu.id); toast(b ? `Gespeichert, mit ${mehrzahl(b, 'neuem Bestwert', 'neuen Bestwerten')}.` : 'Gespeichert.');
};

/* ================= Eine fertige Einheit, eine Übung ================= */

const logVon = id => trDaten().logs.find(l => l.id === id);
SEITEN.trlog = {
  eng: true, get titel() { return logVon(S.param)?.t || 'Einheit'; }, unter: () => fmtLang.format(tag(logVon(S.param).d)),
  render() {
    if (logVon(S.param).art === 'sport') { const l = logVon(S.param); return `<div class="gd-s kr-g kr-2"><div><small>Dauer</small><b>${l.min ? `${l.min} Min.` : '–'}</b></div><div><small>Wo</small><b>${esc(l.o || '–')}</b></div></div>${l.n ? `<p class="lead">${esc(l.n)}</p>` : ''}<div class="reihe"><button class="knopf leise" data-akt="trSport" data-id="${esc(l.id)}">Bearbeiten</button><button class="link leise" data-akt="trLogWeg">Löschen</button></div>`; }
    const l = logVon(S.param), alle = kraftLogs(), vor = alle.find(x => x.id !== l.id && x.p === l.p && x.e === l.e && l.e && x.d <= l.d), va = vor ? volumen(vor) : 0, dv = va ? Math.round((volumen(l) / va - 1) * 100) : 0;
    const dran = l.ueb.filter(x => alle.find(y => y.ueb.some(q => q.u === x.u)) === l).map(x => [x, trCoach(ueZiel(x.u))]).filter(([, c]) => c.art !== 'pause'), b = new Map(trBestwerte().filter(x => x.l.id === l.id).map(x => [x.u, x.s]));
    return `<div class="gd-s kr-g"><div><small>Dauer</small><b>${l.min ? `${l.min} Min.` : '–'}</b></div><div><small>Sätze</small><b>${saetzeZahl(l)}</b></div><div><small>Volumen</small><b>${volumen(l) ? volText(volumen(l)) : '–'}</b></div></div>
      ${va ? `<p class="lead">${Math.abs(dv) < 2 ? 'Gleich viel Volumen wie' : `${Math.abs(dv)} % ${dv > 0 ? 'mehr' : 'weniger'} Volumen als`} in der Einheit davor.</p>` : ''}${l.n ? `<p class="lead">${esc(l.n)}</p>` : ''}${block('Übungen', l.ueb.map(x => `<li><a class="r" href="#/uebung/${esc(x.u)}"><span class="r-t"><b>${esc(ueVon(x.u).t)}</b><small>${esc(saetzeText(x.u, x.s))}</small></span>${b.has(x.u) ? '<span class="r-w gut">Bestwert</span>' : ''}${pfeil()}</a></li>`).join(''))}
      ${block('Nächstes Mal', dran.map(([x, c]) => `<li class="r"><span class="r-t"><b>${esc(ueVon(x.u).t)}</b><small>${esc(c.text.replace(/\bheute\b/g, 'dann').replace(/Letztes Mal/g, 'Diesmal').replace(/letztes Mal/g, 'diesmal'))}</small></span>${c.kg ? `<span class="r-w ${c.art === 'hoch' ? 'gut' : ''}">${kgText(c.kg)} kg</span>` : ''}</li>`).join(''))}
      <div class="reihe"><button class="knopf leise" data-akt="trLogAuf">Bearbeiten</button><button class="link leise" data-akt="trLogWeg">Löschen</button></div>`;
  },
};
AKT.trLogAuf = () => {
  if (TR.lauf) return toast('Beende zuerst das laufende Training.');
  const l = logVon(S.param); TR.lauf = { alt: l.id, p: l.p, e: l.e, t: l.t, d: l.d, start: Date.now(), an: 0, pause: 0, extra: true, ueb: l.ueb.map(x => ({ u: x.u, s: x.s.length, w: neueUeb(x.u).w, f: klon(x.s), ...(x.g ? { g: x.g } : {}) })) };
  setzWert(); laufFest(); location.hash = '#/einheit';
};
AKT.trLogWeg = async () => { if (!await frage('Einheit löschen?', 'Sie verschwindet auch aus Verlauf und Bestwerten.', 'Löschen')) return; const t = trDaten(), id = S.param; t.logs = t.logs.filter(l => l.id !== id); speichereEinstellungen(); location.hash = '#/training'; toast('Gelöscht.'); };

SEITEN.uebung = {
  eng: true, get titel() { return ueVon(S.param).t; }, unter: () => esc(ueVon(S.param).g),
  render() {
    const u = S.param, h = trHistorie(u), s = h.flatMap(x => x.s), top = topSatz(s), mitKg = s.some(x => x[0] > 0), e = ueSet(u), stell = `<div class="reihe"><button class="knopf leise" data-akt="trUeSet" data-u="${esc(u)}">Ziel, Notiz und Schritte</button></div>`;
    if (!h.length) return `<div class="leer"><b>Noch nichts eingetragen</b><p>Nach dem ersten Training steht hier dein Verlauf.</p></div>${stell}`;
    const m = mitKg ? Math.max(...s.map(maxKraft)) : 0, kg = Math.max(...s.map(x => x[0]));
    return `<div class="gd-s kr-g"><div><small>Bester Satz</small><b>${satzText(u, top)}</b></div><div><small>${mitKg ? 'Max. geschätzt' : 'Sätze gesamt'}</small><b>${mitKg ? `${kgText(Math.round(m))} kg` : s.length}</b></div><div><small>Einheiten</small><b>${h.length}</b></div></div>
      ${trSagt(trCoach(ueZiel(u)).text)}
      ${e.z ? `<section class="bl kr-ziel"><div class="bl-k"><h2>${kg >= e.z ? 'Ziel erreicht' : 'Dein Ziel'}</h2><span class="r-w ${kg >= e.z ? 'gut' : ''}">${kgText(kg)} von ${kgText(e.z)} kg</span></div><div class="sh-spur"><i style="width:${Math.min(100, kg / e.z * 100)}%"></i></div></section>` : ''}
      ${h.length > 1 ? `<section class="bl"><div class="bl-k"><h2>${mitKg ? 'Geschätzte Maximalkraft in kg' : ueVon(u).a === 's' ? 'Längster Satz in Sekunden' : 'Meiste Wiederholungen'}</h2></div><div class="sh-chart dunkel" id="krLinie"></div></section>` : ''}
      ${e.n ? block('Notiz', `<li class="r-leer">${esc(e.n)}</li>`) : ''}
      ${block('Verlauf', h.map(x => `<li><a class="r" href="#/trlog/${esc(x.l.id)}"><span class="r-t"><b>${esc(saetzeText(u, x.s))}</b><small>${esc([x.l.t, GEFUEHL.find(y => y[0] === x.g)?.[1]].filter(Boolean).join(', '))}</small></span><span class="r-w">${wannKurz(x.l.d)}</span>${pfeil()}</a></li>`).join(''))}${stell}`;
  },
  nach() {
    const h = trHistorie(S.param).reverse(), mitKg = h.some(x => x.s.some(s => s[0] > 0)), tage = new Map();
    for (const x of h) tage.set(x.l.d, Math.max(tage.get(x.l.d) || 0, ...x.s.map(s => mitKg ? Math.round(maxKraft(s) * 10) / 10 : s[1])));
    verlaufsLinie($('#krLinie'), [...tage].map(([d, n]) => ({ d, n })), { fmt: kgText, titel: 'Verlauf' });
  },
};

/* ================= Analyse ================= */

const trZiel = () => trDaten().ziel || 3;
const fortschritt = ab => [...new Set(kraftLogs().filter(l => l.d >= ab).flatMap(l => l.ueb.map(x => x.u)))].map(u => {
  const h = trHistorie(u).filter(x => x.l.d >= ab).reverse(); if (h.length < 3) return null;
  const mitKg = h.every(x => arbeit(x.s).kg > 0), w = x => Math.max(...x.s.map(s => mitKg ? maxKraft(s) : s[0] ? 0 : s[1])), a = w(h[0]), z = Math.max(w(h.at(-1)), w(h.at(-2)));
  return a ? { u, mitKg, a, z, p: (z / a - 1) * 100, n: h.length, tage: Math.max(1, abstand(h.at(-1).l.d) - abstand(h[0].l.d)) } : null;
}).filter(Boolean).sort((a, b) => b.p - a.p);
/* Direkte Sätze je Muskel und Woche, gerechnet ab der ersten Einheit im Zeitraum */
function saetzeJeMuskel(ab) {
  const l = kraftLogs().filter(x => x.d >= ab), n = {}; if (!l.length) return { w: 1, l: [] };
  const w = Math.max(1, (1 - abstand(l.at(-1).d)) / 7); for (const x of l) for (const y of x.ueb) { const g = ueVon(y.u).g; if (g) n[g] = (n[g] || 0) + y.s.length; }
  return { w, l: UE_GRUPPEN.map(g => ({ g, n: (n[g] || 0) / w })) };
}
const wochenStart = n => iso(plusTage(montag(new Date()), -7 * n));
const inWoche = n => { const a = wochenStart(n), z = iso(plusTage(tag(a), 6)); return trLogs().filter(l => l.d >= a && l.d <= z).length; };
const inWochen = t => t < 14 ? mehrzahl(t, 'Tag', 'Tagen') : `${Math.round(t / 7)} Wochen`;
/* Was der Trainer aus den Zahlen liest, das Wichtigste zuerst */
function trErkenntnisse(tage = 84) {
  const k = kraftLogs(), ab = iso(plusTage(new Date(), 1 - tage)), l = k.filter(x => x.d >= ab), aus = [];
  if (k.length < 3) return [`Noch ${mehrzahl(3 - k.length, 'Krafteinheit', 'Krafteinheiten')}, dann siehst du hier, wo du besser wirst.`];
  if (!l.length) return ['In diesem Zeitraum gibt es keine Krafteinheit.'];
  const f = fortschritt(ab), top = f[0]; if (top?.p >= 2) aus.push(`${ueVon(top.u).t} läuft am besten: plus ${Math.round(top.p)} % in ${inWochen(top.tage)}.`);
  const fest = f.map(x => [x, trCoach(ueZiel(x.u))]).find(([, c]) => c.art === 'runter'); if (fest) aus.push(`${ueVon(fest[0].u).t} hängt fest. Geh einmal auf ${kgText(fest[1].kg)} kg runter und bau neu auf.`);
  const m = saetzeJeMuskel(ab), wenig = m.w >= 2 ? m.l.filter(x => ['Brust', 'Rücken', 'Beine', 'Beinrückseite und Po'].includes(x.g) && x.n < 6).sort((a, b) => a.n - b.n)[0] : null;
  if (wenig) aus.push(`${wenig.g}: nur ${kgText(Math.round(wenig.n * 10) / 10)} Sätze pro Woche. Rund 10 sind ein gutes Ziel, wenn du aufbauen willst.`);
  const alle = trLogs().filter(x => x.d >= ab), wo = Math.max(1, (1 - abstand(alle.at(-1).d)) / 7), schnitt = alle.length / wo;
  if (wo >= 2) aus.push(schnitt >= trZiel() - .15 ? `Du trainierst ${kgText(Math.round(schnitt * 10) / 10)} Mal pro Woche. Dein Ziel sitzt.` : `Du kommst auf ${kgText(Math.round(schnitt * 10) / 10)} Einheiten pro Woche, dein Ziel sind ${trZiel()}.`);
  return aus.length ? aus : ['Alles im grünen Bereich. Bleib dran.'];
}
function trKalender() {
  const tage = new Map(); for (const l of trLogs()) tage.set(l.d, tage.get(l.d) === 'k' || l.ueb.length ? 'k' : 's');
  const a = plusTage(montag(new Date()), -77);
  return `<div class="kr-kal" role="img" aria-label="Trainingstage der letzten zwölf Wochen">${WT.map((t, i) => `<span>${t}</span>${Array.from({ length: 12 }, (_, w) => { const d = iso(plusTage(a, w * 7 + i)); return `<i class="${tage.get(d) || ''} ${d > heute() ? 'zu' : ''} ${d === heute() ? 'jetzt' : ''}"></i>`; }).join('')}`).join('')}</div><p class="kr-leg"><i class="k"></i>Kraft<i class="s"></i>Anderer Sport</p>`;
}
SEITEN.tranalyse = {
  eng: true, titel: 'Analyse',
  render() {
    const t = TR.tage || 84, ab = iso(plusTage(new Date(), 1 - t)), e = trErkenntnisse(t), f = fortschritt(ab), m = saetzeJeMuskel(ab), l = trLogs().filter(x => x.d >= ab), sport = l.filter(x => x.art === 'sport'), ko = trDaten().koerper, je = {};
    for (const x of sport) { const y = je[x.t] ??= { n: 0, min: 0 }; y.n++; y.min += x.min || 0; }
    const fz = x => wegZeile({ ziel: '#/uebung/' + x.u, t: ueVon(x.u).t, u: x.mitKg ? `Maximum geschätzt ${kgText(Math.round(x.a))} auf ${kgText(Math.round(x.z))} kg` : `${kgText(x.a)} auf ${kgText(x.z)} ${ueVon(x.u).a === 's' ? 'Sekunden' : 'Wiederholungen'}`, w: `${x.p > 0 ? '+' : x.p < 0 ? '−' : ''}${Math.round(Math.abs(x.p))} %` });
    return `<div class="wahl" role="group" aria-label="Zeitraum">${[[28, '4 Wochen'], [84, '12 Wochen'], [365, '1 Jahr']].map(([k, n]) => `<button class="${t === k ? 'an' : ''}" aria-pressed="${t === k}" data-akt="trTage" data-n="${k}">${n}</button>`).join('')}</div>
      <div class="h2"><div class="h-z"><section class="held hz kr-held"><div><span class="sh-label">Dein Trainer sagt</span><h2>${esc(e[0])}</h2>${e.slice(1).map(x => `<p>${esc(x)}</p>`).join('')}</div>${trFigur(84)}</section>
      <div class="gd-s kr-g"><div><small>Einheiten</small><b>${l.length}</b></div><div><small>Volumen</small><b>${volText(l.reduce((a, x) => a + volumen(x), 0))}</b></div><div><small>Pro Woche</small><b>${l.length ? kgText(Math.round(l.length / Math.max(1, (1 - abstand(l.at(-1).d)) / 7) * 10) / 10) : 0}</b></div></div>
      ${f.length ? block('Fortschritt je Übung', f.slice(0, TR.fMehr ? 99 : 6).map(fz).join(''), f.length > 6 && !TR.fMehr ? `<button class="sh-link" data-akt="trFMehr">Alle ${f.length}</button>` : '') : ''}</div>
      <div class="h-p"><section class="bl"><div class="bl-k"><h2>Trainingstage, 12 Wochen</h2></div>${trKalender()}
        <details class="klapp"><summary>Ziel: ${trZiel()} pro Woche</summary><div class="chipwahl">${[1, 2, 3, 4, 5, 6].map(n => `<label><input type="radio" name="trZ" value="${n}" data-wechsel="trWoZiel" ${n === trZiel() ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></details></section>
      ${m.l.length ? `<section class="bl"><div class="bl-k"><h2>Sätze je Muskel und Woche</h2></div><ul class="sh-quellen kr-mu">${m.l.map(x => `<li><span>${esc(x.g)}</span><b>${kgText(Math.round(x.n * 10) / 10)}</b><div class="sh-spur"><i style="width:${Math.min(100, x.n * 10)}%"></i></div></li>`).join('')}</ul><p class="ruhig">Voller Balken: 10 Sätze, eine gängige Faustregel für Muskelaufbau. Gezählt wird nur der Hauptmuskel, Arme und Schultern arbeiten beim Drücken und Ziehen zusätzlich mit.</p></section>` : ''}</div>
      <div class="h-s">${kraftLogs().length ? '<section class="bl"><div class="bl-k"><h2>Volumen pro Woche in kg</h2></div><div class="sh-chart dunkel" id="krWochen"></div></section>' : ''}
      ${block('Anderer Sport', Object.entries(je).sort((a, b) => b[1].n - a[1].n).map(([k, x]) => `<li class="r"><span class="r-t"><b>${esc(k)}</b><small>${x.min ? `${fmtZahl(x.min)} Minuten` : ''}</small></span><span class="r-w">${x.n} Mal</span></li>`).join(''))}
      <section class="bl"><div class="bl-k"><h2>Körpergewicht</h2><button class="sh-link" data-akt="trKoerper">Eintragen</button></div>${ko.length ? `<p class="kr-kg">${kgText([...ko].sort((a, b) => a.id.localeCompare(b.id)).at(-1).kg)} kg</p>` : '<p class="ruhig">Freiwillig. Ab zwei Einträgen siehst du den Verlauf.</p>'}<div class="sh-chart dunkel" id="krKoerper"></div></section>
      ${kraftLogs().length ? '<div class="reihe"><button class="knopf leise" data-akt="trCsv">Als Tabelle</button></div>' : ''}</div></div>`;
  },
  nach() {
    const l = kraftLogs(), t = TR.tage || 84, n = t > 100 ? 26 : t > 30 ? 12 : 4, d = Array.from({ length: n }, (_, i) => { const von = wochenStart(n - 1 - i), a = tag(von), bis = iso(plusTage(a, 6)); return { w: Math.round(l.filter(x => x.d >= von && x.d <= bis).reduce((m, x) => m + volumen(x), 0)), kurz: fmtKurz.format(a), lang: `Woche ab ${fmtKurz.format(a)}`, blass: i === n - 1 }; });
    saeulen($('#krWochen'), d, { titel: 'Volumen pro Woche', namen: 42 });
    verlaufsLinie($('#krKoerper'), [...trDaten().koerper].sort((a, b) => a.id.localeCompare(b.id)).map(x => ({ d: x.id, n: x.kg })), { fmt: x => `${kgText(x)} kg`, titel: 'Körpergewicht' });
  },
};
AKT.trTage = z => { TR.tage = Number(z.dataset.n); bleib(); };
AKT.trFMehr = () => { TR.fMehr = true; bleib(); };
EIN.trWoZiel = z => { trDaten().ziel = Number(z.value); z.blur(); trSpeichern('Gespeichert.'); };
AKT.trKoerper = async () => {
  const ok = await dialog(`<form method="dialog"><h2>Körpergewicht</h2><div class="m-zwei"><label class="m-feld">Kilo<input type="text" inputmode="decimal" id="kK" autocomplete="off" required></label><label class="m-feld">Datum<input type="date" id="kD" value="${heute()}" max="${heute()}" required></label></div><div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok !== 'ja') return; const kg = zahlAus($('#kK').value), id = $('#kD').value; if (!(kg > 20 && kg < 400) || !id) return toast('Das Gewicht passt nicht.');
  const t = trDaten(); t.koerper = [...t.koerper.filter(x => x.id !== id), { id, kg }]; trSpeichern('Gespeichert.');
};
AKT.trCsv = () => gibBlobs([[alsCsv([['Datum', 'Einheit', 'Übung', 'Satz', 'kg', 'Wiederholungen oder Sekunden'], ...kraftLogs().reverse().flatMap(l => l.ueb.flatMap(x => x.s.map(([kg, w], i) => [fmtVoll(l.d), l.t, ueVon(x.u).t, i + 1, kgText(kg), w])))]), `Training-${heute()}.csv`]]);

/* Kurse und anderer Sport, zum Beispiel über Urban Sports. Eine Schnittstelle für Mitglieder gibt es dort nicht, deshalb von Hand. */
const SPORT = ['Yoga', 'Pilates', 'Schwimmen', 'Klettern', 'Laufen', 'Radfahren', 'Boxen', 'HIIT'];
AKT.trSport = async z => {
  const l = z?.dataset.id && logVon(z.dataset.id), alt = trLogs().filter(x => x.art === 'sport');
  const ok = await dialog(`<form method="dialog"><h2>${l ? 'Sport' : 'Was hast du gemacht?'}</h2><label class="m-feld">Sport oder Kurs<input type="text" id="oT" list="oTL" maxlength="50" value="${esc(l?.t || '')}" autocomplete="off" required></label><datalist id="oTL">${[...new Set([...alt.map(x => x.t), ...SPORT])].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <div class="m-zwei"><label class="m-feld">Datum<input type="date" id="oD" value="${l?.d || heute()}" max="${heute()}" required></label><label class="m-feld">Minuten<input type="number" inputmode="numeric" id="oM" min="0" max="900" value="${l?.min ?? 60}"></label></div>
    <label class="m-feld">Wo<input type="text" id="oO" list="oOL" maxlength="50" value="${esc(l?.o || '')}" autocomplete="off"></label><datalist id="oOL">${[...new Set(alt.map(x => x.o).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <label class="m-feld">Notiz<textarea id="oN" rows="2" maxlength="400">${esc(l?.n || '')}</textarea></label><div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  const t = $('#oT')?.value.trim(); if (ok !== 'ja' || !t) return;
  const n = $('#oN').value.trim(), o = $('#oO').value.trim(), neu = { id: l?.id || neueId(), art: 'sport', d: $('#oD').value || heute(), z: l?.z || uhrzeit(new Date()), min: Math.min(900, Math.max(0, Math.round(Number($('#oM').value)) || 0)), t, ueb: [], ...(o ? { o } : {}), ...(n ? { n } : {}) };
  const d = trDaten(); d.logs = l ? d.logs.map(x => x.id === l.id ? neu : x) : [...d.logs, neu]; trSpeichern('Eingetragen.');
};
/* Welche Seiten zum Training gehören, und ob es das Ziel noch gibt */
const kraftSeite = k => k === 'training' || (ELTERN[k] ? kraftSeite(ELTERN[k]) : false);
const trGibts = (seite, id) => seite === 'einheit' ? !!TR.lauf : seite === 'trplan' ? trPlaene().some(p => p.id === id) : seite === 'trlog' ? !!logVon(id) : seite === 'uebung' ? ueVon(id).t !== 'Gelöschte Übung' : true;
