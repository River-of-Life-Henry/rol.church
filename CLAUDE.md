# River of Life Church Website - AI Context

> **Current status (live since 2026-12-18):** this Astro site **is rol.church**, hosted on
> **AWS S3 + CloudFront** (GitHub Pages is off). **Push to `main` → https://dev.rol.church** (hidden
> test copy); **push a git tag → https://rol.church** (tag code + latest synced data). US visitors
> only; access logs + CloudTrail in `rol-church-logs`. Everything: **[`infra/site/README.md`](infra/site/README.md)**.
> Old Church Center redirect and the Nov 2026 ACM `CAA_ERROR` incident: [`infra/CLAUDE.md`](infra/CLAUDE.md).

This is the official website for **River of Life Church**, a Pentecostal church in Henry, IL.

**Live URL:** https://rol.church
**Dev URL:** https://dev.rol.church (hidden test copy, every push to `main`)
**Repository:** https://github.com/River-of-Life-Henry/rol.church

## Technology Stack

- **Framework:** Astro 5.x (static site generator)
- **Styling:** CSS-in-JS with scoped and global styles
- **Data Sync:** Ruby scripts pulling from Planning Center API
- **Deployment:** AWS S3 + CloudFront via GitHub Actions (`deploy.yml`: main → dev, tag → prod)
- **Analytics:** Google Analytics 4, Microsoft Clarity, Meta Pixel
- **Error Monitoring:** Bugsnag (client-side, sync scripts)
- **Webhooks:** AWS Lambda (Ruby 3.4) via Serverless Framework
- **Video:** Cloudflare Stream for service recordings

## Developer docs (read these)

Full, verbose docs live in **[`docs/`](docs/README.md)**: keep them current with every change.

| Doc | Covers |
|---|---|
| [`docs/conventions.md`](docs/conventions.md) | House rules: components first, nothing hardcoded, nothing square, recent real photos, verify before shipping |
| [`docs/architecture.md`](docs/architecture.md) | Folder map, every page and what it's built from, data flow, build/deploy |
| [`docs/components.md`](docs/components.md) | Every component: props tables, examples, where used; how scoped styles pass into components |
| [`docs/styles.md`](docs/styles.md) | Tokens, global classes (buttons, layout, slants), breakpoints, scoped-style gotchas |
| [`docs/config-and-data.md`](docs/config-and-data.md) | `config/church.ts`, `utils/*`, synced `data/*.json` shapes |
| [`docs/recipes.md`](docs/recipes.md) | Step-by-step: add a page/section/button/form/icon/photo/menu item/component/style/tracking |
| [`docs/visual-testing.md`](docs/visual-testing.md) | `tools/visual-diff`: screenshot every page and pixel-diff before/after |
| [`docs/analytics.md`](docs/analytics.md) | GA4 (property 514380110), Clarity (uby5dkdz7o), Meta Pixel IDs and access; what's tracked; how to answer "who used the site, when" with the MCP tools |
| [`docs/phone-plivo.md`](docs/phone-plivo.md) | The church phone number (309) 364-3165: held in Plivo, how to log in |
| [`eddm/CLAUDE.md`](eddm/CLAUDE.md) | EDDM postcard mailings: every campaign since 2022, printer (Excel Printing & Mailing) process, routes, costs, USPS nonprofit authorization, lessons. `*/private/` (invoices, tax docs) is git-ignored |
| [`design/church-center/API.md`](design/church-center/API.md) | Church Center pages (Home, Next Steps, Subscribe; **graphics only**, no text blocks): **rebuild from scratch** recipe, Publishing API reference, block fields/limits, `pco/pages.js` (pages as code), `graphics.json` → `render.cjs` graphics, `make-map.py`, `label-sizes.py`. **Scripts save drafts only; a person publishes** |

## Project Structure (summary; details in docs/architecture.md)

