# 闵行校区四座公共教学楼

[专项建模入口](../src/scene/teaching/index.ts) 接收校园数据库中的建筑对象和细节层级。四栋楼均使用各自的 OSM 多边形、中心点与朝向。三教和四教的折线平面方向相反，入口分处中间步道两侧。近景可从玻璃外观察部分门厅和教室，中厅家具用于表现空间深度。室内不提供楼层导航。

## 建筑对应

| 楼宇 | OSM 轮廓 | 局部坐标原点 X、Z（米） | 主要特征 |
| --- | --- | --- | --- |
| 第一教学楼 | [w288190693](https://www.openstreetmap.org/way/288190693) | 55.03，99.43 | L 形两翼围合庭前场地。北面窄门厅沿幕墙向上贯通，玻璃雨棚下设六格门窗和石阶。侧边是带红色安全条、点状磨砂玻璃与环形顶灯的共享区。 |
| 第二教学楼 | [w288190692](https://www.openstreetmap.org/way/288190692) | 1.75，25.73 | 一长一短两翼在南侧门厅转折。宽台阶面对一教，银灰方柱支撑橙红檐口。上部设共享中厅，东翼底层有后退的外廊。 |
| 第三教学楼 | [w288190683](https://www.openstreetmap.org/way/288190683) | −323.59，225.66 | 南面长翼的浅色横带与东侧短翼错开，中间有砖红色竖向楼梯间。东翼下有独立支柱，北侧为带圆柱、挑檐和扶手的入口。 |
| 第四教学楼 | [w288190684](https://www.openstreetmap.org/way/288190684) | −365.68，167.35 | 门厅朝南，东端内凹处为圆弧玻璃楼梯。临河一侧沿两条不同方向的墙线展开，底层廊柱、白色窗间带和中厅橙色座椅与三教区分。 |

模型坐标采用项目的米制投影，X 向东，Z 向南，Y 向上。建筑参考高度及楼层继承 [BUILDING_DATABASE.json](../BUILDING_DATABASE.json)，一教 17.8 米，其他三栋 17.2 米。它们是主要体量的估计高度。另建的小型屋面设备间和检修设施会高于女儿墙。

## 取材与判读

- [校方平面图](https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm)及[樱桃河导览图](https://www.ecnu.edu.cn/info/1094/69110.htm)用于核对闵行校区的楼名、周边道路、相邻楼宇和两组教学楼的大体颜色分布。2025 年的 [NCML 会议手册第 10 页](https://www.ncml.org.cn/sites/2025/wp-content/uploads/sites/2/2025/11/NCML-2025%E4%BC%9A%E8%AE%AE%E6%89%8B%E5%86%8Clite-2.pdf#page=10)提供了另一个方向的示意视角。
- [上观号 2021 年 6 月校园图集](https://sghexport.shobserver.com/html/baijiahao/2021/06/07/454047.html)对一教、二教分图注名，用于观察门厅比例、外墙颜色、红色玻璃安全条、石阶与方柱。[学校标识系统介绍](https://www.ecnu.edu.cn/info/1094/57694.htm)及[第一教学楼楼牌照片](https://www.ecnu.edu.cn/__local/A/7B/12/8C2B186FA470348E3F560904C03_F1380FB4_DD21D.jpg)是浅灰双语铭牌、斜线分色和磨砂玻璃的参考。楼名以本机字体绘制。
- [上观号 2020 年空间改造记录](https://sghexport.shobserver.com/html/baijiahao/2020/11/26/304466.html)中，只参考“闵行一教大厅”和“闵行教学楼中厅”两组图。文章记录了四座教学楼共 11 处中厅空间的玻璃分隔改造。照片可辨一教共享区的环形灯和橙色坐凳、二教二层南侧大厅及四教教学区的橙色座椅。楼内未逐间建模。
- [校团委 2014 年校园图文](https://youth.ecnu.edu.cn/hsdstl/12/22/c11572a135714/page.htm)中的[第三教学楼实景](https://youth.ecnu.edu.cn/_upload/article/images/89/20/41b17697479eb79a3cfbde42d8cb/d5bc1f4b-6df7-45dc-959a-908be610e69f.jpg)用于核对门厅圆柱、墙面铭牌、弧形玻璃楼梯、深色窗框和分层白檐。照片年代较早，细节可能已有变化。
- [学校 2026 年光华门启用图文](https://www.ecnu.edu.cn/info/1094/73052.htm)中的[侧向航拍](https://www.ecnu.edu.cn/__local/4/B7/E1/4A08963A91FB65AB053B16E11FD_9AD80861_29DC2.jpg)可同时看到三教和四教，分别校核红墙与白带分布、三教南侧底层廊柱、屋顶轮廓和四教东侧弧形端部。

以上照片和示意图用于观察。网页材质以程序化几何、顶点颜色和本地绘制的文字生成，不分发这些观察图片。地理轮廓来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 使用。没有现场立面测绘或竣工图，窗数、窗格、门厅进深、支柱位置、楼梯半径、台阶级数、家具及屋面设备均为按比例近似。

## 运行与复用

```ts
import { buildTeaching } from './scene/teaching'

// place 来自 public/data/campus.json 中表列四个 ID 之一。
const farGroup = buildTeaching(place, 0)
const nearGroup = buildTeaching(place, 1)
```

- [studio.ts](../src/scene/teaching/studio.ts) 统一处理原始角点、内退开口和材质合并。[central.ts](../src/scene/teaching/central.ts) 与 [west.ts](../src/scene/teaching/west.ts) 分别定义两组教学楼的结构和窗带。[facades.ts](../src/scene/teaching/facades.ts) 与 [halls.ts](../src/scene/teaching/halls.ts) 构建分格立面、门厅、真实楼板、廊柱、桌椅及楼梯。
- 建筑在返回时已变换到世界坐标，不要再平移或旋转。屋顶及入口几何随细节层级切换，远景使用不透明窗格。近景的透明中厅采用额外一批薄玻璃，关闭深度写入并保留实体窗框。材质的 window 和 lamp 标记供校园时间系统统一处理。
- 后台线程负责几何时，用 makeTeachingCraft(place, lod) 在主线程还原铭牌。调用 useLabels(packet.signs) 和 finish() 后可取得带本地文字图集的铭牌网格。透明玻璃用 makeTeachingClearMaterial() 重建，网格 renderOrder 为 1，关闭投射阴影。
- 门阶安置在原轮廓的内退空间内。三教和四教的弧形楼梯另有局部外凸，碰撞建议分别采用中心（−371.5702，222.6389）、半径 3.39 米和中心（−316.5161，171.6212）、半径 3.31 米的圆形补充区。楼梯和柱廊不作为穿楼捷径。

## 独立检查

| 楼宇 | 远景三角面 | 近景三角面 | 远景网格 | 近景网格 |
| --- | ---: | ---: | ---: | ---: |
| 一教 | 3,470 | 22,552 | 4 | 6 |
| 二教 | 2,556 | 13,588 | 4 | 6 |
| 三教 | 2,716 | 12,846 | 4 | 6 |
| 四教 | 2,726 | 12,166 | 4 | 6 |

上述数值含浏览器生成的铭牌。已用 Edge 的 WebGL 2 独立渲染四栋楼的 48 个检查视图，覆盖入口和侧面、屋顶、日夜及两种细节层级，并核对后台铭牌重建。未出现 WebGL 错误。另对各栋的两个层级做入口射线检查，对上下层轮廓做 Shapely 有效性检查，未发现退化面、重复三角面和反向法线。独立视图用于核验建筑，不代表整座校园的运行性能。

