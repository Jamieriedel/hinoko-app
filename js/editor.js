'use strict';
/* POSTZENTRALE · Editor für einen Beitrag, Posten-Assistent, neuer Beitrag */

const aktuell = () => S.videos.find(v => v.id === S.offen);
const ed = $('#editor');

function oeffne(id, vonRoute) {
  allesRaus();
  const neu = !S.offen;
  S.offen = id; S.tab = PLS.find(k => aktuell().plan.pl[k].an) || 'ig';
  ed.hidden = false;
  document.body.style.overflow = 'hidden';
  if (!vonRoute) history[neu ? 'pushState' : 'replaceState'](null, '', '#/beitrag/' + id);
  zeigGespeichert('');
  renderEditor();
}
function schliesse(vonRoute) {
  allesRaus();
  $('#film').pause();
  ed.hidden = true;
  document.body.style.overflow = '';
  S.offen = null;
  if (!vonRoute) { history.pushState(null, '', '#/' + S.seite); render(); }
}
function blaettern(r) {
  const liste = S.seite === 'beitraege' ? gefiltert() : [...S.videos].sort((a, b) => a.nr - b.nr);
  let i = liste.findIndex(v => v.id === S.offen);
  if (i < 0) { liste.splice(0, liste.length, ...S.videos); i = liste.findIndex(v => v.id === S.offen); }
  if (liste[i + r]) oeffne(liste[i + r].id);
}
AKT.edZu = () => schliesse();
AKT.edBlatt = z => blaettern(Number(z.dataset.r));