```
src/
├── config/church.ts     Church facts: phone, email, SITE_URL, socials, giving, FORMS, SERVICE_TIMES
├── styles/              Global CSS (tokens, base, layout, buttons, slant), imported by Base.astro
├── layouts/Base.astro   <head>/SEO/JSON-LD + Header, HelloBar, LivePopup, Footer, FormModal, PrayerPopup, EventTracking
├── components/
│   ├── ui/              Generic building blocks: Icon, Button, Photo, Section, SectionIntro,
│   │                    SignupSection, CardGrid, ActionCard
│   ├── shared/          Site widgets: PageHero, PhotoPair, EventsFeed (THE events widget),
│   │                    EventList, EventCard, AddToCalendar (THE calendar button), GroupCard, LeaderCards (THE way to show people), PersonPhoto
│   ├── layout/          Every page: Header, Footer, HelloBar, LivePopup, PrayerRequestButton,
│   │                    FormModal, PrayerPopup, Analytics, EventTracking
│   └── home/            Home only: HeroSlider, HeroCards, ServiceInfoBar, AboutSection, TestimonialsCarousel
├── pages/               One file per URL
├── utils/               icons, analytics (track), images (webp), pagePhotos, locations, calendar,
│                        liveSchedule, eventFilters, eventGroups
└── data/                Synced JSON (DO NOT EDIT)
scripts/                 Ruby sync scripts (scripts/SCRIPTS.md) + check-assets.mjs
tools/visual-diff/       Screenshot + pixel-diff tool
docs/                    Developer docs
webhooks/, infra/        Lambda webhook handler; domain/redirect infrastructure
```

## Key rules for code (details in docs/conventions.md)

- **Component/widget/global heavy (David's standing preference):** break every part, section,
  widget and button into a component and reuse it; extract anything that appears twice; extend
  with a prop instead of copying. Centralize data: facts in `config/church.ts`, addresses in
  `utils/locations.ts`, icons in `utils/icons.ts` (`<Icon>`, never an inline `<svg>`), photos in
  `utils/pagePhotos.ts` (`<Photo>`), analytics via `utils/analytics.ts` `track()`, shared CSS in
  `src/styles/`. No hardcoded phone numbers, URLs, form ids, hex colors or copied CSS.
- **Events:** only ever rendered by `EventsFeed` → `EventList` → `EventCard`. Events page top, in
  order: header photo with "Everyone is welcome at every event. Bring a friend!"; featured
  event(s) below the header (never overlapping it); one toolbar (group links | subscribe
  button); months. A featured event is always the same navy-and-gold `EventCard`.
- **Add to Calendar / Subscribe:** only `AddToCalendar`; every label subscribes to the whole
  River of Life calendar ("Subscribe to <Group> Events Calendar" on group pages).
- **Nothing is square:** `slant-box` / `slant-section`, slanted page headers, hello bar, footer,
  home cards and menus; keep rounded corners; no full outlines on slanted boxes; nothing
  overlaps a page header.
- **Share cards and tags:** every page's link preview comes from `src/utils/shareCards.ts` (add new
  pages to `PAGE_CARDS`); tags in `Base.astro`; the site address is the `SITE_URL` env
  (dev.rol.church until launch). See docs/research/social-sharing.md.
- **Breakpoints:** only xs 375 / sm 480 / md 768 / lg 1024 (hamburger) / xl 1280, from
  `src/config/breakpoints.json`; `scripts/check-breakpoints.mjs` fails the build otherwise. The
  visual tools test all 13 sizes in its `test` list.
- **Nothing clipped or covered:** `tools/visual-diff/clip-audit.js` must print "Nothing clipped or
  covered." One-edge slants use `.slant-bottom` / `.slant-top` with `--slant-pad-*`; slant boxes pad
  `calc(var(--box-slant) + …)`.
- **Faces in frame:** every photo goes through `<Photo>` or spreads `faceAttrs(src)` (utils/faceData.ts)
  and declares what must stay clear (`--face-safe-top/right/bottom/left`); `FaceFrame.astro` positions it.
  New photos need face data: `python3 scripts/update-photo-faces.py` (`check-faces.mjs` warns
  otherwise). `tools/visual-diff/face-audit.js` checks every face at every size.
- **No white streaks:** colored slanted blocks that meet share one slant (see slant.css SEAMS);
  `tools/visual-diff/seam-audit.js` must print "No white streaks between colored sections."
- **Touch sizes:** tap-size rules use `@media (max-width: 768px), (pointer: coarse)` so iPads get
  44px targets too.
