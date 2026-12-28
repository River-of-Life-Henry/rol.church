# Research: a higher-converting Watch Live page (/live)

Researched 2026-12-06. Status: **recommendations, not yet built.** Each item
lists evidence strength, effort and the exact UX, so it can be picked up and
built later. Build every piece with existing components (`Button`,
`ActionCard`, `Section`, `Icon`, `AddToCalendar`, `track()`); see
[../conventions.md](../conventions.md).

Evidence key: **A** independent research (Pew, Lifeway, Barna, NN/g, WCAG),
**B** platform design/docs (Life.Church Church Online Platform,
StreamingChurch.tv, Planning Center, Cloudflare), **C** vendor/practitioner
advice (Resi, Pushpay, Tithe.ly, Text In Church; often unsourced), **O** our
opinion. Effort: S hours · M 1–3 days · L more.

## Who uses /live

Mostly our own people who can't come (sick, travel, caregiving), plus some
people checking us out before a visit.

- Lifeway (2022): 69% of Protestant churchgoers say watching is fine when
  sick; 20% use livestreams to get to know a church before visiting (8% of 65+).
- Lifeway (2023): 5% of church switchers first met their new church through a
  stream; of those, 54% watched 4+ times before visiting.
- Barna (2020): 64% of practicing Christians pray along online, but only 15%
  joined an online prayer meeting; 42% watch with their household.

So: serve the regulars first, and give the occasional newcomer a low-pressure
next step.

## Q1: Should we prompt viewers about prayer?

**Yes, but never as a blocking pop-up.** Use an always-visible inline prayer
card under the player, plus a small non-modal prompt at the prayer/altar time.

Why: the largest free church streaming platform (Church Online Platform) has an
always-available "Request Prayer" button, a "Prayer Moment" the church pushes
at strategic points, and a "Salvation Moment" (B). StreamingChurch.tv has a
private "Need Prayer" button (B). NN/g's usability research says pop-ups are
hated when they interrupt or appear before the user got value; ask at a
relevant moment, in a non-modal panel (A for UX). The altar call is that moment.

**Inline card (always):** directly under the player.
- Heading: "Need prayer? You're not alone."
- Text: "Pastor Andrew and our prayer team read every request and pray over
  each one. Only our pastors and prayer team see what you share."
- `Button form="prayer"`: "Send a prayer request". Secondary only if a real
  person answers during service: "Call or text to pray with someone".
- Small line: "If you're in crisis, call or text 988."

**Timed prompt (once per session):** bottom-right slide-up panel (full-width
bottom sheet on phones), never over the video, video keeps playing, pastor's photo.
- Text: "We're praying right now. Is there something we can pray with you about?"
- Buttons: "Yes — send a request" (prayer form) · "I said yes to Jesus today"
  (salvation response, below) · "Not now" (hide 7 days in `localStorage`).
- `role="dialog"` without `aria-modal`, Esc closes, respects `prefers-reduced-motion`.
- Pulse the floating "How can I pray for you?" button once instead of adding a
  second floating element.
- Timing, options:
  1. **Best (M):** a media volunteer taps a private "Altar time" link that sets a
     flag the page checks every 30–60 s (small JSON/Cloudflare Worker/KV).
  2. **Fallback (S):** time windows, Sunday 11:40 AM–12:30 PM and Wednesday
     7:35–8:00 PM, and only if this browser has watched ≥15 minutes (tune to
     how services actually run).
  3. **Replays:** at ~70% of the recording or 25 minutes watched (Cloudflare
     Stream SDK `timeupdate`).
- Only one overlay at a time: never alongside the "We're live!" popup.

Follow-up: acknowledge every request within 24 hours (C); ideally a personal
text/email from the pastor the same day (O). Have a written plan for crisis disclosures (C).

## Q2: Should we show other people watching?

**No public viewer number and no viewers' faces by default.** Show "watching
together" without a number, and the face of a real host.

Why: low numbers backfire as social proof (peer-reviewed, *Marketing Letters*
2020: low donor counts reduced giving) (A); platforms make the public count
optional and staff still see it (B); raw counts overstate engagement anyway
(PCUSA counts minutes ÷ service length; others count only 30+ minute viewers);
showing viewer faces needs accounts and opt-in and risks exposing minors.

Do instead (O, grounded in B/C):
1. **Host presence:** strip by the player with a greeter/pastor photo: "Pastor
   Andrew is online with you this morning 👋 Say hi →" (to the check-in).
