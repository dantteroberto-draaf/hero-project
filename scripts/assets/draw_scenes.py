#!/usr/bin/env python3
"""
Desenha os 7 cenários em pixel art nativa 640x360 e salva em 1280x720 (cada pixel vira 2x2, o
mesmo tamanho de pixel do herói na tela). Sem foto reduzida: tudo é forma, rampa e dither.

Composição comum: piso a partir de FLOOR, herói pisando em y ~ 295 no centro (x 165-425). O meio
fica mais calmo e menos contrastado; os detalhes moram nas laterais e no alto.

Uso: python3 scripts/assets/draw_scenes.py [nome ...]
"""
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw

W, H, FLOOR = 640, 360, 246
OUT = Path(__file__).resolve().parents[2] / "apps/mobile-web/public/scenes"
INK = (20, 16, 32)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

FONT = {
    "A": "0110100111111001", "B": "1110101011101110", "C": "0111100010000111", "D": "1110100110011110",
    "E": "1111111010001111", "F": "1111111010001000", "G": "0111100010110111", "H": "1001111110011001",
    "I": "1110010001001110", "J": "0011000110010110", "L": "1000100010001111", "M": "1001111111111001",
    "N": "1001110110111001", "O": "0110100110010110", "P": "1110100111101000", "Q": "0110100110110111",
    "R": "1110100111101001", "S": "0111110000111110", "T": "1110010001000100", "U": "1001100110010110",
    "V": "1001100110100100", "X": "1001011001101001", "Z": "1111001001001111", "1": "0100110001001110",
    "0": "0110100110010110", "$": "0111110000111110", "+": "0000010011100100", " ": "0" * 16,
}

# Letra base + pontos do acento, em pixels da fonte
ACUTE = ((2, -2),)
ACCENTS = {
    "Á": ("A", ACUTE), "É": ("E", ACUTE), "Í": ("I", ((1, -2),)), "Ó": ("O", ACUTE),
    "Ã": ("A", ((1, -2), (2, -2))), "Ç": ("C", ((2, 4),)),
}


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


class Ramp:
    """Cinco tons: luz quente em cima, sombra fria embaixo."""

    def __init__(self, base):
        b = rgb(base) if isinstance(base, str) else base
        self.base = b
        self.spec, self.hi = mix(b, (255, 246, 214), 0.6), mix(b, (255, 236, 190), 0.28)
        self.sh, self.dk = mix(b, (38, 24, 74), 0.34), mix(b, (24, 16, 52), 0.62)


