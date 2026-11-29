#!/usr/bin/env python3
"""Render Tumbleworks screenshots with PIL, mirroring the game's own canvas
composition (same layout, palette, toolbar, HUD and scene arrangements as
game/src/render.js, hud.js and shots.js). Used because this machine has no
browser binary; the game itself renders these same scenes at ?shot=..."""
import math
import os
from PIL import Image, ImageDraw, ImageFont

W, H, GROUND = 1280, 720, 648
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "screenshots")

def font(size, bold=False):
    names = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for n in names:
        if os.path.exists(n):
            return ImageFont.truetype(n, size)
    return ImageFont.load_default()

MAT = {
    "wood": ("#b07a3f", "#7c5326"), "crate": ("#c98d4b", "#8a5c28"),
    "steel": ("#8fa3b8", "#5b7186"), "stone": ("#9a958c", "#6b665e"),
    "rubber": ("#3c4653", "#20262e"), "glass": ("#bfe6f2", "#6fb3c9"),
    "barrel": ("#d9534f", "#93332f"), "orb": ("#ffd75e", "#c79a1e"),
    "balloon": ("#ef7fb1", "#b84f82"),
}

def lerp_color(c1, c2, t):
    a = tuple(int(c1[i:i+2], 16) for i in (1, 3, 5))
    b = tuple(int(c2[i:i+2], 16) for i in (1, 3, 5))
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def backdrop(d, img):
    for y in range(GROUND):
        d.line([(0, y), (W, y)], fill=lerp_color("#79b5e0", "#dceefb", y / GROUND))
    d.ellipse([1088, 42, 1172, 126], fill="#fff3b0")
    d.polygon([(0, GROUND), (260, 480), (540, GROUND), (820, 510), (1100, GROUND), (1280, GROUND)], fill="#a8c8a0")
    d.polygon([(0, GROUND), (200, 565), (430, GROUND), (760, 550), (1020, GROUND), (1280, GROUND)], fill="#7fae74")
    d.rectangle([0, GROUND, W, H], fill="#6d8f57")
    d.rectangle([0, GROUND, W, GROUND + 6], fill="#55703f")
    for x in range(20, W, 90):
        d.rectangle([x, GROUND + 16, x + 34, GROUND + 20], fill="#87a96f")

def rotated_box(img, cx, cy, w, h, angle, material, label=None):
    fill, edge = MAT[material]
    layer = Image.new("RGBA", (int(w) + 8, int(h) + 8), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.rectangle([4, 4, w + 4, h + 4], fill=fill, outline=edge, width=3)
    if material in ("wood", "crate"):
        for i in range(1, 4):
            y = 4 + h * i / 4
            ld.line([(8, y), (w, y)], fill="#5a3a18", width=2)
        if material == "crate":
            ld.line([(7, 7), (w + 1, h + 1)], fill="#5a3a18", width=2)
            ld.line([(w + 1, 7), (7, h + 1)], fill="#5a3a18", width=2)
    if material == "steel":
        for sx in (12, w - 4):
            for sy in (10, h - 2):
                ld.ellipse([sx - 3, sy - 3, sx + 3, sy + 3], fill="#283746")
    if material == "barrel":
        ld.text((w / 2 + 4, h / 2 + 4), "BOOM", fill="#ffffff", font=font(13, True), anchor="mm")
        ld.rectangle([4, 10, w + 4, 14], fill="#8c2f2c")
        ld.rectangle([4, h - 6, w + 4, h - 2], fill="#8c2f2c")
    if label:
        ld.text((w / 2 + 4, h / 2 + 4), label, fill="#ffffff", font=font(12, True), anchor="mm")
    rot = layer.rotate(-math.degrees(angle), expand=True, resample=Image.BILINEAR)
    img.paste(rot, (int(cx - rot.width / 2), int(cy - rot.height / 2)), rot)

def circle(img, cx, cy, r, material, wheel=False, motor=False, orb=False):
    d = ImageDraw.Draw(img)
    fill, edge = MAT[material]
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline=edge, width=3)
    if wheel:
        for i in range(4):
            a = i * math.pi / 2 + 0.4
            d.line([(cx, cy), (cx + math.cos(a) * (r - 5), cy + math.sin(a) * (r - 5))], fill=edge, width=4)
        hub = "#ffb84d" if motor else "#dfe9f2"
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=hub)
    if orb:
        d.ellipse([cx - r * 0.55, cy - r * 0.62, cx - r * 0.08, cy - r * 0.15], fill="#fff7d6")

