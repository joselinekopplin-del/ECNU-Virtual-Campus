"""Match hand-checked ECNU Minhang public place facts to the project's OSM features.
Run from any directory. Source navigation diagrams are unnecessary at runtime or for generation.
No map images or vectors are derived into shapes here. Pixel pairs only identify map labels.
"""

import json, os, sys, re
from pathlib import Path
from collections import Counter
import numpy as np
from shapely.geometry import Polygon, LineString, Point

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[1]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT / "scripts"))
import geom as campus

MAP = "https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm"
ADM = "https://nt.shejis.com/page147?article_id=29611"
LIB = "https://jjc.ecnu.edu.cn/a1/cb/c19424a238027/page.htm"
GEO = "https://geo.ecnu.edu.cn/ce/82/c42634a773762/page.htm"
STUDENT = "https://houqin.ecnu.edu.cn/78/85/c29173a424069/page.htm"
FOOD = "https://houqin.ecnu.edu.cn/28820/list.htm"
ART = "https://www.ecnu.edu.cn/info/1094/73052.htm"
SPECTRA = "https://www.lps.ecnu.edu.cn/_t5993/35935/list.htm"
RIVER = "https://history.ecnu.edu.cn/95/7e/c33432a365950/page.htm"
SPORT = "https://www.ecnu.edu.cn/info/1094/59560.htm"
LAWN = "https://zhwx.ecnu.edu.cn/9d/f6/c28386a761334/page.htm"
NATURE = "https://www.ecnu.edu.cn/info/1094/63450.htm"
PROJ = "https://xxgk.ecnu.edu.cn/ea/43/c11937a387651/page.htm"
SHANGYI = "https://sghexport.shobserver.com/html/baijiahao/2022/02/03/651093.html"
ENERGY = "https://cgxx.ecnu.edu.cn/cms/contentwh/download.htm?attachmentid=1887500682444bf79b17da998d14e331#page=15"


def geom(osm):
    if osm.startswith("w"):
        pts = campus.pts(osm)
        if pts[0] != pts[-1]:
            return LineString(pts)
    return campus.shape(osm)


places = []


def add(osm, code, px, name, category, aliases, desc, note, source=MAP, *, position=None, **kw):
    if isinstance(osm, int):
        osm = "w" + str(osm)
    if position is None:
        g = geom(osm)
        c = g.centroid if g.geom_type != "LineString" else g.interpolate(0.5, normalized=True)
        if not g.buffer(0.05).contains(c):
            c = g.representative_point()
        position = [round(c.x, 1), round(c.y, 1)]
    aliases = list(dict.fromkeys(a for a in aliases.split("|") if a and a != name))
    places.append(
        dict(
            name=name,
            aliases=aliases,
            category=category,
            description=desc,
            source=source,
            locationNote=note,
            osm=osm,
            code=str(code) if code else None,
            mapPixel=px,
            position=position,
            **kw,
        )
    )