class Scene:
    def __init__(self, seed):
        self.im = Image.new("RGB", (W, H), INK)
        self.d = ImageDraw.Draw(self.im)
        self.rnd = random.Random(seed)

    # ---- formas
    def r(self, x, y, w, h, c):
        if w > 0 and h > 0:
            self.d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)

    def p(self, pts, c):
        self.d.polygon([(round(x), round(y)) for x, y in pts], fill=c)

    def e(self, cx, cy, rx, ry, c):
        self.d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)

    def l(self, x0, y0, x1, y1, c, w=1):
        self.d.line([x0, y0, x1, y1], fill=c, width=w)

    def box(self, x, y, w, h, base, outline=True, bevel=2):
        """Bloco com quina iluminada no alto-esquerda e sombra embaixo e à direita."""
        k = base if isinstance(base, Ramp) else Ramp(base)
        if outline:
            self.r(x - 1, y - 1, w + 2, h + 2, INK)
        self.r(x, y, w, h, k.base)
        self.r(x, y, w, min(bevel, h), k.hi)
        self.r(x, y, min(bevel, w), h, k.hi)
        self.r(x + w - bevel, y + 1, bevel, h - 1, k.sh)
        self.r(x + 1, y + h - bevel, w - 1, bevel, k.dk)
        return k

    def ball(self, cx, cy, rx, ry, base):
        k = base if isinstance(base, Ramp) else Ramp(base)
        self.e(cx, cy, rx + 1, ry + 1, INK)
        self.e(cx, cy, rx, ry, k.sh)
        self.e(cx - rx * 0.12, cy - ry * 0.14, rx * 0.84, ry * 0.84, k.base)
        self.e(cx - rx * 0.3, cy - ry * 0.34, rx * 0.42, ry * 0.38, k.hi)
        return k

    def text(self, s, x, y, c, scale=1):
        for ch in s:
            ch, mark = ACCENTS.get(ch, (ch, None))
            if mark:
                for dx, dy in mark:
                    self.r(x + dx * scale, y + dy * scale, scale, scale, c)
            bits = FONT.get(ch, FONT[" "])
            for i, b in enumerate(bits):
                if b == "1":
                    self.r(x + (i % 4) * scale, y + (i // 4) * scale, scale, scale, c)
            x += (4 if ch in "IT1" else 5) * scale

    # ---- luz e gradiente
    def grad(self, x, y, w, h, stops):
        """Degradê vertical em dither ordenado, sem banda lisa nem borrão."""
        px = self.im.load()
        n = len(stops) - 1
        for yy in range(max(0, y), min(H, y + h)):
            t = (yy - y) / max(1, h - 1) * n
            i = min(n - 1, int(t))
            f = t - i
            for xx in range(max(0, x), min(W, x + w)):
                px[xx, yy] = stops[i + 1] if f > (BAYER[yy % 4][xx % 4] + 0.5) / 16 else stops[i]

    def glow(self, cx, cy, rx, ry, c, strength=0.5, rings=4):
        """Halo em degraus, com a borda dos degraus pontilhada."""
        px = self.im.load()
        for yy in range(max(0, int(cy - ry)), min(H, int(cy + ry) + 1)):
            for xx in range(max(0, int(cx - rx)), min(W, int(cx + rx) + 1)):
                d = math.hypot((xx - cx) / rx, (yy - cy) / ry)
                if d >= 1:
                    continue
                v = (1 - d) * rings + (BAYER[yy % 4][xx % 4] / 16 - 0.5) * 0.9
                s = max(0, min(rings, math.floor(v + 0.5))) / rings
                if s > 0:
                    px[xx, yy] = mix(px[xx, yy], c, s * strength)

    def cone(self, x, y, half_top, half_bottom, bottom, c, strength=0.16):
        px = self.im.load()
        for yy in range(y, min(H, bottom)):
            t = (yy - y) / (bottom - y)
            half = half_top + (half_bottom - half_top) * t
            for xx in range(max(0, int(x - half)), min(W, int(x + half) + 1)):
                edge = 1 - abs(xx - x) / half
                if edge > (BAYER[yy % 4][xx % 4] + 0.5) / 16 * 0.35:
                    px[xx, yy] = mix(px[xx, yy], c, strength * (1 - t * 0.5))

    # ---- superfícies
    def floor(self, a, b, tile=46, top=FLOOR, grout=None, planks=False, light=(320, 296), horizon=150):
        """Piso em perspectiva: ladrilho xadrez ou tábuas, com clarão onde o herói pisa."""
        px = self.im.load()
        for y in range(top, H):
            z = 210 / (y - horizon)
            for x in range(W):
                u, v = (x - 320) * z / tile, z * 260 / tile
                iu, iv = math.floor(u), math.floor(v)
                fu, fv = u - iu, v - iv
                if planks:
                    joint = fu < 0.05 or ((iu * 7 + math.floor(v / 2.2)) % 3 == 0 and v % 2.2 < 0.08)
                    c = a if (iu * 5) % 3 else b
                    grain = (math.floor(v * 9) + iu * 3) % 7 == 0
                    c = mix(c, b, 0.5) if grain else c
                else:
                    joint = fu < 0.035 * z * 0.8 + 0.02 or fv < 0.05
                    c = a if (iu + iv) % 2 else b
                if joint and grout:
                    c = grout
                d = math.hypot((x - light[0]) / 210, (y - light[1]) / 58)
                lit = max(0, 1 - d) * 3 + BAYER[y % 4][x % 4] / 16 - 0.5
                c = mix(c, (255, 238, 200), max(0, min(3, math.floor(lit + 0.5))) * 0.075)
                far = 1 - (y - top) / 26
                if far > (BAYER[y % 4][x % 4] + 0.5) / 16:
                    c = mix(c, (24, 16, 52), 0.3)
                px[x, y] = c

    def bricks(self, x, y, w, h, base, mortar, bw=18, bh=8, missing=0.0):
        k = base if isinstance(base, Ramp) else Ramp(base)
        self.r(x, y, w, h, mortar)
        for row in range(h // bh + 1):
            off = (row % 2) * bw // 2
            for col in range(-1, w // bw + 2):
                bx, by = x + col * bw - off, y + row * bh
                x0, x1 = max(x, bx), min(x + w, bx + bw - 1)
                y1 = min(y + h, by + bh - 1)
                if x1 <= x0 or y1 <= by or self.rnd.random() < missing:
                    continue
                c = self.rnd.choice([k.base, k.base, k.base, mix(k.base, k.hi, 0.45), mix(k.base, k.sh, 0.55)])
                self.r(x0, by, x1 - x0, y1 - by, c)
                self.r(x0, by, x1 - x0, 1, mix(c, k.hi, 0.5))
                self.r(x0, y1 - 1, x1 - x0, 1, mix(c, k.dk, 0.4))

    def baseboard(self, c, h=7, y=FLOOR):
        k = Ramp(c)
        self.r(0, y - h, W, h, k.base)
        self.r(0, y - h, W, 1, k.hi)
        self.r(0, y - 1, W, 1, k.dk)

    # ---- objetos
    def lamp(self, x, y, base, reach=0, light="#ffe9a8", power=0.13):
        self.r(x, 0, 1, y, INK)
        k = Ramp(base)
        if reach:
            self.cone(x, y + 9, 10, 74, reach, rgb(light), power)
        self.p([(x - 5, y), (x + 5, y), (x + 14, y + 9), (x - 14, y + 9)], INK)
        self.p([(x - 4, y + 1), (x + 4, y + 1), (x + 12, y + 8), (x - 12, y + 8)], k.base)
        self.l(x - 4, y + 1, x - 11, y + 8, k.hi, 2)
        self.e(x, y + 10, 4, 3, rgb("#fffbe0"))
        self.glow(x, y + 11, 24, 18, rgb(light), 0.55)

    def plant(self, x, y, s=1.0, pot="#b8562f", leaf="#3f9b46"):
        k = Ramp(leaf)
        for i in range(11):
            a = math.pi * (0.08 + 0.84 * i / 10)
            n = (26 + (i * 7) % 12) * s
            tx, ty = x + math.cos(a) * n, y - 12 * s - math.sin(a) * n
            mx, my = x + math.cos(a) * n * 0.5, y - 14 * s - math.sin(a) * n * 0.7
            c = [k.sh, k.base, k.hi][i % 3]
            self.p([(x - 2, y - 10 * s), (mx - 4 * s, my), (tx, ty), (mx + 4 * s, my + 3), (x + 2, y - 10 * s)], c)
        q = Ramp(pot)
        self.p([(x - 11 * s, y - 14 * s), (x + 11 * s, y - 14 * s), (x + 8 * s, y), (x - 8 * s, y)], INK)
        self.p([(x - 10 * s, y - 13 * s), (x + 9 * s, y - 13 * s), (x + 7 * s, y - 1), (x - 7 * s, y - 1)], q.base)
        self.r(int(x - 11 * s), int(y - 15 * s), int(22 * s), 4, q.hi)
        self.r(int(x + 3 * s), int(y - 11 * s), int(4 * s), int(10 * s), q.sh)

    def tyre(self, x, y, rx=17, ry=6, n=3):
        for i in range(n):
            yy = y - i * 9
            self.e(x, yy, rx + 1, ry + 5, INK)
            self.e(x, yy, rx, ry + 4, rgb("#3a3b4e"))
            self.r(x - rx, yy - 4, rx * 2, 1, rgb("#565970"))
            for k in range(-rx + 3, rx - 2, 5):
                self.r(x + k, yy + 1, 2, 4, rgb("#26273a"))
        top = y - (n - 1) * 9 - 3
        self.e(x, top, rx, ry, rgb("#4a4c63"))
        self.e(x, top, rx - 6, ry - 3, INK)

    def shelf_row(self, x, y, w, items, height=22):
        """Fileira de produtos numa prateleira: latas, garrafas, caixas e potes variados."""
        cx = x + 2
        while cx < x + w - 8:
            kind, c = self.rnd.choice(["lata", "garrafa", "caixa", "pote", "caixa"]), self.rnd.choice(items)
            k = Ramp(c)
            if kind == "lata":
                ww, hh = 8, 11
                self.box(cx, y - hh, ww, hh, k, bevel=1)
                self.r(cx, y - 8, ww, 4, k.spec)
            elif kind == "garrafa":
                ww, hh = 6, 17
                self.box(cx, y - 11, ww, 11, k, bevel=1)
                self.r(cx + 2, y - hh, 2, 6, k.hi)
                self.r(cx, y - 7, ww, 3, rgb("#fff3d1"))
            elif kind == "pote":
                ww, hh = 10, 12
                self.box(cx, y - 10, ww, 10, k, bevel=1)
                self.r(cx, y - 12, ww, 3, rgb("#d8dfea"))
            else:
                ww, hh = self.rnd.randint(9, 15), self.rnd.randint(12, min(19, height))
                self.box(cx, y - hh, ww, hh, k, bevel=1)
                self.r(cx + 2, y - hh + 4, ww - 4, 3, k.spec)
            cx += ww + self.rnd.randint(1, 4)

    def sign(self, s, x, y, bg, fg, scale=2, pad=5):
        w = sum((4 if ch in "IT1" else 5) * scale for ch in s) - scale + pad * 2
        k = self.box(x - w // 2, y, w, 4 * scale + pad * 2, bg)
        self.text(s, x - w // 2 + pad + 1, y + pad + 1, k.dk, scale)
        self.text(s, x - w // 2 + pad, y + pad, rgb(fg), scale)

    def skyline(self, base_y, color, seed, lo, hi, windows=None, step=(14, 34)):
        rnd, x = random.Random(seed), -6
        while x < W:
            w, h = rnd.randint(*step), rnd.randint(lo, hi)
            self.r(x, base_y - h, w, h + 60, color)
            if rnd.random() < 0.3:
                self.r(x + w // 2, base_y - h - 8, 1, 8, color)
            if windows:
                for wy in range(base_y - h + 4, base_y, 7):
                    for wx in range(x + 3, x + w - 3, 6):
                        if rnd.random() < 0.34:
                            self.r(wx, wy, 2, 3, windows)
            x += w + rnd.randint(0, 3)

    def houses(self, base_y, seed, rows, tint, amount):
        """Morro de casinhas empilhadas, com laje, janela acesa e caixa-d'água."""
        rnd = random.Random(seed)
        walls = ["#c8714a", "#d99a5b", "#7d9aa8", "#b85c55", "#c9b48a", "#6f8f76", "#a8779a"]
        for row in range(rows):
            y = base_y - (rows - row) * 15
            x = rnd.randint(-20, 0)
            while x < W:
                w, h = rnd.randint(20, 36), rnd.randint(18, 28)
                hill = int(26 * math.sin(x / 640 * math.pi * 1.6 + 0.5) ** 2)
                yy = y - hill
                depth = amount * (1 - row / rows * 0.6)
                c = mix(rgb(rnd.choice(walls)), tint, depth)
                self.r(x, yy, w, h + 60, c)
                self.r(x + w - 4, yy, 4, h + 60, mix(c, tint, 0.35))
                self.r(x - 1, yy - 2, w + 2, 3, mix(c, (30, 20, 50), 0.45))
                lit = rnd.random() < 0.55
                wc = rgb("#ffd97a") if lit else mix(c, (24, 16, 52), 0.55)
                self.r(x + 5, yy + 7, 5, 6, wc)
                if w > 27:
                    self.r(x + 16, yy + 7, 5, 6, mix(c, (24, 16, 52), 0.55) if lit else wc)
                if rnd.random() < 0.3:
                    self.r(x + 4, yy - 8, 9, 7, mix(rgb("#3b82c4"), tint, depth))
                    self.r(x + 3, yy - 9, 11, 2, mix(rgb("#69aee6"), tint, depth))
                x += w + rnd.randint(-2, 4)

    def save(self, name):
        # Paleta única por cenário: as cores conversam entre si e o arquivo fica leve
        im = self.im.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        im.resize((W * 2, H * 2), Image.Resampling.NEAREST).save(OUT / f"{name}.png", optimize=True)


# =============================================================================
def base_heroi():
    """Laje do herói no fim de tarde: morro ao fundo, varal, caixa-d'água e luzinhas."""
    s = Scene(7)
    s.grad(0, 0, W, 210, [rgb(c) for c in ("#2a2460", "#4b3283", "#8a4193", "#d65c7c", "#f58f5c", "#ffc56e")])
    for i in range(46):
        x, y = s.rnd.randrange(W), s.rnd.randrange(70)
        s.r(x, y, 1, 1, rgb("#fff3d1") if i % 3 else rgb("#b9a6f0"))
    s.glow(430, 172, 120, 70, rgb("#ffe9a0"), 0.5, 5)
    s.e(430, 176, 24, 24, rgb("#fff2b8"))
    s.e(430, 176, 20, 20, rgb("#ffe27a"))
    for x, y, w in ((60, 62, 90), (190, 92, 70), (470, 52, 110), (330, 110, 60), (560, 104, 70)):
        for i, (dx, ww) in enumerate(((0, w), (8, w - 22), (20, w - 46))):
            s.r(x + dx, y - i * 3, max(4, ww), 3, rgb(["#b5557f", "#d9718a", "#f29a8c"][i]))
    s.skyline(196, rgb("#7c4385"), 3, 14, 40, rgb("#ffc56e"))
    s.houses(226, 11, 4, rgb("#6b3a78"), 0.5)
    # Mureta de tijolo aparente
    s.bricks(0, 206, W, 40, "#b5603f", rgb("#6d3a3a"))
    s.r(0, 199, W, 8, rgb("#c9b8a6"))
    s.r(0, 199, W, 2, rgb("#efe0c8"))
    s.r(0, 206, W, 2, rgb("#5b3b47"))
    s.floor(rgb("#a58f88"), rgb("#978079"), 58, grout=rgb("#6f5a5f"))
    for x, y, n in ((92, 312, 26), (512, 322, 34), (250, 344, 30)):
        for i in range(n):
            s.r(x + i, y + int(math.sin(i / 3) * 3), 2, 1, rgb("#6f5a5f"))
    # Caixa-d'água na torre
    s.box(26, 150, 8, 96, "#8d7b78")
    s.box(98, 150, 8, 96, "#8d7b78")
    s.box(20, 142, 92, 9, "#a08d86")
    k = Ramp("#2f7fd0")
    s.p([(24, 142), (108, 142), (101, 86), (31, 86)], INK)
    s.p([(26, 141), (106, 141), (99, 87), (33, 87)], k.base)
    s.p([(26, 141), (40, 141), (43, 87), (33, 87)], k.hi)
    s.p([(94, 141), (106, 141), (99, 87), (89, 87)], k.sh)
    for y in (100, 114, 128):
        s.r(30, y, 73, 2, k.sh)
    s.box(28, 78, 76, 8, k)
    s.box(54, 72, 24, 6, k)
    s.l(106, 130, 124, 130, rgb("#d8dfea"), 3)
    s.l(124, 130, 124, 246, rgb("#d8dfea"), 3)
    # Varal com capa, traje e meia
    s.box(548, 96, 7, 150, "#7c5a44")
    s.box(530, 100, 44, 5, "#7c5a44")
    rope = lambda x: 104 + int(18 * (1 - ((x - 330) / 224) ** 2))
    for x in range(110, 552):
        s.r(x, rope(x) if x > 124 else 104, 1, 1, rgb("#f2e6d0"))
    for x, w, h, c in ((452, 34, 46, "#d23a45"), (494, 26, 30, "#3aa6a0"), (524, 10, 20, "#f2ead8")):
        y, q = rope(x + w // 2), Ramp(c)
        s.p([(x - 1, y), (x + w + 1, y), (x + w + 4, y + h + 1), (x - 5, y + h + 1)], INK)
        s.p([(x, y), (x + w, y), (x + w + 3, y + h), (x - 4, y + h)], q.base)
        s.p([(x + w - 8, y), (x + w, y), (x + w + 3, y + h), (x + w - 10, y + h)], q.sh)
        s.p([(x + 3, y), (x + 9, y), (x + 5, y + h), (x - 1, y + h)], q.hi)
        for px in (x + 2, x + w - 4):
            s.r(px, y - 3, 3, 7, rgb("#ffd34d"))
    # Luzinhas
    for x in range(0, W, 26):
        y = 26 + int(12 * math.sin(x / W * math.pi * 3) ** 2)
        s.l(x, y, x + 26, 26 + int(12 * math.sin((x + 26) / W * math.pi * 3) ** 2), rgb("#2a2148"))
        c = rgb(["#ffd34d", "#ff7a6b", "#69d6c0"][(x // 26) % 3])
        s.glow(x + 13, y + 6, 11, 9, c, 0.5, 3)
        s.r(x + 11, y + 2, 4, 6, c)
        s.r(x + 11, y + 2, 2, 2, rgb("#fffbe0"))
    # Banco com rádio, plantas e antena
    s.box(556, 226, 66, 7, "#9a6238")
    for x in (560, 612):
        s.box(x, 233, 6, 28, "#7c4a2c")
    s.box(566, 202, 40, 24, "#c23b3f")
    for x in (575, 597):
        s.ball(x, 214, 7, 7, "#3a3b4e")
    s.r(582, 206, 8, 4, rgb("#bff3e6"))
    s.l(602, 202, 616, 180, rgb("#d8dfea"))
    s.plant(156, 262, 0.9)
    s.plant(500, 258, 0.8, "#3d6fa8", "#5aa84a")
    s.save("base_heroi")


def lojinha_dona_marcia():
    s = Scene(21)
    s.grad(0, 0, W, FLOOR, [rgb("#7a4a35"), rgb("#a9714a"), rgb("#b98255")])
    for x in range(0, W, 32):
        s.r(x, 30, 1, FLOOR - 30, rgb("#8c5a3d"))
        s.r(x + 1, 30, 1, FLOOR - 30, rgb("#c79464"))
    # Forro e vigas
    s.r(0, 0, W, 26, rgb("#4a2c2b"))
    for x in range(-10, W, 78):
        s.box(x, 0, 18, 30, "#6e4330")
    s.box(0, 24, W, 8, "#855437")
    # Janela no centro, com a rua lá fora
    s.box(246, 62, 148, 104, "#6e4330", bevel=3)
    s.grad(254, 70, 132, 88, [rgb("#7cc7ee"), rgb("#bfe6ee"), rgb("#f6e7b8")])
    for x, w, h, c in ((254, 30, 34, "#d98a5e"), (284, 26, 46, "#e8b46c"), (310, 34, 30, "#8fb0b8"), (344, 42, 40, "#cf7a62")):
        s.r(x, 158 - h, w, h, mix(rgb(c), rgb("#bfe6ee"), 0.3))
        s.r(x + 6, 158 - h + 8, 6, 8, rgb("#6d5a72"))
        s.r(x - 1, 157 - h, w + 1, 3, rgb("#9c6a5c"))
    s.r(317, 70, 6, 88, rgb("#6e4330"))
    s.r(254, 110, 132, 5, rgb("#6e4330"))
    # Toldo da janela
    for i in range(12):
        x = 240 + i * 13.4
        c = rgb("#d8383f") if i % 2 else rgb("#fff3dc")
        s.p([(x + 6, 50), (x + 19, 50), (x + 15, 74), (x, 74)], c)
        s.e(x + 7, 74, 7, 5, c)
    s.r(243, 47, 164, 5, rgb("#8c2331"))
    s.sign("DONA MÁRCIA", 320, 30, "#2f7a5c", "#ffe9a8", 2, 5)
    # Estantes laterais
    goods = ["#d8383f", "#f0a92e", "#3a86c8", "#43a35a", "#8d56b8", "#e8708f", "#e9dcc0", "#2fa39a"]
    for x, w in ((6, 172), (470, 166)):
        s.box(x, 56, w, 190, "#5b3528", bevel=3)
        s.r(x + 5, 62, w - 10, 180, rgb("#3a2229"))
        for y in (92, 126, 160, 196):
            s.shelf_row(x + 6, y, w - 12, goods)
            s.box(x + 4, y, w - 8, 5, "#8a5638", bevel=1)
        for i in range(3):
            bx = x + 10 + i * ((w - 20) // 3)
            s.box(bx, 210, (w - 32) // 3, 32, "#a8703f")
            for yy in (218, 226, 234):
                s.r(bx + 2, yy, (w - 32) // 3 - 4, 1, rgb("#6e4330"))
            s.r(bx + (w - 32) // 6 - 5, 213, 10, 3, rgb("#f1ddb0"))
    # Balcão à esquerda com caixa registradora e baleiro
    s.floor(rgb("#d9c9a6"), rgb("#5f9c96"), 40, grout=rgb("#4a5a66"))
    s.baseboard("#5b3528")
    s.box(0, 232, 150, 10, "#c98a4e")
    s.box(0, 242, 144, 60, "#9a5c36", bevel=3)
    for x in range(8, 140, 26):
        s.box(x, 250, 20, 44, "#b26f41", outline=False)
    s.box(20, 206, 46, 26, "#b8323f", bevel=3)
    s.p([(24, 206), (60, 206), (56, 192), (30, 192)], INK)
    s.p([(26, 205), (58, 205), (55, 193), (32, 193)], rgb("#d9545a"))
    s.r(34, 195, 20, 7, rgb("#a8f0c0"))
    s.text("$10", 36, 197, rgb("#1c5a44"))
    for i in range(12):
        s.r(28 + (i % 4) * 8, 211 + (i // 4) * 6, 5, 4, rgb("#fff3dc"))
    for i, c in enumerate(("#8fd3e8", "#c9e8b0", "#f6c1cf")):
        s.ball(88 + i * 21, 221, 9, 11, c)
        for j in range(7):
            s.r(82 + i * 21 + (j * 5) % 12, 219 + (j * 3) % 9, 3, 3, rgb(goods[(i + j) % 6]))
        s.box(82 + i * 21, 207, 12, 4, "#d8383f", bevel=1)
    # Sacos de mantimento à direita
    for x, y, c, t in ((520, 292, "#cdb58c", "FEIJÃO"), (566, 300, "#d9c49c", "FARINHA"), (612, 290, "#bfa47c", "MILHO")):
        k = Ramp(c)
        s.p([(x - 22, y), (x + 22, y), (x + 19, y - 38), (x + 8, y - 44), (x - 8, y - 44), (x - 19, y - 38)], INK)
        s.p([(x - 20, y - 1), (x + 20, y - 1), (x + 17, y - 37), (x + 7, y - 42), (x - 7, y - 42), (x - 17, y - 37)], k.base)
        s.p([(x + 10, y - 1), (x + 20, y - 1), (x + 17, y - 37), (x + 9, y - 41)], k.sh)
        s.l(x - 15, y - 34, x - 17, y - 5, k.hi, 2)
        s.text(t, x - 16 if len(t) < 7 else x - 17, y - 24, k.dk)
    # Penduricalhos: panelas, linguiça e alho
    for x, c in ((196, "#c4d0e0"), (218, "#cf7239")):
        s.r(x, 32, 1, 20, INK)
        s.ball(x, 60, 9, 8, c)
        s.l(x, 50, x, 53, rgb("#3a2229"), 3)
    for i in range(5):
        s.ball(428 + int(6 * math.sin(i * 1.4)), 46 + i * 9, 5, 4, "#b8452f")
    for i in range(6):
        s.ball(450 + (i % 2) * 6, 44 + i * 7, 4, 4, "#f1e8d4")
    s.lamp(190, 6, "#2f7a5c", 250)
    s.lamp(450, 6, "#2f7a5c", 250)
    # Gato no balcão
    s.ball(132, 222, 11, 9, "#e08a3c")
    s.ball(141, 211, 7, 6, "#e08a3c")
    for dx in (-5, 3):
        s.p([(141 + dx, 206), (143 + dx, 199), (146 + dx, 206)], rgb("#b8642a"))
    s.r(139, 210, 2, 1, INK)
    s.r(144, 210, 2, 1, INK)
    s.save("lojinha_dona_marcia")


def academia_bairro():
    s = Scene(33)
    s.r(0, 0, W, FLOOR, rgb("#7f96a0"))
    s.bricks(0, 0, W, FLOOR, "#8ea3aa", rgb("#6a808c"), 24, 12)
    s.r(0, 150, W, 52, rgb("#e0a030"))
    s.r(0, 150, W, 3, rgb("#ffd978"))
    s.r(0, 199, W, 3, rgb("#9c6424"))
    s.r(0, 206, W, 6, rgb("#c23b3f"))
    # Basculantes
    for x in (24, 520):
        s.box(x, 34, 98, 46, "#4d5f70", bevel=3)
        s.grad(x + 5, 39, 88, 36, [rgb("#8fd0f0"), rgb("#d8f0ea")])
        for i in range(1, 4):
            s.r(x + 5 + i * 22, 39, 3, 36, rgb("#4d5f70"))
        s.r(x + 5, 56, 88, 3, rgb("#4d5f70"))
        s.cone(x + 49, 80, 40, 90, FLOOR + 30, rgb("#fff3d0"), 0.1)
    # Espelho central com moldura
    s.box(208, 58, 224, 150, "#4a4f66", bevel=3)
    s.grad(215, 65, 210, 136, [rgb("#6f93a8"), rgb("#8fb4bd"), rgb("#7da0ab")])
    s.r(215, 172, 210, 3, rgb("#c9a04a"))
    for x in (232, 262, 356):
        s.p([(x + 34, 65), (x + 46, 65), (x + 4, 201), (x - 8, 201)], rgb("#9cc2c8"))
    for x in (270, 350, 392):
        s.r(x, 65, 1, 136, rgb("#5f7f92"))
    s.sign("SEM DOR SEM PASTEL", 320, 30, "#c23b3f", "#fff3dc", 2, 5)
    # Pôsteres
    for x, c, t in ((150, "#f0c23a", "FORÇA"), (458, "#4fb0a0", "FOCO")):
        s.box(x, 96, 42, 46, c)
        s.ball(x + 21, 112, 7, 7, "#a8653c")
        s.p([(x + 6, 128), (x + 13, 118), (x + 29, 118), (x + 36, 128)], rgb("#c23b3f"))
        s.text(t, x + 21 - len(t) * 5 // 2, 132, INK)
    s.floor(rgb("#4b5268"), rgb("#434a60"), 52, grout=rgb("#32384c"))
    for i in range(420):
        x, y = s.rnd.randrange(W), s.rnd.randrange(FLOOR + 4, H)
        s.r(x, y, 2, 1, rgb(s.rnd.choice(["#d9a441", "#7f8aa6", "#c2555a"])) if i % 2 else rgb("#3a4056"))
    s.baseboard("#2f3850", 6)
    # Rack de halteres
    s.box(6, 176, 142, 7, "#5c6784")
    s.box(6, 212, 142, 7, "#5c6784")
    for x in (10, 138):
        s.box(x, 168, 7, 94, "#454f6b")
    for y, n in ((172, 6), (208, 5)):
        for i in range(n):
            x = 26 + i * (108 // (n - 1))
            c = ["#d8383f", "#3a86c8", "#f0a92e", "#43a35a", "#8d56b8", "#3a3b4e"][i]
            s.r(x - 8, y - 3, 16, 3, rgb("#c4d0e0"))
            s.ball(x - 8, y - 2, 5, 7, c)
            s.ball(x + 8, y - 2, 5, 7, c)
    # Supino com anilhas de lata de tinta
    s.box(500, 254, 118, 12, "#b8323f", bevel=3)
    for x in (510, 600):
        s.box(x, 266, 7, 26, "#454f6b")
    for x in (522, 594):
        s.box(x, 176, 7, 80, "#5c6784")
        s.box(x - 3, 174, 13, 5, "#7f8aa6")
    s.box(486, 168, 146, 5, "#d8dfea", bevel=1)
    for x, c in ((480, "#e9e2cf"), (620, "#e9e2cf")):
        s.box(x, 150, 18, 40, c, bevel=3)
        s.r(x, 164, 18, 13, rgb("#3a86c8"))
        s.text("20", x + 5, 168, rgb("#fff3dc"))
    # Saco de pancada remendado
    s.r(177, 0, 3, 96, rgb("#c4d0e0"))
    s.r(180, 0, 1, 96, rgb("#5c6784"))
    k = Ramp("#a33a30")
    s.e(178, 100, 17, 7, INK)
    s.r(161, 100, 35, 104, INK)
    s.e(178, 204, 17, 7, INK)
    s.r(162, 100, 33, 104, k.base)
    s.e(178, 204, 16, 6, k.sh)
    s.r(162, 100, 6, 104, k.hi)
    s.r(186, 100, 9, 104, k.sh)
    s.e(178, 100, 16, 6, k.hi)
    s.r(162, 136, 33, 16, rgb("#c4c9d6"))
    s.r(186, 136, 9, 16, rgb("#8e96ad"))
    s.l(170, 174, 182, 186, rgb("#f1ddb0"), 3)
    s.l(182, 174, 170, 186, rgb("#f1ddb0"), 3)
    # Kettlebells e garrafão
    for x, c in ((36, "#3a3b4e"), (66, "#d8383f"), (94, "#3a3b4e")):
        s.e(x, 296, 8, 9, INK)
        s.e(x, 296, 4, 5, rgb("#434a60"))
        s.ball(x, 308, 11, 10, c)
    s.ball(464, 224, 11, 13, "#8fd3f0")
    s.box(454, 236, 20, 24, "#e9eef6")
    s.r(462, 244, 4, 3, rgb("#d8383f"))
    s.lamp(250, 4, "#3a4056")
    s.lamp(390, 4, "#3a4056")
    s.save("academia_bairro")


def arena_duelos():
    s = Scene(45)
    s.grad(0, 0, W, 190, [rgb(c) for c in ("#23204f", "#4a2a6d", "#8f3370", "#d94b5e", "#f5834f")])
    s.glow(320, 178, 190, 80, rgb("#ffd07a"), 0.45, 5)
    s.skyline(188, rgb("#5a2c66"), 5, 26, 74, rgb("#ffb25e"))
    s.skyline(196, rgb("#3f2456"), 9, 12, 44, rgb("#ffd97a"), (22, 46))
    # Plateia em silhueta atrás do alambrado
    for row, (y, c) in enumerate(((186, "#5b3568"), (196, "#46295a"))):
        for x in range(104 + row * 7, 540, 15):
            jump = s.rnd.randint(-4, 3)
            k = rgb(c)
            s.e(x, y + jump, 5, 6, k)
            s.r(x - 7, y + jump + 6, 14, 30, k)
            if s.rnd.random() < 0.34:
                side = s.rnd.choice((-1, 1))
                s.l(x + 6 * side, y + jump + 9, x + 9 * side, y + jump - 9, k, 3)
            if s.rnd.random() < 0.16:
                f = rgb(s.rnd.choice(["#ffd34d", "#69d6c0", "#ff7a6b"]))
                s.r(x + 7, y + jump - 22, 1, 16, rgb("#d8dfea"))
                s.r(x + 8, y + jump - 22, 11, 7, f)
    fence = rgb("#9a87a8")
    for x in range(96, 548, 8):
        for y in range(128, 228, 8):
            s.l(x, y, x + 8, y + 8, mix(fence, rgb("#46295a"), 0.5))
            s.l(x + 8, y, x, y + 8, mix(fence, rgb("#46295a"), 0.62))
    for x in range(96, 560, 75):
        s.box(x, 122, 4, 108, "#a898b4", bevel=1)
    s.box(94, 122, 456, 4, "#c0b0c8", bevel=1)
    s.box(90, 222, 462, 24, "#8f6a72", bevel=3)
    for i, c in enumerate(("#ffd34d", "#d8383f", "#3aa6a0") * 6):
        x = 108 + i * 25
        s.p([(x, 226), (x + 22, 226), (x + 11, 241)], rgb(c))
    s.floor(rgb("#b08a7c"), rgb("#a87f73"), 84, grout=rgb("#8c6464"))
    # Círculo pintado no piso
    for w, c in ((3, "#fff0cf"), (0, None)):
        if c:
            for a in range(0, 3600):
                t = math.radians(a / 10)
                x, y = 320 + math.cos(t) * 196, 302 + math.sin(t) * 40
                if (int(a / 10) * 7) % 23 and y < H - 1:
                    s.r(int(x), int(y), 4, 2, rgb(c))
    s.r(318, 262, 4, 6, rgb("#fff0cf"))
    s.r(318, 338, 4, 8, rgb("#fff0cf"))
    # Muros laterais com grafite
    for side in (0, 1):
        x = 0 if side == 0 else W - 98
        s.bricks(x, 78, 98, 178, "#a94f44", rgb("#5f2f3c"), 20, 9)
        s.box(x - 2, 70, 102, 9, "#c08a78")
    s.text("X1", 25, 122, rgb("#3a1a38"), 6)
    s.text("X1", 22, 118, rgb("#ffd34d"), 6)
    s.text("RUA", W - 80, 130, rgb("#3a1a38"), 4)
    s.text("RUA", W - 82, 127, rgb("#69d6c0"), 4)
    for x, y, c in ((18, 160, "#ff7a6b"), (70, 168, "#69d6c0"), (W - 30, 168, "#ff7a6b"), (W - 78, 164, "#ffd34d")):
        s.e(x, y, 7, 6, rgb(c))
        s.r(x - 1, y + 5, 2, 9, rgb(c))
    # Refletores
    for x in (112, 528):
        s.box(x, 36, 6, 200, "#5a5470")
        s.box(x - 17, 22, 40, 17, "#3a3650")
        for i in range(3):
            s.r(x - 13 + i * 12, 26, 9, 9, rgb("#fffbe0"))
        s.glow(x + 3, 31, 46, 30, rgb("#fff3b0"), 0.6)
        s.cone(x + (40 if x < 320 else -34), 40, 14, 120, 300, rgb("#fff0c0"), 0.1)
    s.tyre(42, 280)
    s.tyre(78, 290, 15, 5, 2)
    s.tyre(W - 40, 282, 17, 6, 3)
    k = s.box(W - 106, 252, 32, 36, "#3a86c8", bevel=3)
    s.r(W - 106, 262, 32, 3, k.dk)
    s.r(W - 106, 276, 32, 3, k.dk)
    s.save("arena_duelos")


def balcao_energeticos():
    s = Scene(57)
    s.r(0, 0, W, FLOOR, rgb("#3fa39a"))
    for y in range(0, FLOOR, 14):
        for x in range(0, W, 14):
            c = rgb("#46aca2") if (x // 14 + y // 14) % 5 else rgb("#58bcae")
            s.r(x, y, 13, 13, c)
            s.r(x, y, 13, 1, rgb("#7fd6c6"))
            s.r(x + 12, y, 1, 13, rgb("#338a86"))
    s.r(0, 0, W, 22, rgb("#2b3a5c"))
    s.r(0, 20, W, 4, rgb("#f0a92e"))
    # Quadro de cardápio
    s.box(212, 42, 216, 92, "#7a4a2f", bevel=3)
    s.r(219, 49, 202, 78, rgb("#26393f"))
    s.text("CARDÁPIO", 266, 57, rgb("#ffd978"), 3)
    for i, (t, pr) in enumerate((("CAFÉ TURBO", "$1"), ("AÇAÍ HERÓI", "$10"), ("MATE GELADO", "$1"), ("CALDO DE CANA", "$1"))):
        y = 74 + i * 13
        s.text(t, 232, y, rgb("#f2ead8"), 2)
        s.text(pr, 386, y, rgb("#8ff0c0"), 2)
    # Letreiro néon
    s.glow(92, 52, 96, 40, rgb("#ff6fae"), 0.45)
    for dx, c in ((1, "#8c2358"), (0, "#ff8cc0")):
        s.text("ENERGIA", 32 + dx, 44 + dx, rgb(c), 4)
    s.r(26, 66, 134, 2, rgb("#ffe27a"))
    # Geladeira iluminada
    s.box(520, 62, 104, 190, "#c23b3f", bevel=3)
    s.sign("GELADO", 572, 66, "#fff3dc", "#c23b3f", 2, 3)
    s.r(527, 86, 90, 152, rgb("#22405a"))
    s.grad(530, 89, 84, 146, [rgb("#bfeefa"), rgb("#7cc4e0"), rgb("#4f94bd")])
    cans = ["#d8383f", "#f0c23a", "#43a35a", "#8d56b8", "#f2701a", "#2a68e0"]
    for y in (120, 150, 180, 210, 235):
        for i in range(8):
            c = cans[(i + y // 30) % 6]
            s.box(532 + i * 10, y - 18, 8, 17, c, bevel=1)
            s.r(533 + i * 10, y - 12, 6, 4, rgb("#fff3dc"))
        s.r(530, y - 1, 84, 3, rgb("#e6f6fa"))
    s.p([(540, 89), (552, 89), (536, 234), (530, 234), (530, 180)], mix(rgb("#bfeefa"), (255, 255, 255), 0.4))
    s.box(612, 140, 5, 44, "#d8dfea", bevel=1)
    # Prateleira de frutas
    s.box(10, 118, 180, 7, "#9a6238")
    for x in (24, 172):
        s.p([(x, 125), (x + 7, 125), (x, 137)], rgb("#5b3528"))
    for x, c, r in ((26, "#f2701a", 9), (45, "#f2701a", 9), (36, "#ff9d4a", 9), (72, "#3f9b46", 14), (106, "#6d2f86", 6), (116, "#7d3bd0", 6), (111, "#6d2f86", 6), (150, "#f0c23a", 9), (168, "#d8383f", 9)):
        s.ball(x, 117 - r - (8 if c == "#ff9d4a" else 0) - (8 if (x, c) == (111, "#6d2f86") else 0), r, r, c)
    for i in range(4):
        s.l(66 + i * 5, 90, 64 + i * 5, 113, rgb("#2c6e34"), 2)
    for i in range(3):
        s.p([(128 + i * 5, 116), (133 + i * 5, 116), (140 + i * 3, 94), (136 + i * 3, 92)], rgb(["#ffe45c", "#f0c23a", "#cf9a20"][i]))
    # Balcão
    s.floor(rgb("#e9e2cf"), rgb("#2f3d5c"), 38, grout=rgb("#7c86a0"))
    s.baseboard("#2b3a5c", 5)
    for x, w in ((0, 176), (464, 176)):
        s.box(x, 214, w, 10, "#f2ead8", bevel=3)
        s.box(x + (0 if x == 0 else 4), 224, w - 4, 66, "#c8483f", bevel=3)
        for i in range(x + 8, x + w - 12, 22):
            s.r(i, 230, 14, 54, rgb("#e06a55"))
            s.r(i + 12, 230, 2, 54, rgb("#9a2f3c"))
        s.r(x, 286, w, 5, rgb("#5f2036"))
    # Cafeteira, liquidificador, espremedor e copos
    s.box(14, 164, 54, 50, "#c4cedd", bevel=3)
    s.box(20, 170, 42, 12, "#3a3b4e")
    for i, c in enumerate(("#ff6b5e", "#7ff0a0", "#ffd34d")):
        s.r(25 + i * 12, 174, 5, 4, rgb(c))
    s.r(24, 190, 34, 22, rgb("#2f3148"))
    s.box(36, 202, 11, 10, "#fff3dc", bevel=1)
    for i in range(3):
        s.r(39 + (i % 2) * 2, 196 - i * 3, 1, 3, rgb("#e6eef7"))
    s.box(90, 196, 26, 18, "#3a3b4e")
    s.p([(88, 196), (118, 196), (122, 158), (84, 158)], INK)
    s.p([(90, 195), (116, 195), (120, 159), (86, 159)], rgb("#e9f6f6"))
    s.p([(90, 195), (116, 195), (118, 174), (88, 174)], rgb("#8d46c0"))
    s.p([(90, 195), (95, 195), (93, 174), (88, 174)], rgb("#b571f7"))
    s.box(82, 153, 42, 6, "#3a3b4e", bevel=1)
    for x, c in ((136, "#f2a13c"), (154, "#7fdc58")):
        s.p([(x - 1, 188), (x + 13, 188), (x + 11, 214), (x + 1, 214)], INK)
        s.p([(x, 189), (x + 12, 189), (x + 10, 213), (x + 2, 213)], rgb(c))
        s.r(x + 2, 191, 2, 18, mix(rgb(c), (255, 255, 255), 0.5))
        s.l(x + 8, 189, x + 13, 176, rgb("#ff5c7a"), 2)
    for i, c in enumerate(("#d8383f", "#f0c23a", "#2a68e0")):
        s.box(478 + i * 13, 194, 11, 20, c, bevel=2)
        s.r(478 + i * 13, 200, 11, 6, rgb("#fff3dc"))
    # Banquetas
    for x in (196, 446):
        s.box(x - 3, 262, 6, 40, "#c4cedd", bevel=1)
        s.e(x, 303, 15, 5, INK)
        s.e(x, 302, 14, 4, rgb("#8e9ab5"))
        s.e(x, 260, 17, 7, INK)
        s.e(x, 258, 16, 6, rgb("#e0483f"))
        s.e(x - 3, 256, 9, 3, rgb("#ff8a74"))
    for x in (200, 320, 440):
        s.lamp(x, 8, "#f0a92e", FLOOR + 30 if x == 320 else 0, power=0.09)
    s.save("balcao_energeticos")


def hall_ranking():
    s = Scene(69)
    s.grad(0, 0, W, FLOOR, [rgb("#2a1f52"), rgb("#4b3380"), rgb("#6a4a9c")])
    for x in range(0, W, 40):
        for y in range(0, FLOOR, 40):
            s.p([(x + 20, y + 14), (x + 25, y + 20), (x + 20, y + 26), (x + 15, y + 20)], mix(rgb("#4b3380"), rgb("#d8a83e"), 0.22))
    # Vitral em arco com taça
    s.e(320, 104, 88, 88, INK)
    s.r(232, 104, 177, 112, INK)
    s.e(320, 104, 84, 84, rgb("#d8a83e"))
    s.r(236, 104, 169, 108, rgb("#d8a83e"))
    s.e(320, 104, 76, 76, rgb("#2f5fae"))
    s.r(244, 104, 153, 104, rgb("#2f5fae"))
    glass = ["#3f7fd0", "#4fa0dc", "#7a5cc8", "#3aa6a0", "#5b8fe0", "#9a6ad8"]
    for i in range(24):
        a0, a1 = math.radians(i * 15), math.radians(i * 15 + 14)
        pts = [(320, 128)] + [(320 + math.cos(a) * 190, 128 + math.sin(a) * 190) for a in (a0, a1)]
        mask = Image.new("L", (W, H), 0)
        md = ImageDraw.Draw(mask)
        md.polygon(pts, fill=255)
        keep = Image.new("L", (W, H), 0)
        kd = ImageDraw.Draw(keep)
        kd.ellipse([246, 30, 394, 178], fill=255)
        kd.rectangle([246, 104, 394, 206], fill=255)
        both = Image.composite(mask, Image.new("L", (W, H), 0), keep)
        s.im.paste(rgb(glass[i % 6]), (0, 0), both)
    s.glow(320, 124, 74, 74, rgb("#fff0b0"), 0.6, 5)
    k = Ramp("#f0b92e")
    s.p([(292, 92), (348, 92), (340, 130), (328, 142), (312, 142), (300, 130)], k.base)
    s.p([(292, 92), (304, 92), (308, 134), (300, 130)], k.spec)
    s.p([(338, 92), (348, 92), (340, 130), (332, 138)], k.sh)
    for sx in (-1, 1):
        s.d.arc([320 + sx * 32 - 13, 96, 320 + sx * 32 + 13, 124], 0, 360, fill=k.sh, width=4)
    s.r(316, 142, 8, 14, k.sh)
    s.r(300, 156, 40, 8, k.base)
    s.r(300, 156, 40, 2, k.spec)
    # Colunas de mármore
    for x in (150, 196, 416, 462):
        k = Ramp("#d5cde4")
        s.r(x - 1, 34, 30, FLOOR - 34, INK)
        s.r(x, 34, 28, FLOOR - 34, k.base)
        for i, c in enumerate((k.spec, k.hi, k.base, k.sh, k.base, k.sh, k.dk)):
            s.r(x + i * 4, 48, 3, FLOOR - 64, c)
        s.box(x - 6, 26, 40, 12, "#e8b93e", bevel=2)
        s.box(x - 4, 38, 36, 8, k)
        s.box(x - 6, FLOOR - 16, 40, 16, k, bevel=3)
    # Estandartes
    for x, c in ((82, "#b8323f"), (520, "#2a68c0")):
        q = Ramp(c)
        s.box(x - 6, 30, 56, 5, "#d8a83e", bevel=1)
        s.p([(x - 1, 35), (x + 45, 35), (x + 45, 134), (x + 22, 118), (x - 1, 134)], INK)
        s.p([(x, 35), (x + 44, 35), (x + 44, 131), (x + 22, 115), (x, 131)], q.base)
        s.r(x, 35, 6, 93, q.hi)
        s.r(x + 37, 35, 7, 93, q.sh)
        star = [(x + 22 + math.cos(-math.pi / 2 + i * math.pi / 5) * (15 if i % 2 == 0 else 6.4), 72 + math.sin(-math.pi / 2 + i * math.pi / 5) * (15 if i % 2 == 0 else 6.4)) for i in range(10)]
        s.p(star, rgb("#ffd34d"))
    s.floor(rgb("#6b5a94"), rgb("#54467c"), 50, grout=rgb("#d8a83e"))
    # Tapete vermelho em perspectiva
    s.p([(262, FLOOR), (378, FLOOR), (470, H), (170, H)], rgb("#8c2331"))
    s.p([(266, FLOOR), (374, FLOOR), (462, H), (178, H)], rgb("#c2353f"))
    s.p([(270, FLOOR), (274, FLOOR), (196, H), (186, H)], rgb("#f0b92e"))
    s.p([(366, FLOOR), (370, FLOOR), (454, H), (444, H)], rgb("#f0b92e"))
    s.glow(320, 298, 120, 34, rgb("#ffd8a0"), 0.28, 4)
    # Pedestais com troféus e busto
    for x, c in ((36, "#f0b92e"), (104, "#c4cedd"), (536, "#cf7a3c"), (604, "#f0b92e")):
        s.box(x - 20, 218, 40, 64, "#8a7ab4", bevel=3)
        s.box(x - 25, 210, 50, 9, "#b0a2d4", bevel=2)
        s.box(x - 25, 280, 50, 9, "#6b5a94", bevel=2)
        s.r(x - 11, 240, 22, 10, rgb("#e8b93e"))
        k = Ramp(c)
        s.p([(x - 17, 160), (x + 17, 160), (x + 10, 190), (x - 10, 190)], INK)
        s.p([(x - 15, 162), (x + 15, 162), (x + 9, 189), (x - 9, 189)], k.base)
        s.p([(x - 15, 162), (x - 8, 162), (x - 5, 189), (x - 9, 189)], k.spec)
        s.p([(x + 8, 162), (x + 15, 162), (x + 9, 189), (x + 4, 189)], k.sh)
        s.d.arc([x - 25, 162, x - 9, 182], 80, 290, fill=k.base, width=3)
        s.d.arc([x + 9, 162, x + 25, 182], 250, 100, fill=k.sh, width=3)
        s.box(x - 3, 190, 6, 10, k, bevel=1)
        s.box(x - 12, 200, 24, 9, k, bevel=2)
        s.r(x - 11, 166, 2, 2, (255, 255, 255))
    # Corda de veludo
    for x in (176, 236, 404, 464):
        s.box(x - 2, 236, 5, 40, "#e8b93e", bevel=1)
        s.ball(x, 234, 5, 5, "#e8b93e")
    for x0 in (176, 404):
        for i in range(61):
            y = 242 + int(14 * math.sin(i / 60 * math.pi))
            s.r(x0 + i, y, 2, 4, rgb("#c2353f"))
            s.r(x0 + i, y, 2, 1, rgb("#f0707a"))
    s.cone(320, 0, 30, 150, 330, rgb("#fff0c0"), 0.08)
    s.save("hall_ranking")


def quartel_time():
    """Garagem que virou quartel: quadro de planos, armários, monitores e a bandeira do time."""
    s = Scene(81)
    s.r(0, 0, W, FLOOR, rgb("#4f6478"))
    for x in range(0, W, 64):
        s.r(x, 0, 62, FLOOR, rgb("#566c80") if (x // 64) % 2 else rgb("#50667a"))
        s.r(x + 62, 0, 2, FLOOR, rgb("#3d5064"))
        for y in (40, 120, 200):
            s.r(x + 5, y, 2, 2, rgb("#7f95a8"))
            s.r(x + 55, y, 2, 2, rgb("#7f95a8"))
    s.r(0, 206, W, 40, rgb("#3a4c60"))
    for x in range(-10, W, 28):
        s.p([(x, 206), (x + 14, 206), (x + 4, 214), (x - 10, 214)], rgb("#f0b92e"))
    s.r(0, 214, W, 2, rgb("#2a3a4c"))
    # Vigas e tubulação
    s.box(0, 0, W, 14, "#33445a")
    s.box(0, 20, W, 8, "#b0623a", bevel=2)
    for x in range(40, W, 120):
        s.box(x, 17, 10, 14, "#c98a4e", bevel=2)
    # Quadro de planos no centro
    s.box(214, 48, 212, 132, "#7a4a2f", bevel=4)
    s.r(222, 56, 196, 116, rgb("#c99a63"))
    for i in range(260):
        s.r(s.rnd.randrange(222, 417), s.rnd.randrange(56, 171), 1, 1, rgb("#a87a4a"))
    s.box(268, 72, 104, 74, "#dfe8d0", bevel=1)
    for x, y, w, h, c in ((274, 78, 28, 18, "#9cc48a"), (308, 78, 34, 26, "#9cc48a"), (348, 78, 18, 40, "#8fc4dc"), (274, 102, 28, 38, "#d9c49c"), (308, 110, 34, 30, "#9cc48a"), (348, 124, 18, 16, "#d9c49c")):
        s.r(x, y, w, h, rgb(c))
    pins = [(238, 74), (290, 88), (330, 122), (402, 80), (354, 104), (240, 142), (398, 148)]
    for a, b in ((0, 1), (1, 2), (2, 4), (4, 3), (1, 5), (2, 6)):
        s.l(*pins[a], *pins[b], rgb("#d8383f"), 1)
    for x, y, c in ((228, 66, "#fff3dc"), (390, 68, "#ffe27a"), (228, 134, "#ffb0c4"), (386, 140, "#fff3dc")):
        s.box(x, y, 24, 20, c, bevel=1)
        s.r(x + 4, y + 7, 16, 1, rgb("#6d5a72"))
        s.r(x + 4, y + 11, 12, 1, rgb("#6d5a72"))
        s.r(x + 4, y + 15, 14, 1, rgb("#6d5a72"))
    for x, y in pins:
        s.r(x - 1, y - 1, 3, 3, rgb("#d8383f"))
        s.r(x - 1, y - 1, 1, 1, rgb("#ffc2a8"))
    s.sign("QUARTEL", 320, 34, "#2f7a9c", "#ffe9a8", 3, 5)
    # Armários à esquerda
    for i, c in enumerate(("#3a86a8", "#c2553f", "#3a86a8", "#e0a030")):
        x = 8 + i * 42
        s.box(x, 84, 40, 170, c, bevel=3)
        k = Ramp(c)
        for y in (98, 104, 110):
            s.r(x + 10, y, 20, 2, k.dk)
        s.r(x + 31, 160, 4, 12, rgb("#e6eef7"))
        s.p([(x + 20 + math.cos(-math.pi / 2 + j * math.pi / 5) * (7 if j % 2 == 0 else 3), 136 + math.sin(-math.pi / 2 + j * math.pi / 5) * (7 if j % 2 == 0 else 3)) for j in range(10)], k.spec)
    for x, c in ((20, "#d8383f"), (110, "#e9e2cf")):
        s.ball(x + 10, 74, 13, 10, c)
        s.r(x + 6, 72, 16, 5, INK)
    s.box(66, 62, 34, 22, "#a8703f")
    s.r(80, 62, 6, 22, rgb("#e9d9b0"))
    # Bandeiras penduradas
    for i, c in enumerate(("#d8383f", "#ffd34d", "#43a35a", "#3a86c8", "#fff3dc") * 4):
        x = 178 + i * 15
        if x < 460:
            y = 30 + int(8 * math.sin((x - 178) / 282 * math.pi))
            s.p([(x, y), (x + 13, y), (x + 6, y + 11)], rgb(c)) if not 244 < x < 392 else None
    s.floor(rgb("#8a8f9c"), rgb("#7f8492"), 66, grout=rgb("#5c6272"))
    # Emblema pintado no chão
    for a in range(0, 3600):
        t = math.radians(a / 10)
        x, y = 320 + math.cos(t) * 132, 304 + math.sin(t) * 28
        s.r(int(x), int(y), 4, 2, rgb("#f0c860"))
    # Mesa de operações com monitores
    s.box(462, 214, 172, 9, "#b87a48", bevel=2)
    s.box(470, 223, 8, 66, "#5c6784")
    s.box(618, 223, 8, 66, "#5c6784")
    s.box(560, 223, 50, 44, "#6b7894", bevel=3)
    for y in (232, 248):
        s.r(566, y, 38, 11, rgb("#54607c"))
        s.r(580, y + 4, 10, 3, rgb("#d8dfea"))
    for x, y, w, h, c in ((472, 158, 62, 50, "#2f9c6a"), (542, 146, 78, 60, "#2f7fc0"), (556, 96, 54, 44, "#c06a2f")):
        s.box(x, y, w, h, "#d6ccb4", bevel=3)
        s.r(x + 6, y + 6, w - 12, h - 17, INK)
        k = Ramp(c)
        s.r(x + 7, y + 7, w - 14, h - 19, k.dk)
        for yy in range(y + 8, y + h - 13, 3):
            s.r(x + 7, yy, w - 14, 1, k.sh)
        s.r(x + w - 14, y + h - 8, 4, 3, rgb("#d8383f"))
        s.glow(x + w // 2, y + h // 2 - 4, w * 0.75, h * 0.75, k.base, 0.32)
    pts = [(480 + i * 6, 184 + int(9 * math.sin(i * 1.1))) for i in range(8)]
    for a, b in zip(pts, pts[1:]):
        s.l(*a, *b, rgb("#a6ffc4"), 1)
    for i in range(6):
        s.r(552 + i * 10, 190 - (i * 7) % 22, 6, (i * 7) % 22 + 4, rgb("#bfe6ff"))
    s.text("ALERTA", 566, 112, rgb("#ffe0a8"))
    s.box(486, 206, 40, 6, "#e9e2cf", bevel=1)
    s.p([(530, 214), (540, 214), (540, 202), (530, 202)], rgb("#d8383f"))
    # Sofá remendado à frente dos armários e caixas
    s.box(10, 262, 138, 26, "#7a4d8c", bevel=3)
    s.box(2, 252, 18, 46, "#8d5da0", bevel=3)
    s.box(136, 252, 18, 46, "#8d5da0", bevel=3)
    s.box(20, 286, 116, 14, "#5f3a70", bevel=2)
    s.box(40, 268, 16, 12, "#f0b92e", bevel=1)
    s.box(566, 292, 56, 36, "#b0793f", bevel=3)
    s.r(590, 292, 8, 36, rgb("#e0c48c"))
    s.text("CAFÉ", 570, 316, rgb("#5b3528"), 1)
    s.lamp(200, 12, "#d8383f", FLOOR + 34, power=0.09)
    s.lamp(440, 12, "#d8383f", FLOOR + 34, power=0.09)
    s.save("quartel_time")


SCENES = [base_heroi, lojinha_dona_marcia, academia_bairro, arena_duelos, balcao_energeticos, hall_ranking, quartel_time]

if __name__ == "__main__":
    wanted = set(sys.argv[1:])
    for scene in SCENES:
        if not wanted or scene.__name__ in wanted:
            scene()
            print("ok", scene.__name__)
