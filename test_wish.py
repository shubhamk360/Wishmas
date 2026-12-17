import json
import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch, MagicMock
from app.wish import handler, Dynamo, Conflict


def send(data=None, path="/api/wishes", token=""):
    event = {"rawPath": path, "requestContext": {"http": {"method": "GET" if data is None else "POST"}},
             "headers":{"Authorization": "Bearer "+token}, "body": json.dumps(data)}
    result = handler(event)
    return result["statusCode"], json.loads(result["body"])


class Wishes(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        env = patch.dict(os.environ, WISH_DB=tmp.name + "/test.sqlite", AWS_SAM_LOCAL="true")
        env.start()
        self.addCleanup(env.stop)
        self.credentials = dict(username="donor",password="test-only-demo")
        self.donor = send(dict(self.credentials, action="register"))[1]["token"]

    def other_user(self):
        return send(dict(action="register", username="owner", password="test-user-only"))[1]["token"]

    def test_auth(self):
        self.assertEqual(send(dict(action="register",**self.credentials))[0],409)
        self.assertEqual(send(dict(action="login", username="donor",password="bad-password"))[0],401)
        token = send(dict(action="login",**self.credentials))[1]["token"]
        self.assertEqual(send(token=token)[1]["username"],"donor")
        self.assertEqual(send({"action":"logout"}, token=token)[0],200)
        self.assertEqual(send(token=token)[1]["username"],"")
        for invalid in ("", token, "invented"):
            self.assertEqual(send(dict(action="pledge", id="seed0", amount=250), token=invalid)[0],401)

    def test_activity_privacy(self):
        owner = self.other_user()
        data = dict(action="create", name="J", city="Delhi", title="Hat", story="Warm", category="Winter wear", price=200)
        self.assertEqual(send(data)[0],401)
        w = send(data, token=owner)[1]
        pledge = dict(action="pledge", id=w["id"],amount=200)
        self.assertEqual(send(pledge,token=owner)[0],403)
        self.assertEqual(send(pledge,token=self.donor)[0],200)
        board = send()[1]
        self.assertEqual(board["mine"],[])
        self.assertEqual(board["gifts"],[])
        self.assertIn("completed",board["rows"][0])
        for private in ("digest","salt","session:","donor","owner"):
            self.assertNotIn(private,json.dumps(board))
        self.assertEqual(send(token=owner)[1]["mine"],[w["id"]])
        self.assertEqual(send(token=self.donor)[1]["gifts"][0]["amount"],200)
        self.assertEqual(send(token=owner)[1]["gifts"],[])

    def test_post_and_share(self):
        status, w = send(dict(action="create", title="Coat", category="Winter wear",
                              price=500, name="Raj", city="Leh", story="Winter mornings",
                              url="https://example.org/coat", address="not public", raised=400), token=self.other_user())
        self.assertEqual(status, 200)
        self.assertNotIn("address", w)
        self.assertEqual(w["raised"], 0)
        self.assertEqual(send()[1]["rows"][0], w)
        for amount in (150, 350):
            self.assertEqual(send(dict(action="pledge", id=w["id"], amount=amount), token=self.donor)[0], 200)
        self.assertEqual(send()[1]["rows"][0]["raised"], 500)

    def test_two_donors_same_balance(self):
        other=self.other_user()
        data = dict(action="pledge", id="seed0", amount=1400)
        with ThreadPoolExecutor(2) as pool:
            statuses = list(pool.map(lambda t: send(data,token=t)[0], [self.donor,other]))
        self.assertEqual(sorted(statuses), [200,409])
        self.assertEqual(send()[1]["rows"][0]["raised"], 3500)

    def test_offers(self):
        data = dict(action="offer", id="seed2", condition="Gently used", note="UK size 7")
        self.assertEqual(send(data,token=self.donor)[0], 200)
        self.assertEqual(send(data,token=self.donor)[0], 409)
        self.assertEqual(send(dict(data, id="seed0"),token=self.donor)[0], 409)

    def test_amount_validation(self):
        for amount in (-5, 0, True, 1.5, "300", 1500):
            self.assertIn(send(dict(action="pledge", id="seed0", amount=amount), token=self.donor)[0], (400,409))
        self.assertEqual(send(dict(action="pledge", id="seed2", amount=1),token=self.donor)[0], 400)

    def test_files(self):
        for path in ["/", "/style.css", "/santa.webp", "/app.js", "/config.js", "/bold.ttf"]:
            result = handler({"httpMethod":"GET", "path":path})
            self.assertEqual(result["statusCode"], 200)
            if path == "/config.js":
                self.assertIn("/api/wishes", result["body"])
        self.assertEqual(send(path="/../wish.py")[0],404)

    def test_dynamo_write_contract_with_mock(self):
        table = MagicMock()
        db = Dynamo(table)
        db.write({"id":"seed1","version":1},0)
        self.assertEqual(table.put_item.call_args.kwargs["ConditionExpression"], "attribute_not_exists(id)")
        table.meta.client.exceptions.ConditionalCheckFailedException = RuntimeError
        table.put_item.side_effect = RuntimeError
        with self.assertRaises(Conflict):
            db.write({"id":"seed1","version":2},1)
        self.assertEqual(table.put_item.call_args.kwargs["ExpressionAttributeValues"], {":old":1})
