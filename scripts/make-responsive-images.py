"""Tạo bản ảnh nhỏ (WebP) cho srcset — PageSpeed 03/12/2026 "Improve image delivery".

Chạy lại khi thay ảnh gốc:  python scripts/make-responsive-images.py
Kết quả nằm cạnh ảnh gốc, tên <ảnh>-<rộng>.webp (đã commit, VPS không cần Pillow).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "src" / "assets" / "images"
QUALITY = 78

# ảnh lẻ: đường dẫn -> [(bề rộng, quality), ...] (None = giữ nguyên kích thước gốc)
SINGLE = {
    "bg-web.jpg": [(None, 82)],
    "palm-city-hero.webp": [(640, 76), (960, 76), (1088, 76), (1440, 76)],
    "logo.png": [(240, 82), (612, 80)],
    "tongquanbody.jpg": [(640, 74), (800, 74), (1200, 76), (1600, 76)],
    "map-pin.webp": [(800, 74), (1360, 74), (1600, 74)],
    "masterplan.jpg": [(800, 76), (1600, 76)],
    "main-content-bg.webp": [(800, 74), (1024, 74), (1600, 75)],
    "map.webp": [(800, 76), (1600, 76)],
    "matbang/mat-bang-tong-the.webp": [(1024, 78), (1600, 78)],
}
GALLERY_DIR = "hinhanh"
GALLERY_WIDTHS = [640, 1024]


def variant_path(src: Path, width) -> Path:
    if width is None:
        return src.with_suffix(".webp")
    return src.with_name(f"{src.stem}-{width}.webp")


def make(src: Path, specs):
    im = Image.open(src)
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    for item in specs:
        w, q = item if isinstance(item, tuple) else (item, QUALITY)
        out = variant_path(src, w)
        target_w = im.width if (w is None or w > im.width) else w
        target_h = round(im.height * target_w / im.width)
        resized = im if target_w == im.width else im.resize((target_w, target_h), Image.LANCZOS)
        resized.save(out, "WEBP", quality=q, method=6)
        print(f"{out.relative_to(ROOT)}  {target_w}x{target_h}  q={q}  {out.stat().st_size // 1024} KB")


import sys

FORCE = "--force" in sys.argv
for rel, widths in SINGLE.items():
    make(ROOT / rel, widths)

for src in sorted((ROOT / GALLERY_DIR).rglob("*.webp")):
    if any(src.stem.endswith(f"-{w}") for w in GALLERY_WIDTHS):
        continue
    missing = [w for w in GALLERY_WIDTHS if FORCE or not variant_path(src, w).exists()]
    if missing:
        make(src, missing)
