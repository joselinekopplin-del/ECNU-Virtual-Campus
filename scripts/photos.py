"""Check and restore the licensed, offline photographic collection.

Offline check: python scripts/photos.py
Recover missing files after checking the current source: python scripts/photos.py --restore
Compare licences and original-file identifiers with Commons: python scripts/photos.py --online
Update credits after a reviewed catalogue change: python scripts/photos.py --credits
Copy the reviewed external references to the web app: python scripts/photos.py --sync-links
Only the individually reviewed manifest files are fetched. No scraping or key needed.
"""

import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
CATALOGUE = PUBLIC / "photos/index.json"
SOURCES = ROOT / "research/sources/photo-links.json"
REFERENCES = PUBLIC / "photos/links.json"
USER_AGENT = "ECNU-Virtual-Campus/1.0 (educational visualization of https://www.ecnu.edu.cn; license verification) Python"
HOSTS = {"commons.wikimedia.org", "thumb.wikimedia.org", "upload.wikimedia.org"}


def fetch(url):
    parsed = urlsplit(url)
    if parsed.scheme != "https" or parsed.hostname not in HOSTS:
        raise ValueError(f"Expected a Wikimedia HTTPS URL, got {url!r}")
    with urlopen(Request(url, headers={"User-Agent": USER_AGENT}), timeout=45) as response:
        if urlsplit(response.geturl()).hostname not in HOSTS:
            raise ValueError("Unrecognized redirect from Wikimedia")
        return response.read(8 * 1024 * 1024)


def compare_metadata(items):
    query = urlencode(
        dict(
            action="query",
            format="json",
            prop="imageinfo",
            iiprop="extmetadata|sha1|url",
            iiurlwidth=960,
            pageids="|".join(str(i["commonsId"]) for i in items),
        )
    )
    data = json.loads(fetch("https://commons.wikimedia.org/w/api.php?" + query))
    pages = data["query"]["pages"]
    for photo in items:
        current = pages[str(photo["commonsId"])]["imageinfo"][0]
        meta = current["extmetadata"]
        if (
            current["sha1"] != photo["originalSha1"]
            or meta["LicenseShortName"]["value"] != photo["license"]
            or photo["author"].removeprefix("© ") not in meta["Artist"]["value"]
        ):
            raise ValueError(f"Recheck ownership and licence before updating {photo['id']}")


def check_links(sync):
    """Validate only the local directory of citations. Never mirror external media."""
    if not SOURCES.is_file():
        if sync:
            raise FileNotFoundError(f"Missing link source file {SOURCES}")
        return
    data = SOURCES.read_bytes()
    refs = json.loads(data)
    for key in ("url", "id"):
        if len({i[key] for i in refs}) != len(refs):
            raise ValueError(f"Duplicate citation {key!r}")
    for x in refs:
        if not all(x.get(k) for k in ("title", "publisher", "note", "matches")):
            raise ValueError(f"Missing citation fields for {x['id']}")
        if not urlsplit(x["url"]).hostname or urlsplit(x["url"]).scheme != "https":
            raise ValueError(f"Expected web page citation for {x['id']}")
        if x.get("kind") not in {"exterior", "interior", "area", "reference"}:
            raise ValueError(f"Unknown source category for {x['id']}")
        if len(set(x["matches"])) != len(x["matches"]):
            raise ValueError(f"Duplicate place name in {x['id']}")
    if sync:
        REFERENCES.write_bytes(data)
    if not REFERENCES.exists() or json.loads(REFERENCES.read_bytes()) != refs:
        raise ValueError("Review citation changes, then run with --sync-links")
    print(f"Verified {len(refs)} unique page citations against the runtime file")


