# A Christmas letter in under three minutes

Use the local React app on port 5173. Open independent tabs in the same browser profile. Open /login?tools=1 in each tab. Select Sign in as Rahul in the first and Sign in as Priya in the second. Avoid duplicating an authenticated tab. Use a clean throwaway browser profile to repeat without changing existing demo data.

| Time | Show |
| --- | --- |
| 0–15s | Santa and the Wish Tree. Everyone deserves a Santa. Anyone can be one. |
| 15–45s | Rahul writes a jacket letter using a supported full product URL and manually confirmed details. For a shorter run use his available sample leather jacket. |
| 45–65s | Priya finds the jacket in Explore, chooses Gift This and sends an anonymous offer. |
| 65–90s | Rahul opens My Christmas, finds the jacket under Received offers, selects Accept, checks the fictional Hostel location and explicitly approves sharing. |
| 90–115s | Priya opens Delivery · reserved, checks the countdown and views the fictional details. Only inspect a retailer link if present. Simulate Mark as ordered and Mark as shipped. |
| 115–140s | Rahul confirms receipt and sends a thank-you postcard. Priya opens the postcard and unseals the envelope. |
| 140–155s | Show a pre-loved boots request and an optional group pledge. Both use the same account. |
| 155–175s | Show the actual AWS tooling verified in this run. Explain the source, mocked Lambda tests and the separate SAM fallback accurately. |

The sample jacket is fictional and has no checkout link. To demonstrate a retailer button create a new wish with a full Amazon India, Flipkart or Myntra product URL. Never place a real order. To show statistics use a new wish since samples are excluded. Real delivery, email, payment, retailer verification and courier integrations are outside this local demo.

For an alternative photo-offer walkthrough choose I Have Something Similar, provide condition and a demonstration photo, then follow the same approval steps. Skip ordering and mark dispatched. The recipient confirms receipt.

Credit ChatGPT, Codex, OpenAI image generation and the fonts listed in README.md. See the [event brief](https://www.wemakedevs.org/aws/winter) for submission and verification requirements. Confirm actual usage of eligible AWS tools before recording. Do not suggest that the Python SAM fallback runs the React workflows.

## Historical SAM walkthrough


| Time | Show | Story |
| --- | --- | --- |
| 0–15 s | Santa homepage | Rahul has an early ride to class in Varanasi. A warm jacket costs ₹3,500. One donor can spare ₹500. |
| 15–40 s | Make a wish | Show a signed-in requester posting a fictional wish with a product link. Show that only a first name and city are requested. |
| 40–70 s | Switch to a second signed-in account | Open Rahul’s seeded jacket. Move the slider and pledge ₹500. Show ₹2,600 pledged and ₹900 left. |
| 70–90 s | Pick a ₹1,000 budget | Fund the remaining ₹900 with Full gift. Select See your ornament and open Rahul’s story on the tree. |
| 90–110 s | Pre-loved gifts | Offer a size 7 pair of boots. Include a short condition note. |
| 110–145 s | Running SAM terminal and handler | Explain what actually ran. Show the successful update in the SAM log, the version check in app/wish.py and the duplicate pledge check from smoke.py. |
| 145–155 s | Return to the board | Explain that gifts are simulated. A small pledge and a spare pair of boots can both help someone through winter. |

Register two fictional accounts in separate browser windows in advance. Start with a fresh demo so the numbers match. Keep the recording under three minutes. Use a public or unlisted YouTube video and check it while signed out. Submit a public repository and a short write-up. List AI tools and credit external work. Check the event page for the deadline and verification requirements.

## Write-up draft

Wishmas helps someone ask for a specific winter gift when a single donor cannot cover the full price. A requester posts a short story, optional product link and photo. Donors can pledge part of the cost, cover the remaining balance or offer a pre-loved item. The server checks each update against the latest wish version so two people cannot both claim the same last contribution. Payments and delivery are simulated.

I used AWS SAM CLI to run the Python 3.12 Lambda handler locally in Docker. SAM emulated API Gateway and routed browser requests to the handler. The warm container kept shared wishes in temporary SQLite. I verified the flows with Python tests and Playwright in Chrome. DynamoDB conditional writes were tested with a mock.

AI assistance included ChatGPT and OpenAI Codex for planning, coding and testing, and OpenAI image generation for the hero illustration and sample gifts. Include any other tools you use and the credits from README.md.
