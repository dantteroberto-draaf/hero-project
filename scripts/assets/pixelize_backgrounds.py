#!/usr/bin/env python3
"""
Pixeliza os 6 cenários (`public/scenes/*.png`) e 6 mapas regionais (`public/regions/*.png`)
para estética 16-bit (320×180 -> paleta adaptativa de 48 cores sem dither -> upscale 4× NEAREST 1280×720).
Salva backup dos originais fora do repositório em scratch/bg_originals/.
"""
from pathlib import Path
import shutil
from PIL import Image, ImageEnhance

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKUP_ROOT = Path(
    "/home/dantteroberto/.gemini/antigravity/brain/22458ebf-5a5f-4eb0-83a3-ff6dbe104864/scratch/bg_originals"
)

TARGET_DIRS = [
    ("scenes", REPO_ROOT / "apps/mobile-web/public/scenes"),
    ("regions", REPO_ROOT / "apps/mobile-web/public/regions"),
]

BASE_W, BASE_H = 320, 180
OUT_W, OUT_H = 1280, 720
PALETTE_COLORS = 48


def pixelize_image(src_path: Path, dst_path: Path) -> None:
    with Image.open(src_path) as im:
        rgb = im.convert("RGB")
        # Downscale suave para resolução base 16-bit 320×180
        small = rgb.resize((BASE_W, BASE_H), Image.Resampling.LANCZOS)
        # Realça levemente saturação e contraste para cores vivas de SNES/GBA
        small = ImageEnhance.Color(small).enhance(1.18)
        small = ImageEnhance.Contrast(small).enhance(1.08)
        # Quantiza para clusters limpos de 48 cores sem ruído granulado
        quantized = small.quantize(colors=PALETTE_COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        # Upscale exato 4× com pixels quadrados nítidos
        pixel_art = quantized.convert("RGB").resize((OUT_W, OUT_H), Image.Resampling.NEAREST)
        pixel_art.save(dst_path, format="PNG", optimize=True)


def main() -> None:
    count = 0
    for group_name, folder in TARGET_DIRS:
        if not folder.exists():
            print(f"[SKIP] Pasta ausente: {folder}")
            continue
        backup_dir = BACKUP_ROOT / group_name
        backup_dir.mkdir(parents=True, exist_ok=True)
        for png in sorted(folder.glob("*.png")):
            backup_file = backup_dir / png.name
            if not backup_file.exists():
                shutil.copy2(png, backup_file)
            pixelize_image(backup_file, png)
            size_kb = png.stat().st_size / 1024
            print(f"[OK] {group_name}/{png.name} -> {OUT_W}x{OUT_H} pixel art ({size_kb:.1f} KB)")
            count += 1
    print(f"\nConcluído! {count} cenários/mapas pixelizados com backup em {BACKUP_ROOT}")


if __name__ == "__main__":
    main()
