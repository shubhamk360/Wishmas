# AWS setup and approval gates

Stage 5A is local verification only. No account login, IAM change, CDK bootstrap, cloud sandbox, hosting or cloud tests are required to run the mock.

## Local checks

Use Node 24 and npm 11 on the development Mac. The Lambda target is Node 22. Use `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run check:lambda`, `npm run test:e2e` and `npm run build`. The backend tests transform the schema locally and mock DynamoDB. The Lambda bundle is written under ignored .amplify/local. The browser tests use Google Chrome and IndexedDB. An AWS-mode frontend compile can be tested offline with `VITE_WISHMAS_ADAPTER=aws npx vite build --outDir .amplify/local/aws-build`. It cannot sign in without real outputs.

The [official AWS CLI v2 installer](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) was installed for the current user. Run `~/.local/bin/aws --version`. To use the shorter commands below in one Terminal session, run `export PATH="$HOME/.local/bin:$PATH"`. SAM CLI is a different tool for the preserved Python fallback.

## Stage 5B uses the existing AWS project

Read the [readiness report and feature matrix](docs/STAGE-5A.md) and [Sydney cost worksheet](docs/SYDNEY-COSTS.md). The earlier Mumbai assumptions are historical. Use browser login for the existing project and the Sydney wishmas-dev profile. Skip IAM user creation and SSO setup. The approved bootstrap is complete. Further cloud changes require separate approval.

The [scoped bootstrap package](docs/BOOTSTRAP.md) was applied in Sydney and verified at version 34. Do not use automatic bootstrap. The [Stage 5B runbook](docs/STAGE-5B.md) covers private identity checks, $1, $5 and $10 spending checkpoints, permission review, conditional bootstrap, one short-lived sandbox, verification and cleanup. Budget alerts can arrive late. Exiting a sandbox process leaves resources running. Confirm teardown approval before provisioning.

## Stage 6 requires separate approval

Review the public safety and moderation plan first. For Amplify Hosting connect the approved branch, select the reviewed backend environment, install with npm ci, generate its matching frontend outputs, set VITE_WISHMAS_ADAPTER to aws, build with npm run build, serve dist and configure SPA rewrites. Repeat tests against the hosted origin. Hosting and backend cleanup are separate. Do not publish this prototype with real address entry or payments enabled.

