"""
Turns the photos in photos/ into web-ready images and lists them for the site.

    python tools/build_photos.py

    photos/gallery/2025/*.jpg  ->  site/assets/img/gallery/2025/   (Hall of Fame page)
    photos/crew/*.png          ->  site/assets/img/crew/           (Crew HQ page)

and rewrites site/assets/js/photos.js, the list the pages read.

Hall of Fame
  * One folder per year. A year folder with photos shows up on the page even
    if it isn't in data.js yet (data.js only adds a theme and a blurb).
  * Photos show in file-name order, so number them (01-..., 02-...) to choose.
  * The file name becomes the caption: "03-prize-ceremony.jpg" reads
    "Prize ceremony". Camera names (IMG_2041, _MG_8304, DSC00012, PXL_...,
    WhatsApp Image ...) get no caption, and Google Drive's "Copy of" and
    "(1)" are ignored.
  * A photo whose name starts with "cover" goes first and is the year's cover.

Crew
  * Name each file after the person, spelled as in data.js:
    "Aakanksha Sawant.jpg" or "aakanksha-sawant.png" both work.
  * Cut-outs on a transparent background (PNG) look best, like the faculty
    and student coordinator photos. Ordinary photos are fine too.
  * A `photo:` already set for someone in data.js wins over a file here.

Every photo is turned the right way up, resized, saved as WebP and stripped of
its EXIF data, which includes the GPS location phones save into each picture.
Photos that haven't changed are skipped, so re-running is quick, and anything
you delete from photos/ is deleted from the site on the next run.

photos/ isn't in git, so a year (or the crew) with no photos in photos/ keeps
the ones already on the site: running this on a computer that doesn't have
the photos won't wipe them. To take a whole year off the site, delete its
folder in site/assets/img/gallery/ as well.

Needs Pillow:  pip install pillow
iPhone HEIC photos also need:  pip install pillow-heif
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("This needs Pillow. Install it with:\n\n    pip install pillow\n")

try:  # optional: iPhone photos
    from pillow_heif import register_heif_opener

    register_heif_opener()
    HEIC = True
except ImportError:
    HEIC = False

Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "photos"
SITE = ROOT / "site"
OUT = SITE / "assets" / "img"
MANIFEST = SITE / "assets" / "js" / "photos.js"
DATA = SITE / "assets" / "js" / "data.js"

FULL, FULL_Q = 1600, 78      # the lightbox: longest side, WebP quality
THUMB, THUMB_Q = 640, 70     # the grid
CREW, CREW_Q = 900, 84       # crew portraits: longest side
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tif", ".tiff", ".heic", ".heif"}
CAMERA = re.compile(
    r"^(img|_mg|dsc|dscn|dscf|dcim|pxl|mvimg|photo|image|picture|screenshot|whatsapp image|snapchat|signal|wp|vid|p)[\s_-]*\d",
    re.I,
)


def slug(text: str) -> str:
    """Same rule as slug() in core.js: 'Graça (Treasurer)' -> 'graca'."""
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"\(.*?\)", "", text).lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def natural(path: Path):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", path.name)]


def caption(stem: str) -> str:
    stem = re.sub(r"^(copy of\s+)+", "", stem, flags=re.I)                      # Google Drive's "Copy of ..."
    stem = re.sub(r"(\s*\(\d+\)|\s+-\s+copy)+$", "", stem, flags=re.I)          # "... (1)", Windows' "... - Copy"
    text = re.sub(r"^cover", "", stem, flags=re.I)
    text = re.sub(r"^[\s._-]*\d+[\s._-]+", "", text)            # the "03-" ordering number
    if not text or CAMERA.match(stem) or CAMERA.match(text) or re.fullmatch(r"[\d\s._-]+", text):
        return ""
    text = re.sub(r"[\s_-]+", " ", text).strip()
    return text[:1].upper() + text[1:]


def images(folder: Path) -> list[Path]:
    if not folder.is_dir():
        return []
    found = []
    for p in sorted(folder.iterdir(), key=natural):
        if p.is_file() and p.suffix.lower() in EXTS and not p.name.startswith("."):
            if p.suffix.lower() in {".heic", ".heif"} and not HEIC:
                print(f"  skipped {p.name}: HEIC needs  pip install pillow-heif")
                continue
            found.append(p)
    return found


def fresh(src: Path, *outs: Path) -> bool:
    """True when every output exists and is newer than its source."""
    return all(o.exists() and o.stat().st_mtime >= src.stat().st_mtime for o in outs)


def load(src: Path) -> Image.Image:
    img = Image.open(src)
    img = ImageOps.exif_transpose(img)          # phones store "rotate me" in EXIF
    has_alpha = img.mode in ("RGBA", "LA", "PA") or (img.mode == "P" and "transparency" in img.info)
    return img.convert("RGBA" if has_alpha else "RGB")


def shrink(img: Image.Image, longest: int) -> Image.Image:
    img = img.copy()
    img.thumbnail((longest, longest), Image.LANCZOS)
    return img


def save(img: Image.Image, path: Path, quality: int):
    path.parent.mkdir(parents=True, exist_ok=True)
    # no exif= argument: Pillow writes the WebP without the camera's metadata
    img.save(path, "WEBP", quality=quality, method=6, alpha_quality=90)


def unique(name: str, taken: set[str]) -> str:
    base, n = name or "photo", 2
    while name in taken or not name:
        name = f"{base}-{n}"
        n += 1
    taken.add(name)
    return name


def url(path: Path) -> str:
    return path.relative_to(SITE).as_posix()


def version(path: Path) -> str:
    """A short hash of a web image, put on its link as ?v=... Cloudflare and
    browsers keep images for a week, so without it a replaced crew photo
    would keep showing the old one to anyone who had already seen the page."""
    return hashlib.sha1(path.read_bytes()).hexdigest()[:8]


# --------------------------------------------------------------------------- #
def build_gallery(stats: dict, before: dict) -> dict:
    gallery: dict[str, list] = {}
    keep: set[Path] = set()
    root = SRC / "gallery"
    for year_dir in sorted((d for d in root.iterdir() if d.is_dir()), key=natural) if root.is_dir() else []:
        year = year_dir.name.strip()
        if not re.fullmatch(r"\d{4}", year):
            print(f"  skipped photos/gallery/{year_dir.name}: name the folder after the year, like 2024")
            continue
        files = images(year_dir)
        if not files:
            if not keep_old(year, before, gallery, keep):
                print(f"  {year}: 0 photos")
            continue
        files.sort(key=lambda p: (not p.stem.lower().startswith("cover"), natural(p)))
        taken: set[str] = set()
        items = []
        for src in files:
            name = unique(slug(src.stem)[:48], taken)
            full = OUT / "gallery" / year / f"{name}.webp"
            thumb = OUT / "gallery" / year / "thumbs" / f"{name}.webp"
            keep.update((full, thumb))
            if fresh(src, full, thumb):
                stats["skipped"] += 1
                with Image.open(full) as done:
                    w, h = done.size
            else:
                img = load(src)
                if img.mode == "RGBA":
                    flat = Image.new("RGB", img.size, (23, 6, 48))   # the site's purple behind any transparency
                    flat.paste(img, mask=img.getchannel("A"))
                    img = flat
                big = shrink(img, FULL)
                save(big, full, FULL_Q)
                save(shrink(img, THUMB), thumb, THUMB_Q)
                w, h = big.size
                stats["made"] += 1
            entry = {"src": url(full), "thumb": url(thumb), "w": w, "h": h}
            cap = caption(src.stem)
            if cap:
                entry["caption"] = cap
            items.append(entry)
        gallery[year] = items
        print(f"  {year}: {len(items)} photo{'' if len(items) == 1 else 's'}")
    for year in sorted(before.keys() - gallery.keys(), reverse=True):   # its folder is gone altogether
        if not (root / year).is_dir():
            keep_old(year, before, gallery, keep)
    prune(OUT / "gallery", keep, stats)
    return gallery


def keep_old(year: str, before: dict, gallery: dict, keep: set[Path]) -> bool:
    """A year with no photos in photos/ keeps the ones already on the site.

    photos/ isn't in git, so on a computer that doesn't have the photos this
    leaves the site's alone instead of deleting them."""
    items = before.get(year) or []
    files = [SITE / str(p.get(k, "")) for p in items for k in ("src", "thumb")]
    if not files or not all(f.is_file() for f in files):
        return False
    keep.update(files)
    gallery[year] = items
    print(f"  {year}: no photos in photos/gallery/{year}, so the {len(items)} on the site stay")
    return True


