# Agentenzentrale

Kurz „Zentrale“, früher hinoko-App. Repo, Adresse, Datenbank und die Kennung in Sicherungen und Terminen heißen weiter `hinoko…`, damit Installationen und Daten erhalten bleiben. `hinoko` meint in der App nur noch den Shop.

Strategie, Planung, Finanzen und Zahlen für ein Ein-Personen-Geschäft. Läuft als App im Browser, auch offline.

Vier Hauptseiten: Heute, Planung, Finanzen, Strategie. Alles andere liegt eine Ebene darunter (`ELTERN` in `js/seiten.js`).

- **Hier liegt nur der Code.** Eigene Daten liegen auf dem Gerät und in einem privaten Repository, nie hier.
- `js/speicher.js`: Speicher auf dem Gerät. `js/abgleich.js`: Abgleich über GitHub. `js/kern.js`: Regeln, Speichern, Seitenwechsel.
- `js/aufgaben.js`: Heute, Planung, Aufgaben. `js/strategie.js`: Ziel, Vorhaben, Monatscheck, Geschäftsmodell. Startwerte kommen aus `strategie.json` im privaten Repository.
- `ocr/`: Texterkennung für fotografierte Rechnungen (Tesseract, Apache-2.0), wird erst beim ersten Foto geladen und läuft auf dem Gerät.
- `js/projekte.js`: Projekte neben hinoko, mit Aufgaben, Finanzen und den letzten Änderungen von GitHub. Buchungen eines Projekts tragen `pj`, `buchungen()` liefert nur hinoko, `alleBuchungen()` alles. Startwerte unter `projekte` in `strategie.json`.
- `js/welt.js`: die Projektreihe auf der Startseite, Licht hat, wer arbeitet. `js/zentrale.js`: was gerade passiert. Wer arbeitet, liest die App aus den Aktivitäten auf GitHub. `js/figuren.js`: die Logos als Figuren. `js/post.js`: Aufträge an Claude als Issues im privaten Repository, Antworten als Kommentare.
- `js/training.js`, `training.css`: Training mit Plänen, Mitschreiben Satz für Satz, Trainer (`trCoach`, Regeln stehen dort) und Analyse. Pläne und Einheiten liegen in `einstellungen.training`, das laufende Training nur auf dem Gerät.
- `js/balance.js`, `balance.css`: Wochenblick über vier Bereiche und der Feierabend, der bis fünf Uhr morgens alles Berufliche ausblendet.
- Startseite: Projekte, Prioliste, Training, dann alles andere. Die Prioliste ist Jamies eigene Reihenfolge (`strategie.prio`). Sortiert wird überall am Griff (`data-zieh`, `ZIEH` in `js/kern.js`).
- `js/seiten.js`: Rahmen, Beiträge, Kalender, Profil. `js/editor.js`: ein Beitrag und das Posten. `js/mehr.js`: Instagram-Zahlen, Tabelle, Diagramme.
- `js/zahlen.js`, `js/finanzen.js`: Shop, Finanzübersicht, Ziele. `js/buchung.js`: Buchungen und Rechnungen. `js/plan.js`: Finanzplan. `js/euer.js`: EÜR als PDF und Mappe.
- `js/pdflesen.js` liest Betrag, Datum und Absender aus PDF-Rechnungen, auf dem Gerät, mit pdf.js von Mozilla (`pdf/`, Apache-2.0).
- `js/mobil.js`: Schnellzugriff, Teilen, Kalenderdatei, Einstellungen, Updates.
- Marke, Farben, Säulen und Hinweise: `marke.json`. Aussehen: `stil.css`, `zahlen.css`, `zentrale.css`, `training.css`.
- Vor jedem Hochladen `python3 werkzeug/version.py` ausführen, sonst bemerken Geräte das Update nicht.

## Vorbereitete Beiträge

Liegt im privaten Repository eine `eingang.json`, erscheinen ihre Beiträge auf der Startseite als Vorschläge:

```json
{ "vorschlaege": [ { "id": "2027-01-a", "titel": "…", "art": "Reel", "saeule": "pr", "caption": "…", "notiz": "…", "datum": "2027-01-05", "bild": "datei.jpg" } ] }
```

`id` und `titel` sind Pflicht. Bilder liegen im Ordner `eingang/`. Übernommene und verworfene Vorschläge erscheinen nicht wieder.
