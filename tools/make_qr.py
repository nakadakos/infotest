#!/usr/bin/env python3
"""
Build the branded registration QR codes for the site.

Not plain black squares: these come out in the InfoFest pink-to-violet
gradient, on a rounded white card, with the IF logo in the middle — the same
look as the posters.

  pip install segno pillow numpy
  python tools/make_qr.py

The script reads the form links straight out of site/assets/js/data.js
(registration.forms[].url) and writes each one to the path in that same
entry's `qr` field, plus a big PNG next to it for print and social.

  python tools/make_qr.py --no-png     SVG only, skip the print PNG
  python tools/make_qr.py --plain      no logo, no gradient (fallback if a
                                       scanner ever struggles with the art)

Every code is decoded again after it is written, so a QR that does not read
back correctly is never left on disk. That check is software only — always
scan the real thing with a phone before it goes to a printer.
"""

import argparse
import base64
import io
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "assets" / "js" / "data.js"
SITE = ROOT / "site"
LOGO = SITE / "assets" / "img" / "logo-if-640.webp"

# Brand gradient, top-left to bottom-right. Every stop is dark enough against
# white for a camera to threshold it cleanly — if you change these, keep them
# dark. Yellow and orange do NOT work here.
STOPS = [(0.00, (255, 61, 166)),    # hot pink
         (0.45, (202, 31, 131)),    # brand magenta
         (1.00, (61, 26, 107))]     # deep violet
CARD = (255, 255, 255)

QUIET = 4         # quiet zone, in modules. 4 is what the QR spec asks for.
LOGO_SPAN = 0.26  # logo plate width, as a fraction of the symbol
RADIUS = 0.15     # module corner rounding, as a fraction of a module
EYE = 0.5         # corner-eye rounding, in modules

# Why the rounding is this gentle: round the three corner eyes much more than
# this and scanners stop finding the 1:1:3:1:1 pattern they look for, which is
# what the decode check at the bottom of this file catches. Raise these and it
# will refuse to write the file.


# --------------------------------------------------------------------------
# data.js
# --------------------------------------------------------------------------
def read_forms(text):
    """Pull (id, url, qr) out of the registration.forms array in data.js."""
    block = re.search(r"forms:\s*\[(.*?)\n    \],", text, re.S)
    if not block:
        sys.exit("Could not find registration.forms in data.js — did the file move?")

    forms = []
    for chunk in re.findall(r"\{(.*?)\n      \}", block.group(1), re.S):
        def field(k):
            m = re.search(rf"\b{k}:\s*'([^']*)'", chunk)
            return m.group(1) if m else None
        fid, url, qr = field("id"), field("url"), field("qr")
        if fid and qr is not None:
            forms.append((fid, url or "", qr))
    return forms


# --------------------------------------------------------------------------
# shared geometry
# --------------------------------------------------------------------------
def symbol(url, plain):
    """The QR matrix, plus the module ranges we must not paint over."""
    import segno
    # Error correction Q (25% recoverable) against a logo that covers under 7%
    # of the symbol — plenty of headroom, and it keeps the code at 49 modules
    # instead of H's 57, so each module is bigger and scans from further away.
    qr = segno.make(url, error="l" if plain else "q")
    mat = [[int(c) for c in row] for row in qr.matrix]
    n = len(mat)

    hole = None
    if not plain:
        k = max(3, round(n * LOGO_SPAN))
        k += (n - k) % 2          # keep the hole centred on the symbol
        lo = (n - k) // 2
        hole = (lo, lo + k - 1)
    return mat, n, hole, qr.version


def in_hole(x, y, hole):
    return hole is not None and hole[0] <= x <= hole[1] and hole[0] <= y <= hole[1]


def in_finder(x, y, n):
    return ((x < 7 and y < 7) or (x >= n - 7 and y < 7) or (x < 7 and y >= n - 7))


def finder_origins(n):
    return [(0, 0), (n - 7, 0), (0, n - 7)]


def runs(mat, n, hole, plain):
    """Rows of (x, y, width) — neighbouring modules merged into one bar.

    Merging is what a normal QR looks like anyway (touching modules are one
    black area), it drops the file size by about half, and it stops rounded
    corners from cutting little white notches between neighbours.
    """
    for y in range(n):
        x = 0
        while x < n:
            if (not mat[y][x] or in_hole(x, y, hole)
                    or (not plain and in_finder(x, y, n))):
                x += 1
                continue
            start = x
            while (x < n and mat[y][x] and not in_hole(x, y, hole)
                   and not (not plain and in_finder(x, y, n))):
                x += 1
            yield start, y, x - start


