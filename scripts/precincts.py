"""Small reconstructed exterior spaces. Coordinates are estimated from public plans and oblique photos.
None of the positions below are field-survey coordinates. Consult docs/SITE_DETAILS.md.
"""

from geom import *

RIVER_ORIGIN = (-99.85, -266.50)
RIVER_ANGLE = atan2(89, 110.8)


def riverToWorld(u, v):
    return offset(RIVER_ORIGIN, RIVER_ANGLE, u, v)


def bankReservations():
    def r(points):
        return Polygon([riverToWorld(u, v) for u, v in points]).buffer(0.9)

    return [
        r([(18, -8.5), (74, -8.5), (74, 6), (18, 6)]),
        r([(151, -7), (158, -11), (174, -9), (180, 6), (174, 10), (158, 10), (151, 5)]),
        r([(144.6, -34.5), (164, -34.5), (164, -25.1), (144.6, -25.1)]),
    ]


def blossomPath():
    pts1 = [
        (-398.3, -329.6),
        (-365, -334),
        (-332, -332),
        (-302, -329),
        (-266, -322),
        (-239, -316),
        (-207, -310),
        (-169, -297),
        (-135, -282),
    ]
    pts2 = [
        riverToWorld(*k)
        for k in [(0, 1.65), (80, 1.65), (100, 2.2), (133, 3.8), (146, 6), (161, 10), (170, 14)]
    ]
    return pts1 + pts2


def southApproach():
    return [
        offset(SOUTH, SOUTH_A, 0, -11),
        offset(SOUTH, SOUTH_A, 0, -37),
        offset(SOUTH, SOUTH_A, 0, -150),
    ]


XiayuCenter = [81.3, -143.7]
XiayuSquare = Polygon(
    [(58, -165), (77, -182), (94, -170), (112, -144), (106, -122), (67, -116), (52, -129)]
)
masterGate = (1.6, -138.4)
masterAngle = -0.69
gateVoid = rectLocal(masterGate, masterAngle, 0, 0, 12, 8)
flowerHill = Point(masterGate).buffer(12).intersection(placeRect(1, -135, 21, 15, -0.1))
parkingSouth = Polygon(
    [
        [137.3, 591.3],
        [139.9, 609.3],
        [220.3, 583.5],
        [216.7, 566.6],
        [220.2, 566.2],
        [218.4, 549.3],
        [187.1, 552.7],
        [184.4, 561.0],
        [180.5, 567.8],
        [175.2, 574.9],
        [169.1, 581.5],
        [161.8, 586.0],
        [154.4, 589.1],
        [145.6, 591.3],
    ]
)


