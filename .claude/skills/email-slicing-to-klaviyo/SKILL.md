---
name: email-slicing-to-klaviyo
description: Turn a finished email design (a Figma export, a screenshot, or an HTML mockup) into a sliced image-strip Klaviyo drag-and-drop template, then test it and optionally attach it to a flow or campaign. Use when someone hands over a finished email design and says "build this in Klaviyo", "make this a template", "put this in the flow", or "slice this email". Works for any brand: it starts by collecting a short brand profile, so nothing is hard-wired to one store.
---

# Email design to Klaviyo (slicing)

Take a finished email design, cut it into full-width image strips along flat
background rows, host the strips, and rebuild the email in Klaviyo as a stack of
image blocks. The look is pixel-perfect because the design itself is what ships.
The only live text is the footer (unsubscribe and legal) and any text that was
wrong in the design and had to be rebuilt.

## Know the trade-offs before you start
Say these to the user once, briefly, if the email is image-only apart from the footer:
- Text in strips cannot be edited in Klaviyo, searched, or personalised. Copy changes mean re-cutting.
- Image-heavy emails depend on alt text and on images loading. Every strip gets descriptive alt text.
- Anything the customer needs to copy or read exactly (a discount code, a date) is safer as live text too. Offer to add a live-text copy under the strip.
- If the user wants editable, dynamic or product-feed content, use Klaviyo's normal builder instead. This skill is for "ship my design exactly as drawn".

## Rule zero
A finished design plus "make it in Klaviyo" means slicing. Never rebuild the design
as live text and button blocks unless the user asks for that.

## What you need
- A Klaviyo connector (MCP) that can manage images, templates and universal content.
- Somewhere to host the strips, see step 4. A Shopify connector is one option, not a requirement.
- Python 3 with Pillow and numpy (`pip install pillow numpy`) for slicing. Playwright is only needed to render an HTML mockup.
- A brand profile (step 0).

## Safety rules (always)
- Sending a test email, creating a campaign send, scheduling, or setting a flow live needs the user's explicit approval each time, in plain words. A request to "build the template" is not approval to send anything.
- Test sends go only to the inbox the user named for tests.
- Never schedule or set live until a test has been sent and the user has confirmed it looks right.
- Do not push files to the user's store or CDN without telling them. If a permission prompt or classifier blocks an upload, do not work around it: hand the files to the user instead.
- Report only what you verified. Flag anything you could not check (claims, links, stock).

## Step 0. Brand profile
Run this once per brand, then reuse it. Look for `brand-profile.md` in the working directory
or the project memory first. If there is none, ask for the fields in
`references/brand-profile-template.md`, filling in what Klaviyo can tell you
(`get_account_details`, `get_all_universal_content` for a saved footer, `get_lists`, `get_segments`),
and save the answers as `brand-profile.md`. Ask only for what is still missing.
A worked example is in `references/example-profile.md`.

The profile decides: language of alt text and footer labels, background color of the
sections, fallback link, footer source, test inbox, usual sender and audiences, hosting
method, and any writing-style rules (for example "no em dashes").

## Step 1. Get the design
- Best input: export at 3x (a 600px email becomes 1800px wide). Never upscale a low-res image, ask for a re-export.
- Figma caps exports at 8000px tall. If the frame is taller at 3x, ask for the export in parts split on a flat row rather than dropping the scale.
- If the design is an HTML board or mockup (for example a claude.ai Design artifact), render it: `node scripts/render_html.cjs design.html render.png 600 3`. For boards with a language toggle or placeholder footer, build a static copy first (pick one language, drop the footer placeholder, point image and font paths at downloaded assets) and look at the render against the board before slicing.
- Email width is 600px unless the profile says otherwise.

## Step 2. Pre-check the design before cutting
Look at the whole image first and flag, before slicing:
- Placeholder photos or placeholder prices.
- Baked-in text errors (typos, wrong wording, wrong amounts). These get cut out and rebuilt as live text.
- Elements the user already said to remove.
- Any footer in the design: ignore it, do not slice it. The email gets the brand's footer (step 6).
- Personalisation that cannot work in an image (baked-in names or counts).
- Claims that are unverified on the brand's site (use web search limited to the brand's domain if direct fetching is blocked): ratings, review counts, guarantees, shipping thresholds, prices, stock of featured products.
- Time-limited offers and end dates. If the email will live in a flow, tell the user it will keep sending after the offer ends.
- Links: every tile or button needs a real URL on the brand's site. Verify the handles exist.
If a photo is missing, the user sends it and you paste it in.

