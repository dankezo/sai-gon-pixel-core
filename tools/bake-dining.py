"""Render the ten first-person food scenes from the two original illustration sheets.

Run with Python, Pillow, numpy, opencv-python and FFmpeg on PATH.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import math
import subprocess
import tempfile
import wave

import cv2
import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "tools/dining-source"
DEST = ROOT / "public/art/dining"
WIDTH, HEIGHT, FPS = 480, 270, 24
DURATION = 5.75
# Index in the hand sheet, focal point on the table and utensil tip on the hand.
GESTURES = [
    (2, .45, .62, .19, .18), (3, .49, .50, .25, .20),
    (1, .53, .64, .10, .10), (1, .46, .39, .10, .10),
    (0, .49, .65, .01, .015), (4, .48, .63, .10, .11),
    (0, .48, .64, .01, .015), (0, .48, .64, .01, .015),
    (0, .53, .68, .01, .015), (5, .48, .61, .13, .18),
]
NEAREST = Image.Resampling.NEAREST


def scene_plate(i):
    sheet = Image.open(SOURCE / "plates.webp").convert("RGB")
    col, row = i % 2, i // 2
    left, top = round(col * sheet.width / 2), round(row * sheet.height / 5)
    right, bottom = round((col + 1) * sheet.width / 2), round((row + 1) * sheet.height / 5)
    # Trim the divider and preserve the plate's perspective.
    tile = sheet.crop((left + 2, top + 2, right - 2, bottom - 2))
    crop_height = round(tile.width * HEIGHT / WIDTH)
    trim = max(0, tile.height - crop_height)
    return tile.crop((0, trim // 2, tile.width, tile.height - (trim - trim // 2))).resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def hand_sprite(i):
    sheet = Image.open(SOURCE / "hands.webp").convert("RGBA")
    boundaries = [0, 479, 990, sheet.height]
    col, row = i % 2, i // 2
    tile = sheet.crop((col * 512, boundaries[row], (col + 1) * 512, boundaries[row + 1]))
    alpha = np.array(tile.getchannel("A"))
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 70).astype(np.uint8))
    if count < 2:
        raise RuntimeError("Missing hand silhouette")
    mask = (labels == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8) * 255
    tile.putalpha(Image.fromarray(mask))
    return tile.crop(tile.getbbox())


def ease(a, b, t):
    v = max(0, min(1, (t - a) / (b - a)))
    return v * v * (3 - 2 * v)


def foley(i, path):
    sr = 24000
    t = np.arange(round(DURATION * sr)) / sr
    rng = np.random.default_rng(306 + i)
    white = rng.normal(0, 1, len(t))
    air = np.convolve(white, np.ones(24) / 24, mode="same")
    sound = .014 * air + .004 * np.sin(2 * np.pi * 66 * t + np.sin(t * 2))
    def ring(start, hz, decay, volume):
        d = np.maximum(0, t - start)
        return volume * (t >= start) * np.exp(-d * decay) * (np.sin(2 * np.pi * hz * d) + .36 * np.sin(2 * np.pi * hz * 2.79 * d))
    for j, start in enumerate([1.42, 1.53, 3.75]):
        sound += ring(start, (1710 if i in [1, 3] else 1220) + 79 * j, 23 + j * 9, .045 if i not in [0, 5, 9] else .012)
    bite = np.maximum(0, 1 - abs(t - 3.9) / .35)
    if i in [0, 5, 9]:
        sound += .085 * white * (np.sin(t * 79) ** 10) * bite
    else:
        sound += .07 * air * bite * (.5 + .5 * np.sin(t * 29))
    sound *= np.minimum(1, np.minimum(t * 5, (DURATION - t) * 4))
    with wave.open(str(path), "wb") as out:
        out.setparams((1, 2, sr, 0, "NONE", "not compressed"))
        out.writeframes(np.clip(sound * 32760, -32767, 32767).astype("<i2").tobytes())


def lift_morsel(canvas, i, x, y, lifted, scale, t):
    if i not in [2, 3, 4, 6, 7, 8] or lifted <= .02:
        return
    draw = ImageDraw.Draw(canvas)
    def point(a, b):
        return (round(x + scale * a), round(y + scale * b))
    def polygon(coords, fill):
        draw.polygon([point(*v) for v in coords], fill=fill)
    if i in [4, 6, 7]:
        # The hanging strands lengthen as they clear the bowl then swing on the lift.
        depth = (.5 + lifted * .5) * (18 if i == 4 else 25)
        for j in range(5):
            curve = [point(j - 2 + math.sin(k * .5 + t * 5 + j * .6) * 1.65, 2 + k * depth / 9) for k in range(10)]
            draw.line(curve, fill="#663c2a", width=max(1, round(scale * 2)))
            draw.line([(a, b - 1) for a, b in curve], fill=["#ffe1a0", "#fff3c7", "#e6c789"][j % 3], width=1)
        polygon([(-4, 2), (-5, -3), (1, -5), (6, -2), (4, 3)], "#a64f39" if i != 6 else "#de6c46")
        polygon([(-2, -3), (2, -4), (5, -2), (1, -1)], "#efac88")
    elif i == 2:
        polygon([(-6, -2), (-5, -6), (2, -8), (8, -6), (10, -2), (4, 1)], "#ffe8a4")
        polygon([(-1, -5), (0, -8), (5, -9), (9, -5), (6, -3)], "#9d5033")
    elif i == 3:
        for j, color in enumerate(["#8ec856", "#e6b830", "#943e40", "#faf1c6"]):
            polygon([(j * 3 - 6, -4), (j * 3 - 5, -8), (j * 3 - 1, -7), (j * 3, -3)], color)
    else:
        polygon([(-6, 2), (-4, -3), (1, -5), (6, -2), (5, 4), (1, 7), (-2, 5)], "#70412e")
        polygon([(-3, 1), (0, -2), (4, -1), (3, 3), (0, 4)], "#ebad5d")


def render(i):
    plate = scene_plate(i)
    hand, fx, fy, tipx, tipy = GESTURES[i]
    sprite = hand_sprite(hand)
    name = f"food-{i // 2}-{i % 2}"
    # A clean table under the moving coffee glass prevents a duplicated drink.
    coffee_cleared = None
    if i == 1:
        mask = np.zeros((HEIGHT, WIDTH), np.uint8)
        hull = np.array([(170, 52), (221, 49), (285, 51), (293, 57), (292, 84),
                         (280, 207), (280, 245), (278, 270), (181, 270),
                         (181, 240), (178, 173), (171, 107)])
        cv2.fillPoly(mask, [hull], 255)
        # Borrow pavement and stainless steel from the same horizontal plane.
        # The rim, foot and reflection all leave the table when the cup lifts.
        original = np.array(plate)
        rows, cols = np.indices((HEIGHT, WIDTH))
        donor_x = np.where(rows < 153, 471 - (cols - 170), cols + 116)
        clean = original[rows, np.clip(donor_x, 0, WIDTH - 1)]
        feather = cv2.GaussianBlur(mask, (5, 5), .7).astype(float)[:, :, None] / 255
        coffee_cleared = Image.fromarray((clean * feather + original * (1-feather)).astype(np.uint8))
    with tempfile.TemporaryDirectory() as tmp:
        audio = Path(tmp) / "foley.wav"
        foley(i, audio)
        cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "pipe:0", "-i", str(audio), "-vf", "scale=768:432:flags=neighbor", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-threads", "2", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", "-shortest", str(DEST / (name + ".mp4"))]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(round(DURATION * FPS)):
            t = f / FPS
            enter = ease(.38, 1.55, t)
            lift = ease(1.73, 3.72, t)
            lower = ease(4.1, 5.12, t)
            exit_stage = ease(4.65, 5.45, t)
            frame = plate.copy()
            if coffee_cleared:
                frame = Image.blend(frame, coffee_cleared, ease(1.32, 1.56, t) * (1 - ease(4.86, 5.14, t)))
            draw = ImageDraw.Draw(frame)
            if i in [2, 4, 6, 7, 8]:
                for j in range(2):
                    phase = (t * .67 + j * .51) % 1
                    pos = [(round(WIDTH * fx + j * 11 - 9 + math.sin(phase * 4 + k * .65) * 2), round(HEIGHT * fy - 16 - phase * 14 - k * 2)) for k in range(4)]
                    draw.line(pos, fill="#d6c3a1", width=1)
            if enter > 0 and exit_stage < 1:
                tilt = math.sin(ease(1.12, 1.9, t) * math.pi) * 2
                approach = lift * (1 - lower)
                scale = .49 + .30 * approach
                if i in [0, 1, 5, 9]:
                    scale += .055
                sw, sh = round(sprite.width * scale), round(sprite.height * scale)
                tx = WIDTH * fx + (1 - enter + exit_stage) * 335 - approach * (58 if i == 1 else 75)
                ty = HEIGHT * fy + (1 - enter + exit_stage) * 125 + approach * 165 + tilt
                small = sprite.resize((sw, sh), Image.Resampling.NEAREST)
                frame.paste(small, (round(tx - sw * tipx), round(ty - sh * tipy)), small)
                lift_morsel(frame, i, tx + 3, ty + 4, ease(1.61, 2.15, t) * (1 - lower), 1 + approach, t)
            # Subtle forward nod follows the bite, then the camera settles.
            push = ease(.2, 2.9, t) * (1 - ease(4.25, 5.55, t))
            dx, dy = round(push * 9), round(push * 5)
            if dx or dy:
                frame = frame.crop((dx, dy * 2, WIDTH - dx, HEIGHT)).resize((WIDTH, HEIGHT), NEAREST)
            proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("FFmpeg failed for " + name)
    return name


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for file in pool.map(render, range(10)):
            print(file, flush=True)