def build_crew(stats: dict, before: dict) -> dict:
    crew: dict[str, dict] = {}
    keep: set[Path] = set()
    files = images(SRC / "crew")
    old = [SITE / str(v.get("src", "")).split("?")[0] for v in before.values()]
    if not files and old and all(f.is_file() for f in old):     # same as keep_old(), for the crew
        keep.update(old)
        print(f"  crew: no photos in photos/crew, so the {len(before)} on the site stay")
        prune(OUT / "crew", keep, stats)
        return before
    for src in files:
        key = slug(src.stem)
        if not key:
            continue
        if key in crew:
            print(f"  skipped {src.name}: there is already a photo for {key}")
            continue
        out = OUT / "crew" / f"{key}.webp"
        keep.add(out)
        if fresh(src, out):
            stats["skipped"] += 1
            with Image.open(out) as done:
                cut = done.mode == "RGBA" and done.getchannel("A").getextrema()[0] < 250
        else:
            img = load(src)
            cut = img.mode == "RGBA" and img.getchannel("A").getextrema()[0] < 250
            if img.mode == "RGBA" and not cut:
                img = img.convert("RGB")
            save(shrink(img, CREW), out, CREW_Q)
            stats["made"] += 1
        crew[key] = {"src": f"{url(out)}?v={version(out)}", "cut": bool(cut)}
    print(f"  crew: {len(crew)} photo{'' if len(crew) == 1 else 's'}")
    prune(OUT / "crew", keep, stats)
    return crew


