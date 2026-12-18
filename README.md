# River of Life Church Website

> **Developer docs:** see [`docs/`](docs/README.md): conventions, architecture, every component and its props, styles, config/data, step-by-step recipes and the visual-diff tool.

The official website for **River of Life Church**, a Pentecostal church in Henry, IL. Built with [Astro](https://astro.build).

**Live site:** [rol.church](https://rol.church) — currently a 301 redirect to
[rolhenry.churchcenter.com](https://rolhenry.churchcenter.com) (Planning Center Church Center),
served by AWS CloudFront + a CloudFront Function. See [`infra/CLAUDE.md`](infra/CLAUDE.md) for
how it works, how to change the redirect, and the certificate-renewal gotcha. The Astro site
documented below is the live site (since 2026-12-18): push to `main` → dev.rol.church, tag → rol.church (`infra/site/README.md`).

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Start dev server accessible on local network (for mobile testing)
npm run dev -- --host

# Build for production
npm run build
```

## Features

- **Responsive design** - Works great on desktop, tablet, and mobile
- **Live streaming** - Cloudflare Stream integration with countdown timer
- **Dynamic events** - Synced from Planning Center Calendar
- **Ministry groups** - Group pages with leaders and upcoming events
- **Pastor page** - Full-width photo layout with bio from Planning Center
- **Rotating testimonials** - Google and Facebook reviews with flip animation
- **Analytics** - Google Analytics, Microsoft Clarity, Meta Pixel

## Updating Content

Content is managed through **Planning Center** and synced to the website automatically.

### Events

1. Go to [Planning Center Calendar](https://calendar.planningcenteronline.com/events)
2. Create or edit an event
3. Make sure the event is:
   - **Visible in Church Center** (checked)
   - Not tagged as "Hidden"
4. Events sync automatically daily at 6 AM CT

**Featured Events (Hello Bar):**
- Mark an event as "Featured" (star icon) to display it in the hello bar
- Featured events also get their own page at `/events/[slug]`
- Add a header image and description for best results

**Events page features:**
- Photo panel on each card: the event's own header image from Planning Center Calendar; **only if the event has none**, the connected group's header image from Planning Center Groups (fades into the card so text never sits on the photo; becomes a top banner on phones)
- Group chips linking to each group page (its events are listed there; old `/events?group=kids` links redirect), "Today / Tomorrow / This week / Happening now" badges (client-side, Chicago time)
- Add to Calendar on every card and detail page **subscribes to the whole River of Life calendar** (Apple, Google, Outlook or other apps; same links as Church Center, through ca.rol.church) — a Planning Center iCal feed hosted by PCO, so new events show up on their own. `src/components/shared/AddToCalendar.astro`, link in `src/utils/calendar.ts`
- Register button when the event has a registration link; "Invite a Friend" share button on detail pages
- Tracked: `add_to_calendar`, `event_register_click`, `event_group_link`, `share`
- Tip: upload real photos as group header images in Planning Center Groups — they show on every event for that group

**Event Groups:**
- Each event on `/events` shows its group(s), each with its own people icon (e.g. 👥 Kids 👥 Youth)
- Groups come from the event's **Connections → Connected groups** in Planning Center Calendar
- "All Church Events" shows as **Whole Church** (no link); other groups link to `/groups/[slug]`; no connected group shows "TBD"
- The same connections decide which events appear on each group page's "Upcoming Events"
- **One widget everywhere:** `/events` and every group page render events with `src/components/shared/EventsFeed.astro`, so cards, month headings and the 6-week window (12 for featured) are identical; a group page just limits it to that group's events
- Logic: `src/utils/eventGroups.ts` (falls back to name/tag matching only if connections couldn't be synced)

### Groups/Ministries

1. Go to [Planning Center Groups](https://groups.planningcenteronline.com/groups)
2. Create or edit a group
3. Enable **Church Center Visible**

**What syncs to the website:**
- **Header image** - Group's header image
- **Description** - Group description text
- **Schedule** - Meeting schedule (e.g., "Every Wednesday at 7pm")
- **Leaders** - Members with role set to "Leader" (photos from People profiles)
- **Contact email** - Group contact email

### Hero Slider Images

Hero images are managed through Planning Center Services Media.

**Location:** [Planning Center Media - Website Hero Images](https://services.planningcenteronline.com/medias/3554537)

**Two types of images:**
1. **Home Page Slider** - Any image without `header_` prefix
2. **Page Headers** - Files prefixed with `header_` (e.g., `header_about.jpg`)

Images are automatically resized (max 1920×1080), compressed, and converted to WebP.

### Pastor & Team

1. Go to [Planning Center People](https://people.planningcenteronline.com)
2. Find the person's profile
3. Go to the **"Website - ROL.Church"** tab
4. Update Position Title and Bio
5. Update profile photo if needed

**Currently synced:** Andrew Coffield (Pastor), Christopher Huff (Foundations)

### Profile Photos

All profile photos on the website are synced from Planning Center People profiles:

- **Pastor page** (`/pastor`) - From Pastor Andrew's People profile
- **Group pages** (`/groups/*`) - Leader photos from each leader's People profile
- **Foundations page** (`/next-steps/foundations`) - From Christopher Huff's People profile

To update a photo, update it in Planning Center People → person's profile → profile photo.

### Live Stream (Cloudflare Stream)

The live page uses **Cloudflare Stream** for live streaming and recorded services.

- "Live" = the **service schedule** (Sunday 9:55 AM–12:30 PM and Wednesday 6:55–8:00 PM Central) **or the
  stream actually on air** (the browser asks Cloudflare's public lifecycle endpoint, so one-off streams
  show too) — one source, `src/utils/liveSchedule.ts` (header dot, /live, popup)
- During a service the player shows the live input; otherwise the latest service recording
- Countdown timer shows before next service
- **"We're live!" popup on every page** (`src/components/layout/LivePopup.astro`, in `Base.astro`): when a
  service starts while someone is on the site, it asks if they want to watch live (Watch Live → `/live`; on
  `/live` it switches the player in place). It only asks at the moment the service starts, not on every page
  load during a service, and "Not now" holds for that service. Tracked: `live_popup_shown`,
  `live_popup_watch`, `live_popup_dismiss`

**Video sync runs:**
- Daily at 6 AM CT
- Sundays at 1 PM and 2 PM CT (to catch the latest service)

### Facebook Photos (Hero Slider & Page Headers) - Automatic

Photos from the church Facebook page are **automatically analyzed and added** to the hero slider and any page without a designated `header_*` image from Planning Center Services Media. No manual work required!

**How it works:**
1. Daily at 6 AM CT, the sync fetches recent photos from the [River of Life Facebook page](https://www.facebook.com/rolhenry)
2. Each photo is analyzed by AWS Rekognition (AI) to detect:
   - Number of people in the photo
   - Whether people are smiling
   - Any text overlays (to reject slides/screenshots)
3. Photos that qualify (3+ people, at least 1 smiling, no text) are:
   - Smart cropped to position faces at 1/3 from top
   - Optimized and converted to WebP
   - Added to the hero slider
   - Uploaded to Planning Center Media for backup/management

**Qualification criteria:**
- At least 3 people visible
- At least 1 person smiling (or 60%+ smiling)
- No text overlays (rejects slides, graphics, screenshots)

**Managing photos:**
- Photos sync automatically - just post good group photos to Facebook!
- To remove a photo from the slider, delete it from Planning Center Media (it won't re-sync)

**Custom page headers:**
To set a specific header image for a page, upload to Planning Center Media with the `header_` prefix:
- `header_about.jpg` → `/about` page
- `header_events.jpg` → `/events` page
- `header_contact.jpg` → `/contact` page
- etc.

The filename after `header_` should match the page's URL path. Pages without a custom header will use a random Facebook photo.

## Sync Scripts

All sync scripts are in the `scripts/` directory:

```bash
cd scripts
bundle install  # First time only

# Sync everything
ruby sync_all.rb

# Individual syncs
ruby sync_events.rb          # Events from Planning Center Calendar
ruby sync_groups.rb          # Groups from Planning Center Groups
ruby sync_hero_images.rb     # Hero images from Planning Center Media
ruby sync_team.rb            # Team members from Planning Center People
ruby sync_cloudflare_video.rb # Latest video from Cloudflare Stream
ruby sync_facebook_photos.rb  # Photos from Facebook (smile detection)
```

**Environment variables required:**
- `ROL_PLANNING_CENTER_CLIENT_ID` - Planning Center API credentials
- `ROL_PLANNING_CENTER_SECRET`
- `CLOUDFLARE_API_TOKEN` - For video sync
- `CLOUDFLARE_ACCOUNT_ID`
- `FB_PAGE_ID` - Facebook Page ID (for photo sync)
- `FB_PAGE_ACCESS_TOKEN` - Facebook System User Token
- `AWS_ACCESS_KEY_ID_ROL` - AWS credentials for Rekognition (smile detection)
- `AWS_SECRET_ACCESS_KEY_ROL`

### Automatic Syncing (GitHub Actions)

| Workflow | Schedule | Description |
|----------|----------|-------------|
| `sync-pco.yml` | Daily 6 AM CT | Full sync (PCO + Facebook photos + Cloudflare video) |
| `sync-cloudflare-video.yml` | Daily 6 AM CT + Sundays 1 PM & 2 PM CT | Latest video sync |
| `deploy.yml` | On push to main | Build and deploy |

## Project Structure

```
/
├── public/
│   ├── hero/           # Hero slider images
│   ├── groups/         # Group images and leader photos
│   └── team/           # Team member photos
├── src/
│   ├── components/     # Reusable Astro components
│   │   ├── HeroSlider.astro
│   │   └── PageHero.astro
│   ├── data/           # JSON data (auto-generated)
│   │   ├── events.json
│   │   ├── featured_event.json
│   │   ├── groups.json
│   │   ├── hero_images.json
│   │   └── team.json
│   ├── layouts/
│   │   └── Base.astro  # Main layout (header, footer, analytics)
│   └── pages/          # Website pages
├── scripts/            # Ruby sync scripts
└── .github/workflows/  # GitHub Actions
```

## Pages

| Route | Description |
|-------|-------------|
| `/` | Home page with hero slider and rotating testimonials |
| `/live` | Live stream / latest service recording |
| `/events` | Upcoming events calendar |
| `/events/[slug]` | Featured event detail pages |
| `/groups` | Ministry groups overview |
| `/groups/[slug]` | Individual group pages |
| `/about/pastor` | Senior pastor page |
| `/about` | About the church |
| `/about/contact` | Contact information |
| `/directions` | Location and directions |
| `/give` | Online giving |
| `/chillicothe` | Chillicothe campus: the building, timeline, and the "100 seats, 100 givers" $25/week ask. Update `SEATS_SPONSORED` at the top of `src/pages/chillicothe.astro` as givers sign up. |
| `/next-steps` | "Start here" hub: visit → connect → foundations → baptism → groups → serve |
| `/next-steps/visit` | Plan your visit (what to expect, kids, FAQ structured data) |
| `/connect` | Digital connect card for service QR codes: I'm new, prayer, next step, question (existing Church Center forms) |
| `/next-steps/baptism` | Baptism information |
| `/next-steps/foundations` | Foundations class |
| `/next-steps/volunteer` | Volunteer opportunities |

## Making Changes

### Edit Navigation or Footer

Edit `src/layouts/Base.astro` - contains header, navigation, footer, and analytics.

### Add a New Page

1. Create a new `.astro` file in `src/pages/`
2. Import the Base layout: `import Base from '../layouts/Base.astro';`
3. Wrap content in `<Base title="Page Title">...</Base>`
4. Add navigation link in `Base.astro` if needed

## Development

```bash
# Start dev server with hot reload
npm run dev

# Dev server on local network (mobile testing)
npm run dev -- --host

# Type checking
npm run astro check

# Build and preview production
npm run build && npm run preview
```

## Deployment

The site is hosted on **AWS S3 + CloudFront** ([`infra/site/README.md`](infra/site/README.md)).
Pushing to `main` deploys the test copy https://dev.rol.church; pushing a git tag deploys
https://rol.church.

## SEO & AI Discoverability

- Describe the church as **"a Pentecostal church"** in Henry, IL. Never use "Apostolic". Don't add doctrinal / "what we believe" content: belief questions are answered in person or via Contact.
- Every page gets a **per-page canonical URL** and Open Graph URL (from `Astro.url`) and a title ending in `| River of Life, Henry IL`.
- `Base.astro` emits `Church` JSON-LD on every page; pass extra page JSON-LD with the `schema` prop (`/next-steps/visit` adds `FAQPage`, `/next-steps` adds `ItemList`; event pages emit `Event`).
- `public/llms.txt` is a plain-text fact sheet for AI assistants (times, address, key pages). Keep it in sync with service times.
- Keep name, address, phone and service times identical here, on Google Business Profile, Facebook and Church Center.
- The hero slider stops animating for visitors with "reduce motion" turned on.

## Analytics

Tracking includes:
- **Google Analytics 4** - Page views, events
- **Microsoft Clarity** - Session recordings, heatmaps
- **Meta Pixel** - Facebook conversion tracking

Events tracked: page views, CTA clicks, form opens, scroll depth, time on page.

## Timezone

All event times are displayed in **Chicago time (Central Time)**.

## Content Update Checklist

### Weekly Updates

| Item | Where to Update | What It Updates | Link |
|------|-----------------|-----------------|------|
| Featured Event (Hello Bar) | Calendar → Event → Toggle "Featured" star | Yellow banner at top of every page | [Calendar Events](https://calendar.planningcenteronline.com/events) |
| Upcoming Events | Calendar → Create/Edit Event | Events page listing | [Calendar Events](https://calendar.planningcenteronline.com/events) |

### As Needed Updates (synced daily at 6 AM CT)

| Item | Where to Update | What It Updates | Link |
|------|-----------------|-----------------|------|
| Group Info | Groups → Edit Group | Group page content | [Groups](https://groups.planningcenteronline.com/groups) |
| Group Leaders | Groups → Members → Set role "Leader" | Leader photos/names on group pages | [Groups](https://groups.planningcenteronline.com/groups) |
| Group Events | Calendar → Event → Connections → Connected groups | Events shown on group pages (same widget and 6-week window as /events) | [Calendar Events](https://calendar.planningcenteronline.com/events) |
| Pastor Bio | People → Andrew Coffield → "Website - ROL.Church" tab | Pastor page text | [People](https://people.planningcenteronline.com) |
| Pastor Photo | People → Andrew Coffield → Profile Photo | Pastor page image | [People](https://people.planningcenteronline.com) |
| Hero Slider Images | Services → Media → "Website Hero Images" | Home page slider background | [Media](https://services.planningcenteronline.com/medias/3554537) |

### Automatic (No Action Needed)

| Item | How It Works | Frequency |
|------|--------------|-----------|
| Hero Slider Photos | AI selects good group photos from Facebook (3+ people, smiling) | Daily 6 AM CT |
| Live Stream | Service schedule (`src/utils/liveSchedule.ts`) | Real-time |
| Latest Service Recording | Syncs from Cloudflare Stream | Daily + After Sunday service |
| Service Countdown Timer | Calculated automatically | Real-time |
| Profile Photos | Synced from Planning Center People profiles | Daily 6 AM CT |

### Planning Center Forms

Forms embedded on the website that collect responses directly in Planning Center People.

| Form Name | Website Page | Edit Form |
|-----------|--------------|-----------|
| Plan Your Visit | `/next-steps/visit` | [Edit Form](https://people.planningcenteronline.com/forms/1102408) |
| Baptism Interest | `/next-steps/baptism` | [Edit Form](https://people.planningcenteronline.com/forms/1102414) |
| Foundations Class | `/next-steps/foundations` | [Edit Form](https://people.planningcenteronline.com/forms/1102413) |
| Volunteer Interest | `/next-steps/volunteer` | [Edit Form](https://people.planningcenteronline.com/forms/1102447) |
| Contact Us | `/contact` | [Edit Form](https://people.planningcenteronline.com/forms/1102449) |
| Giving | `/give` | [Planning Center Giving](https://giving.planningcenteronline.com) |

Forms open in a modal popup on the website. Submissions go to Planning Center People where you can view responses, trigger workflows, and follow up.

### Quick Links

| Platform | Link |
|----------|------|
| Planning Center Calendar | https://calendar.planningcenteronline.com/events |
| Planning Center Groups | https://groups.planningcenteronline.com/groups |
| Planning Center People | https://people.planningcenteronline.com |
| Hero Images Media | https://services.planningcenteronline.com/medias/3554537 |
| Church Center (Public) | https://rolhenry.churchcenter.com |
| Cloudflare Dashboard | https://dash.cloudflare.com |
| Facebook Page | https://www.facebook.com/rolhenry |
| GitHub Repository | https://github.com/River-of-Life-Henry/rol.church |

## Quick Reference

| Content | Source | Sync Script |
|---------|--------|-------------|
| Events | Planning Center Calendar | `sync_events.rb` |
| Featured Event | Calendar → Toggle "Featured" star | `sync_events.rb` |
| Groups | Planning Center Groups | `sync_groups.rb` |
| Group Leaders | Groups → Members → Role: Leader | `sync_groups.rb` |
| Hero Images (manual) | Services → Media → "Website Hero Images" | `sync_hero_images.rb` |
| Hero Images (auto) | Facebook page photos | `sync_facebook_photos.rb` |
| Pastor Info | People → "Website - ROL.Church" tab | `sync_team.rb` |
| Live Video | Cloudflare Stream | `sync_cloudflare_video.rb` |
