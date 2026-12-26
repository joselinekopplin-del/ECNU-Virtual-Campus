# 实测与验收

## 结论

2026 年 12 月 26 日，在这台 Windows 11 笔记本上，用 Edge 和 Chrome for Testing 分别运行生产构建。1920×1080 高画质的各测试片段平均帧率为 **147.7–240.0 FPS**。稳定视角、连续旋转、导览和步行测试均达到平均 60 FPS 目标。两次 13 场景测试共记录 4 个耗时超过 33.33 毫秒的帧，最长 40.4 毫秒。首次切入精细区域仍可能有短顿。

- 主机为 Ryzen 9 8945HX，16 核 32 线程，物理内存约 32 GB。NVIDIA GeForce RTX 5060 Laptop GPU，nvidia-smi 报告显存 8151 MiB，驱动 582.05。
- 浏览器为 Edge 159.0.4402.78、Chrome for Testing 159.0.8154.112。实际 WebGL 2 渲染器均识别到 ANGLE / NVIDIA / Direct3D 11。
- 使用 Playwright 启动独立的无头浏览器，顺序执行两组测试。视口 1920×1080，设备像素比为 1。渲染尺寸以画布实际像素缓冲区为准。低档缩减像素，其他三档在本次测试中均为原生 1080p。
- FPS 使用 requestAnimationFrame 中的实际高精度时间差和帧数计算。另记测试进程墙钟时间、慢帧、三角形数、绘制调用和 JS 堆估计。这些数字描述该配置的浏览器帧循环，不能直接当作物理屏幕呈现速率、真机移动性能或长时间最低帧率。
- 普通片段约 7 秒，靠近和切换各 3.5 秒。低档与极高档分别采样 4 秒和 5 秒。冷启动、镜头切换与预热后的稳定浏览分开记录。硬件功率、温度和其他程序都可能影响复测结果。

## 分场景表

每行的 FPS 是该片段平均值。后两列单位为毫秒，数值顺序为 Edge / Chrome。P95 表示约 95% 的帧不超过该时长。

| 场景与画质 | 实际渲染尺寸 | Edge FPS | Chrome FPS | P95 帧时间 | 最长帧 |
|---|---:|---:|---:|---:|---:|
| 全景 · 高 | 1920×1080 | 239.9 | 240.0 | 4.7 / 4.7 | 6.7 / 5.7 |
| 首次靠近图书馆 · 高 | 1920×1080 | 221.6 | 224.5 | 7.0 / 6.4 | 28.7 / 34.8 |
| 图书馆近景 · 高 | 1920×1080 | 239.9 | 240.0 | 5.8 / 5.7 | 7.7 / 6.8 |
| 转至河畔 · 高 | 1920×1080 | 196.5 | 205.4 | 8.1 / 8.0 | 40.4 / 32.0 |
| 河畔稳定视角 · 高 | 1920×1080 | 174.1 | 211.2 | 9.0 / 7.7 | 16.7 / 10.7 |
| 小雨导览 · 高 | 1920×1080 | 147.7 | 166.8 | 12.7 / 9.6 | 20.9 / 11.8 |
| 雨中加速步行 · 高 | 1920×1080 | 152.8 | 167.4 | 12.4 / 9.6 | 18.8 / 15.7 |
| 夜间体育场 · 高 | 1920×1080 | 234.3 | 240.0 | 6.6 / 5.6 | 10.8 / 6.9 |
| 连续旋转 · 高 | 1920×1080 | 211.5 | 239.6 | 7.8 / 6.0 | 39.5 / 12.1 |
| 全景 · 中 | 1920×1080 | 240.0 | 240.0 | 4.6 / 4.8 | 5.6 / 5.8 |
| 河畔 · 中 | 1920×1080 | 224.3 | 237.4 | 7.0 / 5.5 | 11.0 / 9.5 |
| 河畔 · 低 | 1459×820 | 240.0 | 240.0 | 4.7 / 4.7 | 7.1 / 5.5 |
| 河畔 · 极高 | 1920×1080 | 173.5 | 184.6 | 9.5 / 8.7 | 12.9 / 14.6 |

首个场景就绪耗时分别为 2.17 秒和 2.00 秒。开场镜头完成并额外等待约 0.45 秒后，计时分别为 5.13 秒和 4.94 秒。均由本地服务器提供文件。生产目录共 43.01 MiB，测试过程中每个浏览器按需请求的数据约 27.0 / 26.9 MiB。两次都没有外部 HTTP 请求、WebGL 错误或控制台错误。

[Edge 原始数据](docs/measurements/edge-performance.json) · [Chrome 原始数据](docs/measurements/chrome-performance.json) · [测试代码](tests/performance.mjs)

## 交互、导航与碰撞

