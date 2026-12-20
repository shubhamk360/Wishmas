# Wishmas · Stage 5B.4 approval package

**Applied and verified on 20 December 2026. Do not repeat the creation commands.** Only for the existing Sydney project, one checkout named wishmas in package.json and sandbox identifier wishmas. No paid upgrade, IAM user, access key, role attachment to the human identity, budget, public hosting or sandbox is included. The final read-only check found zero active Sydney stacks, no CDK SSM markers, no matching ECR repositories or S3 buckets, and no conflicting IAM role or policy paths. Repeat the check before applying. This bootstrap occupies the account's standard CDK names. Stop if another application uses them.

## Live verification · Sydney

- CDKToolkit reported CREATE_COMPLETE for the stack and all 11 resources. The SSM version was 34. The account plan remained FREE / ACTIVE.
- All five live policy documents matched the reviewed files. Each execution policy had one attachment, to CloudFormationExecutionRole. The boundary had zero uses as expected before a sandbox. Trust policies, inline permissions and managed policy attachments matched on all five bootstrap roles.
- All 16 IAM principal simulation decisions on the deployed roles matched expectations. These included restricted role passing, rejection of unbounded role creation, table lifecycle without item reads, scoped publishing and read-only lookups. This does not prove a future end-to-end deployment.
- Staging bucket verified empty, private, versioned, SSE-S3 encrypted, with all four public access blocks and the exact HTTPS-only policy. Both lifecycle rules enabled. ECR was empty, encrypted with AES256 and immutable tags, with the expected lifecycle and no repository policy.
- No sandbox, hosting, budget or plan change. Do not recreate the bootstrap. Verify the existing version, stack and policies before the next separately approved stage.

## What was checked before creation

