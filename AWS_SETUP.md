# AWS setup and approval gates

Stage 4 is local source only. No account login, IAM change, CDK bootstrap, cloud sandbox, hosting or cloud tests are required to run the mock.

## Local checks

Use Node 24 and npm 11 on the development Mac. The Lambda target is Node 22. Use `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run check:lambda`, `npm run test:e2e` and `npm run build`. The backend tests transform the schema locally and mock DynamoDB. The Lambda bundle is written under ignored .amplify/local. The browser tests use Google Chrome and IndexedDB. An AWS-mode frontend compile can be tested offline with `VITE_WISHMAS_ADAPTER=aws npx vite build --outDir .amplify/local/aws-build`. It cannot sign in without real outputs.

The [official AWS CLI v2 installer](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) was installed for the current user. Run `~/.local/bin/aws --version`. To use the shorter commands below in one Terminal session, run `export PATH="$HOME/.local/bin:$PATH"`. SAM CLI is a different tool for the preserved Python fallback.

## Stage 5 requires fresh approval

1. Verify your actual account plan, credit expiration and service eligibility in Billing. Keep the root account secured with MFA and out of development. Prefer an isolated development account and Mumbai (ap-south-1) after checking regional support.
2. Review [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) and create spending notifications only when authorized. Use a $10 development target and alerts at $1, $3, $5, $8 and $10. Include gross spend before credits where appropriate. Alerts are delayed and are not a spending cap.
3. Arrange [IAM Identity Center developer access](https://docs.amplify.aws/react/start/account-setup/). Review the broad AmplifyBackendDeployFullAccess permissions with the administrator. Separate deploy privileges from the Lambda execution role. Never share keys or codes in chat.
4. After approval use `aws configure sso --profile wishmas-dev`, `aws sso login --profile wishmas-dev` and privately verify the expected identity with `aws sts get-caller-identity --profile wishmas-dev`. The SSO region may differ from the workload region. Verify profile and region before every command.
5. Review the CDK bootstrap and [Amplify sandbox](https://docs.amplify.aws/react/deploy-and-host/sandbox-environments/setup/) resources and projected cost. Sandbox creation is a real deployment. Only after authorization run `AWS_REGION=ap-south-1 npx ampx sandbox --profile wishmas-dev --identifier wishmas`. Review generated amplify_outputs.json locally. Never commit it.
6. Start Vite with `VITE_WISHMAS_ADAPTER=aws npm run dev`. No mock fallback is used. Use controlled email inboxes and separate browser profiles for Cognito verification, recovery and sender/recipient tests. Never migrate local accounts or photos. Check unauthorized calls, simultaneous writes, address revocation, scheduled expiry, object cleanup and guest access against the live development stack. All delivery data must remain fictional.

## Costs and cleanup

Review [AWS pricing](https://calculator.aws/) before approval. Include AppSync operations and polling, Cognito active users and email limits, Lambda invocations and duration, EventBridge, DynamoDB transactions and indexes, S3 objects and transfer, CloudWatch logs, deployment artifacts, build minutes and hosting bandwidth. Small demo traffic is assumed. The $100 stated credit balance is unverified. No fixed bill is guaranteed.

Closing the sandbox watcher leaves infrastructure running. When authorized, run `AWS_REGION=ap-south-1 npx ampx sandbox delete --profile wishmas-dev --identifier wishmas`. Inspect CloudFormation, retained DynamoDB tables, buckets and versions, logs, bootstrap assets and Billing afterwards. Remove only project-owned resources with authorization. Sign out with `aws sso logout` when appropriate.

## Stage 6 requires separate approval

Review the public safety and moderation plan first. For Amplify Hosting connect the approved branch, select the reviewed backend environment, install with npm ci, generate its matching frontend outputs, set VITE_WISHMAS_ADAPTER to aws, build with npm run build, serve dist and configure SPA rewrites. Repeat tests against the hosted origin. Hosting and backend cleanup are separate. Do not publish this prototype with real address entry or payments enabled.