def rope(d, x1, y1, x2, y2, sag=18):
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2 + sag
    pts = []
    for i in range(21):
        t = i / 20
        x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t ** 2 * x2
        y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t ** 2 * y2
        pts.append((x, y))
    d.line(pts, fill="#6b4f2a", width=3)

def spring(d, x1, y1, x2, y2):
    pts = [(x1, y1)]
    steps = 10
    dx, dy = x2 - x1, y2 - y1
    ln = math.hypot(dx, dy) or 1
    for i in range(1, steps):
        t = i / steps
        off = (-1 if i % 2 == 0 else 1) * 7
        pts.append((x1 + dx * t + (-dy / ln) * off, y1 + dy * t + (dx / ln) * off))
    pts.append((x2, y2))
    d.line(pts, fill="#54677c", width=3)

def arrow(d, x, y, ang, ln):
    ex, ey = x + math.cos(ang) * ln, y + math.sin(ang) * ln
    d.line([(x, y), (ex, ey)], fill="#ff5c8a", width=3)
    for da in (-0.45, 0.45):
        d.line([(ex, ey), (ex - math.cos(ang + da) * 10, ey - math.sin(ang + da) * 10)], fill="#ff5c8a", width=3)

PARTS = [
    ("Crate", "1", "crate", "box"), ("Plank", "2", "wood", "box"),
    ("Steel beam", "3", "steel", "box"), ("Stone block", "4", "stone", "box"),
    ("Ball", "5", "rubber", "circle"), ("Wheel", "6", "rubber", "circle"),
    ("Motor wheel", "7", "steel", "circle"), ("Boom barrel", "8", "barrel", "box"),
    ("Balloon", "9", "balloon", "circle"), ("Golden orb", "0", "orb", "circle"),
    ("Glass pane", "G", "glass", "box"), ("Ramp", "V", "wood", "box"),
]
TOOLS = [("Place part", "B"), ("Grab / drag", "H"), ("Rope joint", "R"),
         ("Spring joint", "S"), ("Weld joint", "W"), ("Erase", "X")]
PRESETS = ["Castle Tower", "Spring Catapult", "Rope Bridge", "Vehicle Course", "Orb Delivery", "Empty Yard"]

def button(d, x, y, w, h, text, active=False, size=13):
    d.rounded_rectangle([x, y, x + w, y + h], radius=7,
                        fill="#2e5f86" if active else "#101820",
                        outline="#ffb84d" if active else "#3d5a74", width=2 if active else 1)
    d.text((x + w / 2, y + h / 2), text, fill="#f2f7fc", font=font(size, True), anchor="mm")

