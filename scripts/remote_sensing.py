"""Read only the selected 10 m pixels of the public L2A COGs. Rebuild with python scripts/remote_sensing.py."""

import zlib, io, json, sys, concurrent.futures
from pathlib import Path
import numpy as np
import requests, tifffile

# Optional local build dependency on the delivery laptop. Use the installed package elsewhere.
if sys.platform == "win32" and sys.version_info[:2] == (3, 13) and sys.maxsize>2**32:
    local=Path(__file__).resolve().parents[1]/"tools"/"win64-py313"
    if local.is_dir():
        sys.path.append(str(local))
from pyproj import Transformer
from PIL import Image

source = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/51/R/UQ/2025/9/S2B_51RUQ_20250916_0_L2A/"
out = Path("data/source")


def read_range(u, lo, hi):
    for _ in range(3):
        try:
            r = requests.get(u, headers={"Range": f"bytes={lo}-{hi}"}, timeout=40)
            r.raise_for_status()
            if r.status_code == 206 and len(r.content) == hi - lo + 1:
                return r.content
            if r.status_code == 200 and len(r.content) > hi:
                return r.content[lo : hi + 1]
        except requests.RequestException as e:
            print(str(e)[:100])
    raise RuntimeError(f"cannot read {u} {lo}..{hi}")


# Transform a 10 m local grid to the tile projection. Reproject by nearest neighbour.
crs = "+proj=aeqd +lat_0=31.03291 +lon_0=121.44953 +ellps=WGS84 +units=m +no_defs"
tx = Transformer.from_crs(crs, "EPSG:32651", always_xy=True)
x, z = np.meshgrid(np.arange(-1195, 1200, 10.0), np.arange(-1195, 1200, 10.0))
e, n = tx.transform(x, -z)
u, v = ((e - 300000) / 10).astype(int), ((3500040 - n) / 10).astype(int)


def band(b):
    url = source + b + ".tif"
    with tifffile.TiffFile(io.BytesIO(read_range(url, 0, 65535))) as tf:
        page = tf.pages[0]
        assert page.predictor == 2 and int(page.compression) in (8, 32946) and page.dtype == np.uint16
        w = page.tilewidth
        data = np.zeros(u.shape, dtype=np.uint16)
        for a, c in sorted(set(zip((u // w).flat, (v // w).flat))):
            tile = int(c * np.ceil(page.imagewidth / w) + a)
            start, size = page.dataoffsets[tile], page.databytecounts[tile]
            raw = zlib.decompress(read_range(url, start, start + size - 1))
            mat = np.frombuffer(raw, dtype="<u2").reshape(-1, w).cumsum(axis=1, dtype=np.uint16)
            valid = (u // w == a) & (v // w == c)
            data[valid] = mat[v[valid] % w, u[valid] % w]
        return data


def build():
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        red, green, blue, nir = ex.map(band, ["B04", "B03", "B02", "B08"])
    # earthsearch:boa_offset_applied=true in the selected STAC item. Do not subtract it twice.
    rgb = (np.stack([red, green, blue], axis=-1).astype("float32")) * 0.0001
    nr = nir.astype("float32") * 0.0001
    ndvi = (nr - rgb[:, :, 0]) / np.maximum(nr + rgb[:, :, 0], 0.001)
    img = np.clip((np.maximum(rgb, 0) * 3.2) ** 0.69 * 255, 0, 255).astype("uint8")
    Path(".tmp").mkdir(exist_ok=True)
    Image.fromarray(img).save(".tmp/sentinel-preview.png")
    norm = np.clip(ndvi, 0, 1)
    print("NDVI 10%, 50%, 90%", np.percentile(norm, [10, 50, 90]).round(2))
    assert norm.std() > 0.07
    Image.fromarray(np.rint(norm * 255).astype("uint8")).save(out / "vegetation-20250916.png")
    (out / "vegetation.json").write_text(
        json.dumps(
            {
                "attribution": "Contains modified Copernicus Sentinel data 2025",
                "url": source,
                "product": "S2B_51RUQ_20250916_0_L2A",
                "boundsXZ": [-1200, -1200, 1200, 1200],
                "resolutionM": 10,
                "normalization": "8 bit clamp((B08-B04)/(B08+B04),0,1) (BOA offset already applied by the COG producer)",
                "purpose": "broad vegetation coverage only, not building boundaries",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    build()
