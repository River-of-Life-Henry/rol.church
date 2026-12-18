# Winter Blues EDDM: late Jan – mid Feb 2027 (DRAFT, 5 options for Pastor's pick)

**Goal 1: people text the church** (someone to talk to / prayer). **Goal 2: we see them at church.**
Theme: winter blues after Christmas: grief, loneliness, depression, long gray days.
Started 2026-12-18 (David). Status: **Version 2** drafted (winter imagery), waiting for David/Pastor feedback. Version 1 kept in `v1/`.

## Versions

| Version | Folder | What changed |
|---|---|---|
| 1 | `v1/` (review/, out/, copy.json, render.cjs) | First 5 options: brand-heavy (navy/gold panels), "text HOPE" keyword, 988 line |
| 2 | `v2/` (review/V2-*.pdf, out/v2-*.pdf, copy.json, render.cjs) | David's notes 2026-12-18: winter imagery on every card (snowfall, drifts, winter sky, pines, frost), lighter branding, just "Text (309) 364-3165" (no keyword, no crisis line), signature + name together on the left, more space, centered text; #2 a real phone whose first text is a story; #1 big photo; snow kept off faces |
| 3 | `v3/` (review/V3-*.pdf, out/v3-*.pdf) | David: "I like the over large, bleed, not equal perfectly square layouts" + "I like the large picture": #1 unchanged (favorite); #2-#5 get the family photo oversized, bleeding off the card edges with slanted edges (faces never cut or snowed on). Texting-first copy, Chelsea replies in the phone, "Andrew or Chelsea will text you back, never a robot. Calling? Leave a voicemail", logo + River of Life - Henry + times + address on every back |
| 4 | `v4/` (review/V4-*.pdf, out/v4-*.pdf, copy.json, render.cjs) | **New direction from Pastor Andrew (iMessage 2026-12-18):** no winter; front introduces the family, back shows a community-focused, growing church, "just using the raw branding" (navy/teal/gold, Montserrat + one Dancing Script line, slants rising left to right, some rounded corners, real photos). FRONT = Meet the Coffields (family portrait oversized + signatures). BACK = 1-3 other recent church photos, groups (Kids, Youth, Hyphen, Ladies, Men), logo, address, times, "Text or call (309) 364-3165". Options: 1 Hi Henry ("We're the Coffields." / "A growing church family"), 2 Meet Your Neighbors ("the Coffields" / "There's a place for everyone"), 3 A Family Serving Our Town (/ "Community is who we are", 3-photo strip), 4 We'd Love to Meet You (/ "Find your people."), 5 From Our Family to Yours (gold; / "Come grow with us."). Renderer checks faces vs edges, text over faces, USPS corner |

Render: `node eddm/2027-02-winter-blues/v4/render.cjs` (or v3/, v2/). The file paths in the table below are v1's (now under `v1/`).

## Files

| Path | What |
|---|---|
| `review/Option-N-<name>.pdf` | **Send these to Pastor Andrew** (iMessage): page 1 front, page 2 back, big "Option N of 5" header |
| `review/All-5-Options.pdf` | All five in one file (10 pages) |
| `out/option-N-front.pdf`, `out/option-N-back.pdf` | **Print files** for Excel: 9.25 x 6.5 in (6.25 x 9 trim + 0.125 bleed), text 0.25 in inside trim |
| `out/contact-sheet.png` | All 10 sides with trim (red), safe (blue) and USPS block (dashed) guides |
| `copy.json` | Every word on the cards (edit here, then re-render) |
| `render.cjs` | Renderer: `node eddm/2027-02-winter-blues/render.cjs` (`ONLY=2,4` for some). Reads colors from `src/styles/tokens.css`, phone/address from config, fonts from `public/fonts` |
| `research/messaging.md` | Deep research: wording that gets hurting people to reach out, safe messaging, 988, scripture, 14 headlines, pastor notes, keyword |
| `research/design.md` | Deep research: USPS EDDM rules + clear zone, postcard design and response, older readers, tracking, timeline |

## The five options

| # | Name | Front | Back |
|---|---|---|---|
| 1 | Warm & Direct | Family photo, navy panel: "Hi neighbor, / Winter feels long. / You don't have to walk through it alone." + Text number | Pastor note + signature, services, gold text-us band |
| 2 | Text Conversation | "If the holidays were hard, you're not alone." + a sample text thread (HOPE → real reply → prayer) | Family photo, big number, "We're glad you're our neighbor" note |
| 3 | Light for the Gray Days | Winter-night navy with snow: "Feeling heavy this winter? Let's talk." + Matthew 11:28 (KJV) + family snapshot | Permission note, "Three easy ways" (Talk / Prayer / Come Sunday), navy text-us band |
| 4 | Big Number | Gold: "Need someone to talk to?" + the number at 50 pt | "Quietly hurting" note, 3 steps (text → real person → listen & pray) |
| 5 | Letter from the Coffields | "Dear neighbor, / Nobody should have to carry it alone." + captioned family photo | Letter (grief-forward), in-person times, gold text-us band |

