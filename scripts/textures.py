"""Bake two tileable detail atlases and a clustered-leaf alpha texture from CC0 inputs."""

from pathlib import Path
import sys, os, subprocess, math, shutil
import numpy as np, cv2
from PIL import Image

materials = Path("data/materials")
out = Path("public/textures")
temp = Path(".tmp")
temp.mkdir(exist_ok=True)


def read(n):
    return np.array(Image.open(materials / (n + ".jpg")).convert("L")).astype(np.float32) / 255


def grey(n, pwr=0.145):
    a = read(n + "_Diffuse")
    return np.clip(0.5 + (a - np.mean(a)) * pwr / np.std(a), 0, 1)


def encode(img, name):
    src = temp / (name + ".png")
    img.save(src)
    exe = (
        Path("node_modules/@gpu-tex-enc/basis/bin/win32-x64/basisu.exe")
        if os.name == "nt"
        else Path("node_modules/@gpu-tex-enc/basis/bin/linux-x64/basisu")
    )
    if not exe.is_file():
        raise RuntimeError("Install @gpu-tex-enc/basis")
    subprocess.run(
        [
            str(exe),
            "-file",
            str(src),
            "-ktx2",
            "-uastc",
            "-uastc_level",
            "2",
            "-uastc_rdo_l",
            "1.6",
            "-linear",
            "-mipmap",
            "-max_threads",
            "8",
            "-output_file",
            str(out / (name + ".ktx2")),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
    )
    print(name, (out / (name + ".ktx2")).stat().st_size)


def main():
    # Three independent texture layers per RGB image, sampled as linear data in the material shader.
    g = grey("grass_ground", 0.135)
    # Second grass sample is de-correlated to mitigate repeats across large fields.
    wild = grey("leafy_grass", 0.18)
    paving = grey("precast_stone_paving", 0.09)
    asphalt = grey("clean_asphalt", 0.145)
    brick = grey("brick_wall_003", 0.125)
    cast = grey("concrete_wall_006", 0.12)
    encode(
        Image.fromarray(
            np.rint(np.stack([g * 0.65 + wild * 0.35, asphalt, paving], axis=-1) * 255).astype("uint8")
        ),
        "ground",
    )
    encode(
        Image.fromarray(np.rint(np.stack([brick, cast, wild], axis=-1) * 255).astype("uint8")),
        "structure",
    )
    # Leaf clusters are layered as three-dimensional, wind-displaced branch cards at runtime.
    rng = np.random.default_rng(97)
    sheets = []
    for k in ["tree_small_02", "jacaranda_tree"]:
        alpha = read(k + "_leaves_alpha")
        luminance = read(k + "_leaves_diff")
        n = luminance[alpha > 0.7]
        rgb = np.clip((luminance - n.mean()) / max(n.std(), 0.04) * 0.12 + 0.72, 0.31, 1)
        shapes = (
            [(35, 20, 216, 500), (50, 515, 259, 980), (473, 238, 628, 762), (320, 517, 477, 970)]
            if k == "tree_small_02"
            else [(8, 9, 487, 493), (505, 4, 1022, 501), (5, 520, 492, 1015), (548, 530, 1024, 1018)]
        )
        for x0, y0, x1, y1 in shapes:
            a = alpha[y0:y1, x0:x1].copy()
            a[[0, 1, -1, -2], :] = 0
            a[:, [0, 1, -1, -2]] = 0
            sheets.append((a, rgb[y0:y1, x0:x1]))
    n = 1024
    acc = np.zeros((n, n), dtype="float32")
    val = np.zeros_like(acc)
    for i in range(51):
        alpha, col = sheets[
            int(rng.choice([0, 1, 2, 3, 4, 5, 6, 7], p=[0.24, 0.14, 0.14, 0.21, 0.07, 0.06, 0.07, 0.07]))
        ]
        h, w = alpha.shape
        a = rng.random() * math.tau
        radius = rng.uniform(0.05, 0.88) ** 0.66
        x, y = (
            int(n * (0.5 + 0.337 * radius * math.cos(a))),
            int(n * (0.5 + 0.337 * radius * math.sin(a))),
        )
        size = rng.uniform(0.16, 0.32) * n
        tr = cv2.getRotationMatrix2D((w * 0.5, h * 0.5), rng.random() * 360, size / max(w, h))
        tr[0, 2] += x - w * 0.5
        tr[1, 2] += y - h * 0.5
        l = max(0, int(x - size * 0.73))
        r = min(n, int(x + size * 0.73) + 1)
        b = max(0, int(y - size * 0.73))
        t = min(n, int(y + size * 0.73) + 1)
        tr[0, 2] -= l
        tr[1, 2] -= b
        m = cv2.warpAffine(alpha, tr, (r - l, t - b))
        c = cv2.warpAffine(col, tr, (r - l, t - b)) * rng.uniform(0.78, 1.22)
        acc[b:t, l:r] = m + acc[b:t, l:r] * (1 - m)
        val[b:t, l:r] = m * c + val[b:t, l:r] * (1 - m)
    lum = val / np.maximum(0.01, acc)
    grow = lum.copy()
    for i in range(6):
        grow = np.where(acc > 0.45, lum, cv2.dilate(grow, np.ones((3, 3), "uint8")))
    detail = np.clip(grow, 0.28, 1)
    rgba = np.stack([detail, detail, detail, acc], -1)
    img = Image.fromarray(np.rint(np.clip(rgba, 0, 1) * 255).astype("uint8")).resize(
        (512, 512), Image.Resampling.LANCZOS
    )
    img.save(out / "canopy.webp", quality=93, method=6)


if __name__ == "__main__":
    main()
