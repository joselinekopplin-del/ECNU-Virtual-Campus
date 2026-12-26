"""Download selected CC0 PBR source maps. Checksums come from the Poly Haven file manifest."""

import requests, json, hashlib, concurrent.futures, time
from pathlib import Path

folder = Path("data/materials")
folder.mkdir(parents=True, exist_ok=True)


def req(url):
    for i in range(3):
        try:
            r = requests.get(
                url,
                timeout=60,
                headers={"User-Agent": "ECNU Virtual Campus / local educational visualization"},
            )
            r.raise_for_status()
            return r
        except requests.RequestException:
            if i == 2:
                raise
            time.sleep(0.5 + i)


def get(item):
    name, layer = item
    file = Path(".tmp") / name
    info = (
        json.loads(file.read_bytes())
        if file.exists()
        else req("https://api.polyhaven.com/files/" + name).json()
    )
    k = info[layer]["1k"]["jpg"]
    path = folder / (name + "_" + layer + ".jpg")
    if not path.exists() or hashlib.md5(path.read_bytes()).hexdigest() != k["md5"]:
        data = req(k["url"]).content
        assert hashlib.md5(data).hexdigest() == k["md5"]
        path.write_bytes(data)
    return dict(
        name=name,
        layer=layer,
        file=path.name,
        url=k["url"],
        asset="https://polyhaven.com/a/" + name,
        license="CC0 1.0",
        md5=k["md5"],
    )


if __name__ == "__main__":
    jobs = [
        (n, "Diffuse")
        for n in [
            "grass_ground",
            "leafy_grass",
            "clean_asphalt",
            "precast_stone_paving",
            "brick_wall_003",
            "concrete_wall_006",
        ]
    ]
    jobs.extend(
        (n, k) for n in ["tree_small_02", "jacaranda_tree"] for k in ("leaves_diff", "leaves_alpha")
    )
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        rows = list(pool.map(get, jobs))
    (folder / "manifest.json").write_text(json.dumps(rows, indent=2))
