"""Generate a twig mask with continuous petioles, hierarchical leaflets and a small central vein.
This is a procedural 3D plant texture. Positions and azimuths are repeatable.
"""

from PIL import Image, ImageDraw
from pathlib import Path
import random, math
import numpy as np
from math import sin, cos, atan2, pi

r = random.Random(225)
s = 3
n = 768 * s
canvas = Image.new("RGBA", (n, n), (144, 144, 144, 0))
d = ImageDraw.Draw(canvas)


def vec(p, t, l):
    return p[0] + math.cos(t) * l, p[1] + math.sin(t) * l


def pix(p):
    return (round(p[0] * s), round(p[1] * s))


def seg(a, b, w, c):
    d.line([pix(a), pix(b)], fill=(c, c, c, 255), width=max(1, round(w * s)))


def leaf(a, t, size):
    t = t + r.uniform(-0.33, 0.33)
    c = r.randint(124, 249)
    w = size * r.uniform(0.19, 0.34)
    b = vec(a, t, size)
    u = vec(a, t, size * 0.46)
    v = vec(a, t, size * 0.67)
    m = vec(u, t + pi / 2, w * 0.19)
    for sign in [-1, 1]:
        color = round(c * (0.84 if sign == 1 else 1))
        pts = [
            a,
            vec(vec(a, t, size * 0.19), t + sign * pi / 2, w * 0.74),
            vec(u, t + sign * pi / 2, w),
            vec(v, t + sign * pi / 2, w * 0.84),
            b,
            m,
        ]
        d.polygon([pix(p) for p in pts], fill=(color, color, color, 255))
    seg(a, b, 0.97, min(255, c + 12))


def sprig(p, a, l, width):
    end = vec(p, a, l)
    seg(p, end, width, 128)
    count = max(3, int(l / 21))
    for i in range(count):
        t = (i + 0.3) / count
        root = vec(p, a, l * t)
        for sign in (-1, 1):
            angle = a + sign * r.uniform(0.66, 1.47)
            b = vec(root, angle, l * 0.048)
            seg(root, b, 1.1, 136)
            leaf(b, angle, r.uniform(25, 54) * (0.95 - 0.22 * t))
    leaf(end, a, r.uniform(26, 66))


base = (381, 770)
for main in range(3):
    ang = -pi / 2 + (main - 1) * 0.62
    a = vec(base, -pi / 2, 72 + main * 17)
    seg(base, a, 5.4, 109)
    length = [418, 543, 430][main]
    b = vec(a, ang, length)
    seg(a, b, 4.1, 110)
    for j in range(5):
        pos = vec(a, ang, length * (0.12 + j * 0.172))
        for sign in (-1, 1):
            orient = ang + sign * r.uniform(0.49, 1.32)
            twig = r.uniform(99, 164) * (1.1 - 0.041 * j)
            q = vec(pos, orient, twig + 35)
            if q[0] < 32 or q[0] > 736 or q[1] < 58:
                continue
            sprig(pos, orient, twig, 2.36)
    sprig(vec(a, ang, length * 0.88), ang, 104, 2.25)
im = canvas.resize((512, 512), Image.Resampling.LANCZOS)
im.save("public/textures/shoot.webp", quality=96, method=6)
