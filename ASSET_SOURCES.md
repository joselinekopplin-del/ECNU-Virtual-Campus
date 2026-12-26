# 素材、测绘基准与许可

项目以东川路 500 号的闵行校区为对象。校名、校区和建筑物名称用于说明地点。左上角的门楼图标由项目绘制，页面是独立开发的可视化作品。没有复制官方三维模型，也没有把商业卫星底图或学校宣传照打包成地面与墙面纹理。

## 如何追溯一栋楼

在 [建筑数据库](BUILDING_DATABASE.json) 中查中文名。每项给出项目编号、别名、经纬度、局部米制中心、用途、外轮廓依据、层高估计、来源网址和步行接近点。以 w 开头的编号对应 OpenStreetMap 的 way，以 r 开头的编号对应 relation。资环楼和生科楼沿联体建筑分区，图书馆的主楼和裙楼合为一项。校门另设稳定编号。

| 索引 | 可查内容 |
|---|---|
| [同名地点与地图勘误](docs/MAP_NOTES.md) · [逐条对照](data/source/places.json) · [配准检查](data/source/registration.json) | 旧名、门牌号、两校区排除、复合楼和公寓重号依据 |
| [七处重点建筑](docs/LANDMARKS.md) · [逐图参考记录](research/architecture/references.json) | 图书馆、正门、光华门、物理楼、光学大楼、夏雨厅、大学生活动中心 |
| [公共教学楼](docs/TEACHING.md) · [东侧院楼](docs/EASTERN.md) · [南侧科研楼](docs/SOUTHERN.md) | 门廊、中庭、校牌、连廊、弧形立面及楼顶构造 |
| [行政办公楼](docs/ADMINISTRATION.md) · [运动设施](docs/ATHLETICS.md) | 行政楼曲面、停车区、田径场、看台、体育馆和分场 |
| [桥梁与亲水平台](docs/BRIDGES.md) · [铁路与下穿通道](docs/RAILWAY.md) · [环境与实景对照](docs/SITE_DETAILS.md) | 通道剖面、桥面高度、护栏、树种、岸线与步道 |
| [实拍照片许可](docs/PHOTO_LICENSES.md) · [照片索引](public/photos/index.json) · [原网页索引](public/photos/links.json) | 每张图片的来源、作者、日期、许可、处理方式、对应地点，另列仅可外链的资料 |

## 地理数据

