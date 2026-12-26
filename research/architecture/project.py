"""Rebuild the landmark footprints from the projected OSM source.
Run from the repository root with Python and Node 24+.
"""

import sys, json, subprocess
from pathlib import Path

sys.path.insert(0, ".")
from scripts.geom import (
    shape,
    pts,
    coord,
    ring,
    SOUTH,
    SOUTH_A,
    WEST,
    WEST_A,
    Polygon,
    dump,
    read,
    unary_union,
    pathFor,
    longaxis,
)

ROOT = Path("research/architecture")
assert ROOT.is_dir(), "run from ECNU-Virtual-Campus"
inputs = {}
for kind, ids, height in [
    ("library", [544282891, 288251901], 52),
    ("physics", [288190697], 18.8),
    ("optics", [535583343], 24.7),
]:
    inputs[kind] = dict(
        rings=[ring(pts(i)) for i in ids],
        center=coord(shape(ids[0]).centroid),
        angle=0,
        lod=1,
        height=height,
        source=[pathFor(i) for i in ids],
    )
for kind, pt, angle, height in [("southgate", SOUTH, SOUTH_A, 8.6), ("westgate", WEST, WEST_A, 11.8)]:
    inputs[kind] = dict(rings=[], center=pt, angle=angle, height=height, lod=1)
# For the two riverside buildings, follow the same simplified coordinates used by the viewer.
for kind, wid, height in [("union", 288190703, 14), ("xiayu", 293675413, 15.4)]:
    g = shape(wid)
    inputs[kind] = dict(
        rings=[ring(g.exterior.coords)],
        center=coord(g.centroid),
        angle=round(longaxis(g), 6),
        height=height,
        lod=1,
        source=[pathFor(wid)],
    )
js = """
import {getLandmarkFootprints} from './src/scene/landmarks/plan.ts';
let src='';for await(const part of process.stdin)src+=part;
const out={}; for (const [k,c] of Object.entries(JSON.parse(src))) {
  out[k]=getLandmarkFootprints(k,c).map(loop=>loop.map(row=>row.map(n=>+n.toFixed(3))));
}
console.log(JSON.stringify(out))
"""
result = subprocess.run(
    ["node", "--input-type=module", "-e", js],
    input=json.dumps(inputs),
    text=True,
    encoding="utf8",
    capture_output=True,
)
if result.returncode:
    raise RuntimeError(result.stderr)
data = json.loads(result.stdout)
for kind, rings in data.items():
    for i, loop in enumerate(rings):
        p = Polygon(loop)
        assert p.is_valid and p.area > 0.15, (kind, i, p)
    shape2 = unary_union([Polygon(loop) for loop in rings])
    print(
        f"{kind:10s} {len(rings)} solids | area {shape2.area:.1f} | bounds {', '.join(f'{v:.1f}' for v in shape2.bounds)}"
    )
dump(ROOT / "solid.json", data)
dump(ROOT / "inputs.json", inputs)
