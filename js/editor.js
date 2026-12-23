'use strict';
/* POSTZENTRALE · Ein Beitrag: bearbeiten, posten, anlegen */

const aktuell = () => S.videos.find(v => v.id === S.offen);
const ed = $('#editor');
let edVorher = null;

function oeffne(id, vonRoute) {
  allesRaus();
  const neu = !S.offen;
  if (neu) edVorher = document.activeElement;
  S.offen = id;
  ed.hidden = false; document.body.classList.add('ed-offen');
  if (!vonRoute) history[neu ? 'pushState' : 'replaceState'](null, '', '#/beitrag/' + id);
  zeigGespeichert('');
  renderEditor();
  $('#edKoerper').scrollTop = 0; $$('#edKoerper>section').forEach(s => { s.scrollTop = 0; });
  if (neu) $('.ed-kopf .rund').focus({ preventScroll: true });
}
function schliesse(vonRoute) {
  allesRaus();
  $('#film').pause();
  ed.hidden = true; document.body.classList.remove('ed-offen');
  const id = S.offen; S.offen = null;
  if (!vonRoute) { history.pushState(null, '', '#/' + S.seite); bleib(); }
  ($(`#inhalt [data-id="${id}"]`) || (edVorher?.isConnected ? edVorher : null))?.focus?.({ preventScroll: true });
}
function blaettern(r) {
  const l = S.seite === 'beitraege' ? gefiltert().filter(v => !S.igNur.includes(v)) : S.videos.filter(v => v.plan.datum).sort(nachTermin), i = l.findIndex(v => v.id === S.offen);
  if (i >= 0 && l[i + r]) oeffne(l[i + r].id);
}
AKT.edZu = () => schliesse();

/* ---------- Zeichnen ---------- */

