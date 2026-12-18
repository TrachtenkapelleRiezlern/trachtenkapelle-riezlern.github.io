#!/usr/bin/env python3
"""
build_rueckblicke.py
────────────────────
Erzeugt aus Rueckblicke/*/text.md die JSON-Dateien für die Website:

    data/rueckblicke/index.json      Übersicht (Titel, Datum, Kategorie, Cover …)
    data/rueckblicke/<ordner>.json   Detailseite (Text als HTML, Fotoalben)

Diese Dateien nie von Hand bearbeiten. Bei Fehlern wird nichts geschrieben,
die Website bleibt also auf dem letzten funktionierenden Stand.

Verwendung:
    pip install -r python_scripts/requirements.txt
    python3 python_scripts/build_rueckblicke.py            # bauen
    python3 python_scripts/build_rueckblicke.py --check    # nur prüfen
"""

import argparse
import difflib
import json
import os
import re
import sys
import unicodedata
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import quote, unquote

from markdown_it import MarkdownIt

# Reihenfolge = Reihenfolge der Filter-Buttons auf der Website.
KATEGORIEN = ["Konzerte", "Feste", "Ausflüge", "Vereinsleben", "Neuigkeiten"]

PFLICHTFELDER = ["titel", "datum", "kategorie"]
FELDER = PFLICHTFELDER + ["tags", "beschreibung", "detailbild", "status"]
STATUS = ["abgesagt"]

ROOT = Path(__file__).resolve().parent.parent
QUELLE = ROOT / "Rueckblicke"
ZIEL = ROOT / "data" / "rueckblicke"

BILD_ENDUNGEN = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
HANDY_ENDUNGEN = {".heic", ".heif"}
MAX_BILD_MB = 2
TEASER_LAENGE = 200

MARKDOWN = MarkdownIt("commonmark", {"html": True, "linkify": True}).enable(
    ["linkify", "table", "strikethrough"]
)


class Fehler(Exception):
    """Fehler, den Autorinnen und Autoren selbst beheben können."""


def nfc(text):
    return unicodedata.normalize("NFC", text)


def natuerlich(text):
    """Sortierschlüssel, bei dem 'Bild 2' vor 'Bild 10' kommt."""
    return [(0, int(t), "") if t.isdigit() else (1, 0, t)
            for t in re.findall(r"[0-9]+|[^0-9]+", text.lower())]


def vorschlag(wert, erlaubt):
    treffer = difflib.get_close_matches(wert.lower(), [e.lower() for e in erlaubt], n=1)
    original = next((e for e in erlaubt if treffer and e.lower() == treffer[0]), None)
    return f" Meintest du „{original}“?" if original else ""


# ── KOPFBEREICH ──────────────────────────────────────────────────────────────

def lies_text(pfad):
    """Trennt den Kopf zwischen den ---‑Zeilen vom eigentlichen Text.

    Absichtlich kein YAML: so sind Doppelpunkte und Anführungszeichen in
    Titeln unproblematisch. Getrennt wird immer am ersten Doppelpunkt.
    """
    try:
        zeilen = pfad.read_text(encoding="utf-8-sig").strip().splitlines()
    except UnicodeDecodeError:
        raise Fehler("text.md ist nicht als UTF-8 gespeichert.")

    if not zeilen or zeilen[0].strip() != "---":
        raise Fehler("text.md muss mit einer Zeile beginnen, in der nur --- steht.")
    ende = next((i for i, z in enumerate(zeilen[1:], 1) if z.strip() == "---"), None)
    if ende is None:
        raise Fehler("Nach den Angaben (titel, datum …) fehlt die zweite Zeile mit ---.")

    kopf = {}
    for zeile in zeilen[1:ende]:
        if not zeile.strip() or zeile.lstrip().startswith("#"):
            continue
        name, trenner, wert = zeile.partition(":")
        name, wert = name.strip().lower(), wert.strip()
        if not trenner:
            raise Fehler(f"Zeile „{zeile.strip()}“ verstehe ich nicht. Erwartet wird „feld: wert“.")
        if name not in FELDER:
            raise Fehler(f"Unbekanntes Feld „{name}“.{vorschlag(name, FELDER)}")
        if name in kopf:
            raise Fehler(f"Das Feld „{name}“ kommt doppelt vor.")
        if len(wert) >= 2 and wert[0] == wert[-1] and wert[0] in "\"'":
            wert = wert[1:-1]
        kopf[name] = wert
    return {k: v for k, v in kopf.items() if v}, "\n".join(zeilen[ende + 1:]).strip()


