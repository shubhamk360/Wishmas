# Wishmas project context for Codex

## Stage 5B.5 Sydney sandbox blocked

The Sydney sandbox is live with a working guest catalogue and a local-only DynamoDB rate limiter fix. All three deployment attempts have been used. Further updates or deletion require approval. Use local React and the separate SAM fallback. See docs/STAGE-5B.md.

The active product is the strict TypeScript React/Vite app under src/. Direct physical gifts and pre-loved items come first. Simulated group pledges are secondary. Never process payments, place orders or collect actual addresses. The only permissible delivery sites are the built-in fictional choices. Preserve the original art, typography, responsive navigation and reduced-motion support.

Read README.md, ARCHITECTURE.md, DEMO.md and AWS_SETUP.md. Keep domain rules shared by the mock and Amplify adapters. Use whole-rupee inputs and integer paise. Preserve version and idempotency checks, explicit per-offer consent, 24-hour reservation expiry, grant isolation and recipient-only receipt confirmation. The tree selects at most five available physical or eligible group letters. Never count seed gifts or simulated pledges as physical impact.

Run npm run typecheck, npm run lint, npm test, npm run check:lambda, npm run test:e2e and npm run build. Test multiple accounts with independent tabs on the same origin for mock mode. Never reset user data while testing. Preserve meaningful Git history and tool credits.

Follow docs/STAGE-5B.md for AWS Projects in Sydney. The scoped CDKToolkit v34 stack and five policies are live. Reuse the stack. Further cloud changes need separate approval. See docs/BOOTSTRAP.md. No IAM or billing changes, advanced features, upgrade, bootstrap or sandbox creation. Stage 6 requires separate hosting and deployment approval. Never use root credentials or commit environment files, tokens or outputs. Do not represent local AWS tests as deployed verification.

## Historical Python and AWS SAM fallback only

The following original guidance applies to the independent fallback. Leave app/, run.py, smoke.py and template.yaml intact. Its completed tree and contribution-first behavior are historical.

Shubham Kole is building a December 17–20, 2026 Winter Hacks entry. The goal is for a student cycling to early classes to request a warm jacket that several people can fund together. A person with spare winter boots can give the actual pair instead. Keep these two flows easy to demonstrate in under three minutes.

## First session on the Mac

- Read README.md, DEMO.md and the [event brief](https://www.wemakedevs.org/aws/winter). Explain each major step in plain language for a developer learning AWS.
- Run python3 -m unittest -v. Start python3 run.py and test registration, sign-in, a new wish, a partial pledge from a different account, a completed pledge, the Wish Tree and sign-out. Use throwaway demo accounts. Browser sign-in differs from the static preview.
- Check sam --version and docker info. The intended machine is an Apple silicon Mac. If either tool is missing, follow official installation instructions and guide the user through any Mac prompts.
- For AWS, first use sam local start-api --template template.yaml --warm-containers EAGER --port 3000. Run python3 smoke.py in a second terminal. Debug errors in the project, show evidence, and report exactly what ran. Test the browser too. Keep AWS credentials private. No deployment or real payments are required for this local demo.
- Keep a genuine Git history. Disclose Codex, ChatGPT, image generation and any other tools used in the write-up. The demo should show AWS in use. Do not claim a live cloud deployment unless verified.

## Existing design and invariants

The Christmas storefront at hellokidology.in inspired the red background, lights, round typography and cheerful storybook feel. Keep the original Santa illustration, playful interactions and reduced-motion behavior. Check narrow screens.

Use app/dist for the client and app/wish.py for the API. Keep the navigation open to guests. Check permissions server-side for each change. Never include passwords, session records, account identifiers or other donors’ private activity in public data. Display a first name and city only. Never collect a street address in this prototype.

Amounts are whole rupees. A donor can cover up to the current balance. Preserve the version checks on concurrent updates. Prevent self-gifting. The tree shows one ornament per fully pledged wish or matched offer. The two sample stories are excluded from counts. Hero images, typography, data and tests are already bundled. Avoid rewriting the stack during the event unless Shubham asks.