# 校方数字编号，地图像素点选楼体，优先用于对应，位置以 OSM 或单独核对点为准。
add(
    288190701,
    1,
    [2087, 2557],
    "行政办公楼",
    "行政",
    "办公楼|行政楼|行政大楼|校办|学校办公室",
    "东川路正门东北侧的弧形办公楼，学校办公室等部门在此办公。环路围合入口，西侧小桥通向校园中轴。",
    "办公楼环路内，隔水与杏林东路相接。",
    "https://u-office.ecnu.edu.cn/cb/18/c34079a379672/page.htm",
    heightM=47.2,
    heightSource=ADM,
    levelsEstimate=12,
    levelsBasis="审计处列闵行行政办公楼1201室，按楼层编号推定。",
    references=["https://shenji.ecnu.edu.cn/lxwm/list.htm"],
)
add(
    288190696,
    2,
    [2018, 2318],
    "外语楼",
    "教学",
    "外语学院|外国语学院|外语学院楼|外语大楼",
    "外语学院的教学办公场所。南临河道，向北经过法商楼可到人文楼。",
    "中轴东侧，法商楼南面。",
    "https://www.fl.ecnu.edu.cn/_t2030/2f/b0/c11678a143280/page.htm",
)
add(
    "r7102102",
    3,
    [1998, 2217],
    "法商楼",
    "教学",
    "法商南楼|法商北楼|政治与国际关系学院|法商学院楼",
    "南北两翼以连廊相接。政治与国际关系学院在法商南楼设有办公室，法学院的法学楼则在西操场北侧。",
    "外语楼与人文楼之间。",
    "https://polis.ecnu.edu.cn/a/91",
)
add(
    "r3900454",
    4,
    [1970, 2055],
    "人文楼",
    "教学",
    "人文学院|人文学院楼|文史哲楼|中文系|历史学系|哲学系|文史哲大楼|人文大楼|中国语言文学系",
    "院落和弧形东翼围成文史哲教学科研楼群。中文系等院系在此开展教学及学术活动。",
    "图书馆前广场东侧，法商楼以北。",
    LAWN,
)
add(
    539852471,
    5,
    [1390, 2715],
    "河口海岸大楼 A 楼",
    "科研",
    "河口海岸大楼|河口海岸楼A座|河口海岸A楼|地理科学学院|地科院|空间人工智能学院|河口楼",
    "地理科学学院行政办公室和读书区在 A 楼六层，空间人工智能学院也在此办公。东侧可见尚义桥。",
    "校区西南角，靠近莲花南路和东川路。",
    GEO,
    references=["https://geoai.ecnu.edu.cn/48292/list.htm"],
)
add(
    539852472,
    5,
    [1431, 2843],
    "河口海岸大楼 B 楼",
    "科研",
    "河口海岸楼B座|河口海岸B楼|地理科学学院|空间人工智能学院",
    "河口海岸大楼南侧楼栋，与 A 楼围成内院。这里设有地理与空间信息相关的研究办公空间。",
    "河口海岸 A 楼南侧，靠近东川路。",
    "https://faculty.ecnu.edu.cn/_s52/xf2/main.psp",
    references=[GEO],
)
add(
    "r9119286",
    5,
    [1443, 2755],
    "河口海岸大楼裙楼",
    "科研",
    "河口海岸楼裙房|河口海岸裙楼",
    "低层翼楼位于 A、B 两栋楼之间，分列院落两侧。",
    "A、B 楼之间，两个低层体块。",
    GEO,
)
add(
    288190697,
    6,
    [1450, 2473],
    "物理楼",
    "科研",
    "物理学院|物理学系|物理系|物理与电子科学学院|物理与材料科学学院|物理大楼|物理信息楼|物理楼裙楼|物理实验教学中心",
    "物理学院的教学科研楼。长条形主楼南面临水，北侧连着裙楼。精密光谱研究院所在的光学大楼位于西操场东侧。",
    "信息楼南侧，光华路以东，河道北岸。",
    "https://phy.ecnu.edu.cn/5833/list.htm",
    references=["https://xxgk.ecnu.edu.cn/98/25/c11937a432165/page.htm"],
)
add(
    "r8209808",
    7,
    [1391, 2358],
    "信息楼",
    "科研",
    "信息与电子工程学院|集成电路科学与工程学院|通信与电子工程学院|信息科学技术学院|信息大楼|电子系",
    "信息与电子工程学院的教学科研场所。主体和东北侧斜向翼楼相接，向南可到物理楼。",
    "数统楼和物理楼之间。",
    "https://faculty.ecnu.edu.cn/_s15/yz/main.psp",
)
add(
    288190699,
    8,
    [1396, 2173],
    "数统楼北楼",
    "教学",
    "数统楼|数学楼|数学系|数学科学学院|数学与统计楼|数学统计楼|数学学院|数统北楼",
    "数统楼北侧教学办公楼，毗邻西门进入校内后的东西向主路，可由此向西前往秋实阁。",
    "第三教学楼以南，北翼与南翼相连。",
    MAP,
    group="数统楼",
)
add(
    288190700,
    8,
    [1417, 2225],
    "数统楼南楼",
    "教学",
    "数统楼|统计学院|统计学系|金融与统计学院|数学统计楼|数统南楼",
    "数统楼南翼，与北翼相连。南面依次为信息楼和物理楼。",
    "数统楼靠近信息楼的一翼。",
    MAP,
    group="数统楼",
)
add(
    544282891,
    9,
    [1557, 2027],
    "图书馆主楼",
    "文化",
    "图书馆|闵行校区图书馆|闵行图书馆|图文信息中心|图书馆大楼|图书馆主馆|图书馆主楼大厅|Library",
    "同济大学建筑设计研究院设计的闵行校区图书馆于 2006 年启用。主楼共 12 层，总高 52 米。楼南是广场和大草坪。",
    "图书馆裙楼西南方，面向校园中轴。",
    LIB,
    heightM=52,
    levels=12,
    references=["https://lib.ecnu.edu.cn/430/list.htm", "https://lib.ecnu.edu.cn/gnbj_455/list.htm"],
    group="图书馆",
)
add(
    "r7777910",
    9,
    [1585, 1891],
    "图书馆裙楼",
    "文化",
    "图书馆副楼|图书馆报告厅|图书馆裙房|闵行图书馆裙楼|图文信息中心",
    "四层裙楼在主楼北面，弧形内侧与主楼相接。这里设有文化艺术展厅和阅读服务空间。",
    "樱桃河以南，主楼东北方。",
    LIB,
    levels=4,
    references=["https://lib.ecnu.edu.cn/_s808/332/list.psp"],
    group="图书馆",
)
add(
    288190693,
    10,
    [1862, 1850],
    "第一教学楼",
    "教学",
    "一教|教一|第一教室楼|1教|教1|一教楼|第一公共教学楼",
    "靠近人文楼的大型公共教学楼，教学楼两翼转折围合出院前空间。沿北侧步道可到二教。",
    "图书馆东侧，二教以南、人文楼以北。",
    GEO,
)
add(
    288190692,
    11,
    [1826, 1682],
    "第二教学楼",
    "教学",
    "二教|教二|第二教室楼|2教|教2|二教楼|第二公共教学楼",
    "沿樱桃河南岸展开的公共教学楼。楼北隔河可望艺术传播楼，向东可前往夏雨厅。",
    "一教北面，北侧临河。",
)
add(
    288190683,
    12,
    [1275, 2015],
    "第三教学楼",
    "教学",
    "三教|教三|3教|教3|三教楼|第三公共教学楼",
    "图书馆西侧的公共教学楼，和北面的四教并列。由西门进校后向东北走可到。",
    "四教与数统楼之间。",
)
add(
    288190684,
    13,
    [1236, 1900],
    "第四教学楼",
    "教学",
    "四教|教四|4教|教4|四教楼|第四公共教学楼",
    "位于樱桃河南岸的公共教学楼。与三教之间有步道连接，向东可到图书馆。",
    "三教北面，隔樱桃河与化学楼相望。",
)
add(
    288190685,
    14,
    [1243, 1703],
    "化学楼",
    "科研",
    "化学系|化学与分子工程学院|老化学楼|化学学院",
    "樱桃河北岸的化学教学科研楼，南面隔河是四教。东川路附近的绿色化学材料大楼是另一组新楼。",
    "生科楼以南、四教以北。",
)
add(
    445063532,
    15,
    [1240, 1556],
    "生科楼",
    "科研",
    "生命科学学院|生命科学楼|生物楼|生科院大楼|生科院",
    "生命科学学院所在的南侧楼群，和资环楼通过西侧翼楼衔接。楼南靠近化学楼和樱桃河。",
    "同一 OSM 轮廓的南区，分界为近似。",
    "https://life.ecnu.edu.cn/18262/list.htm",
    position=[-363, -56],
    part="south",
    group="资环楼与生科楼",
)
add(
    445063532,
    16,
    [1238, 1408],
    "资环楼",
    "科研",
    "资源与环境楼|资环大楼|生态与环境科学学院|资源与环境科学学院|地理科学学院实验室|资环学院",
    "生态与环境科学学院办公教学场所，地理科学学院也在此设有实验室和机房。地理科学学院办公室在河口海岸大楼。",
    "同一 OSM 轮廓的北区，南面与生科楼相接。",
    "https://sees.ecnu.edu.cn/41140/list.htm",
    position=[-361, -145],
    part="north",
    group="资环楼与生科楼",
    references=[GEO],
)
add(
    535583343,
    17,
    [1235, 1276],
    "光学大楼",
    "科研",
    "精密光谱|精密光谱科学与技术国家重点实验室|精密光谱科学与技术高等研究院|精密光谱实验室|光学楼|光谱楼|理科实验大楼|理科实验楼|光学大楼A座|LPS",
    "精密光谱科学与技术高等研究院及相关实验室位于此楼。大楼在西操场东侧，向南可到资环楼，向北是实验 D 楼。",
    "资环楼以北、实验 D 楼以南。",
    SPECTRA,
    references=[
        "https://www.lps.ecnu.edu.cn/sysjj/list.htm",
        "https://phy.ecnu.edu.cn/df/45/c5679a450373/page.htm",
    ],
)
add(
    288190690,
    18,
    [1661, 1514],
    "艺术传播楼（艺术区）",
    "教学",
    "艺术传播楼|艺术传媒楼|艺术学院|美术学院|美院|艺术楼|艺术与传播楼",
    "靠近樱桃河的艺术教学楼，东端呈圆形。与北侧实验 A 楼、东北侧传播区共同围出滨河教学片区。",
    "校图 18 号楼群南侧，按轮廓分区。",
    MAP,
    group="艺术传播楼",
)
add(
    288190691,
    18,
    [1773, 1445],
    "艺术传播楼（传播区）",
    "教学",
    "传播学院|传播楼|艺术传播楼|艺术传媒楼|艺术与传播楼|传院",
    "传播学院所在的楼区，几段斜向翼楼围合成院，东南面临河。沿河可到大夏路和夏雨厅。",
    "校图 18 号楼群东北侧，按轮廓分区。",
    MAP,
    group="艺术传播楼",
)
add(
    288190689,
    19,
    [1596, 1370],
    "实验 A 楼",
    "科研",
    "实验A楼|实验楼A|实验楼A座|A楼|实验A|生态与环境科学学院实验室",
    "多翼教学科研楼，设有生态与环境科学等学科的科研办公空间。南面与艺术传播楼相邻。",
    "实验 B 楼东南侧，樱桃河北岸。",
    "https://faculty.ecnu.edu.cn/_s31/xjy2/main.psp",
)
add(
    288190687,
    20,
    [1521, 1245],
    "实验 B 楼",
    "科研",
    "实验B楼|实验楼B|实验楼B座|B楼|实验B",
    "实验楼群中部的教学科研楼，分为相互呼应的两翼。向东南沿道路可到实验 A 楼。",
    "实验 C 楼与实验 A 楼之间。",
)
add(
    288190688,
    21,
    [1396, 1205],
    "实验 C 楼",
    "科研",
    "实验C楼|实验楼C|实验楼C座|C楼|实验C|地理科学学院机房",
    "地理科学学院等单位在这里设有实验和学习空间。楼北临河，西面与实验 D 楼相邻。",
    "实验 B 楼西北面、实验 D 楼以东。",
    GEO,
)
add(
    288190686,
    22,
    [1242, 1162],
    "实验 D 楼",
    "科研",
    "实验D楼|实验楼D|实验楼D座|D楼|实验D",
    "实验楼群西端的楼栋。北面与本科生公寓隔河相望，往南是光学大楼。",
    "光学大楼北面、校医院以东。",
    GEO,
)
add(
    541887328,
    23,
    [1012, 1128],
    "法学楼",
    "教学",
    "法学院|法学院楼|法律系",
    "法学院在此开展教学、研讨和学术活动。楼北临河，校医院在东侧，西操场在南面。",
    "校图 23 号，区别于校图 3 号法商楼。",
    "https://law.ecnu.edu.cn/f6/69/c45055a718441/page.htm",
)
add(
    288194915,
    24,
    [1053, 799],
    "学生发展空间",
    "服务",
    "河西综合楼|河西学生发展空间",
    "本科生公寓河西片区的学生公共空间，南面邻近冬日厅。",
    "本科生公寓 5、6 号楼东侧，河西。",
)
add(
    288190708,
    25,
    [1209, 758],
    "学生共享空间",
    "服务",
    "孟宪承书院|河东学生共享空间|涵芬楼阅读体验中心|孟院",
    "本科生公寓河东片区的公共服务与活动空间，孟宪承书院曾在这里举办学生活动。",
    "冬月厅北侧，河东。",
    "https://mxcsy.ecnu.edu.cn/09/32/c29519a330034/page.htm",
    references=["https://houqin.ecnu.edu.cn/10865/list.htm"],
)