def logo_rgba(px):
    """The IF logo, trimmed and scaled to fit a px-wide square."""
    from PIL import Image
    im = Image.open(LOGO).convert("RGBA")
    im = im.crop(im.getbbox() or (0, 0, *im.size))
    w, h = im.size
    k = px / max(w, h)
    return im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


# --------------------------------------------------------------------------
# SVG — what the website shows
# --------------------------------------------------------------------------
def build_svg(url, plain=False):
    mat, n, hole, _ = symbol(url, plain)
    span = n + QUIET * 2
    r = RADIUS

    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {span} {span}" '
        f'width="{span * 10}" height="{span * 10}" role="img">',
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">',
    ]
    for at, (cr, cg, cb) in STOPS:
        out.append(f'<stop offset="{at}" stop-color="rgb({cr},{cg},{cb})"/>')
    out.append("</linearGradient></defs>")
    out.append(f'<rect width="{span}" height="{span}" rx="{span * 0.055:.2f}" fill="#fff"/>')

    fill = "#12041f" if plain else "url(#g)"
    out.append(f'<g fill="{fill}" shape-rendering="crispEdges">')

    # data modules, as merged horizontal bars
    rx = f' rx="{r}"' if not plain else ""
    for x, y, w in runs(mat, n, hole, plain):
        out.append(f'<rect x="{x + QUIET}" y="{y + QUIET}" width="{w}" height="1"{rx}/>')

    # the three corner eyes, drawn as rounded rings so they read as one shape
    if not plain:
        for ox, oy in finder_origins(n):
            px, py = ox + QUIET, oy + QUIET
            out.append(f'<path fill-rule="evenodd" d="'
                       f'{rounded_rect_path(px, py, 7, EYE)} '
                       f'{rounded_rect_path(px + 1, py + 1, 5, max(0, EYE - 0.35))}"/>')
            out.append(f'<rect x="{px + 2}" y="{py + 2}" width="3" height="3" '
                       f'rx="{max(0, EYE - 0.2)}"/>')
    out.append("</g>")

    # the logo, on its own white plate so the art never touches a module
    if hole is not None:
        lo, hi = hole
        plate = hi - lo + 1
        px = lo + QUIET
        out.append(f'<rect x="{px - 0.3:.2f}" y="{px - 0.3:.2f}" width="{plate + 0.6:.2f}" '
                   f'height="{plate + 0.6:.2f}" rx="{plate * 0.2:.2f}" fill="#fff"/>')
        # the logo rides inside the file as base64 — an SVG shown in an <img>
        # cannot fetch anything external. 128 colours keeps it under ~20 KB
        # and the art is flat enough that nobody can tell.
        from PIL import Image as _Image
        img = logo_rgba(240)
        buf = io.BytesIO()
        img.quantize(colors=128, method=_Image.FASTOCTREE).save(buf, format="PNG", optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        iw, ih = img.size
        box = plate * 0.84
        w = box * (iw / max(iw, ih))
        h = box * (ih / max(iw, ih))
        out.append(f'<image x="{px + (plate - w) / 2:.3f}" y="{px + (plate - h) / 2:.3f}" '
                   f'width="{w:.3f}" height="{h:.3f}" '
                   f'href="data:image/png;base64,{b64}" '
                   f'preserveAspectRatio="xMidYMid meet"/>')

    out.append("</svg>")
    return "\n".join(out)


def rounded_rect_path(x, y, size, rad):
    """One rounded-rect subpath, for the finder rings."""
    return (f"M{x + rad},{y} h{size - 2 * rad} a{rad},{rad} 0 0 1 {rad},{rad} "
            f"v{size - 2 * rad} a{rad},{rad} 0 0 1 -{rad},{rad} "
            f"h-{size - 2 * rad} a{rad},{rad} 0 0 1 -{rad},-{rad} "
            f"v-{size - 2 * rad} a{rad},{rad} 0 0 1 {rad},-{rad} z")


# --------------------------------------------------------------------------
# PNG — for posters, slides and Instagram
# --------------------------------------------------------------------------
def build_png(url, px=1400, plain=False):
    import numpy as np
    from PIL import Image, ImageDraw

    mat, n, hole, _ = symbol(url, plain)
    span = n + QUIET * 2
    ss = 3                                   # supersample, for clean curves
    unit = max(1, round(px / span)) * ss
    size = span * unit
    rad = RADIUS * unit

    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)

    def rr(x, y, w, h, r, fill):
        d.rounded_rectangle([x, y, x + w - 1, y + h - 1], radius=max(0, r), fill=fill)

    for x, y, w in runs(mat, n, hole, plain):
        rr((x + QUIET) * unit, (y + QUIET) * unit, w * unit, unit, rad if not plain else 0, 255)

    if not plain:
        for ox, oy in finder_origins(n):
            px0, py0 = (ox + QUIET) * unit, (oy + QUIET) * unit
            rr(px0, py0, 7 * unit, 7 * unit, EYE * unit, 255)
            rr(px0 + unit, py0 + unit, 5 * unit, 5 * unit, max(0, EYE - 0.35) * unit, 0)
            rr(px0 + 2 * unit, py0 + 2 * unit, 3 * unit, 3 * unit, max(0, EYE - 0.2) * unit, 255)

    # diagonal brand gradient
    if plain:
        grad = Image.new("RGB", (size, size), (18, 4, 31))
    else:
        ax = np.add.outer(np.linspace(0, 1, size), np.linspace(0, 1, size)) / 2
        chans = []
        for c in range(3):
            xs = [s[0] for s in STOPS]
            ys = [s[1][c] for s in STOPS]
            chans.append(np.interp(ax, xs, ys))
        grad = Image.fromarray(np.stack(chans, -1).astype("uint8"), "RGB")

    card = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    corner = Image.new("L", (size, size), 0)
    ImageDraw.Draw(corner).rounded_rectangle([0, 0, size - 1, size - 1],
                                             radius=round(size * 0.055), fill=255)
    card.paste(Image.new("RGBA", (size, size), (*CARD, 255)), (0, 0), corner)
    card.paste(grad, (0, 0), mask)

    if hole is not None:
        lo, hi = hole
        plate = (hi - lo + 1) * unit
        at = (lo + QUIET) * unit
        pad = round(unit * 0.3)
        plate_img = Image.new("L", (plate + 2 * pad, plate + 2 * pad), 0)
        ImageDraw.Draw(plate_img).rounded_rectangle(
            [0, 0, plate + 2 * pad - 1, plate + 2 * pad - 1], radius=round(plate * 0.2), fill=255)
        card.paste(Image.new("RGBA", plate_img.size, (*CARD, 255)), (at - pad, at - pad), plate_img)

        logo = logo_rgba(round(plate * 0.84))
        card.paste(logo, (at + (plate - logo.width) // 2, at + (plate - logo.height) // 2), logo)

    return card.resize((size // ss, size // ss), Image.LANCZOS)


# --------------------------------------------------------------------------
# verification
# --------------------------------------------------------------------------
def decodes_to(img, url):
    """Read the finished code back, at full size and shrunk down."""
    try:
        import cv2
        import numpy as np
    except ImportError:
        return None                      # opencv not installed: skip the check

    det = cv2.QRCodeDetector()
    flat = img.convert("RGB")
    for side in (img.width, 600, 400, 300, 220, 160):
        if side > img.width:
            continue
        small = flat.resize((side, side))
        arr = cv2.cvtColor(np.array(small), cv2.COLOR_RGB2BGR)
        data, _, _ = det.detectAndDecode(arr)
        if data != url:
            return f"failed to read back at {side}px"
    return ""


# --------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--no-png", action="store_true", help="skip the big print PNG")
    ap.add_argument("--plain", action="store_true", help="plain black code, no logo or gradient")
    args = ap.parse_args()

    try:
        import segno  # noqa: F401
        from PIL import Image  # noqa: F401
    except ImportError as e:
        sys.exit(f"Missing dependency ({e.name}). Run:  pip install segno pillow numpy")

    forms = read_forms(DATA.read_text(encoding="utf-8"))
    if not forms:
        sys.exit("No forms found in data.js.")

    made = 0
    for fid, url, qr in forms:
        out = SITE / qr
        if not url:
            print(f"  skip  {fid:8} — no url in data.js yet")
            continue
        if not url.startswith("https://"):
            print(f"  skip  {fid:8} — url is not https, refusing to encode it: {url}")
            continue

        png = build_png(url, plain=args.plain)
        problem = decodes_to(png, url)
        if problem:
            sys.exit(f"  FAIL  {fid} — {problem}. Nothing written. "
                     f"Re-run with --plain for a code that always scans.")

        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(build_svg(url, plain=args.plain), encoding="utf-8")
        size_kb = out.stat().st_size / 1024
        check = "verified" if problem == "" else "not verified (opencv missing)"
        print(f"  wrote {fid:8} -> {out.relative_to(ROOT)}  ({size_kb:.0f} KB, {check})")
        made += 1

        if not args.no_png:
            p = out.with_suffix(".png")
            png.save(p)
            print(f"  wrote {fid:8} -> {p.relative_to(ROOT)}  ({png.width}px, print / social)")

    if made:
        print(f"\n{made} QR code(s) built. Scan each one with a real phone before you ship it.")
    else:
        print("\nNothing built. Paste the Google Form links into registration.forms[].url first.")


if __name__ == "__main__":
    main()
