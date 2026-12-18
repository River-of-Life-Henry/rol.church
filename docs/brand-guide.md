---
title: River of Life brand and theme guide
scope: website (rol.church / dev.rol.church), Church Center (rolhenry.churchcenter.com), social media (Facebook, YouTube), link previews, printed/slide graphics
audience: people and AI assistants making anything for River of Life
source_of_truth: src/styles/tokens.css (colors, fonts, sizes, slants), src/config/church.ts (facts), src/utils/pagePhotos.ts (photos)
last_verified: 2026-12-07
---

# River of Life brand and theme guide

One look everywhere: the website, Church Center, Facebook, YouTube, link
previews and anything printed or projected. This guide says **what** the brand
is, **why**, **exactly how** (values you can copy) and **how we proved it**.
Rules are written as **DO** / **DON'T** so a person or an AI can apply them
without guessing.

**Designer PDF:** [`brand/guide/River-of-Life-Brand-Guide.pdf`](../brand/guide/River-of-Life-Brand-Guide.pdf)
(31 pages, US Letter) is this guide made print-ready for designers, printers and other tools:
colors with RGB/CMYK, type scales for web/graphics/print/EDDM, slant %/angles, corners, spacing,
components, Church Center, printable calendar and EDDM specs, a one-page quick reference and
`brand/guide/tokens.json`. Rebuild it with `node brand/guide/build/build.cjs` (see `brand/guide/build/`).

