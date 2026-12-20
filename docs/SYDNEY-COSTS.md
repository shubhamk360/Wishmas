# Wishmas cost worksheet · Sydney · 20 December 2026

These are planning estimates in USD for one environment at a time. Stage 5B.3 confirmed the active Free Plan, $100 remaining and June 20, 2027 expiry via read-only API. The eight regional price files were refreshed and matched the original rates. These calculations use assumed usage, not past billing. Check Billing before each rehearsal. The [Free Plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html) can end sooner if credits run out. These are gross usage estimates, not invoices. The **$10 target is a spending goal**, not an enforced cap. The $1, $5 and $10 review points are in [Stage 5B](STAGE-5B.md).

## Gross scenario totals before credits, taxes and free allowances

| Workload | 48h private sandbox | Seven days, 100 users | Seven days, 1,000 users |
|---|---:|---:|---:|
| Monthly active users, direct password login | 5 | 100 | 1,000 |
| Cognito Lite | 0.0275 | 0.5500 | 5.5000 |
| AppSync requests | 0.0004 | 0.0102 | 0.3248 |
| Lambda including expiry | 0.0005 | 0.0060 | 0.1528 |
| DynamoDB reads, writes and storage | 0.0018 | 0.0419 | 2.9341 |
| S3 image storage, PUT, COPY and GET | 0.0002 | 0.0032 | 0.0290 |
| S3 and API internet transfer | 0.0046 | 0.1152 | 1.2795 |
| Amplify static hosting including builds | 0 | 0.1501 | 0.6001 |
| CloudWatch log ingestion and storage | 0.0136 | 0.0157 | 0.0690 |
| Small allowance for CDK assets and supporting requests | 0.05 | 0.05 | 0.05 |
| **Gross estimate** | **$0.10** | **$0.94** | **$10.94** |
| If the Cognito monthly allowance alone covers every login | $0.07 | $0.39 | $5.44 |

With local Vite instead of hosting, the seven-day gross estimates are $0.79 and $10.34. Bootstrap has no separate flat fee in this model. The $0.05 allowance covers light artifact and request usage, not a guaranteed maximum.

One 48-hour rehearsal and a separate 100-user week total about **$1.04 gross** under these assumptions. Aim for five controlled accounts and one short-lived sandbox. A thousand active users would exceed the target before allowances. That column is a demand scenario, not a capacity or availability guarantee. The current table has a strict limit per collection, a global revision and a growing cost per read. A large audience would require a different storage and query design.

## Assumptions and reproducible arithmetic

- Use 48 or 168 hours, a 720-hour billing month for estimates and decimal GB. One region, no provisioned concurrency, dedicated cache, custom domain, WAF, NAT, VPC, SSR, EC2, RDS or load balancer. Hosting is a future separately approved scenario only. An idle sandbox has no flat hourly server price. A watcher can redeploy on edits, so use one-shot mode.
- Each registered user signs in during one billing month. Two logins, one signup and one verification per user are assumed. Ordinary direct sign-ins are billed by MAU. No SMS, federated identities, advanced security, paid email setup or machine identities. Inactive registrations alone are not MAUs. If the period spans two months, returning users can be billed twice.
- The [Cognito pricing page](https://aws.amazon.com/cognito/pricing/) describes the monthly 10,000-MAU allowance for eligible direct sign-ins. Verify remaining account or organization allowance, credits and tax treatment separately. The [default Cognito email quota](https://docs.aws.amazon.com/cognito/latest/developerguide/quotas.html) is 50 per day per account including reset mail. A thousand fresh email registrations in seven days cannot use the default sender alone. Use existing accounts for modeling. Custom SES setup, verification and related charges need separate assessment.
- Assume 6 / 20 / 100 wishes, 12 / 40 / 200 images and 240 / 6,000 / 60,000 GETs across the three scenarios. Each image averages 160 KB. Budget two stored copies for the full period, including staging, and one PUT and one COPY. Actual staging has a one-day expiry policy. Public images may be fetched repeatedly because of short-lived signed URLs.
- Eight catalogue loads per user, including two guest and six signed-in loads across navigation, focus, mutation refreshes and polling. Each load requests all pages of 12. Six mailbox reads and three additional operations per user plus one upload per image. AppSync calls = users × (8 × ceil(wishes / 12) + 6 + 3) + uploads = 97 / 2,540 / 81,200. Requests include updates, consent and delivery reads. The estimate assumes short visits, not always-open dashboards. Visible AWS tabs poll every 90 seconds. Keep them closed between sessions.
- The EventBridge scheduled rule fires four times per hour, 192 / 672 / 672 times. This is a scheduled rule on the default bus, not an EventBridge Scheduler subscription. No separate paid custom event ingestion assumed. Each run uses Lambda and checks the pending index. Estimate one 512 MB x86 invocation per API request or tick, averaging 200 ms, for 289 / 3,212 / 81,872 invocations. No separate provisioned capacity.
- DynamoDB estimates use (API calls − uploads + ticks) × 40 / 64 / 210 read request units per operation respectively. This intentionally overcounts idle index checks. Allow 20 / 60 / 230 write request units for three writes per user, including averaged rate-limit and index work. Each transactional item consumes [two underlying operations](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html) with 4 KB read and 1 KB write rounding. Storage modeled at 3 MB. Actual collection sizes, write mix and retries matter more than user count.
- Allow 20 KB per API response plus image bytes, charged conservatively at the paid internet rate. Static hosting assumes 0 / 12 / 30 standard build minutes, 10 MB stored and 2 MB served per user for hosted scenarios. CloudWatch assumes 1 KB per invocation plus 20 MB setup logs, seven days retained. No payload logging. Additional CloudFormation helpers, logs, artifact versions, retained resources, retries, abuse and third-party products can change the bill.

## Regional rate sources

Public [AWS price list index](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/index.json), retrieved without credentials. Links below are live rate files for ap-southeast-2, so future values can change.

| Service | Paid rate used |
|---|---|
| [Cognito](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCognito/current/ap-southeast-2/index.json) | Lite $0.0055 per MAU. Essentials would cost $0.015, so verify Lite before testing |
| [AppSync](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSAppSync/current/ap-southeast-2/index.json) | $4 per million operations |
| [Lambda](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSLambda/current/ap-southeast-2/index.json) | $0.20 per million plus $0.0000166667 per GB-second |
| [DynamoDB](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonDynamoDB/current/ap-southeast-2/index.json) | $0.1425 per million reads, $0.71 per million writes, $0.285 per GB-month |
| [S3](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/ap-southeast-2/index.json) | $0.025 per GB-month, $0.0055 per 1,000 writes, $0.0044 per 10,000 GETs |
| [Internet transfer](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSDataTransfer/current/ap-southeast-2/index.json) | $0.114 per paid GB |
| [Amplify](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSAmplify/current/ap-southeast-2/index.json) | $0.01 per standard minute, $0.023 per GB-month and $0.15 per GB served |
| [CloudWatch](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudWatch/current/ap-southeast-2/index.json) | $0.67 per GB ingested, $0.033 per GB-month retained |
| [EventBridge](https://aws.amazon.com/eventbridge/pricing/) | Default rule, AWS events, same-region target. Lambda and DynamoDB included above |
