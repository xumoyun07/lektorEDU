
from PIL import Image, ImageDraw
import os
out = r"Z:\training\det-clone\web\public\icons"
os.makedirs(out, exist_ok=True)

def draw(size, maskable=False, name=None):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    blue = (31, 75, 184, 255)
    white = (255, 255, 255, 255)
    warm = (217, 119, 6, 255)
    if maskable:
        d.rectangle([0, 0, S, S], fill=blue)
        scale = 0.72
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=blue)
        scale = 1.0
    cx = S / 2
    cy = S / 2
    # vertical "l" stroke
    w = int(S * 0.065 * scale * 2)
    x1 = int(cx - S * 0.11 * scale)
    x2 = x1 + w
    y1 = int(cy - S * 0.22 * scale)
    y2 = int(cy + S * 0.22 * scale)
    d.rounded_rectangle([x1, y1, x2, y2], radius=w // 2, fill=white)
    # warm dot top-right of the stroke
    r = int(S * 0.045 * scale)
    d.ellipse([x2 + int(S * 0.03 * scale) - r, y1 - r // 2, x2 + int(S * 0.03 * scale) + r, y1 + int(S * 0.045 * scale) + r], fill=warm)
    img = img.resize((size, size), Image.LANCZOS)
    img.save(os.path.join(out, name), "PNG")

draw(192, False, "icon-192.png")
draw(512, False, "icon-512.png")
draw(512, True, "icon-512-maskable.png")
draw(180, False, "apple-touch-icon.png")
print("icons:", sorted(os.listdir(out)))