- **Nothing hides under the fixed header:** top-of-page blocks pad with `var(--header-offset)` /
  `var(--header-offset-compact)` (base.css), never pixels; the body has no top padding;
  `tools/visual-diff/header-audit.js` must print "No content under the header."
- **Photos (standing rule):** no photo of people older than 3 years anywhere (logos/branding exempt);
  enforced by `scripts/check-photos.mjs` in the build. Real, smiling River of Life people.
  Photos taken off the site on request: `RETIRED_PHOTOS` in `utils/images.ts` (the Coffield family
  portrait, Pastor in the red shirt, 2026-12-18); keep the files (eddm/ uses them).
- **Missing content:** red `<MissingContent>` helpers say where in Planning Center to fix it;
  admin list at /content-check/ and /content-check.txt (`utils/contentCheck.ts`).
- **Verify refactors** with `tools/visual-diff` (pixel-identical unless intended) and check the
  console for script errors.

## Important Conventions

0. **Auto-deploy every change (RULE):** After every prompt/change, build (`npm run build`), commit,
   and push to `main` — don't wait to be asked. The push triggers `deploy.yml`, which publishes
   to https://dev.rol.church. Watch the run (`gh run watch`) and confirm the change is live.
   **rol.church only changes on a git tag** (`git tag -a vX.Y.Z -m … && git push origin vX.Y.Z`):
   tag when David asks to release to prod.
   **Dev always has everything on prod** (David, 2026-12-31). To ship one change without dev's other
   unreleased work: commit on `main`, cherry-pick onto a branch cut from the newest tag, tag that, then
   `git merge --no-ff <tag>` into `main` and push. `git log main..<tag>` must print nothing.
   Exception: `eddm/` (postcard archive) is not part of the site; `deploy.yml` ignores it, so a
   push that only touches `eddm/` deploys nothing.
   If the change touches `scripts/` sync logic, also run `gh workflow run daily-sync.yml` so the
   data in `src/data/` is regenerated (that workflow commits and redeploys).

1. **Timezone:** All event times use Chicago timezone (`America/Chicago`)
   - Ruby scripts: `ENV['TZ'] = 'America/Chicago'` at top
   - Frontend: `timeZone: 'America/Chicago'` in toLocaleTimeString

2. **SEO:** Each page should have (enforced by `scripts/check-seo.mjs` in `npm run build`):
   - Descriptive title via `<Base title="...">`, description ≤160 chars via `<Base description="...">`
   - Share image via `<Base image={PAGE_HERO.x}>`; page JSON-LD via `<Base schema={...}>`
   - Site-wide schema graph, llms.txt and FAQ are generated from config (`utils/seo.ts`,
     `pages/llms.txt.ts`, `config/faq.ts`). See `docs/research/seo.md`.

3. **Analytics:** All user interactions should be tracked to GA4, Microsoft Clarity, and Meta Pixel
   - Use `track()` from `src/utils/analytics.ts` for custom events (never copy the gtag/clarity/fbq code)
   - CTAs, form opens, navigation clicks, scroll depth, and time on page are auto-tracked
   - When adding new interactive elements, ensure they are tracked

4. **Images:**
   - Hero images: `/public/hero/`
   - Group images: `/public/groups/`
   - Pastor photo: `/public/team/andrew_coffield.jpg`

5. **Data Files:** Never edit files in `src/data/` manually - they're auto-generated by sync scripts