2. **No-number togetherness:** live: "You're worshipping live with the River of
   Life family." Replay: "Last week's service · Join us live Sunday 11 AM."
3. **"I'm here" check-in** (below) so the pastor can greet towns/names from the
   pulpit: real social proof with no embarrassing number.
4. If we ever show a number: only during the live window, only when Cloudflare
   `liveViewers` ≥ ~25, worded as households ("25+ households watching"),
   hidden on error.
5. No public chat unless a trained host staffs every service.

**To check:** whether the Cloudflare Stream player shows a viewer count in our
embed, and whether it can be hidden (docs say live counts are supported by default).

## Prioritized recommendations

| # | Change | Evidence | Effort | UX |
|---|---|---|---|---|
| 1 | Inline prayer card + timed non-modal prayer prompt | B, A | S–M | Above (Q1) |
| 2 | "I'm watching" check-in (digital connect card) | C | S | `ActionCard` under the player: "Watching today? Let us know you're here." → "I'm here 👋" opens a new PCO form (first name, town, optional email/phone; ☐ first time ☐ prayer ☐ call me). Never gate the stream. New `FORMS.watching` key. |
| 3 | Salvation / next-step response | B, C | S | "I said yes to Jesus today" → short PCO form ("We're so glad! Can we send you something to help you start?"); pastor follows up within 24 h. Own analytics event. |
| 4 | Same-day follow-up process | C | M | First-time check-in → same-day personal text/email; day 2 "What to expect if you visit" + Plan a Visit link; weekly for 3–4 weeks (PCO Workflows). |
| 5 | "Remind me" before service | C | S | In the countdown bar and schedule card: `AddToCalendar` (subscribe) labeled "🔔 Remind me"; optional SMS later. |
| 6 | Stronger "Watching from home?" card for prospects | A | S | "Sundays 11 AM at 425 University Ave — someone will save you a seat." + Address/map link (from config). (Originally also "What we believe →"; dropped, the church decided against that page, see [seo.md](seo.md).) |
| 7 | Captions on replays | A (WCAG 1.2.4) / B | S–M | Generate Cloudflare AI captions after each service (API call in `sync_cloudflare_video.rb`); CC button visible. Live: note "Captions available on the replay." |
| 8 | One quiet "Give" link | C | S | Outlined `Button href={GIVING_URL} churchCenter` in an action row under the player: Plan a Visit · Prayer · Give · Past services. No pop-up. |
| 9 | Message outline | C | S | Collapsible "Today's message: title · scripture · 3 points" (from PCO Services if available). |
| 10 | Speed and resilience | C | S | Poster image; load the player iframe only when near the viewport (or on click outside live hours); keep PhoneLive prominent: "Bad connection? Listen by phone." |
| 11 | Watch-on-TV help | A (behavior) / O | S | "Watch on your TV: fullscreen, then AirPlay (iPhone) or Cast (Chrome)." Test AirPlay/Cast in the Cloudflare player first. |
| 12 | Kids content | B | — | Skip unless the kids ministry already produces something. |
| 13 | No public viewer count; host presence instead | A, B | S | Above (Q2) |

One primary ask per moment (O): before service "Remind me", during service
"I'm here", at the altar call "Prayer / Yes to Jesus", after service "Plan your visit".

## Avoid

- Blocking modals over the video, prompts on page load or during the sermon.
- Stacked overlays ("We're live!" + prayer prompt + anything else).
- Low public viewer counts; viewers' names/faces without opt-in.
- An unstaffed public chat.
- Gating the stream behind a form.
- Several competing calls to action at once.
- Counting raw "views" as attendance.
- Promising live prayer when nobody is staffing it.

## Measuring it (GA4 + Clarity, via `track()`)

Key events (mark as GA4 key events): `prayer_request_open`, `checkin_submit`,
`salvation_response_submit`, `plan_visit_click`, `give_click`, `reminder_add`.
Engagement milestones: `live_watch_start`, `live_watch_10m` (an engaged
viewer), `live_watch_30m`, `replay_watch_50pct`, `phonelive_click`,
`youtube_past_click`, each with `service: 'sun'|'wed'` and `mode: 'live'|'replay'`
(register as GA4 custom dimensions; Clarity `set('viewer_mode', …)` to filter recordings).

- Video milestones: Cloudflare Stream SDK `play`/`timeupdate` in `live.astro`,
  each fired once.
- Form submissions happen on Church Center (cross-domain): track opens on our
  site; use PCO form submission counts as the source of truth; if the form can
  redirect after submit, send it to `/thanks?f=prayer` and track there. Add
  "Watched online" to the Plan a Visit form's "How did you hear about us?".
