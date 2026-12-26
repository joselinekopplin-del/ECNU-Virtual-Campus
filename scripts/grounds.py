"""Ground cover, measured road axes and bridge decks. Values are in metres."""

from geom import *
from places import getOfficial
from precincts import addPaths, XiayuSquare, XiayuCenter
from collections import defaultdict
import networkx as nx


def water_shapes():
    # Closed water polygons first. Only fill gaps using mapped centrelines.
    bodies = [
        shape(i)
        for i in [
            293675415,
            293675416,
            293675417,
            293675418,
            293675419,
            293675420,
            293675425,
            293675426,
            293675429,
            351181085,
            "r3905613",
        ]
    ]

    def tube(i, w, lo=0, hi=1):
        return substring(line(i), lo, hi, normalized=True).buffer(w / 2, quad_segs=5, cap_style="flat")

    for i, width in [
        (130800070, 20.4),
        (130800071, 11.5),
        (130800077, 15.6),
        (130800085, 13.6),
        (130800109, 14.8),
    ]:
        bodies.append(tube(i, width))
    # Gaps between separate bank surveys, including under bridge decks.
    merge = unary_union(bodies)
    orig = line(1013955399)
    join = orig.difference(merge.buffer(-4))
    wet = unary_union([merge, join.buffer(7.3), Point(45.6, -174.7).buffer(9.7)])
    wet = wet.difference(shape(293675428))
    wet = wet.intersection(SHEET)
    wet = (
        wet.buffer(2.4, quad_segs=4)
        .buffer(-2.4, quad_segs=4)
        .buffer(-0.75, quad_segs=3)
        .buffer(0.75, quad_segs=3)
        .simplify(0.22)
    )
    wet = unary_union(
        [
            Polygon(g.exterior, [h for h in g.interiors if Polygon(h).area > 35])
            for g in pieces(wet, Polygon, 10)
        ]
    )
    return cleanup(wet)


def field_data():
    rows = []
    mask = []
    facts = getOfficial()
    for i in [249854308, 249854310, 288194900, 288194901, 288194902, 130800163, 130800175, 288194925]:
        g = shape(i)
        a = longaxis(g)
        # local -Z points along the long axis, X across each field
        a = a - pi / 2 if a > 0 else a + pi / 2
        h = affinity.rotate(g, -a, origin=g.centroid, use_radians=True)
        x0, z0, x1, z1 = h.bounds
        width = x1 - x0
        length = z1 - z0
        name = tags(i)["name"]
        kind = tags(i).get("sport", "stadium")
        if kind == "stadium":
            width = 104
            length = 179 if i == 249854308 else 178
            c = g.centroid.coords[0]
            actual = LineString([offset(c, a, 0, -42.2), offset(c, a, 0, 42.2)]).buffer(
                44.2, quad_segs=20
            )
            if i == 249854308:
                actual = unary_union([actual, shape("r3902078")])
        else:
            actual = g
        center = coord(g.centroid)
        ref = next((q for q in facts if q.get("osm") == osm(i)), {})
        r = dict(
            id=osm(i),
            name=name,
            aliases=ref.get("aliases", []),
            category="体育",
            profile=kind,
            angle=round(a, 6),
            center=center,
            width=round(width, 2),
            length=round(length, 2),
            height=0.3,
            levels=0,
            rings=serial(actual),
            description=ref.get("description", "田径与球类活动场地。"),
            source=ref.get("source", pathFor(i)),
            shapeBasis="按 OSM 场地轮廓或球场中心线定位，内部分场及标线近似。",
        )
        if i == 288194925:
            r["name"] = "西笼式足球场与排球场"
            r["aliases"] = [*r["aliases"], "西排球场", "笼式足球场", "西笼足"]
            r["description"] = "西操场东侧的运动区。北面两处笼式足球场和南面小排球场依次布置。"
            r["source"] = "https://www.ecnu.edu.cn/info/1094/67453.htm"
        rows.append(r)
        mask.append(actual)
    return rows, unary_union(mask)


