# Die verrückte Uhr

Eine analoge Uhr, deren Zahlen vertauscht sind. Jeder Zeiger wandert in der gewohnten Zeit von
seiner Zahl zur nächsten, immer im Uhrzeigersinn, nur eben unterschiedlich schnell.

Es gibt sie zweimal mit denselben Themes und Einstellungen:

| | Datei | Gespeichert wird |
|---|---|---|
| HTML-Seite (Doppelklick) | `verrueckte-uhr.html` | im localStorage des Browsers |
| Home-Assistant-Karte | `dist/verrueckte-uhr.js` | in der Kartenkonfiguration |

## Karte in Home Assistant einbauen

### Über den Marketplace (HACS)

1. *Marketplace (HACS) → ⋮ → Benutzerdefiniertes Repository*.
2. `https://github.com/mllrmnn/verrueckte-uhr` eintragen, Typ **Dashboard**.
3. „Die verrückte Uhr“ herunterladen und die Seite neu laden.
4. *Karte hinzufügen → Die verrückte Uhr*.

### Von Hand

1. `dist/verrueckte-uhr.js` nach `config/www/` kopieren.
2. Unter *Einstellungen → Dashboards → ⋮ → Ressourcen* die Ressource
   `/local/verrueckte-uhr.js` als **JavaScript-Modul** anlegen.
   (Fehlt der Menüpunkt, im Benutzerprofil den erweiterten Modus einschalten.)
3. Seite neu laden, dann *Karte hinzufügen → Die verrückte Uhr*.

Nach einem Update der Datei die Ressource auf `…uhr.js?v=2` (dann `?v=3` usw.) ändern,
sonst zeigt der Browser die alte Fassung aus dem Zwischenspeicher.

Ein eigenes Theme gehört zu der Karte, in der es gespeichert wurde. Über *Export und Import*
lässt es sich in eine andere Karte oder in die HTML-Seite übertragen.

## Entwickeln

Geändert wird nur in `src/`, danach:

```powershell
python build.py
```

| Datei | Inhalt |
|---|---|
| `src/themes.js` | Einstellungen, Themes, Zustand, Export und Import |
| `src/uhr.js` | Zeichnen der Uhr |
| `src/editor.js` | Uhr mit allen Reglern (Seite und Karteneditor) |
| `src/seite.js`, `src/seite.html` | HTML-Seite |
| `src/karte.js` | Home-Assistant-Karte |
| `dev/ha-test.html` | ahmt Karte und Editor ohne Home Assistant nach |

Eine neue Einstellung wird in `src/themes.js` eingetragen und erscheint damit in beiden Fassungen.
Ihren Platz (Karte, Reiter, Abschnitt) bestimmt `LAYOUT` in `src/editor.js`; ohne Eintrag landet sie
unter „Weitere“.

Zum Testen der Karte einen lokalen Server starten und `http://127.0.0.1:8765/dev/ha-test.html` öffnen:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

## Lizenz und Fremdanteile

- [MIT-Lizenz](LICENSE)
- Es enthält keine fremden Bibliotheken, Bilder oder Schriftdateien. Schriftarten werden nur
  beim Namen genannt und kommen vom jeweiligen Gerät.
