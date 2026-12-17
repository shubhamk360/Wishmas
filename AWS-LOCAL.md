# Wishmas on AWS SAM, one request at a time

Start with the [Winter Hacks brief](https://www.wemakedevs.org/aws/winter). It lists SAM CLI under open source. Show the running tool and a successful change in your recording. You can do this exercise without an AWS account, a card or a deployment.

## 1. Follow a pledge through the code

1. Open [app/dist/app.js](app/dist/app.js) and find `request(input)`. The browser fetches the board with GET and sends a pledge with POST to `/api/wishes`. The server supplies the API path through `/config.js`. Opening the static preview uses browser storage and simulated profiles.
2. In [run.py](run.py), `deliver` turns an HTTP request into a Python dictionary. This is the local equivalent of the event API Gateway passes to Lambda.
3. In [app/wish.py](app/wish.py), `handler` authenticates the caller. `change` checks ownership and the remaining amount. `public_wish` selects the fields the browser can see.
4. Suppose two donors see ₹900 left. Each tries to cover ₹900. The database accepts the first write and increments the version. A write using the old version fails. A later request sees zero left. In either case the second donor gets HTTP 409 and should reopen the wish. To see the test, run `python3 -m unittest -v test_wish.Wishes.test_two_donors_same_balance`.

## 2. Read the AWS configuration

[template.yaml](template.yaml) is a recipe. The SAM transform expands short resource definitions into AWS CloudFormation resources if you deploy. Reading this file creates nothing.

| Setting | What it does for Wishmas |
| --- | --- |
| HttpApi events | API Gateway routes GET / and file requests to the site, and GET and POST /api/wishes to the board. |
| CodeUri and Handler | Lambda loads app/wish.py and calls handler(event, context). All four routes share that function. |
| Runtime and Architectures | Python 3.12 on arm64 matches the Apple silicon architecture. Docker supplies the local Lambda environment. |
| MemorySize and Timeout | The function has 256 MB of memory and a 12-second execution limit in AWS. |
| WISH_TABLE and !Ref Wishes | A deployed function would receive the DynamoDB table name. SAM sets AWS_SAM_LOCAL so the code selects temporary SQLite instead. |
| KeySchema and TTL | DynamoDB uses id as its partition key. The expires field marks old sessions for eventual cleanup. The app also checks expiration on every authenticated request. |
| Policies and !GetAtt Wishes.Arn | The Lambda role grants GetItem, PutItem and Scan on this specific table. The application still checks what each signed-in user may do. |
| PAY_PER_REQUEST | A deployed table can incur usage charges. Leave deployment out of this exercise. |
| Outputs | WishmasURL would be a cloud URL after deployment. During this exercise use localhost. |

## 3. Run the AWS version

Use the official [SAM macOS guide](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) and [Docker Desktop Mac guide](https://docs.docker.com/desktop/setup/install/mac-install/). Choose Apple silicon. Review Docker’s terms personally and wait for the engine to start.

In Terminal 1, from the project folder, run

```sh
sam --version
docker info --format '{{.ServerVersion}}'
export PATH="$HOME/.docker/bin:$PATH"
export DOCKER_HOST="$(docker context inspect --format '{{.Endpoints.docker.Host}}')"
sam local start-api --template template.yaml --warm-containers EAGER --port 3000
```

The two exports apply only to this terminal. On this Mac, Docker Desktop uses a socket under ~/.docker/run. Without DOCKER_HOST, SAM reported a missing container runtime even though docker info worked. Use the local Docker Desktop context for this exercise.

The first run may download a runtime image. EAGER starts the container up front and keeps it available across requests. The local database lives in that container’s /tmp directory. A restart can clear it. The Python server on port 8000 has its own database.

In Terminal 2, from the same folder, run

```sh
python3 smoke.py
```

Look for PASS. A 401, 403 and 409 in the log are expected during the permission and duplicate checks. The smoke test creates a completed scarf, so start with a fresh container for [the recording](DEMO.md). Open [the SAM site](http://127.0.0.1:3000/) and repeat the two-account flow. Show the SAM terminal logging the update. Keep credentials and personal details off camera. Stop the server with Control-C.

A successful local run demonstrates API Gateway and Lambda emulation. DynamoDB conditional writes have a mock test. Verifying real AWS permissions, persistence and billing would require a separate approved cloud exercise.