add(
    288190702,
    "A",
    [1856, 1018],
    "体育馆",
    "体育",
    "体育与健康学院|体育中心|游泳馆|体健学院|闵行体育馆|体育学院|室内游泳馆",
    "体育与健康学院和室内体育场馆所在建筑群。东侧分布室外球场和田径场，南面与大学生活动中心相望。",
    "东操场看台以西、铁路南侧。",
    SPORT,
    references=["https://tyxx.ecnu.edu.cn/37916/list.htm"],
)
add(
    288190703,
    "B",
    [1860, 1218],
    "大学生活动中心",
    "服务",
    "学生活动中心|大活|学生之家|大学生活动中心C区报告厅|学生资助管理中心|学生之家B区",
    "学生社团与校园活动场所，设有报告厅和学生服务空间。体育馆在北面，向东南过桥可到夏雨厅。",
    "体育馆南侧，东操场西南。",
    LAWN,
    references=["https://zizhu.ecnu.edu.cn/", "https://xlzx.ecnu.edu.cn/e2/f3/c10582a778995/page.htm"],
)
add(
    1580412780,
    "C",
    [2050, 493],
    "大零号湾文化艺术中心",
    "文化",
    "文化艺术中心|文化中心|大零号湾|艺术中心|大零号湾剧场|大剧场",
    "剑川路与虹梅南路交会处的银色剧场，设有音乐会和舞台演出空间，建筑面积约 2.75 万平方米。",
    "校区东北角，铁路北侧。",
    "https://www.ecnu.edu.cn/info/1094/64705.htm",
    references=["https://whlyj.sh.gov.cn/gqfc/20231023/c228000947d34176818ed1527cd1617d.html"],
)
add(
    443577553,
    None,
    [1107, 1145],
    "校医院",
    "服务",
    "闵行校医院|校医院闵行分部|医务室|医院|门诊部",
    "校内医疗服务点，位于西操场东北侧，沿路过桥可前往本科生公寓。",
    "法学楼和实验 D 楼之间，河道交汇处以南。",
    "https://houqin.ecnu.edu.cn/dd/29/c40831a515369/page.htm",
    references=[RIVER],
)
add(
    288194917,
    None,
    [1064, 942],
    "冬日厅",
    "餐饮",
    "河西食堂|冬日餐厅|冬日食堂|河西餐厅|河西冬日厅",
    "河西本科生公寓区的食堂。东侧是通往河东公寓和冬月厅的桥，西面邻近 6 号楼。",
    "本科生公寓河西，学生发展空间南侧。",
    FOOD,
    group="河西",
)
add(
    288190707,
    None,
    [1268, 916],
    "冬月厅",
    "餐饮",
    "河东食堂|冬月餐厅|冬月食堂|河东餐厅|伊源餐厅|河东冬月厅",
    "河东本科生公寓区的食堂，二楼设有伊源餐厅。东侧邻近快递驿站和 8 号楼。",
    "本科生公寓河东，学生共享空间以南。",
    FOOD,
    group="河东",
)
add(
    293675413,
    None,
    [2048, 1366],
    "夏雨厅",
    "餐饮",
    "夏雨餐厅|夏雨食堂|华闵餐厅|华闵食堂|夏雨厅食堂|教工餐厅",
    "大夏门与教学区之间的食堂，楼内有学生餐厅和教工餐厅。往北过河可到大学生活动中心与东操场。",
    "东操场西南方，河道南岸。",
    FOOD,
    references=["https://houqin.ecnu.edu.cn/28801/list.htm"],
)
add(
    288194924,
    None,
    [1224, 2281],
    "秋实阁",
    "餐饮",
    "秋实餐厅|秋实阁食堂|秋实食堂|秋实|西门食堂",
    "光华门南侧、光华路旁的食堂，临近数统楼、信息楼和物理楼。楼西侧隔河是莲花南路。",
    "光华路以西、校车站北侧。",
    FOOD,
)
add(
    287716139,
    None,
    [2479, 929],
    "春华阁",
    "餐饮",
    "春华阁食堂|研究生食堂|研究生公寓食堂|研公食堂|秋林阁|春华餐厅|教育超市",
    "虹梅南路东侧研究生公寓区的餐饮和生活配套楼，三楼设有招待餐厅。旧导览资料也使用秋林阁这一称呼。",
    "研究生公寓门内北侧，1 号楼西面。",
    FOOD,
    references=[
        "https://cgxx.ecnu.edu.cn/cgggzz/1720.chtml",
        "https://lxs.ecnu.edu.cn/52/62/c47809a676450/page.htm",
    ],
    group="研究生公寓",
)
add(
    287716153,
    None,
    [2663, 1263],
    "教师之家宾馆",
    "服务",
    "教师之家|教师之家酒店|教师宾馆|教师公寓宾馆",
    "位于虹梅南路东侧独立住宿片区，靠近青年教师公寓，北面与研究生公寓隔河相望。",
    "虹梅南路旁，研究生公寓南侧河道以南。",
    "https://math.ecnu.edu.cn/academia/lie2015/information.html",
)
add(
    1165002247,
    None,
    None,
    "绿色化学材料大楼",
    "科研",
    "新化学楼|绿色化学材料大楼南楼|绿色化学材料大楼北楼|绿色化学大楼|化学与分子工程学院",
    "由南北两座塔楼及裙房组成，供化学和材料等领域教学科研使用。西面靠近紫竹源，与樱桃河北岸的原化学楼相距较远。",
    "地图出版后建成。OSM 轮廓覆盖建设用地，不能视为精确楼身。",
    PROJ,
    levels=10,
    position=[-104, 614],
    references=[
        "https://www.thepaper.cn/newsDetail_forward_32553603",
        "https://cgxx.ecnu.edu.cn/cggggc/2132.chtml",
    ],
    geometryNote="建设用地范围，双塔及裙楼需据实景另行估算。",
)
add(
    517197781,
    None,
    [1473, 1004],
    "生物实验室",
    "科研",
    "华东师范大学生物实验室|生物实验楼",
    "铁路与河道之间的实验建筑，位于体育馆西北。校图未单独标注名称，此处沿用开放地图记录。",
    "实验 B 楼的河对岸，铁路以南。",
    "https://www.openstreetmap.org/way/517197781",
    certainty="osm-only",
)
add(
    293675414,
    None,
    None,
    "西门附属用房",
    "服务",
    "",
    "西门南侧的小型附属建筑，沿用开放地图位置。改造后的用途待核实。",
    "西门出入口南面。",
    "https://www.openstreetmap.org/way/293675414",
    certainty="descriptive",
)
add(
    446630729,
    None,
    [1659, 987],
    "体育馆西北侧附属建筑",
    "服务",
    "",
    "开放地图记录的附属建筑组，校方导览图未标注独立名称。",
    "生物实验室以东、体育馆西北方。",
    "https://www.openstreetmap.org/way/446630729",
    certainty="descriptive",
)
add(
    293675409,
    None,
    [2088, 1053],
    "东操场看台",
    "体育",
    "东体育场看台|东田径场看台",
    "沿东操场西侧直道布置，朝向田径场和足球场。看台后方是室外球场。",
    "东操场西侧。",
)
add(
    249854308,
    None,
    [2198, 1060],
    "东操场",
    "体育",
    "东体育场|东田径场|东足球场|东操|东区操场|体育场",
    "靠近体育馆的田径运动区，跑道中央是足球场，西侧有看台和球场，南侧临河。",
    "体育馆东侧、夏雨厅东北。",
    MAP,
    references=[SPORT],
)
add(
    249854310,
    None,
    [905, 1266],
    "西操场",
    "体育",
    "西体育场|西田径场|西足球场|西操|西区操场",
    "校园西北侧的田径运动区，东侧邻近光学大楼，南侧依次是篮球场和网球场。",
    "法学楼以南，莲花南路以东。",
    MAP,
    references=[SPORT],
)
for oid, pixel, name, near in [
    (288194900, [2006, 1004], "东篮球场", "体育馆东侧、东操场看台西侧。"),
    (288194901, None, "东网球场", "东操场与大学生活动中心附近。"),
    (288194902, [2123, 1224], "东排球场", "东操场南侧。"),
    (130800163, [955, 1486], "西篮球场", "西操场南侧，西网球场以北。"),
    (130800175, [1005, 1626], "西网球场", "西篮球场南侧，河道北岸。"),
    (288194925, [1030, 1280], "西排球场", "西操场与光学大楼之间。"),
]:
    add(
        oid,
        None,
        pixel,
        name,
        "体育",
        name[0] + "区" + name[1:],
        near + "场地位置按开放地图记录，场线和细分片数为示意。",
        near,
        "https://www.openstreetmap.org/way/" + str(oid),
        certainty="osm-only",
    )
