# 北侧铁路与下穿通道

本科生公寓与教学区之间有铁路经过。场景保留了连续的轨道和两侧隔离墙，行人经学林路或北门方向的下穿通道过线。沿铁路线随意横穿会被碰撞检测拦截。

## 位置与证据

| 位置 | 依据 | 模型处理 |
| --- | --- | --- |
| 校内铁路走向 | [校方闵行校区地图](https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm)、[铁路沿线摄影记录](https://www.sohu.com/a/218824909_655962)、[七库线校内段](https://www.openstreetmap.org/way/130800062) | 摄影记录说明铁路位于宿舍与教学区之间，两侧有围墙。按 OSM 记录采用 1,435 毫米轨距和无电气化单线。九段地理数据还包括校外轨段，按共享端点拼接。列车开行情况未核验，未加入固定班次。 |
| 西侧学林路 | [学林路通道 w541887456](https://www.openstreetmap.org/way/541887456)、[铁路桥 w539852468](https://www.openstreetmap.org/way/539852468)、[南侧河桥 w131648499](https://www.openstreetmap.org/way/131648499) | OSM 将道路标为地下、行人和自行车可通行、机动车禁入，标注限高 4.5 米。通道两端与北侧学林路及南侧既有河桥相接。照片左下角可见的弧顶棚用于估计雨棚形态。 |
| 西侧跨河点 | [铁路跨河桥 w130800061](https://www.openstreetmap.org/way/130800061)、[2017 年从实验 D 楼俯拍的樱桃河](https://commons.wikimedia.org/wiki/File:Yingtao_River.jpg) | 与学林路通道相邻，独立设置跨水桥墩、深色边梁和开放钢栏。可对照 [已授权本地照片](../public/photos/yingtao.jpg)，摄影 Njzjz，采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。 |
| 东侧北门方向 | [铁路桥 w128691327](https://www.openstreetmap.org/way/128691327)、[道路 w131648496](https://www.openstreetmap.org/way/131648496)、[体育馆北侧横路 w293675412](https://www.openstreetmap.org/way/293675412)、[校方樱花步道航拍](https://www.ecnu.edu.cn/info/1099/55539.htm) | 根据铁路桥和路网的交点放置通道。按现场相对关系与相邻道路估计，两侧为步行带，中间为车行铺装。坡道在东西向横路前接平。校方航拍第 4 秒可辨认远处铁路边界，细部尺寸无法从画面读出。 |

模型遵循项目的 [OpenStreetMap 贡献者署名和 ODbL 说明](https://www.openstreetmap.org/copyright)。航空画面和未明确可再分发的照片仅作观察参考。详情另见 [照片许可](PHOTO_LICENSES.md)。

## 坐标、标高和近似范围

坐标沿用校园的局部米制系统，x 向东，z 向南，y 向上。平面轴线取自地图。轨道高度、盖板厚度、通行宽度、围墙、照明、雨棚、排水沟、路面材质和坡度为可视化估计。西侧限高标注不代表实测结构净高。以下数值仅描述网页里的几何。

| 项目 | 学林路 | 北门方向 |
| --- | ---: | ---: |
| 与铁路中心线交点 (x, z) | (−403.48, −378.52) | (−52.03, −427.38) |
| 两端之间的模型长度 | 34.79 米 | 36.14 米 |
| 路面宽度 | 6.0 米 | 10.2 米 |
| 路面最低点 | −2.24 米 | −2.24 米 |
| 两端标高 | 0.085 米 | 0.085 米 |
| 模型局部最大纵坡 | 约 19.24% | 约 21.20% |

铁路在两处桥位采用约 2.91 米的道床标高，并在校外平交道路附近回到地面。通道沿轴线在两端和洞内平坡间作抛物线过渡，中段保持恒定纵坡。相邻河桥和道路交叉口限制了坡道长度，因此模型局部纵坡较大。此模型只适合浏览与通行演示，现场高程、无障碍条件和车辆限行应另行核实。

## 程序接口

入口为 [src/scene/railway/index.ts](../src/scene/railway/index.ts)。

- `buildRailway(rail, lod)` 返回静态模型，`buildRailwayAsync(rail, 1)` 分片生成近景。两者共享建模流程，轨枕、扣件使用实例化渲染。夜间局部照明由灯具亮度驱动。
- `underpassHeight([x,z])` 返回通道内的绝对 y 高度，范围外返回 `undefined`。高度可能为负，须在默认地面和河桥之前判断。
- `underpassDistance([x,z])` 返回离最近通道或坡道的平面距离，范围内为零。自动导览可以在接近入口时提前降低机位。
- `railObstacles(rail)` 返回铁路隔离带和坡道挡墙的实体轮廓，桥孔内保留通道。地表、行人路线和相机高度采用相同的道路坐标。
- [underpasses.json](../data/source/underpasses.json) 包含两处 `cuts` 和八处 `reserves`。前者从地表、铺装和道路中扣除，后者用于树木与灯杆退让。更新地理底图时一并检查 [通道轴线](../src/scene/railway/plan.ts) 和 [桥孔与隔离墙](../src/scene/railway/track.ts)。

## 复核

2026 年 12 月 26 日，以含 3,429 条导航边的路网核验。30 个铁路碰撞多边形与导航边最小距离为 2.963 米。两个地表切口均与水域无重叠。两档模型在每条通道上沿 7 条平行线各取 160 个断面，逐点向下检查铺装、向上检查梁底、雨棚及灯具。每档 2,240 个位置均命中路面，桥孔未发现缺口。最小模型净空为 4.541 米，地表与行人高度查询最大差异小于 1.9 厘米。

| 指标 | 远景 LOD 0 | 近景 LOD 1 |
| --- | ---: | ---: |
| 合批及实例网格 | 7 | 10 |
| 三角面，含所有实例 | 58,492 | 139,780 |

独立 Chrome 预览使用本机 RTX 5060 Laptop GPU 的 ANGLE D3D11 路径。一次 1088 × 640 的近景构建分 12 片，总耗时约 74.9 毫秒，最长工作片段约 8.4 毫秒。此处只统计铁路建模过程。检查了两侧出入口、过街视线、跨水桥、夜间局部照明和空中连续性。

在完整的校园应用中，还以 Chrome 从北向南持续按下 Shift 与 W，通过西、东两处通道，走出坡道后重新回到正标高。含步行动作的最低眼位约 y=−0.579 米，浏览器无控制台错误或警告。

### 重跑几何与路线审计

在项目根目录执行以下 PowerShell 命令。[审计脚本](../src/scene/railway/audit.ts) 对比同步与分片生成的坐标、索引和实例矩阵，检查切口版本、退化三角形、步行边净距及通道剖面。

```powershell
pnpm.cmd exec esbuild src/scene/railway/audit.ts --bundle --platform=node --format=cjs --external:three --outfile=.tmp/railway/audit.cjs
node -e "require('./.tmp/railway/audit.cjs').auditRailway(require('./public/data/campus.json'),require('./public/data/navigation.json'),require('./data/source/underpasses.json')).then(x=>console.log(JSON.stringify(x,null,2)))"
```

修改轨道数据或通道设计后，先按上面的第一行重新编译审计脚本。确认新位置后可用下列命令更新切口文件，再按项目构建说明重新生成地表与模型、复测路线。

```powershell
node -e "const a=require('./.tmp/railway/audit.cjs'),r=require('./public/data/campus.json').rail;require('node:fs').writeFileSync('data/source/underpasses.json',JSON.stringify(a.generateSource(r),null,2)+'\n')"
```