def road_data(wet, solids):
    roads = []
    decks = []
    railways = []
    mainArea = campus.buffer(7)

    def add(key, pts, width, kind="path", name="", walk=True, bt=None, source="OSM"):
        if len(pts) < 2:
            return
        pts = points(pts)
        if len(pts) < 2:
            return
        roads.append(
            dict(
                id=key,
                p=pts,
                width=width,
                kind=kind,
                name=name,
                walk=walk,
                bridge=bool(bt),
                source=source,
            )
        )
        if bt:
            decks.append(
                dict(
                    id=key,
                    a=pts[0],
                    b=pts[-1],
                    width=width,
                    rise=1.78
                    if bt == "stone"
                    else 0.23
                    if bt == "plaza"
                    else 0.34
                    if width < 7
                    else 0.46,
                    style=bt,
                    p=pts,
                )
            )

    for i in ways:
        t = tags(i)
        path = t.get("highway")
        rail = t.get("railway") == "rail"
        if (
            not (path or rail)
            or (t.get("tunnel") and i != "w541887456")
            or t.get("area") == "yes"
            or i == "w131648566"
        ):
            continue
        g = line(i)
        if g.is_empty or not SHEET.intersects(g):
            continue
        onSite = mainArea.intersects(g)
        if rail:
            for s in lines(SHEET.intersection(g)):
                railways.append(points(s.coords))
            continue
        if path in [
            "motorway",
            "motorway_link",
            "construction",
            "proposed",
            "trunk",
            "trunk_link",
            "steps",
        ]:
            continue
        if i in ["w131648498", "w131648504", "w131648519", "w131648526", "w131648527", "w131648528"]:
            continue
        if i == "w444854960":
            g = LineString([g.coords[0], (-337.8, -527.9), *list(g.coords)[1:]])
        if i == "w444854965":
            g = LineString([(-171, -574.55), *list(g.coords)[1:]])
        if i == "w131648533":
            g = LineString([(385.6, -176.7), (352, -168), (334, -165.9), *list(g.coords)[1:]])
        if i == "w205196352":
            g = LineString(
                [
                    (
                        x + 2.1 if -203 < x < -185 and -187 < z < -159 else x,
                        z + 2.1 if -229 < x < -198 and -201 < z < -187 else z,
                    )
                    for x, z in g.coords
                ]
            )
        if i == "w293675422":
            # exterior walls of the administration building are slightly closer to the ring road
            g = LineString(
                [
                    (
                        x - 2 if 100 < x < 114 and z < 530 else x,
                        z - 1.2 if 100 < x < 126 and z < 530 else z,
                    )
                    for x, z in g.coords
                ]
            )
        primary = path in ("primary", "secondary", "tertiary", "primary_link", "secondary_link")
        pedestrian = path in ("pedestrian", "footway", "path", "cycleway", "track")
        w = {
            "primary": 12,
            "trunk": 10,
            "secondary": 12,
            "tertiary": 9,
            "primary_link": 6,
            "residential": 7.6,
            "service": 5.4,
            "footway": 2.6,
            "pedestrian": 4,
            "path": 2.8,
            "cycleway": 3,
            "track": 3,
        }.get(path, 5)
        custom = {
            "w541887456": 6,
            "w131648567": 11.6,
            "w205195916": 9.3,
            "w68313508": 9.3,
            "w1013082419": 10,
            "w1013082421": 10,
            "w1013082422": 10,
            "w1013082420": 10,
            "w131648489": 9.8,
            "w131648490": 8.5,
            "w131648496": 10.2,
            "w131648497": 8.7,
            "w131648533": 8.6,
            "w205196350": 8.8,
            "w205196352": 7,
            "w351181088": 2.82,
            "w131648536": 5,
            "w293675422": 6,
            "w1373300022": 3.5,
            "w444526401": 3.2,
        }
        w = custom.get(i, w)
        if i in ("w838958906", "w838958907", "w838958908", "w838958909"):
            w = 3.4
            pedestrian = True
        kind = "city" if primary else "path" if pedestrian else "drive"
        walk = (
            onSite
            and not primary
            and t.get("foot") != "no"
            and t.get("access") not in ["private", "no"]
            and path != "cycleway"
        )
        if i in ["w1014047995", "w1014047996", "w371352523", "w1275978287"]:
            walk = False
        if i == "w1096218269":
            g = substring(g, 0, g.length - 15)
        bridge = (
            "stone"
            if i == "w351181088"
            else ("city" if primary or not walk else "pedestrian" if w <= 5.5 else "campus")
            if t.get("bridge")
            else None
        )
        for idx, v in enumerate(lines(g.intersection(SHEET))):
            add(
                i if idx == 0 else i + "-" + str(idx), v.coords, w, kind, t.get("name", ""), walk, bridge
            )
    # The 2026 Guanghua gate has a single shared deck with side lanes. OSM still draws two bridges.
    west = lambda x, z: offset(WEST, WEST_A, x, z)
    for j, (b, c) in enumerate(
        [(pts(131648528)[0], pts(131648498)[-1]), (pts(131648527)[-1], pts(131648504)[0])]
    ):
        x = 12 if j else -12
        add(
            ["w131648519", "w131648526"][j],
            [c, west(x, 0), west(x, -18), west(x, -59), west(x, -68), b],
            5,
            "drive",
            "光华门桥面",
            True,
            None,
            "OSM + 西门启用航拍",
        )
    add(
        "gate-walk",
        [west(0, -4), west(0, -16), west(0, -52), west(0, -65), west(0, -79), pts(131648491)[0]],
        6,
        "path",
        "光华门中央步道",
        True,
        None,
        "西门启用航拍",
    )
    for side in [-1, 1]:
        add(
            "gate-cross" + str(side),
            [west(0, -4), west(side * 12, -4)],
            3,
            "path",
            "",
            True,
            None,
            "西门启用航拍",
        )
        add(
            "gate-cross-in" + str(side),
            [west(0, -79), west(side * 12, -68)],
            2.8,
            "path",
            "",
            True,
            None,
            "西门启用航拍",
        )
    da, db = west(0, -10), west(0, -58)
    decks.append(dict(id="guanghua", a=coord(da), b=coord(db), width=34.8, rise=0.23, style="plaza"))

    # Short links within visible paved plazas. No straight-line connection between isolated destinations.
    def path(k, seq, w=2.5, src="校方导览图"):
        add(k, seq, w, source=src)

    south = lambda x, z: offset(SOUTH, SOUTH_A, x, z)
    path("gate-front", [south(-28, 12), south(0, 12), south(28, 12)], 4)
    path("gate-back", [south(-28, -8), south(0, -8), south(28, -8)], 3)
    path("gate-to-square", [south(-34, -22), south(0, -22), south(34, -22)], 3.8)
    path(
        "lib-west",
        [(-244.75, 141.8), (-219, 181), (-211, 201), (-204, 228), (-209, 259), (-202, 280)],
        4.3,
    )
    path("lib-entry", [(-166, 272), (-151, 247), (-138, 226), (-135, 224)], 6, "图书馆台阶与广场")
    path(
        "lib-sq",
        [(-158, 281), (-138, 270), (-114, 262), (-96, 245), (-91, 232)],
        4.5,
        "图书馆台阶与广场",
    )
    path(
        "lib-east",
        [(-138, 226), (-117, 221), (-96, 213), (-68, 226), (-53, 231)],
        4.8,
        "图书馆台阶与广场",
    )
    path("lib-curve", [(-206, 276), (-181, 265), (-157, 254), (-137, 251)], 4.6)
    # Internal pedestrian passages observed on the Minhang visitor plan.
    path(
        "coach-west",
        [
            (-441, -440),
            (-511, -428),
            (-575, -434),
            (-601, -423),
            (-620, -410),
            (-646, -402),
            (-670, -397),
            (-677, -392),
            (-724, -379),
        ],
        4.5,
    )
    path("coach-split", [(-646, -402), (-657, -429), (-660, -447), (-655, -466)], 3.5)
    path("west-dorm-link", [(-441, -440), (-420, -432), (-398, -424)], 3.2)
    path("west-dorm-north", [(-575, -434), (-563, -420), (-572, -395), (-571, -380)], 3)
    path(
        "grad-central",
        [
            (356, -347),
            (365, -350),
            (406, -358),
            (434, -365),
            (482, -369),
            (534, -376),
            (587, -385),
            (642, -392),
            (700, -400),
            (726, -404),
        ],
        3.4,
    )
    path(
        "grad-south",
        [
            (411, -357),
            (420, -341),
            (448, -344),
            (474, -343),
            (500, -335),
            (536, -329),
            (570, -331),
            (635, -333),
            (650, -340),
            (687, -344),
            (725, -352),
        ],
        4,
    )
    path("grad-north", [(535, -379), (535, -415), (523, -427), (518, -449), (516, -478)], 3)
    path("grad-lane", [(493, -296), (491, -311), (500, -320), (500, -335), (501, -348), (496, -372)], 3)
    path("grad-east", [(644, -299), (643, -325), (646, -346), (639, -393)], 3)
    path("grad-hall", [(406, -358), (397, -380)], 3.4)
    path(
        "teachers",
        [
            (408, -160),
            (420, -193),
            (437, -212),
            (442, -237),
            (451, -254),
            (477, -259),
            (547, -257),
            (588, -261),
            (659, -266),
            (722, -265),
        ],
        3.3,
    )
    path(
        "teachers-out",
        [(420, -193), (451, -187), (474, -185), (507, -187), (544, -194), (600, -198), (693, -205)],
        3.4,
    )
    # Pavement parallel to Hongmei South Road and its mapped bridge. Crossing at the east-gate junction.
    path(
        "hongmei-walk",
        [
            (317.8, -165.72),
            (333, -173),
            (349.7, -175.3),
            (363.5, -179),
            (375.8, -180.4),
            (390.4, -179.6),
            (396.1, -181.5),
            (408.2, -186),
            (395, -221),
            (376, -281),
        ],
        3,
        "虹梅南路桥侧步行道近似",
    )
    add(
        "hongmei-bank",
        [(376, -281), (365, -315)],
        3,
        "path",
        "虹梅南路桥侧步行道",
        True,
        "citywalk",
        "OSM 虹梅南路桥东缘",
    )
    path(
        "hongmei-east", [(365, -315), (361, -328), (356, -347), (367, -350)], 3, "虹梅南路桥侧步行道近似"
    )
    path("hongmei-outer", [(408.2, -186), (414, -168), (420, -193)], 3, "虹梅南路沿街人行道近似")
    path(
        "park-south",
        [(177, 406), (156, 417), (133, 425), (87, 434), (52, 434), (20, 439), (-17, 438)],
        2.7,
    )
    # Additional paved walkways towards the major entrances and sports stands.
    path(
        "pitch-east",
        [(72, -318), (137, -319), (137, -283), (154, -282), (163, -277), (171, -268), (181, -264)],
        2.7,
    )
    path(
        "pitch-west",
        [(-507.6, -251.7), (-509, -265), (-518.9, -283.5), (-532.6, -294.7), (-547.9, -302.6)],
        3,
    )
    path("pitch-side", [(-509, -265), (-499, -264), (-471, -262), (-443, -267), (-410, -270)], 3.6)
    path(
        "lecture-north",
        [(-398, 160), (-361, 141), (-340, 136), (-305, 136), (-270, 143), (-244, 142)],
        3.8,
    )
    path("atrium", [(-64, 95), (-45, 89), (28, 67), (46, 61)], 3.5)
    path("activity", [(-73, -288), (-59, -303), (-39, -309), (-3, -314), (31, -315), (71, -317)], 3.4)
    path(
        "lab-west",
        [(-422, -242), (-405, -243), (-381, -242), (-343, -242), (-331, -248), (-282, -249)],
        3.4,
    )
    path(
        "law-approach",
        [(-443, -228), (-448, -274), (-449, -307), (-449, -328), (-419, -328), (-399, -319)],
        3,
    )
    path("hall-north", [(-86, -599), (-42, -610), (81, -626), (137, -622)], 4)
    path("dorm-west-spur", [(-495, -426), (-493, -447), (-484, -460)], 3.2)
    path("river-coast", [(-262, 596), (-248, 589), (-236, 585), (-219, 583)], 3.8)
    path("grad-mid", [(566, -299), (570, -331), (574, -364), (574, -382)], 2.6)
    path(
        "grad-alley",
        [
            (723, -307),
            (725, -352),
            (737, -393),
            (739, -441),
            (731, -484),
            (728, -504),
            (620, -489),
            (516, -478),
            (425, -467),
            (380, -464),
        ],
        3,
    )
    path("grad-west", [(438, -365), (431, -388), (420, -417), (414, -449), (410, -466)], 3.4)
    path("grad-upper", [(443, -431), (509, -437), (523, -438)], 2.6)
    path("grad-upper-link", [(643, -390), (637, -414), (629, -436), (623, -460), (622, -489)], 3.2)
    path("grad-upper-west", [(420, -417), (433, -415), (441, -416), (443, -431), (451, -436)], 2.6)
    path(
        "grad-cross-north",
        [(535, -423), (547, -442), (623, -452), (627, -445), (648, -447), (653, -457), (734, -469)],
        3.0,
    )
    add(
        "grad-bridge",
        [(723, -307), (727, -279)],
        3.6,
        "path",
        "公寓区东侧过河段",
        True,
        "pedestrian",
        "地理科学学院导览图东缘，桥段轮廓估算",
    )
    path(
        "teachers-east",
        [(727, -279), (722, -265), (732, -233), (730, -216), (715, -209), (693, -205)],
        3,
    )
    path("grad-alley-link", [(693, -345), (726, -348)], 2.5)
    addPaths(add)
    return roads, decks, railways