# 公寓按真实轮廓对应，避免根据数字补齐地图中没有的楼号。
UG = [
    (1, 288194918, [672, 918]),
    (2, 288194919, [692, 1006]),
    (3, 288194920, [792, 887]),
    (4, 288194921, [812, 986]),
    (5, 288194922, [926, 842]),
    (6, 288194923, [952, 960]),
    (7, 288194899, [1320, 703]),
    (8, 288194903, [1370, 894]),
    (9, 288194906, [1454, 650]),
    (10, 288194907, [1473, 733]),
    (11, 288194909, [1536, 796]),
    (12, 288194908, [1521, 881]),
    (13, 406357877, [1582, 591]),
    (14, 406357878, [1604, 657]),
    (15, 305096510, [1647, 779]),
    (16, 288194910, [1660, 868]),
    (19, 288194911, [1786, 742]),
    (20, 288194912, [1807, 842]),
    (21, 288194913, [1902, 722]),
    (22, 288194914, [1941, 822]),
]
for n, oid, pixel in UG:
    region = "河西" if n <= 6 else "河东"
    section = "一" if n <= 6 else ("二" if n <= 12 else "三")
    note = {
        1: "本科生公寓片区西北端，南面是 2 号楼。",
        2: "铁路以北，紧靠 1 号楼南侧。",
        3: "1 号楼与 5 号楼之间，南侧是 4 号楼。",
        4: "3 号楼以南，2 号楼与 6 号楼之间。",
        5: "学生发展空间西侧，6 号楼以北。",
        6: "冬日厅西侧，5 号楼以南。",
        7: "学生共享空间东侧，8 号楼北面。",
        8: "冬月厅东侧，靠近快递驿站。",
        9: "7 号楼与 13 号楼之间，10 号楼北面。",
        10: "9 号楼南侧，11 号楼西北面。",
        11: "12 号楼北侧，与 15 号楼相邻。",
        12: "11 号楼以南，位于 8 号楼和 16 号楼之间。",
        13: "靠近剑川路北门，14 号楼以北。",
        14: "北门内侧，位于 13 号楼与室外球场之间。",
        15: "14 号楼南侧，16 号楼以北。",
        16: "15 号楼南侧，靠近铁路。",
        19: "北门进校道路东侧，20 号楼以北。",
        20: "19 号楼以南、22 号楼以西。",
        21: "本科生公寓片区东端，22 号楼以北。",
        22: "21 号楼南面，靠近铁路。",
    }[n]
    add(
        oid,
        None,
        pixel,
        f"本科生公寓{n}号楼",
        "住宿",
        f"本科生公寓{n}|本科{n}号楼|本{n}|{region}{n}号楼|{region}{n}号宿舍|{region}宿舍|本科生宿舍{n}号楼|本科生公寓{section}片区",
        f"{region}公寓{section}片区的学生宿舍。{note}",
        note,
        STUDENT,
        group=region,
        plot="本科生公寓" + section + "片区",
        number=[n],
    )
