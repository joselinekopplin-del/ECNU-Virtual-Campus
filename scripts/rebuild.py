"""Reproduce the release from source. Must be launched with Python 3 from the project directory."""

import os, sys, subprocess
from pathlib import Path


def run(cmd):
    print(" ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    os.chdir(root)
    os.environ.setdefault("PYTHONUTF8", "1")
    Path(".tmp").mkdir(exist_ok=True)
    if "--refresh-remote" in sys.argv:
        run([sys.executable, "scripts/collect_materials.py"])
        run([sys.executable, "scripts/remote_sensing.py"])
        run([sys.executable, "scripts/photos.py", "--online"])
    if "--textures" in sys.argv:
        run([sys.executable, "scripts/textures.py"])
        run([sys.executable, "scripts/branch_atlas.py"])
    run([sys.executable, "data/source/build_places.py"])
    run([sys.executable, "research/architecture/project.py"])
    run(["node", "src/scene/administration/export.mjs"])
    run([sys.executable, "scripts/prepare_geo.py"])
    run(["node", "scripts/bake.mjs", "buildings"])
    run([sys.executable, "scripts/landscape.py"])
    run(["node", "scripts/bake.mjs", "site"])
    run([sys.executable, "scripts/prune_models.py"])
    run(["node", "scripts/licenses.mjs"])
    run([sys.executable, "scripts/photos.py"])
    run(["node", "tests/site-audit.mjs"])
    run(["node", "--test", "tests/routes.test.mjs"])
    run(["node", "node_modules/typescript/bin/tsc", "--noEmit"])
    run(["node", "node_modules/vite/bin/vite.js", "build"])
