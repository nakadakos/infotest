"""
Local preview server for the site/ folder.

    python tools/serve.py          ->  http://localhost:5173
    python tools/serve.py 8080     ->  http://localhost:8080

Same as `python -m http.server`, but it never lets the browser cache anything
(so edits always show up on refresh), it serves .js with the right MIME type
on Windows machines where the registry maps it to text/plain, and it answers
clean URLs the way Cloudflare does: /crew serves crew.html, so the links
between the pages work the same here as on the live site.
"""
import functools
import http.server
import os
import sys
import urllib.parse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".webp": "image/webp",
        ".webmanifest": "application/manifest+json",
    }

    def send_head(self):
        # /crew -> /crew.html, like Cloudflare's default html handling
        parts = urllib.parse.urlsplit(self.path)
        path = parts.path
        if path != "/" and not path.endswith("/") and "." not in path.rsplit("/", 1)[-1]:
            local = os.path.join(self.directory, path.lstrip("/") + ".html")
            if os.path.isfile(local):
                self.path = urllib.parse.urlunsplit(parts._replace(path=path + ".html"))
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):  # keep the console quiet
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", 5173))
    handler = functools.partial(Handler, directory=ROOT)
    print(f"InfoFest preview -> http://localhost:{port}")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
