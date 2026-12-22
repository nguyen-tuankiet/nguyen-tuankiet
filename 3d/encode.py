"""Turns rendered frames into animated WebP files (or a contact sheet for previews)."""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
frames_dir, assets = os.path.join(here, "frames"), os.path.join(here, "..", "assets")

# Busy, full-frame motion hides compression, so those clips use a lower quality.
QUALITY = {"bags1": 52, "bags2": 52, "hero": 84, "pass": 60, "city": 66, "xray": 66}

def load(scene):
    durations = json.load(open(os.path.join(frames_dir, scene + ".json")))
    return [Image.open(os.path.join(frames_dir, f"{scene}-{i:04d}.png")).convert("RGBA") for i in range(len(durations))], durations

def webp(scene):
    images, durations = load(scene)
    path = os.path.join(assets, scene + ".webp")
    images[0].save(path, save_all=True, append_images=images[1:], duration=durations, loop=0, quality=QUALITY.get(scene, 70), alpha_quality=80, method=3, minimize_size=False, kmax=30)
    return f"{scene}.webp {images[0].size} {len(images)} frames {sum(durations)/1000:.1f}s {os.path.getsize(path)/1024:.0f} KB"

def sheet(scene):
    images, _ = load(scene)
    w, h = images[0].size
    page = Image.new("RGB", (w, h * len(images)), "#8a8f98")
    for i, im in enumerate(images): page.paste(im, (0, i * h), im)
    path = os.path.join(frames_dir, scene + "-sheet.png"); page.save(path)
    return os.path.basename(path)

# Two at a time: long clips hold every frame in memory.
with ThreadPoolExecutor(2) as pool:
    for line in pool.map(webp if sys.argv[1] == "webp" else sheet, sys.argv[2:]): print(line)
