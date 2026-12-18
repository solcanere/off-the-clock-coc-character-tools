"""Assemble the static index.html from source HTML partials (Python 3, stdlib only)."""
from pathlib import Path
import argparse
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
MARKER = re.compile(r"<!-- INCLUDE: ([^ ]+) -->")

def expand(path):
    def replace(match):
        name = match.group(1)
        if name == "guide-slides":
            slides = sorted((SRC / "pages/guide").glob("*.html"))
            if not slides:
                raise ValueError("No guide slides found")
            return "".join(expand(p) for p in slides).rstrip("\n")
        return expand(SRC / name).rstrip("\n")
    return MARKER.sub(replace, path.read_text(encoding="utf-8"))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify generated index.html is up to date")
    args = parser.parse_args()
    html = expand(SRC / "layout.html")
    target = ROOT / "index.html"
    if args.check:
        if not target.exists() or target.read_text(encoding="utf-8") != html:
            raise SystemExit("index.html is stale: python scripts/build.py")
        print("index.html is up to date")
    else:
        target.write_text(html, encoding="utf-8")
        print("Built index.html")