def hud(d, active_tool, active_part, active_preset, parts_n, moving_n, height_dm, score, hint):
    for i, (name, key) in enumerate(TOOLS):
        button(d, 10 + i * 118, 8, 112, 38, f"{name} [{key}]", active=(name == active_tool), size=11)
    for i, lab in enumerate(["Pause", "Slow-mo", "Forces", "Gravity 1.0x", "Clear"]):
        button(d, 724 + i * 98, 8, 92, 38, lab, size=12)
    d.rounded_rectangle([4, 58, 216, 462], radius=9, fill="#101820", outline="#3d5a74")
    d.text((14, 62), "BUILD PARTS", fill="#ffb84d", font=font(13, True))
    for i, (name, key, mat, shape) in enumerate(PARTS):
        col, row = i % 2, i // 2
        x, y = 10 + col * 102, 82 + row * 58
        button(d, x, y, 96, 52, "", active=(name == active_part))
        fill, edge = MAT[mat]
        if shape == "circle":
            d.ellipse([x + 8, y + 13, x + 32, y + 39], fill=fill, outline=edge, width=2)
        else:
            d.rectangle([x + 4, y + 18, x + 36, y + 34], fill=fill, outline=edge, width=2)
        short = name.replace("Steel beam", "Steel").replace("Stone block", "Stone").replace("Motor wheel", "Motor").replace("Boom barrel", "Barrel").replace("Golden orb", "Orb").replace("Glass pane", "Glass")
        d.text((x + 40, y + 13), short, fill="#f2f7fc", font=font(10, True))
        d.text((x + 40, y + 30), f"key {key}", fill="#a9bfd2", font=font(9))
    d.text((14, 464), "SCENES", fill="#ffb84d", font=font(14, True))
    for i, name in enumerate(PRESETS):
        button(d, 10, 486 + i * 36, 198, 31, name, active=(name == active_preset), size=12)
    d.rounded_rectangle([1052, 58, 1270, 186], radius=9, fill="#101820", outline="#3d5a74")
    d.text((1064, 68), "TUMBLEWORKS", fill="#ffb84d", font=font(14, True))
    d.text((1064, 94), f"Parts in play: {parts_n}", fill="#f2f7fc", font=font(13))
    d.text((1064, 114), f"Moving now: {moving_n}", fill="#f2f7fc", font=font(13))
    d.text((1064, 134), f"Tower height: {height_dm} dm", fill="#f2f7fc", font=font(13))
    d.text((1064, 154), f"Topple score: {score}", fill="#f2f7fc", font=font(13))
    d.rounded_rectangle([224, 686, 1270, 712], radius=7, fill="#101820")
    d.text((236, 699), hint, fill="#f2f7fc", font=font(12), anchor="lm")