def pruefe_kopf(kopf):
    fehlend = [f for f in PFLICHTFELDER if f not in kopf]
    if fehlend:
        raise Fehler(f"Es fehlt: {', '.join(fehlend)}.")

    datum = kopf["datum"]
    try:
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", datum):
            date.fromisoformat(datum)
        elif not re.fullmatch(r"\d{4}", datum):
            raise ValueError
    except ValueError:
        raise Fehler(f"Datum „{datum}“ ist ungültig. Richtig wäre z.B. 2026-04-25 oder nur 2026.")

    for feld, erlaubt in (("kategorie", KATEGORIEN), ("status", STATUS)):
        if feld not in kopf:
            continue
        wert = nfc(kopf[feld])
        treffer = next((e for e in erlaubt if e.lower() == wert.lower()), None)
        if treffer is None:
            raise Fehler(f"Unbekannter Wert „{wert}“ bei {feld}.{vorschlag(wert, erlaubt)} "
                         f"Erlaubt: {', '.join(erlaubt)}.")
        kopf[feld] = treffer


# ── BILDER ───────────────────────────────────────────────────────────────────

def sammle_bilder(ordner):
    """Alle Bilder des Rückblicks: {normalisierter Pfad: tatsächlicher Pfad}."""
    bilder = {}
    for pfad in ordner.rglob("*"):
        rel = pfad.relative_to(ordner).as_posix()
        if pfad.suffix.lower() in HANDY_ENDUNGEN:
            raise Fehler(f"{rel}: HEIC-Bilder können Browser nicht anzeigen. Bitte als JPG speichern.")
        if pfad.suffix.lower() in BILD_ENDUNGEN and pfad.is_file():
            bilder[nfc(rel)] = rel
    return bilder


def finde_bild(angabe, bilder):
    name = nfc(unquote(angabe)).removeprefix("./")
    if name in bilder:
        return bilder[name]
    # Groß-/Kleinschreibung ist am Mac egal, auf dem Webserver nicht.
    raise Fehler(f"Bild „{name}“ nicht gefunden.{vorschlag(name, list(bilder))}")


def baue_alben(bilder, verwendet):
    """bilder/*.jpg → Album „Bilder“, bilder/<Name>/*.jpg → Album „<Name>“."""
    alben = {}
    for rel in sorted(bilder.values(), key=natuerlich):
        teile = rel.split("/")
        if teile[0] != "bilder" or rel in verwendet:
            continue
        alben.setdefault("/".join(teile[1:-1]), []).append(rel)
    return [
        # „1 Freitag“ → „Freitag“: die Nummer dient nur der Reihenfolge.
        {"titel": re.sub(r"^\d{1,2}[ _.-]+", "", name).replace("_", " ") or "Bilder", "bilder": liste}
        for name, liste in sorted(alben.items(), key=lambda a: natuerlich(a[0]))
    ]


# ── TEXT ─────────────────────────────────────────────────────────────────────

def ist_extern(url):
    return re.match(r"(https?:)?//", url) is not None


def figur(bild):
    text = bild.content.strip()
    bildtext = f"<figcaption>{escape(text)}</figcaption>" if text else ""
    return (f'<figure><img src="{escape(bild.attrs["src"])}" alt="{escape(text)}" loading="lazy" />'
            f"{bildtext}</figure>")


def baue_html(text, ordnername, bilder):
    """Wandelt Markdown in HTML um. Liefert (html, erster Absatz, verwendete Bilder)."""
    # Leerzeichen in Dateinamen erlauben: ![x](bilder/foto 1.jpg)
    text = re.sub(r"(!\[[^\]\n]*\]\()([^<>\"\n]*? [^<>\"\n]*?\.\w{3,4})(\))", r"\1<\2>\3", text)

    tokens = MARKDOWN.parse(text)
    verwendet, teaser = [], ""

    for i, token in enumerate(tokens):
        if token.type != "inline":
            continue
        kinder = token.children or []
        for kind in kinder:
            if kind.type == "text" and "![" in kind.content:
                raise Fehler(f"Dieses Bild ist falsch geschrieben: „{token.content.strip()[:80]}“. "
                             "Richtig wäre ![Bildtext](bilder/foto.jpg)")
            if kind.type == "image" and not ist_extern(kind.attrs["src"]):
                rel = finde_bild(kind.attrs["src"], bilder)
                verwendet.append(rel)
                kind.attrs["src"] = quote(f"Rueckblicke/{ordnername}/{rel}")

        absatz = tokens[i - 1].type == "paragraph_open"
        sichtbar = [k for k in kinder if k.type != "softbreak"]
        if absatz and sichtbar and all(k.type == "image" for k in sichtbar):
            # Absatz nur aus Bildern: große Abbildung(en) mit Bildtext, mehrere nebeneinander.
            token.type, token.children = "html_block", None
            token.content = ('<div class="rueckblick-figures">'
                             + "".join(figur(b) for b in sichtbar) + "</div>\n")
            tokens[i - 1].hidden = tokens[i + 1].hidden = True
        elif absatz and not teaser:
            teaser = "".join(k.content if k.type in ("text", "code_inline") else " "
                             if k.type in ("softbreak", "hardbreak") else "" for k in kinder).strip()

    return MARKDOWN.renderer.render(tokens, MARKDOWN.options, {}).strip(), teaser, verwendet


