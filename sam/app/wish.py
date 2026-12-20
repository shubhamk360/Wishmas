"""Wishmas demo. A single handler serves the UI and the board."""
import base64
import hashlib
import secrets
import json
import os
import re
import sqlite3
import time
import uuid
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent / "dist"
MIME = {".html": "text/html; charset=utf-8", ".css": "text/css",
        ".js": "text/javascript", ".json": "application/json",
        ".svg": "image/svg+xml", ".webp": "image/webp",
        ".ttf": "font/ttf", ".txt": "text/plain"}
SEEDS = {}
for i, values in enumerate(json.loads((ROOT / "seed.json").read_text())):
    fields = dict(zip("title name city story price raised category".split(), values))
    SEEDS[f"seed{i}"] = dict(fields, id=f"seed{i}", art=i, created=-i, version=0)


class Conflict(Exception):
    pass


class SQLite:
    def __init__(self, path):
        self.path = path
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE IF NOT EXISTS wishes (id TEXT PRIMARY KEY, version INTEGER, data TEXT)")

    def get(self, key):
        with closing(sqlite3.connect(self.path)) as db:
            row = db.execute("SELECT data FROM wishes WHERE id=?", (key,)).fetchone()
            return json.loads(row[0]) if row else SEEDS.get(key)

    def rows(self):
        with closing(sqlite3.connect(self.path)) as db:
            return [json.loads(r[0]) for r in db.execute("SELECT data FROM wishes WHERE id NOT LIKE '%:%'")]

    def write(self, wish, old):
        with closing(sqlite3.connect(self.path)) as db, db:
            result = db.execute("""INSERT INTO wishes VALUES (?,?,?)
                ON CONFLICT(id) DO UPDATE SET version=excluded.version,data=excluded.data
                WHERE wishes.version=?""", (wish["id"], wish["version"], json.dumps(wish), old))
            if not result.rowcount:
                raise Conflict()


class Dynamo:
    def __init__(self, table):
        self.table = table

    def get(self, key):
        return self.table.get_item(Key={"id": key}, ConsistentRead=True).get("Item", SEEDS.get(key))

    def rows(self):
        rows, args = [], {"ConsistentRead": True, "FilterExpression": "attribute_exists(title)"}
        while True:
            page = self.table.scan(**args)
            rows.extend(page["Items"])
            if "LastEvaluatedKey" not in page:
                return rows
            args["ExclusiveStartKey"] = page["LastEvaluatedKey"]

    def write(self, wish, old):
        options = {"ConditionExpression": "attribute_not_exists(id)"}
        if old:
            options = {"ConditionExpression": "#v = :old", "ExpressionAttributeNames": {"#v": "version"},
                       "ExpressionAttributeValues": {":old": old}}
        try:
            self.table.put_item(Item=wish, **options)
        except self.table.meta.client.exceptions.ConditionalCheckFailedException:
            raise Conflict() from None


def storage():
    if os.getenv("AWS_SAM_LOCAL") == "true" or not os.getenv("WISH_TABLE"):
        return SQLite(os.getenv("WISH_DB", "/tmp/wishmas-demo.sqlite"))
    import boto3
    return Dynamo(boto3.resource("dynamodb").Table(os.environ["WISH_TABLE"]))


def field(d, k, limit, optional=False):
    value = d.get(k, "")
    if not isinstance(value, str) or len(value) > limit or (not optional and not value.strip()):
        raise ValueError("Please check the " + k + " field.")
    return value.strip()


def digest(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600_000).hex()


def session_key(token):
    return "session:" + hashlib.sha256(token.encode()).hexdigest()


def session(db, event):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    auth = headers.get("authorization", "")
    if not auth.startswith("Bearer ") or len(auth) > 128:
        return None
    record = db.get(session_key(auth[7:]))
    if record and record["expires"] > time.time():
        return record
    return None


def sign_in(db, data):
    name = field(data, "username", 24).lower()
    password = data.get("password")
    if not re.fullmatch(r"[a-z0-9_]{3,24}", name) or not isinstance(password, str) or not 10 <= len(password) <= 128:
        return response(400, {"error": "Choose a 3–24 character username and a 10–128 character password."})
    key = "user:" + name
    if data["action"] == "register":
        salt = secrets.token_hex(16)
        try:
            db.write(dict(id=key, version=1, salt=salt, digest=digest(password, salt)), 0)
        except Conflict:
            return response(409, {"error": "Username taken. Choose another or sign in."})
    else:
        account = db.get(key)
        candidate = digest(password, account["salt"] if account else "00"*16)
        if not account or not secrets.compare_digest(account["digest"], candidate):
            return response(401, {"error": "Incorrect username or password."})
    token = secrets.token_urlsafe(32)
    db.write(dict(id=session_key(token), username=name, expires=int(time.time())+8*3600, version=1), 0)
    return response(200, {"token": token, "username": name})


def public_wish(row):
    allowed = "id title name city story price raised category art created url photo condition note completed"
    return {k: row[k] for k in allowed.split() if k in row}