Every option has: the number on **both** sides, "Not sure what to say? Just text **HOPE**" (tracks responses),
"Free · Private · No pressure · A real person texts back", the **988** line on the back (never "suicide" on the
front), service times + address, the logo, and the white USPS corner (top right of the back).

**Why this wording** (research/messaging.md): name the season, not the person ("depression" once, in a list,
never the headline); grief was the #1 holiday worry (48%); texting is how first-time help-seekers reach out
(Crisis Text Line: 37% had never asked anyone before); "real person / private / no pressure" removes the rural
barriers (stigma, small-town anonymity, "is it a bot?"); a personal invitation beats a postcard alone.

**Photo:** Coffield family portrait (Pastor in the maroon/red shirt), Facebook 2026-10-29,
`public/hero/fb_20261029_147553505345372_1398537739107818.jpg`, 1500 x 1030. Sharp up to ~5 in wide; option 1 uses it ~6 in
wide (≈250 dpi, fine). **Ask Pastor for the photographer's original** before the final print file.
(Removed from the website 2026-12-18 at David's request; the file stays for this card.)

## Print / USPS spec (research/design.md)

- 6.25 x 9 trim, export 6.5 x 9.25 with bleed (Excel template: `../2026-03-spring/design/2026-03-02_Excel_Template_6.25x9_EDDM_spec.pdf`).
- **The back is the address side.** Keep the top-right **3.25 in x 1.375 in** of the back (from trim) free of text, photos and snowflakes (the background runs through it; no white box, David 2026-12-18): Excel adds
  "\*ECRWSSEDDM\* / LOCAL POSTAL CUSTOMER" and the NONPROFIT ORG / Homewood IL Permit 130 box there.
  **Tell Julia the back (page 2) is the address side**; on the Spring 2026 proof Excel put it on page 1.
- Type: body ≥ 12 pt, nothing under 9 pt, number 24–50 pt.
- Check the proof for **Henry 61537** (not 61523, see `../CLAUDE.md`).

## Before the cards land: text line must be live (BLOCKER)

The card asks people to **text (309) 364-3165**. That number must receive and answer texts before the mail drop.
David is moving the church phone to **Plivo** (Dec 2026) and wants every text **fed into Planning Center and noted**:

1. Plivo number = (309) 364-3165, SMS enabled (port or text-enable the landline; 10DLC registration for the church
   as a nonprofit; ask Plivo compliance about replying to people who texted first).
2. Inbound text webhook → our AWS Lambda (`webhooks/`) → Planning Center People: find or create the person by phone,
   add a note ("Winter Blues EDDM 2027: <message>"), tag/list **Winter Blues EDDM 2027** (any first text Feb 2027,
   and any message containing HOPE), notify the reply team.
3. Instant auto-reply to every first text (24/7): thanks, a real person will text back, 988/911, Reply STOP to opt out.
4. Reply team + rota: a real person replies within 1–2 hours 8 AM–9 PM, by 9 AM for overnight texts. Listen, pray, refer;
   don't counsel. Ask directly about suicide when needed → 988 / 911, tell the pastor. Keep requests off the public prayer chain.
5. Follow-up: check in at 7 and 30 days; invite to church only then. Never add to group texts without asking.

Scripts and escalation: `research/messaging.md` §4.

## Timeline (research/design.md §9)

| When | What |
|---|---|
| By ~Dec 30 | Pastor picks an option / edits |
| By Jan 5, 2027 | Final art to Julia (Excel); Henry + Lacon routes |
| By Jan 12 | Proof approved (check 61537, address side, indicia) |
| Jan 19–23 | Cards at Henry PO → in homes ~Jan 22 – Feb 4 |
| Before drop | **Text line live** (above), reply team trained |
| Optional | Second matching card 3–4 weeks later (vendors claim more response with repeats) |

Expected response: 0.25–1% of ~2,700 homes ≈ 7–27 texts (cold EDDM; vendor benchmarks).
Cost estimate (Henry + Lacon, Fall Fest 2026 rates): ~$1,076–1,150; Henry only ~$760 (`../2026-07-lacon-quote/`).
