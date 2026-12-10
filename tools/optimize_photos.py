"""Turn the photo dropped into each people/<kind>/<name>/ folder into a web-sized photo.jpg.

Any image file that is not already photo.jpg is treated as a new source. The largest one
becomes photo.jpg (longest side at most 800 px), and the sources move to originals/.

Requires Pillow: pip install pillow
"""
from pathlib import Path

from PIL import Image, ImageOps

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
MAX_SIDE = 800
root = Path(__file__).resolve().parent.parent / "people"

for folder in sorted(p for p in root.glob("*/*") if p.is_dir()):
    sources = [f for f in folder.iterdir() if f.is_file() and f.suffix.lower() in EXTS and f.name != "photo.jpg"]
    if not sources:
        continue
    best = max(sources, key=lambda f: f.stat().st_size)
    img = ImageOps.exif_transpose(Image.open(best)).convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE))
    img.save(folder / "photo.jpg", quality=85, optimize=True)
    originals = folder / "originals"
    originals.mkdir(exist_ok=True)
    for f in sources:
        f.rename(originals / f.name)
    print(f"{folder.relative_to(root)}: {best.name} -> photo.jpg {img.size}")
