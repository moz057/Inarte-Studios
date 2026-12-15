"""
Generates the clearly-labelled PLACEHOLDER images used by the site
(product, collection, hero, studio, besties, share image and icons).

You only need this to regenerate placeholders. To add REAL photos use
tools/prepare-photo.py instead (see README).

Usage (from the site folder):  python3 tools/make-placeholders.py
Needs: Python 3 + Pillow (pip install pillow), Node.js (to read data/products.js)
and the TTF fonts in tools/fonts/ (Fraunces, DM Sans; free on Google Fonts).
"""
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, "tools", "fonts")
PINK50, PINK100, PINK300, ROSE, COCOA, INK = "#FFF5F7", "#FCE4EA", "#F4B6C5", "#A8466A", "#5A3E36", "#1F1A1A"

def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)

def hex2rgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def shade(rgb, f):
    return tuple(max(0, min(255, int(c * f if f < 1 else c + (255 - c) * (f - 1)))) for c in rgb)

def bead_layer(size, color, r):
    """A canvas covered in hexagonally packed beads of one color."""
    w, h = size
    img = Image.new("RGB", size, shade(color, 0.7))
    d = ImageDraw.Draw(img)
    step_x, step_y = r * 2.1, r * 1.85
    row = 0
    y = -r
    while y < h + r:
        x = -r + (r * 1.05 if row % 2 else 0)
        while x < w + r:
            d.ellipse([x - r, y - r, x + r, y + r], fill=color, outline=shade(color, 0.82), width=max(1, r // 6))
            hr = max(2, r // 3)
            d.ellipse([x - r * .45 - hr / 2, y - r * .45 - hr / 2, x - r * .45 + hr / 2, y - r * .45 + hr / 2], fill=shade(color, 1.45))
            x += step_x
        y += step_y; row += 1
    return img

def shape_mask(size, kind, box):
    m = Image.new("L", size, 0); d = ImageDraw.Draw(m)
    x0, y0, x1, y1 = box
    if kind == "heart":
        cx, w = (x0 + x1) / 2, (x1 - x0)
        pts = []
        for t in range(0, 360, 2):
            a = math.radians(t)
            hx = 16 * math.sin(a) ** 3
            hy = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
            pts.append((cx + hx * w / 34, y0 + (y1 - y0) * 0.45 + hy * w / 34))
        d.polygon(pts, fill=255)
    elif kind == "dish":
        d.ellipse(box, fill=255)
    elif kind == "cone":
        cx = (x0 + x1) / 2
        d.ellipse([x0, y0, x1, y0 + (x1 - x0)], fill=255)
    else:
        d.rounded_rectangle(box, radius=int((x1 - x0) * (0.22 if kind == "pouch" else 0.12)), fill=255)
    return m

def draw_item(canvas, kind, color, box, handle=True):
    size = canvas.size
    beads = bead_layer(size, color, int(max(6, (box[2] - box[0]) // 18)))
    d = ImageDraw.Draw(canvas)
    x0, y0, x1, y1 = box
    if handle and kind in ("bag",):
        bw = x1 - x0
        d.arc([x0 + bw * .2, y0 - bw * .45, x1 - bw * .2, y0 + bw * .25], 180, 360, fill=shade(color, 0.6), width=int(max(6, bw // 22)))
    if kind == "box":
        d.rounded_rectangle(box, radius=24, fill="#FFFFFF", outline=PINK300, width=8)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        d.text((cx, cy), "?", font=font("fraunces600.ttf", int((x1 - x0) * .55)), fill=ROSE, anchor="mm")
        return
    canvas.paste(beads, (0, 0), shape_mask(size, kind, box))
    if kind == "cone":
        cx, w = (x0 + x1) / 2, x1 - x0
        d.polygon([(x0 + w * .08, y0 + w * .62), (x1 - w * .08, y0 + w * .62), (cx, y1)], fill="#E2B27A")

def label(canvas, title, sub="PLACEHOLDER PHOTO"):
    w, h = canvas.size
    d = ImageDraw.Draw(canvas)
    fs = max(14, w // 26)
    f1, f2 = font("questrial.ttf", int(fs * .8)), font("fraunces600.ttf", fs)
    tw = max(d.textlength(sub, font=f1), d.textlength(title, font=f2))
    pad = fs * .7
    bw, bh = tw + pad * 2, fs * 2.6 + pad
    bx, by = (w - bw) / 2, h - bh - h * .05
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=int(bh / 2.4), fill="#FFFFFF", outline=ROSE, width=max(2, w // 300))
    d.text((w / 2, by + pad * .7 + fs * .4), sub, font=f1, fill=ROSE, anchor="mm")
    d.text((w / 2, by + pad * .7 + fs * 1.55), title, font=f2, fill=INK, anchor="mm")

def save(img, path_base, widths):
    os.makedirs(os.path.dirname(path_base), exist_ok=True)
    for w in widths:
        h = round(img.height * w / img.width)
        im = img.resize((w, h), Image.LANCZOS)
        im.save(f"{path_base}-{w}.webp", "WEBP", quality=78, method=6)
        im.save(f"{path_base}-{w}.jpg", "JPEG", quality=80, optimize=True, progressive=True)

KIND = {"bag": "bag", "wallet": "wallet", "pouch": "pouch", "home": "dish", "blind-box": "box"}

def product_kind(p):
    if p["id"] == "heart-pouch": return "heart"
    if p["id"] == "ice-cream-pouch": return "cone"
    return KIND.get(p["category"], "bag")

def item_box(kind, W, H):
    if kind in ("bag",): return (W * .2, H * .3, W * .8, H * .72)
    if kind == "wallet": return (W * .22, H * .28, W * .78, H * .62)
    if kind in ("pouch",): return (W * .24, H * .26, W * .76, H * .64)
    if kind == "heart": return (W * .2, H * .12, W * .8, H * .7)
    if kind == "cone": return (W * .3, H * .1, W * .7, H * .72)
    if kind == "dish": return (W * .15, H * .3, W * .85, H * .64)
    return (W * .27, H * .2, W * .73, H * .66)

def product_image(p, color, name, base):
    W = H = 800
    img = Image.new("RGB", (W, H), PINK100)
    k = product_kind(p)
    draw_item(img, k, hex2rgb(color), item_box(k, W, H))
    label(img, f"{p['name']} · {name}")
    save(img, base, [400, 800])

def detail_image(p, color, base):
    img = bead_layer((800, 800), hex2rgb(color), 34)
    label(img, f"{p['name']} · detail")
    save(img, base, [400, 800])

def wash(size, seed=3):
    """A soft pink watercolor: blurred colour blooms on white, with paper grain."""
    import random
    from PIL import ImageFilter
    rnd = random.Random(seed)
    W, H = size
    img = Image.new("RGB", (W, H), "#FFF7F8")
    tones = ["#F4B6C5", "#F8C9D4", "#FBD9C9", "#E9D3EC", "#FCE4EA", "#F2A9BC", "#FFE6D6", "#F7D4E6"]
    def bloom(n, rmin, rmax, blur, amin, amax):
        nonlocal img
        for _ in range(n):
            r = rnd.uniform(rmin, rmax) * max(W, H)
            x, y = rnd.uniform(-.1, 1.1) * W, rnd.uniform(-.1, 1.1) * H
            mask = Image.new("L", (W, H), 0)
            ImageDraw.Draw(mask).ellipse([x - r, y - r * rnd.uniform(.6, 1), x + r, y + r * rnd.uniform(.6, 1)], fill=rnd.randint(amin, amax))
            mask = mask.filter(ImageFilter.GaussianBlur(max(W, H) * blur))
            img = Image.composite(Image.new("RGB", (W, H), rnd.choice(tones)), img, mask)
    bloom(22, .12, .32, .06, 70, 150)
    bloom(30, .03, .09, .02, 30, 70)
    noise = Image.effect_noise((W, H), 18).convert("L").point(lambda v: 128 + (v - 128) // 3)
    return Image.blend(img, Image.merge("RGB", (noise, noise, noise)), .05)

def main():
    js = os.path.join(ROOT, "data", "products.js")
    data = json.loads(subprocess.check_output(["node", "-e",
        "global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.INARTE_DATA))", js]))
    prods = data["products"]
    for p in prods:
        for c in p["colorways"]:
            product_image(p, c["swatch"], c["name"], os.path.join(ROOT, c["image"]))
        for extra in p.get("images", []):
            detail_image(p, p["colorways"][0]["swatch"], os.path.join(ROOT, extra))
    # Hero, 4:5 (mobile) and 16:9 (desktop)
    picks = ["wood-bag", "jasmine-tea-party", "mini-black-tea"]
    def hero(W, H, base, widths):
        img = Image.new("RGB", (W, H), PINK100)
        ImageDraw.Draw(img).rectangle([0, H * .62, W, H], fill="#F8D3DD")
        n = len(picks); s = min(W / (n + .8), H * .55)
        for i, pid in enumerate(picks):
            p = next(x for x in prods if x["id"] == pid)
            cx = W / 2 + (i - 1) * s * 1.05
            box = (cx - s * .42, H * .64 - s * .7, cx + s * .42, H * .64)
            draw_item(img, "bag", hex2rgb(p["colorways"][0]["swatch"]), box)
        label(img, "Hero: lifestyle photo")
        save(img, base, widths)
    hero(1000, 1250, os.path.join(ROOT, "img/site/hero-portrait"), [640, 1000])
    # Watercolor wash behind the hero, page heads and custom-orders panel
    for w, h in [(800, 900), (1600, 1000)]:
        wash((w, h), 5).save(os.path.join(ROOT, f"img/site/wash-{w}.webp"), "WEBP", quality=62, method=6)
    # Studio / founders photo 4:5
    img = bead_layer((800, 1000), hex2rgb("#C89B6D"), 26)
    label(img, "Founders / studio photo")
    save(img, os.path.join(ROOT, "img/site/studio"), [400, 800])
    # Maajo collab image 4:5
    img = Image.new("RGB", (800, 1000), PINK100)
    draw_item(img, "bag", hex2rgb("#6F4A33"), (180, 380, 620, 720))
    label(img, "Maajo × Inarte photo")
    save(img, os.path.join(ROOT, "img/site/maajo"), [400, 800])
    # Besties 1:1
    tones = ["#F4B6C5", "#C89B6D", "#EFEAE2", "#8FD3E0", "#E46A8A", "#B9C99A"]
    for i, t in enumerate(tones, 1):
        img = Image.new("RGB", (800, 800), PINK100)
        draw_item(img, "heart", hex2rgb(t), (200, 90, 600, 520))
        label(img, f"Besties photo {i}", "PLACEHOLDER · CUSTOMER PHOTO")
        save(img, os.path.join(ROOT, f"img/site/bestie-{i}"), [400, 800])
    # Share image 1200×630
    og = wash((1200, 630), 7).convert("RGB")
    d = ImageDraw.Draw(og)
    d.ellipse([90, 135, 450, 495], fill=PINK100)
    d.text((270, 318), "inarte", font=font("fraunces600.ttf", 84), fill="#111111", anchor="mm")
    d.text((490, 240), "Handmade beaded bags", font=font("pinyon.ttf", 70), fill=INK, anchor="lm")
    d.text((490, 318), "made with love in Cebu", font=font("pinyon.ttf", 60), fill=ROSE, anchor="lm")
    d.text((490, 400), "Pre-order · On hand · Ships nationwide", font=font("questrial.ttf", 30), fill=COCOA, anchor="lm")
    for i, c in enumerate(["#F6F1E3", "#8B5A3C", "#2B2222", "#9BC53D", "#F49AC1", "#4F6DB8", "#FFC83D"]):
        x = 520 + i * 52
        d.ellipse([x - 18, 470 - 18, x + 18, 470 + 18], fill=c)
        d.ellipse([x - 10, 470 - 12, x - 3, 470 - 5], fill=(255, 255, 255))
    og.save(os.path.join(ROOT, "img/site/og-image.jpg"), "JPEG", quality=85, optimize=True)
    for sz, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        S = sz * 4
        ic = Image.new("RGBA", (S, S), (0, 0, 0, 0)) if sz == 32 else Image.new("RGBA", (S, S), PINK50)
        dd = ImageDraw.Draw(ic)
        m = 0 if sz == 32 else S * .06
        dd.ellipse([m, m, S - m, S - m], fill=PINK100)
        txt = "in" if sz == 32 else "inarte"
        dd.text((S / 2, S / 2), txt, font=font("fraunces600.ttf", int(S * (.5 if sz == 32 else .23))), fill=INK, anchor="mm")
        ic.resize((sz, sz), Image.LANCZOS).save(os.path.join(ROOT, "img/site", name))
    print("Placeholders written.")

if __name__ == "__main__":
    main()