GR = [
    ([1, 2], 287716140, [2617, 875]),
    ([3, 4], 287716141, [2804, 849]),
    ([5, 6], 287716142, [2975, 825]),
    ([7], 287716143, [2688, 961]),
    ([8], 287716144, [2872, 943]),
    ([9], 287716145, [3043, 927]),
    ([11], 287716147, [2746, 1053]),
    ([12], 287716148, [2873, 1051]),
    ([13], 287716149, [3006, 1026]),
    ([14], 287716146, [2623, 1084]),
    ([15], 287716150, [2730, 1125]),
    ([16], 287716151, [2859, 1121]),
    ([17], 287716152, [2994, 1102]),
]
for ns, oid, pixel in GR:
    n = ns[0]
    region = "北片区" if n in (1, 3, 7, 8) else "南片区"
    label = "、".join(map(str, ns))
    note = {
        1: "春华阁以东，7 号楼北侧。",
        3: "北排中段，8 号楼北侧。",
        5: "北排东端，9 号楼北侧。",
        7: "1、2 号楼以南，春华阁以东。",
        8: "7 号楼与 9 号楼之间，3、4 号楼南侧。",
        9: "8 号楼以东，5、6 号楼以南。",
        11: "7 号楼南面，15 号楼北侧。",
        12: "8 号楼南面，16 号楼北侧。",
        13: "9 号楼南面，17 号楼北侧。",
        14: "公寓门内东南侧，15 号楼西面。",
        15: "11 号楼南面，背靠河道。",
        16: "12 号楼南面，15 号楼与 17 号楼之间。",
        17: "13 号楼以南，南排东端。",
    }[n]
    aliases = ["研公", "研究生宿舍", "研究生公寓" + region]
    for k in ns:
        aliases += [f"研究生公寓{k}号楼", f"研公{k}", f"研公{k}号楼", f"研究生宿舍{k}号楼", f"研{k}号楼"]
    if n in (12, 14):
        aliases.append(f"留学生宿舍{n}号楼")
    desc = "虹梅南路东侧的研究生公寓。" + note + ("两栋公寓共用一处地图轮廓。" if len(ns) > 1 else "")
    add(
        oid,
        None,
        pixel,
        f"研究生公寓{label}号楼",
        "住宿",
        "|".join(aliases),
        desc,
        note,
        STUDENT,
        group="研究生公寓",
        plot="研究生公寓" + region,
        number=ns,
    )
