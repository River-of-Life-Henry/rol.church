# River of Life Church Website - AI Context

> **⚠️ Current status (Nov 2026):** `rol.church` and `www.rol.church` now **301-redirect to
> Planning Center Church Center (https://rolhenry.churchcenter.com)** via AWS CloudFront.
> The Astro site below still builds and deploys to `dev.rol.church` (GitHub Pages): all GitHub
> Actions are enabled (re-enabled Dec 2026) — pushes to `main` deploy, and data syncs run on schedule. See **[`infra/CLAUDE.md`](infra/CLAUDE.md)** for the redirect setup,
> the Nov 2026 expired-certificate incident (ACM `CAA_ERROR`), and operating instructions.

This is the official website for **River of Life Church**, a Pentecostal church in Henry, IL.

**Live URL:** https://rol.church
**Dev URL:** https://dev.rol.church (Cloudflare Pages preview)
**Repository:** https://github.com/River-of-Life-Henry/rol.church

## Technology Stack

- **Framework:** Astro 5.x (static site generator)
- **Styling:** CSS-in-JS with scoped and global styles
- **Data Sync:** Ruby scripts pulling from Planning Center API
- **Deployment:** GitHub Pages via GitHub Actions
- **Analytics:** Google Analytics 4, Microsoft Clarity, Meta Pixel
- **Error Monitoring:** Bugsnag (client-side, sync scripts)
- **Webhooks:** AWS Lambda (Ruby 3.4) via Serverless Framework
- **Video:** Cloudflare Stream for service recordings

## Project Structure

```
src/
├── components/
│   ├── layout/             # Layout components
│   │   ├── Analytics.astro # GA4, Clarity, Meta Pixel, Bugsnag
│   │   ├── Header.astro    # Navigation, hamburger menu
│   │   ├── Footer.astro    # Footer with service times
│   │   ├── HelloBar.astro  # Top announcement bar
│   │   └── EventTracking.astro # Click/scroll tracking
│   ├── home/               # Home page components
│   │   ├── HeroSlider.astro
│   │   ├── HeroCards.astro
│   │   └── TestimonialsCarousel.astro
│   ├── shared/             # Reusable components
│   │   ├── PageHero.astro
│   │   ├── EventsFeed.astro  # THE events widget (events page + group pages)
│   │   ├── AddToCalendar.astro # THE Add to Calendar button (subscribes to the PCO iCal feed)
│   │   ├── EventList.astro
│   │   ├── EventCard.astro
│   │   └── GroupCard.astro
│   └── utils/              # Utility components
│       ├── MapEmbed.astro
│       └── PlanningCenterForm.astro
├── layouts/
│   └── Base.astro          # Main layout wrapper
├── pages/                  # URL routes (file-based routing)
│   ├── index.astro         # Home page
│   ├── events/
│   │   ├── index.astro     # Events listing
│   │   └── [slug].astro    # Individual event pages
│   ├── groups/
│   │   ├── index.astro     # Groups overview
│   │   └── [slug].astro    # Dynamic group pages
│   ├── about/
│   │   ├── index.astro     # About page
│   │   ├── pastor.astro    # Pastor page
│   │   └── contact.astro   # Contact page
│   ├── next-steps/         # Visitor journey pages
│   └── live.astro          # Live stream page (schedule: src/utils/liveSchedule.ts; site-wide
│                           #   "We're live!" popup: components/layout/LivePopup.astro)
└── data/                   # JSON data (auto-generated - DO NOT EDIT)
    ├── events.json         # From Planning Center Calendar
    ├── featured_event.json # Featured event for hello bar
    ├── groups.json         # From Planning Center Groups
    ├── team.json           # Team member profiles
    ├── hero_images.json    # From Planning Center Media + Facebook
    ├── cloudflare_video.json # Latest service recording
    ├── reviews.json        # Google and Facebook reviews
    └── facebook_sync_state.json # Facebook photo sync tracking

scripts/                    # Ruby sync scripts (run in GitHub Actions)
├── sync_all.rb             # Master orchestrator
├── sync_events.rb          # Planning Center Calendar
├── sync_groups.rb          # Planning Center Groups
├── sync_hero_images.rb     # Hero slider images
├── sync_facebook_photos.rb # AI-powered photo selection
├── sync_team.rb            # Team member profiles
├── sync_cloudflare_video.rb # Cloudflare Stream video
├── sync_reviews.rb         # Google Places + Facebook reviews
├── pco_client.rb           # Planning Center API client
└── image_utils.rb          # Image optimization

webhooks/                   # AWS Lambda webhook handler
├── handler.rb              # Main Lambda function
├── serverless.yml          # Infrastructure as code
├── Gemfile                 # Ruby dependencies
└── lib/                    # Supporting modules
    ├── webhook_verifier.rb
    ├── github_trigger.rb
    └── webhook_logger.rb

.github/workflows/          # GitHub Actions
├── deploy.yml              # Deploy to GitHub Pages
├── daily-sync.yml          # Sync data every 6 hours
├── sync-cloudflare-video.yml # Sunday video sync
└── deploy-webhooks.yml     # Deploy Lambda

public/
├── hero/                   # Hero slider images
├── groups/                 # Group headers and leader photos
├── team/                   # Pastor photo
└── logo.png, favicon.png   # Brand assets
```

## Key Files

### `src/layouts/Base.astro` (Most Important)
Contains:
- HTML head with meta tags, SEO, structured data (JSON-LD)
- Google Analytics, Clarity, Meta Pixel scripts
- Header with navigation (responsive with hamburger menu)
- Footer with service times, location, contact, social links
- All global CSS styles including:
  - CSS variables (colors, fonts)
  - Navigation styles (desktop + mobile)
  - Footer styles
  - Button/link styles

### `src/components/shared/EventsFeed.astro` (the one events widget)
- Loads `events.json`, applies `filterEventsForDisplay` (6 weeks; featured 12),
  attaches groups (`eventGroups.ts`), groups by month, renders `EventList`/`EventCard`
- Used by `/events` (`<EventsFeed filters spotlight />`) and every group page
  (`<EventsFeed group={group} title="Upcoming Events" emptyText={null} />`), so an event
  looks the same and follows the same rules on both. **Don't render events any other way**;
  add a prop to EventsFeed instead.
- Events page top, in order: header photo (real church family, last 3 years) with
  "Everyone is welcome at every event. Bring a friend!"; featured event(s) below the
  header (never overlapping it); one toolbar (group links | subscribe button); months.
- `spotlight` (events page): featured events pinned first. A featured event is
  always the same navy-and-gold `EventCard` (pinned at the top, in its month,
  on group pages); `pinned` only drops the duplicate anchor id
- Every feed starts with a big subscribe button, the same `AddToCalendar` widget
  (`variant="subscribe"`) as the cards' Add to Calendar button: "Subscribe to the
  River of Life Calendar" on /events, "Subscribe to <Group> Events Calendar" on a
  group page. **Every one subscribes to the whole River of Life calendar**; only the
  wording changes
- All times displayed in Chicago timezone (`America/Chicago`)

### `src/pages/events/index.astro`
- Page wrapper around `<EventsFeed filters spotlight />` (month groups + chips linking to each group page, where that group's events are listed; `?group=<slug>` redirects there)

### `src/pages/pastor.astro`
- Static page showing pastor info (hardcoded, not synced)
- Previously was `/team` with multiple team members

### `src/pages/groups/[slug].astro`
- Dynamic pages for each ministry group
- Shows group description, upcoming events, leaders
- Upcoming events: `EventsFeed` limited to the group's connected events (hidden when none)

## Design System

### Colors (CSS Variables)
- `--color-teal: #2d9cca` - Primary accent
- `--color-teal-dark: #1a7ba8` - Hover states
- `--color-gold: #f5c542` - Highlights, tagline
- `--color-navy: #1a3a4a` - Text, headers, footer background
- `--color-navy-light: #2a4a5a` - Secondary navy

### Fonts
- **Montserrat** (`--font-sans`) - Body text, headings
- **Dancing Script** (`--font-script`) - Decorative tagline "Where life begins"

### Breakpoints
- Mobile menu: `900px`
- Stack layouts: `768px`

## Common Tasks

### Add/Edit a Page
1. Create/edit `.astro` file in `src/pages/`
2. Import Base layout: `import Base from '../layouts/Base.astro';`
3. Wrap content: `<Base title="Page Title">content</Base>`
4. Add navigation link in `Base.astro` if needed

### Update Navigation
Edit `src/layouts/Base.astro` around line 170-198:
- Main nav items in `.nav-menu`
- Dropdown menus in `.has-dropdown > .dropdown`

### Update Footer
Edit `src/layouts/Base.astro` around line 430-488:
- Service times, location, contact info, social links

### Change Styles
- Global styles: `<style is:global>` in `Base.astro`
- Page-specific: `<style>` in individual page files
- Component-specific: `<style>` in component files

### Sync Data from Planning Center
```bash
cd scripts
ruby sync_all.rb  # Or individual scripts
```
Requires environment variables:
- `ROL_PLANNING_CENTER_CLIENT_ID`
- `ROL_PLANNING_CENTER_SECRET`

## Important Conventions

0. **Auto-deploy every change (RULE):** After every prompt/change, build (`npm run build`), commit,
   and push to `main` — don't wait to be asked. The push triggers `deploy.yml`, which publishes
   to https://dev.rol.church. Watch the run (`gh run watch`) and confirm the change is live.
   If the change touches `scripts/` sync logic, also run `gh workflow run daily-sync.yml` so the
   data in `src/data/` is regenerated (that workflow commits and redeploys).

1. **Timezone:** All event times use Chicago timezone (`America/Chicago`)
   - Ruby scripts: `ENV['TZ'] = 'America/Chicago'` at top
   - Frontend: `timeZone: 'America/Chicago'` in toLocaleTimeString

2. **SEO:** Each page should have:
   - Descriptive title via `<Base title="...">`
   - Description via `<Base description="...">`

3. **Analytics:** All user interactions should be tracked to GA4, Microsoft Clarity, and Meta Pixel
   - Use the `trackEvent()` function in Base.astro for custom events
   - CTAs, form opens, navigation clicks, scroll depth, and time on page are auto-tracked
   - When adding new interactive elements, ensure they are tracked

4. **Images:**
   - Hero images: `/public/hero/`
   - Group images: `/public/groups/`
   - Pastor photo: `/public/team/andrew_coffield.jpg`

5. **Data Files:** Never edit files in `src/data/` manually - they're auto-generated by sync scripts

6. **Documentation:** Always keep README.md up to date when making changes to the site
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
   - **Do not list Chillicothe as a location** (removed Dec 2026 at David's request). The `/chillicothe`
     campus page and its header link are separate and stay.
   - Event locations: `resolveEventLocation()` shows the church as "River of Life - Henry".

9. **Smiling faces on every page:** Every page should show real, smiling River of Life people.
   - Page hero/banner photos are hand-picked in `src/utils/pagePhotos.ts` (`PAGE_HERO`, plus
     `PHOTO_FOCUS` for photos whose faces aren't ~1/3 from the top). Never use backs of heads,
     slides/graphics, or photos with no visible faces.
   - Reference stable `/hero/fb_*.jpg` files only — numbered `/hero/1.jpg`… are renumbered from
     PCO Media on every sync. Prefer photos from 2023+ (current pastors).
   - Candidates: `src/data/facebook_photo_scores.json` (people/smiling counts). To pull older
     Facebook photos: `gh workflow run daily-sync.yml -f fb_backfill_years=8` (don't push while it runs).

10. **Button Icons:** All buttons (`.btn`, `.btn-large`) should have SVG icons for visual appeal

## Church Identity

- **Name:** River of Life (ROL)
- **Denomination:** Pentecostal (say "Pentecostal church" — never "Apostolic")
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
- **Important:** Script loads via `onload` callback to ensure `Bugsnag.start()` runs after library loads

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

### deploy.yml - Deploy to GitHub Pages
- **Triggers:** Push to main (except webhooks/), manual
- **What it does:** Builds Astro site, deploys to GitHub Pages, notifies Bugsnag
- **Concurrency:** Only one deployment at a time (no cancel-in-progress)

### daily-sync.yml - Sync Data from Planning Center
- **Triggers:** Every 6 hours, manual, webhook
- **What it does:** Runs all sync scripts, commits changes, triggers deploy
- **Concurrency:** Cancel queued runs if new one triggered (keep running one)
- **Retry logic:** Up to 3 attempts for git push conflicts

### deploy-webhooks.yml - Deploy Lambda
- **Triggers:** Push to webhooks/, manual
- **What it does:** Deploys Lambda via Serverless Framework, verifies webhooks
- **Concurrency:** Only one deployment at a time (waits for in-progress)
- **Note:** Simultaneous deployments cause CloudFormation errors

### sync-cloudflare-video.yml - Sunday Video Sync
- **Triggers:** Sunday afternoons after service
- **What it does:** Syncs latest video from Cloudflare Stream

## AWS Lambda Webhook Handler

**Endpoint:** `https://7mirffknzi.execute-api.us-east-1.amazonaws.com/prod`
**Health Check:** `GET /health`

### Endpoints
- `POST /webhook/pco` - Planning Center webhooks (logged only, not triggering workflows)
- `POST /webhook/cloudflare` - Cloudflare Stream webhooks (triggers sync)
- `GET /health` - Health check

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

### Event Groups
- An event's groups come from Planning Center Calendar → Event → Connections → **Connected groups**
  (synced as `groups` in `events.json`). Each group gets its own group icon + name (no commas).
- "All Church Events" is displayed as **Whole Church** with no link; other groups link to `/groups/[slug]`.
- No connected group → "TBD". Logic: `src/utils/eventGroups.ts`, used only through `EventsFeed`.

### Add to Calendar (Dec 2026)
- Every Add to Calendar button is `AddToCalendar.astro` and **subscribes to the whole River of Life
  calendar** (no single-event add). Links: `CHURCH_CALENDAR` in `src/utils/calendar.ts`.
- The feed is a Planning Center Calendar iCal feed ("River of Life Church Calendar"), hosted and served
  by PCO: River of Life calendar, "Listed on the calendar page" (published, not link-only), public times
  only, no notes/rooms. Manage/revoke it on PCO Calendar's iCal feeds page; if recreated, update `FEED_PATH`.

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

## Page header shape

Page headers are never square at the bottom (the pastor's preference): PageHero,
the group and event detail heroes and the home page's service bar all end in the
same slant, `clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--hero-slant)), 0 100%)`,
with `--hero-slant` set in Base.astro. New headers should use it too.

## Body photos

Next Steps pages show real, smiling people in the body with `PhotoPair`
(`src/components/shared/PhotoPair.astro`: two captioned photos, first wider),
using `PHOTOS` from `utils/pagePhotos.ts` (photos from the last 3 years). Start Here,
Plan a Visit, Baptism, Foundations and Volunteer use it.

## Slanted boxes and sections

Nothing is square: boxes (cards, panels) carry `slant-box` (`slant-box-sm` for
small ones) and full-width colored sections `slant-section`; both are global in
Base.astro (`--box-slant`, `--section-slant`). Add the class to any new box.
Menus (header dropdowns, mobile menu, Add to Calendar) are slanted with rounded
corners too. Nothing may overlap a page header (hero).
