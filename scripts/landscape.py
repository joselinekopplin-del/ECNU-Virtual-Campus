"""Resolve non-overlapping surfaces, tree corridors and soft contact occlusion.
Only the broad vegetation pattern is informed by Sentinel-2. Individual plant locations are estimates.
"""

from geom import *
from precincts import *
from grounds import deckPoly
from shapely.prepared import prep
from shapely import STRtree
from PIL import Image
import cv2, random
from collections import Counter
from scipy.ndimage import map_coordinates


def polyset(polys):
    return unary_union([Polygon(p[0], p[1:]).buffer(0) for p in polys if p and len(p[0]) >= 3])


def strip(line, r):
    return line.buffer(r, quad_segs=4, join_style="round", cap_style="round")


def simple(g, t=0.06):
    return cleanup(g).simplify(t, preserve_topology=True)


def listPolys(g, threshold=0.2):
    return serial(simple(g), threshold)


def main():
    world = read("public/data/campus.json")
    blocked = polyset([g for p in world["buildings"] for g in p["solids"]])
    outside = unary_union([Polygon(k).buffer(0) for k, h in world["context"]])
    sport = polyset([g for p in world["fields"] for g in p["rings"]])
    water = polyset(world["water"])
    deck = unary_union([deckPoly(d) for d in world["decks"]])
    grass = polyset(world["lawns"])
    rail = unary_union([LineString(r) for r in world["rail"]])
    # Keep asphalt under aprons but away from water. Bridges have their own raised decks.
    extent = box(-1090, -1050, 1090, 1050)
    railSource = (
        read("data/source/underpasses.json")
        if Path("data/source/underpasses.json").exists()
        else dict(cuts=[], reserves=[])
    )
    railCut = polyset(railSource["cuts"])
    railMargin = polyset(railSource["reserves"])
    dry = extent.difference(water).difference(deck.buffer(-0.10, join_style="mitre")).difference(railCut)
    pv = campus.buffer(6)
    drives = []
    walk = []
    city = []
    side = []
    street = []
    cherry = []
    for r in world["roads"]:
        g = LineString(r["p"])
        (
            cherry
            if r["kind"] == "sakura"
            else city
            if r["kind"] == "city"
            else walk
            if r["kind"] == "path"
            else drives
        ).append(strip(g, r["width"] / 2))
        if r["kind"] in ["drive", "city"] and r["width"] >= 6.4 and not r["bridge"]:
            side.append(strip(g, r["width"] / 2 + (1.75 if r["kind"] == "drive" else 2.2)))
        if r["walk"]:
            street.append(g)
    roads = unary_union(drives + city)
    redway = unary_union(cherry)
    rmask = roads.union(unary_union(walk + cherry))
    pavement = unary_union(side)
    tiles = {}
    # Let terrace paving completely cover the fork at the south entrance except traffic lanes.
    surfaces = unary_union(
        [Polygon(p[0], p[1:]).buffer(0) for k, p in world["terraces"] if k in ["stone", "parking"]]
    )
    skirt = blocked.buffer(3.05, quad_segs=2, join_style="mitre", mitre_limit=2)
    # Make only short, unobstructed paved forecourts along measured exterior walls.
    # These apron polygons are decorative surfaces, never new graph edges.
    entryPad = []
    opening = []
    if Path("public/models/manifest.json").is_file():
        for sign in read("public/models/manifest.json")["signs"]:
            if sign.get("round"):
                continue
            p = sign["p"]
            a = sign["a"]
            start = Point(offset(p, a, 0, 2.3))
            door = rectLocal(p, a, 0, 1.9, min(14, max(5.5, sign["w"] + 2.4)), 5.5)
            if not water.intersects(door):
                entryPad.append(door)
            end = nearest_points(start, rmask)[1]
            l = LineString([start, end])
            if (
                1 < l.length < 23
                and not l.intersects(blocked.buffer(0.25))
                and not l.intersects(water.buffer(0.45))
            ):
                entryPad.append(strip(l, 1.84))
                opening.append(strip(l, 3.1))
            opening.append(rectLocal(p, a, 0, 4, sign["w"] + 4, 11.2))
    entryPad.extend(
        [
            placeRect(-341, 211, 24, 11, 0),
            placeRect(-346, 182, 21, 9, 0),
            placeRect(27, 110, 24, 9, -0.32),
            placeRect(-18, 54, 20, 8, -0.59),
        ]
    )
    # The south plaza serves a terrace on the physics building. The four lecture lobbies face one another.
    entryPad.extend(
        [
            rectLocal((-209.34, 479.35), -0.317, 3.1, 25.15, 21.3, 16.3),
            placeRect(-420, -197, 15, 19, 0.025),
            placeRect(-425, -208, 14, 15, 0.05),
            placeRect(28, 102, 21, 24, -0.32),
            placeRect(4, 46, 27, 14, -0.448),
            placeRect(-345, 211, 22, 12, -0.13),
            placeRect(-344, 182, 26, 11, -0.134),
        ]
    )
    surfaces = unary_union([surfaces, *entryPad]).difference(water.buffer(0.22))
    # The grass at the inside of the administration curve is distinct from the paved outer loop.
    adminLawn = Polygon(
        [
            (109, 547),
            (113, 541),
            (137, 541),
            (141.7, 546),
            (141.7, 575.6),
            (136.8, 577.5),
            (126, 574.9),
            (117, 568.4),
            (109.7, 559),
        ]
    )
    surfaces = surfaces.difference(adminLawn)
    grass = grass.union(adminLawn)
    asphalt = roads.intersection(dry).difference(blocked).difference(sport.buffer(0.32))
    tiles["asphalt"] = asphalt
    foot = (
        unary_union(walk)
        .intersection(dry)
        .difference(surfaces)
        .difference(roads)
        .difference(blocked)
        .difference(sport)
    )
    tiles["walk"] = foot.difference(redway)
    tiles["sakura"] = redway.intersection(dry).difference(roads).difference(blocked)
    stone = surfaces.intersection(dry).difference(roads).difference(blocked).difference(sport)
    tiles["stone"] = stone
    kerbs = pavement.intersection(dry).difference(unary_union([surfaces, rmask, blocked, sport]))
    tiles["side"] = kerbs
    tiles["apron"] = skirt.intersection(dry).difference(
        unary_union([surfaces, pavement, rmask, blocked, sport])
    )
    streets = unary_union([rmask, pavement])
    dryland = box(-2400, -2400, 2400, 2400).difference(water).difference(railCut)
    out = {
        "master": masterGate,
        "masterAngle": masterAngle,
        "summer": XiayuCenter,
        "flowerHill": serial(flowerHill),
        "ground": listPolys(dryland, 2),
        "cover": {k: listPolys(g, 0.35) for k, g in tiles.items()},
    }
    # A slim slab below each building keeps the ground floor in contact even at extreme camera pitch.
    out["railCuts"] = railSource["cuts"]
    out["bankEdges"] = [
        points(s.coords)
        for s in lines(
            water.boundary.difference(deck.buffer(0.47)).difference(unary_union(bankReservations())), 0.3
        )
    ]
    out["plinth"] = listPolys(
        blocked.buffer(0.36, join_style="mitre", mitre_limit=1.8).difference(water)
    )
    out["rail"] = listPolys(
        rail.buffer(2.9, cap_style="flat").intersection(extent).difference(rmask).difference(railCut)
    )
    print("Road coverage:", {k: round(v.area) for k, v in tiles.items()}, flush=True)
    dump("data/geodata/surfaces.json", out)
    rng = random.Random(20261226)
    trees = []
    lamps = []
    extras = []
    cell = {}
    planting_reserve = unary_union(
        [
            *opening,
            railMargin,
            parkingSouth.buffer(1.8),
            *bankReservations(),
            gateVoid.buffer(2),
            XiayuSquare.buffer(1),
            rectLocal(SOUTH, SOUTH_A, 0, 2, 120, 58),
            rectLocal(WEST, WEST_A, 0, -30, 56, 135),
            placeRect(350, -167, 52, 38, -0.32),
            placeRect(-118, -668, 30, 32, -0.29),
            placeRect(-65, 356, 61, 166, -0.31),
            placeRect(-135, 227, 58, 81, -0.31),
            placeRect(-337, 205, 22, 30),
            placeRect(-254, 197, 30, 50),
        ]
    )
    site = prep(campus)
    reserve = prep(grass.buffer(-0.6))
    margins = prep(campus.buffer(80))
    bad = unary_union(
        [
            skirt,
            water.buffer(1.6),
            deck.buffer(2.2),
            streets.buffer(0.78),
            surfaces.buffer(0.3),
            sport.buffer(2.1),
            rail.buffer(4.8),
            planting_reserve,
            outside.buffer(2.5),
        ]
    )
    bad = prep(bad)
    noProps = prep(
        unary_union(
            [
                blocked.buffer(1.3),
                water.buffer(1.0),
                deck.buffer(1),
                rmask.buffer(0.16),
                sport.buffer(0.75),
                rail.buffer(3),
                planting_reserve,
            ]
        )
    )
    noRim = prep(
        unary_union(
            [
                water.buffer(0.65),
                blocked.buffer(1.2),
                deck.buffer(0.1),
                rmask.buffer(0.2),
                sport.buffer(0.7),
                rail.buffer(2.7),
            ]
        )
    )
    nearShore = prep(water.buffer(10.5))
    blossom = prep(
        LineString(blossomPath())
        .buffer(42)
        .union(LineString([(-221, 553), (-130, 529), (-38, 491)]).buffer(19))
        .union(placeRect(91, 55, 103, 230, -0.3))
        .union(placeRect(41, 308, 27, 100, -0.25))
    )
    redwoods = prep(Polygon([(-202, -72), (-55, -40), (-44, -24), (-131, -8), (-189, -15), (-233, 12)]))

    # Spatial hash prevents stems, seats and streetlights from occupying the same point.
    def near(x, z, r):
        a, b = math.floor(x / 8), math.floor(z / 8)
        for i in range(a - 2, a + 3):
            for j in range(b - 2, b + 3):
                for cx, cz, bw in cell.get((i, j), []):
                    if (x - cx) ** 2 + (z - cz) ** 2 < (r + bw) ** 2:
                        return True
        return False

    def add(x, z, r):
        cell.setdefault((math.floor(x / 8), math.floor(z / 8)), []).append((x, z, r))

    def plant(x, z, h, typ=-1, gap=1.5, fixed=False):
        p = Point(x, z)
        if near(x, z, gap) or (noRim if fixed else bad).contains(p):
            return
        if typ < 0:
            if blossom.contains(p) and nearShore.contains(p):
                typ = 2
            elif redwoods.contains(p):
                typ = 3
            else:
                typ = rng.choices([0, 1, 2, 3, 4], [45, 23, 3, 12, 17])[0]
        if typ == 2:
            h *= 0.82
        if typ == 3:
            h *= 1.35
        width = h * ([0.69, 0.82, 0.94, 0.33, 0.58, 0.98][typ]) * rng.uniform(0.87, 1.14)
        add(x, z, gap)
        trees.append(
            [round(x, 2), round(z, 2), round(h, 2), round(width, 2), typ, round(rng.random(), 3)]
        )

    def prop(x, z, a, k):
        if noProps.contains(Point(x, z)) or near(x, z, 0.78):
            return
        add(x, z, 0.9)
        if k == "lamp":
            lamps.append([round(x, 2), round(z, 2), round(a, 3)])
        else:
            extras.append([k, round(x, 2), round(z, 2), round(a, 3)])

    # Planted steps by the summer dining hall and the north river bank.
    qx, qz = riverToWorld(154.4, -28.65)
    trees.append([round(qx, 3), round(qz, 3), 5.8, 4.6, 2, 0.403])
    add(qx, qz, 2.5)
    for g in [
        LineString(blossomPath()),
        LineString(
            [
                (-390, -366),
                (-361, -363),
                (-311, -358),
                (-238, -346),
                (-186, -334),
                (-124, -309),
                (-82, -286),
                (-32, -248),
                (26, -201),
            ]
        ),
    ]:
        for i, delta in enumerate(np.arange(3.0, g.length, 5.95)):
            a, b = g.interpolate(delta - 1), g.interpolate(delta + 1)
            phi = atan2(b.y - a.y, b.x - a.x)
            base = g.interpolate(delta).coords[0]
            for side in [-1, 1]:
                q = offset(base, phi, 0, side * rng.uniform(2.05, 2.8))
                if not planting_reserve.contains(Point(q)):
                    plant(*q, rng.uniform(5.6, 9.2), 2, 1.83, True)
    # Ginkgo grove between the two approach lanes inside the south entrance.
    for u in np.arange(-16, 17, 5.2):
        for d in np.arange(-145, -42, 5.8):
            q = offset(SOUTH, SOUTH_A, u + rng.uniform(-0.9, 0.9), d + rng.uniform(-1.4, 1.4))
            plant(*q, rng.uniform(9.4, 14.1), 4, 1.92)
    for idx, u in enumerate([26.5, 38.8, 44.9, 51.9, 65.1]):
        qx, qz = riverToWorld(u, -2.22)
        trees.append(
            [
                round(qx, 3),
                round(qz, 3),
                round(6.1 + 0.27 * sin(idx), 3),
                round(3.27 + 0.12 * cos(idx), 3),
                2,
                0.28 + idx * 0.14,
            ]
        )
        add(qx, qz, 1.6)
    # Formal allees, darker plane trees along the central axis.
    for i in [
        205195916,
        68313508,
        1013082419,
        1013082421,
        131648567,
        131648489,
        131648490,
        131648496,
        205196350,
    ]:
        l = line(i)
        for side in (-1, 1):
            w = next(r["width"] for r in world["roads"] if r["id"] == osm(i))
            for dist in np.arange(7, l.length, 9.0):
                x, z = l.interpolate(dist).coords[0]
                a = atan2(
                    *(
                        np.array(l.interpolate(dist + 2).coords[0])
                        - np.array(l.interpolate(dist - 2).coords[0])
                    )[::-1]
                )
                x, z = offset((x, z), a, 0, side * (w / 2 + 3.6))
                if site.contains(Point(x, z)):
                    plant(x, z, rng.uniform(9.7, 14.2), 0, 2.7)
    for zz in [19, 31]:
        for xx in [-15, 0, 15, 30, 56, 71, 86]:
            p = offset((-178.76, 226.26), SOUTH_A, xx, zz)
            plant(*p, rng.uniform(4.2, 5.2), 4, 1.7, True)
    support = prep(campus.buffer(3))
    for r in world["roads"]:
        if not r["walk"] or r["bridge"]:
            continue
        l = LineString(r["p"])
        if l.length < 8:
            continue
        isWalk = r["kind"] == "path"
        for j, d in enumerate(np.arange(6.2, l.length - 2, 22.5 if isWalk else 26.0)):
            a = np.array(l.interpolate(d - 1).coords[0])
            b = np.array(l.interpolate(d + 1).coords[0])
            ang = atan2(b[1] - a[1], b[0] - a[0])
            p = l.interpolate(d).coords[0]
            if not support.contains(Point(p)):
                continue
            for k in [(-1 if j % 2 == 0 else 1)] if isWalk or r["width"] < 8 else [-1, 1]:
                pos = offset(p, ang, 0, k * (r["width"] / 2 + 0.82))
                prop(*pos, ang if k == -1 else ang + pi, "lamp")
                if j % 4 == 2:
                    prop(
                        *offset(p, ang, 6, k * (r["width"] / 2 + 1.45)),
                        ang if k == -1 else ang + pi,
                        "bin",
                    )
                if j % 3 == 1:
                    prop(
                        *offset(p, ang, -4, k * (r["width"] / 2 + 1.62)),
                        ang if k == -1 else ang + pi,
                        "bench",
                    )
                if j == 0 and not isWalk:
                    prop(
                        *offset(p, ang, 4, k * (r["width"] / 2 + 1.4)),
                        ang if k == -1 else ang + pi,
                        "sign",
                    )
        if not isWalk:
            for s in (-1, 1):
                for d in np.arange(6, l.length - 2, 9.25):
                    a = np.array(l.interpolate(d - 1).coords[0])
                    b = np.array(l.interpolate(d + 1).coords[0])
                    ang = atan2(b[1] - a[1], b[0] - a[0])
                    xy = offset(
                        l.interpolate(d).coords[0],
                        ang,
                        0,
                        s * (r["width"] * 0.5 + 3.4 + rng.uniform(0, 0.6)),
                    )
                    plant(*xy, rng.uniform(7.1, 11.3), -1, 2.25)
    for g in pieces(water):
        for l in [g.exterior, *g.interiors]:
            for d in np.arange(3, l.length - 2, 6.9):
                p = l.interpolate(d)
                a, b = np.array(l.interpolate(d - 1).coords[0]), np.array(l.interpolate(d + 1).coords[0])
                if not support.contains(p):
                    continue
                ang = atan2(b[1] - a[1], b[0] - a[0])
                for k in [-1, 1]:
                    x, z = offset(p.coords[0], ang, 0, k * rng.uniform(2.2, 4.5))
                    plant(x, z, rng.uniform(6.4, 10.5), 2 if blossom.contains(p) else -1, 1.95)
    ndvi = np.asarray(Image.open("data/source/vegetation-20250916.png"), dtype="float32") / 255
    candidates = np.random.default_rng(42).uniform(-976, 976, (69000, 2))
    values = map_coordinates(
        ndvi, [(candidates[:, 1] + 1195) / 10, (candidates[:, 0] + 1195) / 10], order=1
    )
    for (x, z), v in zip(candidates, values):
        p = Point(x, z)
        inside = site.contains(p)
        if not inside and (not margins.contains(p) and rng.random() > 0.18):
            continue
        if reserve.contains(p) and not nearShore.contains(p):
            continue
        if rng.random() > (0.053 + 0.79 * max(v - 0.18, 0) ** 0.91) * (1.0 if inside else 0.60):
            continue
        h = rng.uniform(5.2, 13.6)
        plant(x, z, h, -1, 1.8 + 0.069 * h)
    # Shrubs are concentrated at the edges of buildings and banks.
    for q in pieces(blocked):
        if q.area < 200:
            continue
        for d in np.arange(2, q.exterior.length - 2, 3.1):
            if rng.random() < 0.34:
                continue
            a = q.exterior.interpolate(d - 1).coords[0]
            b = q.exterior.interpolate(d + 1).coords[0]
            ang = atan2(b[1] - a[1], b[0] - a[0])
            p = q.exterior.interpolate(d).coords[0]
            for k in [-1, 1]:
                x, z = offset(p, ang, 0, k * 4.6)
                plant(x, z, rng.uniform(0.72, 1.87), 5, 0.68)
    # A winding belt of broadleaf trees and low waterside bushes between island banks.
    island = shape(293675428)
    for i in range(380):
        x, z = rng.uniform(-220, -98), rng.uniform(-20, 47)
        if not island.contains(Point(x, z)):
            continue
        if i < 130:
            plant(x, z, rng.uniform(6.1, 13.6), rng.choice([0, 1, 3]), 1.71)
        else:
            plant(x, z, rng.uniform(1.15, 2.9), 5, 0.9)
    for i in range(450):
        # Tree groups flanking the gate plaza, away from the carriageways.
        x, z = offset(SOUTH, SOUTH_A, rng.choice([-1, 1]) * rng.uniform(30, 62), rng.uniform(-117, -9))
        plant(x, z, rng.uniform(7.2, 13.7), rng.choice([0, 0, 1, 3]), 2.24)
    # Open sightline across the flower garden to the north end of the cultural walk.
    sight = LineString([masterGate, (22, -119)]).buffer(7)
    trees = [
        t for t in trees if not sight.contains(Point(t[:2])) and not railMargin.contains(Point(t[:2]))
    ]
    lamps = [t for t in lamps if not railMargin.contains(Point(t[:2]))]
    extras = [t for t in extras if not railMargin.contains(Point(t[1:3]))]
    # Preserve the seasonal flowering beds in the monolith's forecourt.
    dump("public/data/landscape.json", dict(trees=trees, lamps=lamps, props=extras))
    print(
        "Trees, lamps, furniture",
        len(trees),
        len(lamps),
        Counter(q[0] for q in extras),
        Counter(t[4] for t in trees),
        flush=True,
    )
    # Precompute contact occlusion using distance fields. Real-time directional shadows remain separate.
    size = 3072
    span = 2048
    scale = size / span

    def raster(g):
        m = np.zeros((size, size), dtype=np.uint8)
        for v in pieces(g):
            pts = [
                np.rint((np.asarray(r.coords) + span * 0.5) * scale).astype("int32")
                for r in [v.exterior, *v.interiors]
            ]
            cv2.fillPoly(m, pts, 255)
        return m

    def falloff(g, r1, r2):
        d = cv2.distanceTransform(255 - raster(g), cv2.DIST_L2, 3)
        return 0.28 * np.exp(-d / (scale * r1)) + 0.72 * np.exp(-d / (scale * r2))

    shadow = (
        falloff(blocked, 2.2, 9.5) * 0.37
        + falloff(water, 1.4, 3.8) * 0.29
        + falloff(rmask, 0.3, 1.1) * 0.08
    )
    treesAO = np.zeros((size, size), "uint8")
    for x, z, h, w, kind, seed in trees:
        cv2.circle(
            treesAO,
            (round((x + span * 0.5) * scale), round((z + span * 0.5) * scale)),
            max(1, round(w * 0.43 * scale)),
            119 if kind != 5 else 66,
            -1,
        )
    shadow += cv2.GaussianBlur(treesAO, (0, 0), sigmaX=1.9 * scale).astype("float32") / 255
    canopy = cv2.resize(ndvi[18:222, 18:222], (size, size), interpolation=cv2.INTER_CUBIC)
    lawn = raster(grass)
    openGrass = campus.difference(
        unary_union(
            [water, deck, blocked, sport, planting_reserve, streets, surfaces, skirt, rail.buffer(3.3)]
        ).buffer(0.9)
    )
    Image.fromarray(raster(openGrass)).resize((2048, 2048), Image.Resampling.NEAREST).convert("1").save(
        "public/textures/plantable.png"
    )
    ao = np.uint8(np.clip(1 - shadow, 0.31, 1) * 255)
    Image.fromarray(np.dstack([ao, np.uint8(np.clip(canopy, 0, 1) * 255), lawn])).resize(
        (2048, 2048), Image.Resampling.LANCZOS
    ).save("public/textures/land.webp", quality=94, method=5)
    dump(
        "docs/landscape-stats.json",
        {
            "trees": sum(q[4] != 5 for q in trees),
            "shrubs": sum(q[4] == 5 for q in trees),
            "lamps": len(lamps),
            "streetFurniture": dict(Counter(q[0] for q in extras)),
            "treeOrigin": "generated from corridor, shoreline and land cover rules",
            "ambientOcclusion": "synthetic contact occlusion, local metric domain +/-1024 m",
        },
        True,
    )


if __name__ == "__main__":
    main()
