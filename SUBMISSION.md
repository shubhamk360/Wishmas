# Wishmas — Everyone deserves a Santa. Anyone can be one.

**Write a letter for something you need, or become the person who sends it.**

[Open Wishmas](https://wishmas.amplify.app/)

## Inspiration

Imagine cycling to an early lecture in December. The hard part of asking for a jacket might be having to explain why you can't buy one. Now imagine someone a few streets away packing away a jacket that still has another winter in it.

I wanted the first interaction between those two people to feel like opening a letter. That's why a Wishmas card leads with a person’s story and why the last thing you can do is write back.

## What it does

A requester writes a Christmas wish, adds a photo and chooses whether a pre-loved item would work. A Santa can find it by budget or city, pick an ornament on the Wish Tree or let Surprise Me choose.

**Gift This** starts an offer. The recipient can decline, compare offers or approve one. Only after explicit adult consent can the chosen Santa reveal the fictional delivery details. They can mark the item ordered and shipped. Once it arrives, the recipient confirms receipt and sends a private thank-you postcard.

There is no cash transfer. Optional group pledges are simulated. The hackathon version uses fictional locations and manual delivery updates throughout.

## How I built it

I started with a Python prototype that can run under AWS SAM CLI. The current storefront uses React, Vite and strict TypeScript. I put the rules for accepting an offer, reserving a wish and releasing a reservation in shared TypeScript functions. That let me rehearse with two tabs and test the same decisions inside a Lambda handler.

## Where AWS fits

Amplify Gen 2 defines the Sydney backend. Cognito supplies identity, AppSync carries GraphQL requests and Lambda checks who is allowed to act. DynamoDB conditional writes guard competing changes. S3 holds gift photos. EventBridge schedules checks for abandoned reservations.

Amplify hosts the React site. Its backend runs in a Sydney Gen 2 sandbox. I tested two accounts in separate Chrome sessions against AWS. One posted a jacket with a photo. The other could see the wish after a refresh, but could only open the fictional delivery details after approval. Ordering closed that access. The journey ended with a private postcard. Cognito sign-up and login worked with administrative confirmation for the test accounts. Email delivery was outside this test.

The earlier recording shows the local version and a deployment setback. I resolved it with scoped permissions, corrected the AppSync event mapping and fixed a DynamoDB reserved word. The Python SAM project remains a separate local fallback.

## The hardest part

Two generous people can accidentally create a problem. What happens if both buy the same jacket? Wishmas leaves the choice with the recipient. Approving one offer closes competing offers and starts a 24-hour reservation. A second approval based on an old version cannot silently replace the first.

Consent had to survive more than a button click, too. A donor can keep a tab open after a cancellation. The server checks the grant again when someone asks to reveal delivery details. Once information has been seen it cannot be recalled, so the prototype deliberately uses invented locations.

## What worked and what I learned

My favourite test follows two people all the way to opening a postcard. Another races approvals in two tabs. Both passed on desktop and mobile. The first shows why the experience matters. The second shows what could go wrong behind it.

Deploying with a restricted CloudFormation role taught me to read nested stack events. A policy simulation passed while a real deployment still needed permission to invoke a cleanup helper. The name AWS generated for that helper mattered as much as the permission itself.

## Social impact and next steps

A useful pair of boots can have another winter. A student can ask for a specific size without sharing a home address on a public page. A donor with no spare shopping budget can still take part.

Before any real deliveries, I'd pilot staffed pickup points with a campus community, add moderation and test abuse reporting with volunteers. For gifts involving children, an adult guardian must handle the exchange.

**Shubham Kole** · AWS Winter Hacks 2026, WeMakeDevs

[Source, screenshots and setup](README.md) · [Recording guide](DEMO-SCRIPT.md)

ChatGPT and OpenAI Codex assisted with planning, implementation, testing and writing. OpenAI image generation supplied the original Santa and fictional product illustrations. The festive design took inspiration from [Kidology](https://www.hellokidology.in/).
