# Email design to Klaviyo: how to use it

This skill turns a finished email design into a Klaviyo template that looks exactly like
the design, then helps you test it and, if you want, put it in a flow or campaign.
It works by cutting the design into full-width image strips and stacking them in Klaviyo.
Only the footer (unsubscribe, legal) is live text.

Good for: "ship my designed email exactly as drawn".
Not for: emails whose text must be editable or pulled from a product feed. Use Klaviyo's normal builder for those.

## What you need
1. **Claude Code** (or another Claude setup that supports skills and can run Python).
2. **The Klaviyo connector** connected in Claude, with access to your account. Without it nothing can be built.
3. **Python 3 with two packages** for cutting the design:
   ```bash
   pip install pillow numpy
   ```
4. **Somewhere to host the cut images for a moment.** Any of: Shopify Files, a public URL you already have, or Klaviyo's own image library (Content > Images). The skill asks which.
5. Your design: a Figma export at **3x** (a 600px email becomes 1800px wide), or an HTML mockup.
   Figma caps exports at 8000px tall, so a very long email is exported in two parts.

## Install
- **Claude Code, from the repo:** the skill loads automatically.
- **Claude Code, from this folder:** copy the `email-slicing-to-klaviyo` folder into `~/.claude/skills/`, then restart Claude Code.
- **claude.ai or other setups:** upload the folder as a zip in the skills settings. This only works if that setup can run Python, and we have not tested it there.

## Your first email
Open Claude Code and say something like:

> Build this email in Klaviyo with the email-slicing-to-klaviyo skill. The design is attached (Figma export at 3x).

Then follow along:
1. **Brand profile (first time only).** Claude asks a few questions: language, website, background color, where to host images, your test inbox, who approves sends. It fills in what Klaviyo already knows and saves the rest. The next email skips this.
2. **Design check.** Claude looks over the design before cutting and tells you about typos, placeholder photos, unverified claims, dead links, and offers that end on a date. Fix or approve each one.
3. **Cutting.** Claude cuts the strips, rebuilds them to prove nothing was lost, and shows you. Look at every strip.
4. **Hosting (your one manual step).** Claude gives you the strips as a zip. You pick them in the upload box, or upload them to Klaviyo's image library, then tell Claude "done".
5. **Build.** Claude imports the images, builds the template with your footer, and checks every link in the rendered email.
6. **Test.** Say "send test". Claude sends it to your test inbox only. Check it on your phone and ask for changes.

## After the template
- **Put it in a flow:** "Put this template as the first email in the Welcome flow." Claude finds the flow, assigns it, and tells you what is still a placeholder (subject, preview text, email name). It leaves the flow in draft.
- **Make a campaign:** "Make a campaign from this template." Claude asks for subject, preview text, sender, audience and exclusions. Nothing is scheduled without your clear yes.

## Ground rules (built in)
- Test sends, scheduling and setting anything live need your explicit approval every time.
- Test sends go only to the inbox you named.
- Nothing is scheduled until a test went out and you confirmed it looks right.
- If something cannot be verified (a claim, a link, stock), Claude says so instead of guessing.

## Good to know
- A flow email gets its own copy of the template. Editing the original later does not change the flow email: edit the copy, or ask Claude to reassign.
- Text inside strips cannot be edited. A copy change means a new cut. Discount codes are safer as live text too, ask Claude to add one under the strip.
- Offers with an end date will keep sending in a flow after the date passes. Claude warns you when it sees one.

## If something goes wrong
| What you see | What to do |
|---|---|
| Claude says it cannot upload the strips | Expected in some setups. Use the zip and upload them yourself (step 4) |
| "Stitch check" reports a problem | A cut left a gap or overlap. Ask Claude to fix the cut list and re-run |
| An image is over 5 MB | Klaviyo refuses it. Ask for a lower JPEG quality or an extra cut |
| Footer unsubscribe link shows in English | The tag label was not passed in your language. Ask Claude to fix the label |
| Flow not found | Names are case-sensitive in search. Give the exact name or ask Claude to list recent flows |
| Test email never arrived | Check spam first, then ask Claude to resend. Test sends are queued and can take a minute |

## What is in this folder
- `SKILL.md`: the instructions Claude follows.
- `scripts/slice_strips.py`: finds safe cut rows, cuts the strips, checks the result.
- `scripts/render_html.cjs`: screenshots an HTML mockup at 3x (needs Playwright).
- `references/`: brand profile template, a fictional filled-in example, Klaviyo template JSON patterns.