6. **Documentation:** Always keep `docs/` (and each component's doc comment), README.md and this
   file up to date when making changes to the site
   - Document new features
   - Update instructions if workflows change
   - Keep Planning Center sync instructions current

7. **SEO & AI Optimization:** Every site update should consider SEO and AI discoverability
   - Use semantic HTML (proper H1, H2, H3 hierarchy)
   - Include "River of Life" and "Pentecostal church" in key pages
   - Write descriptive meta descriptions
   - Use alt text for images
   - Maintain structured data (JSON-LD) in Base.astro
   - Home page has a visually-hidden H1 with full church name for SEO
   - Use `.sr-only` class for SEO-important but visually hidden content

8. **Address Linking & Location:** Addresses live in `src/utils/locations.ts` (never hardcode). Every time
   a church address appears it MUST link to `/directions`.
   - **One location for now: River of Life - Henry** (425 University Ave, Henry, IL 61537). Always call it
     "River of Life - Henry" when naming the location (events, footer, Directions, Visit, About, Contact).
   - **Chillicothe is mentioned only on `/chillicothe`** (Dec 2026, David's request): not a listed
     location, not in the menu, not in the sitemap. The page itself stays live by direct link.
     **Chillicothe events ARE listed** like any other event (David, 2026-12-07: "do not hide
     Chillicothe events"); `OFF_SITE_WORDS` in `utils/eventFilters.ts` is empty, and
     `check-seo.mjs` allows the word inside event cards and event pages.
   - Event locations: `resolveEventLocation()` shows the church as "River of Life - Henry".

9. **Smiling faces on every page:** Every page should show real, smiling River of Life people.
   - Page hero/banner photos are hand-picked in `src/utils/pagePhotos.ts` (`PAGE_HERO`, plus
     `PHOTO_FOCUS` for photos whose faces aren't ~1/3 from the top). Never use backs of heads,
     slides/graphics, or photos with no visible faces.
   - Reference stable `/hero/fb_*.jpg` files only — numbered `/hero/1.jpg`… are renumbered from
     PCO Media on every sync. Prefer photos from 2023+ (current pastors).
   - Home slider: `HOME_SLIDES` in `pagePhotos.ts`, hand-picked worship, praise, teaching/preaching
     and sanctuary photos alternating with outdoor/family/fun smiles, 15 slides (David, 2026-12-14), served as color-corrected copies in `public/hero/home/`
     (`scripts/enhance-slide-photos.py`); `stream_*` files are frames of the Sunday recordings.
   - **Worship photo library:** `design/worship-photos/` (README + `photos.json`): 29 hand-reviewed
     worship/preaching/prayer/park photos from the FB page (Dec 2023+), with guest-preacher names and
     age-out dates. Not wired into the site; pick from here for the home page.
   - Candidates: `src/data/facebook_photo_scores.json` (people/smiling counts). To pull older
     Facebook photos: `gh workflow run daily-sync.yml -f fb_backfill_years=8` (don't push while it runs).

9b. **First-time guests first** (docs/research/first-time-visitors.md): "Plan a Visit" is always one
   tap away (header pill on every page and size, `VisitInvite` atop every footer, short links
   `/visit/`, `/new/`, `/im-new/`). Facts guests ask about (accessibility, nursery, kids' safety,
   where to go, the mailing PO Box) are **never guessed**: they live in `config/visit.ts`
   `VISIT_FACTS` / `CHURCH.mailingAddress` as `null` until the church answers, hidden live and
   flagged on dev + /content-check/. Every Give link uses `GIVING_URL` (Offering (General), Monthly).

9c. **Next steps are interest, not enrollment** (docs/research/conversion.md): Foundations, Baptism and
   Volunteer ask who's interested and offer to talk, never "Register", "Sign Up" or "Join"
   (`INTEREST_BUTTON`), and show what happens next (`AFTER_INTEREST`, both `config/interest.ts`). Foundations
   starts about once a quarter (`FOUNDATIONS_CLASS`): never word it as if it starts this Sunday, and
   say "we try to reply within 48 hours" (`REPLY_TIME`): it's a goal, not a guarantee.

9d. **People: one widget, no bios.** Show anyone with `LeaderCards` (photo + name; `utils/people.ts`
   for the pastors and teacher). Never show or read `bio`, and never import `src/data/*.json` from
   `config/` or a browser `<script>`: all of it is sent to every visitor. The build checks for bios.

10. **Button Icons:** All buttons should have an icon: `<Button icon="…">` (names in `utils/icons.ts`)

## Church Identity

- **Name:** River of Life (ROL)
- **Denomination:** Pentecostal (say "Pentecostal church", never "Apostolic", in the site's own
  wording; text from Planning Center may say Apostolic: David, 2026-12-30); a member church of the
  United Pentecostal Church International (UPCI) (`CHURCH.fellowship`, shown in the footer)
- **Youth:** Wednesdays 7:15–8:15 PM (`YOUTH_TIME`)
- **No "What We Believe" page** (David's decision): people should contact us with questions
- **Location:** River of Life - Henry, 425 University Ave, Henry, IL 61537 (only location listed on the site;
  see `/chillicothe` for the campus project)
- **Tagline:** "Where life begins"
- **Pastor:** Andrew & Chelsea Coffield
- **Service Times:**
  - Sunday: 10am (Christian Education), 11am (Worship Service)
  - Wednesday: 7pm (Bible Study)

## SEO Keywords
Include naturally in content:
- River of Life, ROL Henry
- Pentecostal church
- Henry IL church
- Pentecostal church near me

## Error Monitoring (Bugsnag)

Bugsnag is integrated across all components of the system.

**API Key:** `d40fd193e2e3a965cee32be1243fcee3`
**Dashboard:** https://app.bugsnag.com/

### Client-Side (Browser)
- **Location:** `src/components/layout/Analytics.astro`
- **What's tracked:** JavaScript errors on the live website
- Automatically detects production vs development based on hostname (`rol.church` = production)
- Does not collect user IP addresses
- Loaded after the page has loaded (never blocks first paint); errors from
  before that are kept and reported once it starts. Key and settings:
  `ERROR_MONITORING` in `src/config/analytics.ts`

### Ruby Sync Scripts
- **Location:** `scripts/sync_all.rb`
- **What's tracked:** Errors from all sync scripts (events, groups, hero images, etc.)
- Errors are reported with script name metadata
- Environment: `BUGSNAG_API_KEY` passed in GitHub Actions

### AWS Lambda (Webhook Handler)
- **Location:** `webhooks/handler.rb`
- **Status:** Bugsnag is optional (gracefully disabled if gem not bundled)
- Serverless Framework doesn't auto-bundle Ruby gems, so Bugsnag requires manual setup
- Errors still logged to CloudWatch

### GitHub Actions Build Reporting
- **Location:** `.github/workflows/deploy.yml`
- **What's tracked:** Successful builds with source control info
- Associates errors with specific commits/builds

### Required GitHub Secret
- `BUGSNAG_API_KEY` - Already configured in repository secrets

## GitHub Actions Workflows

### deploy.yml - Deploy site (S3 + CloudFront)
- **Triggers:** push to main (except webhooks/ and eddm/) → **dev**; **any tag → prod (rol.church)**;
  manual / daily-sync (`-f target=both|dev|prod`); the 1st of each month (both)
- **What it does:** builds with the right `SITE_URL`, runs `check-golive.mjs`, `scripts/deploy-s3.sh`
  uploads to the S3 bucket and invalidates CloudFront; prod = newest tag + latest synced data; Bugsnag release
- **Concurrency:** one deployment per site at a time (no cancel-in-progress). Details: `infra/site/README.md`

### daily-sync.yml - Sync Data from Planning Center
- **Triggers:** Every 6 hours, manual, webhook
- **What it does:** Runs all sync scripts, commits changes, deploys and waits for the result
  (`scripts/deploy-and-wait.sh`; a failed deploy is retried on every sync)
- **Concurrency:** Cancel queued runs if new one triggered (keep running one)
- **Retry logic:** Up to 3 attempts for git push conflicts

### alerts.yml - A push when something breaks
- **Triggers:** after every run of the workflows in its list (**add new workflows there**)
- **What it does:** `scripts/site_alert.rb` pushes to David (Church Center; email only if refused) what failed, the
  exact error and the fix; also warnings about synced content, and "fixed". Docs: `docs/alerts.md`
- **Content never blocks a deploy:** build checks report through `scripts/check-report.mjs`
  (`blocking` / `problems` / `notices`); use it in every new check

### deploy-webhooks.yml - Deploy Lambda
- **Triggers:** Push to webhooks/, manual
- **What it does:** Deploys Lambda via Serverless Framework, verifies webhooks
- **Concurrency:** Only one deployment at a time (waits for in-progress)
- **Note:** Simultaneous deployments cause CloudFormation errors

### Monthly calendar notice to Pastor (not a workflow here)
- **No separate job, no email, no PDFs** (David, 2026-12-18). The daily calendar-check text
  (`phonelive/pco-calendar-all-day-check`, PCO SMS to David every morning) also, **14 days before
  the end of each month**, texts **Pastor and David** the two links for next month:
  `https://dev.rol.church/print/calendar/<yyyy-mm>/check/` (missing items in red) and the print copy
  `/print/calendar/<yyyy-mm>/`. It is Pastor's only calendar text. Docs: `docs/printable-calendar.md`

### Facebook calendar graphics (`/social/calendar/<yyyy-mm>/`, also `next_month`)
- Ten 4:5 pictures of the month's events to download and post, drawn at build time from the same
  events and months as the printable calendar. Docs: `docs/social-calendar.md`

### calendar-mirror.yml / calendar-maintenance.yml - Google calendar copy
- **calendar-mirror.yml:** makes the Google calendar in `GOOGLE_CALENDAR_ID` (still the robot's
  **ROL Mirror Test** calendar; the Master calendar is not shared with the robot) an exact copy of the
  Planning Center iCal feed. Runs as a job of the Daily Website Sync. Stops if it would remove >40 events.
- **calendar-maintenance.yml (hand runs):** every run first backs up every event (90-day artifact
  `calendar-backup`); then `restore` (all, or by ids / dates / title, verified) or `wipe-and-mirror`
  (delete all, rebuild, verify a second pass is clean). Tested live 2026-12-20. Docs: `docs/google-calendar.md`.

### sync-cloudflare-video.yml - Sunday Video Sync
- **Triggers:** Sunday afternoons after service
- **What it does:** Syncs latest video from Cloudflare Stream

## AWS Lambda Webhook Handler

**Endpoint:** `https://7mirffknzi.execute-api.us-east-1.amazonaws.com/prod`
**Health Check:** `GET /health`

### Endpoints
- `POST /webhook/pco` - Planning Center webhooks (16 site-relevant events)
- `POST /webhook/cloudflare` - Cloudflare Stream webhook (video ready)
- `POST /webhook/cloudflare-live` - Cloudflare Notifications: live input started/stopped
- `GET /health` - Health check
- Every relevant signal is **debounced**: one GitHub sync 60 seconds after the last change
  (15 minutes max), plus a 5-minute poll for Calendar and hero photos (no PCO webhooks).
  Full map, timing, failure handling and cost: `webhooks/README.md`.

### Infrastructure
- **Runtime:** Ruby 3.4
- **Region:** us-east-1
- **Memory:** 256MB
- **Timeout:** 30s
- **Database:** DynamoDB for webhook logs (90-day TTL)

### Environment Variables (in serverless.yml)
- `GITHUB_PAT` - GitHub token for triggering workflows
- `GITHUB_REPO` - Repository name
- `CLOUDFLARE_WEBHOOK_SECRET` - Webhook signature verification
- `BUGSNAG_API_KEY` - Error reporting (optional)

## GitHub Secrets Required

| Secret | Purpose |
|--------|---------|
| `ROL_PLANNING_CENTER_CLIENT_ID` | Planning Center API |
| `ROL_PLANNING_CENTER_SECRET` | Planning Center API |
| `PCO_WEBSITE_HERO_MEDIA_ID` | PCO Media ID for hero images |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Stream API |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account |
| `CLOUDFLARE_WEBHOOK_SECRET` | Webhook verification |
| `FB_PAGE_ID` | Facebook page ID |
| `FB_PAGE_ACCESS_TOKEN` | Facebook API token |
| `AWS_ACCESS_KEY_ID_ROL` | AWS credentials |
| `AWS_SECRET_ACCESS_KEY_ROL` | AWS credentials |
| `SES_FROM_EMAIL` | SES verified sender |
| `WEBHOOKS_GITHUB_PAT` | GitHub PAT for webhook Lambda |
| `BUGSNAG_API_KEY` | Error monitoring |
| `GOOGLE_PLACES_API_KEY` | Google Places API for reviews |
| `GOOGLE_PLACE_ID` | Google Place ID for the church |

## Common Gotchas & Lessons Learned

### Astro Script Loading
- Scripts with `src` attribute are loaded async by default
- Use `is:inline` for scripts that need to run immediately
- For external scripts that need initialization, use `onload` callback:
  ```javascript
  var script = document.createElement('script');
  script.src = 'https://example.com/lib.js';
  script.onload = function() { /* init here */ };
  document.head.appendChild(script);
  ```

### Ruby Lambda Deployment
- Serverless Framework doesn't auto-bundle Ruby gems
- Gems must be vendored or made optional with `rescue LoadError`
- Local Ruby version may differ from Lambda (ruby3.4 in Lambda; ruby3.2 was deprecated by AWS 2026-03-31)

### GitHub Actions Concurrency
- Use `cancel-in-progress: false` when deployments shouldn't be interrupted
- Use `cancel-in-progress: true` for sync jobs where latest data matters
- CloudFormation errors occur if two Lambda deployments run simultaneously

### Planning Center API
- All times should use `America/Chicago` timezone
- Use `include:` parameter to reduce API calls
- Pagination: fetch all pages with offset/per_page

### Event calendar (Dec 2026)
- **Only the River of Life calendar (PCO id 137221) feeds the site** (David, 2026-12-20):
  `CHURCH_CALENDAR_ID` in `scripts/sync_events.rb`. Regular Services (954), Reminders (714),
  Admin (217921) and any new calendar never appear. No name guessing and no fallback: if 137221
  has no events but others do, the sync fails and the last `events.json` stays.
- The daily PCO calendar checker (`phonelive/pco-calendar-all-day-check`, `calendar_ids` in
  `config.rb`) checks that same calendar only. Change both together.

### Event Groups
- An event's groups come from Planning Center Calendar → Event → Connections → **Connected groups**
  (synced as `groups` in `events.json`). Each group gets its own group icon + name (no commas).
- "All Church Events" is displayed as **Whole Church** with no link; other groups link to `/groups/[slug]`.
- No connected group → "TBD". Logic: `src/utils/eventGroups.ts`, used only through `EventsFeed`.

### Add to Calendar (Dec 2026)
- Every Add to Calendar / Subscribe button (footer included) is `AddToCalendar.astro`: **one link, no menu,
  to https://ca.rol.church** (`CALENDAR_SUBSCRIBE_URL` in `src/utils/calendar.ts`; David, 2026-12-14), the
  same page Church Center's Subscribe cards use (`infra/calendar-subscribe/`, deployed by hand; see
  `infra/CLAUDE.md`). It **subscribes to the whole River of Life calendar** (no single-event add).
- The feed is a Planning Center Calendar iCal feed ("River of Life Church Calendar"), hosted and served
  by PCO: River of Life calendar, "Listed on the calendar page" (published, not link-only), public times
  only, no notes/rooms. Manage/revoke it on PCO Calendar's iCal feeds page; if recreated, update `FEED_PATH`,
  `design/church-center/pco/pages.js` and redeploy ca.rol.church.

### Event Filtering
- Events are filtered by end time, not start time (prevents showing past events)
- 6-week window for event display

### GitHub Actions image tools (Dec 2026)
- Install ImageMagick/webp with plain `apt-get` in workflows. The cached-apt action restored the
  packages but not the `convert`/`identify` symlinks, so photos were silently never resized or
  face-cropped on CI ("No image optimization tool available" / "Could not read image dimensions").
- Never use macOS-only `sips` directly in sync scripts; use `ImageUtils.dimensions` / `ImageUtils.crop`
  (sips on Mac, ImageMagick on Linux).
- Facebook album posts: the cover (`full_picture`) is not reliably the first album photo — don't
  swap a cover file for `subattachments[0]`.
- One-off maintenance: `gh workflow run daily-sync.yml -f fb_recrop=1` re-downloads full-size photos
  and smart-crops any `fb_*` photo that isn't 16:9. Don't push to main while a sync is running
  (a rejected push makes the workflow reset and re-run).

### Image Processing
- ImageMagick 7 uses `magick` command, v6 uses `convert` - code detects both
- WebP generation requires `cwebp` (preferred) or ImageMagick
- Hero images must have both .jpg and .webp versions (HeroSlider expects both)
- `image_utils.rb` auto-generates webp when optimizing images
