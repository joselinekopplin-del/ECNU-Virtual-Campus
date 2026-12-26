"""Build all static geometry inputs and the audited pedestrian network.
Run from the repository root. No web access required.
"""

from places import *
from grounds import *
from precincts import extras
from shapely import prepared, STRtree
from collections import Counter


def misc_landmarks(facts, roads, decks):
    result = []
    for f in facts:
        if f["category"] not in ("桥梁", "景观"):
            continue
        i = f.get("osm")
        c = f["position"]
        k = "bridge" if f["category"] == "桥梁" else "landscape"
        if k == "bridge":
            if i in ["w424752993", "w131648482"]:
                i = "hongmei-bank"
            if i in ["w131648519", "w131648526"]:
                continue
            d = next((p for p in decks if p["id"] == i), None)
            if not d:
                continue
            t = deckPoly(d)
            direction = longaxis(t)
            c = coord(LineString(d.get("p", [d["a"], d["b"]])).interpolate(0.5, normalized=True))
        else:
            t = Point(c).buffer(12)
            direction = SOUTH_A
        key = i or ("lawn" if "草坪" in f["name"] else "landscape-" + str(len(result)))
        result.append(
            dict(
                id=key,
                name=f["name"],
                profile=k,
                center=coord(c),
                category=f["category"],
                aliases=f.get("aliases", []),
                description=f.get("description", ""),
                rings=serial(t),
                height=2 if k == "bridge" else 0.2,
                angle=round(direction, 5),
                source=f.get("source", officialmap),
                shapeBasis="按公开地图及周边建筑定位，局部细节为估算。",
                navigable=f.get("navigable", True),
            )
        )
    result.append(
        dict(
            id="guanghua",
            name="光华门桥面",
            profile="bridge",
            category="桥梁",
            center=coord(offset(WEST, WEST_A, 0, -34)),
            aliases=["西门桥", "光华门桥", "西门步道"],
            description="由西门进入后，两条车道分列步道两侧。沿中央步道可穿过光华门。",
            rings=serial(deckPoly(next(d for d in decks if d["id"] == "guanghua"))),
            height=1.4,
            angle=WEST_A - pi / 2,
            source=pages["westgate"],
            shapeBasis="按两条 OSM 桥段与校方改造实景合并。",
        )
    )
    for q in result:
        if q["id"] in ["w838958906", "w838958908"]:
            q["aliases"] += ["文脉廊小木桥", "小木桥", "生态岛木桥"]
            q["name"] = "文脉廊小木桥" + ("（北段）" if q["id"] == "w838958906" else "（南段）")
            q["source"] = "https://www.ecnu.edu.cn/info/1094/69110.htm"
    return result + extras()


