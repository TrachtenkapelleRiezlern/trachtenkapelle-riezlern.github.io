# Trachtenkapelle Riezlern – Website

Statische Website der Trachtenkapelle Riezlern, gehostet auf GitHub Pages.
Die Inhalte liegen direkt im Repository – ohne CMS, Framework oder Server.

## Ordnerstruktur

```text
/
├── index.html                  ← Startseite
├── rueckblicke.html            ← Chronologische Übersicht aller Rückblicke
├── rueckblick.html             ← Detailseite für einen Rückblick
├── termine.html                ← Kommende Termine
├── musik.html                  ← Internes Musikarchiv, aus SQLite generiert
├── verein.html                 ← Verein, Geschichte, Vorstand, Jugend, Alphorn
├── geschichte.html             ← Archivierte Vereinsgeschichte
├── musikanten.html             ← Musikantinnen & Musikanten
├── kontakt.html                ← Kontakt
├── impressum.html              ← Impressum & Datenschutz
├── style.css                   ← Globales Stylesheet
├── js/                         ← ein Modul pro Thema, keine Build-Schritte
│   ├── layout.js               ← Kopfzeile, Fußzeile, Menü (jede Seite)
│   ├── slideshow.js            ← Titelbilder der Startseite
│   ├── termine.js              ← Termine
│   ├── rueckblicke.js          ← Rückblicke
│   ├── lightbox.js             ← Großansicht der Rückblick-Fotos
│   ├── musik.js                ← Musikarchiv
│   └── util.js                 ← gemeinsame Helfer
│
├── Rueckblicke/                ← Alle vergangenen Ereignisse / Erinnerungen
│   ├── README.md               ← Anleitung zum Schreiben
│   ├── _vorlage/               ← Vorlage für neue Rückblicke
│   └── 2025_adventskonzert/
│       ├── text.md             ← Angaben und Text
│       ├── cover.jpg           ← Vorschaubild / Titelbild
│       └── bilder/             ← Fotos, Unterordner werden zu Alben
│
├── Termine/                    ← Termine, aus CSV/JSON generiert
├── data/
│   ├── rueckblicke/            ← aus text.md generiert, nicht bearbeiten
│   ├── termine.csv             ← Terminpflege
│   └── musik.db                ← Musikarchiv-Datenbank
├── images/                     ← Allgemeine Bilder für Layout, Verein, Register …
├── python_scripts/
│   ├── build_musik.py
│   ├── build_rueckblicke.py
│   ├── sync_termine.py
│   └── compress_bilder.py
└── .github/workflows/
    ├── build_musik.yml
    ├── build_rueckblicke.yml
    └── github_workflow_sync.yml
```

## Rückblicke pflegen

**Anleitung zum Schreiben: [`Rueckblicke/README.md`](Rueckblicke/README.md)**

Jeder Rückblick ist ein Ordner mit `text.md` und Fotos. `python_scripts/build_rueckblicke.py` erzeugt daraus die JSON-Dateien in `data/rueckblicke/`, die die Website lädt. Diese Dateien nicht von Hand bearbeiten. Auf GitHub passiert das bei jeder Änderung unter `Rueckblicke/` automatisch.

Lokal bauen oder nur prüfen:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r python_scripts/requirements.txt
python3 python_scripts/build_rueckblicke.py
python3 python_scripts/build_rueckblicke.py --check
```

Die erlaubten Kategorien und damit die Filter-Buttons stehen oben im Skript in `KATEGORIEN`.

Die leere Datei `.nojekyll` muss bleiben: ohne sie würde GitHub Pages die `text.md`-Dateien selbst verarbeiten.

## Termine pflegen

Termine werden in Google Sheets gepflegt. GitHub Actions lädt daraus `data/termine.csv` und synchronisiert anschließend `Termine/` und `Termine/index.json`.

Google Sheet:

```text
https://docs.google.com/spreadsheets/d/14qnUPCQeRqDsPerpj-848IgoBDI53lwBVmT45awWFUw/edit
```

Die Tabelle muss für „Jeder mit dem Link“ lesbar sein, damit GitHub Actions sie ohne Anmeldung als CSV herunterladen kann.

Wichtige Spalten:

| Spalte | Beispiel | Pflicht |
|--------|----------|---------|
| Start Time | `Mo. 22.09.25 20:00` | ✓* |
| Datum | `28.06.2026` | ✓* |
| Titel / Title | `Geburtstagsfest` | ✓ |
| Kategorie | `feste` | ✓ |
| Ort / Location | `Riezlern` | |
| Uhrzeit | `20:00` | |
| Beschreibung | kurzer Text | |
| Öffentlich | `Ja` | ✓ |

✓* Entweder `Start Time` oder `Datum` muss vorhanden sein. Wenn `Start Time` eine Uhrzeit enthält, wird diese automatisch als `uhrzeit` übernommen.

Erlaubte Kategorien:

| Wert | Anzeige |
|------|---------|
| `konzerte` | Konzerte |
| `kirchliches` | Kirchliches |
| `feste` | Feste & Feiern |
| `sonstiges` | Sonstiges |

Lokal kann die Synchronisierung so getestet werden:

```bash
python3 python_scripts/sync_termine.py
```

Ohne Argumente führt das Skript interaktiv durch Download und Synchronisierung. Für einen direkten nicht-interaktiven Lauf:

```bash
python3 python_scripts/sync_termine.py --all --verbose
```

## Musikarchiv generieren

Das interne Musikarchiv unter `musik.html` wird statisch aus `data/musik.db` gebaut. Aktuell werden diese Mappen ausgegeben:

- `NrMappe=2` – Marschbuch
- `NrMappe=5` – Konzertmappe
- `NrMappe=13` – Jahreskonzert

Lokal neu generieren:

```bash
python3 python_scripts/build_musik.py
```

Wenn Typst installiert ist, erzeugt das Skript zusätzlich diese PDF-Dateien unter `assets/`:

- `assets/inhaltsangaben.pdf`
- `assets/mb-ruecken.pdf`

Auf GitHub werden `musik.html` und die PDF-Dateien automatisch neu erzeugt, wenn `data/musik.db` oder das Build-Skript auf `main` geändert wird.

## Lokal testen

Die Seiten müssen über einen lokalen Webserver geöffnet werden. Per Doppelklick fehlen Menü und Inhalte, weil Browser JavaScript-Module nur über einen Webserver laden:

```bash
python3 -m http.server 4175
```

Dann im Browser öffnen:

```text
http://127.0.0.1:4175/
```

## Bilder komprimieren

Große Fotos vor dem Commit verkleinern:

```bash
pip install -r python_scripts/requirements.txt
python3 python_scripts/compress_bilder.py
```

Das Skript verkleinert in `images/` und `Rueckblicke/` alle Bilder, die breiter als 1920 Pixel sind, und lässt alle anderen unverändert. Es kann also beliebig oft laufen. Die Dateien werden überschrieben, Originale daher vorher sichern.

Bilder unter `Rueckblicke/` verkleinert GitHub nach dem Hochladen auch automatisch.
