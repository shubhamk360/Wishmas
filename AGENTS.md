# Wishmas project context for Codex

## Approved migration through Phase 3

The functional React application lives in src/ with Vite, strict TypeScript, Tailwind and npm. Run npm ci, npm run dev, npm run lint, npm run typecheck, npm test, npm run test:e2e (Chrome) and npm run build. Keep the original app/, Python scripts and SAM template unchanged as an independently runnable fallback until replacement flows are verified. The older stack and completed-tree instructions below describe that fallback only.

The new P0 Wish Tree features up to five open monetary wishes with a positive balance of at most ₹500 OR at least 75% funding, ordered by remaining amount. Never pad the list. Completed and matched stories belong in a separate collection. The homepage features at most six letters from the shared local board. Keep the mock adapter behind src/services/contracts.ts. For multi-user tests use independent tabs on the same origin and leave Remember unchecked. Store integer paise and keep whole-rupee inputs.

The React features use a local mock. See docs/AMPLIFY-PLAN.md for the proposed Amplify Gen 2 replacement. Stop before cloud provisioning. Do not provision AWS resources, run ampx sandbox, bootstrap an AWS environment or deploy without separate cost review and explicit approval. Use temporary non-root credentials. Defer night mode, advanced notifications, image processing, profile management and analytics.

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