def accessNetwork(places, blocks, water, roads, decks, rails, fields):
    deck = unary_union([deckPoly(d).buffer(-0.32) for d in decks])
    # Trim each deck only at its sides. Keep the ramp centre open at both ends.
    deck = deck.buffer(0.48)
    dryBarrier = water.buffer(0.35).difference(deck)
    prohibited = unary_union([blocks.buffer(0.70), dryBarrier])
    ext = campus.buffer(10).union(box(310, -390, 438, -146)).union(placeRect(*WEST, 55, 75, WEST_A))
    marking = []
    active = []
    rejected = []
    for r in roads:
        if not r["walk"]:
            continue
        g = LineString(r["p"]).intersection(ext)
        if g.intersection(prohibited).length > 0.03:
            rejected.append((r["id"], round(g.intersection(prohibited).length, 1)))
        g = g.difference(prohibited.buffer(0.04))
        for s in lines(g, 0.8):
            active.append(s)
            marking.append(r["id"])
    routing = unary_union(active)
    streetIndex = STRtree(active)
    graph = nx.Graph()
    # Subdivide at every intersection and at 8 m maximum intervals for location and tour sampling.
    for span in lines(routing, 0.04):
        coords = list(span.coords)
        for a, b in zip(coords, coords[1:]):
            distance = math.dist(a, b)
            if distance < 0.004:
                continue
            pieces = max(1, math.ceil(distance / 8))
            idx = streetIndex.nearest(Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
            route = marking[idx]
            start, end = tuple(coord(a)), tuple(coord(b))
            prev = start
            for q in range(1, pieces + 1):
                curr = tuple(round(x + (y - x) * q / pieces, 2) for x, y in zip(a, b))
                if prev != curr:
                    graph.add_edge(prev, curr, key=route)
                prev = curr
    comps = sorted(nx.connected_components(graph), key=len, reverse=True)
    print("Pedestrian components", [len(v) for v in comps[:10]], "obstacle cuts", rejected)
    for comp in comps[1:]:
        if len(comp) > 4:
            print(
                "  detached", sorted({d["key"] for a, b, d in graph.subgraph(comp).edges(data=True)})[:6]
            )
    component = graph.subgraph(comps[0])
    nodes = sorted(component.nodes)
    nidx = {v: k for k, v in enumerate(nodes)}
    edges = []
    edgeWay = []
    edgeGeoms = []
    violations = []
    obstacles = water.difference(unary_union([deckPoly(d).buffer(0.05) for d in decks]))
    barrier = prepared.prep(blocks.buffer(0.52).union(obstacles))
    for a, b, r in component.edges(data=True):
        l = LineString([a, b])
        if barrier.intersects(l):
            violations.append((a, b, r))
        edges.append([nidx[a], nidx[b]])
        edgeWay.append(r["key"])
        edgeGeoms.append(l)
    if violations:
        raise ValueError(("unsafe graph edges", violations[:4]))
    net = unary_union(edgeGeoms)
    index = STRtree([Point(q) for q in nodes])
    nv = np.array(nodes)
    # Preferred arrivals are public approaches, never invented traversable indoor entry points.
    prefer = {
        "underpass-west": (-405.75, -395.24),
        "underpass-east": (-54.23, -447.75),
        "w544282891": (-136, 226),
        "w288190697": (-197, 504),
        "w535583343": (-365, -177),
        "w288190701": (103, 553),
        "w288190693": (29, 103),
        "w288190692": (8, 45),
        "w288190683": (-350, 211),
        "w288190684": (-355, 188),
        "w288190702": (11, -313),
        "w288190703": (8, -312),
        "w1165002247": (-64, 594),
        "w249854308": (170, -262),
        "w249854310": (-507, -239),
        "w293675409": (137, -321),
        "w293675413": (90, -141),
        "w288194924": (-325, 385),
        "southgate": offset(SOUTH, SOUTH_A, -22, -4),
        "westgate": offset(WEST, WEST_A, 0, -10),
        "northgate": (-117, -671),
        "eastgate": (350, -175),
        "gradgate": (365, -351),
        "r3900454": (15, 248),
        "r7102102": (27, 353),
        "w288190696": (102, 399),
        "w351181088": (-198.7, 606.6),
    }
    accesses = []
    islands = []
    for q in places:
        i = q["id"]
        if q.get("navigable") == False:
            q["node"] = None
            continue
        if i in prefer:
            target = Point(prefer[i])
        elif q["profile"] in ("bridge", "landscape"):
            target = Point(q["center"])
        else:
            g = unary_union([Polygon(r[0], r[1:]).buffer(0) for r in q.get("solids", q["rings"])])
            c = Point(q["center"])
            # Balance approach distance and closeness to the centre of the selected façade.
            d2 = (nv[:, 0] - c.x) ** 2 + (nv[:, 1] - c.y) ** 2
            samples = np.argsort(d2)[:64]
            if not g.is_empty:
                target = min(
                    [Point(nodes[t]) for t in samples],
                    key=lambda p: p.distance(g) + p.distance(c) * 0.27,
                )
            else:
                target = c
        n = int(index.nearest(target))
        q["node"] = n
        q["access"] = list(nodes[n])
        footprint = unary_union(
            [Polygon(r[0], r[1:]).buffer(0) for r in q.get("solids", q.get("rings", []))]
        )
        dist = round(footprint.distance(Point(nodes[n])), 2) if not footprint.is_empty else 0
        accesses.append((dist, q["name"], q["access"]))
        if dist > 65:
            islands.append(q["name"])
    print("Longest approach offsets", sorted(accesses, reverse=True)[:6])
    # Raw graph edges are independently tested against projected solids, water, and graph connectedness.
    summary = {
        "graphNodes": len(nodes),
        "graphEdges": len(edges),
        "networkLengthM": round(sum(g.length for g in edgeGeoms), 1),
        "componentsKept": 1,
        "discardedSpurs": sum(len(s) for s in comps[1:]),
        "roadCentrelineCuts": rejected,
        "placesWithAccess": len(accesses),
        "approachOffsetOver65m": islands,
        "buildingOrWaterIntersections": len(violations),
        "largestApproachOffsets": sorted(accesses, reverse=True)[:12],
    }
    dump("public/data/navigation.json", dict(nodes=nodes, edges=edges, way=edgeWay))
    dump("docs/navigation-audit.json", summary, True)
    return net, summary, edgeGeoms, edgeWay


def context_blocks():
    # OSM footprints beyond campus are subdued to make its edges readable. Not part of campus search.
    rows = []
    for k, v in ways.items():
        if not tags(k).get("building") or len(pts(k)) < 4:
            continue
        g = shape(k)
        if g.area < 75 or campus.covers(g.representative_point()) or not SHEET.contains(g):
            continue
        lv = tags(k).get("building:levels", "")
        h = float(lv) * 3.35 if re.match(r"^\d+(\.\d+)?$", lv) else (16 if g.area > 550 else 8.2)
        rows.extend([[ring(q.exterior.coords), round(h, 1)] for q in pieces(g.simplify(0.7))])
    return rows


def main():
    b, groups, orig, records = build()
    blocked = unary_union(list(groups.values()))
    water = water_shapes()
    fields, sport = field_data()
    roads, decks, rails = road_data(water, blocked)
    extra = misc_landmarks(getOfficial(), roads, decks)
    places = b + fields + extra
    assert len({p["id"] for p in places}) == len(places)
    assert blocked.intersection(water).area < 0.05
    terraces = plazas(b, blocked, water, sport)
    net, stats, edges, way = accessNetwork(places, blocked, water, roads, decks, rails, fields)
    for p, r in zip(b, records):
        r.update(access=p["access"], node=p["node"])
    boundary = (
        campus.union(box(320, -375, 423, -145))
        .buffer(17, quad_segs=4)
        .union(rectLocal(SOUTH, SOUTH_A, 0, 0, 127, 57))
        .union(rectLocal(WEST, WEST_A, 0, 4, 74, 43))
    )
    data3d = dict(
        version=1,
        origin=origine,
        attribution=data["attribution"],
        boundary=poly(campus),
        walkBoundary=poly(largest(boundary)),
        buildings=b,
        fields=fields,
        places=extra,
        water=serial(water),
        decks=decks,
        rail=rails,
        roads=roads,
        terraces=[[s, poly(t)] for s, t in terraces],
        lawns=serial(
            unary_union(
                [
                    shape(j)
                    for j in [
                        293539950,
                        293539951,
                        293539952,
                        293539953,
                        293539954,
                        293539960,
                        293675421,
                    ]
                ]
            )
        ),
        context=context_blocks(),
    )
    dump("BUILDING_DATABASE.json", records, True)
    dump("public/data/campus.json", data3d)
    featureCollection(
        [
            (
                {
                    "id": k,
                    "name": p["name"],
                    "height": p["height"],
                    "heightBasis": p["basis"],
                    "osm": p["osm"],
                },
                groups[k],
            )
            for p in b
            if (k := p["id"]) in groups
        ],
        "buildings",
    )
    featureCollection(
        [
            (
                {
                    "id": p["id"],
                    "source": p["source"],
                    "name": p["name"],
                    "walkCandidate": p["walk"],
                    "bridge": p["bridge"],
                    "width": p["width"],
                },
                LineString(p["p"]),
            )
            for p in roads
        ],
        "roads",
    )
    featureCollection([({"way": k}, g) for k, g in zip(way, edges)], "walkable")
    featureCollection(
        [({"layer": "water"}, water), ({"layer": "campus"}, campus)]
        + [({"layer": "deck", "id": d["id"]}, deckPoly(d)) for d in decks]
        + [({"layer": k}, g) for k, g in terraces if k != "apron"],
        "land",
    )
    print(
        len(b),
        "building and gate records",
        len(fields),
        "sports fields",
        len(extra),
        "other places",
        len(roads),
        "road segments (including urban context)",
    )
    print(stats["graphNodes"], "nodes", stats["graphEdges"], "edges", stats["networkLengthM"], "m")


if __name__ == "__main__":
    main()