for ns, oid, pixel, note in [
    ([1, 2, 3], 287716157, [2973, 1277], "青年教师公寓南排东侧。"),
    ([4, 5, 6], 287716158, [2866, 1290], "青年教师公寓南排西侧。"),
    ([7, 8, 9], 287716156, [3004, 1223], "青年教师公寓北排东侧。"),
    ([10, 11, 12], 287716155, [2905, 1230], "青年教师公寓北排中部。"),
    ([13, 14, 15], 287716154, [2808, 1231], "青年教师公寓北排西侧。"),
]:
    add(
        oid,
        None,
        pixel,
        f"青年教师公寓{ns[0]}–{ns[-1]}号",
        "住宿",
        "|".join(["青教公寓", "青年教师公寓", "青年教工公寓"] + [f"青年教师公寓{m}号" for m in ns]),
        note + "公寓组团位于教师之家宾馆东侧，与研究生宿舍之间隔着河道。",
        note,
        MAP,
        group="青年教师公寓",
        number=ns,
    )


# 校门、地标与水系。不同的 gateRoads 是位置线索，不是跨障碍的直线连接许可。
add(
    None,
    None,
    [1859, 2730],
    "南门（正门）",
    "校门",
    "南门|正门|主校门|东川路门|东川路500号|华东师范大学正门|华师大南门|学校大门",
    "闵行校区正门，位于东川路 500 号。入校后可沿杏林东路、杏林西路北行，经过大草坪前往图书馆。",
    "东川路北侧，双向门道与南广场交界处。",
    MAP,
    position=[12, 646],
    gateRoads=["w1013082419", "w1013082421"],
    address="东川路500号",
    certainty="entrance-estimate",
)
add(
    None,
    None,
    [1058, 2191],
    "光华门（西门）",
    "校门",
    "光华门|西门|莲花南路门|莲花南路5005号|华师大西门",
    "闵行校区西门于 2026 年 9 月改造后启用，牌楼取法光华大学原中山路校门，木构屋顶铺青筒瓦。进门过桥，北面可到三教、四教，南面是秋实阁。",
    "莲花南路东侧，西门过河桥口。",
    ART,
    position=[-455.5, 333.4],
    address="莲花南路5005号",
    gateRoads=["w131648498", "w131648504"],
    certainty="entrance-estimate",
)
add(
    None,
    None,
    [2471, 1339],
    "大夏门（东门）",
    "校门",
    "大夏门|东门|虹梅南路门|虹梅南路5777号|华师大东门",
    "闵行校区东门，2021 年重建，取意学校建校初期的校门。入校沿路向西可到夏雨厅、二教一带。",
    "虹梅南路西侧，与研究生公寓门分属不同地块。",
    "https://70.ecnu.edu.cn/info/1042/1749.htm",
    references=[
        "https://www.ecnu.edu.cn/info/1183/57774.htm",
        "https://www.ecnu.edu.cn/info/1094/57963.htm",
    ],
    position=[353, -161],
    geometryNote="大夏门已在2021年南移，门位依据校门外交通示意图与OSM紫龙路口估算，参见 MAP_NOTES.md。",
    address="虹梅南路5777号",
    gateRoads=["w131648533"],
    certainty="entrance-estimate",
)
add(
    None,
    None,
    [1621, 495],
    "北门",
    "校门",
    "北门|剑川路门|剑川路399号|华师大北门",
    "北门位于剑川路 399 号，入口靠近本科生公寓。往南经过铁路，可前往体育馆和大学生活动中心。",
    "本科生公寓 13 号楼东北侧。",
    MAP,
    position=[-119.9, -679.9],
    gateRoads=["w131648496"],
    address="剑川路399号",
    certainty="entrance-estimate",
)
add(
    None,
    None,
    [2431, 1046],
    "研究生公寓门",
    "校门",
    "研公门|研究生公寓大门|虹梅南路5800号|研究生宿舍门|研公西门",
    "研究生公寓区入口，在虹梅南路东侧。进门后左侧是春华阁，沿内部道路可到各宿舍楼。",
    "与大夏门隔虹梅南路，位于大夏门偏北处。",
    MAP,
    position=[360, -350.2],
    gateRoads=["w1096218269"],
    address="虹梅南路5800号",
    certainty="entrance-estimate",
)
add(
    None,
    None,
    [605, 990],
    "河西公寓西侧出入口",
    "校门",
    "河西公寓门",
    "校方导览图在 1、2 号楼之间标有出入口，未标独立门名。开放情况以现场公告为准。",
    "莲花南路东侧、铁路以北。",
    MAP,
    position=[-727, -388],
    certainty="descriptive",
    navigable=False,
)
add(
    1373300022,
    None,
    [1640, 2084],
    "图书馆前广场",
    "景观",
    "图书馆广场|图书馆前|图书馆前面|图书馆南广场",
    "主楼与大草坪之间的开放场地，适合从南面观察图书馆的主楼和裙楼。毕业季常有师生在此合影。",
    "图书馆南侧、杏林东西两路之间的广场。",
    LAWN,
)
add(
    None,
    None,
    [1693, 2248],
    "图书馆前大草坪",
    "景观",
    "大草坪|中心草坪|中央草坪|图书馆大草坪|图书馆前草坪|毕业典礼草坪",
    "图书馆南面的开阔草坪，杏林东路和杏林西路从两侧经过，弯曲小径穿行其中。这里曾举办毕业典礼，草坪旁有樱花林。",
    "南门与图书馆之间，中央绿地。",
    LAWN,
    position=[-78, 360],
    references=[
        "https://www.ecnu.edu.cn/info/1094/63122.htm",
        "https://gonghui.ecnu.edu.cn/67/97/c45835a223127/page.htm",
    ],
    certainty="area-estimate",
)
add(
    "r3905613",
    None,
    [1545, 1755],
    "樱桃河",
    "景观",
    "樱桃河畔|校河|樱桃河水面|樱桃河中心水面|莺窦河",
    "图书馆北面的樱桃河水面在这里展开，河中有一片林木茂密的生态岛。沿岸道路通向四教、艺术传播楼和二教。",
    "河滨路北侧。此点是水面观察中心，步行请到岸边。",
    RIVER,
    position=[-179, 67],
    navigable=False,
    references=[NATURE],
)
add(
    293675428,
    None,
    [1561, 1651],
    "樱桃河生态岛",
    "景观",
    "生态岛|樱桃河小岛|生态林|樱桃河上的生态岛",
    "樱桃河中的生态岛保留着约 3700 平方米的林地，为鸟类等生物提供栖息环境。可从两岸及跨河桥上远望。",
    "图书馆以北、艺术传播楼以南。",
    NATURE,
    navigable=False,
    group="樱桃河",
    overlap=["w608104134"],
)
add(
    351181085,
    None,
    [1509, 2698],
    "紫竹源",
    "景观",
    "尚义桥畔|樱桃河古河道|樱桃河旧河道|尚义桥园林|紫竹源水面",
    "校园西南角保留的一段樱桃河旧河道。尚义桥跨在水面上，岸边有六角凉亭，夏天可见荷叶。",
    "河口海岸大楼以东，绿色化学材料大楼以西。",
    "https://www.shobserver.com/sgh/detail?id=1751735",
    navigable=False,
    references=[RIVER],
)
add(
    351181088,
    None,
    None,
    "尚义桥",
    "桥梁",
    "环龙桥|蒋公桥|紫竹源古桥|尚義橋|石拱桥|尚义古桥",
    "明代始建的单孔石拱桥，东西向横跨樱桃河旧河道。青石桥身承托花岗石桥面，两侧各有 12 级石阶，桥侧刻有“尚義橋”。",
    "紫竹源水面北部，靠近河口海岸大楼。",
    SHANGYI,
    references=[
        RIVER,
        "https://www.meet-in-shanghai.net/cn/district-level-cultural-relics-protection-unit/shangyi-bridge-550811/",
    ],
    dimensions={"deckLengthM": 13.32, "deckWidthMidM": 2.82, "spanM": 4.4, "stepsPerSide": 12},
)
for oid, name, alias, note in [
    (
        424752993,
        "虹梅南路东侧桥段",
        "研究生公寓南侧桥段",
        "大夏门外沿虹梅南路东侧往北，经桥到研究生公寓片区。",
    ),
    (1013082420, "杏林西路跨河段", "杏林西路桥", "由南门沿杏林西路向北，跨河后可到大草坪西侧。"),
    (1013082422, "杏林东路跨河段", "杏林东路桥", "由南门沿杏林东路向北，跨河后可到大草坪东侧。"),
    (293675423, "行政楼西侧桥段", "行政楼桥", "由杏林东路向东，跨广场河可到行政办公楼。"),
    (131648501, "南区路口东侧桥段", "广场河桥", "行政楼北侧环路向西，经此桥段到杏林东路。"),
    (131648552, "大夏路南端桥段", "外语楼东南桥段", "通往外语楼东侧的大夏路。"),
    (131648538, "物理楼西南桥段", "光华路南桥", "光华路南端过河后可前往河口海岸大楼。"),
    (131648519, "西门北侧桥段", "光华门北侧桥段", "光华门往校内通行的北侧桥段。"),
    (131648526, "西门南侧桥段", "光华门南侧桥段", "光华门往校内通行的南侧桥段。"),
    (130799775, "西操场南侧桥段", "光华路北桥", "过桥连接西侧球场及四教附近道路。"),
    (
        838958910,
        "四教东北桥段",
        "樱桃河西桥|图书馆西北桥",
        "河滨路向北跨樱桃河，连接四教东北侧与生科楼一带。",
    ),
    (838958906, "生态岛北侧桥段", "樱桃河生态岛北桥", "樱桃河生态岛以北，邻近艺术传播楼。"),
    (
        838958908,
        "生态岛南侧桥段",
        "樱桃河生态岛南桥",
        "樱桃河生态岛以南，通向图书馆和二教之间的河滨路。",
    ),
    (131648506, "大夏路北端桥段", "艺术传播楼东桥", "艺术传播楼以东，向南连接二教一带。"),
    (131648536, "大学生活动中心南侧桥段", "大活南桥", "连接艺术传播楼与大学生活动中心、夏雨厅一带。"),
    (131648543, "体育馆西南桥段", "北门方向桥段", "体育馆至实验楼群的过河路段，向北可往北门。"),
    (131648511, "东操场东南桥段", "东操场桥", "东操场与大夏门之间的过河路段。"),
    (131648499, "校医院北侧桥段", "学林路桥", "校医院东侧往北，通向铁路及本科生公寓方向。"),
    (
        130799787,
        "本科生公寓间桥段",
        "河东河西桥|冬日厅桥|冬月厅桥",
        "河东与河西公寓之间的过河路段，毗邻冬日厅和冬月厅。",
    ),
]:
    add(
        oid,
        None,
        None,
        name,
        "桥梁",
        alias,
        note,
        "按道路或相邻地标描述，非核定桥名。",
        "https://www.openstreetmap.org/way/" + str(oid),
        certainty="descriptive",
    )


