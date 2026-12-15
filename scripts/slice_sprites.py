#!/usr/bin/env python3
"""Slice Higgsfield 4x4 sprite sheets into aligned, keyed-out atlases.

Usage:
  python scripts/slice_sprites.py            # process every sheet in assets/raw/characters
  python scripts/slice_sprites.py knight_attack_sheet.png [...]

Each sheet is split into a 4x4 grid, the solid gray background is keyed out
(alpha ramp by colour distance to the sampled corner colour), every frame is
trimmed, then re-placed on a uniform 512x512 cell: centred horizontally,
feet (lowest drawn pixel) on one shared ground line. Output goes to
public/assets/characters/<id>/<anim>_atlas.webp + <anim>_atlas.json
(TexturePacker JSON hash, PixiJS Spritesheet compatible), plus a 480px
portrait crop of frame 0 for UI cards.
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW_CHARS = ROOT / "assets" / "raw" / "characters"
RAW_ENV = ROOT / "assets" / "raw" / "environment"
OUT_CHARS = ROOT / "public" / "assets" / "characters"
OUT_ENV = ROOT / "public" / "assets" / "environment"
OUT_UI = ROOT / "public" / "assets" / "ui"

COLS, ROWS = 4, 4
CELL = 512
GROUND_Y = 478          # shared ground line inside each output cell
TARGET_H = 452          # character height inside the cell
MAX_W = 486

# fighter id -> (idle sheet, attack sheet)
FIGHTERS = {
    "knight": ("knight_idle_sheet.png", "knight_attack_sheet.png"),
    "arcanist": ("arcanist_idle_sheet.png", "arcanist_attack_sheet.png"),
    "scout": ("scout_idle_sheet.png", "scout_attack_sheet.png"),
    "cleric": ("cleric_idle_sheet.png", "cleric_attack_sheet.png"),
    "warden": ("warden_idle_sheet.png", "warden_attack_sheet.png"),
}


def sample_bg(img: Image.Image) -> tuple[int, int, int]:
    """Median colour of the four corners = background colour."""
    small = img.convert("RGB").resize((64, 64))
    px = small.load()
    corners = []
    for x, y in [(2, 2), (61, 2), (2, 61), (61, 61)]:
        corners += [px[x, y]]
    corners.sort()
    return corners[len(corners) // 2]


def key_out(img: Image.Image, bg) -> Image.Image:
    """Turn pixels close to bg fully transparent, ramp alpha in between."""
    img = img.convert("RGBA")
    data = img.load()
    w, h = img.size
    br, bgr, bb = bg
    lo, hi = 20.0, 58.0  # colour-distance ramp
    for y in range(h):
        for x in range(w):
            r, g, b, a = data[x, y]
            d = math.sqrt((r - br) ** 2 + (g - bgr) ** 2 + (b - bb) ** 2)
            if d <= lo:
                data[x, y] = (r, g, b, 0)
            elif d < hi:
                data[x, y] = (r, g, b, int(255 * (d - lo) / (hi - lo)))
    # erode alpha edges by 1px to kill the light fringe
    alpha = img.getchannel("A").filter(ImageFilter.MinFilter(3))
    img.putalpha(alpha)
    return img


def slice_sheet(path: Path, out_dir: Path, prefix: str) -> dict:
    img = Image.open(path).convert("RGB")
    bg = sample_bg(img)
    keyed = key_out(img, bg)
    w, h = img.size
    cw, ch = w // COLS, h // ROWS
    margin = int(min(cw, ch) * 0.03)  # drop spill fragments at cell borders

    atlas = Image.new("RGBA", (CELL * COLS, CELL * ROWS), (0, 0, 0, 0))
    frames = {}
    first_frame = None
    for row in range(ROWS):
        for col in range(COLS):
            i = row * COLS + col
            box = (col * cw + margin, row * ch + margin,
                   (col + 1) * cw - margin, (row + 1) * ch - margin)
            cell = keyed.crop(box)
            bbox = cell.getchannel("A").getbbox()
            if bbox is None:  # empty frame guard
                bbox = (0, 0, cell.size[0], cell.size[1])
            char = cell.crop(bbox)
            scale = min(TARGET_H / char.size[1], MAX_W / char.size[0])
            nw, nh = max(1, round(char.size[0] * scale)), max(1, round(char.size[1] * scale))
            char = char.resize((nw, nh), Image.LANCZOS)
            x = col * CELL + (CELL - nw) // 2
            y = row * CELL + (GROUND_Y - nh)
            atlas.paste(char, (x, y), char)
            name = f"{prefix}_{i:02d}"
            frames[name] = {
                "frame": {"x": x, "y": y, "w": nw, "h": nh},
                "rotated": False, "trimmed": False, "spriteSourceSize": {"x": 0, "y": 0, "w": nw, "h": nh},
                "sourceSize": {"w": nw, "h": nh},
            }
            if i == 0:
                first_frame = char.copy()
    out_dir.mkdir(parents=True, exist_ok=True)
    atlas_path = out_dir / f"{prefix}_atlas.webp"
    atlas.save(atlas_path, lossless=True)
    meta = {
        "frames": frames,
        "meta": {
            "app": "slice_sprites.py",
            "image": atlas_path.name,
            "format": "RGBA8888",
            "size": {"w": CELL * COLS, "h": CELL * ROWS},
            "scale": "1",
            "grid": {"cols": COLS, "rows": ROWS, "cell": CELL, "groundY": GROUND_Y},
        },
    }
    (out_dir / f"{prefix}_atlas.json").write_text(json.dumps(meta, indent=2))
    if first_frame is not None:
        portrait = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
        portrait.paste(first_frame, ((512 - first_frame.size[0]) // 2, GROUND_Y - first_frame.size[1]), first_frame)
        portrait.save(out_dir / f"{prefix}_portrait.webp", lossless=True)
    print(f"{path.name}: bg={bg} -> {atlas_path.relative_to(ROOT)}")
    return meta


def keyed_single(path: Path, out_path: Path, size=512) -> None:
    img = Image.open(path).convert("RGB")
    keyed = key_out(img, sample_bg(img))
    bbox = keyed.getchannel("A").getbbox()
    char = keyed.crop(bbox) if bbox else keyed
    scale = size * 0.9 / max(char.size)
    char = char.resize((round(char.size[0] * scale), round(char.size[1] * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(char, ((size - char.size[0]) // 2, (size - char.size[1]) // 2), char)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, lossless=True)
    print(f"{path.name} -> {out_path.relative_to(ROOT)}")


def process_background() -> None:
    src = RAW_ENV / "bg_cave_cathedral.png"
    if not src.exists():
        print("background missing, skipping"); return
    img = Image.open(src).convert("RGB")
    img.thumbnail((1920, 1920), Image.LANCZOS)
    OUT_ENV.mkdir(parents=True, exist_ok=True)
    out = OUT_ENV / "cave_cathedral.webp"
    img.save(out, quality=84, method=6)
    print(f"bg -> {out.relative_to(ROOT)} {img.size}")


def process_stone() -> None:
    src = RAW_ENV / "stone_texture.png"
    if not src.exists():
        print("stone texture missing, skipping"); return
    img = Image.open(src).convert("RGB").resize((1024, 1024), Image.LANCZOS)
    OUT_ENV.mkdir(parents=True, exist_ok=True)
    out = OUT_ENV / "stone_texture.webp"
    img.save(out, quality=82, method=6)
    print(f"stone -> {out.relative_to(ROOT)}")


def main() -> None:
    only = set(sys.argv[1:])
    for fid, (idle, attack) in FIGHTERS.items():
        for anim, fname in (("idle", idle), ("attack", attack)):
            if only and fname not in only:
                continue
            src = RAW_CHARS / fname
            if not src.exists():
                print(f"MISSING {src}"); continue
            slice_sheet(src, OUT_CHARS / fid, f"{fid}_{anim}")
    process_background()
    process_stone()
    emblem = RAW_ENV / "emblem.png"
    if emblem.exists() or (only and "emblem.png" in only):
        keyed_single(emblem, OUT_UI / "emblem.webp")
    elif emblem.exists():
        keyed_single(emblem, OUT_UI / "emblem.webp")


if __name__ == "__main__":
    main()
