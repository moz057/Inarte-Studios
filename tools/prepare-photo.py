"""
Turn ONE real photo into the four files the site needs (WebP + JPG, 2 sizes),
cropped to the right shape so nothing jumps while loading.

Usage (from the site folder):
  python3 tools/prepare-photo.py PHOTO.jpg img/products/wood-bag-natural
  python3 tools/prepare-photo.py PHOTO.jpg img/site/studio --ratio portrait

--ratio square    1:1  products, besties (default)          → -400, -800
--ratio portrait  4:5  about/studio photos, home detail photo → -400, -800
--ratio hero      4:5  home hero on tablet and desktop       → -640, -1000
--ratio band      16:10 home hero on phones                  → -640, -1000
Needs Python 3 + Pillow:  pip install pillow
"""
import argparse, os
from PIL import Image, ImageOps

RATIOS = {"square": (1, 1, [400, 800]), "portrait": (4, 5, [400, 800]),
          "hero": (4, 5, [640, 1000]), "band": (16, 10, [640, 1000])}

ap = argparse.ArgumentParser()
ap.add_argument("photo"); ap.add_argument("out_base")
ap.add_argument("--ratio", default="square", choices=RATIOS)
a = ap.parse_args()
rw, rh, widths = RATIOS[a.ratio]
im = ImageOps.exif_transpose(Image.open(a.photo)).convert("RGB")
im = ImageOps.fit(im, (widths[-1], round(widths[-1] * rh / rw)), Image.LANCZOS)  # center crop
os.makedirs(os.path.dirname(a.out_base) or ".", exist_ok=True)
for w in widths:
    r = im.resize((w, round(w * rh / rw)), Image.LANCZOS)
    r.save(f"{a.out_base}-{w}.webp", "WEBP", quality=80, method=6)
    r.save(f"{a.out_base}-{w}.jpg", "JPEG", quality=82, optimize=True, progressive=True)
    print("wrote", f"{a.out_base}-{w}.webp/.jpg")