© [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采用 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。2026 年 12 月 26 日从 [OSM API](https://api.openstreetmap.org/api/0.6/map?bbox=121.438,31.022,121.462,31.044) 取得矢量数据。校界以 [way 293438840](https://www.openstreetmap.org/way/293438840) 为基准。[地理快照](data/source/minhang-osm.json.gz) 已去掉编辑者和变更集信息，保留几何、复合面关系和对建模有用的属性。

[处理后的地理数据库](data/geodata/)和随网页分发的 [校园数据](public/data/campus.json)、[步行图](public/data/navigation.json)按 ODbL 1.0 提供。加工包括投影、联合与切分建筑面、估算楼高、补桥下水体、校正旧路口、以公开事实补充地名及部分步道、裁掉通行障碍和路网结点化。外部引用、照片、纹理和软件分别遵循各自条款。再次分发应保留开放数据署名、许可链接和可取得衍生数据库的途径。

## 植被与遥感

Contains modified Copernicus Sentinel data 2025.

- 产品为 Sentinel-2 L2A，S2B_51RUQ_20250916_0_L2A，2025 年 9 月 16 日。[检索记录](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_51RUQ_20250916_0_L2A)及 [Copernicus 使用条件](https://dataspace.copernicus.eu/terms-and-conditions)。
- [脚本](scripts/remote_sensing.py)只读取覆盖校区的红、近红外及检查用可见光影像块，保留 [10 米植被指数栅格](data/source/vegetation-20250916.png)及[元数据](data/source/vegetation.json)。原始产品已经应用 BOA 偏移量，因此避免二次扣减。植被指数只约束成片绿地的相对疏密，分辨率不支持逐株测量。
- 本区域检索到的 OpenAerialMap 覆盖在千米尺度，未作建筑依据。未使用带坐标偏移的商业地图切片作为校对底图。

## 公开资料只作观察和事实核对

- [校方概况](https://www.ecnu.edu.cn/)、[地理科学学院导览图](https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm)、[数学会议手册第 12 页](https://math.ecnu.edu.cn/gg/20260312_zhyhyth.pdf#page=12)、[校方数字地图入口](https://3dmap.ecnu.edu.cn/)。导览图与示意图用于辨认楼名、门牌和邻接关系，不导出原图或官方模型。
- [闵行图书馆设计及层数](https://jjc.ecnu.edu.cn/a1/cb/c19424a238027/page.htm)、[物理学院](https://phy.ecnu.edu.cn/5831/list.htm)、[精密光谱高等研究院](https://www.lps.ecnu.edu.cn/_t5993/35935/list.htm)、[光学楼办公地址](https://faculty.ecnu.edu.cn/_s29/zsa/main.psp)、[社会发展学院行政办公地址](https://soci.ecnu.edu.cn/cd/06/c10612a183558/page.htm)。
- [后勤保障部公寓分区](https://houqin.ecnu.edu.cn/78/85/c29173a424069/page.htm)、[能源管理采购文件 H2024294 第 15–17 页](https://cgxx.ecnu.edu.cn/cms/contentwh/download.htm?attachmentid=1887500682444bf79b17da998d14e331#page=15)。面积表包括合并统计和地下空间，不能简单用建筑面积除以占地面积冒充实测层数。
- [光华门启用](https://www.ecnu.edu.cn/info/1094/73052.htm)、[大夏门开门图文](https://www.ecnu.edu.cn/info/1094/57963.htm)、[东门交叉口改造方案](https://www.ecnu.edu.cn/info/1183/57774.htm)、[校方上观号七重门实景](https://sghexport.shobserver.com/html/baijiahao/2021/06/07/454047.html)、[校方教学空间改造](https://sghexport.shobserver.com/html/baijiahao/2020/11/26/304466.html)。同一专题中的中北校区建筑按照片注记排除。
- [学校樱花步道航拍视频](https://www.ecnu.edu.cn/info/1099/55539.htm)、[2025 年樱花步道图](https://www.ecnu.edu.cn/info/1094/69110.htm)、[2026 年步道与平台图文](https://www.ecnu.edu.cn/info/1426/71842.htm)、[大学生活动中心屋顶花园](https://sghexport.shobserver.com/html/baijiahao/2021/03/04/374082.html)、[夏雨厅翻修](https://www.ecnu.edu.cn/info/1094/57577.htm)。视频只在本机提取参考画面，没有进入应用、模型或截图。
- [大零号湾文化艺术中心开幕实景](https://www.ecnu.edu.cn/info/1094/64705.htm)、[上海市文化和旅游局报道](https://whlyj.sh.gov.cn/gqfc/20231023/c228000947d34176818ed1527cd1617d.html)、[绿色化学材料大楼建设资料](https://xxgk.ecnu.edu.cn/ea/43/c11937a387651/page.htm)、[施工单位竣工报道](https://www.thepaper.cn/newsDetail_forward_32553603)。用外立面与场地范围核对结构，未引入原效果图。

## 可本地使用的纹理

原始材质按 [Poly Haven CC0 1.0](https://polyhaven.com/license) 取得。以下列出原作者并保留[文件级清单和校验值](data/materials/manifest.json)。所有其他门牌、栏杆、路灯、车、长椅、人物、枝干和植株几何由程序生成。

| 原素材 | 作者 | 变换与使用 |
|---|---|---|
| [Grass Ground](https://polyhaven.com/a/grass_ground)、[Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | 灰度与反差归一，分层草地细节 |
| [Clean Asphalt](https://polyhaven.com/a/clean_asphalt)、[Precast Stone Paving](https://polyhaven.com/a/precast_stone_paving) | Dimitrios Savva | 近地沥青与铺装通道 |
| [Brick Wall 003](https://polyhaven.com/a/brick_wall_003) | Dimitrios Savva、Rob Tuytel | 砖墙灰度细节 |
| [Concrete Wall 006](https://polyhaven.com/a/concrete_wall_006) | Charlotte Baglioni、Dario Barresi | 清水混凝土表面 |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02)、[Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) | Rico Cilliers、Rob Tuytel | 只取叶片颜色和透明遮罩，组合为远景树冠。近景枝叶由程序生成 |

## 程序依赖

网页直接携带 Three.js 及其附加模块、Lucide 图标、meshoptimizer 解码器和 Basis Universal 转码器。[第三方许可文本](public/third-party.txt)随构建分发。开发依赖见 [package.json](package.json)、[锁文件](pnpm-lock.yaml)及 [Python 环境清单](requirements.txt)。网页中仅有署名与参考资料链接需要联网访问，主场景的网络请求均使用本站相对地址。

地理预处理工具使用 [pyproj](https://github.com/pyproj4/pyproj) 与 [PROJ](https://proj.org/)。本机保留的 Windows 开发依赖不随仓库和网页分发。其他机器可使用 requirements.txt 安装。
