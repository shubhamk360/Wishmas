# Wishmas

**Everyone deserves a Santa. Anyone can be one.**

Write a Christmas letter for a specific gift, offer a new product or pass on a pre-loved item. The recipient approves a Santa and confirms receipt. Group gifting is an optional simulation. All prices, orders, tracking, locations and deliveries in this demonstration are fictional. Never enter private details or make a purchase.

## Run the React application

Use Node 24 and npm 11. From the repository root run `npm ci` then `npm run dev`. Open [Wishmas](http://127.0.0.1:5173/). The default adapter is mock. For the guided journey see [DEMO.md](DEMO.md).

- The React 19 application uses Vite, strict TypeScript, Tailwind, React Router, Motion, Lucide, React Hook Form and Zod. The illustrations, Fredoka, Nunito, Caveat and reduced-motion controls are preserved.
- Open separate fresh tabs on the same origin and browser profile. Use the development-only Rahul and Priya shortcuts at /login?tools=1 or register fictional users with unique demo passwords. Leave Remember unchecked when using separate accounts. IndexedDB holds the shared board and BroadcastChannel refreshes other tabs. This is browser-local simulation and anyone controlling the browser can inspect the records.
- Create a letter using a full supported retailer link or skip it for group-only or pre-loved requests. Product identification works without fetching external pages. Enter all unverified details manually. Sample products are illustrative and may have no retailer link.
- My Christmas contains offers, deliveries, contributions, saved letters, postcards and the fictional address book. The development-only reset button at /dashboard?tools=1 erases **all local demo accounts and records for this origin** after confirmation. Existing Phase 3 accounts are retained on upgrade. Previously matched items remain historical records.
- Explore is public. Up to six available letters appear on Home. The Wish Tree rotates physical gifts with eligible group wishes. Surprise Me uses a shopping budget. Community counts exclude sample letters and simulated pledges.

## AWS readiness

Review the [Stage 5A security report and feature matrix](docs/STAGE-5A.md), [Sydney cost worksheet](docs/SYDNEY-COSTS.md) and [Stage 5B execution and cleanup plan](docs/STAGE-5B.md). Use the existing AWS Projects identity in Sydney. The [Sydney CDK bootstrap](docs/BOOTSTRAP.md) is live. Application deployment remains pending approval.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run check:lambda`, `npm run test:e2e` and `npm run build`. Playwright requires Chrome. It captures desktop and narrow screenshots in test-results. Root dist is separate from app/dist.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the state machine and data boundaries and [AWS_SETUP.md](AWS_SETUP.md) for Stage 5A local checks and approval gates. The application still runs locally. Only the CDK foundation has been provisioned. The API and delivery controls are intended for a small, fictional hackathon demonstration. Do not enable real residential data, payments or private address exchange with minors.

## Credits

ChatGPT and OpenAI Codex assisted with design, implementation, testing and documentation. OpenAI image generation supplied the original Santa and product art. The [Kidology storefront](https://www.hellokidology.in/) inspired the festive aesthetic. Fredoka and Caveat are bundled via Fontsource under the SIL Open Font License. See public/ for licenses and the original credits below.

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