def write_credits(items):
    lines = [
        "# 闵行校区实景照片与使用说明",
        "",
        "照片在建筑信息卡中展示。场景的模型、表面材质和灯光均独立生成。照片保留拍摄时的面貌，当前的校园建筑与标牌可能已经改动。",
        "",
        "来源为 [Wikimedia Commons 闵行校区分类](https://commons.wikimedia.org/wiki/Category:East_China_Normal_University_-_Minhang_Campus) 及 [学校分类](https://commons.wikimedia.org/wiki/Category:East_China_Normal_University)。逐项依文件页面的授权选择。核查于 2026 年 12 月 26 日。",
        "",
        "## 离线照片清单",
        "",
        "| 内容与拍摄日期 | 摄影者 | 使用许可 | 原始标题与文件页 | 离线文件与处理 |",
        "| --- | --- | --- | --- | --- |",
    ]
    for x in items:
        date = x["date"] or "拍摄日未标明"
        lines.append(
            f"| {x['title']}，{date} | {x['author']} | [{x['license']}]({x['licenseUrl']}) "
            f"| [{x['originalTitle']}]({x['url']}) | [{x['width']} × {x['height']}](../public/{x['src']})，{x['changes']} |"
        )
    lines += [
        "",
        "## 署名与再利用",
        "",
        "- © Peter Potrowl 的六张照片按作者提供的多许可选项之一 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/legalcode) 使用。请保留紧邻照片的署名、照片标题、原文件页与许可链接。可另列 [作者网站](https://sitemai.eu/)。",
        "- Njzjz 的四张照片以 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode) 提供。如改编并分享这些照片，请注明改动并按同一或兼容许可共享其改编版本。",
        "- Baidutieba985 的图书馆照片在文件页以 PD-self 声明放弃著作权，原声明包含法律不允许放弃时的授权。保留出处可供复核。",
        "- 网页只读本地图片。文件来自维基共享资源的缩略图或原图服务，未合成、补绘、裁切、调色或增加水印。缩小尺寸后的照片沿用各自原许可。图库不表示学校或作者认可本应用。",
        "",
        "## 地点核校",
        "",
        "- 2009 年连拍序列的原说明只列出闵行校区。将圆筒玻璃塔、弧形主楼、玻璃门厅和橙色檐架同明确标注的图书馆照片核对，并对照 [主楼](https://www.openstreetmap.org/way/544282891)、[裙楼](https://www.openstreetmap.org/relation/7777910) 与校方地图，确认这组建筑。",
        "- 序列第 5 张从同一组台阶朝对侧拍摄。根据前景台阶、花台、后方教学楼，以及 [人文楼](https://www.openstreetmap.org/relation/3900454) 西侧突出的椭圆体与双翼判读。再与 [NCML 2025 会议手册第 8 页](https://www.ncml.org.cn/sites/2025/wp-content/uploads/sites/2/2025/11/NCML-2025%E4%BC%9A%E8%AE%AE%E6%89%8B%E5%86%8Clite-2.pdf#page=10) 的人文学院 5 号楼局部立体图对照。手册中未核实的建筑细节不用于定量建模。",
        "- 2017 年化学楼坐标约为北纬 31.03278°、东经 121.44513°。其与 2018 年牌匾照片对应 [原化学系楼](https://www.openstreetmap.org/way/288190685) 一带。2015 年院牌没有定位，依据同一摄影者的院名及牌匾背景交叉核对，仅作为院系历史资料。三图不用于南部的绿色化学材料大楼。",
        "- 樱桃河照片有拍摄者说明和地理标签，取景于闵行校区实验 D 楼五层，展示河道与桥群。它可作为由该楼眺望的景观资料，无法确认其中每一座桥的正式名称。",
        "- 摄影者提供的坐标仅用于复核校区与方位，未作为测量控制点。排除了北纬约 31.23° 的中山北路校区宿舍、理科楼、荷花池，以及列为该校区的精密光谱实验室室内照。",
        "",
        "## 维护",
        "",
        "单项原始标题、作者、日期、授权页、文件名、图像规格和摘要存于 [离线索引](../public/photos/index.json)。站外图文仅保留 [建筑与图文链接对照](../research/sources/photo-links.json) 中的原网页链接。图文版权归各来源方，校方新闻照片没有随本项目分发。",
        "",
        "外链按建筑外观、室内场景、周边图文与参考资料分开。部分图文覆盖一片公寓区或多个校区。地点名只用于打开相应文章来源，不能据此认定原文里的每张照片都摄于同一栋楼。编辑并复核原网页链接后，运行 `python scripts/photos.py --sync-links` 同步到 [网页索引](../public/photos/links.json)。",
        "",
        "在项目根目录执行 `python scripts/photos.py` 校验本地照片。加 `--online` 与维基共享资源的原图 SHA-1、作者和授权信息比对。加 `--restore` 仅补齐缺失文件并校验其 SHA-256。若上游重编缩略图导致摘要变化，脚本会停止并提示重新核验。",
    ]
    (ROOT / "docs/PHOTO_LICENSES.md").write_text("\n".join(lines) + "\n", encoding="utf8")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--restore", action="store_true")
    cli.add_argument("--online", action="store_true")
    cli.add_argument("--credits", action="store_true")
    cli.add_argument("--sync-links", action="store_true")
    args = cli.parse_args()
    items = json.loads(CATALOGUE.read_text(encoding="utf8"))
    for key in ("id", "src", "commonsId", "sha256"):
        if len(set(i[key] for i in items)) != len(items):
            raise ValueError(f"Duplicate {key!r} in catalogue")
    if args.restore or args.online:
        compare_metadata(items)
    total = 0
    for i in items:
        path = (PUBLIC / i["src"]).resolve()
        if path.parent != CATALOGUE.parent.resolve() or path.suffix != ".jpg":
            raise ValueError(f"Invalid local image path in {i['id']}")
        if not all(
            i.get(k) for k in ("title", "matches", "license", "licenseUrl", "author", "changes", "url")
        ):
            raise ValueError(f"Incomplete credits for {i['id']}")
        if not path.exists() and not args.restore:
            raise FileNotFoundError(f"Missing {path.name}. Run with --restore to fetch.")
        data = path.read_bytes() if path.exists() else fetch(i["downloadUrl"])
        if hashlib.sha256(data).hexdigest() != i["sha256"] or not data.startswith(b"\xff\xd8"):
            raise ValueError(f"Unexpected file for {i['id']}. Review the source before replacing.")
        if not path.exists():
            path.write_bytes(data)
        total += len(data)
    if args.credits:
        write_credits(items)
    print(f"Verified {len(items)} unique photographs, {total:,} bytes")
    check_links(args.sync_links)


if __name__ == "__main__":
    main()