def prune(folder: Path, keep: set[Path], stats: dict):
    """Delete web images whose source photo is gone."""
    if not folder.is_dir():
        return
    for f in folder.rglob("*.webp"):
        if f not in keep:
            f.unlink()
            stats["removed"] += 1
    for d in sorted((d for d in folder.rglob("*") if d.is_dir()), key=lambda d: len(d.parts), reverse=True):
        if not any(d.iterdir()):
            d.rmdir()


def read_manifest() -> tuple[dict, dict]:
    """What photos.js lists now: (gallery, crew)."""
    try:
        text = MANIFEST.read_text(encoding="utf-8")
        found = [re.search(rf"export const {name} = (\{{.*?\}});\n", text, re.S) for name in ("GALLERY", "CREW_PHOTOS")]
        return tuple(json.loads(m.group(1)) if m else {} for m in found)
    except (OSError, ValueError):
        return {}, {}


def write_manifest(gallery: dict, crew: dict):
    years = dict(sorted(gallery.items(), reverse=True))
    body = (
        "/* GENERATED by tools/build_photos.py. Don't edit by hand: it is rewritten\n"
        "   every time the script runs. To add photos, put them in photos/ and run\n"
        "       python tools/build_photos.py\n"
        "   (the README's \"Adding photos\" section has the details). */\n\n"
        "/* Hall of Fame photos, by year */\n"
        f"export const GALLERY = {json.dumps(years, indent=2, ensure_ascii=False)};\n\n"
        "/* Crew photos, by name (\"aakanksha-sawant\"). cut: a cut-out on a transparent background.\n"
        "   The ?v= on each link changes whenever the photo does, so caches never hold back a new one. */\n"
        f"export const CREW_PHOTOS = {json.dumps(dict(sorted(crew.items())), indent=2, ensure_ascii=False)};\n"
    )
    MANIFEST.write_text(body, encoding="utf-8", newline="\n")


def first_run():
    """Make the folders to drop photos into, one per year listed in data.js."""
    years = sorted(set(re.findall(r"\byear:\s*(\d{4})", DATA.read_text(encoding="utf-8"))), reverse=True) if DATA.exists() else []
    for y in years or ["2025", "2024", "2023"]:
        (SRC / "gallery" / y).mkdir(parents=True, exist_ok=True)
    (SRC / "crew").mkdir(parents=True, exist_ok=True)
    print(f"Made {SRC.relative_to(ROOT)}/ with a folder for the crew and one per year.")
    print("Drop the photos in and run this again.")


def main():
    if not SRC.exists():
        first_run()
        return
    stats = {"made": 0, "skipped": 0, "removed": 0}
    old_gallery, old_crew = read_manifest()
    print("Hall of Fame")
    gallery = build_gallery(stats, old_gallery)
    print("Crew HQ")
    crew = build_crew(stats, old_crew)
    write_manifest(gallery, crew)
    print(
        f"\nDone: {stats['made']} converted, {stats['skipped']} unchanged, {stats['removed']} removed."
        f"\nUpdated {MANIFEST.relative_to(ROOT).as_posix()}"
    )


if __name__ == "__main__":
    main()