## Step 3. Slice
Use `scripts/slice_strips.py` (needs Pillow and numpy).
1. `python3 -I scripts/slice_strips.py auto design.png --scale 3 --min-gap 40` lists flat background bands. Those are the only rows where a cut cannot go through content. They are options, not a plan: pick the ones at section boundaries, and add cuts by eye where a section ends in a photo or gradient. Look at the image before trusting any cut.
2. Write `cuts.json` (or start from `--write-cuts cuts.json --prefix <campaign>`): `[{"name":"<campaign>_01_banner","y0":0,"y1":76}, ...]` in design pixels.
3. `python3 -I scripts/slice_strips.py cut design.png cuts.json out/ --scale 3` writes JPEGs at full width and stitches them back to the original. It must print `OK`. Look at every strip afterwards.

Rules for good cuts:
- Cut inside the flat zone, a few pixels away from an element edge, never on an anti-aliased edge.
- One link per strip, so cut each separately-linked thing (each product card, each button) as its own strip.
- Side-by-side tiles become half-width pieces (900px at 3x), set with `x0`/`x1`, placed in a two-column row. For a staggered grid, include the offset and the side margins in each half-width piece, and pad the shorter column with flat background so both columns end on the same row.
- Name files `<campaign>_<nn>_<role>`. Keep each under 5 MB (Klaviyo's limit).
- Sample strip colors for reference only. Do not use them as section colors (step 6).

## Step 4. Host the strips
Klaviyo imports images from a public URL, so the strips have to live somewhere first. Pick the first that fits the profile:
- **A. Shopify Files.** Open the Shopify upload modal (`upload_file`), the user picks the strips, then read the CDN URLs back with `get_uploaded_files`. In a cloud session the strips sit in the sandbox, so zip them and send the zip with the file-sharing tool so the user can pick them. Fallback: the user uploads in the store's Files admin page.
- **B. Any public HTTPS URL** the user already has (their CDN, bucket, site). Ask for the URLs.
- **C. Klaviyo's own library.** The user uploads in Content > Images, then you read ids and URLs back with `get_images`. Works for anyone, no store needed.
- **D. Data URI** passed to the image import tool. Works for a few small strips (5 MB limit each) but costs a lot of tokens. Avoid for a full email.
Formats Klaviyo accepts: JPEG, PNG, GIF.

## Step 5. Import into Klaviyo
For A and B, call `upload_image_from_url` for each strip (in parallel) and record each returned asset id and Klaviyo CDN URL. For C, read them with `get_images`.

## Step 6. Build the template
Use `create_or_update_dnd_email_template`. Details and JSON patterns are in
`references/klaviyo-template-json.md`. The essentials:
- The definition is fully replaced on every update, so always send the whole thing.
- Structure: body.sections > rows > columns > blocks. 600px wide, one section per strip (or one row per strip).
- Image blocks are static, carry `asset_id` and `src`, descriptive `alt_text` in the brand's language, and an `href`. Padding 0, align center, `full_width_mobile` true.
- Every image has a link, decorative strips and footer badges included. Use real URLs on the brand's site. If you do not know the right one, use the fallback link from the profile. Before sending, scan every image block and confirm each has an href.
- Background: use one color from the profile on every section AND the body. Set `content_color` to it and `content_color_type` to "section", otherwise the inner 600px column shows the body's content color.
- The `styles` array must contain exactly one of each type: base, text, heading-1, heading-2, heading-3, heading-4, link, mobile.
- Live text: inline `padding:0;margin:0` on every `<p>` to override Klaviyo's default paragraph padding.
- **Footer.** If the profile names a saved footer section, fetch it with `get_universal_content` and inline a full copy as the last section of the template. The API rejects `universal_id` on template create (400), so it has to be a copy. Edits to the saved footer itself are made with `create_or_update_universal_content` (body.data.id set, `tool_version` "2026-10-15", the full section definition) and then repeated in the inlined copy of any template still being worked on. If there is no saved footer, build one (logo linked to the site, any link buttons, a live-text block with the legal line, the sender's physical address, and the unsubscribe and web-view tags), save it as a universal section, and record its id in the profile.
- Footer tags that render correctly: `{% unsubscribe 'Label' %}` and `{% web_view 'Label' %}`. Always pass the label in the brand's language, otherwise the browser link renders in English. Do not use `{% unsubscribe_url %}` or `{{ organization.url }}`.

## Step 7. Verify and test
1. `render_email_template` with `fields_template ["html"]`. The output is huge and gets saved to a file: parse that file with a short Python script (count `<img>` tags and linked images, list every distinct href, confirm both footer tags appear as `unsubscribe_tag` and `web_view_tag` placeholders, confirm any removed text is gone). Use it once per build.
2. Send a test with `create_template_preview_send_job` only to the test inbox in the profile, only after the user says to send it. The first call fails and asks for confirmation, so get the user's explicit yes, then repeat with the confirmation value the error gives. The test carries no subject or preview, so repeat with the campaign's Send test once a campaign exists.
3. The user checks it on their phone. Fix, update, re-test until they say it is good.

## Step 8. Optional: put it in a flow
- Find the flow with `get_flows`. The name filter is case-sensitive, so if `contains(name,"welcome")` finds nothing, list flows sorted by `-updated` and read the names.
- `get_flow` with `additional_fields_flow ["definition"]` and `include ["flow-actions"]` shows the email action, its message id, and the current `template_id`.
- `update_flow_action` with the full action definition (action id, `type` send-email, the message id, name, sender, subject, preview, and the new `template_id`). Keep the status as it was.
- Klaviyo copies the template when it is assigned, and the response shows the copy's id. Later edits to the original do not reach the flow email: edit the copy, or reassign.
- Leave the flow's status and trigger alone. Check the trigger and entry filter, tell the user what they are, and flag placeholders (subject, preview text, email name). Setting a flow live needs explicit approval.

## Step 9. Optional: campaign
Ask each time, never assume: subject, preview text, sender, audience, exclusions. Agree subject and preview in a language the user reads first, then write them in the brand's language. Offer the usual sender and audiences from the profile. Read segment definitions with `get_segments` before using one, since names mislead (a segment called "VIP" can be everyone who is not in the VIP lists).
- `create_campaign` (`tool_version` "2026-10-15") with builder **"wizard"** so it is single-channel. The default "canvas" is omnichannel, and the builder cannot be changed after creation.
- Smart sending is a choice: Klaviyo's default is on. If the profile says off, set `messages[].throttling_type` "NONE" at creation and read it back with `get_campaign_message`. It cannot be edited after scheduling.
- Create the audience inline with a temporary id, create the message with `audience_temporary_id`, and assign the template.

## Step 10. Optional: schedule (explicit approval each time)
- Confirm date, time, time zone and audience in plain words, then `schedule_campaign_message` with the confirmation value the first call asks for.
- "9:12am recipient time": strategy "local_timezone", `send_time` "YYYY-MM-DDT09:12:00+00:00", `timezone_options.send_past_timezones_tomorrow` false. Check the campaign page afterwards that it reads as a local-time send. If the user gives a time without saying recipient time, ask which they mean.
- A scheduled message cannot be updated (409). To change it: `cancel_campaign_send` with action "revert" and the MESSAGE id (the campaign id returns 404), then edit or delete. A scheduled campaign cannot be deleted until reverted.
- If a campaign has to be recreated (wrong builder, wrong smart sending), create the new one, then revert and delete the old one.

## Issues seen and the built-in fix
| Issue | Fix |
|---|---|
| Rebuilt as live blocks instead of slicing | Rule zero |
| Strips cannot be uploaded from the sandbox | Zip and hand to the user, or have them upload (step 4), do not work around a block |
| Dark section showed a lighter inner column | `content_color` plus `content_color_type` "section" |
| Gaps between live paragraphs | Inline `padding:0` on every `<p>` |
| "View in browser" rendered in English | Pass the label in the tag |
| Baked-in text error in the design | Pre-check, cut out, rebuild as live text |
| Placeholder photo left in design | Pre-check, user sends the photo |
| Section colors do not match the profile | One uniform color on body and sections |
| Campaign created omnichannel | Builder "wizard", cannot be changed later |
| Smart sending on by default | `throttling_type` "NONE" if the profile says off, then verify |
| Wrong audience segment | Read segment definitions first |
| Time zone ambiguity | Local-time recipe only when the user says recipient time |
| Could not delete a scheduled campaign | Revert with the message id, then delete |
| Test send showed no subject or preview | Also use the campaign Send test |
| Flow email did not change after editing the template | The flow holds a copy, edit that or reassign |
| Seasonal offer in an evergreen flow | Pre-check, tell the user the end date |
| Flow search found nothing | Name filter is case-sensitive, list by `-updated` |

## Finish
Report briefly: template link, flow or campaign link, audience, schedule, smart sending, test
confirmed or not. Say what you changed in shared assets (saved footer, flow email). Flag
anything unverified (claims, links, stock, time-limited offers).
