"""Open the exported GLBs in an isolated, background Blender process.

blender --background --factory-startup --python-exit-code 1 --python research/architecture/validate_blender.py
"""

from pathlib import Path
import json
import math
import bpy

root = Path(__file__).resolve().parents[2]
folder = root / "models" / "landmarks"
manifest = json.loads((folder / "manifest.json").read_text(encoding="utf8"))
report = {
    "blender": bpy.app.version_string,
    "importer": "bpy.ops.import_scene.gltf",
    "axes": ["east", "north", "up"],
    "scope": "GLB round-trip. Re-opened in background Blender and checked evaluated mesh bounds, triangle counts, vertex colours and embedded lettering.",
    "records": {},
}
assert bpy.app.background, "Run as an isolated background process only"
for kind, rec in manifest["records"].items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    file = folder / rec["file"]
    assert file.stat().st_size == rec["bytes"]
    outcome = bpy.ops.import_scene.gltf(filepath=str(file))
    assert "FINISHED" in outcome, (kind, outcome)
    ctx = bpy.context
    ctx.view_layer.update()
    meshes = [obj for obj in ctx.scene.objects if obj.type == "MESH"]
    assert len(meshes) == rec["meshes"], (kind, len(meshes), rec["meshes"])
    bounds, triangles, vertices, tiny, colors, signs = [], 0, 0, 0, 0, []
    for obj in meshes:
        mesh = obj.data
        mesh.calc_loop_triangles()
        triangles += len(mesh.loop_triangles)
        vertices += len(mesh.vertices)
        if len(mesh.color_attributes):
            colors += 1
        for vertex in mesh.vertices:
            p = obj.matrix_world @ vertex.co
            assert all(math.isfinite(n) for n in p), (kind, obj.name, "non-finite position")
            bounds.append(tuple(p))
        tiny += sum(1 for tri in mesh.loop_triangles if tri.area < 1e-10)
        for mat in mesh.materials:
            if not mat or not mat.node_tree:
                continue
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image:
                    image = node.image
                    assert list(image.size) == rec["embeddedPng"], (kind, list(image.size))
                    assert len(mesh.uv_layers), (kind, "text without UVs")
                    assert image.packed_file, (kind, "missing embedded atlas")
                    signs.append(
                        {"name": image.name, "size": list(image.size), "packed": bool(image.packed_file)}
                    )
    assert len(signs) == 1, (kind, signs)
    assert colors == len(meshes), (kind, colors)
    assert triangles == rec["triangles"], (kind, triangles, rec["triangles"])
    assert not tiny, (kind, tiny, "degenerate triangles")
    measured = [[op(v[d] for v in bounds) for d in range(3)] for op in (min, max)]
    lo, hi = rec["bounds"]
    expected = [[lo[0], -hi[2], lo[1]], [hi[0], -lo[2], hi[1]]]
    err = max(abs(a - b) for u, v in zip(measured, expected) for a, b in zip(u, v))
    assert err < 0.0025, (kind, err, measured, expected)
    report["records"][kind] = {
        "file": file.name,
        "objects": len(meshes),
        "triangles": triangles,
        "vertices": vertices,
        "colorAttributesOnMeshes": colors,
        "degenerateTriangles": tiny,
        "boundsLocalBlenderM": [[round(val, 4) for val in row] for row in measured],
        "maxBoundingErrorM": round(err, 7),
        "lettering": signs,
        "passed": True,
    }
    print(f"LANDMARK {kind} triangles={triangles} vertices={vertices} maxBoundError={err:.7f} m")
required = {"library", "physics", "optics", "southgate", "westgate", "xiayu", "union"}
assert required.issubset(report["records"]), "All seven landmark files must be present"
(root / "research" / "architecture" / "blender-audit.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
)
print("LANDMARK round-trip passed")
