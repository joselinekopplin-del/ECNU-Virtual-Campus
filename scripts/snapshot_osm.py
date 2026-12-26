"""Store a small reproducible ODbL extract, stripping changeset/user metadata.
From project root, pass a local .osm file or --refresh for an explicit update.
"""

import gzip, xml.etree.ElementTree as ET, json, sys
from pathlib import Path
from urllib.request import Request, urlopen

url = "https://api.openstreetmap.org/api/0.6/map?bbox=121.438,31.022,121.462,31.044"
dest = Path("data/source/minhang-osm.json.gz")


def tags(el):
    return {t.get("k"): t.get("v") for t in el.findall("tag") if t.get("k") in keep}


keep = set(
    "name name:zh name:en natural waterway water bridge width height building building:levels building:part railway highway sidewalk layer service tunnel bicycle maxheight motor_vehicle gauge electrified leisure access amenity landuse ref barrier foot area sport surface type smoothness covered".split()
)


def main(src):
    buf = (
        urlopen(
            Request(url, headers={"User-Agent": "ECNU Virtual Campus student model/1.0"}), timeout=60
        ).read()
        if src == "--refresh"
        else Path(src).read_bytes()
    )
    root = ET.fromstring(buf)
    nodes = {n.get("id"): [float(n.get("lon")), float(n.get("lat"))] for n in root.findall("node")}
    rel = {
        "r" + r.get("id"): {
            "t": tags(r),
            "w": [
                ["w" + m.get("ref"), m.get("role")]
                for m in r.findall("member")
                if m.get("type") == "way"
            ],
        }
        for r in root.findall("relation")
        if tags(r).get("type") == "multipolygon"
    }
    members = set(w for r in rel.values() for w, _ in r["w"])
    ways = {}
    for w in root.findall("way"):
        i = "w" + w.get("id")
        t = tags(w)
        if i not in members and not set(t).intersection(
            "natural waterway bridge building railway highway leisure amenity landuse barrier".split()
        ):
            continue
        ways[i] = {"t": t, "p": [nodes[x.get("ref")] for x in w.findall("nd")]}
    assert "w293438840" in ways and len(ways) > 100
    data = dict(
        source=url,
        attribution="© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright",
        ways=ways,
        relations=rel,
    )
    dest.write_bytes(
        gzip.compress(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf8"), mtime=0
        )
    )
    print(dest, len(ways), "lines,", len(rel), "area relations")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Specify path to .osm or --refresh")
    main(sys.argv[1])