def extras():
    red = LineString(blossomPath())
    a = red.interpolate(0.73, normalized=True)
    return [
        dict(
            id="underpass-west",
            name="学林路下穿通道",
            aliases=[
                "学林路",
                "西侧地道",
                "西地道",
                "河西地道",
                "铁路下穿通道",
                "学林路地道",
                "上粮七库专用线",
            ],
            profile="underpass",
            category="桥梁",
            center=[-403.5, -378.5],
            angle=1.436,
            height=3.3,
            description="学林路在铁路下方连通本科生公寓与教学科研区。西侧通道上方有弧形棚，往南出坡后接到河桥。",
            source=pathFor(541887456),
            shapeBasis="OSM 步行隧道及桥梁位置，经校方图文核查。通道坡度与雨棚尺寸估算",
            rings=serial(line(541887456).buffer(3, cap_style="flat")),
        ),
        dict(
            id="underpass-east",
            name="体育馆北侧下穿通道",
            aliases=[
                "东侧铁路地道",
                "东地道",
                "河东地道",
                "上粮七库专用线",
                "体育馆地道",
                "体育馆下穿通道",
            ],
            profile="underpass",
            category="桥梁",
            center=[-52.03, -427.38],
            angle=1.46,
            height=3.3,
            description="铁路北侧为本科生公寓，南侧靠近体育馆。这段道路沿北门方向从铁路桥下通过。",
            source=pathFor(128691327),
            shapeBasis="OSM 铁路桥与道路交点定位，坡道及护墙尺寸估算",
            rings=serial(
                LineString([(-54.23, -447.75), (-50.95, -417.38), (-51.075, -411.79)]).buffer(
                    5.1, cap_style="flat"
                )
            ),
        ),
        dict(
            id="mastergate",
            name="大师门",
            aliases=["华师门", "文脉廊", "白色门框"],
            profile="monument",
            category="景观",
            center=list(masterGate),
            angle=masterAngle,
            height=7.4,
            description="文脉廊北端，临近大夏路过河处。白色门框前是季节性花境，过桥可到夏雨厅和樱花步道。",
            source="https://houqin.ecnu.edu.cn/6a/4c/c28735a682572/page.htm",
            shapeBasis="校方航拍、步道导览及地理科学学院活动记录，中心与尺寸估算",
            rings=[[ring(gateVoid.exterior.coords)]],
        ),
        dict(
            id="blossom",
            name="樱花步道",
            aliases=["滨水漫步道", "樱花道", "勤咖啡", "亲水平台", "樱花林"],
            profile="landscape",
            category="景观",
            center=coord(a),
            height=0.4,
            angle=RIVER_ANGLE,
            description="沿理科实验区北侧河岸延伸的红色步道。春天樱花沿河成带，途中可见临水平台和通往大学生活动中心的步桥。",
            source="https://www.ecnu.edu.cn/info/1094/69110.htm",
            shapeBasis="按校方航拍和 OSM 河道估计线路，树种与株距近似",
            rings=serial(red.buffer(1.28)),
        ),
    ]


def addPaths(add):
    add(
        "sakura-walk",
        blossomPath(),
        2.55,
        "sakura",
        "樱花步道",
        True,
        None,
        "校方 2021 年航拍及 2025 年赏樱图",
    )
    add("sakura-join", [riverToWorld(170, 14), pts(131648490)[0]], 2.4, "path", "", True, None, "航拍")
    add(
        "sakura-join-middle",
        [riverToWorld(136, 4.35), pts(131648536)[0]],
        2.55,
        "path",
        "",
        True,
        None,
        "航拍",
    )
    add(
        "sakura-join-west",
        [riverToWorld(0, 1.65), pts(131648543)[0]],
        2.55,
        "path",
        "",
        True,
        None,
        "航拍",
    )
    add("sakura-join-lab", [(-266, -322), (-267, -306)], 2.5, "path", "", True, None, "河岸公园接口估算")
    add(
        "xiayu-entry",
        [(56.38, -86.22), (61, -112), (69, -132), (78, -133), (85, -134), (89, -139), (94, -142)],
        3.4,
        "path",
        "夏雨厅广场",
        True,
        None,
        "航拍与入口照片",
    )
    add(
        "xiayu-path",
        [(42.27, -109.74), (50, -124), (58, -139), (71, -149), (79, -153), (89, -153), (94, -150)],
        3,
        "path",
        "夏雨厅广场",
        True,
        None,
        "航拍",
    )
    add("xiayu-arm", [(89, -139), (91, -145), (89, -153)], 3.1, "path", "", True, None, "入口照片")
    add("xiayu-west", [(71, -149), (70, -139), (69, -132)], 3, "path", "", True, None, "广场绕行")
    add(
        "gate-look",
        [(19.62, -140.76), (8, -135), (5, -134)],
        2.4,
        "path",
        "文脉廊北端",
        True,
        None,
        "校方导览",
    )
    add(
        "plaza-chem",
        [(-34, 574), (-46, 581), (-52, 586), (-64, 594)],
        4.3,
        "path",
        "绿色化学材料大楼前",
        True,
        None,
        "竣工照片",
    )
