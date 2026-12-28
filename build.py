"""Setzt aus src/ die HTML-Seite und die Home-Assistant-Karte zusammen.

Aufruf:  python build.py
"""
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
CORE = ["themes.js", "uhr.js", "editor.js"]


def bundle(last):
    """Fügt die Quelldateien zusammen und kapselt sie, damit nichts global wird."""
    parts = [(SRC / name).read_text(encoding="utf-8") for name in CORE + [last]]
    return "(() => {\n'use strict';\n\n" + "\n".join(parts) + "})();\n"


def write(path, text):
    path.parent.mkdir(exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")
    print(f"{path.relative_to(ROOT)}  ({len(text) // 1024} KB)")


page = (SRC / "seite.html").read_text(encoding="utf-8")
write(ROOT / "verrueckte-uhr.html", page.replace("/*SCRIPT*/\n", bundle("seite.js")))
write(
    ROOT / "dist" / "verrueckte-uhr-card.js",
    "// Die verrückte Uhr – Karte für Home Assistant. Erzeugt aus src/ mit build.py.\n" + bundle("karte.js"),
)
