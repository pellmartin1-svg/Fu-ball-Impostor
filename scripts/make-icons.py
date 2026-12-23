"""Erzeugt das App-Icon (1024 px) und die Web-Icons. Nur macOS (nutzt Systemschriften).

Aufruf:  python3 scripts/make-icons.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE = 1024
BG_TOP = (27, 74, 49)
BG_BOTTOM = (4, 14, 9)
RED = (255, 59, 79)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_icon() -> Image.Image:
    img = Image.new("RGB", (SIZE, SIZE))
    px = img.load()
    # Vertikaler Verlauf mit leichtem Flutlicht oben
    for y in range(SIZE):
        base = lerp(BG_TOP, BG_BOTTOM, y / SIZE)
        for x in range(SIZE):
            d = math.hypot(x - SIZE / 2, y - SIZE * 0.1) / SIZE
            glow = max(0.0, 0.35 - d) * 0.6
            px[x, y] = tuple(min(255, int(c + 255 * glow * 0.35)) for c in base)

    draw = ImageDraw.Draw(img)
    # Spielfeld-Deko: Mittellinie und Mittelkreis
    line = (255, 255, 255, 28)
    overlay = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.line([(0, SIZE * 0.47), (SIZE, SIZE * 0.47)], fill=line, width=10)
    r = SIZE * 0.36
    od.ellipse([SIZE / 2 - r, SIZE * 0.47 - r, SIZE / 2 + r, SIZE * 0.47 + r], outline=line, width=10)
    img.paste(overlay, (0, 0), overlay)

    # Roter Schein hinter dem Ball
    glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gr = SIZE * 0.27
    gd.ellipse([SIZE / 2 - gr, SIZE * 0.43 - gr, SIZE / 2 + gr, SIZE * 0.43 + gr], fill=RED + (150,))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    img.paste(glow, (0, 0), glow)

    # Ball-Emoji (Apple Color Emoji gibt es nur in Größe 160 – danach skalieren)
    emoji_font = ImageFont.truetype("/System/Library/Fonts/Apple Color Emoji.ttc", 160)
    em = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
    ImageDraw.Draw(em).text((20, 20), "⚽", font=emoji_font, embedded_color=True)
    em = em.crop(em.getbbox()).resize((470, 470), Image.LANCZOS)
    img.paste(em, ((SIZE - 470) // 2, int(SIZE * 0.43 - 235)), em)

    # Schriftzug
    font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Black.ttf", 132)
    text = "IMPOSTOR"
    w = draw.textlength(text, font=font)
    shadow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).text(((SIZE - w) / 2, SIZE * 0.74), text, font=font, fill=RED + (255,))
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    img.paste(shadow, (0, 0), shadow)
    draw.text(((SIZE - w) / 2, SIZE * 0.74), text, font=font, fill=(244, 247, 242))
    return img


def main():
    icon = make_icon()
    icon.save(os.path.join(ROOT, "assets/icon.png"))
    out = os.path.join(ROOT, "public/icons")
    os.makedirs(out, exist_ok=True)
    for name, size in [("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)]:
        icon.resize((size, size), Image.LANCZOS).save(os.path.join(out, name))
    icon.resize((48, 48), Image.LANCZOS).save(os.path.join(ROOT, "assets/favicon.png"))
    print("Icons geschrieben")


if __name__ == "__main__":
    main()
