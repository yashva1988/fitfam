from PIL import Image, ImageDraw
import math, sys
def icon(size, maskable=False):
    S = size * 4
    img = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(img)
    # diagonal gradient: emerald -> teal
    a, b = (22, 163, 74), (13, 148, 136)
    for y in range(S):
        t = y / S
        c = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
        d.line([(0, y), (S, y)], fill=c + (255,))
    if not maskable:
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S, S], radius=int(S * 0.22), fill=255)
        img.putalpha(mask)
    pad = 0.24 if maskable else 0.16
    cx = cy = S / 2
    r = S * (0.5 - pad)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 255))
    r2 = r * 0.80
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=(220, 252, 231, 255), width=int(S * 0.012))
    # banana leaf
    leaf = Image.new("RGBA", (S, S))
    ld = ImageDraw.Draw(leaf)
    lw, lh = r * 1.25, r * 0.62
    ld.ellipse([cx - lw / 2, cy - lh / 2, cx + lw / 2, cy + lh / 2], fill=(34, 197, 94, 255))
    ld.line([(cx - lw / 2 + 10, cy), (cx + lw / 2 - 10, cy)], fill=(21, 128, 61, 255), width=int(S * 0.012))
    leaf = leaf.rotate(30, center=(cx, cy), resample=Image.BICUBIC)
    img.alpha_composite(leaf)
    # three idlis
    ir = r * 0.17
    for i, (dx, dy) in enumerate([(-0.28, 0.05), (0.0, -0.12), (0.26, 0.10)]):
        x, y = cx + dx * r, cy + dy * r
        d.ellipse([x - ir, y - ir * 0.8, x + ir, y + ir * 0.8], fill=(255, 251, 235, 255), outline=(251, 191, 36, 255), width=int(S * 0.008))
    # orange sambar dot
    sr = r * 0.13
    d.ellipse([cx + r * 0.35 - sr, cy - r * 0.42 - sr, cx + r * 0.35 + sr, cy - r * 0.42 + sr], fill=(249, 115, 22, 255))
    return img.resize((size, size), Image.LANCZOS)
out = sys.argv[1]
icon(192).save(f"{out}/icon-192.png")
icon(512).save(f"{out}/icon-512.png")
icon(512, True).save(f"{out}/icon-maskable-512.png")
i = icon(180, True); i.save(f"{out}/apple-touch-icon.png")
icon(32).save(f"{out}/favicon-32.png")
print("icons done")