function renderEditor() {
  const v = aktuell(); if (!v) return;
  $('#edNr').textContent = v.frei ? v.art : `${v.nr} / ${S.videos.filter(x => !x.frei).length}`;
  $('#edTitel').textContent = v.titel;
  $('#edUnter').textContent = v.frei ? SAEULEN[v.saeule] || '' : `${SAEULEN[v.saeule]} · ${v.untertitel}`;
  renderFilm(v); renderTabs(v); renderText(v); renderOpt(v); renderVorschlaege(v); renderCover(v); renderSeite(v); renderFrei(v);
}
function renderFilm(v) {
  const film = $('#film'), f = vorschauDatei(v) || v.filme[0] || null, bild = !f && v.bilder[0];
  if (film.dataset.p !== (f ? f.p : '')) {
    film.dataset.p = f ? f.p : '';
    if (f && dateiUrl(f.p)) film.src = dateiUrl(f.p); else film.removeAttribute('src');
    film.load();
  }
  film.hidden = !!bild;
  $('#handyBild').hidden = !bild;
  if (bild) $('#handyBild').style.backgroundImage = `url('${thumb(bild.p, 700)}')`;
  film.poster = v.plan.cover ? thumb(v.plan.cover, 700) : '';
  const hatHooks = Object.values(v.hooks).some(Boolean) || v.filme.some(f => f.hook);
  $('#hooks').hidden = !hatHooks;
  $('#hooks').innerHTML = ['A', 'B', 'C'].map(h => {
    const da = v.filme.some(f => f.hook === h && f.art !== 'alt');
    return `<button data-akt="hook" data-hook="${h}" class="${v.plan.hook === h ? 'an' : ''}" title="${da ? '' : 'Für diesen Hook liegt noch kein Video vor'}">Hook ${h}${da ? '' : ' ·'}</button>`;
  }).join('');
  const gesprochen = v.hooks[v.plan.hook];
  $('#hooktext').textContent = gesprochen ? `„${gesprochen}“` : '';
  $('#filminfo').textContent = f?.fern ? 'Dieses Video liegt auf dem Gerät, auf dem du es hinzugefügt hast.' : f ? `Zum Ansehen: ${f.name} · ${f.h}p · ${Math.round(f.d)} s` : bild ? `Bild: ${bild.name}` : v.frei ? 'Noch keine Medien hochgeladen.' : 'Für diesen Hook liegt noch kein Video im Projekt.';
  renderSchicht(v);
}
function renderSchicht(v) {
  const s = $('#appSchicht'), an = $('#schichtAn').checked, k = S.tab;
  s.hidden = !an;
  if (!an) return;
  const text = k === 'yt' ? ytTitel(v) : textFuer(v, k).replace(/\s+/g, ' ').trim();
  const name = S.konten[k].name || S.konten.ig.name || MARKE.handle || '@name';
  s.innerHTML = `<span class="oben-l">${k === 'ig' ? 'Reels' : k === 'yt' ? 'Shorts' : k === 'tt' ? 'Für dich' : 'Reels'}</span>
    <div class="rand"><span><i></i>Gefällt</span><span><i></i>Komm.</span><span><i></i>Teilen</span></div>
    <b>${esc(name)}</b><p>${esc(text) || '<em>Noch kein Text</em>'}</p>`;
}
function renderTabs(v) {
  $('#tabs').innerHTML = PLS.map(k => `<button class="tab ${S.tab === k ? 'an' : ''}" data-akt="tab" data-tab="${k}"><span class="p ${v.plan.pl[k].an ? '' : 'aus'}"></span>${PL[k].name}${v.plan.gepostet[k] ? ' ✓' : ''}</button>`).join('');
}
function renderText(v) {
  const k = S.tab, p = v.plan.pl[k], eigen = k === 'ig' || p.eigen;
  let h = `<div class="pl-kopf"><label class="schalter"><input type="checkbox" id="plAn" ${p.an ? 'checked' : ''}>Auf ${PL[k].name} posten</label>`;
  if (k !== 'ig') h += `<label class="schalter"><input type="checkbox" id="plEigen" ${p.eigen ? 'checked' : ''}>Eigener Text für ${PL[k].name}</label>`;
  h += `<span class="luft"></span><button class="knopf leise klein-k" data-akt="kopier" data-was="text">Text kopieren</button></div>`;
  if (k === 'yt') h += `<input type="text" id="ytTitel" maxlength="140" placeholder="Titel" value="${esc(ytTitel(v))}" ${p.eigen ? '' : 'readonly'} aria-label="YouTube-Titel">`;
  h += `<textarea id="text" ${eigen ? '' : 'readonly'} placeholder="Caption" aria-label="Caption">${esc(textFuer(v, k))}</textarea>`;
  if (!eigen) h += '<p class="klein">Gleicher Text wie auf Instagram. Für einen eigenen Text den Schalter oben umlegen.</p>';
  h += '<div class="zaehler" id="zaehler"></div><div id="textHinweis"></div>';
  $('#textfeld').innerHTML = h;
  zaehle(v);
}
function zaehle(v) {
  const k = S.tab, t = textFuer(v, k), n = hashtags(t);
  let h = `<span class="${t.length > PL[k].max ? 'zu' : ''}">${t.length} von ${PL[k].max} Zeichen</span><span class="${PL[k].tags && n > PL[k].tags ? 'zu' : ''}">${n} Hashtags${k === 'ig' ? ' (3 bis 5 reichen)' : ''}</span>`;
  if (k === 'yt') { const l = ytTitel(v).length; h += `<span class="${l > 100 ? 'zu' : ''}">Titel ${l} von 100</span>`; }
  $('#zaehler').innerHTML = h;
  let hin = '';
  if (k === 'ig' && t.trim()) {
    const eins = t.replace(/\s+/g, ' ').trim();
    hin += `<div class="anriss">${esc(eins.slice(0, 125))}${eins.length > 125 ? '<span>… mehr</span>' : ''}<p class="klein">So viel sieht man, bevor jemand auf „mehr“ tippt.</p></div>`;
  }
  const regeln = markenHinweise(t);
  if (regeln.length) hin += `<div class="hinweis marken-h"><b>Passt das zur Marke?</b><ul>${regeln.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
  $('#textHinweis').innerHTML = hin;
  if (!$('#appSchicht').hidden) renderSchicht(v);
}
const OPT = {
  ig: [['feed', 'Auch im Profil-Raster zeigen', true]],
  fb: [],
  tt: [['kommentare', 'Kommentare erlauben', true], ['duett', 'Duett erlauben', true], ['stitch', 'Stitch erlauben', true], ['ki', 'Als KI-erstellt kennzeichnen', false], ['werbung', 'Werbung offenlegen', false]],
  yt: [['kinder', 'Für Kinder gemacht', false]],
};
const optWert = (v, k, name, vor) => v.plan.pl[k].opt[name] ?? vor;
function renderOpt(v) {
  const k = S.tab, p = v.plan.pl[k];
  let h = `<div class="opt"><h4>Einstellungen für ${PL[k].name}</h4>`;
  if (OPT[k].length) h += `<div class="reihe">${OPT[k].map(([n, t, vor]) => `<label class="schalter"><input type="checkbox" data-opt="${n}" ${optWert(v, k, n, vor) ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
  if (k === 'yt') h += `<label class="reihe">Sichtbarkeit <select data-optwahl="sichtbar">${[['oeffentlich', 'Öffentlich'], ['ungelistet', 'Nicht gelistet'], ['privat', 'Privat']].map(([w, t]) => `<option value="${w}" ${optWert(v, k, 'sichtbar', 'oeffentlich') === w ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  h += `<div><div class="reihe" style="justify-content:space-between"><span class="klein" style="margin:0">Erster Kommentar (optional)</span>${p.komm ? '<button class="link" data-akt="kopier" data-was="komm">kopieren</button>' : ''}</div>
    <textarea id="komm" placeholder="Zum Beispiel eine Frage an die Community oder der Link-Hinweis">${esc(p.komm)}</textarea></div>
    <p class="klein" style="margin:0">Diese Angaben stehen später im Posten-Assistenten als Merkzettel.</p></div>`;
  $('#plOpt').innerHTML = h;
}
function renderVorschlaege(v) {
  $('#vsBox').hidden = !v.vorschlaege.length;
  $('#vorschlaege').innerHTML = v.vorschlaege.map((s, i) => `<div class="vs"><header><b>${esc(s.label)}</b><button class="knopf leise klein-k" data-akt="nimm" data-i="${i}">Übernehmen</button></header><p data-akt="vsAuf">${esc(s.text)}</p></div>`).join('');
}
const ART = { '4k': '4K', 'upload': 'Upload', 'fertig': 'Fertig', 'eigen': 'Eigen', '4k-variante': '4K', 'test': 'Test', 'variante': '' };
function renderCover(v) {
  const c = v.plan.cover;
  $('#coverGross').style.backgroundImage = c ? `url('${thumb(c, 400)}')` : '';
  $('#coverGross').textContent = c ? '' : 'Noch kein Titelbild';
  $('#coverProfil').style.backgroundImage = c ? `url('${thumb(c, 400)}')` : '';
  $('#coverListe').innerHTML = v.bilder.map(b => `<button class="${b.p === c ? 'an' : ''}" data-akt="cover" data-cover="${esc(b.p)}" title="${esc(b.name)}" ${bg(b.p, 120)}>${ART[b.art] ? `<i>${ART[b.art]}</i>` : ''}</button>`).join('')
    || '<span class="klein">Im Projekt liegt noch kein Titelbild für diesen Beitrag.</span>';
}
function renderSeite(v) {
  $('#datum').value = v.plan.datum || '';
  $('#zeit').value = v.plan.zeit || '';
  $('#terminWeg').hidden = !v.plan.datum;
  const andere = v.plan.datum ? S.videos.filter(x => x !== v && x.plan.datum === v.plan.datum) : [];
  $('#terminHinweis').textContent = andere.length ? `Am selben Tag: ${andere.map(x => x.titel).join(', ')}.` : v.plan.datum ? `Geht ${relTag(v.plan.datum)} raus.` : '';
  const f = uploadDatei(v);
  const passend = v.filme.filter(x => passt(x, v.plan.hook));
  $('#datei').innerHTML = `<option value="">Automatisch${f && !v.plan.datei ? ': ' + esc(f.name) : ''}</option>` +
    passend.map(x => `<option value="${esc(x.p)}" ${v.plan.datei === x.p ? 'selected' : ''}>${esc(x.name)} · ${x.h}p · ${x.mb} MB${x.ok ? '' : ' · nur Vorschau'}</option>`).join('');
  $('#inKalender').hidden = !v.plan.datum; $('#inKalender').dataset.id = v.id;
  $('#dateiZeigen').hidden = !f && !v.bilder.length;
  renderCheck(v);
  $('#gepostet').innerHTML = PLS.filter(k => v.plan.pl[k].an).map(k => `<div class="zeile"><label class="schalter"><input type="checkbox" data-post="${k}" ${v.plan.gepostet[k] ? 'checked' : ''}>${PL[k].name}</label>
    <input type="url" data-link="${k}" placeholder="Link zum Beitrag" value="${esc(v.plan.links[k] || '')}" aria-label="Link ${PL[k].name}"></div>`).join('') || '<span class="klein">Keine Plattform an.</span>';
  renderZahlen(v);
  $('#notiz').value = v.plan.notiz || '';
  $('#verlauf').innerHTML = [...v.plan.verlauf].reverse().map(e => `<li><time>${fmtKurz.format(tag(e.t.slice(0, 10)))} ${e.t.slice(11)}</time>${esc(e.was)}</li>`).join('') || '<li>Noch keine Änderungen.</li>';
}
function renderZahlen(v) {
  const da = PLS.filter(k => v.plan.gepostet[k]);
  $('#zahlenBox').hidden = !da.length;
  $('#zahlen').innerHTML = da.map(k => `<div class="zahlreihe"><b>${PL[k].name}</b><div>${ZAHLEN.map(([n, t]) => `<label>${t}<input type="number" min="0" inputmode="numeric" data-zahl="${k}.${n}" value="${v.plan.zahlen[k]?.[n] ?? ''}"></label>`).join('')}</div></div>`).join('')
    + '<p class="klein">Aus den Insights der Plattform übernehmen. Die Auswertung rechnet damit.</p>';
}
function renderCheck(v) {
  const p = pruefe(v), ok = p.every(x => x.ok);
  $('#check').innerHTML = p.map(x => `<li class="${x.ok ? 'ok' : ''}">${esc(x.text)}</li>`).join('');
  const b = $('#btnBereit');
  if (v.plan.bereit && ok) { b.textContent = 'Bereit ✓ (zurück auf Entwurf)'; b.className = 'knopf gross gruen'; b.disabled = false; }
  else { b.textContent = 'Bereit zum Posten'; b.className = 'knopf gross'; b.disabled = !ok; }
}
function renderFrei(v) {
  $('#medienFrei').innerHTML = v.frei ? `<label class="ablegen" id="ablegen">Video oder Bilder <u>auswählen</u><input type="file" id="medienDatei" accept="video/*,image/*" multiple hidden></label>
    <p class="klein">${v.filme.length} ${v.filme.length === 1 ? 'Video' : 'Videos'}, ${v.bilder.length} ${v.bilder.length === 1 ? 'Bild' : 'Bilder'} im Beitrag.</p>
    <ul class="m-medien">${[...v.filme, ...v.bilder.filter(b => b.quelle === 'medien')].map(m => `<li><span>${esc(m.name)}${m.fern ? ' <small>auf anderem Gerät</small>' : ''}</span><button class="sh-x" data-akt="medienWeg" data-p="${esc(m.p)}" aria-label="${esc(m.name)} entfernen">×</button></li>`).join('')}</ul>` : '';
  $('#freiFuss').innerHTML = v.frei ? `<div class="reihe" style="margin-top:22px"><button class="knopf leise klein-k" data-akt="freiName">Bearbeiten</button><button class="knopf rot klein-k" data-akt="freiWeg">Beitrag entfernen</button></div>` : '';
}
function geaendert(v, was) {
  speichern(v);
  if (was !== 'text') { renderFilm(v); renderCover(v); renderSeite(v); renderTabs(v); }
  else renderCheck(v);
}

/* ---------- Aktionen im Editor ---------- */

AKT.hook = z => { const v = aktuell(); v.plan.hook = z.dataset.hook; v.plan.datei = ''; merke(v, `Hook ${v.plan.hook} gewählt`); geaendert(v); };
AKT.tab = z => { const v = aktuell(); S.tab = z.dataset.tab; renderTabs(v); renderText(v); renderOpt(v); renderSchicht(v); };
AKT.cover = z => { const v = aktuell(); v.plan.cover = z.dataset.cover; merke(v, 'Titelbild gewählt'); geaendert(v); };
AKT.vsAuf = z => z.parentElement.classList.toggle('offen');
AKT.nimm = z => {
  const v = aktuell(), t = v.vorschlaege[Number(z.dataset.i)].text;
  if (S.tab === 'ig') v.plan.caption = t; else { v.plan.pl[S.tab].eigen = true; v.plan.pl[S.tab].text = t; }
  merke(v, `Caption-Vorschlag übernommen (${PL[S.tab].name})`);
  renderText(v); speichern(v); renderCheck(v); toast(`Für ${PL[S.tab].name} übernommen.`);
};
async function kopiere(text, was) {
  try { await navigator.clipboard.writeText(text); toast(`${was} kopiert.`); }
  catch { toast('Kopieren hat nicht geklappt. Bitte den Text von Hand markieren.'); }
}
AKT.kopier = z => {
  const v = aktuell(), k = z.dataset.pl || S.tab;
  if (z.dataset.was === 'komm') return kopiere(v.plan.pl[k].komm, 'Kommentar');
  if (z.dataset.was === 'titel') return kopiere(ytTitel(v), 'Titel');
  kopiere(textFuer(v, k), 'Text');
};
AKT.terminWeg = () => { const v = aktuell(); v.plan.datum = ''; v.plan.zeit = ''; merke(v, 'Termin entfernt'); geaendert(v); };
AKT.bereit = () => {
  const v = aktuell(); v.plan.bereit = !v.plan.bereit; merke(v, v.plan.bereit ? 'Auf Bereit gesetzt' : 'Zurück auf Entwurf');
  speichern(v); renderCheck(v);
  if (v.plan.bereit) toast(`${v.titel} ist bereit zum Posten.`);
};
AKT.coverFrame = async () => {
  const v = aktuell(), quelle = uploadDatei(v) || vorschauDatei(v);
  if (!quelle) return toast('Für diesen Hook liegt noch kein Video vor.');
  toast('Hole das Bild aus dem Video …');
  try { const j = await sende(`/api/cover/${v.id}/frame`, { p: quelle.p, t: $('#film').currentTime || 0 }); await uebernimmCover(v.id, j.p); }
  catch (e) { toast(e.message); }
};
async function uebernimmCover(id, p) {
  allesRaus();
  await neuLaden();
  const v = S.videos.find(v => v.id === id);
  v.plan.cover = p; merke(v, 'Titelbild gesetzt'); speichern(v, true); renderEditor(); toast('Titelbild gesetzt.');
}

ed.addEventListener('input', e => {
  const v = aktuell(); if (!v) return;
  const t = e.target, k = S.tab;
  if (t.id === 'text') { if (k === 'ig') v.plan.caption = t.value; else v.plan.pl[k].text = t.value; merke(v, `Text geändert (${PL[k].name})`); zaehle(v); return geaendert(v, 'text'); }
  if (t.id === 'ytTitel') { v.plan.pl.yt.titel = t.value; zaehle(v); return geaendert(v, 'text'); }
  if (t.id === 'komm') { v.plan.pl[k].komm = t.value; return speichern(v); }
  if (t.id === 'notiz') { v.plan.notiz = t.value; return speichern(v); }
  if (t.dataset.link) { v.plan.links[t.dataset.link] = t.value; return speichern(v); }
  if (t.dataset.zahl) {
    const [pl, n] = t.dataset.zahl.split('.');
    (v.plan.zahlen[pl] ??= {})[n] = t.value === '' ? '' : Math.max(0, Number(t.value));
    v.plan.zahlen[pl].stand = heute();
    return speichern(v);
  }
});
ed.addEventListener('change', async e => {
  const v = aktuell(); if (!v) return;
  const t = e.target, k = S.tab;
  if (t.id === 'schichtAn') return renderSchicht(v);
  if (t.id === 'plAn') { v.plan.pl[k].an = t.checked; merke(v, `${PL[k].name} ${t.checked ? 'an' : 'aus'}`); return geaendert(v); }
  if (t.id === 'plEigen') {
    const p = v.plan.pl[k]; p.eigen = t.checked;
    if (p.eigen && !p.text) p.text = v.plan.caption || '';
    if (p.eigen && k === 'yt' && !p.titel) { p.eigen = false; p.titel = ytTitel(v); p.eigen = true; }
    renderText(v); return geaendert(v, 'text');
  }
  if (t.dataset.opt) { v.plan.pl[k].opt[t.dataset.opt] = t.checked; return speichern(v); }
  if (t.dataset.optwahl) { v.plan.pl[k].opt[t.dataset.optwahl] = t.value; return speichern(v); }
  if (t.id === 'komm') return renderOpt(v);
  if (t.id === 'datum') { v.plan.datum = t.value; if (t.value && !v.plan.zeit) v.plan.zeit = S.einstellungen.zeit || '18:00'; merke(v, t.value ? `Termin: ${fmtKurz.format(tag(t.value))}` : 'Termin entfernt'); return geaendert(v); }
  if (t.id === 'zeit') { v.plan.zeit = t.value; return geaendert(v); }
  if (t.id === 'datei') { v.plan.datei = t.value; return geaendert(v); }
  if (t.dataset.post) { v.plan.gepostet[t.dataset.post] = t.checked; merke(v, `${PL[t.dataset.post].name}: ${t.checked ? 'gepostet' : 'nicht gepostet'}`); return geaendert(v); }
  if (t.id === 'coverDatei' && t.files[0]) {
    const d = t.files[0];
    try { const j = await sende(`/api/cover/${v.id}/bild?name=${encodeURIComponent(d.name)}`, d, true); t.value = ''; await uebernimmCover(v.id, j.p); }
    catch (err) { t.value = ''; toast(err.message); }
  }
  if (t.id === 'medienDatei' && t.files.length) ladeHoch(v, [...t.files]);
});
ed.addEventListener('dragover', e => { const a = e.target.closest?.('#ablegen'); if (a) { e.preventDefault(); a.classList.add('ziel'); } });
ed.addEventListener('dragleave', e => e.target.closest?.('#ablegen')?.classList.remove('ziel'));
ed.addEventListener('drop', e => { const a = e.target.closest?.('#ablegen'); if (a) { e.preventDefault(); a.classList.remove('ziel'); ladeHoch(aktuell(), [...e.dataTransfer.files]); } });
async function ladeHoch(v, dateien) {
  let ok = 0;
  for (const d of dateien) {
    toast(`Lade ${d.name} …`);
    try { await sende(`/api/medien/${v.id}?name=${encodeURIComponent(d.name)}`, d, true); ok++; }
    catch (e) { toast(`${d.name}: ${e.message}`); }
  }
  if (!ok) return;
  allesRaus(); await neuLaden();
  const neu = S.videos.find(x => x.id === v.id);
  if (!neu.plan.cover && neu.bilder[0] && neu.art !== 'Reel') { neu.plan.cover = neu.bilder[0].p; }
  merke(neu, `${ok} ${ok === 1 ? 'Datei' : 'Dateien'} hochgeladen`); speichern(neu, true);
  renderEditor(); toast(`${ok} ${ok === 1 ? 'Datei' : 'Dateien'} hochgeladen.`);
}
document.addEventListener('keydown', e => {
  if (ed.hidden || $('#dlg').open) return;
  if (e.key === 'Escape') return schliesse();
  if (/^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft') blaettern(-1);
  if (e.key === 'ArrowRight') blaettern(1);
});
window.addEventListener('pagehide', allesRaus);

/* ---------- Posten-Assistent ---------- */

function merkzettel(v, k) {
  const o = [];
  OPT[k].forEach(([n, t, vor]) => { const w = optWert(v, k, n, vor); if (w !== vor) o.push(`${t}: ${w ? 'ja' : 'nein'}`); });
  if (k === 'yt') o.push(`Sichtbarkeit: ${{ oeffentlich: 'Öffentlich', ungelistet: 'Nicht gelistet', privat: 'Privat' }[optWert(v, k, 'sichtbar', 'oeffentlich')]}`, 'Für Kinder: ' + (optWert(v, k, 'kinder', false) ? 'ja' : 'nein'));
  return o;
}
function postenHtml(v) {
  const f = uploadDatei(v), aktiv = PLS.filter(k => v.plan.pl[k].an);
  return `<h2>${esc(v.titel)} posten</h2>
    <p>Am Handy: Tippe auf den Knopf und wähle Instagram. Deine Caption liegt dann schon in der Zwischenablage.</p>
    <div class="posten">${aktiv.map(k => {
      const konto = S.konten[k], zettel = merkzettel(v, k), fertig = v.plan.gepostet[k];
      return `<section class="kasten"><h3><i class="saeule" style="background:var(--${k})"></i>${PL[k].name}${fertig ? ' ✓' : ''}</h3>
        ${konto.status === 'fehlt' ? `<div class="hinweis" style="margin:0 0 10px">${esc(konto.notiz || 'Für diese Plattform ist noch kein Konto eingetragen.')}</div>` : ''}
        <button class="knopf gross m-teilen" data-akt="postTeilen" data-pl="${k}" ${f || v.bilder.length ? "" : "disabled"}>Teilen und Text kopieren</button>
        <ol class="schritte">
          <li><span>${f ? esc(f.name) : v.bilder.length ? `${v.bilder.length} Bilder` : '<b style="color:var(--rot)">Kein fertiges Video</b>'}</span><button class="knopf leise klein-k" data-akt="dateiZeigen" ${f ? `data-p="${esc(f.p)}"` : ''} ${f || v.bilder.length ? '' : 'disabled'}>Teilen</button></li>
          ${k === 'yt' ? `<li><span>Titel: ${esc(ytTitel(v)) || '<em>fehlt</em>'}</span><button class="knopf leise klein-k" data-akt="kopier" data-was="titel">Titel kopieren</button></li>` : ''}
          <li><span>${textFuer(v, k).length} Zeichen, ${hashtags(textFuer(v, k))} Hashtags</span><button class="knopf leise klein-k" data-akt="kopier" data-was="text" data-pl="${k}">Text kopieren</button></li>
          ${v.plan.cover && k !== 'yt' ? `<li><span>Titelbild beim Hochladen wählen</span><button class="knopf leise klein-k" data-akt="dateiZeigen" data-p="${esc(v.plan.cover)}">Teilen</button></li>` : ''}
          ${zettel.length ? `<li class="voll"><span>Einstellen: ${esc(zettel.join(' · '))}</span></li>` : ''}
          <li><span>${esc(PL[k].hochText)}</span><a class="knopf klein-k" href="${PL[k].hoch}" target="_blank" rel="noopener">Öffnen</a></li>
          ${v.plan.pl[k].komm ? `<li><span>Ersten Kommentar setzen</span><button class="knopf leise klein-k" data-akt="kopier" data-was="komm" data-pl="${k}">Kopieren</button></li>` : ''}
          <li class="voll"><div><label class="schalter"><input type="checkbox" data-pfertig="${k}" ${fertig ? 'checked' : ''}>Ist gepostet</label>
            <input type="url" data-plink="${k}" placeholder="Link zum Beitrag (optional)" value="${esc(v.plan.links[k] || '')}"></div></li>
        </ol></section>`;
    }).join('') || '<div class="leer"><b>Keine Plattform an</b>Schalte beim Beitrag mindestens eine Plattform ein.</div>'}</div>
    <div class="reihe ende"><button class="knopf" data-akt="dlgZu">Fertig</button></div>`;
}
AKT.posten = async z => {
  if (z.dataset.id && S.offen !== z.dataset.id) oeffne(z.dataset.id);
  const v = aktuell(); if (!v) return;
  await dialog(postenHtml(v), 'breit');
  renderEditor();
};
$('#dlg').addEventListener('change', e => {
  const v = aktuell(), t = e.target; if (!v) return;
  if (t.dataset.pfertig) { v.plan.gepostet[t.dataset.pfertig] = t.checked; merke(v, `${PL[t.dataset.pfertig].name}: ${t.checked ? 'gepostet' : 'nicht gepostet'}`); speichern(v); }
});
$('#dlg').addEventListener('input', e => {
  const v = aktuell(), t = e.target; if (!v) return;
  if (t.dataset.plink) { v.plan.links[t.dataset.plink] = t.value; speichern(v); }
});

/* ---------- Neuer und eigener Beitrag ---------- */

AKT.neu = async () => {
  const ok = await dialog(`<form method="dialog"><h2>Neuer Beitrag</h2>
    <p>Reel, Story, Karussell oder Bild. Video und Bilder lädst du danach im Beitrag hoch.</p>
    <label class="zeile">Titel <input type="text" id="nTitel" maxlength="60" placeholder="z. B. Story zum Start" required style="flex:1"></label>
    <label class="zeile">Art <select id="nArt"><option>Reel</option><option>Story</option><option>Karussell</option><option>Bild</option></select></label>
    <label class="zeile">Säule <select id="nSaeule">${Object.entries(SAEULEN).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Anlegen</button></div></form>`);
  if (ok !== 'ja') return;
  try {
    const j = await sende('/api/frei', { titel: $('#nTitel').value, art: $('#nArt').value, saeule: $('#nSaeule').value });
    allesRaus(); await neuLaden(); render(); oeffne(j.id);
  } catch (e) { toast(e.message); }
};
AKT.freiName = async () => {
  const v = aktuell();
  const ok = await dialog(`<form method="dialog"><h2>Beitrag bearbeiten</h2>
    <label class="zeile">Titel <input type="text" id="nTitel" maxlength="60" value="${esc(v.titel)}" required style="flex:1"></label>
    <label class="zeile">Art <select id="nArt">${['Reel', 'Story', 'Karussell', 'Bild'].map(a => `<option ${a === v.art ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
    <label class="zeile">Säule <select id="nSaeule">${Object.entries(SAEULEN).map(([k, t]) => `<option value="${k}" ${k === v.saeule ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  if (ok !== 'ja') return;
  try { await sende(`/api/frei/${v.id}/titel`, { titel: $('#nTitel').value, art: $('#nArt').value, saeule: $('#nSaeule').value }); allesRaus(); await neuLaden(); renderEditor(); }
  catch (e) { toast(e.message); }
};
AKT.freiWeg = async () => {
  const v = aktuell();
  const ok = await dialog(`<form method="dialog"><h2>Beitrag entfernen?</h2>
    <p>„${esc(v.titel)}“ verschwindet aus dem Plan. Hochgeladene Dateien gehen mit. In deinen Fotos bleiben sie. Der Text liegt noch in den Sicherungen.</p>
    <div class="reihe ende"><button class="knopf leise" value="">Abbrechen</button><button class="knopf rot" value="ja">Entfernen</button></div></form>`);
  if (ok !== 'ja') return;
  try { clearTimeout(warte.get(v.id)); warte.delete(v.id); await sende(`/api/frei/${v.id}/weg`); S.wahl.delete(v.id); schliesse(true); await neuLaden(); history.replaceState(null, '', '#/' + S.seite); render(); toast('Beitrag entfernt.'); }
  catch (e) { toast(e.message); }
};
