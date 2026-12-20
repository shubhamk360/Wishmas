# Stage 5B runbook · awaiting approval

**Do not execute the cloud steps during Stage 5A.** Nothing here authorizes infrastructure, permission changes, spending, a public URL or deletion. Agree on the isolated account, exact actions, maximum rehearsal duration, expected charges and eventual teardown before beginning. [Regional cost worksheet](MUMBAI-COSTS.md) · [Audit and matrix](STAGE-5A.md).

## 1. Temporary developer access

Ask your AWS administrator for an IAM Identity Center account assignment, its access portal start URL, the Identity Center region and the intended development role. The SSO directory region may differ from Mumbai. If no assignment exists, stop and arrange it with the administrator under separate IAM approval. Use MFA. Never use root, share login codes or copy keys into this repository. Developer SSO is separate from the Cognito accounts used in the app.

After approval, open Terminal in the repository root. Leave the same shell open so exported values persist. The first command exposes your per-user CLI for this session. The [SSO wizard](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html) stores a named profile locally. Choose the assigned development account, Mumbai for the default workload region, and JSON as output format.

```sh
export PATH="$HOME/.local/bin:$PATH"
aws --version
aws configure sso --profile wishmas-dev
export AWS_PROFILE=wishmas-dev AWS_REGION=ap-south-1 AWS_DEFAULT_REGION=ap-south-1
aws sso login --profile "$AWS_PROFILE"
```

## 2. Check the target privately

```sh
aws sts get-caller-identity --profile "$AWS_PROFILE" --query Arn --output text
aws configure get region --profile "$AWS_PROFILE"
ACCOUNT=$(aws sts get-caller-identity --profile "$AWS_PROFILE" --query Account --output text)
```

Inspect the role and account **locally only**. Stop on a mismatch, expired session, root identity or unexpected region. Do not post command output. Check plan restrictions, credit balance and expiry in Billing. Verify service availability, email limits and default Cognito tier before inviting anyone.

## 3. Spending alerts before deployment

