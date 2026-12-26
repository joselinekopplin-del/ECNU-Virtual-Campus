"""Catalogue and volume rules. Every building has an OSM footprint, except gates whose
anchor is taken from a named road crossing. Composite buildings keep multiple shells."""

from geom import *

# ID: display name, profile, category, storeys, nominal height, aliases
profiles = {
    288190683: ("第三教学楼", "teaching", "教学", 4, 17.2, "三教 3教 三教楼 公共教学楼"),
    288190684: ("第四教学楼", "teaching", "教学", 4, 17.2, "四教 4教 四教楼 公共教学楼"),
    288190685: ("化学楼", "science", "科研", 5, 21.4, "化学系 老化学楼 化学与分子工程学院"),
    288190686: ("实验D楼", "lab", "科研", 5, 22.1, "实验楼D D楼 实验D"),
    288190687: ("实验B楼", "lab", "科研", 5, 21.8, "实验楼B B楼 实验B"),
    288190688: ("实验C楼", "lab", "科研", 5, 21.8, "实验楼C C楼 实验C"),
    288190689: ("实验A楼", "lab", "科研", 5, 22.4, "实验楼A A楼 实验A"),
    288190690: ("艺术楼", "arts", "教学", 4, 17.5, "艺术学院 美术学院 艺术传媒楼"),
    288190691: ("传播楼", "arts", "教学", 4, 17.5, "传播学院 艺术传媒楼"),
    288190692: ("第二教学楼", "teaching", "教学", 4, 17.2, "二教 2教 二教楼 公共教学楼"),
    288190693: ("第一教学楼", "teaching", "教学", 4, 17.8, "一教 1教 一教楼 公共教学楼"),
    288190696: ("外语楼", "language", "教学", 5, 20.4, "外语学院 外国语学院"),
    288190697: (
        "物理楼",
        "physics",
        "科研",
        4,
        18.8,
        "物理学院 物理学系 物理系 物理与电子科学学院 物理信息楼",
    ),
    288190699: ("数统楼北楼", "math", "教学", 4, 17.2, "数学系 数学科学学院 数学楼 数统楼"),
    288190700: ("数统楼南楼", "math", "教学", 4, 17.2, "统计学院 统计楼 金融与统计学院 数统楼"),
    288190701: ("行政办公楼", "admin", "行政", 12, 47.2, "行政楼 行政大楼 办公楼 办公大楼 校办"),
    288190702: ("体育馆", "gym", "体育", 3, 19, "体育中心 体健楼 体育与健康学院"),
    288190703: ("大学生活动中心", "union", "文化", 3, 14, "大学生活动中心 大活 学生活动中心 学活"),
    288190707: ("冬月厅", "food", "餐饮", 3, 13.8, "河东食堂 第四食堂 四食堂 冬月"),
    288190708: ("学生共享空间", "activity", "服务", 5, 19, "孟宪承书院 孟院 河东共享空间"),
    288194915: ("学生发展空间", "activity", "服务", 5, 18.8, "河西综合楼 河西学生发展空间"),
    288194917: ("冬日厅", "food", "餐饮", 3, 13.8, "河西食堂 第三食堂 三食堂 冬日"),
    288194924: ("秋实阁", "food", "餐饮", 2, 10.3, "秋实"),
    293675409: ("东操场看台", "stand", "体育", 2, 14, "东体育场看台 东田径场看台"),
    293675413: ("夏雨厅", "xiayu", "餐饮", 3, 15.4, "夏雨食堂 夏雨"),
    293675414: ("西门附属用房", "service", "服务", 1, 4, ""),
    443577553: ("校医院", "service", "服务", 3, 12.4, "医院 医务室"),
    445063532: ("资环楼", "research", "科研", 6, 25.6, "资源与环境楼 资源与环境科学学院 地理科学学院"),
    446630729: ("体育馆西侧附楼", "service", "服务", 2, 8.4, ""),
    517197781: ("生物实验室", "lab", "科研", 2, 9.8, "生物实验楼"),
    535583343: (
        "光学大楼",
        "optics",
        "科研",
        6,
        24.7,
        "精密光谱 精谱 光学楼 理科实验大楼 精密光谱科学与技术高等研究院 精密光谱科学与技术国家重点实验室",
    ),
    539852471: (
        "河口海岸大楼 A 楼",
        "coast",
        "科研",
        11,
        46.5,
        "河口海岸楼A 河口海岸研究院 地理科学学院 空间人工智能学院",
    ),
    539852472: (
        "河口海岸大楼 B 楼",
        "coast",
        "科研",
        5,
        22.4,
        "河口海岸楼B 河口海岸研究院 空间人工智能学院",
    ),
    541887328: ("法学楼", "law", "教学", 4, 16.8, "法学院 后勤楼 设备处"),
    544282891: (
        "图书馆",
        "library",
        "文化",
        12,
        52,
        "闵行校区图书馆 闵行图书馆 图文信息中心 图书馆主楼 图书馆裙楼 图书馆大草坪 校图 library",
    ),
    1165002247: ("绿色化学材料大楼", "greenchem", "科研", 10, 46.5, "新化学楼 绿化楼 绿色化学 绿化学楼"),
    1580412780: ("大零号湾文化艺术中心", "theatre", "文化", 4, 25, "大零号湾文化艺术中心 剧场"),
    287716139: ("春华阁", "food", "餐饮", 3, 13.4, "秋林阁 研究生食堂 春华"),
    287716153: ("教师之家", "guest", "服务", 6, 23, "教师之家宾馆 宾馆"),
    "r3900454": (
        "人文楼",
        "humanities",
        "教学",
        4,
        17.4,
        "人文学院楼 文史楼 人文学院 中文系 中国语言文学系 历史学系 哲学系",
    ),
    "r7102102": (
        "法商楼",
        "finance",
        "教学",
        5,
        20.8,
        "法商学院 经济与管理学院 社会发展学院 法商北楼 法商南楼",
    ),
    "r8209808": (
        "信息楼",
        "info",
        "科研",
        5,
        21.4,
        "信息科学技术学院 信息与电子工程学院 集成电路科学与工程学院 物理信息楼",
    ),
    "r9119286": ("河口海岸大楼裙楼", "coast", "科研", 2, 9.6, "河口海岸楼裙楼"),
}
# Gross floor areas for a reasonableness check, not used to infer building outlines.
areas = {
    288190701: 14432,
    544282891: 40377,
    288190696: 6272,
    "r7102102": 14944,
    "r3900454": 17107,
    288190697: 11392,
    "r8209808": 21305,
    288190685: 14915.4,
    535583343: 23817.2,
    288190703: 9287,
    288190702: 16939,
    288190693: 17083.3,
    288190692: 10930.6,
    288190683: 9748.3,
    288190684: 9747.3,
    288190689: 21711,
    288190687: 12732,
    288190688: 10079,
    288190686: 9542,
    288194917: 5223.22,
    288190707: 5671.61,
    288194924: 2965,
}
dormareas = {
    1: 5473,
    2: 5473,
    3: 6789,
    4: 6747,
    5: 8192,
    6: 8156,
    7: 7546,
    8: 7506,
    9: 7517,
    10: 5721,
    11: 5745,
    12: 7506,
    13: 7618,
    14: 7618,
    15: 5411,
    16: 7506,
    19: 6464,
    20: 7468,
    21: 6423,
    22: 7481,
}
pages = {
    "library": "https://jjc.ecnu.edu.cn/a1/cb/c19424a238027/page.htm",
    "physics": "https://phy.ecnu.edu.cn/5831/list.htm",
    "optics": "https://www.lps.ecnu.edu.cn/_t5993/35935/list.htm",
    "admin": "https://nt.shejis.com/page147?article_id=29611",
    "greenchem": "https://www.thepaper.cn/newsDetail_forward_32553603",
    "eastgate": "https://www.ecnu.edu.cn/info/1094/57963.htm",
    "westgate": "https://www.ecnu.edu.cn/info/1094/73052.htm",
    "dorm": "https://houqin.ecnu.edu.cn/78/85/c29173a424069/page.htm",
    "grad": "https://houqin.ecnu.edu.cn/78/85/c29173a424069/page.htm",
}
officialmap = "https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm"


