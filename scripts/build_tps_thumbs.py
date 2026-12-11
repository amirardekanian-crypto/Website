"""Small copies of the course pictures, for a row (Amir, 2026-12-11: "Pictures on the rows").

The Library's Reads rows show each article's own cover (TPS_ART in program.html) as a 96 x 72 picture. The covers are
1080 x 608 and about 27 KB each; a row needs a few KB, and Iran's internet is slow. This writes, for every
assets/tps/<name>.webp, a 4:3 copy cut from the middle at 288 x 216 (three times the row's size, sharp on any phone) to
assets/tps/thumb/<name>.webp. A missing thumb is not an error in the app: the row falls back to the full cover.

    python scripts/build_tps_thumbs.py          # writes the thumbs that are missing
    python scripts/build_tps_thumbs.py --force  # writes them all again (a cover remade keeps its name only if this runs)

A cover that is remade gets a new file name (IMAGES.md §0: sw.js keeps a picture as first seen), so its thumb is new too.
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "tps"
OUT = SRC / "thumb"
W, H = 288, 216
QUALITY = 80


def thumb(src: Path, dst: Path) -> int:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    if w / h > W / H:   # wider than 4:3: keep the full height, cut the sides evenly
        cw = round(h * W / H)
        box = ((w - cw) // 2, 0, (w - cw) // 2 + cw, h)
    else:               # taller: keep the full width, cut top and bottom evenly
        ch = round(w * H / W)
        box = (0, (h - ch) // 2, w, (h - ch) // 2 + ch)
    im.crop(box).resize((W, H), Image.LANCZOS).save(dst, "WEBP", quality=QUALITY, method=6)
    return dst.stat().st_size


def main() -> None:
    force = "--force" in sys.argv
    OUT.mkdir(exist_ok=True)
    made = total = 0
    for src in sorted(SRC.glob("*.webp")):
        dst = OUT / src.name
        if dst.exists() and not force:
            continue
        total += thumb(src, dst)
        made += 1
    print(f"{made} thumbs written to {OUT.relative_to(ROOT)} ({total / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
