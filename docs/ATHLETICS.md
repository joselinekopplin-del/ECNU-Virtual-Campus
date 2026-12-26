# 运动区建模与通行核验

## 场地和资料

体育馆、东操场看台和八片室外场地按项目 OSM 快照建模。运动区在校方导览图的铁路南侧，研究生公寓位于虹梅南路另一边。建模时区分了闵行校区东、西操场和普陀校区共青场。未采用缺少明确校区证据的附属学校操场照片。

| 对象 | 地理数据与观察依据 | 本项目的处理 |
| --- | --- | --- |
| 东操场、看台 | [东操场球场](https://www.openstreetmap.org/way/249854308)、[跑道关系](https://www.openstreetmap.org/relation/3902078)、[西侧看台](https://www.openstreetmap.org/way/293675409)、[校方 2024 年运动会照片](https://www.ecnu.edu.cn/info/1094/67765.htm)、[校方 2025 年运动会照片](https://www.ecnu.edu.cn/info/1094/70724.htm) | 椭圆红色跑道，八条分道、弯道错列起跑线和弧形号码区。看台朝东，中央平台有红色座椅、玻璃观察室、三跨浅色张拉棚。两翼为浅蓝和浅灰座椅，留有过道。看台前设跳远沙坑。事件横幅、观众和赛事标志未做成永久设施。 |
| 西操场与西侧球场 | [西操场](https://www.openstreetmap.org/way/249854310)、[西篮球场](https://www.openstreetmap.org/way/130800163)、[西网球场](https://www.openstreetmap.org/way/130800175)、[OSM 复合场地](https://www.openstreetmap.org/way/288194925)、[2024 年西操场改造](https://www.ecnu.edu.cn/info/1094/67453.htm) | 校方材料明确西侧有 11 人制足球场、笼式足球场和 8 片篮球场。校图显示西操场东侧北部两片小足球场，南部有两片其他球场。结合 OSM 旧称“西排球场”，模型在南部按两片排球场表示，保留组团边界。 |
| 东部三片室外球场 | [东篮球场](https://www.openstreetmap.org/way/288194900)、[东网球场](https://www.openstreetmap.org/way/288194901)、[东排球场](https://www.openstreetmap.org/way/288194902)、[校方体育场馆照片](https://www.ecnu.edu.cn/info/1094/59560.htm)、[校图](https://geo.ecnu.edu.cn/2c/a4/c43032a601252/page.htm) | 蓝色硬地、红色限制区、绿色篮架和深绿围网按照片配色。东篮球场按校图分为九片。东网球场根据 L 形轮廓安排五片。东排球场按校图排列三片。除有明确文字支持的片数外，细分均为近似。 |
| 体育馆与体育与健康学院 | [楼体轮廓](https://www.openstreetmap.org/way/288190702)、[学院正面及台阶照片](https://sghexport.shobserver.com/html/baijiahao/2021/06/07/454047.html)、[场馆功能](https://tyxx.ecnu.edu.cn/37916/list.htm)、[闵行校区东田径场实况](https://www.ecnu.edu.cn/info/1094/67765.htm)、[2021 年校方樱花步道航拍开场](https://www.ecnu.edu.cn/info/1099/55539.htm) | 保留西侧弧形翼楼和东侧大跨馆体。按正面照片还原浅色墙面、带窗、玻璃门厅、宽梯、扶手、檐篷、双球灯及院名。大跨馆顶部参照东操场看台后方可见的三段折面轮廓估算。航拍开头约 0–2 秒可见四段进退的蓝银竖条面板、白色侧墙和西侧弧形翼楼。 |

地理数据署名为 © OpenStreetMap contributors，遵循 [ODbL 1.0](https://www.openstreetmap.org/copyright)。网页照片仅供观察造型、颜色和空间关系。模型未嵌入这些照片。场地、看台、体育馆、围栏和球具均由本地代码生成，门厅和看台文字用系统字体绘制。看台中央圆形装饰只表现轮廓，未复制校徽。

## 如何使用

入口模块在 `src/scene/athletics/index.ts`。场地中心、分场角度和外缘从 `public/data/campus.json` 读取。局部平面坐标单位为米，x 向东，z 向南，y 向上。近方形球场以实际长边方向调整局部轴。若更新体育馆外框的节点顺序，需要重新定位屋面、台阶和幕墙控制点。当前版本在检测到关键节点变化时会退回新轮廓生成的低细节外壳。

```ts
import { buildAthletics, getSportsObstacles } from './scene/athletics'

const stand = campus.buildings.find(p => p.profile === 'stand')
const gym = campus.buildings.find(p => p.profile === 'gym')
const group = buildAthletics(campus.fields, stand, gym, 1)
scene.add(group)
weather.include(group)
for (const polygon of getSportsObstacles(campus.fields)) {
  spatial.add([polygon as [number, number][]], 3.2)
}
```

应用已经统一注册碰撞轮廓，扩展时不要重复添加。远景传入 0，近景传入 1，同一时刻只显示一档。切换或释放对象时调用 `weather.release(group)`，同时释放几何、材质及贴图。窗面和灯具使用 `MeshStandardMaterial.userData.window` 和 `userData.lamp` 对接昼夜变化。夜间的场地受光按高杆灯位置近似计算，强度跟随灯具的时间参数，属于视觉估计。

- `batch.ts` 用索引缓冲和顶点色合并材料，生成跑道细粒纹理、网格纹理及中文铭牌。
- `track.ts` 与 `courts.ts` 建立田径场、草坪条纹、球门、篮板、篮圈、球网和标线。草坪与田径场内区拼接，避免远景底面闪烁。
- `venue.ts` 控制围栏缺口、照明杆和运动器材，显示模型与阻挡几何使用相同尺寸参数。
- `stand.ts` 与 `gym.ts` 负责看台和体育馆的主体、结构、入口、顶棚与近景细节。`lighting.ts` 负责窗光变化与夜间照明近似。

## 实测记录

2026 年 12 月 26 日在本机以 Playwright 驱动 Chrome，通过 ANGLE、D3D11 和 NVIDIA GeForce RTX 5060 Laptop GPU 渲染。第一轮独立预览共 25 个机位，包括东、西区高空、近地跑道、进场缺口、球场、看台、体育馆入口、黄昏和夜间。使用主项目的 `WeatherSystem` 与动态近裁面，预览中只加入运动区、道路和简化地面。补做体育馆墙面后复查了 8 个体育馆和看台机位。预览未报告 WebGL 错误。以下是模型的可见网格批数和索引三角形数量，阴影渲染会另外产生调用，实际整校帧率见项目性能报告。

| 档位 | Chrome 批数 | Chrome 三角形数 | 主要差异 |
| --- | ---: | ---: | --- |
| 远景 | 6 | 31,746 | 合并座椅排，简化栏杆、灯具和网面 |
| 近景 | 8 | 133,929 | 独立座椅、吊索、骨架、篮圈、细网、门厅玻璃、台阶及文字 |

### 防穿越复查

在项目根目录安装开发依赖后运行以下命令。测试使用当前的 `campus.json`、`navigation.json` 和主程序的 `Spatial`，不需要联网。

```powershell
node src/scene/athletics/audit.mjs
```

本次专项复查覆盖 317 个运动设施阻挡多边形、3,429 条导航图边和 2,432 段带宽道路。后续增补道路时以复查脚本读取的实际计数为准。体育馆及看台使用主体建筑碰撞面，未把操场外框设成整片禁入区。改造测试时发现两条补充步道与场地冲突，已修整路网，并在东篮球场与西网球场北边局部内收铺面和围栏。

| 区域 | 独立阻挡物 | 至最近导航中心线的净距，米 | 至最近道路边缘的余量，米 | 从导航落脚点进入后可达的检查点 |
| --- | ---: | ---: | ---: | ---: |
| 东操场 | 74 | 4.222 | 0.423 | 9 |
| 西操场 | 80 | 3.147 | 0.447 | 9 |
| 东篮球场 | 36 | 1.846 | 0.443 | 9 |
| 东网球场 | 22 | 2.771 | 1.372 | 5 |
| 东排球场 | 18 | 4.468 | 3.118 | 3 |
| 西篮球场 | 32 | 3.895 | 1.194 | 8 |
| 西网球场 | 22 | 3.303 | 0.600 | 6 |
| 西笼式足球场与排球场 | 33 | 3.944 | 1.244 | 4 |

以场地导航落脚点为起点，按半米网格逐段调用 `Spatial.legal` 和 `Spatial.step` 模拟行人行走，53 个目标均可到达，覆盖两片操场的场心和八条分道，以及各小球场的可站立位置。对长度足够、起始位置可通行的实体面板，从可用侧进行 1.9 米单步跨越测试，417 次均被拦截。所有阻挡物的中心也通过了碰撞检查。Node 环境不绘制铭牌，近景几何测试比浏览器少 1 批和 6 个三角形。

## 还原边界

操场按 OSM 轮廓和方位布置。分道宽度、弯道半径、看台座椅数量、灯杆高度、屋面细节、围栏开口与设施位置均为照片和图面约束下的估计。不可用这些尺寸裁定赛道是否满足竞赛认证，也不能用作施工依据。体育馆内部、看台登阶和赛事活动不在此模型的可步行室内范围内。路网与碰撞结果仅描述所交付的数据快照。
