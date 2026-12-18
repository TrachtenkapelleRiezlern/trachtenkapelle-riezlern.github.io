# Einen Rückblick schreiben

Ein Rückblick ist ein Ordner mit einer Textdatei und Fotos:

```text
Rueckblicke/2026_adventskonzert/
├── text.md       ← Angaben und Text
├── cover.jpg     ← Titelbild (optional)
└── bilder/       ← alle Fotos (optional)
    ├── 01.jpg
    └── 02.jpg
```

## So geht's

1. Auf dem eigenen Computer einen Ordner anlegen. Der Name beginnt mit dem Jahr und enthält keine Leerzeichen oder Umlaute, z.B. `2026_adventskonzert`.
2. Die Datei [`_vorlage/text.md`](_vorlage/text.md) hineinkopieren und ausfüllen.
3. Fotos in den Unterordner `bilder` legen, am besten schon verkleinert (höchstens 1920 Pixel breit). Größere Fotos werden nach dem Hochladen automatisch verkleinert, das Original belegt im Repository aber dauerhaft Platz.
4. Hier auf GitHub **Add file → Upload files** wählen, den ganzen Ordner ins Fenster ziehen und mit **Commit changes** bestätigen. GitHub nimmt höchstens 100 Dateien auf einmal.

Nach ein paar Minuten ist der Rückblick online. Mehr ist nicht nötig, insbesondere keine Bilderliste. Spätere Änderungen am Text gehen direkt auf GitHub: `text.md` öffnen und auf den Stift klicken.

## Angaben am Anfang von `text.md`

| Feld | Pflicht | Bedeutung |
|------|---------|-----------|
| `titel` | ✓ | Überschrift |
| `datum` | ✓ | `2026-11-29` oder nur `2026` |
| `kategorie` | ✓ | `Konzerte`, `Feste`, `Ausflüge` oder `Vereinsleben` |
| `tags` | | zusätzliche Schlagworte, mit Komma getrennt |
| `beschreibung` | | eigener Kurztext; sonst wird der erste Absatz verwendet |
| `detailbild` | | anderes großes Bild auf der Detailseite, z.B. `bilder/plakat.jpg` |
| `status` | | `abgesagt` zeigt einen Stempel auf dem Titelbild |

## Text

| Gewünscht | Schreibweise |
|-----------|--------------|
| neuer Absatz | eine Leerzeile |
| **fett** | `**fett**` |
| *kursiv* | `*kursiv*` |
| Zwischenüberschrift | `## Überschrift` |
| Aufzählung | `- Punkt` |
| Link | `[Text](https://…)` |
| Foto mit Bildtext | `![Bildtext](bilder/foto.jpg)` |

Zwei Fotos direkt untereinander, ohne Leerzeile dazwischen, erscheinen nebeneinander.

Auf größeren Bildschirmen steht das erste Foto rechts neben dem Text, der danach kommt. Alle weiteren Fotos erscheinen in voller Breite.

## Fotos

- Alle Fotos aus `bilder`, die nicht im Text vorkommen, erscheinen automatisch als Galerie am Ende, sortiert nach Dateiname.
- **Mehrere Alben:** Unterordner anlegen, z.B. `bilder/1 Freitag/` und `bilder/2 Samstag/`. Der Ordnername wird zur Überschrift, die Nummer bestimmt nur die Reihenfolge.
- **Titelbild:** `cover.jpg` neben `text.md`. Ohne `cover.jpg` zeigt die Übersicht das erste Foto.
- **Viele Fotos:** Eine Auswahl der besten hier ablegen und den Rest im Text verlinken: `[Alle Fotos ansehen](https://…)`.
- iPhone-Fotos im Format HEIC vorher als JPG speichern.

## Der Rückblick erscheint nicht?

Unter **Actions → Rückblicke generieren** steht auf Deutsch, was nicht stimmt, z.B. „Bild bilder/03.jpg nicht gefunden“. Solange ein Fehler besteht, bleibt die Website auf dem letzten funktionierenden Stand.
