#!/usr/bin/env python3
"""Slice comic-book sprite sheets into trimmed transparent RGBA PNGs.

Uses only Python standard library + Pillow (PIL).
Removes background via border BFS flood-fill (preserving internal whites such as
eyes, white tank tops, socks, and ice-cream tub armor), applies gentle 1px edge
de-fringe, trims to non-transparent bounds, optionally pads to a square canvas,
and registers outputs into generated-manifest.json.
"""

from __future__ import annotations

import argparse
from collections import deque
import json
import math
from pathlib import Path
import sys
from typing import Dict, List, Optional, Tuple

from PIL import Image

RGB = Tuple[int, int, int]
RGBA = Tuple[int, int, int, int]


def rgb_dist(a: RGB, b: RGB) -> float:
    return math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)


def is_chroma_green(rgb: RGB, min_g: int = 130, min_diff: int = 38) -> bool:
    r, g, b = rgb
    return g >= min_g and (g - max(r, b)) >= min_diff


def sample_corner_color(img: Image.Image) -> RGB:
    rgb = img.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    samples_r: List[int] = []
    samples_g: List[int] = []
    samples_b: List[int] = []
    patch = max(1, min(4, w // 8, h // 8))
    corners = [
        (0, 0),
        (max(0, w - patch), 0),
        (0, max(0, h - patch)),
        (max(0, w - patch), max(0, h - patch)),
    ]
    for cx, cy in corners:
        for y in range(cy, min(h, cy + patch)):
            for x in range(cx, min(w, cx + patch)):
                r, g, b = px[x, y]
                samples_r.append(r)
                samples_g.append(g)
                samples_b.append(b)
    samples_r.sort()
    samples_g.sort()
    samples_b.sort()
    mid = len(samples_r) // 2
    return (samples_r[mid], samples_g[mid], samples_b[mid])


def remove_background(
    cell: Image.Image,
    bg_mode: str = "auto",
    tolerance: int = 38,
) -> Image.Image:
    rgba = cell.convert("RGBA")
    w, h = rgba.size
    if w == 0 or h == 0:
        return rgba

    px = rgba.load()
    mode = bg_mode
    bg_color = (255, 255, 255)

    if mode == "auto":
        corner = sample_corner_color(rgba)
        if is_chroma_green(corner):
            mode = "chroma-green"
            bg_color = corner
        else:
            mode = "flood-corner"
            bg_color = corner
    elif mode == "flood-corner":
        bg_color = sample_corner_color(rgba)
    elif mode == "flood-white":
        bg_color = (255, 255, 255)
    elif mode == "chroma-green":
        bg_color = sample_corner_color(rgba)

    def matches_bg(rgb: RGB, alpha: int) -> bool:
        if alpha <= 8:
            return True
        if mode == "chroma-green":
            return is_chroma_green(rgb) or rgb_dist(rgb, bg_color) <= tolerance
        return rgb_dist(rgb, bg_color) <= tolerance

    visited = bytearray(w * h)
    removed = bytearray(w * h)
    queue: deque[Tuple[int, int]] = deque()

    def try_seed(x: int, y: int) -> None:
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = px[x, y]
        if matches_bg((r, g, b), a):
            visited[idx] = 1
            queue.append((x, y))

    # Seed from all 4 outer edges only — preserves internal whites & details.
    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)

    while queue:
        x, y = queue.popleft()
        idx = y * w + x
        removed[idx] = 1
        r, g, b, _ = px[x, y]
        px[x, y] = (r, g, b, 0)

        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    nr, ng, nb, na = px[nx, ny]
                    if matches_bg((nr, ng, nb), na):
                        visited[nidx] = 1
                        queue.append((nx, ny))

    # 1px edge de-fringe to soften halos against dark comic UI backdrops.
    defringe_outer = tolerance * 1.8
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if removed[idx]:
                continue
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            touches_removed = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and removed[ny * w + nx]:
                    touches_removed = True
                    break
            if not touches_removed:
                continue

            if mode == "chroma-green":
                # Despill green bleed along foreground silhouette edge.
                max_rb = max(r, b)
                if g > max_rb:
                    g = max_rb
                px[x, y] = (r, g, b, min(a, 220) if is_chroma_green((r, g, b), 110, 22) else a)
            else:
                dist = rgb_dist((r, g, b), bg_color)
                if dist < defringe_outer:
                    factor = max(0.0, min(1.0, (dist - tolerance * 0.5) / max(1.0, defringe_outer - tolerance * 0.5)))
                    new_alpha = int(a * factor)
                    px[x, y] = (r, g, b, new_alpha)

    return rgba


def trim_and_format(
    img: Image.Image,
    pad: int = 8,
    square: bool = False,
    max_size: int = 512,
) -> Image.Image:
    alpha = img.getchannel("A")
    # Threshold alpha > 12 to ignore stray nearly-invisible specks.
    mask = alpha.point(lambda v: 255 if v > 12 else 0)
    bbox = mask.getbbox()
    if bbox is None:
        return Image.new("RGBA", (max(1, pad * 2), max(1, pad * 2)), (0, 0, 0, 0))

    cropped = img.crop(bbox)
    cw, ch = cropped.size

    if square:
        side = max(cw, ch) + pad * 2
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(cropped, ((side - cw) // 2, (side - ch) // 2), cropped)
        result = canvas
    else:
        canvas = Image.new("RGBA", (cw + pad * 2, ch + pad * 2), (0, 0, 0, 0))
        canvas.paste(cropped, (pad, pad), cropped)
        result = canvas

    if max_size > 0 and max(result.size) > max_size:
        result.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)

    return result


def parse_grid(grid_str: str) -> Tuple[int, int]:
    parts = grid_str.lower().split("x")
    if len(parts) != 2:
        raise ValueError(f"Invalid --grid value '{grid_str}', expected '<cols>x<rows>'")
    cols, rows = int(parts[0]), int(parts[1])
    if cols <= 0 or rows <= 0:
        raise ValueError("Grid dimensions must be positive integers")
    return cols, rows


def slice_cells(
    sheet: Image.Image,
    grid: Optional[str],
    names: Optional[str],
    rects_json: Optional[str],
    single: Optional[str],
    margin_pct: float,
) -> List[Tuple[str, Image.Image]]:
    w, h = sheet.size
    cells: List[Tuple[str, Image.Image]] = []

    if single:
        cells.append((single.strip(), sheet.copy()))
        return cells

    if rects_json:
        raw = json.loads(Path(rects_json).read_text(encoding="utf-8"))
        if not isinstance(raw, dict):
            raise ValueError("--rects JSON must map sprite name -> [x0, y0, x1, y1] (0..1)")
        for name, coords in raw.items():
            if not isinstance(coords, list) or len(coords) != 4:
                raise ValueError(f"Invalid rect for '{name}': expected 4 floats [x0, y0, x1, y1]")
            x0, y0, x1, y1 = coords
            box = (
                max(0, int(round(x0 * w))),
                max(0, int(round(y0 * h))),
                min(w, int(round(x1 * w))),
                min(h, int(round(y1 * h))),
            )
            cells.append((name, sheet.crop(box)))
        return cells

    if not grid or not names:
        raise ValueError("Provide either --single, --rects, or both --grid and --names")

    cols, rows = parse_grid(grid)
    name_list = [n.strip() for n in names.split(",") if n.strip()]
    if len(name_list) > cols * rows:
        raise ValueError(f"Too many names ({len(name_list)}) for grid {cols}x{rows} ({cols * rows} cells)")

    cell_w = w / cols
    cell_h = h / rows
    mx = cell_w * max(0.0, min(0.25, margin_pct))
    my = cell_h * max(0.0, min(0.25, margin_pct))

    for idx, name in enumerate(name_list):
        col = idx % cols
        row = idx // cols
        x0 = max(0, int(round(col * cell_w + mx)))
        y0 = max(0, int(round(row * cell_h + my)))
        x1 = min(w, int(round((col + 1) * cell_w - mx)))
        y1 = min(h, int(round((row + 1) * cell_h - my)))
        cells.append((name, sheet.crop((x0, y0, x1, y1))))

    return cells


def update_manifest(
    manifest_path: Path,
    section: str,
    public_prefix: str,
    generated_names: List[str],
    specs_path: Optional[Path],
) -> None:
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    else:
        manifest = {"version": 1, "heroParts": {}, "wearables": {}, "itemIcons": []}

    manifest.setdefault("version", 1)
    manifest.setdefault("heroParts", {})
    manifest.setdefault("wearables", {})
    manifest.setdefault("itemIcons", [])

    specs: Dict[str, object] = {}
    if specs_path and specs_path.exists():
        specs = json.loads(specs_path.read_text(encoding="utf-8"))

    hero_anchors = specs.get("heroPartAnchors", {})
    wearable_anchors = specs.get("wearableAnchors", {})
    if not isinstance(hero_anchors, dict):
        hero_anchors = {}
    if not isinstance(wearable_anchors, dict):
        wearable_anchors = {}

    prefix = public_prefix.rstrip("/")

    sections = set(section.split("+"))
    if "itemIcons" in sections:
        icon_set = set(manifest["itemIcons"])
        for name in generated_names:
            icon_set.add(name)
        manifest["itemIcons"] = sorted(icon_set)

    if "heroParts" in sections:
        target = manifest["heroParts"]
        for name in generated_names:
            src = f"{prefix}/{name}.png"
            existing = target.get(name)
            if isinstance(existing, dict):
                existing["src"] = src
            else:
                default_anchor = dict(hero_anchors.get(name, {"x": -24, "y": -24, "width": 48, "height": 48}))
                default_anchor["src"] = src
                target[name] = default_anchor

    if "wearables" in sections:
        target = manifest["wearables"]
        for name in generated_names:
            src = f"{prefix}/{name}.png"
            existing = target.get(name)
            if isinstance(existing, dict):
                existing["src"] = src
            else:
                default_anchor = dict(wearable_anchors.get(name, {"x": -32, "y": -32, "width": 64, "height": 64}))
                default_anchor["src"] = src
                target[name] = default_anchor

    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Slice sprite sheets into transparent PNGs and update manifest.")
    parser.add_argument("--input", required=True, help="Input sprite sheet image (.jpg/.png)")
    parser.add_argument("--output-dir", required=True, help="Directory to write sliced RGBA PNG files")
    parser.add_argument("--grid", help="Grid dimensions as '<cols>x<rows>', e.g. '3x2'")
    parser.add_argument("--names", help="Comma-separated sprite names matching grid row-major order")
    parser.add_argument("--rects", help="Path to JSON mapping name -> [x0, y0, x1, y1] normalized coords")
    parser.add_argument("--single", help="Treat the full input image as a single named sprite")
    parser.add_argument("--margin-pct", type=float, default=0.02, help="Inner cell crop margin fraction (default: 0.02)")
    parser.add_argument(
        "--bg-mode",
        choices=("auto", "flood-white", "flood-corner", "chroma-green"),
        default="auto",
        help="Background removal strategy (default: auto)",
    )
    parser.add_argument("--tolerance", type=int, default=38, help="RGB distance tolerance for flood-fill (default: 38)")
    parser.add_argument("--pad", type=int, default=8, help="Transparent padding in px after trimming (default: 8)")
    parser.add_argument("--square", action="store_true", help="Center trimmed sprite inside a square canvas")
    parser.add_argument("--max-size", type=int, default=512, help="Max output dimension in px (default: 512)")
    parser.add_argument("--manifest", help="Optional path to generated-manifest.json to update")
    parser.add_argument(
        "--manifest-section",
        choices=("itemIcons", "heroParts", "wearables", "itemIcons+wearables"),
        help="Section(s) of generated-manifest.json to update",
    )
    parser.add_argument("--public-prefix", default="/items", help="Public URL prefix for manifest entries")
    parser.add_argument(
        "--specs",
        default="scripts/assets/sprite_specs.json",
        help="Path to sprite_specs.json for default anchor boxes",
    )
    args = parser.parse_args()

    input_path = Path(args.input)
    if not input_path.exists():
        print(f"ERROR: input file not found: {input_path}", file=sys.stderr)
        return 1

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(input_path) as sheet:
        cells = slice_cells(sheet, args.grid, args.names, args.rects, args.single, args.margin_pct)

    generated: List[str] = []
    for name, cell in cells:
        transparent = remove_background(cell, bg_mode=args.bg_mode, tolerance=args.tolerance)
        formatted = trim_and_format(transparent, pad=args.pad, square=args.square, max_size=args.max_size)
        out_path = output_dir / f"{name}.png"
        formatted.save(out_path, format="PNG", optimize=True)
        generated.append(name)
        print(f"WROTE {out_path} ({formatted.size[0]}x{formatted.size[1]}, mode={formatted.mode})")

    if args.manifest:
        if not args.manifest_section:
            print("ERROR: --manifest-section is required when using --manifest", file=sys.stderr)
            return 1
        manifest_path = Path(args.manifest)
        update_manifest(
            manifest_path=manifest_path,
            section=args.manifest_section,
            public_prefix=args.public_prefix,
            generated_names=generated,
            specs_path=Path(args.specs) if args.specs else None,
        )
        print(f"UPDATED MANIFEST {manifest_path} ({args.manifest_section}, {len(generated)} entries)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
