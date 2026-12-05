"""Create SYNTHETIC test images (plain grey 'asphalt' with a label) in sample_data/.

These are NOT real road photographs. They exist only to test uploads, compression
and the demo-mode pipeline. Add your own properly licensed or self-taken photos
to sample_data/ for the live demo (see sample_data/README.md).
"""
import random
from pathlib import Path

from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[2] / "sample_data"
out.mkdir(exist_ok=True)
rng = random.Random(7)
for i in range(1, 4):
    img = Image.new("RGB", (960, 640), (86, 88, 92))
    d = ImageDraw.Draw(img)
    for _ in range(4000):  # asphalt grain
        x, y = rng.randrange(960), rng.randrange(640)
        g = rng.randrange(60, 120)
        d.point((x, y), fill=(g, g, g))
    d.ellipse([300 + i * 40, 280, 560 + i * 40, 440], fill=(40, 40, 42))
    d.rectangle([0, 0, 960, 34], fill=(249, 115, 22))
    d.text((10, 10), "SYNTHETIC TEST IMAGE - NOT A REAL ROAD PHOTO", fill=(255, 255, 255))
    img.save(out / f"synthetic_test_{i}.jpg", quality=88)
print("Wrote", len(list(out.glob('synthetic_test_*.jpg'))), "images to", out)
