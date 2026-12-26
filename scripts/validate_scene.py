"""Run in Blender 5.2 background mode, with factory settings, to verify the exported campus."""

import bpy, json, math, time
from pathlib import Path

assert bpy.app.background
root = Path(__file__).resolve().parents[1]
base = root / "models"
src = base / "ECNU-Minhang.glb"
manifest = json.loads((base / "ECNU-Minhang.json").read_text())
assert src.stat().st_size == manifest["bytes"]
start = time.perf_counter()
bpy.ops.wm.read_factory_settings(use_empty=True)
res = bpy.ops.import_scene.gltf(filepath=str(src), import_pack_images=True)
if "FINISHED" not in res:
    raise RuntimeError("Import failed")
bpy.context.view_layer.update()
obj = list(bpy.data.objects)
meshes = [q for q in obj if q.type == "MESH"]
groups = set(q.get("id") for q in obj if "id" in q)
expected = {
    q["id"]
    for q in json.loads((root / "BUILDING_DATABASE.json").read_text(encoding="utf8"))
    if q["profile"] not in ["gym", "stand"]
}
absent = sorted(expected - groups)
assert not absent, absent
invalid = []
bmarks = {}
for q in meshes:
    if not all(math.isfinite(x) for xyz in q.bound_box for x in xyz):
        invalid.append(q.name)
for q in obj:
    if q.get("id") in [
        "w544282891",
        "w288190697",
        "w535583343",
        "westgate",
        "southgate",
        "w288190701",
        "w288190693",
    ]:
        xyz = [round(x, 3) for x in q.matrix_world.translation]
        bmarks[q["id"]] = [q.name, xyz]
        p = q.get("anchor")
        assert math.hypot(xyz[0] - p[0], xyz[1] + p[1]) < 0.03, (q.name, xyz, p)
assert not invalid
assert len(meshes) > 150
report = dict(
    blender=bpy.app.version_string,
    file=src.name,
    bytes=src.stat().st_size,
    modelGroupsChecked=len(groups),
    missingGroups=absent,
    objectCount=len(obj),
    meshObjects=len(meshes),
    uniqueMeshes=len(bpy.data.meshes),
    images=len(bpy.data.images),
    materials=len(bpy.data.materials),
    nonfiniteBounds=invalid,
    anchorComparison=bmarks,
    sceneAxes="X east, Y north, Z up (Blender)",
    elapsedSeconds=round(time.perf_counter() - start, 3),
)
(root / "docs" / "blender-scene-check.json").write_text(
    json.dumps(report, indent=2, ensure_ascii=False), encoding="utf8"
)
print(
    "Verified:",
    len(groups),
    "named building records,",
    len(meshes),
    "mesh objects,",
    len(bpy.data.images),
    "images",
)