def deckPoly(d, tolerance=0.0):
    return LineString(d.get("p", [d["a"], d["b"]])).buffer(d["width"] / 2 + tolerance, cap_style="flat")


def plazas(places, blocks, wet, sport):
    terraces = []

    def area(t, g):
        g = g.difference(wet.buffer(0.13)).difference(blocks.buffer(0.02)).difference(sport)
        for v in pieces(g, Polygon, 2):
            terraces.append((t, v))

    area("stone", rectLocal(SOUTH, SOUTH_A, 0, 5, 113, 31))
    area(
        "stone",
        polyLocal(SOUTH, SOUTH_A, [(-56, -8), (-40, -32), (-23, -35), (23, -35), (40, -32), (56, -8)]),
    )
    area("stone", rectLocal(WEST, WEST_A, 0, -4, 56, 48))
    area("stone", rectLocal(WEST, WEST_A, 0, -66, 36, 33))
    area("stone", rectLocal(WEST, WEST_A, 0, -30, 34, 50))
    area("stone", rectLocal((-178.76, 226.26), SOUTH_A, 38, 16, 119, 51))
    area("stone", shape(1373300022))
    area("stone", placeRect(171.2, -692, 31, 91, -0.308))
    area("stone", XiayuSquare.difference(Point(XiayuCenter).buffer(6.75)))
    area("stone", Point(-358, 301).buffer(18))
    area("stone", Polygon([(97, 541), (110, 529), (149, 527), (156, 575), (121, 580), (107, 568)]))
    area("stone", rectLocal((-117, 615), SOUTH_A, 51, 0, 32, 75))
    area("stone", placeRect(355, -169, 35, 23, -0.32))
    area("stone", placeRect(-118, -667, 25, 27, -0.32))
    area("stone", placeRect(365, -348, 25, 13, -0.18))
    area("stone", placeRect(11, -311, 116, 14, 0))
    area("stone", placeRect(-317, 202, 133, 20, -0.12))
    area("stone", placeRect(-219, 537, 45, 12, -0.4))
    area("stone", placeRect(-356, -177, 120, 11, 0.07))
    area("stone", placeRect(35, 93, 90, 25, -0.31))
    area("parking", shape(131648588))
    # Shallow aprons are reserved near façades to avoid vegetation clipping and to indicate circulation.
    apron = blocks.buffer(3.7, join_style="mitre", mitre_limit=1.8).difference(blocks.buffer(0.06))
    area("apron", apron)
    return terraces
