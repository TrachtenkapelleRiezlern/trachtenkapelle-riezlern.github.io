#!/usr/bin/env python3
"""
compress_bilder.py
──────────────────
Verkleinert Bilder, die breiter als 1920 Pixel sind. Alle anderen bleiben
unverändert, das Skript kann also beliebig oft laufen.

Die Dateien werden überschrieben. Dabei werden Aufnahmedaten wie der
GPS-Standort entfernt; Drehung und Farbprofil bleiben erhalten.

Verwendung:
    pip install -r python_scripts/requirements.txt
    python3 python_scripts/compress_bilder.py                     # images/ und Rueckblicke/
    python3 python_scripts/compress_bilder.py Rueckblicke/2026_x  # nur ein Ordner
"""

import io
import sys
from pathlib import Path

from PIL import Image, ImageOps

MAX_WIDTH = 1920
QUALITY = 82
FORMATE = {".jpg", ".jpeg", ".png", ".webp"}

ROOT = Path(__file__).resolve().parent.parent
STANDARD = [ROOT / "images", ROOT / "Rueckblicke"]


def verkleinere(pfad):
    """Verkleinert ein Bild, falls nötig. Liefert True, wenn es geändert wurde."""
    with Image.open(pfad) as original:
        format_ = original.format
        profil = original.info.get("icc_profile")
        # Handyfotos sind oft nur per Aufnahmedaten gedreht.
        bild = ImageOps.exif_transpose(original)
        if bild.width <= MAX_WIDTH:
            return False
        hoehe = round(bild.height * MAX_WIDTH / bild.width)
        bild = bild.resize((MAX_WIDTH, hoehe), Image.Resampling.LANCZOS)

    optionen = {"optimize": True}
    if format_ != "PNG":
        optionen["quality"] = QUALITY
    if format_ == "JPEG":
        optionen["progressive"] = True
    bild.info.pop("exif", None)
    puffer = io.BytesIO()
    bild.save(puffer, format_, icc_profile=profil, **optionen)
    pfad.write_bytes(puffer.getvalue())
    return True


def main():
    ordner = [Path(a) for a in sys.argv[1:]] or STANDARD
    for o in ordner:
        if not o.is_dir():
            print(f"Ordner nicht gefunden: {o}")
            return 1

    bilder = sorted({p for o in ordner for p in o.rglob("*") if p.suffix.lower() in FORMATE})
    geaendert = defekt = 0
    for pfad in bilder:
        vorher = pfad.stat().st_size
        try:
            if not verkleinere(pfad):
                continue
        except OSError as e:
            defekt += 1
            print(f"  ✗ {pfad}: kann nicht gelesen werden ({e})")
            continue
        geaendert += 1
        print(f"  ✓ {pfad}: {vorher // 1024} KB → {pfad.stat().st_size // 1024} KB")

    print(f"{len(bilder)} Bilder geprüft, {geaendert} verkleinert.")
    return 1 if defekt else 0


if __name__ == "__main__":
    sys.exit(main())