| 检查 | 结果 |
|---|---|
| 桌面交互 | [Edge](docs/measurements/edge-controls.json) 与 [Chrome](docs/measurements/chrome-controls.json) 分别通过 52、52 项检查，包括左右键拖动、滚轮、双击、图库、搜索、导航、WASD、Shift、鼠标锁定与 Esc、飞行、暂停接管、环境、设置和全屏 |
| 取景和落点 | [遍历 123 个地点](docs/measurements/camera-survey.json)，逐项进入普通与近看视角，未发现相机停在楼体内或步行落点无效。西门采用桥内牌楼为焦点，樱花步道采用亲水平台局部视角。这两处的整体边界超出近景构图 |
| 步行路径 | 120 个可导航地点，共 7,140 对。A* 的长度与独立松弛算法一致，节点次序遵循现有边。图中最远一对约 2054.66 米 |
| 路面碰撞 | 在 3,429 条边上按不大于 0.18 米的间隔检查 135,450 个采样点，包含位于水面投影之上的 2,104 个桥面采样。未发现阻断。另执行 1,128 次楼体边缘快速移动拦截及地图边界检查 |
| 桥梁 | [两档几何核验](docs/bridges-audit.json)均包含 8,538 个桥面点及 4,406 个亲水区域采样。桥梁和平台障碍物与导航中心线最小距离约 1.17 米 |
| 铁路 | [通道审计](docs/railway-audit.json)每档每处 1,120 点。两处下穿道路均在[实际场景](docs/measurements/underpasses-edge.json)连续 Shift+W 通过，最低眼高约为全局基准下 0.56 米，仍在坡道路面以上 |
| 运动区与行政区 | [运动场](docs/athletics-check.txt) 53 个目标均可进入，417 次越界尝试均被挡住。[停车区](docs/administration-check.txt) 34 台示意车辆均有碰撞，56 个空车位可从开放位置步行接近 |
| 完整导览 | [Edge 连续运行](docs/measurements/tour-edge.json) 14 段、约 4.63 公里。2 倍导览速度实用时 223.4 秒，检查 52,854 个渲染采样，未发现换站中断、无效坐标、路径消失或镜头进入建筑主体 |
| 部署 | [模拟项目子路径](docs/measurements/subpath.json)下完成首屏、近景 Worker、图片解码、导航和许可页检查。没有缺失文件或跨站运行依赖。[便携压缩包](docs/measurements/portable.json)另行解压并在新端口启动，入口、地图、模型清单、转码器和纹理读取正常 |
| 离线模型 | [Blender 5.2.3 LTS](docs/blender-scene-check.json) 重新导入整体 GLB，核实 85 个独立建筑与校门组，其余两项随体育区管理。解析到 15,481 个对象网格和 33 张内嵌图像，没有缺失楼宇编号或非有限包围盒。七份重点 GLB 的[单独复验](research/architecture/blender-audit.json)另附 |

[全路网程序检查](docs/route-regression.json)和[地理生成检查](docs/navigation-audit.json)分别验证浏览器使用的实际碰撞器与离线几何拓扑。真实校园可能有门禁、临时管制、施工或没有纳入公开地图的设施，路线不能作为现场安全或无障碍通行证明。

## 移动端和显示引擎

- [Chrome 触屏模拟](docs/measurements/touch.json)检查 390×844、844×390、768×1024、1024×768。实测触摸搜索、双指缩放、虚拟摇杆、飞行、环境切换和规划路线。已修正地标按钮截获第二指造成的缩放失败。
- [Windows 版 Playwright WebKit 27.2](docs/measurements/webkit-touch.json) 在 1024×768 触控环境成功渲染、搜索图书馆、导航并进入步行。该端报告的 Apple GPU 是浏览器的标识字符串，测试设备仍是本机 Windows。没有实测 iPad 或 macOS Safari。
- [手机竖屏](docs/measurements/phone.jpg) · [WebKit 全景](docs/measurements/webkit.png) · [地下通道](docs/measurements/west-underpass.jpg) · [桌面 30 张截图](screenshots/index.html)

## 重跑

在项目根目录打开两个终端。先在一个终端执行 `pnpm.cmd preview`，然后在另一个终端依次执行下列命令。Edge 或 Chrome 需要实际可执行文件。若 Chrome for Testing 在自定义目录，可将 CHROME_PATH 设为 chrome.exe 的完整路径。

```powershell
$env:BASE_URL = 'http://127.0.0.1:5188/'
$env:ENGINE = 'edge'
$env:SAMPLE_SECONDS = '7'
node tests/performance.mjs
$env:ENGINE = 'chrome'
node tests/performance.mjs
node tests/interaction.mjs
node tests/touch.mjs
node tests/fulltour.mjs
node tests/deployment.mjs
node tests/site-audit.mjs
node --test tests/routes.test.mjs
```

[截图脚本](tests/gallery.mjs)在相同服务器下运行，之后执行 `node tests/gallery-index.mjs` 重建离线相册。各脚本可用 OUT 环境变量改写输出目录。浏览器核心版本、驱动版本和测试日期发生变化时应保留新记录以便对照。
