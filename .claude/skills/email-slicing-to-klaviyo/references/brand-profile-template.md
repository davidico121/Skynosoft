# Brand profile

Fill this in once per brand and save it as `brand-profile.md` where the project keeps its notes.
Skip a field Klaviyo or the user already answered. Mark anything unknown as "ask each time".

| Field | Answer | How to find it |
|---|---|---|
| Brand name | | |
| Website domain | | Every link in the email must be on this domain |
| Language of the emails | | Used for alt text, footer labels, tag labels |
| Fallback link for strips with no obvious target | | Best-seller or all-products page. Check it exists |
| Section and body background color | | One hex, applied everywhere (step 6) |
| Email width | 600 | |
| Design export scale | 3 | 600px design at 3x is 1800px wide |
| Footer | saved section id, or "none, build one" | `get_all_universal_content` |
| Test inbox | | The only place test sends go |
| Who approves sends and scheduling | | Named person, approval every time |
| Usual sender (name and address) | | `get_account_details`, `get_brand_email_defaults` |
| Usual audiences (name and id) | | `get_lists`, `get_segments`. Read segment definitions |
| Smart sending | on or off | Klaviyo's default is on |
| Where strips are hosted | Shopify Files, own CDN, Klaviyo library, other | Step 4 |
| Shopify store (if hosting there) | | The store the upload modal is connected to |
| Klaviyo company id | | Part of image URLs: `cdn.klaviyomail.com/company/<id>/images/` |
| Writing style rules | | For example "no em dashes", "direct and concise" |
| Claims that are safe to use | | Ratings, guarantees, shipping threshold, with the date they were checked |