- GA4 funnel: `live_watch_start` → `live_watch_10m` → check-in / prayer / plan a visit.
- Weekly scorecard (O): engaged live households (`live_watch_10m`), average
  concurrent viewers (minutes ÷ service length), check-ins, prayer requests,
  salvation responses, Plan a Visit submits from viewers, % followed up within
  24 h, returning viewers (4-week rolling).
- Traffic is too small for A/B tests: change one thing at a time, compare 6–8
  weeks before/after, annotate the change dates in GA4.

## Caveats

No independent study measures church-livestream page conversion, viewer-count
effects or prayer-prompt timing; the answers rest on platform design consensus
plus general UX and social-proof research. Vendor numbers (Pushpay +46%
giving, Text In Church +10–15% attendance) are marketing. Barna's online
worship data is from 2020.

## Sources

- Life.Church Open: [3 Prayer Resources for Church Online](https://openblog.life.church/3-prayer-resources-for-church-online/), [9 ways to connect with online attenders](https://openblog.life.church/9-ways-to-connect-with-online-attenders)
- Church Online support: [prayer features](https://support.online.church/l/en/article/ufz0csv23o-offline-prayer-features), [private chat](https://support.online.church/l/en/article/v14yf1mhhy-private-chat), [salvation moment](https://support.online.church/l/en/article/vkq3vbp7gq-setting-up-a-salvation-moment), [viewership metric](https://support.online.church/l/en/article/6ye9e5zt7g-adding-removing-viewership-metric), [give moment](https://support.online.church/l/en/article/9rf98bq4gy-setting-up-your-giving-moment)
- StreamingChurch.tv: [features](https://streamingchurch.tv/features), [chat hosts (Feb 2026)](https://streamingchurch.tv/blog/the-digital-front-door-why-chat-hosts-are-your-most-important-team/)
- Resi: [livestream follow-up (Jul 2024)](https://resi.io/?p=3987), [why viewers drop off (Sep 2025)](https://resi.io/?p=5137), [Behind the Screen report](https://resi.io/wp-content/uploads/2023/10/Resi-Behind-the-Screen-Report.pdf)
- Pushpay: [livestream to in-person (2019)](https://pushpay.com/blog/church-livestreams-participation/); Tithe.ly: [digital connect cards](https://get.tithe.ly/blog/digital-connect-cards); NAMB: [evangelistic livestream](https://www.namb.net/resource/4-steps-to-an-evangistic-livestream/); Carey Nieuwhof: [5-step digital framework](https://careynieuwhof.com/how-to-engage-your-people-online-a-5-step-digital-framework-that-works/)
- Lifeway Research: [livestream use (Jun 2023)](https://news.lifeway.com/2023/06/20/churchgoers-still-watch-livestream-services-at-least-occasionally/), [church switchers (Nov 2023)](https://news.lifeway.com/2023/11/09/church-switchers-identify-factors-behind-their-decision-expect-a-lot-from-new-congregation/)
- Pew: [online religious services (Jun 2023)](https://www.pewresearch.org/religion/2023/06/02/online-religious-services-appeal-to-many-americans-but-going-in-person-remains-more-popular/); Barna: [the new Sunday morning (Jun 2020)](https://www.barna.com/research/new-sunday-morning/); PCUSA: [online worship metrics (2022)](https://pcusa.org/news-storytelling/news/2022/11/20/measuring-and-understanding-online-worship-metrics)
- NN/g: [Popups](https://www.nngroup.com/articles/popups/), [overlay overload](https://www.nngroup.com/articles/overlay-overload/), [modal vs nonmodal](https://www.nngroup.com/articles/modal-nonmodal-dialog/); *Marketing Letters*: [negative social proof (2020)](https://link.springer.com/article/10.1007/s11002-020-09540-w)
- Cloudflare Stream: [live viewer count](https://developers.cloudflare.com/stream/getting-analytics/live-viewer-count/), [player parameters](https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/), [captions](https://developers.cloudflare.com/stream/edit-videos/adding-captions/); W3C: [captions (live)](https://www.w3.org/WAI/WCAG21/Understanding/captions-live)
- Planning Center: [form on your website (Church Center modal)](https://help.planningcenter.com/en/integrate-a-form-onto-your-website.html); Microsoft Clarity: [smart events](https://learn.microsoft.com/clarity/smart-events), [client API](https://learn.microsoft.com/clarity/clarity-api)
