# Wishmas • Everyone deserves a Santa. Anyone can be one.

**A Christmas gift exchange where a wish starts with a letter and ends with a thank-you postcard.**

[**Open Wishmas live**](https://wishmas.amplify.app/) · [Try it locally](#run-wishmas) · [Submission](SUBMISSION.md) · [Video script](DEMO-SCRIPT.md) · [Architecture](ARCHITECTURE.md)

![Wishmas homepage with Santa and the Christmas countdown](docs/screenshots/hero.png)

## Why a jacket?

A student cycling to class at sunrise could use a warm jacket. Asking a stranger for help can feel awkward. On the other side of town, someone might have a perfectly good jacket sitting in a cupboard. Wishmas gives them a way to meet around one specific need, with the recipient in control.

The idea borrows the delight of writing to Santa. The illustrated [Kidology storefront](https://www.hellokidology.in/) inspired the lights, typography and toy-shop colours.

## From letter to doorstep

1. **Write a wish.** Add a story, photo and preferences. Paste a supported retailer link for a new item or welcome a pre-loved one. Enter details manually without scraping the retailer.
2. **Find a letter.** Search by city, category or budget, try Surprise Me or choose one of up to five ornaments on the Wish Tree.
3. **Gift This.** Offer the item, optionally as Secret Santa. The recipient picks one offer and explicitly approves a fictional delivery location. An accepted offer starts a 24-hour reservation.
4. **Close the loop.** Record order and shipping updates manually. After receipt, write a private postcard for the giver to unseal.

| Pick an ornament | Open a thank-you letter |
| --- | --- |
| ![Wish Tree with a jacket preview](docs/screenshots/tree.png) | ![Opened postcard after delivery](docs/screenshots/thank-you.png) |

Screenshots come from the local React application in Chrome with fictional test data. Group pledges simulate shared progress in integer paise. No money changes hands. There is no checkout or courier integration.

## Run Wishmas

Use Node.js 24 and npm 11. The default experience needs no AWS account.

```sh
git clone https://github.com/shubhamk360/Wishmas.git
cd Wishmas
npm ci
npm run dev
```

Open [localhost](http://127.0.0.1:5173/). In **two fresh tabs of the same browser profile**, visit [/login?tools=1](http://127.0.0.1:5173/login?tools=1). Choose Rahul in one and Priya in the other. Priya can offer Rahul the sample jacket. Switch to Rahul’s dashboard to accept, then return to Priya to see the reservation. [Full walkthrough](DEMO.md).

Local accounts share IndexedDB on that origin. Development shortcuts are local only. Anyone controlling the browser can inspect local records. Use fictional details and throwaway passwords.

## How it works

React 19, strict TypeScript, Vite, Tailwind CSS, React Router, Motion, Lucide, React Hook Form and Zod power the client. The same gifting rules run in the browser adapter and the TypeScript Lambda.

```mermaid
flowchart TD
  UI[React storefront] --> A{Data adapter}
  A -->|Local| IDB[IndexedDB and BroadcastChannel]
  A -->|AWS sign-in| C[Cognito]
  A -->|AWS queries and actions| G[AppSync GraphQL]
  C -->|Identity| G
  G --> L[Lambda gifting rules]
  E[EventBridge expiry checks] --> L
  L --> D[DynamoDB conditional writes]
  L --> S[S3 gift photos]
```

**AWS status.** Amplify hosts the [public site](https://wishmas.amplify.app/). The Gen 2 backend is deployed in Sydney. Two separate Chrome sessions verified Cognito sign-up and login, a wish and S3 photo across reloads, approval and restricted delivery access, shipment, receipt and a private thank-you card. Test accounts were confirmed administratively. Email-code delivery remains unverified.

The public build uses AWS data. The local walkthrough uses a separate seeded IndexedDB board. The original video shows that earlier local version and the deployment obstacle resolved since recording. Treat the hosted site as a hackathon sandbox. Use fictional details only.

Amplify Gen 2 defines the backend in [amplify/](amplify/). Cognito manages accounts and guest identities. AppSync routes requests to Lambda. DynamoDB stores the board and private activity. S3 serves photos through expiring links. EventBridge checks for expired reservations. CloudFormation manages the stacks.

For an existing authorized sandbox, keep its generated `amplify_outputs.json` in the repository root locally and run `VITE_WISHMAS_ADAPTER=aws npm run dev -- --port 5174`. Missing configuration fails closed. See [deployment and cleanup](docs/STAGE-5B.md), [restricted bootstrap](docs/BOOTSTRAP.md) and [Sydney costs](docs/SYDNEY-COSTS.md). Provisioning can incur charges.

**Separate fallback.** [AWS SAM CLI and Docker](AWS-LOCAL.md) emulate the original Python Lambda and API locally with SQLite. Run `python3 run.py` for the standalone original. Its static client lives in `app/dist`. Neither fallback powers the React dashboard.

## Trust, trade-offs and next steps

- **Two Santas, one gift.** Conditional writes protect the reservation when two decisions arrive together. Only the requester can approve. The giver cannot approve their own offer.
- **Consent can change.** Private details stay out of the public catalogue. The server checks the active grant on each reveal. Revocation cannot erase a copy someone already saw.
- **Fictional delivery only.** Use adult guardians for children. Never submit real contact details, real orders or identifying photos. Free-text filters cannot replace moderation.
- **Next steps.** Test at higher concurrency, add human moderation and investigate pickup points before considering real deliveries. The [security review](docs/STAGE-5A.md) records the pre-deployment assessment.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run check:lambda
npm run test:e2e  # requires Chrome
npm run build
python3 -m unittest -v
```

Vitest, React Testing Library and Playwright cover funding, authorization, gifting, consent, browser journeys and responsive layouts.

## Credits

**Shubham Kole** · [AWS Winter Hacks 2026 by WeMakeDevs](https://www.wemakedevs.org/aws/winter)

ChatGPT and OpenAI Codex assisted with planning, code, testing and writing. OpenAI image generation supplied Santa and fictional product art. Fredoka, Caveat and Nunito are distributed under the SIL Open Font License. See [public](public/) and [the original font licence](app/dist/OFL.txt).