- AWS CLI profile wishmas-dev, ap-southeast-2. The Free Tier API still returned FREE / ACTIVE. AWS lists the [project services](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html). Account policies, limits and runtime access can still prevent deployment. Do not change the plan if a deployment is denied.
- Ran [local synthesis and assertions](../infra/check.mjs) against the locked toolkit-lib 1.48.1 bootstrap v34 and actual backend. Amplify rejected the original inline auth definition. The auth, storage and data factories now live under amplify/*/resource.ts. A [sandbox aspect](../amplify/sandbox-roles.ts) sets deployment tags, role and managed policy paths, and a mandatory boundary. The regular Amplify workflow still creates the app stacks.
- Five templates, 82 resource entries, 22 file assets and no Docker images. Four nested stacks cover auth, storage, data and AppSync functions. Besides one app Lambda, there are three helper functions (two S3 cleanup handlers and a bucket deployment) and two layers. Three application buckets include photos, codegen and model introspection. Additional resources include four SSM parameters, one on-demand table, one EventBridge rule, one log group, Cognito pools and client, one AppSync API, seven data sources, twelve pipeline functions and six resolvers. Twelve roles, eight inline policies and two managed catalogue policies are **future sandbox resources**.
- [Sydney handler snapshot](../infra/handlers.json) is a read-only DescribeType export for 22 native types. It is evidence, **never a policy**. The other two types are CDK custom resources. Filtered optional features including replicas, VPC, SMS, user/group policy administration, Cognito sync, custom keys, secret rotation and table imports. [Policies](../infra/policies.mjs) contain 205 distinct action names checked against the public [AWS service reference](https://docs.aws.amazon.com/service-authorization/latest/reference/service-reference.html). Each compact document is under 3,701 characters. The 6,144-character managed policy limit applies separately.
- CloudFormation ValidateTemplate accepted the private rendered bootstrap and reported CAPABILITY_NAMED_IAM. [Simulation](../infra/simulate.mjs) checked 29 initial and 36 revised allow/deny decisions on placeholder ARNs. The initial simulations performed no writes. Simulation is not a live test of service calls, SCPs, generated names, resource tags, session policies, rollback or resource policies. Check scope on every backend/CDK change.
- Synthesis warned about auth directives on root fields and a generated unused/constant condition in the resolver stack. Root authorization must not depend on parent data. Before inviting testers run the private, multi-user checks in [the runbook](STAGE-5B.md). Only catalogue should permit guests. No real contact details.

## Proposed changes and review

Create five customer-managed policies outside CDKToolkit. Four attach **only** to its CloudFormation execution role. The fifth is a permissions boundary on the twelve future app roles. A boundary limits grants and does not grant access by itself. [AWS boundary semantics](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html).

| Policy | Allowed scope and important limits |
|---|---|
| WishmasSydneyRoles | Create roles only under /wishmas-syd/ with WishmasSydneyBoundary. Allow role maintenance, inline policy updates, trust changes and cleanup there. No boundary removal, IAM user/group writes or arbitrary attachments. Manage versions of /wishmas-syd/catalogue/* only. Attach those only to identity roles and AWSLambdaBasicExecutionRole only to Lambda roles. Pass operations, publish and cleanup roles to Lambda, resolver roles to AppSync and identity roles to Cognito Identity. Nested stacks inherit their parent service role. The exact Sydney CDK execution role may pass itself only to cloudformation.amazonaws.com. This exception was added in WishmasSydneyRoles v2 after the first sandbox attempt rolled back. |
| WishmasSydneyCompute | Nested stack lifecycle including rollback, scoped function and layer updates, event rule/targets, EventBridge-only Lambda resource policy grant, direct invocation limited in v2 to the Sydney Wishmas S3 cleanup and bucket deployment helper name patterns (CloudFormation truncates the generated names), logs, sandbox parameter path, read-only bootstrap assets and version. |
| WishmasSydneyStorage | CRUD on generated amplify-wishmas-* buckets and tables, including bucket policies, CORS, lifecycle, TTL, table updates and deletion. No DynamoDB item access by the execution role. Bucket creation requires Sydney. Existing bucket operations require same-account ownership. |
| WishmasSydneyApi | Sydney pool and GraphQL API creation with WishmasScope=wishmas-syd, tagged pool maintenance, and tagged top-level API changes. Nested resolver, schema and data source operations require regional API ID wildcards. No AppSync data-plane grant. |
| WishmasSydneyBoundary | Path-specific ceilings. Identity can only issue the IAM catalogue query. Resolvers can invoke Wishmas Lambda. Operations can access Wishmas records and photo keys. Cleanup can list, delete object versions and update bucket policies. Publish can read staged assets and synchronize codegen buckets. Lambda logging is prefix-limited. Underlying role grants remain narrower. |

[Generator](../infra/prepare.mjs) specializes the installed template instead of copying the unrestricted defaults. Deploy it with the [supported CloudFormation bootstrap method](https://docs.aws.amazon.com/cdk/v2/guide/bootstrapping-env.html). Do not run a bare cdk bootstrap or automatic Amplify bootstrap. They can replace this design with [administrator defaults](https://docs.aws.amazon.com/cdk/v2/guide/bootstrapping-customizing.html).

| CDK role | Trust and risk controls |
|---|---|
| FilePublishingRole | Existing project role only. Staging bucket read/write and multipart operations. No other bucket, key management or object deletion. Asset modification can change deployed code. |
| ImagePublishingRole | Same project role only. One ECR repository and registry authorization token. Retained for CDK compatibility. No container assets currently. |
| LookupRole | Same project role only. Version parameter, stack status and caller identity. Removed general ReadOnlyAccess. New context lookups require review. |
| DeploymentActionRole | Same project role only. Exact main stack, change sets, rollback and deletion, staging reads and version. Can pass only the bootstrap execution role to CloudFormation. No cross-account S3, KMS or refactoring grants. |
| CloudFormationExecutionRole | Only cloudformation.amazonaws.com. No human trust. Four scoped policies above. Users who can update a stack may exercise its service role, so review every template and restrict team membership. |

The first four trusts use the account principal **and** an exact aws:PrincipalArn condition on the current IAM role, with no external ID. The account principal is not a request for root login. The project role may be shared by other sessions. Re-creating that same role ARN would restore trust. The existing human project's broad permissions are unchanged and not reduced by this design.

**Residual risk.** List APIs, ValidateTemplate, ECR token issuance, STS caller identity and some metadata reads need wildcard resources. Cognito pool creation and AppSync creation lack pre-existing ARNs. Cognito SetIdentityPoolRoles has no resource-level restriction, so it is region-limited with PassRole constrained separately. S3 ListAllMyBuckets can expose bucket names. Physical resource names are generated, so prefix permissions may affect other resources with matching names. Reserve these prefixes and IAM paths for this sandbox. Do not use this configuration in shared production. Bucket policies, role trust updates and executable Lambda assets remain sensitive. Boundary policies cannot prevent every direct resource-policy grant. Keep public blocks on and allow no unreviewed templates. If a name, tag or condition differs on a live call, inspect the exact denial before revising the policy. Never add blanket IAM grants.

## Commands · run from the repository root in macOS zsh

### Local review and read-only preflight

Use the locked npm ci installation. Login again only when expired. Use a fresh shell without environment credentials or endpoint overrides. Do not print, paste or commit private identifiers. The template with placeholder account 111111111111 is **only** for inspection.

```sh
node infra/check.mjs
set -eu
export PATH="$HOME/.local/bin:$PATH" AWS_PROFILE=wishmas-dev AWS_REGION=ap-southeast-2 AWS_DEFAULT_REGION=ap-southeast-2 AWS_PAGER=''
export ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
CALLER=$(aws sts get-caller-identity --query Arn --output text)
[[ "$CALLER" == arn:aws:sts::${ACCOUNT}:assumed-role/* ]] || exit 1
ROLE_NAME=${CALLER#*:assumed-role/}
export DEVELOPER_ROLE=$(aws iam get-role --role-name "${ROLE_NAME%%/*}" --query Role.Arn --output text)
node infra/prepare.mjs --render
DIR=.amplify/local/rendered
aws cloudformation validate-template --template-body "file://$DIR/bootstrap.json" --query Capabilities
aws freetier get-account-plan-state --region us-east-1 --query '[accountPlanType,accountPlanStatus]'
aws cloudformation list-stacks --query "StackSummaries[?StackStatus!='DELETE_COMPLETE'].StackName"
aws ssm describe-parameters --parameter-filters Key=Name,Option=BeginsWith,Values=/cdk-bootstrap/ --query 'Parameters[].Name'
aws iam list-policies --scope Local --query "Policies[?starts_with(PolicyName,'WishmasSydney')].PolicyName"
aws iam list-roles --path-prefix /wishmas-syd/ --query 'length(Roles)'
aws iam list-roles --query "Roles[?starts_with(RoleName,'cdk-hnb659fds-')].RoleName"
aws s3api list-buckets --query "Buckets[?starts_with(Name,'cdk-hnb659fds-assets-')].Name"
aws ecr describe-repositories --query "repositories[?starts_with(repositoryName,'cdk-hnb659fds-')].repositoryName"
node infra/simulate.mjs
```

Privately match ACCOUNT to AWS Settings → Projects → New Project → Overview → Additional Info. Confirm no collision, that the role is the intended project role and that all five rendered policies and the template match review. If uncertain, denied or any resource already exists, stop. The script writes only to ignored .amplify/local/preview and rendered directories. Keep this shell open for the next block. Execute no subsequent block until separately approved.

### After explicit bootstrap approval only · creates IAM policies and CDKToolkit

This is a first installation, not an upgrade command. If a command fails, stop and inventory partial resources. Never overwrite an existing policy. A stack-level tag records ownership.

```sh
: "${ACCOUNT:?run preflight}" "${DIR:?run preflight}"
[[ "$AWS_PROFILE" == wishmas-dev && "$AWS_REGION" == ap-southeast-2 && "$DIR" == .amplify/local/rendered ]]
[[ "$(aws sts get-caller-identity --query Account --output text)" == "$ACCOUNT" ]]
for name in WishmasSydneyBoundary WishmasSydneyRoles WishmasSydneyCompute WishmasSydneyStorage WishmasSydneyApi; do
  aws iam create-policy --policy-name "$name" --policy-document "file://$DIR/$name.json" \
    --tags Key=Project,Value=Wishmas --query Policy.PolicyName
  aws iam wait policy-exists --policy-arn "arn:aws:iam::${ACCOUNT}:policy/$name"
done
aws cloudformation create-stack --stack-name CDKToolkit --region ap-southeast-2 \
  --template-body "file://$DIR/bootstrap.json" --capabilities CAPABILITY_NAMED_IAM \
  --tags Key=Project,Value=Wishmas --on-failure ROLLBACK --query 'length(StackId)'
aws cloudformation wait stack-create-complete --stack-name CDKToolkit
aws cloudformation describe-stacks --stack-name CDKToolkit --query 'Stacks[0].StackStatus'
aws ssm get-parameter --name /cdk-bootstrap/hnb659fds/version --query Parameter.Value
aws cloudformation list-stack-resources --stack-name CDKToolkit --query 'StackResourceSummaries[].[ResourceType,ResourceStatus]'
```

Expect CREATE_COMPLETE, version 34 and 11 resources. Verify role trust, policy attachments, bucket encryption/public blocks and ECR policy. Stop. Do not start the sandbox in this step. For stack failures inspect CloudFormation Events privately. The five external policies are outside rollback. A retained bucket can survive even a failed creation.

## Cleanup · separate deletion approval required

1. Inventory the exact resources and ownership first. If there is a future sandbox, follow [the sandbox cleanup](STAGE-5B.md) first. Its S3 cleanup helpers can destroy data. Verify nested stacks, twelve app roles and both catalogue policies are gone. Review orphan helper logs, layers, versions, objects, SSM parameters and tables. Do not delete a bootstrap used by another stack or team.
2. Privately verify stack tags and the recorded physical IDs against the generated template. Check ECR for images. If present, obtain specific approval to remove the exact images before deleting the stack. In S3, after approval, use the console **Empty** action on the exact staging bucket to remove all versions and delete markers. Check unfinished multipart uploads. [Versioned bucket instructions](https://docs.aws.amazon.com/AmazonS3/latest/userguide/empty-bucket.html).
3. In a freshly verified preflight shell, after approving the exact inventory, run the following. For partial rollback skip missing resources and never delete anything pre-existing. Resolve DELETE_FAILED by inspecting stack events rather than force-deleting.

```sh
BUCKET="cdk-hnb659fds-assets-${ACCOUNT:?verify account}-ap-southeast-2"
REPO="cdk-hnb659fds-container-assets-$ACCOUNT-ap-southeast-2"
aws ecr list-images --repository-name "$REPO" --query 'length(imageIds)'
aws s3api list-object-versions --bucket "$BUCKET" --query '[Versions,DeleteMarkers]' --output json
aws cloudformation list-stack-resources --stack-name CDKToolkit
```

Proceed only for the approved Wishmas stack with empty storage and no other dependencies.

```sh
aws cloudformation delete-stack --stack-name CDKToolkit --region ap-southeast-2
aws cloudformation wait stack-delete-complete --stack-name CDKToolkit --region ap-southeast-2
aws s3api delete-bucket --bucket "${BUCKET:?verify retained bucket}" --expected-bucket-owner "${ACCOUNT:?verify account}" --region ap-southeast-2
```

The stack removes the bucket policy, repository, five bootstrap roles, two publishing policies and SSM marker. The bucket itself has Retain, hence the separate command. Verify these removals. For each external policy below check zero attachments and zero boundary uses. Inspect any old policy versions and remove only approved non-default versions before deleting an updated policy.

```sh
for name in WishmasSydneyApi WishmasSydneyStorage WishmasSydneyCompute WishmasSydneyRoles WishmasSydneyBoundary; do
  policy="arn:aws:iam::${ACCOUNT:?verify account}:policy/$name"
  aws iam get-policy --policy-arn "$policy" --query 'Policy.[AttachmentCount,PermissionsBoundaryUsageCount]'
  aws iam list-policy-versions --policy-arn "$policy" --query 'Versions[].VersionId'
done
```

WishmasSydneyRoles and WishmasSydneyCompute each have a prior version. Only during authorized teardown, after confirming v1 is non-default and both policies are unused, remove those prior versions.

```sh
aws iam delete-policy-version --policy-arn "arn:aws:iam::${ACCOUNT:?verify account}:policy/WishmasSydneyRoles" --version-id v1
aws iam delete-policy-version --policy-arn "arn:aws:iam::${ACCOUNT:?verify account}:policy/WishmasSydneyCompute" --version-id v1
```

Only after checking the five unused, single-version policies:

```sh
for name in WishmasSydneyApi WishmasSydneyStorage WishmasSydneyCompute WishmasSydneyRoles WishmasSydneyBoundary; do
  aws iam delete-policy --policy-arn "arn:aws:iam::${ACCOUNT:?verify account}:policy/$name"
done
```

Repeat inventory checks and review Billing after usage settles. Never delete service-linked roles, unrelated project roles or shared resources. Sign out with `aws logout --profile wishmas-dev` when finished.

## Cost

Actual billed usage has not been measured. No separate hourly CDK server. The private versioned bucket uses SSE-S3, with old versions expiring after 30 days and incomplete uploads after one day. Current versions can remain indefinitely. No customer-managed KMS key. Empty ECR has no stored images. For scale, 30 MB of objects at $0.025/GB-month is about $0.00075/month per copy, plus requests. Images, retained versions, helper logs and retries can add cost. The [Sydney worksheet](SYDNEY-COSTS.md) budgets $0.05 for supporting usage within a roughly $0.10 five-person, 48-hour rehearsal, before credits. This is not a cap. [CloudFormation pricing](https://aws.amazon.com/cloudformation/pricing/) · [ECR pricing](https://aws.amazon.com/ecr/pricing/).
