# A two-minute Wishmas demo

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
