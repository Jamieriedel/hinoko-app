'use strict';
/* Zentrale · Strategie: Ziel, Vorhaben, Monatscheck, Geschäftsmodell */

const qText = m => `Ende ${mLang(m)}`;
const vhAufgaben = id => aufgaben().filter(x => x.v === id);
function vhStand(v) { const l = vhAufgaben(v.id), f = l.filter(x => x.f).length; return { n: l.length, f, text: l.length ? `${f} von ${l.length} erledigt` : 'Noch keine Aufgaben' }; }
const vhZeile = v => { const s = vhStand(v); return `<li><a class="r vh" href="#/vorhaben/${v.id}"><span class="r-t"><b>${esc(v.t)}</b><small>${s.text}</small>${s.f ? `<span class="sh-spur"><i style="width:${s.f / s.n * 100}%"></i></span>` : ''}</span>${pfeil()}</a></li>`; };
function weg() {
  if (!navDa('ziele')) return '';
  const n = naechstesZiel();
  return `<ol class="wg"><li class="war"><b>${schnittText()}</b><small>heute</small></li>${S.finanzen.weg.map(x => `<li class="${x === n ? 'an' : ''}"><b>${x.beutel}</b><small>${mKurz(x.bis)} ${x.bis.slice(2, 4)}</small></li>`).join('')}</ol><p>Beutel im Monat</p>`;
}
SEITEN.strategie = {
  eng: true, titel: 'Strategie',
  render() {
    const ziel = stEigen().ziel ?? S.strategie?.ziel ?? '', f = fokus(), sp = vorhaben().filter(x => x.s === 'spaeter'), fertig = vorhaben().filter(x => x.s === 'fertig'), bis = f.map(x => x.bis).filter(Boolean).sort()[0], faellig = checkFaellig(), z = navDa('ziele') ? ziListe() : [];
    const letzter = stEigen().checks.filter(x => x.fertig).map(x => x.id).sort().pop(), m = S.shop && shopMonate().pop();
    return `<div class="h2"><div class="h-z"><section class="held hz"><button class="hz-t" data-akt="stZiel"><span class="sh-label">Dein Ziel</span><h2>${ziel ? esc(ziel) : 'Wohin soll hinoko dich bringen?'}</h2></button>${weg()}</section>
      ${block(`Fokus${bis ? ` bis ${qText(bis)}` : ''}`, f.map(vhZeile).join('') || '<li class="r-leer">Such dir höchstens drei Vorhaben aus. Alles andere wartet.</li>', '<button class="sh-link" data-akt="vhNeu">Neu</button>')}
      ${sp.length ? `<details class="klapp"><summary>Später (${sp.length})</summary><ul class="rl">${sp.map(vhZeile).join('')}</ul></details>` : ''}
      ${fertig.length ? `<details class="klapp"><summary>Geschafft (${fertig.length})</summary><ul class="rl">${fertig.map(vhZeile).join('')}</ul></details>` : ''}
</div>
      <div class="h-p">${block('Überblick', wegZeile({ ziel: '#/check', t: 'Monatscheck', u: faellig ? `${mLang(faellig)} ist fällig` : letzter ? `Zuletzt ${mLang(letzter)}` : 'Einmal im Monat, etwa 10 Minuten', heiss: !!faellig })
        + (z.length ? wegZeile({ ziel: '#/ziele', t: 'Messbare Ziele', w: `${z.filter(x => (x.ist || 0) >= x.soll).length} von ${z.length}` }) : '')
        + (m ? wegZeile({ ziel: '#/zahlen', t: 'Shop', w: `${eur(m.umsatz || 0)}`, u: mLang(m.m) }) : '') + wegZeile({ ziel: '#/auswertung', t: 'Instagram', w: folgerListe().length ? `${fmtZahl(folgerListe().pop().n)} Follower` : '' })
        + wegZeile({ ziel: '#/grundlagen', t: 'Geschäftsmodell', u: 'Für wen, womit, wovon' }))}</div></div>`;
  },
};
AKT.stZiel = async () => {
  const alt = stEigen().ziel ?? S.strategie?.ziel ?? '', ok = await dialog(`<form method="dialog"><h2>Dein Ziel</h2><label class="m-feld">In einem Satz, mit Zahl und Datum<textarea id="sZ" rows="4" maxlength="240">${esc(alt)}</textarea></label><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'ja') { stEigen().ziel = $('#sZ').value.trim(); stSpeichern(); }
};

/* ---------- Vorhaben ---------- */

SEITEN.vorhaben = {
  eng: true, get titel() { return vorhaben().find(x => x.id === S.param)?.t || 'Vorhaben'; },
  render() {
    const v = vorhaben().find(x => x.id === S.param), l = vhAufgaben(v.id), offen = l.filter(x => !x.f), f = l.filter(x => x.f), s = vhStand(v);
    return `${v.w ? `<p class="lead">${esc(v.w)}</p>` : ''}
      <div class="vh-s"><span class="sh-spur"><i style="width:${s.n ? s.f / s.n * 100 : 0}%"></i></span><span>${s.text}${v.bis ? `, bis ${qText(v.bis)}` : ''}</span></div>
      ${block('Aufgaben', offen.map(x => aufZeile(x, true)).join('') || (l.length ? '<li class="r-leer">Alles erledigt.</li>' : '<li class="r-leer">Was ist der erste Schritt?</li>'))}
      ${schnellFeld(v.id)}
      ${f.length ? `<details class="klapp"><summary>Erledigt (${f.length})</summary><ul class="rl">${f.map(x => aufZeile(x, true)).join('')}</ul></details>` : ''}
      <div class="reihe vh-k">${v.s === 'fokus' ? `<button class="knopf ${s.n && s.f === s.n ? '' : 'leise'}" data-akt="vhStatus" data-s="fertig">Geschafft</button><button class="knopf leise" data-akt="vhStatus" data-s="spaeter">Auf später</button>` : `<button class="knopf" data-akt="vhStatus" data-s="fokus">In den Fokus</button>`}<button class="link" data-akt="vhAendern">Bearbeiten</button></div>`;
  },
};
const zuViel = v => fokus().filter(x => x.id !== v.id).length >= 3;
AKT.vhStatus = async z => {
  const v = vorhaben().find(x => x.id === S.param), s = z.dataset.s; if (!v) return;
  if (s === 'fokus' && zuViel(v)) return void dialog('<form method="dialog"><h2>Drei sind genug</h2><p>Du hast schon drei Vorhaben im Fokus. Schließ zuerst eins ab oder stell eins auf später.</p><div class="reihe ende"><button class="knopf" value="">Verstanden</button></div></form>');
  stSetz('vorhaben', { ...v, s }); speichereEinstellungen(); toast({ fertig: 'Geschafft.', spaeter: 'Wartet jetzt.', fokus: 'Jetzt im Fokus.' }[s]);
  if (s === 'fokus') bleib(); else location.hash = '#/strategie';
};
async function vhForm(v) {
  const j = new Date(), monate = [...new Set([...(v?.bis ? [v.bis] : []), ...Array.from({ length: 9 }, (_, i) => iso(new Date(j.getFullYear(), Math.floor(j.getMonth() / 3) * 3 + 2 + i * 3, 1)).slice(0, 7))])].sort();
  const ok = await dialog(`<form method="dialog"><h2>${v ? 'Vorhaben' : 'Neues Vorhaben'}</h2><label class="m-feld">Was willst du erreichen?<input type="text" id="vT" maxlength="80" value="${esc(v?.t || '')}" autocomplete="off" required></label>
    <label class="m-feld">Warum gerade das?<textarea id="vW" rows="3" maxlength="400">${esc(v?.w || '')}</textarea></label>
    <label class="m-feld">Bis<select id="vB">${monate.map((m, i) => `<option value="${m}" ${(v?.bis || monate[iso(j).slice(5, 7) % 3 === 0 ? 1 : 0]) === m ? 'selected' : ''}>${qText(m)}</option>`).join('')}</select></label>
    <div class="reihe ende">${v ? '<button class="knopf rot" value="weg" formnovalidate>Löschen</button>' : '<button class="knopf leise" value="" formnovalidate>Abbrechen</button>'}<button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'weg') {
    const l = vhAufgaben(v.id).filter(x => !x.f); if (!await frage('Vorhaben löschen?', l.length ? `${mehrzahl(l.length, 'offene Aufgabe bleibt', 'offene Aufgaben bleiben')} in der Planung, ohne Vorhaben.` : 'Es verschwindet aus der Strategie.', 'Löschen')) return;
    for (const { v: _, ...x } of vhAufgaben(v.id)) stSetz('aufgaben', x);
    stWeg('vorhaben', v.id); speichereEinstellungen(); location.hash = '#/strategie'; return toast('Gelöscht.');
  }
  const t = $('#vT')?.value.trim(); if (ok !== 'ja' || !t) return;
  const neu = { ...(v || { id: neueId() }), t, w: $('#vW').value.trim(), bis: $('#vB').value }; neu.s ??= zuViel(neu) ? 'spaeter' : 'fokus';
  stSetz('vorhaben', neu); stSpeichern(v ? '' : neu.s === 'fokus' ? 'Jetzt im Fokus.' : 'Unter „Später“ abgelegt, drei sind schon im Fokus.');
}
AKT.vhNeu = () => vhForm();
AKT.vhAendern = () => vhForm(vorhaben().find(x => x.id === S.param));

