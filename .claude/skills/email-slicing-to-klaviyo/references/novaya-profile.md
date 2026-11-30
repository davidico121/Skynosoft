# Worked example: Novaya.ca brand profile

Novaya is a French-speaking Quebec menswear store. This is what a filled-in profile
looks like. The test inbox is deliberately left out of this file: ask the account owner.

| Field | Answer |
|---|---|
| Brand name | Novaya |
| Website domain | novaya.ca |
| Language | French (Quebec). Footer tag labels: `Se désabonner`, `Voir dans le navigateur` |
| Fallback link | https://novaya.ca/collections/best-seller-homme |
| Background color | #F3F3F3 on every section and the body |
| Email width / scale | 600 / 3x |
| Footer | Saved section "Novaya - Footer Reste connecté", universal content id 136f5b7119554f35a9f5227bc95cddf0, last section of every template. Its text block holds only the "Tu reçois ce courriel..." line plus the unsubscribe and web-view tags. The sale disclaimer paragraph was removed on request and must not come back |
| Test inbox | ask the account owner |
| Approver | David (explicit approval every time for test sends, scheduling, going live) |
| Usual sender | "Charlotte de Novaya" <contact@novaya.ca> |
| Usual audiences | "-90 Day Engaged" (WiH9xj), "VIP Golden Ticket Waitlist" (QZiWTG, the combined membership of lists RgepW9 and TwwZys). Not "Segment to send VIP email Golden Ticket" (Y6hCVi): that is people NOT in the VIP lists |
| Smart sending | Off on every campaign (`throttling_type` "NONE"), verified after creation |
| Hosting | Shopify Files in store testxammp (upload modal, fallback https://admin.shopify.com/store/testxammp/content/files) |
| Klaviyo company id | XtfiVx |
| Writing style | No em dashes in anything written. Direct and concise |
| Checked claims (2026-11-23) | Rated 4.7/5 by 17,200+ customers and 30-day money-back guarantee are on the site. Free shipping wording varies by page (most say over $100) |

Known links on the site: `/collections/best-seller-homme`, `/collections/t-shirts-pack-best-seller`,
`/collections/pulls-sweats-homme`, `/collections/veste-manteaux-homme`, `/products/le-t-shirt-confort`,
`/products/pantalon-multi-poches`, `/pages/contact`.

Flows seen: "Q4 - Welcome Flow" (SHCnGg, draft, Email #1 holds the Black Friday welcome template),
"ESPER - Welcome Flow" (live), "Welcome - VIP Golden Tickets" (live).