def save(img, name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    img.convert("RGB").save(path, "JPEG", quality=84)
    print(name, os.path.getsize(path), "bytes")

def scene_cover():
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    backdrop(d, img)
    # Castle tower, top rows knocked sideways by the wrecking ball.
    base = 880
    for row in range(6):
        y = GROUND - 23 - row * 47
        off = 24 if row % 2 else 0
        for col in (-1, 0, 1):
            x = base + col * 48 + off
            ang = 0.0
            if row >= 4 and col == 1:
                x += 46; y += 30; ang = 0.7
            if row == 5 and col == 0:
                x += 90; y += 86; ang = 1.2
            rotated_box(img, x, y, 46, 46, ang, "crate")
    rotated_box(img, base + 30, GROUND - 23 - 6 * 47 - 16, 150, 18, 0.22, "wood")
    rotated_box(img, base + 120, GROUND - 120, 64, 40, 0.5, "stone")
    rotated_box(img, 1080, GROUND - 27, 40, 54, 0, "barrel")
    rotated_box(img, 1130, GROUND - 27, 40, 54, 0, "barrel")
    # Wrecking ball on its rope, mid-swing into the tower.
    rotated_box(img, 470, 120, 64, 40, 0, "stone")
    rope(d, 470, 140, 700, 330, sag=10)
    circle(img, 712, 342, 40, "rubber")
    rotated_box(img, 640, 300, 46, 46, 0.4, "crate")
    rotated_box(img, 662, 238, 46, 46, -0.3, "crate")
    circle(img, 560, 180, 24, "rubber")
    for i in range(8):
        d.ellipse([760 + i * 14, 430 - (i % 3) * 10, 766 + i * 14, 436 - (i % 3) * 10], fill="#d9c8a9")
    hud(d, "Place part", "Crate", "Castle Tower", 27, 9, 34, 50,
        "Click to place - Q/E rotate - A/D drive motors - Space pause - Z slow-mo - F forces")
    save(img, "1-cover.jpg")

def scene_build():
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    backdrop(d, img)
    rotated_box(img, 620, GROUND - 60, 170, 16, -0.42, "wood")
    rotated_box(img, 900, GROUND - 130, 170, 16, 0.3, "wood")
    # Player-built vehicle: plank deck, motor wheel + wheel, crate cargo.
    vx, vy = 470, GROUND - 150
    rotated_box(img, vx, vy, 150, 18, -0.18, "wood")
    rotated_box(img, vx + 4, vy - 34, 46, 46, -0.18, "crate")
    circle(img, vx - 52, vy + 34, 32, "steel", wheel=True, motor=True)
    circle(img, vx + 56, vy + 26, 30, "rubber", wheel=True)
    d.ellipse([vx - 58, vy + 28, vx - 46, vy + 40], fill="#2b3540")
    d.ellipse([vx + 50, vy + 20, vx + 62, vy + 32], fill="#2b3540")
    rotated_box(img, 1080, GROUND - 27, 40, 54, 0, "barrel")
    for row in range(3):
        y = GROUND - 23 - row * 47
        for col in (-1, 0, 1):
            rotated_box(img, 1150 + col * 48, y, 46, 46, 0, "crate")
    # Placement ghost for the next part.
    ghost = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(ghost)
    gd.rectangle([350, 250, 396, 296], fill=(201, 141, 75, 130), outline=(255, 255, 255, 200), width=2)
    img.paste(ghost, (0, 0), ghost)
    d = ImageDraw.Draw(img)
    hud(d, "Place part", "Motor wheel", "Vehicle Course", 16, 4, 18, 0,
        "Click to place - Q/E rotate - A/D drive motors - Space pause - Z slow-mo - F forces")
    save(img, "2-build.jpg")

def scene_challenge():
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    backdrop(d, img)
    # Goal zone.
    zone = (1000, GROUND - 180, 1170, GROUND)
    d.rectangle(zone, fill="#f7e39a", outline="#ffd75e", width=3)
    d.text((1085, GROUND - 158), "ORB GOAL", fill="#5c4a12", font=font(15, True), anchor="mm")
    rotated_box(img, 420, GROUND - 70, 170, 16, -0.35, "wood")
    rotated_box(img, 700, GROUND - 160, 190, 22, 0.12, "steel")
    rotated_box(img, 700, GROUND - 20, 64, 40, 0, "stone")
    rotated_box(img, 712, GROUND - 46, 150, 18, 0.14, "wood")
    circle(img, 980, GROUND - 240, 26, "balloon")
    d.line([(980, GROUND - 214), (980, GROUND - 198)], fill="#b84f82", width=2)
    circle(img, 560, GROUND - 205, 20, "orb", orb=True)
    circle(img, 330, GROUND - 160, 24, "rubber")
    arrow(d, 560, GROUND - 205, 0.15, 62)
    arrow(d, 330, GROUND - 160, 0.5, 40)
    arrow(d, 980, GROUND - 240, -1.2, 34)
    hud(d, "Place part", "Golden orb", "Orb Delivery", 8, 3, 21, 0,
        "Get the golden orb into the zone - build ramps, seesaws and springs to carry it there")
    save(img, "3-challenge.jpg")

def scene_chaos():
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    backdrop(d, img)
    for i in range(9):
        x = 420 + (i % 3) * 50
        y = GROUND - 23 - (i // 3) * 48
        ang = 0.35 if i == 8 else (0.15 if i == 5 else 0)
        rotated_box(img, x, y, 46, 46, ang, "crate")
    rotated_box(img, 610, GROUND - 27, 40, 54, 0, "barrel")
    # Explosion burst where the first barrel went off.
    ex, ey = 560, GROUND - 60
    for i in range(30):
        a = i / 30 * math.pi * 2
        r = 26 + (i % 6) * 13
        px, py = ex + math.cos(a) * r, ey + math.sin(a) * r * 0.7
        d.ellipse([px - 4, py - 4, px + 4, py + 4], fill="#ffd75e" if i % 3 == 0 else "#ff8a5c")
    d.ellipse([ex - 26, ey - 20, ex + 26, ey + 20], fill="#fff3b0")
    import random
    rng = random.Random(42)
    for i in range(12):
        x = 300 + rng.random() * 700
        y = 130 + rng.random() * 170
        if i % 3 == 0:
            circle(img, x, y, 26, "balloon")
        else:
            circle(img, x, y, 24, "rubber")
    rotated_box(img, 820, 200, 64, 40, 0, "stone")
    spring(d, 820, 220, 826, 300)
    rotated_box(img, 828, 322, 64, 40, 0.1, "stone")
    hud(d, "Grab / drag", "Boom barrel", "Empty Yard", 24, 14, 16, 75,
        "Hold a part and throw it - release to let go - barrels explode on hard impacts")
    save(img, "4-chaos.jpg")

if __name__ == "__main__":
    scene_cover()
    scene_build()
    scene_challenge()
    scene_chaos()
