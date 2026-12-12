#!/usr/bin/env python3
"""Build dist/index.html from src/ and assets/. No dependencies.

    python3 build.py

The deck is ONE file with fonts, QR code and logo inlined, so it works with no
internet in the lecture hall. Source:
  src/head.html    page template with {{styles}}, {{slides}}, {{scripts}}
  src/style.css    all styles
  src/slides.html  every slide, in order, each with speaker notes
  src/app.js       navigation, notes drawer, timer
  assets/          fonts (base64), qr.svg, wordmark.json
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
ASSETS = ROOT / "assets"


def qr_svg():
    svg = (ASSETS / "qr.svg").read_text()
    svg = svg[svg.index("<svg"):]
    svg = re.sub(r'width="[^"]+" height="[^"]+"', 'class="qr" role="img" aria-label="QR code"', svg, count=1)
    return svg


def wordmark():
    w = json.loads((ASSETS / "wordmark.json").read_text())
    return (f'<svg class="as-wordmark" viewBox="{w["viewBox"]}" xmlns="http://www.w3.org/2000/svg" '
            f'fill="currentColor" role="img" aria-label="Alfred Scholar"><path d="{w["d"]}"/></svg>')


def logo(uid):
    return (f'<svg class="as-logo" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">'
            f'<defs><linearGradient id="alfBg-{uid}" x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">'
            f'<stop offset="0" stop-color="#2f6bff"/><stop offset="1" stop-color="#2259e4"/></linearGradient></defs>'
            f'<rect x="0" y="0" width="64" height="64" rx="14" fill="url(#alfBg-{uid})"/>'
            f'<g stroke="#ffffff" stroke-linecap="round" stroke-linejoin="round" fill="none">'
            f'<path d="M16 46 L32 18 L48 46" stroke-width="3.4"/>'
            f'<path d="M16 46 Q24 40 32 38 Q40 40 48 46" stroke-width="2.6"/></g></svg>')


def main():
    slides = (SRC / "slides.html").read_text(encoding="utf-8")
    counter = iter(range(1, 100))
    slides = re.sub(r"\{\{logo\}\}", lambda m: logo(next(counter)), slides)
    slides = slides.replace("{{wordmark}}", wordmark()).replace("{{qr}}", qr_svg())
    page = ((SRC / "head.html").read_text(encoding="utf-8")
            .replace("{{styles}}", (SRC / "style.css").read_text(encoding="utf-8"))
            .replace("{{slides}}", slides)
            .replace("{{scripts}}", (SRC / "app.js").read_text(encoding="utf-8")))
    page = re.sub(r"\{\{asset:([\w.\-]+)\}\}", lambda m: (ASSETS / m.group(1)).read_text().strip(), page)
    (ROOT / "dist").mkdir(exist_ok=True)
    (ROOT / "dist" / "index.html").write_text(page, encoding="utf-8")
    print(f"dist/index.html  {len(page) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
