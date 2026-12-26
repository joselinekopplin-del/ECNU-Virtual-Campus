# ECNU Virtual Campus

**[在线进入三维校园 ↗](https://joselinekopplin-del.github.io/ECNU-Virtual-Campus/)**　·　[下载 Windows 便携版](https://github.com/joselinekopplin-del/ECNU-Virtual-Campus/releases/download/v1.0.0/ECNU-Virtual-Campus-Portable.zip)　·　[下载全校 GLB 压缩包](https://github.com/joselinekopplin-del/ECNU-Virtual-Campus/releases/download/v1.0.0/ECNU-Minhang.glb.zip)　·　[浏览实机截图](screenshots/)

华东师范大学闵行校区的独立三维重建项目。可以从空中俯瞰校园，也可以沿樱花步道散步、穿过光华门，或搜索院系和楼名规划路线。

网页版直接在浏览器内实时渲染。首次打开建议使用支持 WebGL 2 的新版 Edge 或 Chrome。无需登录或下载全校模型。

[![闵行校区应用实景](screenshots/01-overview.jpg)](https://joselinekopplin-del.github.io/ECNU-Virtual-Campus/)

## 在本机离线运行

完整解压便携包，或下载包含 dist 的仓库副本。**在 Windows 双击 [启动数字校园.cmd](启动数字校园.cmd)**。保留启动窗口，浏览器将访问 [http://127.0.0.1:5188/](http://127.0.0.1:5188/)。如果同一项目已启动，会重新打开现有地址。使用结束后，在启动窗口按 Ctrl+C 可以关闭这次启动的服务。

需要在其他电脑演示时，可直接复制[便携版压缩包](https://github.com/joselinekopplin-del/ECNU-Virtual-Campus/releases/download/v1.0.0/ECNU-Virtual-Campus-Portable.zip)，完整解压后双击同名启动脚本。

启动器优先使用 Node.js 18 或更新版本，也可使用 Python 3.9 或更新版本。两者具备其一即可，预览不需要安装开发依赖。

- 先点左侧“图书馆”，在建筑卡内翻看实拍，再点“近看”。想从地面出发，点“前往”。
- 搜索“一教”“精谱”“物理楼”“樱花步道”“学林路下穿通道”或“光华门”。地标跳转使用三维相机，行走时才受路面和周围实体约束。
- 试走一段完整路线，可选择“南门”到“图书馆”，点“规划路线”，再点“开始步行”。路线按可达路段计算，终点在室外接近处。
- 如果浏览器只显示加载提示，请检查地址以 http 开头，并确认浏览器启用了 WebGL 2 和图形加速。直接双击 dist/index.html 会受到浏览器本地文件策略限制。
- [查看截图册](screenshots/index.html) · [查看实测报告](PERFORMANCE.md) · [查阅还原范围](PROJECT_STATUS.md)

## 操作

| 模式或功能 | 操作方式 |
|---|---|
| 俯瞰 | 左键拖动旋转，右键或按住 Shift 拖动平移，滚轮缩放。键盘 H 回到开场视角。右侧房屋按钮恢复全景，取景框按钮垂直俯视 |
| 步行 | W、S、A、D 前后左右移动，按住 Shift 加速。单击画面锁定鼠标，Esc 释放，未锁定时仍可拖动观察。基础眼高为路面以上 1.68 米 |
| 飞行 | WASD 移动，E 或空格上升，Q 下降。滚轮调速，Shift 加速。可飞到楼顶上方 |
| 建筑 | 指向显示名称和轮廓，单击查看，双击靠近。卡片中可查看用途、高度依据、来源、实拍或原网页，以及前往和导航入口 |
| 搜索 | 按 / 或点搜索框，支持简称、部分拼音、连续或间隔字匹配。上下方向键选结果，回车定位 |
| 导航 | 可交换起终点、从当前位置出发、查看全线或清除。位置先吸附到可通行路网，时间以每秒 1.32 米估算，不计等灯、门禁和停留 |
| 导览 | 点击底部“导览”。可暂停、跳站、变速和退出。空格切换播放状态，拖动场景或按移动键即可接管 |
| 小地图 | 点击跳转，右上角可展开或收起。蓝箭头为相机投影与朝向，蓝点为俯瞰焦点。绿点、红点和折线表示起点、终点与路线 |
| 环境 | 右上角时间按钮提供 0–24 小时、四季和五种天气。齿轮内可选择四档画质、深浅界面、阴影、行人、移动速度和性能信息 |
| 触屏 | 单指拖动，双指平移或捏合缩放。步行和飞行使用左侧虚拟摇杆与右侧拖动，飞行另有升降按钮 |

## 交付目录

| 路径 | 内容 |
|---|---|
| [dist/](dist/) | 可部署静态站。所有引擎、模型分区、Web Worker、转码器、纹理、照片和数据均使用相对路径 |
| [src/](src/) · [index.html](index.html) | 引擎、鼠标键盘与触屏控制、路网、建筑组件、界面和小地图 |
| [全校 GLB](https://github.com/joselinekopplin-del/ECNU-Virtual-Campus/releases/download/v1.0.0/ECNU-Minhang.glb.zip) | ZIP 约 28.5 MiB，解压后约 153 MiB，在 GitHub Releases 单独提供。可在 Blender 中整体打开的静态春季校园，使用真实世界尺度。保留分组、颜色与可复用植被。浏览器无需下载此文件 |
| [models/landmarks/](models/landmarks/) | 七份可独立维护的重点模型，均可与整体工程对齐。场景已经包含它们，导入替换时应先隐藏对应旧组 |
| [public/models/](public/models/) · [public/textures/](public/textures/) | 按需加载的 Meshopt GLB、场地模型、KTX2 通道、树冠和地表纹理 |
| [BUILDING_DATABASE.json](BUILDING_DATABASE.json) · [data/geodata/](data/geodata/) | 楼名与资料依据、WGS84 GeoJSON、道路和通行图。运行时读取 [campus.json](public/data/campus.json) 与 [navigation.json](public/data/navigation.json) |
| [scripts/](scripts/) · [tests/](tests/) | 数据准备、建模、验证、截图、性能采样、全校导出和本机服务 |
| [ASSET_SOURCES.md](ASSET_SOURCES.md) · [docs/](docs/) | 公开资料、许可、人工核对记录、局部建模依据与检查报告 |
| [ARCHITECTURE.md](ARCHITECTURE.md) · [DECISIONS.md](DECISIONS.md) · [TASKS.md](TASKS.md) | 技术架构、设计取舍、完成清单和仍可改进的地方 |

## 部署与继续开发

发布静态站时，将 **dist 里面的全部内容** 放在同一个站点目录，保留 assets、models、data、lib、photos 和 textures 的相对层级。可以发布到 GitHub Pages 的项目路径。服务器应正确提供 JavaScript 模块、WebAssembly 和 GLB。附带的本机服务仅监听 127.0.0.1。平板可直接打开[在线站点](https://joselinekopplin-del.github.io/ECNU-Virtual-Campus/)。

复现开发环境建议采用 Node 24 与 pnpm 11，项目已有锁文件。在项目根目录执行以下命令。

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

开发地址为 http://127.0.0.1:5183/。修改界面或三维组件后执行以下命令。

```powershell
pnpm.cmd check
pnpm.cmd test
pnpm.cmd run build
pnpm.cmd preview
```

线上使用独立的 gh-pages 分支，仅发布 dist 的内容。维护者可在提交生产构建后执行 `node scripts/publish-pages.mjs`，将当前提交中的 dist 发布到对应分支。

仅修改前端无需 Python。若要重新生成地理数据与离线三维资产，先准备 Python 3.13 和 [requirements.txt](requirements.txt) 中的库。数据源快照随项目提供。在新电脑上请按下面的命令安装与系统匹配的依赖。带联网功能的素材更新不是常规重建步骤。

```powershell
python -m pip install -r requirements.txt
python -X utf8 scripts/rebuild.py
```

- `python scripts/rebuild.py --textures` 另重建纹理。首次搭建时应先安装 pnpm 依赖以取得 Basis 编码器。
- `node scripts/export-campus.mjs` 重新导出全校 GLB，默认使用本机 Edge。七个独立模型由 `node research/architecture/export.mjs` 导出。
- 使用 Edge 运行浏览器检查的示例见 [性能与验收](PERFORMANCE.md)。测试脚本使用 Playwright。若另用便携 Chrome，请用环境变量 CHROME_PATH 指向浏览器程序。

## 资料边界

本项目是按公开数据和实景资料制作的独立重建。平面坐标约为 1∶1，水平定位、楼层、材质及施工变化均有误差。道路按可得资料重建，不能反映临时封闭、校门管制和无障碍条件。多数楼只开放外部观察。全部照片遵循各自授权，未获得再分发许可的图片只提供原页链接。

地理数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，衍生数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。Contains modified Copernicus Sentinel data 2025. 详见[来源与许可](ASSET_SOURCES.md)。