Use the [AWS Budgets console](https://console.aws.amazon.com/billing/home#/budgets) with an authorized billing role. Choose Create budget → Customize → Cost budget → Monthly recurring, fixed $10 USD. Name it Wishmas-development. Prefer account-wide unblended costs in an isolated account. Exclude credits and refunds so credits do not mask consumption. Add three actual-spend alerts at 10%, 50% and 100% with your private billing email. Save once, verify subscriptions and test receipt where available. Do not enable automatic budget actions. Billing data and notifications can lag.

Alternatively, only with budget approval, use these commands **instead of creating the same budget in the console**. Check whether a matching budget already exists. Do not overwrite one. Enter the email locally in macOS zsh.

```sh
aws budgets describe-budgets --account-id "$ACCOUNT" --region us-east-1 --query 'Budgets[].BudgetName'
read -r 'BILLING_EMAIL?Local billing email: '
ALERTS=$(BILLING_EMAIL="$BILLING_EMAIL" node -e 'console.log(JSON.stringify([1,5,10].map(Threshold=>({Notification:{NotificationType:"ACTUAL",ComparisonOperator:"GREATER_THAN",Threshold,ThresholdType:"ABSOLUTE_VALUE"},Subscribers:[{SubscriptionType:"EMAIL",Address:process.env.BILLING_EMAIL}]}))))')
aws budgets create-budget --account-id "$ACCOUNT" --region us-east-1 \
  --budget '{"BudgetName":"Wishmas-development","BudgetType":"COST","TimeUnit":"MONTHLY","BudgetLimit":{"Amount":"10","Unit":"USD"},"CostTypes":{"IncludeCredit":false,"IncludeRefund":false,"UseBlended":false,"UseAmortized":false}}' \
  --notifications-with-subscribers "$ALERTS"
unset BILLING_EMAIL ALERTS
aws budgets describe-notifications-for-budget --region us-east-1 --account-id "$ACCOUNT" --budget-name Wishmas-development --query 'Notifications[].Threshold'
```

Expect 1, 5 and 10. The CLI configuration alerts when spend exceeds each threshold. At $1 check the services, at $5 stop new experiments and review, and at $10 stop the rehearsal and follow the authorized cleanup plan. Do not depend on alerts to enforce a ceiling. The billing API uses the commercial billing endpoint in us-east-1. Keep application resources in Mumbai.

## 4. Permissions review

- Identity Center should issue a temporary developer role. Review [AmplifyBackendDeployFullAccess](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AmplifyBackendDeployFullAccess.html) with the administrator. It is broad. Limit scope with an isolated account, permissions boundaries and reviewed deployment roles. Do not attach policies in this checklist.
- Separate budget permissions such as budgets:ViewBudget and budgets:ModifyBudget from deployment. The development role needs authorized CloudFormation and Amplify operations, scoped asset access, SSM reads, and permission to assume or pass only approved CDK and service roles. The bootstrap administrator may need IAM, S3, SSM, ECR and CloudFormation provisioning rights. Do not grant those to application users.
- Verify the stack execution role can create the reviewed resources and tags and remove them later. Review CloudFormation outputs, IAM policies and AppSync authorization. End users use Cognito and the guest identity role. Only the application function should manipulate table data and image objects. Do not grant public S3 or DynamoDB access.

## 5. Check the CDK foundation

```sh
aws cloudformation describe-stacks --stack-name CDKToolkit --query 'Stacks[0].StackStatus'
aws ssm get-parameter --name /cdk-bootstrap/hnb659fds/version --query Parameter.Value
```

A compatible successful stack and version mean reuse. A denied request is inconclusive. Ask about a custom bootstrap qualifier before concluding it is absent. If missing or outdated, obtain specific bootstrap approval and review the execution policy and trust configuration first. A default bootstrap can confer broad execution permissions. Have the administrator set the reviewed policy ARN in the shell. The following command is conditional and has **not** been run.

```sh
npx --package=aws-cdk@2 cdk bootstrap "aws://${ACCOUNT:?verify account}/ap-south-1" \
  --profile "$AWS_PROFILE" --cloudformation-execution-policies "${APPROVED_CDK_POLICY_ARN:?review policy first}"
```

Repeat the two checks. The [CDK bootstrap stack](https://docs.aws.amazon.com/cdk/v2/guide/bootstrapping-env.html) can create shared IAM roles, S3 assets, ECR and an SSM parameter. Never delete a shared bootstrap stack during app teardown.

## 6. Create exactly one sandbox

Before running, confirm the clean local revision, time limit and cleanup permission. Check CloudFormation for an existing matching sandbox first. Use the local locked CLI. [Amplify sandbox guide](https://docs.amplify.aws/react/deploy-and-host/sandbox-environments/setup/).

```sh
git status -sb
npm ci
npm run typecheck && npm run lint && npm test && npm run check:lambda
aws cloudformation list-stacks --query "StackSummaries[?contains(StackName, 'wishmas') && StackStatus!='DELETE_COMPLETE'].[StackName,StackStatus]"
npx ampx sandbox --profile "$AWS_PROFILE" --identifier wishmas --once
test -s amplify_outputs.json && git check-ignore amplify_outputs.json
```

Expect one sandbox with nested stacks and an ignored outputs file. The command deploys the backend, incurs usage and exits without watching. Never use another identifier to work around a failure. Record resource names privately before testing. Confirm no public S3 policy, no direct table grants, Cognito Lite, no AppSync field payload logging, on-demand DynamoDB, the expiry rule and expected Lambda retention.

## 7. Connect React locally

Stop the local Vite terminal with Control-C if port 5173 is already occupied. Start from the repository root.

```sh
VITE_WISHMAS_ADAPTER=aws npm run dev
```

Open http://127.0.0.1:5173/. Expect an empty AWS catalogue and no development account shortcuts. No hosting is required. If configuration fails, verify outputs match the sandbox and restart Vite. Never inject an AWS secret through VITE variables.

## 8–13. Live acceptance tests

Use adult testers, fictional profiles and approved test email inboxes. Never enter physical delivery information. Use separate browser **profiles** for requester A, Santa B and unrelated C. Separate tabs can share Cognito sessions. The automated local tests use mock mode and do not prove live behavior.

1. Register A and B, confirm email codes, log out, log in, refresh, reset a password and verify protection of dashboard routes. Confirm guest browsing and the failure of private guest requests. Check the [default 50 daily emails](https://docs.aws.amazon.com/cognito/latest/developerguide/quotas.html) before creating more accounts.
2. Have A publish a wish with a supported product URL and fictional story. Refresh, reopen from B and restart Vite to confirm persistence. Edit an untouched letter. Confirm B cannot edit it using a controlled authorization test.
3. Upload one small product photograph and one private pre-loved photo. Check an invalid upload fails, direct unsigned S3 access is denied, private images are absent from public queries, and signed URLs expire. Never save URLs or tokens in test artifacts.
4. Have B and C offer the same gift. Before consent check that neither sees the location. Accept B from A and check C is declined. Verify C cannot read the grant, order or confirm delivery. Repeat with a cancellation, edited address and simultaneous accept decisions. Verify old snapshots never change and blocked actors lose access.
5. B views the approved fictional details, simulates ordering then shipping. Verify grant removal at ordering. A confirms receipt and sends a private postcard. Repeat for a pre-loved gift skipping ordering. Exercise the group-only route, duplicate retries and a competing pledge. Check all public counters and notifications for privacy.
6. At the beginning of the 48-hour rehearsal reserve a separate uncommitted gift. After 23 hours check the reminder. At 24 hours verify the server refuses disclosure and ordering immediately. Allow the following 15-minute rule interval and propagation time for stored expiry, notifications and reopening. Confirm an already ordered gift remains reserved. Do not edit clocks, disable auth or alter the actual deadline.

## 14. Rollback and cleanup

Stop Vite, remove the local AWS-mode selection and restart with `VITE_WISHMAS_ADAPTER=mock npm run dev` if needed. This does **not** stop AWS charges. On a failed deployment inspect CloudFormation events privately and wait for rollback. Do not repeat a failed deployment blindly. Obtain cleanup approval covering the exact sandbox and any retained data before deletion.

```sh
aws sts get-caller-identity --profile "$AWS_PROFILE" --query Arn --output text
aws cloudformation list-stacks --query "StackSummaries[?contains(StackName, 'wishmas') && StackStatus!='DELETE_COMPLETE'].[StackName,StackStatus]"
npx ampx sandbox delete --profile "$AWS_PROFILE" --identifier wishmas
aws cloudformation list-stacks --query "StackSummaries[?contains(StackName, 'wishmas') && StackStatus!='DELETE_COMPLETE'].[StackName,StackStatus]"
aws dynamodb list-tables --query "TableNames[?contains(@,'wishmas')]"
aws s3api list-buckets --query "Buckets[?contains(Name,'wishmas')].Name"
aws logs describe-log-groups --log-group-name-prefix /aws/lambda/ --query "logGroups[?contains(logGroupName,'wishmas')].logGroupName"
aws events list-rules --query "Rules[?contains(Name,'wishmas')].Name"
```

Review the deletion prompt. Compare the actual inventory captured before teardown with CloudFormation, including nested stacks and names without the project prefix. Check retained table data and backups, object versions and delete markers, log groups, alarms, Cognito pools, IAM roles, CDK assets and bootstrap resources. Handle any deletion failure or retained object separately with authorization. Keep alerts through billing reconciliation. Check Billing by service the following day and after billing data settles. No Amplify Hosting app is needed for Stage 5B. Public deployment remains separately gated.
