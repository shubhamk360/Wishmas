# Wishmas on AWS SAM

This independent Python application serves the original Wishmas storefront and API. Try creating a wish, pledging part of the price from another account, completing it or offering a pre-loved item. Payments are simulated. Use fictional profiles only.

The [React application](../README.md) has its own backend and data. The SAM prototype does not share accounts, wishes or delivery workflows with it.

## Run with Docker and SAM CLI

Install [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), Docker and Python 3. The template targets the Python 3.12 ARM64 Lambda runtime. Start Docker and run these commands from the repository root.

```sh
cd sam
sam local start-api --template template.yaml --warm-containers EAGER --port 3000
```

Open [the local storefront](http://127.0.0.1:3000/). The first start may download a Lambda runtime image. The warm container shares a temporary SQLite database across requests. Restarting the container can clear it.

In another terminal, from the repository root, run the API smoke test.

```sh
cd sam
python3 smoke.py
```

Expect a PASS message. The test creates two throwaway accounts and a scarf request. It checks private history, rejects self-gifting and a duplicate pledge, and verifies sign-out.

## Run without Docker

From the repository root, run the unit tests and start the standalone server. Both use the Python standard library.

```sh
cd sam
python3 -m unittest -v
python3 run.py
```

Open [the Python storefront](http://127.0.0.1:8000/). Run `python3 smoke.py 8000` from a second terminal in `sam/`. This server uses a separate local `demo.sqlite` file.

## Request path

- [template.yaml](template.yaml) maps the HTTP API to `wish.handler` with `app/` as the function package.
- [app/wish.py](app/wish.py) serves [the bundled client](app/dist/index.html) and reads the fictional [seed wishes](app/dist/seed.json). Keep this directory intact. It contains required assets, including the [font licence](app/dist/OFL.txt).
- `GET /api/wishes` reads the board. `POST /api/wishes` handles accounts, wishes, pledges and offers. A version check prevents conflicting updates from both succeeding.
- The template also defines an on-demand DynamoDB table for a cloud deployment. Local SAM uses SQLite. The DynamoDB adapter has mock test coverage. The public Wishmas site uses the separate Amplify backend.

See the [project credits](../README.md#credits) for artwork, fonts and AI assistance.
