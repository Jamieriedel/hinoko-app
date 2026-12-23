# hinoko Postzentrale

Beiträge planen, Zahlen, Finanzen und Ziele im Blick. Läuft als App im Browser, auch offline.

- **Hier liegt nur der Code.** Eigene Daten liegen auf dem Gerät und in einem privaten Repository, nie hier.
- `js/speicher.js`: Speicher auf dem Gerät. `js/abgleich.js`: Abgleich über GitHub. `js/kern.js`: Regeln, Speichern, Seitenwechsel.
- `js/seiten.js`: Start, Beiträge, Kalender, Profil. `js/editor.js`: ein Beitrag und das Posten. `js/mehr.js`: Instagram-Zahlen, Tabelle, Diagramme.
- `js/zahlen.js`, `js/finanzen.js`: Shop, Finanzübersicht, Ziele. `js/buchung.js`: Buchungen und Rechnungen. `js/plan.js`: Finanzplan. `js/euer.js`: EÜR als PDF und Mappe.
- `js/pdflesen.js` liest Betrag, Datum und Absender aus PDF-Rechnungen, auf dem Gerät, mit pdf.js von Mozilla (`pdf/`, Apache-2.0).
- `js/mobil.js`: Schnellzugriff, Teilen, Kalenderdatei, Einstellungen, Updates.
- Marke, Farben, Säulen und Hinweise: `marke.json`. Aussehen: `stil.css`, `zahlen.css`.
- Vor jedem Hochladen `python3 werkzeug/version.py` ausführen, sonst bemerken Geräte das Update nicht.

## Vorbereitete Beiträge

Liegt im privaten Repository eine `eingang.json`, erscheinen ihre Beiträge auf der Startseite als Vorschläge:

```json
{ "vorschlaege": [ { "id": "2027-01-a", "titel": "…", "art": "Reel", "saeule": "pr", "caption": "…", "notiz": "…", "datum": "2027-01-05", "bild": "datei.jpg" } ] }
```

`id` und `titel` sind Pflicht. Bilder liegen im Ordner `eingang/`. Übernommene und verworfene Vorschläge erscheinen nicht wieder.
