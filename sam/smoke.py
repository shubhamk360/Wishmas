"""Exercise the local SAM server. Pass 8000 to exercise run.py instead."""
import json
import sys
import secrets
import urllib.request
from urllib.error import HTTPError


def check(port=3000):
    base = f"http://127.0.0.1:{int(port)}"

    def call(payload=None, expected=200, token=''):
        data = json.dumps(payload).encode() if payload else None
        req = urllib.request.Request(base+"/api/wishes", data=data, headers={"Content-Type":"application/json","Authorization":"Bearer "+token})
        try:
            response = urllib.request.urlopen(req, timeout=45)
        except HTTPError as err:
            response = err
        with response:
            if response.status != expected:
                raise RuntimeError(f"Expected {expected}, received {response.status}. Check the server log.")
            return json.load(response)

    with urllib.request.urlopen(base+"/config.js", timeout=45) as res:
        assert b"/api/wishes" in res.read()
    def account():
        return call(dict(action="register", username="demo_"+secrets.token_hex(4),
                         password=secrets.token_hex(16)))["token"]

    first, second = account(), account()
    wish = call(dict(action="create", title="Demo scarf", name="Jay", city="Leh",
                     category="Winter wear", price=500, story="For my walk to class."), token=first)
    pledge = dict(id=wish["id"], action="pledge", amount=500)
    call(pledge, 401)
    call(pledge, 403, first)
    result = call(pledge, token=second)
    assert result["raised"] == 500 and result["completed"]
    call(pledge, 409, second)
    assert any(w["id"] == wish["id"] and w["raised"] == 500 for w in call()["rows"])
    assert wish["id"] in call(token=first)["mine"]
    assert call(token=second)["gifts"][0]["amount"] == 500
    for token in (first, second):
        call(dict(action="logout"), token=token)
        call(pledge, 401, token)
    print("PASS. Two accounts, a completed scarf, private history, self-gifting and duplicate checks, sign-out.")


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else 3000)
