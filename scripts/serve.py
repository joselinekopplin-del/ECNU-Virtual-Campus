"""Dependency-free loopback fallback for Windows systems where Node is not on PATH."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen
from pathlib import Path
import os, sys, webbrowser
from functools import partial

root = Path(__file__).resolve().parents[1] / "dist"
port = int(os.environ.get("ECNU_PORT", "5188"))
address = "http://127.0.0.1:%d/" % port


class Static(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".wasm": "application/wasm",
        ".glb": "model/gltf-binary",
        ".ktx2": "image/ktx2",
        ".md": "text/markdown; charset=utf-8",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
    }

    def log_message(self, *args):
        pass

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()


def main():
    if not (root / "index.html").is_file():
        raise SystemExit("Missing dist/index.html")
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), partial(Static, directory=str(root)))
    except OSError as e:
        try:
            with urlopen(address, timeout=2) as r:
                if b"ECNU Virtual Campus" not in r.read(4096):
                    raise e
        except Exception:
            raise SystemExit(
                "Another application is using this port. Set ECNU_PORT to a different local port."
            )
        if "--open" in sys.argv:
            webbrowser.open(address)
        return
    print("ECNU Virtual Campus  " + address + "   [Ctrl+C to stop]", flush=True)
    if "--open" in sys.argv:
        webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
