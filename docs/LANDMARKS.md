# 闵行校区七处重点模型

在浏览器中，图书馆、物理楼、光学大楼、东川路南门、光华门、大学生活动中心和夏雨厅直接由 [Three.js 代码](../src/scene/landmarks/index.ts) 生成。远景保留主要轮廓和立面节奏，靠近后换成带窗框、栏杆、台阶和铭牌的版本。每个模型按材质合并为 4 或 5 批网格。

[models/landmarks](../models/landmarks/) 下另存了七份静态 GLB，供 Blender 等工具继续编辑。可将它们导入同一场景，位置会自动对齐。网页运行时无须请求这些副本。

## 文件与坐标

| 位置 | 文件 | 参考中心 X、Z（米） | 远景三角面 | 近景三角面 | 近景网格数 |
| --- | --- | --- | ---: | ---: | ---: |
| 图书馆 | [library.glb](../models/landmarks/library.glb) | −178.76，226.26 | 8,251 | 32,935 | 4 |
| 物理楼 | [physics.glb](../models/landmarks/physics.glb) | −209.34，479.35 | 2,392 | 15,052 | 4 |
| 光学大楼 | [optics.glb](../models/landmarks/optics.glb) | −351.58，−209.41 | 5,016 | 24,888 | 4 |
| 南门 | [southgate.glb](../models/landmarks/southgate.glb) | 19.00，659.00 | 3,066 | 12,014 | 5 |
| 光华门 | [westgate.glb](../models/landmarks/westgate.glb) | −456.00，334.00 | 7,074 | 36,752 | 5 |
| 大学生活动中心 | [union.glb](../models/landmarks/union.glb) | 29.95，−256.30 | 4,806 | 20,948 | 4 |
| 夏雨厅 | [xiayu.glb](../models/landmarks/xiayu.glb) | 124.80，−162.69 | 3,737 | 16,909 | 5 |

- 坐标单位为米。原点取 WGS84 东经 121.44953°、北纬 31.03291°，经局部方位等距投影得到水平坐标。Three.js 与 GLB 中 X 指东，Y 向上，Z 指南。
- GLB 根节点平移到表中各自的参考中心，几何已经按实际方位旋转。Blender 默认导入后 X 指东，Y 指北，Z 向上。只需局部编辑时可将父级空对象的位置归零，合回校园时恢复平移量。
- 图书馆的参考中心在圆塔。光华门的参考中心在西侧校名石牌，三孔牌楼位于向校内约 65 米处。两者之间的桥面、道路、护栏和路灯由场地模块提供。
- [manifest.json](../models/landmarks/manifest.json) 记录静态模型的尺寸范围、根节点平移、材质、铭牌和文件字节数。七份共 159,498 个三角面，约 12.05 MiB。为便于在不同建模软件中打开，编辑用 GLB 采用标准 glTF 2.0 网格、PBR 材质和内嵌 PNG。实时灯光、材质细节着色和层级切换只在网页运行。
- 铭牌直接用本机可用字体排版，字形和间距按照片近似。导出的是内嵌铭牌图，未打包第三方字体文件。

## 还原依据与边界

### 图书馆

