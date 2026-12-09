#!/usr/bin/env python3
"""Rebuild every Assetpulse icon from the owner's new badge image.

Source: a dark circular badge, near-black background, metallic silver 3D 'A'
with a heartbeat/pulse line through the crossbar. The badge is already square;
we crop to the circle's bounding box, keep the aspect ratio, and only ever
downscale (no distortion).
"""
import os
from PIL import Image, ImageDraw

SRC = "/home/user/workspaces/personal/IMG-20261209-WA1634_b9e6b875.jpg"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "assets")
AND = os.path.join(ROOT, "android", "res")
BG = (10, 10, 12)

src = Image.open(SRC).convert("RGB")
w, h = src.size
side = min(w, h)
left = (w - side) // 2
top = (h - side) // 2
badge = src.crop((left, top, left + side, top + side))

def square(im, px):
    """Downscale only, high quality, RGB."""
    return im.resize((px, px), Image.LANCZOS)

def rounded(im, px, radius_ratio=0.22):
    out = Image.new("RGB", (px, px), BG)
    mask = Image.new("L", (px * 4, px * 4), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, px * 4 - 1, px * 4 - 1], radius=int(px * 4 * radius_ratio), fill=255)
    mask = mask.resize((px, px), Image.LANCZOS)
    out.paste(square(im, px), (0, 0), mask)
    return out

def circle(im, canvas_px, inner_ratio=0.94):
    """Circle-cropped badge on a transparent canvas."""
    out = Image.new("RGBA", (canvas_px, canvas_px), (0, 0, 0, 0))
    inner = max(8, int(canvas_px * inner_ratio))
    art = square(im, inner).convert("RGBA")
    mask = Image.new("L", (inner * 4, inner * 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([0, 0, inner * 4 - 1, inner * 4 - 1], fill=255)
    mask = mask.resize((inner, inner), Image.LANCZOS)
    art.putalpha(mask)
    off = (canvas_px - inner) // 2
    out.paste(art, (off, off), art)
    return out

def maskable(im, px, inset_ratio=0.20):
    """Safe-padded maskable icon: badge inside the 80% safe zone on brand bg."""
    out = Image.new("RGB", (px, px), BG)
    inner = int(px * (1 - inset_ratio))
    art = square(im, inner)
    mask = Image.new("L", (inner * 4, inner * 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([0, 0, inner * 4 - 1, inner * 4 - 1], fill=255)
    mask = mask.resize((inner, inner), Image.LANCZOS)
    off = (px - inner) // 2
    out.paste(art, (off, off), mask)
    return out

def save(im, path, **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, **kw)
    print("wrote", os.path.relpath(path, ROOT), im.size, os.path.getsize(path), "bytes")

# ---- site / PWA ----------------------------------------------------------
save(square(badge, 512), os.path.join(A, "app-icon.png"), optimize=True)
save(square(badge, 512), os.path.join(A, "icon-512.png"), optimize=True)
save(square(badge, 192), os.path.join(A, "icon-192.png"), optimize=True)
save(maskable(badge, 512), os.path.join(A, "icon-maskable-512.png"), optimize=True)
save(maskable(badge, 1024), os.path.join(A, "icon-1024-maskable.png"), optimize=True)
save(square(badge, 180), os.path.join(A, "apple-touch-icon.png"), optimize=True)
save(square(badge, 64), os.path.join(A, "favicon.png"), optimize=True)
save(square(badge, 256), os.path.join(A, "assetpulse-logo.jpg"), quality=92, optimize=True)

# favicon.ico with the sizes browsers ask for
ico_src = square(badge, 64)
ico_src.save(os.path.join(A, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
print("wrote assets/favicon.ico", os.path.getsize(os.path.join(A, "favicon.ico")), "bytes")

# ---- Android (legacy launcher + adaptive foreground) ---------------------
LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FORE = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
for dens, px in LEGACY.items():
    save(rounded(badge, px), os.path.join(AND, f"mipmap-{dens}", "ic_launcher.png"), optimize=True)
    save(circle(badge, px), os.path.join(AND, f"mipmap-{dens}", "ic_launcher_round.png"), optimize=True)
for dens, px in FORE.items():
    save(circle(badge, px, 0.72), os.path.join(AND, f"mipmap-{dens}", "ic_launcher_foreground.png"), optimize=True)
save(square(badge, 512), os.path.join(AND, "drawable", "icon.png"), optimize=True)
save(circle(badge, 512, 0.92), os.path.join(AND, "drawable-nodpi", "splash_logo.png"), optimize=True)
