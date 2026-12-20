# Stage 5B · AWS Projects in Sydney

**5B.3 read-only verification complete. Deployment awaits approval.** No new project, team invitation, IAM change, Organizations setup, account upgrade, advanced features, budget, bootstrap, deployment or deletion is authorized. [Sydney estimate](SYDNEY-COSTS.md) · [Historical readiness audit](STAGE-5A.md).

## 1. Use the existing project identity

1. Open [AWS Settings](https://settings.aws.com) with your usual sign-in. Choose Projects → New Project → Overview → Additional Info. Confirm Sydney (ap-southeast-2) and privately note the project account ID. [Project Regions](https://docs.aws.amazon.com/accounts/latest/reference/project-regions.html) are assigned by AWS. Mumbai does not apply here.
2. Secure the existing login. For a Builder ID with password, use [your profile](https://profile.aws.amazon.com) → Security → Register device and follow the [MFA instructions](https://docs.aws.amazon.com/signin/latest/userguide/mfa-builder-id.html). For external sign-in secure the provider account with MFA. Keep codes and QR images private.
3. In Terminal in the repository, use the per-user CLI. The region command affects only this named local profile. If already signed in, skip login and proceed to step 2.

```sh
export PATH="$HOME/.local/bin:$PATH"
export AWS_PROFILE=wishmas-dev AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2
aws configure set region ap-southeast-2 --profile wishmas-dev
aws login --profile wishmas-dev --region ap-southeast-2
```

4. Choose Continue to sign in if prompted. Use the same login, select **New Project** from AWS sign-ins and approve only the request you initiated. Return to Terminal. If the request expires, rerun the login command. Do not use signup, configure sso, permanent keys or an IAM console user. [Existing project login](https://docs.aws.amazon.com/accounts/latest/reference/sign-in-new.html) uses [temporary credentials](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html). Keep the local cache private. Do not put credentials in Vite, .env files, Git, screenshots or chat.

## 2. Verify the target privately

```sh
aws configure get region --profile wishmas-dev
aws sts get-caller-identity --profile wishmas-dev --query Account --output text
```

Compare locally with Additional Info. Stop on any mismatch or expired session. The CLI setting does not establish the identity. A successful STS response proves authentication only. Check existing apps and stacks in Sydney. Keep names private.

```sh
aws amplify list-apps --query 'length(apps)'
aws cloudformation list-stacks --query "StackSummaries[?StackStatus!='DELETE_COMPLETE'].[StackName,StackStatus]"
aws cloudformation describe-stacks --stack-name CDKToolkit --query 'Stacks[0].StackStatus'
aws ssm get-parameter --name /cdk-bootstrap/hnb659fds/version --query Parameter.Value
```

A missing stack and missing parameter suggest no standard bootstrap. Access denied is inconclusive. Check for custom qualifiers. An Amplify Hosting app is separate from a sandbox stack. Do not run a write to probe permissions.

## 3. Check credits

In AWS Settings → Billing, check remaining credits and expiry before and after the rehearsal. Review usage at $1, pause experiments at $5, stop at $10 and pursue approved cleanup. Billing can lag. Use manual checks if no alerts are available. No change to the plan or billing configuration is needed. [Plan restrictions](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html).

## 4. Project permissions and compatibility

The [project access model](https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html) gives members broad project administration. Login is not a read-only credential. Restrict actions to the checks above. Do not attach AdministratorAccess, SignInLocalDevelopmentAccess or AmplifyBackendDeployFullAccess. Do not invite testers as team members. Application users belong in Cognito.

The [Free Tier project list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html) includes Amplify, AppSync, Cognito, Lambda, DynamoDB, S3, CloudWatch Logs, EventBridge, STS, IAM, CloudFormation, ECR and Systems Manager. This does not guarantee every API. [Managed restrictions](https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html) still apply. IAM Identity Center and IAM console users are not the project login path.

Review CloudFormation execution, deployment and asset publishing roles, scoped pass-role and assume-role access, SSM version reads, S3 and ECR asset permissions. Keep explicit application grants in amplify/backend.ts. Project defaults can be broad. Before inviting testers verify Cognito guest and signed-in roles cannot directly read the table or bucket, only the guest catalogue is public, and private grants are enforced. If restricted or overbroad, stop and use the local fallback. Never weaken authorization to make deployment work.

## 5. Stage 5B.3 · activation confirmed on 20 December 2026

After customer verification, the [Free Tier API](https://docs.aws.amazon.com/aws-cost-management/latest/APIReference/API_freetier_GetAccountPlanState.html) returned FREE / ACTIVE twice. The previous NOT_STARTED result and subscription errors are resolved. The balance was $100 with expiry June 20, 2027. No upgrade, support case or separate IAM user is needed for these checks.

The temporary assumed role matched the local project login account. AWS CLI 2.44.2, the installed Amplify Node provider chain and CDK profile provider all authenticated to STS. The role had one attached policy, zero inline policies and no permissions boundary. No role changes were made. Local versions are Amplify backend 1.25.1, backend CLI 1.10.1, aws-amplify 6.22.3, aws-cdk-lib 2.279.0 and toolkit-lib 1.48.1.

| Sydney read | Result |
|---|---|
| Amplify ListApps, CloudFormation ListStacks | Zero Amplify apps and zero non-deleted stacks |
| CDKToolkit DescribeStacks, SSM GetParameter and DescribeParameters | Stack absent, default version parameter missing, zero markers under /cdk-bootstrap/ |
| Lambda GetAccountSettings | 10 concurrent executions. Keep the private rehearsal small and avoid load testing |
| AppSync ListGraphqlApis, DynamoDB DescribeLimits, Cognito ListUserPools and ListIdentityPools | Successful |
| S3 ListBuckets, EventBridge ListRules, CloudWatch Logs DescribeLogGroups, ECR DescribeRepositories | Successful. S3 inventory is account-wide |

The [IAM simulator](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_testing-policies.html) initially denied 21 of 29 actions without Region context, including reads that succeeded live. With aws:RequestedRegion set to ap-southeast-2, all 81 representative actions across two batches were allowed with no missing context reported. These are principal simulations on wildcard resources. Session constraints, resource policies, actual resource ARNs, project controls and the future execution role may affect deployment. No write was attempted.

<details><summary>Simulated actions in Sydney</summary>

```text
amplify:GetApp
appsync:CreateDataSource
appsync:CreateGraphqlApi
appsync:CreateResolver
cloudformation:CreateChangeSet
cloudformation:CreateStack
cloudformation:DeleteChangeSet
cloudformation:DeleteStack
cloudformation:DescribeChangeSet
cloudformation:DescribeStackEvents
cloudformation:DescribeStackResources
cloudformation:DescribeStacks
cloudformation:ExecuteChangeSet
cloudformation:GetTemplate
cloudformation:GetTemplateSummary
cloudformation:ListStackResources
cloudformation:ListStacks
cloudformation:RollbackStack
cloudformation:UpdateStack
cloudformation:ValidateTemplate
cognito-identity:CreateIdentityPool
cognito-identity:SetIdentityPoolRoles
cognito-idp:CreateUserPool
cognito-idp:CreateUserPoolClient
dynamodb:CreateTable
ecr:CreateRepository
ecr:DeleteRepository
ecr:DescribeRepositories
ecr:PutImageScanningConfiguration
ecr:PutLifecyclePolicy
ecr:SetRepositoryPolicy
ecr:TagResource
events:PutRule
events:PutTargets
iam:AttachRolePolicy
iam:CreatePolicy
iam:CreatePolicyVersion
iam:CreateRole
iam:CreateServiceLinkedRole
iam:DeletePolicy
iam:DeletePolicyVersion
iam:DeleteRole
iam:DeleteRolePolicy
iam:DetachRolePolicy
iam:GetPolicy
iam:GetPolicyVersion
iam:GetRole
iam:ListAttachedRolePolicies
iam:ListRolePolicies
iam:PassRole
iam:PutRolePolicy
iam:TagPolicy
iam:TagRole
iam:UpdateAssumeRolePolicy
lambda:AddPermission
lambda:CreateFunction
logs:CreateLogGroup
logs:PutRetentionPolicy
s3:CreateBucket
s3:DeleteBucket
s3:DeleteObject
s3:GetBucketLocation
s3:GetBucketPolicy
s3:GetObject
s3:ListBucket
s3:PutBucketOwnershipControls
s3:PutBucketPolicy
s3:PutBucketPublicAccessBlock
s3:PutBucketTagging
s3:PutBucketVersioning
s3:PutEncryptionConfiguration
s3:PutLifecycleConfiguration
s3:PutObject
ssm:AddTagsToResource
ssm:DeleteParameter
ssm:GetParameter
ssm:GetParameters
ssm:ListTagsForResource
ssm:PutParameter
sts:AssumeRole
sts:GetCallerIdentity
```

</details>

### Proposed Stage 5B.4 · bootstrap only, pending explicit approval

1. Recheck the account, Region, active plan and absence of the stack immediately before any change. Review the local toolkit-lib template at lib/api/bootstrap/bootstrap-template.yaml. Do not use default bootstrap or start ampx to bootstrap automatically. [CDK defaults to AdministratorAccess](https://docs.aws.amazon.com/cdk/v2/guide/bootstrapping-customizing.html).
2. Prepare a customer-managed CloudFormation execution policy limited to the Wishmas resources in section 6. Review the actual policy JSON, resource prefixes, permission boundary for generated roles, PassRole targets and service conditions before authorizing IAM writes. Exclude user management, account changes and unrelated workloads. If resource scoping cannot be established, stop. Do not broaden the signed-in developer role.
3. Proposed CloudFormation stack CDKToolkit in Sydney only, qualifier hnb659fds, version 34 in the inspected template. Create one private versioned S3 staging bucket with public access blocked and its bucket policy, one private ECR repository, five roles for file publishing, image publishing, lookups, deployment and CloudFormation execution, supporting policies and one SSM version parameter. Use AWS_MANAGED_KEY for FileAssetsBucketKmsKeyId, no custom KMS key, and no external trusted accounts. Explicitly supply the reviewed execution policy. Review the template’s broad lookup ReadOnlyAccess separately. The asset bucket has a retain policy.
4. Stop after checking the stack status, version, role trust, actual permissions, asset encryption and public access settings. Sandbox deletion will not remove these shared resources or the retained assets. No deletion without inventory and approval. No bootstrap command should be executed while its execution policy is undecided.

If a service or role is blocked, keep the React mock on port 5173 and demonstrate the separate [SAM fallback](../DEMO.md) on port 3000 with temporary SQLite. Ask AWS Support about the specific denied action before considering any account change. No deployment is required to run either locally.

## 6. Stage 5B.5 · one sandbox, separate approval

The backend defines a Cognito Lite user pool, app client, identity pool and guest/signed-in roles, AppSync with six operations backed by one 512 MB Node 22 Lambda, one on-demand DynamoDB table with pending index and TTL, one private photo bucket with one-day staging expiry, a 15-minute EventBridge rule, invoke permissions and seven-day application logs. Expect CDK helper resources and nested stacks. Check the synthesized inventory before deployment. No hosting, additional sandbox, budget, customer-managed encryption key or VPC is planned.

Only after separate sandbox authorization and a compatible bootstrap, confirm the clean local revision, time limit and cleanup permission. Check CloudFormation for an existing matching sandbox first. Use the local locked CLI. [Amplify sandbox guide](https://docs.amplify.aws/react/deploy-and-host/sandbox-environments/setup/).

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

Review the deletion prompt. Compare the actual inventory captured before teardown with CloudFormation, including nested stacks and names without the project prefix. Check retained table data and backups, object versions and delete markers, log groups, alarms, Cognito pools, IAM roles, CDK assets and bootstrap resources. Handle any deletion failure or retained object separately with authorization. After all authorized checks, run `aws logout --profile wishmas-dev` to sign out locally. Signing out does not remove resources. Check Billing by service the following day and after billing data settles. No Amplify Hosting app is needed for Stage 5B. Public deployment remains separately gated.