/* ---------- Monatscheck: Zahlen ansehen, drei Fragen beantworten ---------- */

const FRAGEN = [['gut', 'Was hat funktioniert?'], ['weg', 'Was lässt du künftig weg?'], ['fokus', 'Worauf kommt es nächsten Monat an?']];
const monatPlus = (m, n) => { const d = mTag(m); return iso(new Date(d.getFullYear(), d.getMonth() + n, 1)).slice(0, 7); };
const checkVon = m => stEigen().checks.find(x => x.id === m);
/* Fällig ab dem 25. für den laufenden Monat, bis zum 20. für den davor */
function checkFaellig() {
  const t = new Date().getDate(), m = t >= 25 ? heute().slice(0, 7) : t <= 20 ? monatPlus(heute().slice(0, 7), -1) : '';
  return m && (S.shop || buchungen().length) && !checkVon(m)?.fertig ? m : '';
}
const checkStandard = () => new Date().getDate() >= 21 ? heute().slice(0, 7) : monatPlus(heute().slice(0, 7), -1);
/* Der Vorsatz aus dem letzten Check steht einen Monat lang auf der Startseite */
const checkFokus = () => { const m = heute().slice(0, 7); return (checkVon(m)?.fertig && checkVon(m).fokus) || checkVon(monatPlus(m, -1))?.fokus || ''; };
function checkWerte(m) {
  const s = S.shop && shopMonate().find(x => x.m === m), b = buchungen().filter(x => x.d.startsWith(m)), e = cent(b.reduce((a, x) => a + (x.art === 'ein' ? 1 : -1) * wert(x), 0));
  return [...(S.shop ? [['Beutel', s?.beutel ?? 0, fmtZahl], ['Umsatz', s?.umsatz || 0, eur], ['Bestellungen', s?.bestellungen || 0, fmtZahl]] : []), ['Ergebnis', e, plusMinus],
    ['Beiträge', alleBeitraege().filter(v => hatGepostet(v) && gepostetAm(v).startsWith(m)).length, fmtZahl], ['Erledigte Aufgaben', aufgaben().filter(x => x.f?.startsWith(m) && (!x.v || x.v === HINOKO.id || !prVon(x.v))).length, fmtZahl]];
}
const CH = { m: '' };
SEITEN.check = {
  eng: true, titel: 'Monatscheck',
  rechts: () => { const j = heute().slice(0, 7); return `<select class="chip" data-wechsel="chMonat" aria-label="Monat">${Array.from({ length: 12 }, (_, i) => monatPlus(j, -i)).map(m => `<option value="${m}" ${m === (CH.m || checkStandard()) ? 'selected' : ''}>${mLang(m)}</option>`).join('')}</select>`; },
  render() {
    const m = CH.m || checkStandard(), c = checkVon(m) || {}, a = checkWerte(m), v = checkWerte(monatPlus(m, -1)), ziel = navDa('ziele') && naechstesZiel(), vor = checkVon(monatPlus(m, -1))?.fokus;
    return `${vor ? `<p class="lead">Dein Vorsatz war: ${esc(vor)}</p>` : ''}
      <table class="sh-tab zweier ck"><thead><tr><td></td><th>${mLang(m).split(' ')[0]}</th><th>${mLang(monatPlus(m, -1)).split(' ')[0]}</th></tr></thead><tbody>${a.map(([t, w, f], i) => `<tr><td>${t}${t === 'Beutel' && ziel ? `<small>Ziel ${ziel.beutel}</small>` : ''}</td><td><b>${f(w)}</b></td><td>${f(v[i][1])}</td></tr>`).join('')}</tbody></table>
      ${m === heute().slice(0, 7) ? '<p class="ruhig">Der Monat läuft noch.</p>' : ''}
      <div class="ck-f">${FRAGEN.map(([k, t]) => `<label class="m-feld">${t}<textarea rows="2" data-wechsel="chText" data-k="${k}">${esc(c[k] || '')}</textarea></label>`).join('')}</div>
      <div class="reihe vh-k">${c.fertig ? `<span class="stand bereit">Abgeschlossen am ${fmtVoll(c.fertig)}</span>` : '<button class="knopf" data-akt="chFertig">Monat abschließen</button>'}</div>`;
  },
};
const chSetz = d => { const m = CH.m || checkStandard(); stSetz('checks', { id: m, ...checkVon(m), ...d }); };
EIN.chMonat = z => { CH.m = z.value; bleib(); };
EIN.chText = z => { chSetz({ [z.dataset.k]: z.value.trim() }); speichereEinstellungen(); };
AKT.chFertig = () => { chSetz({ fertig: heute(), ...Object.fromEntries($$('[data-wechsel=chText]').map(t => [t.dataset.k, t.value.trim()])) }); stSpeichern('Monat abgeschlossen.'); };

