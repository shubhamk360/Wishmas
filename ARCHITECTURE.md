# Wishmas architecture

Everyone deserves a Santa. Anyone can be one.

The React storefront and the [Python SAM application](sam/README.md) are independent. Each has its own client, account data and storage. The public site uses React.

## Deployment

[Wishmas](https://wishmas.amplify.app/) runs on Amplify Gen 3 hosting with a separate Amplify Gen 2 backend in Sydney. The GitHub integration builds the Vite client from `main`. [amplify.jsonc](amplify.jsonc) sets the output directory to `dist` and serves `index.html` for unmatched extensionless routes. Built files keep their original content types.

- **Browser-only development.** Run `npm ci` and `npm run dev`. No AWS credentials are needed.
- **AWS development.** The entry point is [amplify/backend.ts](amplify/backend.ts). Use a CDK-bootstrapped AWS environment with temporary credentials and appropriate deployment permissions. For a separate development environment, run `npx ampx sandbox --identifier personal --once` and use the generated outputs as described in the [README](README.md#how-it-works). This provisions billable resources. The deployed sandbox uses a dedicated permissions boundary via [sandbox-roles.ts](amplify/sandbox-roles.ts). The identifier `wishmas` is reserved for that configuration.
- **Hosted client.** Set `VITE_WISHMAS_ADAPTER=aws` and supply `VITE_WISHMAS_PUBLIC_CONFIG` as JSON containing the public Amplify outputs version, Cognito auth settings and AppSync data settings. These are visible to browsers. Never put credentials or signing secrets in Vite variables. Local AWS mode reads the ignored `amplify_outputs.json` instead.

Two isolated Chrome sessions verified cross-account persistence, signed image retrieval and the gifting flow through receipt and a private postcard. Tests rejected self-gifting, unauthorized acceptance and delivery access outside an active grant. The accounts used administrative confirmation, so email-code delivery remains unverified.

## Trust boundaries

```mermaid
flowchart LR
  UI[React Router + Board provider] --> M[Mock adapter]
  M --> IDB[IndexedDB + BroadcastChannel]
  UI --> A[Amplify adapter]
  A --> C[Cognito]
  A --> Q[AppSync]
  Q --> F[TypeScript Lambda]
  F --> D[DynamoDB on demand]
  F --> S[Private S3]
  E[EventBridge rule] --> F
```

The mock serializes writes inside IndexedDB. Browser users can inspect the entire database, so use only fictional profiles and locations. Mock email accounts use salted PBKDF2 digests and eight-hour sessions. The active adapter loads at startup. AWS mode fails closed when configuration is absent. No data is synchronized between modes.

The backend uses one Lambda with six named operations to keep permissions and deployment complexity manageable for the event. Cognito identifies users. Only the catalogue permits guest identity-pool access. AppSync exposes no model CRUD. The Lambda validates actions again, takes the actor from the AppSync identity, and delegates to the same rules as the mock. It limits mutations and uploads to 45 per identity per minute. The shared runtime role is a compromise. Split image, address and public read handlers before scaling.

## State and consent

```mermaid
stateDiagram-v2
  Open --> Reserved: Accept one offer with consent
  Reserved --> Open: Revoke, cancel or expire before commitment
  Reserved --> Ordered: Direct Santa reports order
  Ordered --> Shipped: Santa reports shipment
  Reserved --> Shipped: Pre-loved Santa reports dispatch
  Shipped --> Fulfilled: Requester confirms receipt
  Open --> Group: First simulated pledge
  Group --> SimulatedFulfilment: Balance reaches zero
```

Ordered and shipped are delivery stages on the accepted offer. The parent wish remains reserved until receipt. Group completion records a fulfilled wish with simulated pledges in one operation. Legacy matched records keep their original meaning. Pending offers can be withdrawn or declined. Accepting one declines the rest. The first pledge also declines all pending offers. Store whole rupees as integer paise and compare request keys, payloads and wish versions on retries.

```mermaid
sequenceDiagram
  Requester->>Lambda: Accept offer, choose label and explicitly consent
  Lambda->>DynamoDB: Atomic reservation, offer decision, notices and grant
  Santa->>Lambda: Request details by opaque offer ID
  Lambda->>Lambda: Check actor, offer, owner, wish, grant and deadline
  Lambda-->>Santa: Approved fictional location only
  Santa->>Lambda: Report direct order or pre-loved dispatch
  Lambda->>DynamoDB: Advance stage and remove grant
```

An adult recipient or guardian explicitly consents to sharing the selected fictional site and phone together. Changing the selected site requires fresh consent. The grant stores an immutable fictional site choice, independently of the editable label. No real contact fields are provided. Already viewed or copied details cannot be recalled. Revocation cancels the reservation before order or dispatch. Authorization enforces the deadline on every read. A scheduled rule queries the sparse expiry index every 15 minutes to record reminders and expirations. TTL only cleans up rate records. The mock evaluates deadlines on access and refreshes every 30 seconds. The AWS client polls every 90 seconds in visible tabs. Private delivery details clear when the tab is hidden. Report and block are private local records without a staffed moderation service. Keep all sharing fictional. Free text and photos cannot guarantee removal of personal information.

## Storage and access patterns

The hackathon implementation deliberately bounds the entire board. One on-demand table uses partition key `pk` and sort key `sk`. A transactional read fetches a fixed list of known keys in partition `WINTER`, without a table scan. Each collection is a separate JSON item limited to 290,000 bytes. Only changed items are written. Every write conditionally replaces the revision item alongside all changes. A concurrent writer using the same revision loses and must refresh. This is coarse-grained and includes unrelated writes. There is no claim of production scalability.

| Sort key | Logical key, relationship and visibility |
| --- | --- |
| wishes | UUID, product snapshot, letter, accepted methods, funding and version. Safe public fields only |
| owners | Wish ID to requester subject. Private |
| profiles, saved, muted | Cognito subject to profile, saved wish IDs and inbox preferences. Self only |
| gifts | Donor subject plus idempotency key, wish ID, paise, message and anonymity. Private history and recipient message projection |
| offers | UUID, donor subject, wish ID, condition, decision, delivery, optional private postcard. Participants only |
| addresses | Subject to ordered list of fictional labels and site codes. First is default |
| grants | Offer ID to approved site, owner, Santa, wish and deadline. Accessible only via transaction-specific authorization |
| notices | Recipient to events with opaque IDs and read flags. No delivery details |
| blocks, reports | Actor and target relationships, report references. Internal |
| revision | Conditional version and sparse pending index with queue and next due time |
| RATE#user partition | Minute as sort key, atomic counter and TTL |

Catalogue responses are paged at 12 with revision checks. The frontend combines pages before local filtering. Private activity is returned separately. Both adapters use the same tree selection logic with up to five letters, daily physical rotation and priority for small eligible group balances. Surprise Me uses full direct gift prices. Impact excludes seed wishes and simulated pledges.

For larger boards migrate to records per wish, account, offer and contribution. Index by owner/time, wish/time, category/availability/time and participant/time. Use per-wish version checks, independent command deduplication and paginated inboxes. The present bounded board and AppSync response limits require a small demo.

## Products and media

Retailer recognition accepts full HTTPS product links for Amazon India, Flipkart and Myntra. The parser removes tracking parameters, preserves a valid Flipkart product ID, and never fetches the supplied URL. Automatic catalogues require approved provider access. Use manual entry when unavailable. Tracking links are optional and limited to recognized HTTPS paths.

The browser converts JPEG, PNG or WebP files up to 8 MB into compact JPEGs. Lambda decodes and re-encodes bounded JPEG pixels, removes metadata, and stages the result under the caller's identity. Publishing copies to opaque S3 keys. Only photos in the authorized projection receive three-minute signed URLs. Treat those URLs as short-lived bearer capabilities. Stage objects expire via a one-day lifecycle policy. Replacement and removal clean up previous photos on a best-effort basis. A failed write after a copy can orphan an object. Add reconciliation and retention policies before production.

