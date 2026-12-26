"""Make a portable runtime archive. The separate full campus GLB and dev files are not needed to run it."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
import os

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT = ROOT / "release"
NAME = "ECNU-Virtual-Campus"
START = "启动数字校园.cmd"
README = """ECNU Virtual Campus
华东师范大学闵行校区 3D 数字校园

1. 完整解压文件夹，在 Windows 双击“启动数字校园.cmd”。
2. 浏览器访问 http://127.0.0.1:5188/。运行期间请保留服务窗口。
3. 点击“图书馆”查看实拍，选择“近看”或“前往”。按 H 回全景，按 / 搜索。
4. 步行或飞行用 WASD，Shift 加速，E 上升、Q 下降。Esc 释放鼠标。
5. 结束预览时在服务窗口按 Ctrl+C。

需要支持 WebGL 2 的浏览器，以及 Node.js 18+ 或 Python 3.9+ 中的一种。
网页与地理数据全部在 dist 内，可以单独将 dist 的内容部署到静态服务器。
双击网页文件无法代替 HTTP 服务。默认服务只开放本机回环地址。

本项目是独立的校区外观重建。楼高、绿化、细节和部分道路为近似值。
路线仅供虚拟漫游体验。现场出入请遵守学校管理要求。
照片作者与来源、许可、地理数据下载和第三方许可见应用帮助中的资料链接。
© OpenStreetMap contributors · https://www.openstreetmap.org/copyright · ODbL 1.0
Contains modified Copernicus Sentinel data 2025.
"""


def main():
    assert (DIST / "index.html").is_file()
    OUT.mkdir(exist_ok=True)
    target = OUT / (NAME + "-Portable.zip")
    files = [ROOT / START, ROOT / "scripts/serve.py", ROOT / "scripts/serve.mjs"]
    files.extend(sorted(p for p in DIST.rglob("*") if p.is_file()))
    archive = target.with_suffix(".part")
    with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=5) as z:
        for p in files:
            assert p.resolve().is_relative_to(ROOT)
            z.write(p, NAME + "/" + p.relative_to(ROOT).as_posix())
        z.writestr(NAME + "/运行说明.txt", README.replace("\n", "\r\n").encode("utf-8-sig"))
    with ZipFile(archive) as z:
        assert z.testzip() is None
        entries = set(z.namelist())
        assert len(entries) == len(files) + 1
        m = json.loads(z.read(NAME + "/dist/models/manifest.json"))
        for row in [*m["site"], *[p[k] for p in m["parts"] for k in ("far", "near")]]:
            assert NAME + "/dist/" + row["path"] in entries
    os.replace(archive, target)
    print(target.name, len(entries), "files", target.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