[基建处](https://jjc.ecnu.edu.cn/a1/cb/c19424a238027/page.htm)列出总高 52 米、主楼 12 层、裙楼 4 层。[馆内布局](https://lib.ecnu.edu.cn/gnbj_455/list.htm)另列裙楼五楼平面。模型沿用基建处公布的总高，将可见裙楼划分为基座和四层主要幕墙带。参照[大草坪正面](https://www.ecnu.edu.cn/images/tushuguanm.jpg)、[校英文网斜视照片](https://english.ecnu.edu.cn/content.jsp?urltype=news.NewsContentUrl&wbnewsid=1309&wbtreeid=1599)、[西门东望航拍](https://www.ecnu.edu.cn/info/1426/73055.htm)和校内平面图，重建主楼的卷筒状幕墙、错高收口、顶部透空格栅、椭圆装饰、裙楼凹弧幕墙、斜向连接廊、石材翼墙和双段台阶。

OSM 主楼边界不呈规则圆形。以其重心定位圆塔，再据照片高宽比与校图估算半径约 17.65 米。OSM 裙楼外轮廓约束后墙和翼墙，内弧由控制点拟合。玻璃分格、檐口出挑、屋面天窗和设备位置为估计值。

### 物理楼

[物理学院](https://phy.ecnu.edu.cn/5833/list.htm)确认闵行校区物理楼位于东川路 500 号。[校方活动照片](https://phy.ecnu.edu.cn/a7/57/c5681a370519/page.htm)可辨入口处的深色玻璃格栅、银灰圆柱、金色“物理楼”三字和灰石台阶。[裙楼改造公告](https://xxgk.ecnu.edu.cn/98/25/c11937a432165/page.htm)和[教师办公地点](https://faculty.ecnu.edu.cn/_s41/hm2/main.psp)用于核实附属楼及主楼第四层。

根据 OSM 与[校方地图](https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm)，将南侧条形主楼、临河楔形体、前凸低翼、连接体和带内院的裙楼分开建模。主楼按四层估计，屋面机房最高约 18.6 米。完整外墙缺乏足够近景，连续窗、外挑遮阳板、低翼层高及机房均按校园示意和同一建筑的局部照片推断。

### 光学大楼

[精密光谱科学与技术高等研究院](https://www.lps.ecnu.edu.cn/35935/list.htm)及[校内课题组位置图](https://iphoton.ecnu.edu.cn/lxwm/list.htm)将光学大楼定位在西操场东侧。它和南部物理楼分别建模。西南角参考[实景](https://www.baoyantongzhi.com/notice/detail/134087)还原棕色竖肋基座、深色横向玻璃带、上部挑出的白色框架、错列竖窗和中英双语铭牌。结合[樱花步道导览](https://www.ecnu.edu.cn/info/1094/69110.htm)与校方平面图，补足东翼大玻璃面、两翼间连廊和矩形采光院。

OSM 标注六层，照片可辨五个主要楼层，[学院名录](https://faculty.ecnu.edu.cn/_s29/lzh2/main.psp)也有五楼房间。模型表现五层主要立面与退后的屋面设备区，最高约 24.7 米。第六层用途、设备位置和各立面窗数仍需建筑图纸确认。

### 东川路南门

[南门正面照片](https://sghexport.shobserver.com/html/baijiahao/2021/06/07/454047.html)可辨浅色石墙、每边三个圆形深色嵌件、金色校名、深灰两端、门牌和红花带。中央墙宽按车行口间距估计为 32.8 米，左右车道中线约在局部 X 为 ±22 米处。外侧两个圆形门房及展开的两翼以校方平面图和 [NCML 2025 会议手册第 10 页](https://www.ncml.org.cn/sites/2025/wp-content/uploads/sites/2/2025/11/NCML-2025%E4%BC%9A%E8%AE%AE%E6%89%8B%E5%86%8Clite-2.pdf#page=10)为依据。正面照片未覆盖两翼全貌，其高度、窗格和栏杆按示意图近似。

### 光华门

采用[学校 2026 年 9 月启用公告](https://www.ecnu.edu.cn/info/1094/73052.htm)和[更新前后对照](https://www.ecnu.edu.cn/info/1426/73055.htm)中的航拍和牌楼细节。校名墙、门卫房与三孔牌楼分开布置。牌楼包括可穿行的三个拱券、浅色券口、灰砖、红柱、彩绘梁枋、斗拱、青灰瓦坡屋面及正反两面题字。中孔宽约 4.6 米、两侧孔各约 3.8 米，按道路间距和照片比例估算。纹样、屋脊构件以及门房内部没有实测图纸，按外观简化。

### 大学生活动中心

[学校樱花步道航拍](https://www.ecnu.edu.cn/info/1099/55539.htm)和[屋顶花园升级记录](https://sghexport.shobserver.com/html/baijiahao/2021/03/04/374082.html)可对照看到临水长翼、面向桥头的玻璃门厅和柱廊、粉色短翼、内院连桥与斜顶报告厅。屋顶花园按垂直航拍可辨的绿化条带、木平台、长座和台阶花池分区。西北端从屋面连续降到地面的长坡采用分级踏步，下部玻璃立面随坡度递减。

以 [OSM 轮廓](https://www.openstreetmap.org/way/288190703) 24 个顶点约束各翼位置。三个主要层次及屋顶护栏最高约 14.2 米。绿化形状、座位数量、踏步级数和报告厅后侧按可见资料估算。内院、屋面和连桥作为外观模型的一部分展示，步行网络沿建筑外侧通行。

### 夏雨厅

以[学校航拍](https://www.ecnu.edu.cn/info/1099/55539.htm)和[樱桃河步行导览](https://www.ecnu.edu.cn/info/1094/69110.htm)核对水岸与建筑方位。航拍页面发布于 2021 年 6 月，早于[2021 年 8 月修缮完工照片](https://www.ecnu.edu.cn/info/1094/57577.htm)，门面以修缮后实景为准。沿 [OSM 外轮廓](https://www.openstreetmap.org/way/293675413) 18 个顶点划分三层餐厅体量。临河面逐层后退，西南侧广场入口为灰黄色上扬曲墙。二层外楼梯、边墙、玻璃雨棚、竖向格栅和“夏雨厅”铭牌分别建模。

二层楼梯向广场伸出约 10.4 米，碰撞投影单独计入。曲墙高度、台阶尺寸、屋顶机组布局和露台边界按影像估算，最高约 15.4 米。校方文章将新增露天餐位列为后续计划，本次仅表现露台、护栏和原有室外轮廓。

## 重建与验收

在项目根目录执行以下命令。脚本使用项目已安装的 Node.js 24、Playwright、esbuild、Three.js、glTF Transform、Python 和项目的地理处理依赖。导出及独立渲染默认使用本机 Edge。安装了 Chrome 的环境可为导出命令设置环境变量 ECNU_BROWSER 为 chrome。

```powershell
python research/architecture/project.py
node research/architecture/export.mjs
node research/architecture/audit.mjs
node research/architecture/preview.mjs library near
node research/architecture/preview.mjs westgate far 1 0,2 night
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" --background --factory-startup --python-exit-code 1 --python research/architecture/validate_blender.py
```

1. [project.py](../research/architecture/project.py) 从已投影的 OSM 顶点生成 [inputs.json](../research/architecture/inputs.json)，调用与运行时相同的 [plan.ts](../src/scene/landmarks/plan.ts) 生成 [solid.json](../research/architecture/solid.json)。调整实际外轮廓、转角或禁入区后，还需按项目说明重新生成地理数据与路网。
2. [export.mjs](../research/architecture/export.mjs) 在无界面 Edge 中生成铭牌，将精细模型写到 [models/landmarks](../models/landmarks/)。末尾可加一个或多个模型文件名的英文主名，如 library、westgate。重新导出会更新对应 GLB 和清单。
3. [audit.mjs](../research/architecture/audit.mjs) 核对两个细节层级的面数、法线、退化面、重复面、碰撞轮廓和 44 次射线探测，包含三孔通行、两处内院、南门车道及两栋河畔建筑。结果见 [geometry-audit.json](../research/architecture/geometry-audit.json)。
4. [preview.mjs](../research/architecture/preview.mjs) 单独渲染模型。命令按顺序接受模型名、near 或 far、分辨率倍率、逗号分隔的镜头序号和可选 night。诊断图生成于 research/architecture/qa，地面及天空只用于检查，不代表整站效果。
5. [validate_blender.py](../research/architecture/validate_blender.py) 在独立的后台 Blender 中逐一导入。Blender 5.2.3 LTS 已验证七份文件的三角面数、顶点色、UV、内嵌铭牌和坐标范围。最大文件转换偏差小于 0.00007 米，反映格式往返精度，实际建筑的测绘误差未评估。记录见 [blender-audit.json](../research/architecture/blender-audit.json)。

## 来源与使用

底图与轮廓来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 ODbL 1.0 条款使用。校方与第三方的观察图片只用于核对空间结构，保留原发布者权利。模型的几何和程序化材质独立构建，未将实景照片贴成立面。页面展示的实景图另按各自许可证使用，见 [PHOTO_LICENSES.md](PHOTO_LICENSES.md)。[references.json](../research/architecture/references.json) 逐项列出观察来源、原文链接、可追溯的图片地址及用途。