def kuerze(text):
    if len(text) <= TEASER_LAENGE:
        return text
    return text[:TEASER_LAENGE].rsplit(" ", 1)[0].rstrip(" ,;:–-") + " …"


# ── RÜCKBLICK ────────────────────────────────────────────────────────────────

def baue_rueckblick(ordner):
    kopf, text = lies_text(ordner / "text.md")
    pruefe_kopf(kopf)
    bilder = sammle_bilder(ordner)
    html, teaser, im_text = baue_html(text, ordner.name, bilder)

    cover = next((b for b in sorted(bilder.values()) if re.fullmatch(r"cover\.\w+", b, re.I)), None)
    detailbild = finde_bild(kopf["detailbild"], bilder) if "detailbild" in kopf else cover
    alben = baue_alben(bilder, {*im_text, detailbild})
    galerie = [b for album in alben for b in album["bilder"]]

    gemeinsam = {
        "titel": kopf["titel"],
        "datum": kopf["datum"],
        "kategorie": kopf["kategorie"],
        "tags": [t.strip() for t in kopf.get("tags", "").split(",") if t.strip()],
    }
    if "status" in kopf:
        gemeinsam["status"] = kopf["status"]

    uebersicht = {
        "ordner": ordner.name,
        **gemeinsam,
        "beschreibung": kopf.get("beschreibung") or kuerze(teaser),
        "cover": cover or next(iter(im_text + galerie), detailbild),
        "bilder": len(galerie) + len(im_text),
    }
    detail = {
        **gemeinsam,
        # Nur die eigene Beschreibung; der automatische Teaser steht ja schon im Text.
        "beschreibung": kopf.get("beschreibung", ""),
        "detailbild": detailbild,
        "inhalt": html,
        "albums": alben,
    }
    return uebersicht, detail


def als_json(daten):
    return json.dumps(daten, ensure_ascii=False, indent=2) + "\n"


def main():
    parser = argparse.ArgumentParser(description="Rückblicke für die Website bauen")
    parser.add_argument("--check", action="store_true", help="nur prüfen, nichts schreiben")
    args = parser.parse_args()

    fehler, hinweise, uebersicht, dateien = [], [], [], {}
    for ordner in sorted(p for p in QUELLE.iterdir() if p.is_dir() and p.name[0] not in "._"):
        if not (ordner / "text.md").is_file():
            hinweise.append(f"{ordner.name}: keine text.md vorhanden, wird übersprungen.")
            continue
        try:
            eintrag, detail = baue_rueckblick(ordner)
        except Fehler as e:
            fehler.append(f"Rueckblicke/{ordner.name}: {e}")
            continue
        uebersicht.append(eintrag)
        dateien[f"{ordner.name}.json"] = als_json(detail)
        gross = [p for p in ordner.rglob("*")
                 if p.suffix.lower() in BILD_ENDUNGEN and p.stat().st_size > MAX_BILD_MB * 1024 ** 2]
        if gross:
            hinweise.append(f"{ordner.name}: {len(gross)} Bild(er) über {MAX_BILD_MB} MB, "
                            f"z.B. {gross[0].relative_to(ordner).as_posix()}. Bitte verkleinern.")

    # In GitHub Actions erscheinen diese Meldungen direkt in der Zusammenfassung.
    github = os.environ.get("GITHUB_ACTIONS") == "true"
    for text in hinweise:
        print(f"::warning::{text}" if github else f"Hinweis: {text}")
    for text in fehler:
        print(f"::error::{text}" if github else f"FEHLER:  {text}")
    if fehler:
        print(f"\n{len(fehler)} Fehler gefunden. Die Website wurde nicht verändert.")
        return 1

    if args.check:
        print(f"{len(uebersicht)} Rückblicke geprüft, alles in Ordnung.")
        return 0

    uebersicht.sort(key=lambda e: (e["datum"], e["ordner"]), reverse=True)
    dateien["index.json"] = als_json({"kategorien": KATEGORIEN, "rueckblicke": uebersicht})

    ZIEL.mkdir(parents=True, exist_ok=True)
    for alt in ZIEL.glob("*.json"):
        if alt.name not in dateien:
            alt.unlink()
    for name, inhalt in dateien.items():
        (ZIEL / name).write_text(inhalt, encoding="utf-8")
    print(f"{len(uebersicht)} Rückblicke erzeugt.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