def getOfficial():
    f = Path("data/source/places.json")
    return read(f)


specialNames = {
    "w288190697": "物理楼",
    "w535583343": "光学大楼",
    "w544282891": "图书馆",
    "w288190685": "化学楼",
    "w445063532": "资环楼",
    "w288190699": "数统楼北楼",
    "w288190700": "数统楼南楼",
    "w287716139": "春华阁",
    "w288190701": "行政办公楼",
}


def lookup(raw, osmcode, name):
    r = [x for x in raw if x.get("name") == name]
    if not r and osmcode:
        r = [x for x in raw if x.get("osm") == osmcode]
    return r[0] if r else {}


def readSolid():
    return read("research/architecture/solid.json")


def build():
    raw = getOfficial()
    solid = readSolid()
    places = []
    polygons = {}
    footprint = {}
    records = []
    eligible = [
        i
        for i in [*ways, *relations]
        if tags(i).get("building")
        and len(pts(i) if i in ways else [1, 2, 3]) > 2
        and campus.covers(shape(i).representative_point())
    ]

    def add(code, key, settings, gs, center=None, angle=None, mass=None, info=None, shapeNote=None):
        name, profile, category, floors, height, extra = settings
        ref = lookup(raw, code, name)
        if (
            profile in ("southgate", "westgate", "eastgate", "northgate", "gradgate")
            or key == "w445063532-life"
        ):
            ref = next((a for a in raw if name in a["name"] or a["name"] in name), ref)
        ali = list(dict.fromkeys([*extra.split(), *ref.get("aliases", [])]))
        if name in ali:
            ali.remove(name)
        if not gs and not center:
            raise ValueError(name)
        merged = unary_union(gs) if gs else Point(center).buffer(4)
        if center is None:
            center = coord(gs[0].centroid if profile == "library" else merged.centroid)
        if angle is None:
            angle = longaxis(merged)
        lnglat = gps(center)
        desc = info or ref.get("description") or ""
        if not desc:
            desc = "闵行校区的" + category + "建筑。"
            if profile == "dorm":
                desc = (
                    "位于剑川路以南、铁路北侧的"
                    + ("河西" if center[0] < -395 else "河东")
                    + "本科生公寓区。"
                )
            if profile == "grad":
                desc = "位于虹梅南路东侧的研究生公寓片区，靠近研究生公寓门。"
            if profile == "faculty":
                desc = "教师之家以东的青年教师生活区，北临河道。"
            if profile == "service":
                desc = "按公开地理数据保留的附属建筑，用途及外观细节尚待核实。"
        osmd = tags(code) if code and code in eligible else {}
        basis = "按楼层与同类建筑层高估算"
        if osmd.get("building:levels"):
            basis = "OSM 标注层数，按用途估算层高"
        if profile == "library":
            basis = "校基建处公布主楼 12 层、裙楼 4 层，总高 52 米"
        if profile == "admin":
            basis = "项目公告总高 47.2 米，楼层按楼宇房间号及立面推定"
        if profile == "theatre":
            basis = "开幕实拍的玻璃门厅、立柱和檐口比例估算，东向主立面据虹梅南路入口推定"
        if profile == "finance":
            basis = "按社会发展学院北楼、南楼五层房间号推定，层高估算"
        if profile == "greenchem":
            basis = "两栋 10 层，按施工单位照片和实验楼层高估算"
        if profile.endswith("gate"):
            basis = "按门洞、行人与邻近道路比例估算"
        source = pages.get(profile) or ref.get("source") or (pathFor(code) if code else officialmap)
        # Model override polygons come from the same parametric builders as the visual geometry.
        if profile in solid and solid[profile]:
            mass = unary_union([Polygon(v).buffer(0) for v in solid[profile] if len(v) > 2])
        if profile == "admin" and Path("data/source/administration.json").exists():
            mass = unary_union([Polygon(v) for v in read("data/source/administration.json")["solids"]])
        if key == "w288190683":
            mass = merged.union(Point(-371.5702, 222.6389).buffer(3.39, quad_segs=12))
        if key == "w288190684":
            mass = merged.union(Point(-316.5161, 171.6212).buffer(3.31, quad_segs=12))
        if mass is None:
            mass = merged
        mass = cleanup(mass)
        gref = shapeNote or "OSM 建筑外轮廓，分层、立面和屋顶近似"
        if profile in ["library", "physics", "optics", "xiayu", "union"]:
            gref = "OSM 定位，按公开实景重建体块与立面，细部近似"
        if profile.endswith("gate"):
            gref = "校方导览与 OSM 路口定位，门体按照片或示意图估算"
        area = areas.get(int(code[1:]) if code and code.startswith("w") else code) if code else None
        rec = dict(
            id=key,
            name=name,
            aliases=ali,
            category=category,
            profile=profile,
            center=coord(center),
            height=height,
            levels=floors,
            angle=round(angle, 6),
            description=desc,
            source=source,
            osm=code,
            locationNote=ref.get("locationNote", ""),
            basis=basis,
            shapeBasis=gref,
            degree=1
            if profile
            in (
                "library",
                "optics",
                "physics",
                "xiayu",
                "union",
                "admin",
                "greenchem",
                "gym",
                "teaching",
                "eastgate",
                "westgate",
                "southgate",
                "stand",
            )
            else (3 if profile in ("service", "faculty") else 2),
        )
        if key == "w445063532-life":
            rec["shapeBasis"] = "按校方功能分区分割相连楼体，分界约为 z=-89 m"
        rec["rings"] = [poly(g) for g in gs]
        rec["solids"] = serial(mass)
        places.append(rec)
        polygons[key] = mass
        footprint[key] = merged
        db = {k: v for k, v in rec.items() if k not in ["rings", "solids"]}
        db.update(
            coordinatesWGS84=lnglat,
            footprintAreaM2=round(mass.area, 1),
            osmUrl=pathFor(code) if code else None,
            areaReferenceM2=area,
        )
        records.append(db)

    for i in eligible:
        if i == "r7777910":
            continue
        k = int(i[1:]) if i[0] == "w" else i
        g = shape(i)
        t = tags(i)
        if k in profiles:
            settings = profiles[k]
        elif t.get("name", "").startswith("本科生公寓"):
            num = int(re.search(r"\d+", t["name"])[0])
            settings = (
                f"本科生公寓{num}号楼",
                "dorm",
                "住宿",
                6,
                19.8,
                f"本科生公寓{num} {num}号楼 本科宿舍{num} 本{num} "
                + ("河西" if num <= 6 else "河东")
                + f"公寓{num} 舍{num}",
            )
            areas[k] = dormareas[num]
        elif t.get("name", "").startswith("研究生公寓"):
            n = t["name"] if k != 287716146 else "研究生公寓14号"
            extra = " ".join(f"研究生公寓{j}号 研究生{j}号楼 研{j}" for j in re.findall(r"\d+", n))
            settings = (n, "grad", "住宿", 6, 20.1, extra + " 研究生宿舍")
        elif t.get("name", "").startswith("青年教师公寓"):
            settings = (t["name"], "faculty", "住宿", 5, 17, "青教公寓 教工公寓")
        else:
            raise ValueError((i, t))
        if k == 445063532:
            add(
                i,
                i,
                settings,
                [largest(g.intersection(box(-500, -300, -200, -89)))],
                shapeNote="联体建筑按校图分区，北段为资环楼",
            )
            add(
                i,
                i + "-life",
                ("生科楼", "research", "科研", 5, 21.7, "生物楼 生命科学学院 生命科学楼"),
                [largest(g.intersection(box(-500, -89, -200, 10)))],
                info="资环楼以南的生命科学教学科研空间，两部分沿西侧连成一体。",
            )
        elif k == 544282891:
            g2 = shape("r7777910")
            center = coord(g.centroid)
            add(
                i,
                i,
                settings,
                [g, g2],
                center,
                SOUTH_A,
                mass=unary_union(
                    [Point(center).buffer(20.8), g2, placeRect(-145, 184, 27, 24, SOUTH_A)]
                ),
                info="沿中央草坪向北，圆弧形玻璃主楼与向西敞开的裙楼围出入口。主楼 12 层、裙楼 4 层，总高 52 米，由同济大学建筑设计研究院设计。",
            )
        elif k == 1165002247:
            # Old site polygon includes the road setback. Two parallel wings plus a lower connecting plinth.
            c = (-117, 615)
            a = SOUTH_A
            gs = [
                rectLocal(c, a, 0, -37, 102, 25),
                rectLocal(c, a, 0, 35, 102, 25),
                polyLocal(
                    c,
                    a,
                    [(-51, -24), (36, -24), (28, -15), (23, -5), (22, 4), (27, 14), (38, 23), (-51, 23)],
                ),
            ]
            add(
                i,
                i,
                settings,
                gs,
                c,
                a,
                shapeNote="OSM 旧建设用地内，按竣工航拍重建南北双塔与裙房，边线估算",
                info="校园南部的新科研楼。两栋十层实验楼沿东川路平行布置，低层连体围合出入口空间。与樱桃河畔的化学楼分开建档。",
            )
        elif k == 288190701:
            # Main high slab and its curved conference wing have different heights.
            add(
                i,
                i,
                settings,
                [g],
                [130, 524.8],
                -0.01,
                shapeNote="OSM 弧形底座，依校园导览及照片区分高层办公体量和低层会议翼",
            )
        elif k in [288190697, 535583343]:
            add(i, i, settings, [g], angle=SOUTH_A if k == 288190697 else 0)
        else:
            add(i, i, settings, pieces(g))
    for key, name, alias, c, a, h in [
        (
            "southgate",
            "南门",
            "正门 东川路500号 东川路 南大门 校门 华东师范大学正门",
            SOUTH,
            SOUTH_A,
            8.6,
        ),
        ("westgate", "光华门", "西门 西大门 莲花南路5005号 牌楼", WEST, WEST_A, 11.8),
        ("eastgate", "大夏门", "东门 东大门 虹梅南路5777号", (352, -168), -1.884, 6.3),
        ("northgate", "北门", "剑川路399号 北大门", (-117.8, -673.8), 2.80, 5.3),
        ("gradgate", "研究生公寓门", "研究生公寓大门 虹梅南路5800号", (364, -349.5), 1.45, 4.6),
    ]:
        if key == "southgate":
            s = [Point(offset(c, a, j * 37.5, 0)).buffer(5.3) for j in (-1, 1)]
        elif key == "westgate":
            s = [
                rectLocal(c, a, 0, 0.5, 14, 2.1),
                *[rectLocal(c, a, j * 22.5, 0, 8, 6.4) for j in (-1, 1)],
                *[rectLocal(c, a, j, -65, 1.85, 2.6) for j in (-8.78, -3.2, 3.2, 8.78)],
            ]
        elif key == "eastgate":
            s = [rectLocal(c, a, j, 0, 1.5, 1.55) for j in (-10.4, -5.1, 5.1, 10.4)]
        else:
            s = [rectLocal(c, a, j * 5.5, 0, 1.55, 1.55) for j in (-1, 1)]
        add(
            None,
            key,
            (name, key, "校门", 1, h, alias),
            [],
            c,
            a,
            mass=unary_union(s),
            info={
                "southgate": "东川路 500 号，校区正门。沿杏林路进入校园，可见中央草坪与图书馆。",
                "westgate": "莲花南路 5005 号。2026 年更新后的西门以光华门为标志，穿过桥面与三孔牌楼可向图书馆方向前行。",
                "eastgate": "虹梅南路 5777 号。2021 年重建的大夏门以石柱和弧形铁艺门扇为特征。",
                "northgate": "剑川路 399 号，靠近本科生公寓和北侧文化设施。",
                "gradgate": "虹梅南路 5800 号，通往研究生公寓片区。",
            }[key],
        )
    return places, polygons, footprint, records


if __name__ == "__main__":
    ps, gs, _, rs = build()
    print(len(ps), "sites", round(sum(p.area for p in gs.values())), "m²")
    print(
        [
            (a, b, round(p.intersection(q).area))
            for a, p in gs.items()
            for b, q in gs.items()
            if a < b and p.intersection(q).area > 2
        ]
    )
