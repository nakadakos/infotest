"""
Builds the web-ready images in site/assets/img from the designers' source art.

    python tools/build_assets.py

Re-run this whenever design/logo1.png or design/text_infofest1.png is updated.

What it does
  * text_infofest1.png  (flat art on #170630)  ->  transparent wordmark, with the
    Pac-Man "O" lifted out into its own sprite so the site can animate it.
  * logo1.png (IF trophy sticker)             ->  cropped, resized WebP + favicons.
  * A 1200x630 social-share card (og.jpg).
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "design"
OUT = ROOT / "site" / "assets" / "img"
OUT.mkdir(parents=True, exist_ok=True)

BG = np.array([23, 6, 48], np.float32)          # #170630, the flat artboard colour
EXTRUDE = np.array([43, 22, 61], np.float32)    # dark-violet 3D side of the letters


def premult_resize(img: Image.Image, size) -> Image.Image:
    """Resize RGBA without colour fringing on transparent edges."""
    return img.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def save_webp(img: Image.Image, name: str, quality=86):
    path = OUT / name
    img.save(path, "WEBP", quality=quality, method=6, alpha_quality=95)
    print(f"  {name:28s} {img.size[0]}x{img.size[1]}  {path.stat().st_size / 1024:.0f} KB")


# --------------------------------------------------------------------------- #
# Wordmark
# --------------------------------------------------------------------------- #
def build_wordmark():
    print("wordmark")
    rgb = np.asarray(Image.open(SRC / "text_infofest1.png").convert("RGB")).astype(np.float32)
    dist = np.abs(rgb - BG).max(axis=2)

    ys, xs = np.where(dist > 3)
    pad = 36
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + pad, rgb.shape[1]), min(ys.max() + pad, rgb.shape[0])
    rgb, dist = rgb[y0:y1, x0:x1], dist[y0:y1, x0:x1]
    h, w = dist.shape

    # "Colour to alpha": the smallest alpha that explains each pixel as
    # foreground-over-#170630. Keeps the neon glows as real transparency and
    # reproduces the original art exactly when placed back on #170630.
    diff = rgb - BG
    need = np.where(diff > 0, diff / (255.0 - BG), -diff / BG)
    alpha = np.clip(need.max(axis=2), 0.0, 1.0)
    safe = np.maximum(alpha, 1e-4)[..., None]
    fg = np.clip(BG + diff / safe, 0, 255)

    # Anything that is clearly artwork (not glow) must stay fully opaque so the
    # animated background never shows through the letters.
    solid = dist > 45
    solid |= np.abs(rgb - EXTRUDE).max(axis=2) < 9
    bright = (dist > 90).astype(np.uint8)
    closed = cv2.morphologyEx(bright, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    filled = ndi.binary_fill_holes(closed).astype(np.uint8)
    filled = cv2.erode(filled, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    solid |= filled > 0
    solid = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    solid_f = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1.0)

    out_a = np.maximum(alpha, solid_f)
    out_rgb = np.where(solid[..., None], rgb, fg)
    rgba = np.dstack([out_rgb, out_a * 255.0]).round().astype(np.uint8)

    # Lift Pac-Man (its own connected island between the two F's) into a sprite.
    labels, _ = ndi.label(dist > 8)
    seed = labels[1750 - y0, 3400 - x0]
    pac_mask = cv2.dilate((labels == seed).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    pys, pxs = np.where(pac_mask)
    px0, py0, px1, py1 = pxs.min(), pys.min(), pxs.max() + 1, pys.max() + 1

    pac = rgba[py0:py1, px0:px1].copy()
    pac[~pac_mask[py0:py1, px0:px1], 3] = 0
    letters = rgba.copy()
    letters[pac_mask, 3] = 0

    letters_img = Image.fromarray(letters, "RGBA")
    pac_img = Image.fromarray(pac, "RGBA")
    full_img = Image.fromarray(rgba, "RGBA")

    for width in (2400, 1200):
        s = width / w
        save_webp(premult_resize(letters_img, (width, round(h * s))), f"wordmark-{width}.webp")
        save_webp(
            premult_resize(pac_img, (round((px1 - px0) * s), round((py1 - py0) * s))),
            f"pac-{width}.webp",
            quality=90,
        )

    geo = dict(
        aspect=round(w / h, 4),
        pac_left=round(px0 / w * 100, 3),
        pac_top=round(py0 / h * 100, 3),
        pac_width=round((px1 - px0) / w * 100, 3),
        pac_height=round((py1 - py0) / h * 100, 3),
    )
    print("  geometry (percent of wordmark box):", geo)
    return full_img


# --------------------------------------------------------------------------- #
# IF trophy logo
# --------------------------------------------------------------------------- #
def build_logo():
    print("logo")
    logo = Image.open(SRC / "logo1.png").convert("RGBA")
    a = np.asarray(logo)[..., 3]
    ys, xs = np.where(a > 8)
    pad = 10
    logo = logo.crop((xs.min() - pad, ys.min() - pad, xs.max() + pad, ys.max() + pad))
    w, h = logo.size
    for height in (1100, 640, 160):
        save_webp(premult_resize(logo, (round(w * height / h), height)), f"logo-if-{height}.webp", quality=88)

    def icon(size, name, plate=True):
        canvas = Image.new("RGBA", (size, size), (23, 6, 48, 255) if plate else (0, 0, 0, 0))
        inner = int(size * (0.80 if plate else 0.98))
        scaled = premult_resize(logo, (round(w * inner / h), inner))
        canvas.alpha_composite(scaled, ((size - scaled.size[0]) // 2, (size - inner) // 2))
        canvas.save(OUT / name)
        print(f"  {name}")

    icon(32, "favicon-32.png", plate=False)
    icon(180, "apple-touch-icon.png")
    icon(192, "icon-192.png")
    icon(512, "icon-512.png")
    return logo


# --------------------------------------------------------------------------- #
# Social share card
# --------------------------------------------------------------------------- #
def build_og(wordmark: Image.Image):
    print("og card")
    W, H = 1200, 630
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    glow = np.exp(-(((xx - W / 2) / 620) ** 2 + ((yy - H * 0.72) / 260) ** 2))
    base = np.array([23, 6, 48], np.float32) + glow[..., None] * np.array([80, 12, 70], np.float32)
    card = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(grid)
    horizon, vx = int(H * 0.70), W // 2
    for i in range(-14, 15):
        g.line([(vx + i * 14, horizon), (vx + i * 150, H)], fill=(202, 31, 131, 120), width=2)
    for k in range(1, 12):
        y = horizon + (H - horizon) * (k / 11) ** 2.2
        g.line([(0, y), (W, y)], fill=(202, 31, 131, int(40 + 12 * k)), width=2)
    g.line([(0, horizon), (W, horizon)], fill=(245, 230, 17, 200), width=2)
    card.alpha_composite(grid)

    ww = 1020
    wm = premult_resize(wordmark, (ww, round(wordmark.size[1] * ww / wordmark.size[0])))
    card.alpha_composite(wm, ((W - ww) // 2, 96))
    card.convert("RGB").save(OUT / "og.jpg", quality=88, optimize=True)
    print(f"  og.jpg  {(OUT / 'og.jpg').stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    full = build_wordmark()
    build_logo()
    build_og(full)
    print("done ->", OUT)
