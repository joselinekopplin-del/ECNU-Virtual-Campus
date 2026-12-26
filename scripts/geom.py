"""Shared metric geometry routines. X east, Z south, origin at the ECNU extent centre."""

import gzip, json, sys, math, re
from pathlib import Path

# Optional local build dependency on the delivery laptop. Use the installed package elsewhere.
if sys.platform == "win32" and sys.version_info[:2] == (3, 13) and sys.maxsize>2**32:
    local=Path(__file__).resolve().parents[1]/"tools"/"win64-py313"
    if local.is_dir():
        sys.path.append(str(local))
import numpy as np
from pyproj import Transformer
from shapely import affinity
from shapely.geometry import (
    Polygon,
    LineString,
    Point,
    box,
    MultiPoint,
    MultiPolygon,
    GeometryCollection,
    MultiLineString,
)
from shapely.ops import transform, unary_union, nearest_points, linemerge, substring
from shapely.validation import make_valid
from shapely import set_precision
from math import hypot, cos, sin, pi, atan2

origine = [121.44953, 31.03291]
srs = "+proj=aeqd +lat_0=31.03291 +lon_0=121.44953 +ellps=WGS84 +units=m +no_defs"
projector = Transformer.from_crs(4326, srs, always_xy=True)
inverse = Transformer.from_crs(srs, 4326, always_xy=True)


def project(coord):
    x, n = projector.transform(*coord)
    return [round(x, 3), round(-n, 3)]


def gps(p):
    return [round(x, 7) for x in inverse.transform(p[0], -p[1])]


def dump(f, d, pretty=False):
    Path(f).parent.mkdir(parents=True, exist_ok=True)
    Path(f).write_text(
        json.dumps(
            d,
            indent=2 if pretty else None,
            ensure_ascii=False,
            allow_nan=False,
            separators=None if pretty else (",", ":"),
        ),
        encoding="utf8",
    )


def read(f):
    return json.loads(Path(f).read_text(encoding="utf-8-sig"))


def coord(pt, n=2):
    if hasattr(pt, "coords"):
        pt = pt.coords[0]
    return [round(pt[0], n), round(pt[1], n)]


def points(seq):
    p = []
    for c in seq:
        v = coord(c)
        if not p or p[-1] != v:
            p.append(v)
    return p


def ring(a):
    p = points(a)
    if p and p[0] == p[-1]:
        p = p[:-1]
    return p


def poly(g):
    return [ring(g.exterior.coords), *[ring(h.coords) for h in g.interiors if Polygon(h).area > 0.04]]


def pieces(g, kind=Polygon, mini=0.2):
    if g.is_empty:
        return []
    if isinstance(g, kind):
        return [g] if (g.area if kind is Polygon else g.length) > mini else []
    if hasattr(g, "geoms"):
        return [p for h in g.geoms for p in pieces(h, kind, mini)]
    return []


def lines(g, mini=0.1):
    return pieces(g, LineString, mini)


def largest(g):
    return max(pieces(g), key=lambda x: x.area)


def cleanup(g):
    if not g.is_valid:
        g = g.buffer(0)
    return set_precision(g, 0.005)


def serial(g, mini=0.25):
    return [poly(q) for q in pieces(cleanup(g), Polygon, mini) if len(ring(q.exterior.coords)) >= 3]


def placeRect(x, z, w, d, a=0):
    return affinity.rotate(
        box(x - w / 2, z - d / 2, x + w / 2, z + d / 2), a, origin=(x, z), use_radians=True
    )


def offset(center, a, x, z):
    return (center[0] + cos(a) * x - sin(a) * z, center[1] + sin(a) * x + cos(a) * z)


def rectLocal(center, a, x, z, w, d):
    return placeRect(*offset(center, a, x, z), w, d, a)


def polyLocal(center, a, pts):
    return Polygon([offset(center, a, x, z) for x, z in pts])


def longaxis(g):
    hull = g.minimum_rotated_rectangle
    a, b, c, *_ = list(hull.exterior.coords)
    if math.dist(a, b) < math.dist(b, c):
        a, b = b, c
    return (atan2(b[1] - a[1], b[0] - a[0]) + pi / 2) % pi - pi / 2


def osm(id):
    return "w" + str(id) if str(id).isdigit() else str(id)


data = json.loads(gzip.decompress(Path("data/source/minhang-osm.json.gz").read_bytes()))
ways = data["ways"]
relations = data["relations"]
pnts = {i: [project(x) for x in row["p"]] for i, row in ways.items()}


def pts(id):
    return pnts[osm(id)]


def tags(id):
    i = osm(id)
    return (ways if i.startswith("w") else relations)[i]["t"]


def line(id):
    return LineString(pts(id))


def shape(id):
    i = osm(id)
    if i in ways:
        return cleanup(Polygon(pts(i)))
    outer = []
    inner = []
    for wid, role in relations[i]["w"]:
        if wid in ways and len(pts(wid)) > 2:
            (outer if role != "inner" else inner).append(shape(wid))
    return cleanup(unary_union(outer).difference(unary_union(inner)))


campus = shape(293438840)
# Survey-derived manual anchors, in projected meters. See ASSET_SOURCES.
SOUTH = (19, 659)
WEST = (-456, 334)
SOUTH_A = -0.317
WEST_A = 1.208
SHEET = box(-1160, -1110, 1160, 1110)
folder = Path("public/data")


def pathFor(id):
    i = osm(id)
    return "https://www.openstreetmap.org/" + ("way/" if i[0] == "w" else "relation/") + i[1:]


def rowFor(i):
    return {"osm": i, "source": pathFor(i), "t": tags(i)}


def featureCollection(out, name):
    feats = []
    for props, geom in out:

        def coords(a):
            if isinstance(a[0], (tuple, list)):
                return [coords(b) for b in a]
            return gps(a)

        from shapely.geometry import mapping

        g = mapping(geom)
        g["coordinates"] = coords(g["coordinates"])
        feats.append(dict(type="Feature", geometry=g, properties=props))
    dump(
        "data/geodata/" + name + ".geojson",
        dict(type="FeatureCollection", name=name, attribution=data["attribution"], features=feats),
    )
