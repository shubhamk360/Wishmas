# Historical Phase 3 proposal

Superseded by [the implemented local architecture](../ARCHITECTURE.md) and [AWS setup and approval gates](../AWS_SETUP.md). The following is retained for design history only.

# Wishmas on Amplify Gen 2

This is a proposal. The React app currently uses IndexedDB. No Amplify stack, account permissions or credentials have been created by this work.

## Your AWS account

1. Use a separate development account where possible. Protect the root account with MFA and keep it out of the development workflow. Verify the account's available credits and billing plan. Pick one supported region, provisionally Mumbai (ap-south-1).
2. For later cloud development, follow the [AWS CLI v2 Mac installer](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html). Confirm with `aws --version`. SAM CLI and AWS CLI are different programs. SAM emulates the old Lambda handler. AWS CLI can obtain temporary access to your actual account.
3. Arrange developer access through [IAM Identity Center and an account assignment](https://docs.amplify.aws/react/start/account-setup/). If you use an existing organization, ask its administrator for the SSO start URL, SSO region, development account and permission set. The Amplify guide documents AmplifyBackendDeployFullAccess. Review its broad deployment rights before granting them. Keep developer deployment privileges separate from the narrowly scoped roles used by Lambda and the browser.
4. When your administrator has configured access, run `aws configure sso --profile wishmas-dev` then `aws sso login --profile wishmas-dev` in your terminal. Confirm the intended development role privately with `aws sts get-caller-identity --profile wishmas-dev`. Do not post keys, codes, tokens or account identifiers. Developer SSO is separate from Cognito, which will sign in Wishmas users.
5. Before any bootstrap, sandbox, hosting or deployment, review the proposed resources, estimated usage, [pricing](https://aws.amazon.com/amplify/pricing/) and teardown. Set a low billing alert with permission. Alerts are not spending caps. Allow for build minutes, hosting transfer, AppSync calls, Lambda runtime, DynamoDB transactions and indexes, Cognito users, S3 storage and requests, email, logs and retained deployment artifacts. Check regional pricing and credits at that point. Obtain explicit approval.
6. Only after approval, use a named [Amplify cloud sandbox](https://docs.amplify.aws/react/deploy-and-host/sandbox-environments/setup/) with the development profile. Its watcher deploys real resources. Stopping it does not delete those resources. When authorized to dispose of the sandbox, use `npx ampx sandbox delete --profile wishmas-dev` with the corresponding identifier. Check CloudFormation, retained buckets, logs and billing afterwards. Hosting needs separate approval, SPA rewrites and separate cleanup.

## Local prerequisites checked

Node 24.13.0 and npm 11.6.2 are installed on the ARM64 Mac. AWS CLI v2 is missing. No authentication was attempted. A registry check of Amplify Gen 2 backend-cli 1.10.1 accepts Node 22 or newer. Backend 1.25.1 and the CLI require compatible CDK v2 packages. The npm dry run with backend@1, backend-cli@1, aws-amplify@6, aws-cdk-lib@2, constructs@10 and @aws-sdk/types@3 resolved with the React form dependencies. Recheck, install and lock them in the backend phase. Package resolution cannot verify IAM, runtime or cloud behavior.

## Code and trust boundaries

Implement the Adapter from src/services/contracts.ts and pass it to Provider in src/main.tsx. Put infrastructure definitions in amplify/backend.ts, auth/resource.ts, data/resource.ts, storage/resource.ts and functions/. Use typed [AppSync queries and mutations](https://docs.amplify.aws/react/build-a-backend/data/custom-business-logic/) backed by TypeScript Lambda. Map read to safe board and private activity queries. Map subscribe to authorized change events with refresh on focus. Map credentials to Cognito sign-up, confirmation, session refresh, password recovery and logout. Keep local fixtures separate. Never migrate demo password hashes, tokens or photos.

| Model | Key fields and indexes | Who can access |
| --- | --- | --- |
| UserProfile | Cognito sub as private partition key, first name, city | Self. Email stays in Cognito. |
| Wish | id, requesterSub, title, story, city, first name, category, URL, publishedImageKey, targetPaise, raisedPaise, remainingPaise, state, version, createdAt, completedAt, acceptedOfferId | Public projection only. Index by requester and creation time, state and date, and eligible group and remainingPaise. |
| Contribution | donorSub plus requestKey, wishId, amountPaise, anonymous, message, timestamp, payload fingerprint | Index by donor and time and wish and time. Only donor history and a redacted message projection to requester. |
| SavedWish | ownerSub plus wishId, savedAt | Self only. Composite key prevents duplicates. |
| PreLovedOffer | id, wishId, donorSub, requesterSub, condition, privatePhotoKey, note, status, version | Index by wish and by donor. Participants only. Unique active offer per donor and wish via conditional guard. |
| Notification | recipientSub plus eventId, wishId, type, createdAt, readAt | Recipient only. Deferred. |

- Guest IAM may call public queries only. Never grant direct client writes to protected fields or tables. Derive identity from AppSync, validate inputs again and keep internal IDs, donor histories and upload paths out of public types. Use cursor pagination, aggregate counters and bounded search. Avoid full scans. Keep the initial board interface for the hackathon and extend the adapter with paginated queries as traffic grows.
- Contributions use integer paise in multiples of 100. Reject self-gifting and invalid balances. Use a [DynamoDB transaction](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html) to conditionally update an open wish at its current version, insert the unique contribution, and update any counters. Replays matching the stored fingerprint return the original result. A changed payload with the same key fails. Recompute the sparse tree index key after every write. Remove it on completion. Query up to five ascending by remaining amount and recheck eligibility.
- Only the requester can accept or decline a pending offer. Atomically condition on the open wish and pending offer, set the single accepted offer ID and mark the wish matched. All other offers then read as declined. Protect edits and deletion using ownership, version and no prior activity.
- Use [Amplify Storage path rules](https://docs.amplify.aws/react/build-a-backend/storage/authorization/). Allow writes to the caller's staging prefix only. Validate size, file contents and image dimensions before publishing sanitized images. Keep original uploads and offer photos private with short-lived access. Do not store street addresses, payment information or delivery data.
- Before switching adapters, run the same user journeys with Cognito test accounts, identity isolation checks, competing transactions, expired sessions and private photo access tests in the approved sandbox. Keep the SAM fallback until those checks pass.