/* ---------- Geschäftsmodell auf einer Seite ---------- */

const MODELL = [['wer', 'Für wen'], ['was', 'Was du anbietest'], ['warum', 'Was hinoko ausmacht'], ['engpass', 'Engpass'], ['hebel', 'Hebel, nach Wirkung'], ['marge', 'Was übrig bleibt'], ['zeit', 'Deine Zeit'], ['nicht', 'Bewusst nicht'], ['risiko', 'Risiken'], ['pruef', 'Prüfpunkt']];
const modell = k => stEigen().modell[k] ?? S.strategie?.modell?.[k] ?? '';
SEITEN.grundlagen = {
  eng: true, titel: 'Geschäftsmodell',
  render: () => `<div class="gm">${MODELL.map(([k, t]) => `<button data-akt="gmAendern" data-k="${k}"><small>${t}</small><span class="${modell(k) ? '' : 'ruhig'}">${esc(modell(k) || 'Noch leer')}</span></button>`).join('')}</div>`,
};
AKT.gmAendern = async z => {
  const k = z.dataset.k, t = MODELL.find(x => x[0] === k)[1], ok = await dialog(`<form method="dialog"><h2>${t}</h2><textarea id="gmT" rows="6" maxlength="800" aria-label="${t}">${esc(modell(k))}</textarea><div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok === 'ja') { stEigen().modell[k] = $('#gmT').value.trim(); stSpeichern(); }
};
