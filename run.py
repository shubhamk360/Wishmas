"""Run a local shared demo with Python's standard library."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import base64
from pathlib import Path
from app.wish import handler

os.environ.pop("WISH_TABLE", None)
os.environ["WISH_DB"] = str(Path(__file__).resolve().parent / "demo.sqlite")


class Web(BaseHTTPRequestHandler):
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
        self.end_headers()
        content = result["body"]
        self.wfile.write(base64.b64decode(content) if result["isBase64Encoded"] else content.encode())

    do_GET = do_POST = deliver


if __name__ == "__main__":
    print("Open http://127.0.0.1:8000")
    ThreadingHTTPServer(("127.0.0.1", 8000), Web).serve_forever()