def board(db, username):
    wishes = dict(SEEDS)
    for row in db.rows():
        if re.fullmatch(r"seed[0-5]|[0-9a-f]{32}", row["id"]):
            wishes[row["id"]] = row
    rows = sorted(wishes.values(), key=lambda w: -w["created"])
    mine = [w["id"] for w in rows if username and w.get("owner") == username]
    gifts = []
    for w in rows:
        for gift in w.get("gifts", []):
            if username and gift["user"] == username:
                gifts.append({"id": w["id"], "amount": gift.get("amount"), "condition": gift.get("condition")})
    return response(200, dict(username=username, rows=[public_wish(w) for w in rows], mine=mine, gifts=gifts))


def change(db, d, username):
    if not isinstance(d, dict):
        raise ValueError("Expected a request object.")
    action = d.get("action")
    if action == "create":
        row = {k: field(d, k, size) for k, size in
               [("title", 60), ("story", 240), ("name", 30), ("city", 40), ("category", 24)]}
        price = d.get("price")
        if type(price) is not int or not 0 <= price <= 100000:
            raise ValueError("Choose a price up to ₹1,00,000 or select pre-loved.")
        url = field(d, "url", 1500, True)
        if url:
            parts = urlsplit(url)
            if parts.scheme != "https" or "." not in (parts.hostname or "") or parts.username or parts.password:
                raise ValueError("Use an HTTPS product URL.")
        photo = field(d, "photo", 180000, True)
        if photo and not re.fullmatch(r"data:image/jpeg;base64,/9j/[a-zA-Z0-9+/]*={0,2}", photo):
            raise ValueError("Invalid photo.")
        row.update(price=price, raised=0, url=url, photo=photo, art=6,
                   id=uuid.uuid4().hex, created=time.time_ns(), version=1, owner=username)
        db.write(row, 0)
        return row
    key = field(d, "id", 48)
    if not re.fullmatch(r"seed[0-5]|[0-9a-f]{32}", key):
        raise ValueError("Unknown wish.")
    current = db.get(key)
    if current is None:
        raise ValueError("Unknown wish.")
    if current.get("owner") == username:
        raise PermissionError()
    row = dict(current)
    if action == "pledge":
        amount = d.get("amount")
        if not row["price"] or type(amount) is not int or amount < 1:
            raise ValueError("Choose a positive whole rupee amount for a new item.")
        if amount > row["price"] - row["raised"]:
            raise Conflict()
        row["raised"] += amount
    elif action == "offer":
        if row["price"] or row.get("condition"):
            raise Conflict()
        if d.get("condition") not in ("Like new", "Gently used", "Well used"):
            raise ValueError("Choose an item condition.")
        row.update(condition=d["condition"], note=field(d, "note", 180))
    else:
        raise ValueError("Unknown action.")
    gift = {"user": username}
    if action == "pledge":
        gift["amount"] = d["amount"]
    else:
        gift["condition"] = d["condition"]
    row["gifts"] = [*row.get("gifts", []), gift]
    if row.get("condition") or row["raised"] == row["price"]:
        row["completed"] = int(time.time()*1000)
    row["version"] += 1
    db.write(row, current["version"])
    return row


def response(status, data, mime="application/json"):
    binary = isinstance(data, bytes)
    body = base64.b64encode(data).decode() if binary else (
        json.dumps(data, default=int) if mime == "application/json" else data)
    return {"statusCode": status, "body": body, "isBase64Encoded": binary,
            "headers": {"Content-Type": mime, "Cache-Control": "no-store",
                        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"}}


def handler(event, context=None):
    path = event.get("rawPath", event.get("path", "/"))
    method = event.get("requestContext", {}).get("http", {}).get("method", event.get("httpMethod"))
    if method == "GET" and path != "/api/wishes":
        if path == "/config.js":
            return response(200, 'window.WISH_API="/api/wishes";', MIME[".js"])
        name = "index.html" if path == "/" else path[1:]
        file = ROOT / name
        if not re.fullmatch(r"[A-Za-z0-9_-]+\.[A-Za-z]+", name) or file.suffix not in MIME or not file.is_file():
            return response(404, {"error": "File not found"})
        return response(200, file.read_bytes() if file.suffix in (".webp",".ttf") else file.read_text(), MIME[file.suffix])
    if path != "/api/wishes" or method not in ("GET", "POST"):
        return response(404, {"error": "Unknown route"})
    db = storage()
    account = session(db, event)
    username = account["username"] if account else ""
    if method == "GET":
        return board(db, username)
    try:
        body = event.get("body") or ""
        if len(body) > 260000:
            return response(413, {"error":"Please use a smaller photo."})
        if event.get("isBase64Encoded"):
            body = base64.b64decode(body)
        data = json.loads(body)
        if not isinstance(data, dict):
            raise ValueError()
        if data.get("action") in ("register", "login"):
            return sign_in(db, data)
        if data.get("action") == "logout":
            if account:
                db.write(dict(account, expires=0, version=account["version"]+1), account["version"])
            return response(200, {"ok": True})
        if not account:
            return response(401, {"error": "Sign in again before posting or gifting."})
        result = change(db, data, username)
        print("Wish updated", result["id"], "version", result["version"], "pledged", result["raised"])
        return response(200, public_wish(result))
    except PermissionError:
        return response(403, {"error": "You cannot contribute to your own wish."})
    except (ValueError, RecursionError):
        return response(400, {"error": "Check the form, price and product URL."})
    except Conflict:
        return response(409, {"error": "Another donor may have helped. Reopen the wish to check its status."})
