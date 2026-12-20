"""Run a local shared demo with Python's standard library."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import base64
from pathlib import Path
from app.wish import handler

os.environ.pop("WISH_TABLE", None)
os.environ["WISH_DB"] = str(Path(__file__).resolve().parent / "demo.sqlite")


class DemoServer(ThreadingHTTPServer):
    # Browsers can open several connections at once for scripts, fonts and artwork.
    request_queue_size = 32


class Web(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def deliver(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length < 0 or length > 260000:
            return self.send_error(413)
        if self.command == "POST" and self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        result = handler({"httpMethod": self.command, "path": self.path.split("?")[0],
                          "headers": dict(self.headers), "body": self.rfile.read(length)})
        self.send_response(result["statusCode"])
        for key, value in result["headers"].items():
            self.send_header(key, value)
        content = result["body"]
        payload = base64.b64decode(content) if result["isBase64Encoded"] else content.encode()
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    do_GET = do_POST = deliver


if __name__ == "__main__":
    print("Open http://127.0.0.1:8000")
    DemoServer(("127.0.0.1", 8000), Web).serve_forever()