def dump(item, file):
    (BASE / file).write_text(json.dumps(item, ensure_ascii=False, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    assert len({m["name"] for m in places}) == len(places)
    for m in places:
        assert m["source"].startswith("https://")
        if m["osm"]:
            g = geom(m["osm"])
            if g.distance(Point(m["position"])) > 0.12:
                print("Check position", m["name"], g.distance(Point(m["position"])))
    dump(places, "places.json")
    print("Wrote", len(places), dict(Counter(m["category"] for m in places)))


def check_registration():
    """Loose diagram alignment for matching names only. No EPSG assignment or shape tracing."""
    controls = [
        m
        for m in places
        if m["mapPixel"]
        and (
            m.get("group") in ["河东", "河西"]
            and m["category"] == "住宿"
            or m.get("group") == "研究生公寓"
            and min(m.get("number", [0])) >= 11
            or m.get("group") == "青年教师公寓"
            or m["name"]
            in [
                "学生发展空间",
                "学生共享空间",
                "冬日厅",
                "冬月厅",
                "春华阁",
                "夏雨厅",
                "秋实阁",
                "体育馆",
                "东操场",
                "西操场",
                "法商楼",
                "光学大楼",
                "数统楼北楼",
                "数统楼南楼",
                "樱桃河生态岛",
                "第二教学楼",
                "第三教学楼",
            ]
        )
    ]
    u = np.array([[*m["mapPixel"], 1] for m in controls])
    v = np.array([[geom(m["osm"]).centroid.x, geom(m["osm"]).centroid.y] for m in controls])
    p = np.linalg.lstsq(u, v, rcond=None)[0]
    err = np.linalg.norm(u @ p - v, axis=1)
    loo = []
    for i in range(len(u)):
        keep = np.arange(len(u)) != i
        loo.append(np.linalg.norm(u[i] @ np.linalg.lstsq(u[keep], v[keep], rcond=None)[0] - v[i]))
    metrics = dict(
        count=len(err),
        medianM=round(float(np.median(err)), 2),
        p90M=round(float(np.quantile(err, 0.90)), 2),
        rmsM=round(float(np.sqrt(err @ err / len(err))), 2),
        leaveOneOutMedianM=round(float(np.median(loo)), 2),
        leaveOneOutP90M=round(float(np.quantile(loo, 0.9)), 2),
        leaveOneOutMaxM=round(float(np.max(loo)), 2),
    )
    report = dict(
        map=MAP,
        originalPixels=[3884, 3426],
        localOrigin=[121.44953, 31.03291],
        datum="WGS84",
        purpose="人工核对楼名。不是测绘精度估计，不据此移动 OSM 建筑或生成边线。",
        formula="[x,z] = [u,v,1] @ matrix, u right, v down, x east and z south in local metres",
        matrix=np.round(p, 8).tolist(),
        metrics=metrics,
        controls=[
            dict(
                name=m["name"],
                osm=m["osm"],
                labelPixel=m["mapPixel"],
                osmCentroid=v[i].round(2).tolist(),
                residualM=round(float(err[i]), 2),
                leaveOneOutM=round(float(loo[i]), 2),
            )
            for i, m in enumerate(controls)
        ],
        entrances=[
            dict(
                name=m["name"],
                mapPixel=m["mapPixel"],
                diagramApprox=(np.array([*m["mapPixel"], 1]) @ p).round(2).tolist(),
                estimate=m["position"],
            )
            for m in places
            if m["category"] == "校门"
        ],
    )
    dump(report, "registration.json")
    print("Controls", metrics)


if __name__ == "__main__":
    check_registration()
