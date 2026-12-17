# Wishmas

## Functional React application · Phase 3

Use Node 24 and npm. Run `npm ci` on a fresh checkout and `npm run dev`, then open [Wishmas](http://127.0.0.1:5173/). The React app runs independently of the preserved Python and SAM prototype. See [the AWS integration plan](docs/AMPLIFY-PLAN.md) before any cloud work.

### Try a three-person demonstration

1. In a new regular tab choose Make a wish and register a fictional requester with a unique demo password of at least ten characters. Leave Remember unchecked. Publish a ₹1,400 cycling jacket and a pre-loved boots request. Use an HTTPS product URL and an optional product image under 8 MB. Edit or remove letters from their detail page before they have activity.
2. In a fresh tab in the **same browser profile**, type the same URL. Do not duplicate a signed-in tab. Find the jacket in Explore, select Be my Santa, register another fictional user and confirm ₹1,000. Add an anonymous message. The requester's dashboard and the tree update automatically.
3. In another new tab register a third user and open [Wish Tree](http://127.0.0.1:5173/wish-tree). The ₹400 balance qualifies. Pick the jacket, select Full gift and confirm. Check Completed in Explore. The tree shows up to five open letters with ₹500 or less remaining or at least 75% pledged, smallest balance first.
4. Offer boots from a donor tab. In the original tab, open My Christmas and accept or decline under Received offers. Use a newly created request because fictional seed letters have no signed-in owner. View sent offers, contribution history and saved letters on each donor's dashboard.
5. Sign out via My Christmas. Sign back in to verify history. Profile changes supply defaults for future letters. Existing published letters keep their original names and cities.

Browser storage is the entire mock backend. A private window, another browser or a different port has a separate board. Sessions persist across refreshes for eight hours. Remember lets new tabs reuse an account until expiry or sign-out. Only use fictional test data. The mock uses salted PBKDF2 password digests, but a person with access to the browser can inspect or modify all local data. Never reuse a real password. There is no email verification, real payment or delivery. IndexedDB serializes updates and BroadcastChannel refreshes other tabs. The demo stores the complete board in one record, including compact JPEGs. It is for small local tests.

For a fresh isolated run use a separate browser profile. Clearing site data permanently removes the local demo accounts and board.

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` (requires Google Chrome), and `npm run build`. The new build writes to root dist/ and leaves app/dist/ untouched. Use `npm run preview` to serve the build. Fredoka and Caveat are bundled via Fontsource under the SIL Open Font License, with licenses in public/. The Santa art, product images, Nunito and gift icon are copies of the original project assets.

### AWS preparation

On the development Mac, Node 24.13 and npm 11.6 resolved the frontend and an npm dry run of Amplify Gen 2 backend 1.25.1 and backend-cli 1.10.1. This is a dependency check only. Amplify and the AWS CLI are not installed in the project. No AWS authentication or provisioning is needed here. For the later cloud stage, follow [AWS CLI v2 installation](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and [Amplify developer access](https://docs.amplify.aws/react/start/account-setup/). Use a named, non-root profile with temporary credentials. Review permissions, region, costs and cleanup before authorizing any sandbox or deployment.

## Original prototype and verified SAM fallback

Community gifting for cold mornings and Christmas wishes. Someone can request an item with a product link, story and photo. Other visitors can cover part of the cost, finish a wish or offer a pre-loved item.

This is a hackathon demo with fictional examples. No payment, shipping, identity verification or home address collection is implemented. Use fictional public details only. The server keeps your account activity. Saved hearts are per profile on this browser. The private static preview uses two simulated profiles and browser storage. Run the Python version for password-based accounts.

## Run the full demo on your Mac

From the extracted Wishmas folder in Terminal, run

```sh
python3 -m unittest -v
python3 run.py
```

Open [Wishmas on port 8000](http://127.0.0.1:8000/) in a regular window and a private window. Choose Sign in, then Create an account. Use separate fictional usernames in each window and passwords unique to this demo. Post in the first window and refresh the second. A requester cannot fund their own wish. Pledge in the second window, refresh the first and open My activity. Finish the balance and select See your ornament. A matched pre-loved offer also lights the tree. The two illustrated sample stories are excluded from the count. Sign out from My activity. Python 3.10+ is recommended. No npm install or credentials are needed. Stop with Control-C. The shared SQLite file is demo.sqlite. To start a fresh demo, stop the server and move that file outside the project. Use a fresh browser profile for a clean personal history.

## Record the AWS version

For a step-by-step walkthrough of a pledge, the SAM configuration and the local test, see [Wishmas on AWS SAM](AWS-LOCAL.md).

The [event brief](https://www.wemakedevs.org/aws/winter) lists AWS SAM CLI as an eligible open-source tool. Show the actual AWS SAM terminal and a successful update in your video. Using the plain Python server or private preview alone does not demonstrate AWS.

1. Install [AWS SAM CLI for macOS](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) for Apple silicon. Start Docker Desktop. The template targets arm64 for an M-series Mac.
2. In the extracted project directory, run the following commands. The first run may download the Python Lambda runtime image.

```sh
sam --version
docker info
export PATH="$HOME/.docker/bin:$PATH"
export DOCKER_HOST="$(docker context inspect --format '{{.Endpoints.docker.Host}}')"
sam local start-api --template template.yaml --warm-containers EAGER --port 3000
```

3. Open [the SAM app](http://127.0.0.1:3000/). In a second terminal in the same directory, run the check below. It creates two test accounts, posts a fictional scarf, checks permission errors, covers the price, rejects duplicate funding and signs out. Restart the SAM container before recording if you want to clear these temporary accounts and the scarf.

```sh
python3 smoke.py
```

4. Record a new wish in the browser. Briefly show the template, the running SAM routes and the terminal entry for the pledge. The local Lambda handler uses temporary SQLite inside its warm container. It may reset when the container restarts. Keep the server running during filming. See [SAM local start-api](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-local-start-api.html).

Verified locally on Apple silicon with SAM CLI 1.175.0 and Docker 29.10.2. The smoke test passed. Chrome also verified a new ₹1,400 jacket funded by two donors (₹500 and ₹900), a pre-loved boots match, both ornaments and sign-out. This used local Lambda and API Gateway emulation with SQLite. No AWS resources were deployed.

## How the code fits together

| File | Purpose |
| --- | --- |
| app/dist/index.html and style.css | Responsive layout, animated lights, snow, controls and cards |
| app/dist/app.js | Posting, search, filtering, saving, pledging and offers |
| app/dist/tree.js | Clickable ornaments, sample stories and completed wish links |
| app/dist/seed.json | Six fictional wishes |
| app/dist/config.js | Standalone preview defaults to browser storage. The Python handler overrides this route to enable the shared API. |
| app/wish.py | HTTP API v2 handler, validation, conditional updates and static assets |
| run.py | Local HTTP adapter for the same handler |
| template.yaml | AWS SAM definition for API Gateway HTTP API, Lambda and DynamoDB |
| test_wish.py | Local handler tests, including a simulated DynamoDB conflict |
| smoke.py | Exercises a running local API |

GET /api/wishes reads the board plus personal activity when signed in. POST /api/wishes accepts register, login, logout, create, pledge or offer. The server stores a salted PBKDF2 hash for each demo password. A random bearer token stays in browser session storage. The server stores its hash, expires it after eight hours and invalidates it at sign-out. The server calculates the balance using whole rupees. Each successful update increments the version. If two requests read the same version, at most one conditional write succeeds. The other gets HTTP 409 and must refresh. Seed wishes are saved on their first change.

Keep this prototype local. It reads the full board and stores compact JPEGs with the wishes. The AWS template includes a DynamoDB adapter, tested with a mock only. Public deployment would open registration and incur possible costs. Before a public launch consider Cognito for managed sign-in and recovery, server-side rate limits, abuse reporting, pagination, S3 for media, verified payment processing, cost controls and a private delivery workflow.

## Continue in Codex

Open this extracted folder in Codex. A useful first prompt is “Read AGENTS.md, README.md and app/wish.py. Run the unit tests, start the SAM local API, run smoke.py, and explain the two-donor race in this code. Keep the changes local.”

Keep the existing Git history and preserve genuine timestamps. Keep secrets, personal information and databases out of Git. Refer to [the official rules](https://www.wemakedevs.org/aws/rules) before submitting.

## Credits

- Shubham Kole supplied the idea, user flows and design direction. [Kidology](https://www.hellokidology.in/) inspired the seasonal visual treatment. No Kidology files are bundled.
- ChatGPT and OpenAI Codex assisted with planning, implementation, documentation and tests. OpenAI image generation produced the Santa illustration and fictional product images.
- Nunito by The Nunito Project Authors, SIL Open Font License 1.1. See app/dist/OFL.txt.
- AWS SAM CLI and Docker are separate local tools. The optional cloud adapter imports the AWS SDK for Python (Boto3) from Lambda. No vendor SDK source is bundled.