How to read this file (for AI tools): every rule is a bullet starting with
**DO** or **DON'T**; every value is in a table or a code block; the machine
copy of the core tokens is the JSON block in [§13](#13-machine-readable-summary).
When this guide and the code disagree, **the code wins** (`src/styles/tokens.css`,
`src/config/church.ts`); fix the guide.

Contents:
1. [Who we are (name, facts, voice)](#1-who-we-are)
2. [Logo](#2-logo)
3. [Color](#3-color)
4. [Type](#4-type)
5. [Shape: nothing is square](#5-shape-nothing-is-square)
6. [Photography](#6-photography)
7. [Icons](#7-icons)
8. [Buttons, forms and pop-ups](#8-buttons-forms-and-pop-ups)
9. [Layout, screens and accessibility](#9-layout-screens-and-accessibility)
10. [Church Center](#10-church-center)
11. [Social media and link previews](#11-social-media-and-link-previews)
12. [Checklists and proofs](#12-checklists-and-proofs)
13. [Machine-readable summary](#13-machine-readable-summary)

---

## 1. Who we are

### Facts (always from `src/config/church.ts`, never retyped)

| Fact | Value | Code |
|---|---|---|
| Name | **River of Life** | `CHURCH.name` |
| Location name | **River of Life - Henry** (with a spaced hyphen) | `docs/conventions.md` §5 |
| Other names people use | River of Life Church, River of Life - Henry, ROL Henry | `CHURCH.alternateNames` |
| Slogan | *Where life begins* | `CHURCH.slogan` |
| Pastors | Andrew and Chelsea Coffield (Senior Pastor: Andrew Coffield) | `CHURCH.pastors`, `utils/pastor.ts` |
| Denomination words | **Pentecostal**; member of the United Pentecostal Church International (UPCI) | `CHURCH.fellowship` |
| Address | 425 University Ave, Henry, IL 61537 | `utils/locations.ts` |
| Phone / email | (309) 364-3165 · info@rol.church | `CHURCH.phone`, `CHURCH.email` |
| Services | Sunday 10 AM Christian Education, 11 AM Worship; Wednesday 7 PM Bible Study (Central) | `SERVICE_TIMES` |
| Kids / youth | Kids through age 11 (Sunday); Youth 12–18 (Wednesday) | `SERVICE_TIMES`, `YOUTH_TIME` |
| Website | https://rol.church (now https://dev.rol.church) | `SITE_URL` |
| Church Center | https://rolhenry.churchcenter.com | `CHURCH_CENTER_URL` |
| Facebook / YouTube | https://www.facebook.com/rolhenry · https://www.youtube.com/@rol-henry | `SOCIAL` |

- **DO** write "Pentecostal". **DON'T** write "Apostolic" (decided by the
  church; `docs/conventions.md` §7, enforced in SEO text).
- **DO** write "River of Life - Henry" when naming the place. **DON'T** write
  "ROL" in public text except where space forces it (hashtags, file names).
- **DON'T** mention the Chillicothe campus anywhere except `/chillicothe` and
  its own events (`docs/conventions.md` §5).
- **DON'T** type a phone number, address, time or link into a page or a
  graphic by hand; read it from config so one change updates everything.

### Voice

Warm, plain, hopeful, short. A neighbor inviting a neighbor, not an
institution announcing.

| DO | DON'T |
|---|---|
| "We'd love to meet you." | "Visitors are encouraged to complete the guest form." |
| "Before you go, may we pray for you?" | "Submit your prayer request now!" |
| "Sunday 11 AM" | "Sunday at 11:00 a.m. CST" |
| "Find your people" | "Join one of our many small group opportunities" |
| "Not sure? Just come. You're welcome." | Insider words: "altar call", "UPCI", "Oneness" in headlines |
| One clear next step per screen | Five buttons competing for attention |

- **DO** use second person ("you"), contractions, sentence case for body text.
- **DO** use Title Case for short titles and buttons ("Plan Your Visit", "Get Directions").
- **DO** lead with the person's benefit ("Save a seat"), then the detail.
- **DON'T** pressure, guilt or use countdown urgency outside real service times.
- **DON'T** invent content. Missing Planning Center content is shown as a red
  helper (`<MissingContent>`), never papered over (`docs/conventions.md` §5b).
- **Proof read:** "prayer-answering God" (not "pray answering"), "Senior Pastor
  Andrew Coffield" (title, then name, with a space; see the 2026-12-07 fix in
  `PrayerPopup.astro`).

---

## 2. Logo

The logo is a circle: a gold-and-blue river landscape (the Henry bridge over
the Illinois River) with "RIVER of LIFE" in teal beside it.

| File | Use | Size |
|---|---|---|
| `public/logo.webp`, `public/logo.png` | Website header (full logo) | — |
| `public/logo-icon.webp` | Small circle mark (header icon) | 3.6 KB |
| `public/favicon.ico`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-mask.png` | Browser tabs, home-screen icons (`site.webmanifest`) | made by `scripts/make-icons.py` |
| `brand/church-center/logo-light.png` | Church Center, light mode | 1024×1024, transparent corners |
| `brand/church-center/logo-dark.png` | Church Center, dark mode (white rim so the edge shows) | 1024×1024 |
| `public/og-default.jpg` | Default link-preview card | 1200×630 |

- **DO** keep the logo's original colors, including its brighter teal
  `#2d9cca`. The logo is artwork; the darker UI teal (§3) is for text and
  buttons only.
- **DO** give it clear space of at least ¼ of its height on every side.
- **DO** use the dark-mode file on navy or black.
- **DON'T** stretch, recolor, outline, add shadows, rotate or put it on a busy
  photo without a navy panel behind it.
- **DON'T** put a white square behind the circle (the old Church Center upload
  did; fixed 2026-12-07 with transparent corners).
- **DON'T** redraw the wordmark in another font.

---

## 3. Color

### The palette (from `src/styles/tokens.css`)

| Token | Hex | Role | Use it for |
|---|---|---|---|
| `--color-teal` | `#22779a` | **Primary** | Buttons, links, icons, the countdown bar, the form-pop-up spinner |
| `--color-teal-dark` | `#1b5d79` | Primary, pressed | Button hover, link text, gradients' dark end |
| `--color-teal-light` | `#54b2d9` | Primary on dark | Teal text on navy (footer links, dark panels) |
| `--color-gold` | `#f5c542` | **Accent** | Hello bar, "Plan a Visit" button, featured-event stripe, script lines on photos |
| `--color-navy` | `#1a3a4a` | **Ink / dark** | Headings, body text, footer, scrolled header, dark panels, close buttons |
| `--color-navy-light` | `#2a4a5a` | Dark, second | Mobile menu gradient |
| `--color-text` | `#1a3a4a` | Body text | Paragraphs |
| `--color-text-light` | `#4a6a7a` | Muted text | Lead paragraphs, captions, "No thanks" |
| `--color-bg` | `#ffffff` | Page | Page background |
| `--color-bg-alt` | `#f0f7fa` | Light panel | Alternate sections, cards, spinner track |
| `--color-missing` | `#b3261e` | Missing-content red | The red "fill this in" helpers (dev site only) and the printable calendar's check copy. Never in public design |
| (logo only) | `#2d9cca` | Logo teal | The logo artwork. Not for UI |
| (not a token yet) | `#e0a420` | Gold hover | Hover on gold buttons |

Proportion: mostly white and light blue, navy for words, teal for the thing
to tap, a touch of gold for "new / featured / start here". Roughly
60 white/light · 25 navy · 10 teal · 5 gold.

### Why the teal changed (2026-12-07)

The brand teal used to be the logo's `#2d9cca`. White text on it measured
**3.13:1**, below the **4.5:1** that WCAG AA requires for normal text, so
buttons were hard to read for many people (and Lighthouse flagged it). Same
hue, deeper: `#22779a` gives **5.03:1**. The logo keeps its original color.

### Contrast proofs (WCAG 2.x relative luminance, computed 2026-12-07)

| Text | on Background | Ratio | AA normal text (4.5) | AA large/bold UI (3.0) |
|---|---|---|---|---|
| White `#ffffff` | Teal `#22779a` | 5.03:1 | PASS | PASS |
| White `#ffffff` | Teal dark `#1b5d79` | 7.27:1 | PASS | PASS |
| Teal `#22779a` | White `#ffffff` | 5.03:1 | PASS | PASS |
| Teal `#22779a` | Light blue bg `#f0f7fa` | 4.65:1 | PASS | PASS |
| Teal dark `#1b5d79` | White `#ffffff` | 7.27:1 | PASS | PASS |
| Teal light `#54b2d9` | Navy `#1a3a4a` | 5.00:1 | PASS | PASS |
| White `#ffffff` | Navy `#1a3a4a` | 12.01:1 | PASS | PASS |
| Navy `#1a3a4a` | Gold `#f5c542` | 7.41:1 | PASS | PASS |
| Text light `#4a6a7a` | White `#ffffff` | 5.78:1 | PASS | PASS |
| Text light `#4a6a7a` | Light blue bg `#f0f7fa` | 5.34:1 | PASS | PASS |
| Gold `#f5c542` | Navy `#1a3a4a` | 7.41:1 | PASS | PASS |
| Red live text `#ff7a7a` | Navy `#1a3a4a` | 4.76:1 | PASS | PASS |
| White `#ffffff` | Missing red `#b3261e` | 6.54:1 | PASS | PASS |
| Missing red `#b3261e` | White `#ffffff` | 6.54:1 | PASS | PASS |
| White `#ffffff` | Church Center theme now `#1a7ba8` | 4.73:1 | PASS | PASS |
| White `#ffffff` | Logo teal `#2d9cca` | 3.13:1 | **FAIL** | PASS |
| White `#ffffff` | Gold `#f5c542` | 1.62:1 | **FAIL** | **FAIL** |
| Teal `#22779a` | Navy `#1a3a4a` | 2.39:1 | **FAIL** | **FAIL** |

Re-run any pair: the formula is in `docs/brand-guide.md` §12 ("Proof a color").
Lighthouse accessibility on every tested page: **100** after the change
(mobile, 2026-12-07).

### Color DO / DON'T

- **DO** use the CSS variable (`var(--color-teal)`), never the hex, in site code.
- **DO** put **navy** text on gold (gold buttons, hello bar).
- **DO** use `--color-teal-light` for teal text on navy.
- **DO** underline links inside paragraphs (color alone isn't enough; WCAG 1.4.1;
  `main p a:not([class])` in `base.css`).
- **DON'T** put white text on gold (1.62:1) or on the logo teal (3.13:1).
- **DON'T** put teal text on navy (2.39:1); use teal-light.
- **DON'T** use pure red `#ff0000` for text on navy (3.0:1); the live badge uses `#ff7a7a`.
- **DON'T** add new colors. If you need one, add a token to `tokens.css` with
  its contrast proof and update this guide.

---

## 4. Type

| Role | Font | Weight | Where |
|---|---|---|---|
| Everything (headings, body, buttons) | **Montserrat** (variable, self-hosted) | 400 body, 600 headings and buttons, 700 strong titles | `--font-sans` |
| Warm accent line | **Dancing Script** | 400–500 (graphics use 600–700) | `--font-script`, `.script-font`: subtitles, scripture, "Bring a friend!", taglines, the gold line above titles on graphics |

Files: `public/fonts/montserrat-latin(-ext).woff2`,
`dancing-script-latin(-ext).woff2`, declared in `src/styles/fonts.css`,
`font-display: swap`. Self-hosted since 2026-12-07 (Google Fonts delayed the
first paint ~0.85 s on a phone).

- **DO** use one Dancing Script line at most per block, as a kicker above or
  below a Montserrat title (e.g. *Welcome home* / **River of Life**).
- **DO** keep body text ≥ 16px on the web and ≥ 12px absolute minimum
  (`docs/mobile.md`); on graphics, titles 130–170px and lines ≥ 60px in a
  1920px-wide image (it shows ~390px wide on a phone).
- **DO** use `font-variant-numeric: tabular-nums` for numbers that tick
  (the /live countdown) so they don't jiggle.
- **DON'T** set paragraphs, buttons or form labels in Dancing Script.
- **DON'T** use ALL CAPS for more than 2–3 words (badges like "LIVE NOW",
  "FEATURED EVENT" are the exception).
- **DON'T** load Google Fonts or another font file.

---

## 5. Shape: nothing is square

The pastor doesn't like square edges. **Everything slants, rising from left to
right**, parallel to the page headers' bottom edge, and keeps **rounded
corners** on the two corners the slant leaves square.

| Token / class | Value | Use |
|---|---|---|
| `--hero-slant` | `clamp(28px, 5vw, 72px)` | Page headers' bottom edge (`.slant-bottom`) |
| `--section-slant` | `clamp(20px, 3vw, 44px)` | Full-width colored sections (`.slant-section`) |
| `--box-slant` | `16px` (8px with `.slant-box-sm`) | Cards, boxes, pop-ups (`.slant-box`) |
| `--box-radius` / `--box-radius-sm` | `0.875rem` / `0.5rem` | The rounded corners on slanted boxes |
| Polygon | `polygon(0 S, 100% 0, 100% calc(100% - S), 0 100%)` | Top and bottom slant, S = slant |

Examples on the site: page headers, event cards, home hero cards, hello bar,
footer top, header menus, the "Watch live?", prayer and form pop-ups.

- **DO** use `.slant-box` on every card, panel and pop-up; pad it by the
  slant plus your padding: `padding: calc(var(--box-slant) + 1.25rem) 1.5rem`.
- **DO** use a fill or a left stripe (`border-left: 6px solid var(--color-gold)`)
  to set a box apart.
- **DO** get a shadow on a slanted box with `filter: drop-shadow(...)` on its
  parent (clip-path cuts `box-shadow`); the form pop-up does this.
- **DON'T** draw a full outline/border on a slanted box (the slant cuts it).
- **DON'T** square anything off, and don't set `border-radius: 0` on a slanted box.
- **DON'T** overlap a page header or hide anything under the fixed header
  (pad with `var(--header-offset)`).
- **Print** (the printable calendar, `docs/printable-calendar.md`): same `.slant-box` classes, but
  draw the shadow as a shape under the box (a copy of the slant nudged down, navy at ~24%), not
  `filter: drop-shadow`: Chrome prints filtered content as a picture (blurry text, no fonts).
- Graphics (Church Center, social) carry the same slant: a slanted navy panel
  over the photo, rising left to right.

Full rules and gotchas: [styles.md → Slants](styles.md#slants).

---

## 6. Photography

**Real River of Life people, smiling, from the last 3 years.** That's the
brand more than any color.

- **DO** use photos of our own people: faces visible, smiling, real moments
  (baptisms, picnics, kids' events, worship, people at the River of Life sign).
- **DO** keep faces in frame at every size: photos carry face data
  (`src/data/photo_faces.json`, Apple Vision) and `FaceFrame` moves each photo
  so every main face, with headroom, stays visible. New photos: run
  `design/church-center/faces.swift` (see `docs/recipes.md`).
- **DO** pick page photos in `src/utils/pagePhotos.ts` (`PHOTOS`, `PAGE_HERO`).
- **DO** use the WebP twin on the web (`<Photo>`, `bgImage()`); ~40% smaller.
- **DON'T** use a photo of people older than **3 years** (`PHOTO_MAX_AGE_YEARS = 3`
  in `src/utils/images.ts`; `npm run build` fails, `scripts/check-photos.mjs`).
  Logos and buildings are exempt.
- **DON'T** use stock photos, backs of heads, slides/graphics as photos, empty
  rooms, or blurry/dark shots.
- **DON'T** show the same photo twice: each photo has a visual fingerprint
  (`scripts/photo_fingerprint.rb`, cached in `src/data/photo_fingerprints.json`)
  and the syncs keep one copy (verified 2026-12-07: 100 duplicate Planning
  Center copies removed, 2 Facebook repeats left out; 285 unique photos).
- **DON'T** crop a head off. If a synced photo does, re-crop at the source
  (daily sync with `fb_recrop = 1`); the build warns.

Photo sources: Facebook page posts → `scripts/sync_facebook_photos.rb`
(face-cropped to 16:9, `public/hero/fb_YYYYMMDD_*.jpg`); Planning Center team
and group photos; hand-added frames (`stream_*`).

---

## 7. Icons

- **DO** use icons from `src/utils/icons.ts` through `<Icon name="…">` (24×24
  viewBox, `fill="currentColor"`, hidden from screen readers; the words beside
  it carry the meaning).
- **DO** keep icons the same color as their text, or white in a gold circle on
  graphics (Church Center tiles).
- **DON'T** paste inline `<svg>`s, emoji as icons, or icons from another set.
- Need a new one? Add it to `icons.ts` (Material-style 24px path), e.g. `close`
  was added 2026-12-07 for the pop-up close button.

---

## 8. Buttons, forms and pop-ups

### Buttons (`src/styles/buttons.css`, render with `<Button>`)

| Kind | Look | Use for |
|---|---|---|
| `.btn` | Teal `#22779a`, white text, weight 600, radius 0.375rem, lifts 1px on hover, darker teal | Most actions |
| `.btn-large` / `.btn-cta` | Bigger, radius 0.5rem | The one main action on a section |
| `.btn-gold` | Gold, **navy** text, hover `#e0a420` | "Plan a Visit" and other first-step actions |
| `.btn-ghost` | Transparent, 2px white inset outline | On dark photos/panels |

- **DO** make every button ≥ 44×44px on phones (`--tap`).
- **DO** use a verb + object: "Plan Your Visit", "Share a prayer request",
  "Get Directions", "Watch Live".
- **DON'T** use vague labels ("Click here", "Submit", "Open Henry in Google
  Maps"; changed to "Get Directions" 2026-12-07).
- **DON'T** put two primary buttons side by side; make one a link or ghost.

### Form pop-up (`src/components/layout/FormModal.astro`)

Every Planning Center form and giving opens in **our** pop-up, not Planning
Center's:

| Part | Spec |
|---|---|
| Box | `.slant-box`, `--box-slant: 18px`, rounded corners, white; width `min(540px, 100vw - 2rem)`; drop shadow `0 20px 40px rgba(0,0,0,.35)`; backdrop `rgba(10,25,35,.6)` + 3px blur |
| Photo | 200px tall (150px phones, 96px short screens), slanted bottom edge, framed on faces. Order: the link's `data-form-photo` → the link's own photo → its card's photo → the page header photo → the form's photo (`utils/formPhotos.ts`) |
| Close | Navy circle with a white rim, 44px, top right, never scrolls away; Escape and a click outside also close |
| Form | Church Center's page, cropped to the inside of its 480px card (no second card, no black border) and sized to the whole form, so the pop-up scrolls as one page (`config/churchCenterForms.json`, measured) |
| Phones (≤480px) | Full-screen sheet; the form is laid out at 480px and scaled to fit (~0.82 on a 390px phone). Church Center's form pages overflow below 480px, which is why Planning Center's own pop-up gives up on phones |
| Spinner | Teal on light blue while the form loads |

Limits we can't change from the website: the form's fields, font (system UI)
and submit-button color are Church Center's. The button color comes from the
**Church Center theme color** (§10).

### Other pop-ups

| Pop-up | When | Look |
|---|---|---|
| "Watch live?" (`LivePopup`) | A service starts while someone's on the site | Slanted box, red LIVE NOW pill, teal "Watch Live", "Not now" |
| "May we pray for you?" (`PrayerPopup`) | Desktop only, mouse leaves through the top, after 25 s or 2 pages, once per visit / 30 days, never after the prayer form was opened, never during a service; 50/50 holdout | Slanted box, pastor photo in a teal ring, navy title, teal button, "No thanks" |

- **DO** use a native `<dialog>` with `showModal()` (focus moves in, Escape
  closes, focus returns).
- **DO** offer one clear action and a plain way out ("Not now", "No thanks").
- **DON'T** show two pop-ups at once, pop up on arrival, or pop up on phones
  for exit intent (Google's back-button-hijacking spam policy; see
  `docs/research/exit-intent-popup.md`).

---

## 9. Layout, screens and accessibility

Breakpoints (only these five; `src/config/breakpoints.json`, enforced by the build):

| Name | max-width | Devices |
|---|---|---|
| xs | 375px | iPhone SE/mini, small Android |
| sm | 480px | Most phones (390–430) |
| md | 768px | iPad mini portrait, phones landscape |
| lg | 1024px | iPads, small laptops; hamburger menu |
| xl | 1280px | Laptops |

Every visual check tests 13 sizes: 360, 375, 390, 430, 481, 667 (landscape),
768, 820, 1024, 1025, 1280, 1440, 1920.

- **DO** test pop-ups and forms at all 13 sizes (proof: §12).
- **DO** keep one `<h1>` per page, headings in order (h1 → h2 → h3).
- **DO** keep layout from jumping: reserve space for anything that appears
  later (the /live status bar has a fixed height; CLS 0.119 → 0).
- **DON'T** let anything scroll sideways, or hide under the fixed header.

---

## 10. Church Center

Church Center (https://rolhenry.churchcenter.com) is Planning Center's app and
site for events, groups, sign-ups, giving and forms. Its look is set in
Planning Center → Publishing → Customize, and it has **no custom HTML, CSS or
fonts**: the brand comes in through the theme color, the logos and **images**.
Full reference: `design/church-center/README.md` and `design/church-center/API.md`.

| Setting | Now (2026-12-07) | Recommended |
|---|---|---|
| Theme color (light and dark, Auto off) | `#1A7BA8` (white 4.73:1, passes) | `#22779A` to match the site's new teal (white 5.03:1). Change by hand in Publishing → Customize |
| App header color | Theme | Theme |
| Logos | `brand/church-center/logo-light.png` / `logo-dark.png` | same |
| Navigation | Home · Events · Give · Groups · More | same |

Graphics (made by `design/church-center/render.cjs` from `graphics.json`; it
reads colors from `src/styles/tokens.css` at render time, so re-rendering picks
up the new teal):

| Kind | Size | Layout |
|---|---|---|
| header | 1920×1080 | Photo, slanted navy panel, gold Dancing Script kicker, big white Montserrat title |
| banner | 1920×720 | Same, plus a pill "button" drawn in (teal, or gold with navy text) |
| tile | 1080×1080 | Photo, title, icon in a gold circle |
| choice | 1920×400 | No photo; title + icon |
| cover | Facebook page 1640×624 (text in middle 1240×560), Facebook group 1640×856 (middle 1200×700), YouTube 2560×1440 (middle 1546×423) | Same style, text in the safe area |

- **DO** use real photos and the same slanted navy panel on every graphic, so
  it works in light and dark mode.
- **DO** use an Image block (never cropped) for branded graphics; Section
  header images crop by device.
- **DO** set alt text on every image (from `graphics.json`).
- **DON'T** rely on text in Church Center's own blocks for style; the theme
  color is the only style control.
- **DON'T** hammer Planning Center: the church's login gets blocked after too
  many requests. Design offline; load PCO/Church Center pages only when needed.
- Forms: Planning Center forms have **no image setting**, and the API can't
  edit forms (Form/FormField are read-only, `can_update: false`; People API
  docs 2026-10-05). Form wording is changed by hand in People → Forms.

---

## 11. Social media and link previews

### Facebook and YouTube

| Asset | Size | File |
|---|---|---|
| Facebook page cover | 1640×624, text in middle 1240×560 | `design/church-center/out/facebook-page-cover.jpg` |
| Facebook group cover | 1640×856, text in middle 1200×700 | `out/facebook-group-cover.jpg` |
| YouTube banner | 2560×1440, text in middle 1546×423 | `out/youtube-banner.jpg` |
| Profile picture | The circle logo (`icon-512.png`) | — |

Showcase with phone/desktop/TV frames: `design/social/index.html`
(deployed only as the private preview `/preview/social/`, noindex).

- **DO** post real photos of our people; they feed the website too (the
  Facebook sync takes smiling, well-framed photos for page headers).
- **DO** use the kicker + title pattern on graphics: *Welcome home* / **River of Life**.
- **DO** keep text inside the safe area (it's cut on phones otherwise).
- **DON'T** post graphics with tiny text (they show ~1/5 size on phones).
- **DON'T** use the old teal `#2d9cca` behind white text in new graphics.

### Link previews (when someone shares a rol.church link)

Every page has a branded 1200×630 JPEG card (`src/utils/shareCards.ts`,
rendered at build): the page's header photo, a Dancing Script kicker, the
title; events show date, time and place. Full spec:
[research/social-sharing.md](research/social-sharing.md).

- **DO** keep cards 1200×630 JPEG, 60–120 KB (WhatsApp fails above ~300 KB;
  the build fails above 300), text in the left 560px.
- **DON'T** use WebP for `og:image` (LinkedIn).

---

## 12. Checklists and proofs

### Before you ship anything visual

- [ ] Colors are tokens; every text/background pair is in the §3 table as PASS.
- [ ] Fonts are Montserrat (+ one Dancing Script line at most).
- [ ] Boxes slant left-to-right with rounded corners; no full outlines.
- [ ] Photos are our people, smiling, ≤ 3 years old, faces in frame, no repeats.
- [ ] Buttons: verb + object, ≥ 44px tall on phones, one primary per section.
- [ ] Words: Pentecostal, River of Life - Henry, facts from config, no typos.
- [ ] Works at all 13 test sizes; nothing scrolls sideways; no layout jump.

### Proofs on file (2026-12-07)

| Claim | How it was checked | Result |
|---|---|---|
| New teal passes AA | WCAG formula (below) | white on `#22779a` 5.03:1 |
| Site accessibility | Lighthouse 13.7 mobile, /, /about, /events, /give, /next-steps/visit, /live | 100 on every page checked |
| /live no layout shift | Lighthouse CLS | 0.119 → 0.000 |
| Pop-ups at every size | Playwright, 13 sizes × 7 forms + 2 pop-ups (`tools/visual-diff/popup-audit.js`) | see the audit output; box on screen, close ≥ 44px, photo loaded, form ≥ 250px tall |
| Form card crop | Church Center layout measured at 380/480/560/640px wide | card always 480px wide, 50px from top, 1px border |
| No duplicate photos | `PhotoFingerprint` on 388 photos; GitHub sync run 47910325312 | 100 copies removed, 2 repeats excluded |

### Proof a color

```python
def lum(h):
    r, g, b = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
def contrast(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)
print(round(contrast('#ffffff', '#22779a'), 2))  # 5.03
```

Normal text needs ≥ 4.5, large text (≥ 24px, or ≥ 18.66px bold) and UI
parts ≥ 3.0 (WCAG 2.2 SC 1.4.3 / 1.4.11: https://www.w3.org/TR/WCAG22/#contrast-minimum).

### Tools

| Check | Command |
|---|---|
| Build + all checks (assets, SEO, photo age, breakpoints, faces) | `npm run build` |
| Every page, every size, pixel diff | `docs/visual-testing.md` |
| Phone tap targets / text size | `node tools/visual-diff/mobile-audit.js` |
| Nothing under the header | `node tools/visual-diff/header-audit.js` |
| Slanted boxes keep their radius | `node tools/visual-diff/slant-radius-audit.js` |
| Pop-ups and forms at every size | `node tools/visual-diff/popup-audit.js` |
| Re-measure Church Center forms after editing one | `node tools/visual-diff/measure-forms.js` |
| Tracking reaches GA4, Clarity, Meta | `node tools/visual-diff/tracking-audit.js` |

---

## 13. Machine-readable summary

```json
{
  "brand": "River of Life",
  "location_name": "River of Life - Henry",
  "slogan": "Where life begins",
  "say": ["Pentecostal", "River of Life - Henry"],
  "never_say": ["Apostolic"],
  "colors": {
    "teal": "#22779a",
    "teal_dark": "#1b5d79",
    "teal_light_on_navy": "#54b2d9",
    "gold": "#f5c542",
    "gold_hover": "#e0a420",
    "navy": "#1a3a4a",
    "navy_light": "#2a4a5a",
    "text": "#1a3a4a",
    "text_light": "#4a6a7a",
    "bg": "#ffffff",
    "bg_alt": "#f0f7fa",
    "missing_red_helpers_only": "#b3261e",
    "logo_teal_artwork_only": "#2d9cca"
  },
  "text_on": {
    "teal": "#ffffff",
    "teal_dark": "#ffffff",
    "navy": ["#ffffff", "#54b2d9", "#f5c542"],
    "gold": "#1a3a4a",
    "white": ["#1a3a4a", "#4a6a7a", "#22779a", "#1b5d79"]
  },
  "never_text_on": {
    "gold": "#ffffff",
    "navy": "#22779a",
    "logo_teal": "#ffffff"
  },
  "fonts": {
    "sans": "Montserrat 400/600/700",
    "script": "Dancing Script 400-700, one accent line max"
  },
  "shape": {
    "rule": "everything slants rising left to right; slanted boxes keep rounded corners",
    "box_slant_px": 16,
    "box_radius_rem": 0.875,
    "hero_slant": "clamp(28px, 5vw, 72px)",
    "section_slant": "clamp(20px, 3vw, 44px)",
    "polygon": "polygon(0 S, 100% 0, 100% calc(100% - S), 0 100%)"
  },
  "photos": {
    "people": "real River of Life people, smiling, faces visible",
    "max_age_years": 3,
    "no": ["stock", "backs of heads", "slides", "duplicates"]
  },
  "tap_target_px": 44,
  "breakpoints_px": [375, 480, 768, 1024, 1280],
  "church_center_theme_color": { "now": "#1A7BA8", "recommended": "#22779A" },
  "graphic_sizes": {
    "church_center_header": [1920, 1080],
    "church_center_banner": [1920, 720],
    "church_center_tile": [1080, 1080],
    "facebook_page_cover": [1640, 624],
    "facebook_group_cover": [1640, 856],
    "youtube_banner": [2560, 1440],
    "share_card": [1200, 630]
  }
}
```
