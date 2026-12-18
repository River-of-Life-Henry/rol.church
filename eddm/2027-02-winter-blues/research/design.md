# Winter Blues EDDM (in homes late Jan to mid Feb 2027): design research

Written 2026-12-18. Covers USPS mailpiece rules, what makes a postcard get a response, church-specific
practice, readability for older readers, response tracking, and **5 front/back layout concepts** with a spec sheet.

Card: 6.25 x 9 flat (landscape), print file 6.50 x 9.25 with 0.125" bleed, 100# gloss, full color both sides.
Printer: Excel Printing & Mailing. Mailed on Excel's permit (Homewood IL Permit 130, nonprofit, ECRWSS, "Local
Postal Customer"). Main call to action: **text (309) 364-3165**. Second: Sunday 11 AM worship.

A note on sources: hard numbers in direct mail come mostly from vendors who sell printing or mail. Below,
**[USPS]** marks an official rule, **[study]** marks peer-reviewed or government research, and **[vendor]** marks a
practitioner claim (useful direction, not proof).

---

## 1. USPS rules for the address side (exact dimensions)

### What USPS requires

| Rule | Value | Source |
|---|---|---|
| Size class | 6.25 x 9 counts as a flat for EDDM. A flat is any piece over 11.5" long, **or over 6.125" high**, or over 0.25" thick. Maximum 15 x 12 x 0.75", 3.3 oz for EDDM | [USPS QSG 140 (archived)](https://pe.usps.com/QSG_Archive/NHTML/QSG_Archive_20161107/Q140.htm), [Postal Bulletin 22312](https://about.usps.com/postal-bulletin/2011/pb22312/html/info_005.htm) [USPS] |
| Which side is the address side | The side that carries the postage (indicia). The address must be "visible and legible, only on the side of the piece bearing postage" | [DMM 602 1.2](https://pe.usps.com/text/dmm300/602.htm) [USPS] |
| Address wording | "Postal Customer" for every active delivery on a city route. "Local" in place of city/state is optional | [DMM 602 3.2.1](https://pe.usps.com/text/dmm300/602.htm) [USPS] |
| EDDM indicia position (Retail EDDM rule; the BMEU permit follows the same corner) | **Above and to the right of the address block**, inside an area **1.625" from the right edge and 1.375" from the top edge**, at least **1/8"** from the top and right edges | [USPS EDDM page](https://www.usps.com/business/every-door-direct-mail.htm) [USPS] |
| Indicia size | At least **0.5" x 0.5"**. Type in **all caps, 4 pt or larger** | [USPS EDDM page](https://www.usps.com/business/every-door-direct-mail.htm) [USPS] |
| Permit imprint (our case: Excel's nonprofit permit) | Reads in the same direction as the address. Goes in the upper right corner of the piece or of the address area, never below the address. Must show class ("Nonprofit Org"), "U.S. Postage Paid", city and state, and permit number. Type at least 4 pt, with enough contrast against the background. Clear area at least 1/2" x 1/2" within 1-1/2" of the upper right corner | [DMM 604 5.3.4–5.3.12](https://pe.usps.com/text/dmm300/604.htm) [USPS] |
| ECRWSS | "ECRWSS" must appear in full, either in the address line or within or below the indicia. Excel prints both | [DMM 302 (archived)](https://pe.usps.com/archive/html/dmmarchive20130728/302.htm) [USPS] |
| Barcode clear zone | **None for this card.** The 4.75 x 0.625" barcode clear zone at the bottom right applies to letter-size automation mail, not to flats with a simplified address. One printer still advises keeping the bottom right of the address side free of critical text | [4over4 EDDM guide](https://v2.4over4.com/guide/eddm-guidelines-file-setup-size-requirements) [vendor] |
| Background behind the address and indicia | Solid white ("Background imagery can be included, but the address label and indicia must be solid white"). Address and indicia at least 1/4" from any edge | [PSPrint EDDM guidelines PDF](https://www.psprint.com/sites/default/files/all_product_files/EDDM-Guidelines.pdf) [vendor] |

### Where Excel actually puts it (measured from our own files)

Measured from `eddm/2026-03-spring/design/2026-03-02_Excel_Template_6.25x9_EDDM_spec.pdf` and the Spring 2026
proof `2026-03-03_32819_6.25x9_EDDM_proof.pdf`. Positions are from the **trim edge** (not the bleed edge):

- **Address lines** "\*\*\*\*\*\*\*\*ECRWSSEDDM\*\*\*\*" and "LOCAL POSTAL CUSTOMER": about **6.1" to 7.7" from the left**,
  **0.25" to 0.6" from the top**.
- **Indicia box** (NONPROFIT ORG / ECRWSS / U.S. Postage / PAID / Homewood, IL / Permit No. 130): about
  **8.0" to 8.65" from the left** (0.35" to 1.0" in from the right edge), **0.25" to 1.05" from the top**. Excel puts it in its
  own white box with a black rule.
- Excel **places this on top of our art**, so anything under it is covered.
- **On the Spring 2026 proof, Excel put the indicia on page 1 of our PDF** (the Easter art side). **Tell Julia which page is
  the address side**, or make page 2 the address side and say so in the email.
- The template's blank "Text Zone (Safe Line)" has no stated inset. Use **0.25"** inside trim.

### Rule for this card

> **Address-side clear zone: the top-right 3.25" wide x 1.375" tall corner (from 5.75" to 9.0" across, 0" to 1.375" down,
> measured from trim). Fill it with plain white (or #ffffff that fades into #f0f7fa) and put no type, faces, or the phone
> number in it.** This covers Excel's address lines and indicia box with about 0.25" to spare, and it is inside the USPS
> 1.625 x 1.375" indicia rectangle. Keep the address side's **top 1.375"** quiet in general; put nothing critical in the
> bottom-right 0.5" either, just in case.

---

## 2. What makes a postcard get a response

### The 2-3 second sort

- People sort mail standing up. Eye-tracking on 45 mail pieces found a **median of about 8 seconds** per piece
  ([Quirk's / Metrics Marketing](https://www.quirks.com/articles/utilizing-eye-tracking-to-optimize-direct-mail)) [study, industry].
  Vögele's eye-camera research found readers look for **pictures of people, large headlines and the signature first**, and decide
  in that first pass whether to read on ([SOFII on Vögele](https://sofii.org/article/secrets-of-direct-mail-3-how-people-read-letters);
  [Posthaste summary](https://posthastemailing.blogspot.com/2011/02/understanding-how-people-read-your.html)) [study, secondary].
- Postcards have no envelope to open, so whichever side comes up first is the ad. Most people get their mail at the first chance (82%) and
  most look through ads rather than throwing them out unread ([USPS Mail Moments, Fall 2018](https://postalpro.usps.com/mnt/glusterfs/2019-02/Fall%202018%20Mail%20Moments%20(January%2031,%202019).pdf)) [USPS].
- **What follows:** *both sides must work alone.* Each side needs a face or a big headline and the text-us line. The
  address side is not a "back": about half the time it is what people see first.

### Headline

- Keep it to one idea. "One postcard, one message"; make the most important item the largest text on the card
  ([Click2Mail, church postcards](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/)) [vendor].
- A cluttered card with no hierarchy lands closer to **0.5%** response no matter the offer; a clean card with a strong offer
  and a clear call to action beats a fancier one with a cluttered layout ([vendor summary via search of Click2Mail and Cactus Mailing](https://www.cactusmailing.com/blog/tag/churches)) [vendor].
- Working rule from the sources above: **front headline 3 to 8 words**, readable from arm's length (roughly 2 ft): **40 pt or
  more**.

### Faces and where they look

- Faces pull the eye first (Vögele, above). In eye-tracking studies, **a face looking toward the text or product sends more
  attention to that text, and the message is remembered better**; a face looking straight out holds attention on the face itself
  ([Sajjacholapunt & Ball 2014, Frontiers in Psychology](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00166/full);
  [Palcu et al. 2017](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00881/full);
  [print ads, HAL](https://hal.archives-ouvertes.fr/halshs-01910205)) [study].
- For us: the family photo smiling at the camera builds trust ("these are real, kind people"). Either **place the photo so the
  bodies or faces angle toward the headline and phone number**, or set the phone number **right next to the faces**,
  so the eye goes from face to number. Don't put the faces on the far edge looking out of the card.

### One call to action, and how big the phone number should be

- "Tell recipients exactly what to do next" and keep it to one ask ([Click2Mail](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/)) [vendor].
- No source gave a point size for the phone number. Working rule: **the number is the second-largest text on the card**,
  set in **Montserrat Bold or ExtraBold at 30 to 44 pt** (cap height about 0.3" to 0.45"), on its own line, with a verb
  in front of it: "**Text us:** (309) 364-3165". It appears on **both sides**. Format it as `(309) 364-3165` (spaces and
  parentheses, no dots) so it reads well at a glance.
- **Texting suits this audience.** Smartphone ownership among older adults rose from 55% (2016) to **90% (2025)**
  ([AARP 2026 tech trends](https://www.aarp.org/pri/topics/technology/internet-media-devices/2026-technology-trends-older-adults/)) [study].
  A text also asks less of someone who is struggling than a phone call does.

### Photo vs illustration, color, white space

- Real photos of real local people; plain symbols over complex logos ([Click2Mail](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/)) [vendor].
  Our own rule is the same (real, smiling River of Life people, under 3 years old).
- Give the photo room. One big photo beats a collage. Leave white (or light blue #f0f7fa) space around the headline and number:
  the hierarchy is what people read in two seconds.
- Contrast: dark navy text on white or light blue; white or gold on navy. Avoid text over the busy part of a photo.

### QR codes

- A YouGov poll found **31% of adults 65+** have used a marketing QR code (54% of 18-29), **20%** of 65+ find QR codes hard to use,
  and **18%** of 65+ had never heard of them ([YouGov](https://business.yougov.com/content/36657-qr-codes-leaving-older-americans-behind)) [study].
- Henry is older than the US: median age **44.2** (city, 2020 Census) and **45.4** for ZIP 61537
  ([Wikipedia/Census](https://en.wikipedia.org/wiki/Henry,_Illinois); [zip-codes.com](https://www.zip-codes.com/zip-code/61537/zip-code-61537.asp)).
- **Use:** a QR is fine as a **small, secondary** item on the address side (0.8" to 1" square), for younger readers who'd rather look
  us up first. It must never compete with "Text us". Link it to a short page (see Tracking). Place it with a plain label ("Scan to see
  our church").

### Response-rate expectations

- ANA benchmarks (secondary sources): house lists about 5% to 9%; **prospect lists about 2% to 4.4%** for postcards
  ([4over4 benchmarks](https://www.4over4.com/statistics/direct-mail-response-rate-benchmarks); [ANA report page](https://ana.net/miccontent/show/id/rr-2024-02-ana-response-rate-report)) [vendor citing ANA].
  EDDM goes to every door with no list, so it runs **below** that.
- For church outreach, "**even a 1-2% response rate represents strong performance**"
  ([Click2Mail](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/)) [vendor].
- **For our ~1,350 Henry pieces (or ~2,700 with Lacon): plan for 0.25% to 1%, that is about 3 to 14 texts from Henry.**
  Every one is a person who needed someone. Count texts, not just visits.

### Repetition

- "Three smaller mailings throughout the year often generate better results than a single large campaign"
  ([Click2Mail](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/)) [vendor]. Lob reports up to **50% higher
  response with three or more drops** and a cadence of every **3 to 6 weeks** ([Lob](https://www.lob.com/blog/marketing-postcard-frequency-how-often-is-too-often)) [vendor; no published method].
- **For us:** River of Life already mails about every 6 to 10 weeks. A **matching second card 3 to 4 weeks later** (same photo,
  same number, new headline, for example in early March before Easter) would test this cheaply. Keep the "Text us" block
  identical across cards so it becomes recognizable.

### Handwritten and script touches

- A handwriting font (in blue) beat Arial by **12%** in a 14,301-letter split test; handwritten notes and real signatures show
  lifts in other vendor tests ([Five Maples](https://clover-chipmunk-bk2g.squarespace.com/blog/fundraising-appeal-envelope-design);
  [SimplyNoted](https://simplynoted.com/blogs/news/direct-mail-response-rates-handwritten-address-vs-printed-label-data)) [vendor].
  Vögele says readers look for the **signature** early ([SOFII](https://sofii.org/article/secrets-of-direct-mail-3-how-people-read-letters)).
- **For us:** one Dancing Script line (the brand's accent) as a short personal line, plus **a signature "Andrew & Chelsea"**
  under a 2-3 sentence note from the pastor's family. Script is for warmth only, never for the phone number, times or address.

---

## 3. Church-specific practice

- **One clear message, not every program.** Answer who, what, when, why; don't list every ministry
  ([Click2Mail](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/); [Vision Room, "7 Habits of Highly Ineffective Ministry Postcards"](https://visionroom.com/tag/ineffective-direct-mail)) [vendor].
- **Pastor photos:** common and well liked, but there's no evidence a pastor photo by itself raises response; unclear messaging
  hurts more ([Vision Room](https://visionroom.com/tag/ineffective-direct-mail)). A **family** photo, outdoors, smiling, that says
  "a real family who'd text you back" fits the message better than a pulpit shot.
- **Felt-need, topical mailers** (a series or message about a real struggle) work for both lapsed attenders and first-time guests;
  they work best with a geographic EDDM drop plus a database mailing ([SermonView](https://sermonview.com/ministry-insights/direct-mail/)) [vendor].
  A loneliness / winter-blues card is a felt-need piece. It should **name the feeling plainly** before it invites.
- **The website gets checked first:** "nine out of ten first time guests will visit your church's website before they set foot on
  your church's property" ([Vision Room](https://visionroom.com/tag/ineffective-direct-mail)) [vendor]. rol.church redirects to Church
  Center, so the card's link must land on a page that matches the card (photo, message, "Text us").
- **Follow-up matters more than the mailer.** Only 6% to 10% of first-time visitors return, more when a minister contacts them soon
  ([search summary: Baptist Press](https://www.baptistpress.com/resource-library/news/first-person-boost-up-for-follow-up/print/)) [secondary].
  Plan who answers the texts, how fast (same day), and what they say, before the card mails.
- **Timing:** EDDM lands about **3 to 10 business days** after the post office gets it
  ([4over4](https://www.4over4.com/faqs/delivery-issues/how-long-does-eddm-delivery-take); [Mailpro planner](https://www.mailpro.org/tools/mail-date-planner/)) [vendor];
  Excel ships straight to the Henry post office, which is usually the quick end. Ministry mailers now advise **mailing about two weeks
  earlier** than the old "a few days before" rule ([SermonView](https://sermonview.com/articles/are-mailings-still-effective/)) [vendor].
  No source supported a "land on Tuesday to Thursday" rule. **For a late-Jan to mid-Feb window: card to Excel by about Jan 5, proof
  approved by Jan 12, at the Henry PO about Jan 19 to 23, in homes about Jan 22 to Feb 4.** Avoid a date-specific headline; the
  "text us anytime" ask doesn't expire.
- **Not junk mail:** a personal note, a real local family, no "SALE" look, no clip art, a local address, no "Dear Resident" tone.
  Postcards don't need opening, so they're read more than envelope mail ([Church Marketing Sucks](https://churchmarketingsucks.com/?p=300)) [secondary].

### Safe messaging (because the card talks about depression)

- When mental-health struggles are discussed, include **988** (Suicide & Crisis Lifeline, call or text, 24/7)
  ([Harvard Center for Health Communication](https://hsph.harvard.edu/?p=232262); [SAMHSA 988 key messages](https://www.samhsa.gov/resource/988/988-key-messages)) [study/government].
- Tone: hopeful, "you're not alone", "reaching out is a sign of strength", not clinical
  ([JED Foundation](https://jedfoundation.org/safe-and-effective-messaging/); [Ad Council 988 principles](https://www.adcouncil.org/all-articles/5-principles-to-guide-your-988-outreach-and-messaging-efforts-to-key-populations)) [study].
  The 988 Lifeline lists loneliness and depression among reasons people call ([988lifeline.org](https://988lifeline.org/Support)).
- **For us:** a small line in the address-side footer: "*In crisis? Call or text 988 anytime.*" (9 to 10 pt). It protects the
  church (a church text line is not a crisis line) and shows care. Don't promise 24/7 replies on our number unless that's staffed.

---

## 4. Readability for older readers

- Body type **12 pt minimum, 14 pt preferred** for readers 50+; 16 to 18 pt for low vision
  ([NIA senior-friendly print, archived](https://webarchive.library.unt.edu/web/20090113180926/http://www.nia.nih.gov/HealthInformation/Publications/srfriendly.htm);
  [DC Age-Friendly handout](https://agefriendly.dc.gov/sites/default/files/dc/sites/agefriendly/publication/attachments/Writing%20Handout%20One%20Page.pdf)) [government].
- APH tiers: 12 pt minimum; 14-16 pt "enlarged"; 18 pt+ large print; line spacing 2-4 pt more than the type size; sans serif for body
  ([LCC brand standards, from APH](https://lcc.edu/brand-standards/print-accessibility.html)) [secondary].
- Dark type on a light background reads best; avoid reversed (light-on-dark) small type
  ([MyFonts, typography for older adults](https://www.myfonts.com/a/font/content/the-font-manual/typography-for-older-adults)) [secondary].
- **For us:**
  - Body copy **13 to 14 pt** Montserrat Medium (not Light), leading 17 to 18 pt.
  - Reversed text (white on navy/teal) only at **16 pt and up**, and in Semibold or heavier.
  - **Dancing Script only for one short accent line, 28 pt or larger**. Never for the number, times or address.
  - Gold #f5c542 is a **background/accent color, not a text color on white** (too little contrast). Gold text only on navy.
  - Teal #22779a on white is fine for 14 pt+ (about 4.9:1); navy #1a3a4a on white or #f0f7fa is best (about 11:1).
  - Nothing smaller than **9 pt** anywhere except the printer's indicia.

---

## 5. Tracking responses

The archive's lesson: no 2022-2026 card was tracked; the only known result is one man who said he "came from post card"
(see `eddm/CLAUDE.md`). Use several of these at once; they don't conflict:

1. **Text keyword**: "Text **HOPE** to (309) 364-3165". Any text containing HOPE (or arriving in the mail window from an unknown
   number) is a card response. Keywords also make the first text easier to send ("I don't know what to say"). When Plivo is set up,
   tag those numbers in Planning Center (`Source: EDDM 2027-02 Winter`). Even before Plivo, log each text by hand with that tag.
   Vendors agree: use a unique code, number or QR per campaign ([Click2Mail](https://blog.click2mail.com/2025/08/27/church-postcard-mailers/)) [vendor].
2. **Short link**: `rol.church/hope` (or `rol.church/text`) printed on the card, redirecting to a Church Center page with
   `?utm_source=eddm&utm_medium=postcard&utm_campaign=2027-02-winter-blues`. It only works if the redirect logs it: rol.church is a
   CloudFront redirect today (see `infra/CLAUDE.md`), so add a path rule that keeps the UTM.
3. **QR code** to the same URL with `utm_content=qr`, so QR vs typed link can be told apart.
4. **"Mention this card" / connection card**: add "Got a postcard?" to the first-time guest card or greeter script in Feb-Mar 2027.
5. **Baseline**: count texts and first-time guests for the 4 weeks before and the 6 weeks after the in-home date.

---

## 6. Five layout concepts (front and back)

Shared to all five: landscape 9 x 6.25; **"Text us: (309) 364-3165" on both sides**; Montserrat throughout; one Dancing Script line;
slanted panels rise left to right with rounded corners (house style); the address side's top-right **3.25 x 1.375" stays white**;
River of Life logo plus "Where life begins" small; address "425 University Ave, Henry" and "Sundays 11 AM" on the address side.
Photo: the pastor's family outdoors, pastor in the red shirt. The red is not a brand color, so **keep the brand colors around the
photo cool (navy, teal, light blue)** and let the red shirt be the single warm spot that draws the eye, with gold as the only
other warm accent.

Which side is "front" below = the photo/headline side (page 1 of the PDF). The **address side** = page 2. Tell Excel that page 2
carries the indicia.

### Concept A: "Full-bleed family, slanted message band" (the safest; best for the 2-second sort)

- **Front:** the family photo full bleed across the whole card, faces in the **upper-middle third**. A navy (#1a3a4a, ~90%)
  slanted band across the bottom ~40%, its top edge rising left to right (lower on the left, about 3.4" up; higher on the right,
  about 3.9"). In the band, left-aligned: headline in white Montserrat ExtraBold 44 pt, two lines ("Winter feels long. / You don't
  have to carry it alone."), then a gold (#f5c542) rounded pill: "**Text us: (309) 364-3165**" navy 30 pt.
- **Address side:** white with a light-blue (#f0f7fa) slanted panel on the left 60%. In it: Dancing Script line in teal, 30 pt
  ("We'd love to hear from you."), then a 3-sentence note from Andrew & Chelsea (14 pt), signature in script, then a navy box
  "Need someone to talk to, or someone to pray with you? Text us." + number 36 pt. Right column under the clear zone: small QR
  plus rol.church/hope, "Sundays 11 AM", address, map pin icon. Footer: 988 line at 9 pt.
- **Why:** faces and a big headline are what people see first (Vögele); the number sits right under the faces; dark band gives
  high-contrast white text without putting type over the photo; both sides carry the ask.

### Concept B: "Split card: photo left, words right" (cleanest reading order)

- **Front:** photo fills the **left 55%**, cropped so the family is turned or leaning **toward the right** (toward the words). The
  photo's right edge is a slant that rises left to right. Right 45% is white: small teal kicker in caps ("WINTER BLUES?"), headline
  navy ExtraBold 40 pt ("Not okay lately? / We'd love to listen."), 14 pt subline, then the phone number navy 36 pt with a teal
  "Text us" label and a chat-bubble icon.
- **Address side:** mirror the split. Left 60%: a navy panel with white 16 pt text, "If you need someone to talk to, or someone to
  pray for you, text us. A real person from River of Life will text you back." plus number in gold 34 pt. Right 40% (under the
  clear zone): "Come as you are. Sundays 11 AM", address, small QR, logo.
- **Why:** the faces look toward the message (gaze cueing studies); dark text on white is the most readable for older eyes; reads in
  a Z: faces, headline, number.

### Concept C: "Big words first" (headline-led, photo as a warm insert)

- **Front:** light-blue (#f0f7fa) background. Huge navy headline across the top two-thirds, 54 to 60 pt, 3 to 5 words: "**You're not
  alone this winter.**" A rounded, slanted photo card (about 3.5 x 2.6") of the family tilted slightly, bottom right, with a thin
  white border like a snapshot. Bottom left: teal pill "Text us (309) 364-3165" white 30 pt.
- **Address side:** navy slanted header strip at the very left/bottom (never in the top-right clear zone). Body: "January is hard.
  After the holidays a lot of us feel tired, low, or lonely. If that's you, you don't have to fake being fine." 14 pt. Prayer
  invitation, script signature, number again 36 pt, Sunday time, QR.
- **Why:** if the photo is not strong at a small size, the words carry it; the biggest type on the card names the feeling, which is
  what makes a felt-need mailer work. Most "not junk" of the five: looks like a note, not an ad.

### Concept D: "Text bubble" (makes the action obvious)

- **Front:** family photo full bleed. Over the clear sky/background area (not faces), a large **white chat bubble** with rounded
  corners and a small tail, like a phone message: "Hey, are you doing okay? If you need someone to talk to or pray with, text us."
  in navy 22 pt, and under it the number in teal ExtraBold 34 pt. A slanted navy strip along the bottom with the logo and "River of Life
  Church, Henry".
- **Address side:** a simple phone-screen illustration (rounded rectangle, navy outline) showing a sample text thread: "HOPE" from the
  reader, then a reply "Hi! This is Chelsea from River of Life. Thanks for reaching out. How can we pray for you?" Beside it:
  "1. Text HOPE to (309) 364-3165. 2. A real person texts you back. 3. No pressure, no sales pitch." Then Sunday info, QR, 988.
- **Why:** shows exactly what happens after you text, which removes the biggest barrier for someone who's struggling ("what will
  happen? who will answer?"). Strong for tracking (keyword). Risk: the bubble must not cover faces; needs a photo with open space.

### Concept E: "Letter from the pastor's family" (most personal)

- **Front:** photo in the top 60%, cropped wide; a gold slanted rule under it rising left to right. Below on white: Dancing Script 32 pt
  "From our family to yours," then navy ExtraBold 36 pt headline "Winter can be lonely. Let us pray with you." Then number 32 pt.
- **Address side:** a short handwritten-style note set in Montserrat 14 pt (not script, for readability) on a light-blue panel shaped
  like note paper with rounded corners: 4 to 5 sentences in first person from Andrew & Chelsea, ending in a script signature
  "Andrew & Chelsea Coffield" (28 pt). Below the panel: navy slanted footer with number in gold 34 pt, Sunday 11 AM, address, QR.
- **Why:** readers look for the signature early (Vögele); handwriting-style personal notes beat plain type in tests; the family is the
  message, which fits a small town where people know the pastor's family. Uses more words, so keep the note under 70.

### Which to pick

- **Best all-round:** A (fastest read, works whichever side lands up).
- **Best for older readers:** B (dark on white, big number, simple order).
- **Best for getting the first text:** D (shows what happens next) or A with D's "1-2-3" block on the back.
- Consider printing **A or B for Henry and E for Lacon** (same cost per piece; different art per ZIP is two plates at Excel, ask Julia)
  and compare keyword texts per ZIP.

---

## 7. Spec sheet

| Item | Spec |
|---|---|
| Trim / file size | 9" x 6.25" landscape / **9.25" x 6.5" PDF** with 0.125" bleed on all sides; CMYK, 300 ppi images, fonts outlined or embedded |
| Safe margin | **0.25"** inside trim for all type and faces (0.375" for the phone number and logo) |
| Address-side clear zone | **Top-right 3.25" W x 1.375" H** (5.75" to 9.0" across, 0" to 1.375" down, from trim). Plain white. Excel drops in "\*ECRWSSEDDM\*" / "LOCAL POSTAL CUSTOMER" at about 6.1"-7.7" x 0.25"-0.6" and the NONPROFIT ORG / Homewood IL / Permit No. 130 box at about 8.0"-8.65" x 0.25"-1.05". USPS limits: indicia within 1.625" of the right and 1.375" of the top, at least 0.5" x 0.5", 4 pt caps, 1/8" from edges |
| Page order | Page 1 = photo front. Page 2 = address side. Say so to Excel |
| Front headline | Montserrat ExtraBold/Black **40-60 pt**, 3-10 words, 1-2 lines, tight leading (1.05) |
| Kicker / subhead | Montserrat Bold caps 14-16 pt (tracking +50) / Montserrat SemiBold 18-22 pt |
| Phone number | Montserrat Bold/ExtraBold **30-44 pt** (second-largest type on the card), on its own line, with "Text us" label; on **both** sides |
| Body | Montserrat Medium **13-14 pt**, leading 17-18 pt, max ~60 characters a line, left aligned |
| Reversed text | 16 pt minimum, SemiBold or heavier |
| Script accent | Dancing Script **28-36 pt**, one line or the signature only |
| Fine print (address, 988 line, URL) | **9-11 pt** Montserrat Medium; never under 9 pt |
| QR code | 0.8"-1.0" square, 0.1" quiet zone, address side only, labeled, points to rol.church/hope + UTM |
| Colors | Navy #1a3a4a (text, dark panels), Teal #22779a (labels, pills, 14 pt+ text), Gold #f5c542 (pills, rules, text on navy only), Light blue #f0f7fa (panels), White. Give the printer CMYK builds and check gold on proof |
| Photo | One family photo, faces at least ~1" tall on the front, no text over faces; 300 ppi at final size (a 9.25" bleed-wide photo needs ~2,775 px wide) |
| Must-haves | Text-us line both sides; "Sundays 11 AM"; 425 University Ave, Henry, IL **61537** (check the ZIP on the proof; Fall Fest 2026 printed 61523); logo; 988 line; short link/QR |
