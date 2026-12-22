#!/usr/bin/env python3
"""Local preview server with HTTP Range support.

python3 -m http.server does not answer Range requests, which the browser
needs to scrub film.mp4 — without them the video loads but refuses to seek.
(Netlify serves ranges fine, so this only matters for local preview.)

Usage:  python3 assets/dev-server.py [port]     # default 8080
"""
import http.server
import os
import re
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")


class RangeHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # Safari and some Chromium builds require Accept-Ranges on the initial
        # 200 OK response before they will issue byte-range seek requests.
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def do_GET(self):
        range_header = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not range_header or os.path.isdir(path) or not os.path.isfile(path):
            return super().do_GET()

        m = re.match(r"bytes=(\d*)-(\d*)", range_header)
        if not m:
            return super().do_GET()

        try:
            size = os.path.getsize(path)
            start = int(m.group(1)) if m.group(1) else 0
            end = int(m.group(2)) if m.group(2) else size - 1
            end = min(end, size - 1)
            if start > end or start >= size:
                raise ValueError
        except ValueError:
            self.send_error(416, "Requested Range Not Satisfiable")
            return

        with open(path, "rb") as fh:
            fh.seek(start)
            body = fh.read(end - start + 1)

        try:
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(path))
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, fmt, *args):
        pass  # keep the preview quiet


if __name__ == "__main__":
    with http.server.ThreadingHTTPServer(("", PORT), RangeHandler) as srv:
        print(f"preview: http://localhost:{PORT}  (serving {os.path.normpath(ROOT)})")
        srv.serve_forever()
