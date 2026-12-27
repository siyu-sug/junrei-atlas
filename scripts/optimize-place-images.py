"""把 artifacts/place-images-raw 的 1536×1024 原图统一裁成 16:10 WebP。

需要 Python + Pillow：
    python scripts/optimize-place-images.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "artifacts" / "place-images-raw"
OUT = ROOT / "public" / "images" / "places"
OUT.mkdir(parents=True, exist_ok=True)

heights = {}
for source in sorted(RAW.glob("*.png")):
    image = Image.open(source).convert("RGB")
    if image.size != (1536, 1024):
        raise SystemExit(f"{source.name}: 原图应为 1536×1024，实际 {image.size}")
    image = image.crop((0, 32, 1536, 992)).resize((1024, 640), Image.Resampling.LANCZOS)
    target = OUT / f"{source.stem}.webp"
    image.save(target, "WEBP", quality=82, method=6)
    heights[source.stem] = target.stat().st_size

print(f"已处理 {len(heights)} 张，共 {sum(heights.values()) / 1048576:.1f} MB，最大 {max(heights.values()) / 1024:.0f} KB")