function renderEditor() {
  const v = aktuell(); if (!v) return;
  $('#edTitel').textContent = v.titel;
  $('#edUnter').textContent = [v.art, v.saeule === 'fr' ? '' : SAEULEN[v.saeule]].filter(Boolean).join(' · ');
  if ($('#text').value !== caption(v)) $('#text').value = caption(v);
  $('#komm').value = v.plan.pl.ig.komm; $('#notiz').value = v.plan.notiz || '';
  $('#angaben').open = !!v.plan.pl.ig.komm || v.plan.pl.ig.opt.feed === false;
  $('#feed').checked = v.plan.pl.ig.opt.feed !== false; $('#feedZ').hidden = v.art === 'Story';
  $('#baustein').hidden = !S.einstellungen.baustein;
  renderMedien(v); zaehle(v); renderSeite(v);
}
function renderMedien(v) {
  const l = medien(v), film = l.find(m => m.typ === 'film') || null, da = film && !film.fern, bilder = l.filter(m => m.typ === 'bild' && thumb(m.p)), el = $('#film');
  if (el.dataset.p !== (film?.p || '')) { el.dataset.p = film?.p || ''; el.removeAttribute('src'); el.load(); if (da) dateiAdresse(film.p).then(u => { if (u && el.dataset.p === film.p) el.src = u; }); }
  const zeigFilm = !!da && !(v.art === 'Karussell' && bilder.length);
  el.hidden = !zeigFilm; el.poster = v.plan.cover ? thumb(v.plan.cover) : '';
  const reihe = zeigFilm ? [] : bilder.length ? bilder.map(b => b.p) : v.plan.cover ? [v.plan.cover] : [];
  $('#handy').className = `handy ${v.art === 'Reel' || v.art === 'Story' ? 'hoch' : ''}`;
  $('#streifen').hidden = !reihe.length; $('#streifen').innerHTML = reihe.map(p => `<span ${bg(p)}></span>`).join('');
  $('#handyLeer').hidden = zeigFilm || !!reihe.length; $('#handyLeer').innerHTML = icon(v.art);
  $('#punkte').hidden = reihe.length < 2; $('#punkte').textContent = `1/${reihe.length}`;
  $('#medienListe').innerHTML = l.map((m, i) => `<li>${m.typ === 'bild' ? `<span class="bild" ${bg(m.p)}></span>` : `<span class="bild ohne">${icon('Reel')}</span>`}<span>${m.typ === 'film' ? `Video${m.d ? `, ${Math.round(m.d)} s` : ''}` : l.length > 1 ? `Bild ${i + 1}` : 'Bild'}${m.fern ? `<small>${m.typ === 'film' ? 'liegt auf dem anderen Gerät' : 'wird noch geholt'}</small>` : ''}</span>
    ${l.length > 1 && i ? `<button class="sh-x" data-akt="medienVor" data-p="${esc(m.p)}" aria-label="Weiter nach vorn">${icon('hoch')}</button>` : ''}<button class="sh-x" data-akt="medienWeg" data-p="${esc(m.p)}" aria-label="Entfernen">${icon('zu')}</button></li>`).join('');
  $('#medienKnopf').textContent = l.length ? 'Weitere hinzufügen' : 'Video oder Bilder hinzufügen';
  // Titelbild
  $('#coverKarte').hidden = v.art === 'Story' || (v.art === 'Bild' && v.bilder.length < 2) || (!l.length && !v.bilder.length);
  $('#coverListe').innerHTML = v.bilder.filter(b => thumb(b.p)).map(b => `<button class="bild ${b.p === v.plan.cover ? 'an' : ''}" data-akt="cover" data-cover="${esc(b.p)}" aria-pressed="${b.p === v.plan.cover}" aria-label="Als Titelbild: ${esc(b.name)}" ${bg(b.p)}></button>`).join('');
  $('#coverFrame').hidden = !da;
}
$('#streifen').addEventListener('scroll', e => { const s = e.target, n = s.children.length; $('#punkte').textContent = `${Math.min(n, Math.round(s.scrollLeft / s.clientWidth) + 1)}/${n}`; }, { passive: true });
function zaehle(v) {
  const t = caption(v), n = hashtags(t), eins = t.replace(/\s+/g, ' ').trim(), regeln = markenHinweise(t);
  $('#zaehler').innerHTML = `<span class="${t.length > IG.max ? 'warn' : ''}">${fmtZahl(t.length)} von ${fmtZahl(IG.max)}</span><span class="${n > IG.tags ? 'warn' : ''}">${mehrzahl(n, 'Hashtag', 'Hashtags')}</span>`;
  $('#textHinweis').innerHTML = (regeln.length ? `<div class="hinweis"><b>Passt das zu hinoko?</b><ul>${regeln.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : '')
    + (eins.length > 125 ? `<p class="anriss"><small>Vor „mehr“ sichtbar</small>${esc(eins.slice(0, 125))}<i> … mehr</i></p>` : '');
}
function renderSeite(v) {
  const st = stand(v), p = pruefe(v), ok = p.every(x => x.ok), post = st === 'gepostet';
  $('#edStand').innerHTML = `<h3>${standPille(v)}</h3>${post ? `<p class="ruhig">Seit ${v.plan.datum ? wann(v) : 'heute'} online.</p>
      ${v.ig ? `<ul class="check zahl">${ZAHLEN.map(([n, t]) => `<li><b>${fmtZahl(summe(v, n))}</b> ${t}</li>`).join('')}</ul>${/^https:\/\//.test(v.ig.link || '') ? `<a class="link" href="${esc(v.ig.link)}" target="_blank" rel="noopener">Beitrag ansehen</a>` : ''}` : `
      <div class="reihe"><button class="knopf ${hatZahlen(v) ? 'leise' : ''}" data-akt="zahlenEin" data-id="${v.id}">${hatZahlen(v) ? `${fmtZahl(summe(v, 'aufrufe'))} Aufrufe, ändern` : 'Zahlen eintragen'}</button></div>
      <label class="m-feld">Link zum Beitrag<input type="url" id="link" value="${esc(v.plan.links.ig || '')}" placeholder="https://"></label>${v.plan.links.ig ? `<a class="link" href="${esc(/^https:\/\//.test(v.plan.links.ig) ? v.plan.links.ig : '#')}" target="_blank" rel="noopener">Beitrag ansehen</a>` : ''}
      <button class="link" data-akt="dochNicht">Doch nicht gepostet</button>`}`
    : `<ul class="check">${p.map(x => `<li class="${x.ok ? 'ok' : ''}">${esc(x.text)}</li>`).join('')}</ul>${v.plan.bereit && ok ? '<button class="link" data-akt="bereit">Freigabe zurücknehmen</button>' : `<button class="knopf breit" data-akt="bereit" ${ok ? '' : 'disabled'}>Freigeben</button>`}
      <button class="link" data-akt="schonGepostet">Ist schon gepostet</button>`}`;
  $('#edPosten').hidden = post; $('#edPosten').classList.toggle('leise', !ok);
  $('#datum').value = v.plan.datum || ''; $('#zeit').value = v.plan.zeit || '';
  $('#terminWeg').hidden = $('#inKalender').hidden = !v.plan.datum || post; $('#inKalender').dataset.id = v.id;
  const andere = v.plan.datum ? S.videos.filter(x => x !== v && x.plan.datum === v.plan.datum) : [], frei = !v.plan.datum ? freieTage()[0] : '';
  $('#terminHinweis').innerHTML = andere.length ? `Am selben Tag: ${esc(andere.map(x => x.titel).join(', '))}` : v.plan.datum ? gross(relTag(v.plan.datum)) : frei ? `<button class="link" data-akt="naechsterTag" data-datum="${frei}">Nächster freier Sendetag: ${fmtTag.format(tag(frei))}</button>` : '';
  $('#verlauf').innerHTML = [...v.plan.verlauf].reverse().map(e => `<li><time>${fmtKurz.format(tag(e.t.slice(0, 10)))} ${e.t.slice(11)}</time>${esc(e.was)}</li>`).join('') || '<li>Noch keine Änderungen.</li>';
}
function geaendert(v) { speichern(v); renderMedien(v); renderSeite(v); }

/* ---------- Eingaben ---------- */

ed.addEventListener('input', e => {
  const v = aktuell(), t = e.target; if (!v) return;
  if (t.id === 'text') { v.plan.caption = t.value; merke(v, 'Caption geändert'); zaehle(v); speichern(v); renderSeite(v); }
  else if (t.id === 'komm') { v.plan.pl.ig.komm = t.value; speichern(v); }
  else if (t.id === 'notiz') { v.plan.notiz = t.value; speichern(v); }
  else if (t.id === 'link') { v.plan.links.ig = t.value.trim(); speichern(v); }
});
ed.addEventListener('change', async e => {
  const v = aktuell(), t = e.target; if (!v) return;
  if (t.id === 'feed') { v.plan.pl.ig.opt.feed = t.checked; speichern(v); }
  else if (t.id === 'datum') { v.plan.datum = t.value; if (t.value && !v.plan.zeit) v.plan.zeit = S.einstellungen.zeit || '18:00'; if (!t.value) v.plan.zeit = ''; merke(v, t.value ? `Termin: ${fmtKurz.format(tag(t.value))}` : 'Termin entfernt'); geaendert(v); }
  else if (t.id === 'zeit') { v.plan.zeit = t.value; geaendert(v); }
  else if (t.id === 'coverDatei' && t.files[0]) { const d = t.files[0]; t.value = ''; try { const j = await sende(`/api/cover/${v.id}/bild?name=${encodeURIComponent(d.name)}`, d, true); await uebernimmCover(v.id, j.p); } catch (err) { toast(err.message); } }
  else if (t.id === 'medienDatei' && t.files.length) { const l = [...t.files]; t.value = ''; ladeHoch(v, l); }
});
ed.addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); ed.classList.add('ziel'); } });
ed.addEventListener('dragleave', e => { if (e.target === ed || !e.relatedTarget) ed.classList.remove('ziel'); });
ed.addEventListener('drop', e => { if (e.dataTransfer?.files.length) { e.preventDefault(); ed.classList.remove('ziel'); ladeHoch(aktuell(), [...e.dataTransfer.files]); } });
async function ladeHoch(v, dateien) {
  const neu = [];
  for (const d of dateien) {
    toast(dateien.length > 1 ? `Lade ${neu.length + 1} von ${dateien.length} …` : 'Lade …');
    try { neu.push((await sende(`/api/medien/${v.id}?name=${encodeURIComponent(d.name)}`, d, true)).p); } catch (e) { toast(e.message); }
  }
  if (!neu.length) return;
  await neuLaden();
  const w = S.videos.find(x => x.id === v.id); if (!w) return;
  w.plan.reihe = medien(w).map(m => m.p);
  if (!w.plan.cover && w.art !== 'Reel') w.plan.cover = medien(w).find(m => m.typ === 'bild')?.p || '';
  merke(w, `${mehrzahl(neu.length, 'Datei', 'Dateien')} hinzugefügt`); speichern(w, true);
  if (S.offen === w.id) renderEditor(); else bleib();
  toast(`${mehrzahl(neu.length, 'Datei', 'Dateien')} hinzugefügt.`);
}
async function uebernimmCover(id, p) {
  await neuLaden();
  const v = S.videos.find(v => v.id === id); if (!v) return;
  v.plan.cover = p; merke(v, 'Titelbild gesetzt'); speichern(v, true);
  if (S.offen === id) renderEditor(); toast('Titelbild gesetzt.');
}
AKT.cover = z => { const v = aktuell(); v.plan.cover = z.dataset.cover; merke(v, 'Titelbild gewählt'); geaendert(v); };
AKT.coverFrame = async () => {
  const v = aktuell(), f = medien(v).find(m => m.typ === 'film'); if (!f) return;
  toast('Hole das Bild aus dem Video …');
  try { const j = await sende(`/api/cover/${v.id}/frame`, { p: f.p, t: $('#film').currentTime || 0 }); await uebernimmCover(v.id, j.p); } catch (e) { toast(e.message); }
};
AKT.medienVor = z => { const v = aktuell(), l = medien(v).map(m => m.p), i = l.indexOf(z.dataset.p); if (i < 1) return; [l[i - 1], l[i]] = [l[i], l[i - 1]]; v.plan.reihe = l; merke(v, 'Reihenfolge geändert'); geaendert(v); };
AKT.medienWeg = async z => {
  if (!await frage('Datei entfernen?', 'Sie verschwindet aus diesem Beitrag. In deinen Fotos bleibt sie.', 'Entfernen')) return;
  await allesGespeichert(); await dateiEntfernen(z.dataset.p); await neuLaden(); renderEditor(); toast('Datei entfernt.');
};
AKT.terminWeg = () => { const v = aktuell(); v.plan.datum = ''; v.plan.zeit = ''; merke(v, 'Termin entfernt'); geaendert(v); };
AKT.naechsterTag = z => { const v = aktuell(); v.plan.datum = z.dataset.datum; v.plan.zeit = S.einstellungen.zeit || '18:00'; merke(v, `Termin: ${fmtKurz.format(tag(v.plan.datum))}`); geaendert(v); };
AKT.bereit = () => { const v = aktuell(); v.plan.bereit = !v.plan.bereit; merke(v, v.plan.bereit ? 'Freigegeben' : 'Freigabe zurückgenommen'); geaendert(v); if (v.plan.bereit) toast(`${v.titel} ist bereit.`); };
AKT.schonGepostet = () => { const v = aktuell(); alsGepostet(v, true); geaendert(v); toast('Als gepostet markiert.'); };
AKT.dochNicht = () => { const v = aktuell(); alsGepostet(v, false); geaendert(v); };
AKT.baustein = () => { const v = aktuell(), b = (S.einstellungen.baustein || '').trim(); if (!b) return; if (caption(v).includes(b)) return toast('Der Baustein steht schon in der Caption.'); v.plan.caption = `${caption(v).trimEnd()}${caption(v).trim() ? '\n\n' : ''}${b}`; $('#text').value = v.plan.caption; zaehle(v); geaendert(v); };
async function kopiere(text, was) {
  if (!text) return toast(`Noch keine ${was}.`);
  try { await navigator.clipboard.writeText(text); toast(`${was} kopiert.`); } catch { toast('Kopieren hat nicht geklappt. Bitte den Text von Hand markieren.'); }
}
AKT.kopier = z => { const v = aktuell(); z.dataset.was === 'komm' ? kopiere(v.plan.pl.ig.komm, 'Kommentar') : kopiere(caption(v), 'Caption'); };
document.addEventListener('keydown', e => {
  if ($('#dlg').open || e.metaKey || e.ctrlKey || e.altKey) return;
  const tippt = /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName);
  if (ed.hidden) { if (!tippt && e.key === 'n') { e.preventDefault(); AKT.neu(); } else if (!tippt && e.key === '/' && $('.suche input')) { e.preventDefault(); $('.suche input').focus(); } return; }
  if (e.key === 'Escape') return tippt ? e.target.blur() : schliesse();
  if (tippt) return;
  if (e.key === 'ArrowLeft') blaettern(-1);
  if (e.key === 'ArrowRight') blaettern(1);
});
window.addEventListener('pagehide', allesRaus);

/* ---------- Posten ---------- */

function postDateien(v) {
  const l = medien(v), film = l.find(m => m.typ === 'film');
  if (v.art === 'Karussell') return l.map(m => m.p);
  if (film && v.art !== 'Bild') return [film.p];
  return l.length ? (v.art === 'Bild' ? [l[0].p] : l.map(m => m.p)) : [];
}
AKT.posten = async z => {
  if (z?.dataset?.id && S.offen !== z.dataset.id) oeffne(z.dataset.id);
  const v = aktuell(); if (!v) return;
  const f = fehlt(v).filter(x => x !== 'Termin'), dateien = postDateien(v), fern = dateien.some(p => !PZ.dateien.has(p)), handy = teiltDateien(), k = v.plan.pl.ig.komm;
  for (const p of [...dateien, v.plan.cover].filter(Boolean)) if (!PZ.inhalt.has(p)) { const b = await dateiInhalt(p); if (b) PZ.inhalt.set(p, b); }   // vorab holen: Teilen muss direkt auf den Tipp folgen
  const w = await dialog(`<form method="dialog"><h2>${esc(v.titel)}</h2>
    ${f.length ? `<div class="hinweis">Es fehlt noch: ${esc(f.join(', '))}.</div>` : ''}${fern ? '<div class="hinweis">Das Video liegt auf dem Gerät, auf dem du es hinzugefügt hast. Poste am besten von dort.</div>' : ''}
    <ol class="schritte"><li><div><b>${handy ? 'An Instagram geben' : 'Datei sichern'}</b><span>${handy ? 'Im Teilen-Menü Instagram wählen. Die Caption ist dann schon kopiert.' : 'Landet bei deinen Downloads. Die Caption wird gleich mitkopiert.'}</span></div><button type="button" class="knopf" data-akt="postTeilen" ${dateien.length && !fern ? '' : 'disabled'}>${handy ? 'Teilen' : 'Sichern'}</button></li>
      <li><div><b>Caption einfügen</b><span>${caption(v) ? esc(caption(v).replace(/\s+/g, ' ').slice(0, 70)) + (caption(v).length > 70 ? ' …' : '') : 'Noch keine Caption'}</span></div><button type="button" class="knopf leise" data-akt="kopier" ${caption(v) ? '' : 'disabled'}>Kopieren</button></li>
      ${v.art === 'Reel' && v.plan.cover ? `<li><div><b>Titelbild wählen</b><span>In Instagram unter „Titelbild bearbeiten“</span></div><button type="button" class="knopf leise" data-akt="dateiZeigen" data-p="${esc(v.plan.cover)}">${handy ? 'Teilen' : 'Sichern'}</button></li>` : ''}
      ${k ? `<li><div><b>Ersten Kommentar setzen</b><span>${esc(k.slice(0, 70))}</span></div><button type="button" class="knopf leise" data-akt="kopier" data-was="komm">Kopieren</button></li>` : ''}</ol>
    <div class="reihe ende"><button class="knopf leise" value="">Noch nicht</button>${handy ? '' : `<a class="knopf leise" href="${IG.hoch}" target="_blank" rel="noopener">Instagram öffnen</a>`}<button class="knopf hell" value="ja">Ist gepostet</button></div></form>`, 'breit');
  PZ.inhalt.clear();
  if (w === 'ja') { alsGepostet(v, true, true); speichern(v, true); renderEditor(); toast('Stark. In ein paar Tagen kannst du die Zahlen eintragen.'); }
};
AKT.postTeilen = () => {
  const v = aktuell(), t = caption(v);
  if (t && navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Caption kopiert.'), () => toast('Caption bitte einzeln kopieren.'));
  gibDateien(postDateien(v));
};
AKT.dateiZeigen = z => gibDateien([z.dataset.p]);

/* ---------- Anlegen, umbenennen, entfernen ---------- */

const beitragsFelder = v => `<label class="m-feld">Titel<input type="text" id="nT" maxlength="60" value="${esc(v.titel)}" placeholder="Worum geht es?" required autocomplete="off"></label>
  <div class="m-feld">Format${chipWahl('nA', ARTEN_ALLE.map(a => [a, a]), v.art)}</div><div class="m-feld">Säule${chipWahl('nS', Object.entries(SAEULEN), v.saeule)}</div>`;
const beitragsWerte = () => ({ titel: $('#nT')?.value.trim(), art: $('[name=nA]:checked')?.value, saeule: $('[name=nS]:checked')?.value });
AKT.neu = async z => {
  const datum = z?.dataset?.datum || '';
  const ok = await dialog(`<form method="dialog"><h2>${datum ? `Neu für ${fmtTag.format(tag(datum))}` : 'Neuer Beitrag'}</h2>${beitragsFelder({ titel: '', art: 'Reel', saeule: 'fr' })}
    <label class="m-feld">Notiz<textarea id="nN" rows="3" placeholder="Stichworte, Aufhänger, Link"></textarea></label>
    <div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf leise" value="auf">Ausarbeiten</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  const w = beitragsWerte(); if (!ok || !w.titel) return;
  try {
    const j = await sende('/api/frei', { ...w, notiz: $('#nN').value.trim(), datum, zeit: datum ? S.einstellungen.zeit || '18:00' : '' });
    await neuLaden(); if (S.offen) schliesse(true); bleib();
    if (ok === 'auf') oeffne(j.id); else toast(datum ? 'Beitrag eingeplant.' : 'Idee gespeichert.');
  } catch (e) { toast(e.message); }
};
AKT.freiName = async () => {
  const v = aktuell(), ok = await dialog(`<form method="dialog"><h2>Beitrag ändern</h2>${beitragsFelder(v)}<div class="reihe ende"><button class="knopf leise" value="" formnovalidate>Abbrechen</button><button class="knopf" value="ja">Speichern</button></div></form>`);
  const w = beitragsWerte(); if (ok !== 'ja' || !w.titel) return;
  try { await allesGespeichert(); await sende(`/api/frei/${v.id}/titel`, w); await neuLaden(); renderEditor(); } catch (e) { toast(e.message); }
};
AKT.freiWeg = async () => {
  const v = aktuell();
  if (!await frage('Beitrag entfernen?', `„${esc(v.titel)}“ verschwindet mit seinen Dateien aus dem Plan. In deinen Fotos bleibt alles. Der Text liegt noch in den Sicherungen.`, 'Entfernen')) return;
  try { clearTimeout(warte.get(v.id)); warte.delete(v.id); await sende(`/api/frei/${v.id}/weg`); schliesse(true); await neuLaden(); history.replaceState(null, '', '#/' + S.seite); render(); toast('Beitrag entfernt.'); } catch (e) { toast(e.message); }
};
