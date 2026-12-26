"""Remove only obsolete generated sector meshes no longer in this project's runtime manifest."""

from pathlib import Path
import json, re

root = Path(__file__).resolve().parents[1]
models = (root / "public" / "models").resolve()
assert models == root / "public" / "models" and models.is_relative_to(root)
m = json.loads((models / "manifest.json").read_text(encoding="utf8"))
known = {p["path"] for p in m["site"]} | {p[k]["path"] for p in m["parts"] for k in ("far", "near")}
assert len(known) > 30
for f in known:
    p = (root / "public" / f).resolve(strict=True)
    assert p.is_relative_to(models) and p.stat().st_size > 100


def previous():
    files = [*((models / "blocks").glob("sector-*-*-*.glb")), (models / "site" / "rail.glb")]
    for file in files:
        if not file.is_file() or file.is_symlink():
            continue
        path = file.resolve(strict=True)
        assert path.is_relative_to(models)
        rel = path.relative_to(root / "public").as_posix()
        if rel not in known and re.fullmatch(
            r"models/(blocks/sector-[0-9]+-[0-9]+-[01]|site/rail)\.glb", rel
        ):
            yield path


old = list(previous())
for f in old:
    f.unlink()
print(len(old), "stale generated meshes removed;", len(known), "referenced meshes retained.")
