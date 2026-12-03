"""Tạo bản ảnh nhỏ (WebP) cho srcset — PageSpeed 03/12/2026 "Improve image delivery".

Chạy lại khi thay ảnh gốc:  python scripts/make-responsive-images.py
Kết quả nằm cạnh ảnh gốc, tên <ảnh>-<rộng>.webp (đã commit, VPS không cần Pillow).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "src" / "assets" / "images"
QUALITY = 78

# ảnh lẻ: đường dẫn -> các bề rộng cần tạo
SINGLE = {
    "amen-map-4.jpg": [800, 1600],
    "map-pin.webp": [800, 1600],
    "tongquanbody.jpg": [800],
    "palm-city-hero.webp": [640],
    "logo.png": [612],
    # ảnh nền CSS (chọn bản theo bề rộng màn hình trong JSX)
    "masterplan.jpg": [800, 1600],
    "main-content-bg.webp": [1024],
}
GALLERY_DIR = "hinhanh"
GALLERY_WIDTHS = [640, 1024]


def variant_path(src: Path, width: int) -> Path:
    return src.with_name(f"{src.stem}-{width}.webp")


def make(src: Path, widths):
    im = Image.open(src)
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    for w in widths:
        out = variant_path(src, w)
        if w > im.width:
            w = im.width
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(out, "WEBP", quality=QUALITY, method=6)
        print(f"{out.relative_to(ROOT)}  {w}x{h}  {out.stat().st_size // 1024} KB")


for rel, widths in SINGLE.items():
    make(ROOT / rel, widths)

for src in sorted((ROOT / GALLERY_DIR).rglob("*.webp")):
    if any(src.stem.endswith(f"-{w}") for w in GALLERY_WIDTHS):
        continue
    make(src, GALLERY_WIDTHS)
