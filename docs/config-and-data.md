# Config and data

Facts live in one place each. Pages and components import them; they never
type them in.

## `src/config/church.ts`: church facts

```ts
import { CHURCH, SOCIAL, SOCIAL_LINKS, GIVING_URL, FORMS, formUrl,
         SERVICE_TIMES, dayTimes, longTime, SITE_URL, CHURCH_CENTER_URL } from '../config/church';
```

| Export | What | Example use |
|---|---|---|
| `SITE_URL` | `https://rol.church`: canonical base for URLs and schema | `new URL(path, SITE_URL).href` |
| `CHURCH_CENTER_URL` | `https://rolhenry.churchcenter.com` | |
| `CHURCH.name` / `alternateNames` | "River of Life" / other names people use | schema, llms.txt |
| `CHURCH.description` | One-sentence description (says "Pentecostal", never "Apostolic") | schema, llms.txt |
| `CHURCH.fellowship` | UPCI (name, short, url): footer, schema `memberOf`, FAQ, llms.txt | |
| `FEATURES` | On/off switches: `phoneLive` (false: the PhoneLive section on /live and "listen by phone" in its description and llms.txt are hidden) | `live.astro`, `llms.txt.ts` |
| `INTERNAL_PATHS` | Deployed-but-internal files (`/content-check/`, `/content-check.txt`, `/presentation.html`): `robots.txt` disallows each, the build checks it | `public/robots.txt`, `check-seo.mjs` |
| `YOUTH_TIME` | "Wednesdays 7:15–8:15 PM" (Plan a Visit, FAQ, llms.txt) | |
| `CHURCH.slogan`, `pastors` | "Where life begins", "Andrew and Chelsea Coffield" | |
| `CHURCH.mapsPlaceUrl`, `geo` | Google Maps listing, building coordinates | schema |
| `CHURCH.shareImage` | `/og-default.jpg` (1200×630), the default social share image | `Base` |
| `CHURCH.phone` / `phoneHref` / `phoneIntl` | `(309) 364-3165` / `tel:+13093643165` / `+1-309-364-3165` | `<a href={CHURCH.phoneHref}>{CHURCH.phone}</a>` |
| `CHURCH.email` | `info@rol.church` | schema.org |
| `CHURCH.location` | `HENRY` (see locations) | |
| `SOCIAL` | `facebook`, `youtube`, `youtubeVideos`, `churchCenter` URLs | |
| `SOCIAL_LINKS` | `[{ label, url, icon }]` for Facebook, YouTube, Church Center, in display order | footer, contact page |
| `GIVING_URL` | Church Center giving link: **Offering (General) fund, Monthly** (`givingUrl()`) | `<Button href={GIVING_URL} churchCenter …>` |
| `givingUrl({ fund, frequency, amount })` | Prefilled giving link: `/giving/to/<fund-slug>`, `recurring=monthly` (Monthly) or `recurring=true` (Weekly), `default_amount`; checked on Church Center Dec 2026 | `/chillicothe` (Chillicothe Campus, $25 weekly) |
| `CHURCH.mailingAddress` / `mailingPoBox` | Mailing address for mail and checks: River of Life - Henry, PO Box 236, Henry, IL 61537 (David, 2026-12-18), one line per entry. Shown on Give → By Mail and Contact → Write to Us; in llms.txt and the Organization JSON-LD (`postOfficeBoxNumber`); the Church place keeps the street address. `null` = Give shows MissingContent on dev | `give.astro`, `about/contact.astro`, `llms.txt.ts`, `utils/seo.ts` |
| `SHORT_LINKS` | Short links → pages (`/visit/`, `/new/`, `/im-new/` → Plan Your Visit), built by `pages/[short].astro`: forward at once, with the target's title, canonical and share card; noindex, not in the sitemap | |
| `FORMS` | Planning Center People form ids by key: `visit`, `foundations`, `baptism`, `volunteer`, `contact`, `prayer` | `<Button form="visit">`, `formUrl('prayer')` |
| `FOUNDATIONS_CLASS` | Foundations class facts: `frequency` ("about once a quarter"), `time`, `length` | Foundations page, Next Steps, llms.txt |
| `REPLY_TIME` | How soon the church tries to answer forms ("48 hours"); word it "we try to" | `config/interest.ts` (Next Steps pages) |
| `formUrl(key)` | Full form URL | |
| `UNLISTED_GROUPS` (in `utils/groups.ts`, not config: browser scripts import config, and groups.json must never reach them) | Every group **Closed** for enrollment in Planning Center (automatic, `enrollment` in groups.json) plus the hand list (`all-church-events`, `board`, `leadership`, `maintenance`): not in the menu or on /groups, `noindex`, not in the sitemap | Header, groups pages |
| (rule) | Groups with **no leaders** in Planning Center aren't synced at all (scripts/sync_groups.rb skips them; e.g. Sages, 2026-12-18 David: keep it that way). Add a leader in Planning Center to put a group on the site | sync_groups.rb |
| `UNLISTED_PAGES` | Pages left out of the sitemap (`/chillicothe/`…; unlisted groups are left out too) | `astro.config.mjs` |
| `SERVICE_TIMES` | `[{ day: 'Sunday', services: [{ time: '10 AM', ends: '10:45 AM', name: 'Christian Education' }, { time: '11 AM', ends: '12:30 PM', … }] }, { day: 'Wednesday', … }]`. Change the Google and Apple listings' hours with it | footer, contact, visit, about, service bar, schema opening hours, llms.txt |
| `dayTimes(day)` | "10 AM & 11 AM" | service bar |
| `longTime(time)` | "10 AM" → "10:00 AM" | about page |

**Changing service times:** edit `SERVICE_TIMES`. Then also check:
`utils/liveSchedule.ts` (when the stream is live), the schema.org
`openingHoursSpecification` and description in `layouts/Base.astro`, the FAQ
answers and kids paragraph in `pages/next-steps/visit.astro`, the `/live`
"Join us in person…" sentence, `public/llms.txt`, and the Planning Center events.

**Adding a form:** add its id to `FORMS` with a key; use `<Button form="key">`
or `formUrl('key')`. The Church Center modal script is already on every page.

## `src/config/faq.ts`: visitor FAQ

`VISIT_FAQ` (`{ q, a }[]`, answers built from `SERVICE_TIMES`/`CHURCH`) and
`faqSchema(faqs)` (FAQPage JSON-LD). Shown on Plan a Visit as the "Questions
People Ask" accordion (and its JSON-LD) and in `/llms.txt`.

## `src/config/visit.ts`: first visit

`FIRST_SUNDAY` (the steps of a first Sunday, from `SERVICE_TIMES`/`HENRY`; the
FirstSunday widget) and `VISIT_FACTS` (`{ q, answer, icon }`: guest questions
the church must answer: accessibility, nursery, kids' safety, where to go).
`answer: null` = unknown: hidden on the live site; on dev its `sample` (copy
that reads naturally) shows under a red "sample text, confirm or replace"
helper (spot `visitFact`), also on /content-check/. **A sample is never shown
as fact.** `SERVICE_TIMES` services also carry `about` and `link` (the
ServiceSchedule lines).
Research: `docs/research/first-time-visitors.md`, `docs/research/conversion.md`.

## `src/utils/groupImages.ts`: real photo or stock pattern

`isStockGroupHeader(path)` / `groupImageProblem(group)`: a group header that
is one of Planning Center's stock low-poly patterns (MD5 list, each checked by
eye) is flagged "stock Planning Center pattern, not a real photo" on the group
page, on event cards that fade it in, and on /content-check/. Add a hash when
Planning Center hands out a new pattern. Build-time only.

## `src/utils/seo.ts`: search and AI metadata

| Export | What |
|---|---|
| `siteGraph()` | The site-wide JSON-LD `@graph` (WebSite, Organization, Church), rendered by `Base` on every page |
| `ids` | `@id`s of those nodes and the pastor (`ids.organization`, `ids.church`, `ids.pastor`…) for page schemas to reference |
| `absoluteUrl(path)` | `https://rol.church/…`, with a trailing slash for pages |
| `metaDescription(text, max = 155)` | Strips HTML and trims at a sentence/word boundary (never mid-word) |

Pages add their own JSON-LD with `<Base schema={…}>` (Event, ProfilePage,
VideoObject, FAQPage, ItemList), set their share image with
`<Base image={PAGE_HERO.x}>` and can opt out of search with `<Base noindex>`.
`/llms.txt` is generated by `src/pages/llms.txt.ts`. See
[research/seo.md](research/seo.md).

## `src/utils/contentCheck.ts`: missing-content helpers and the admin list

- `SPOTS`: every piece of Planning Center content the site shows (event
  description/image/time/location/group, group description/schedule/image,
  leader photo, photo age) with its label, **where to fix it in
  Planning Center** and length rules.
- `checkText(value, spot)` → `'missing' | 'too short' | 'too long' | 'looks like placeholder text' | null`
  (missing = under 3 characters; placeholder = keyboard mashing, a letter 4+
  times in a row, "test"/"TBD"…). `eventIssues(event)` for an event.
- `collectContentIssues()`: the full list behind **/content-check/** (admin
  page, unlisted, noindex) and **/content-check.txt** (plain text to paste
  anywhere).
- `SHOW_CONTENT_HELPERS`: the red helpers show only on the dev site (`SITE_URL`
  https://dev.rol.church, `IS_DEV_SITE` in `config/church.ts`) and a local `astro dev`.
  On rol.church (David, 2026-12-14: "nowhere to be found") they render nothing,
  `/content-check/` and `/content-check.txt` are removed and left out of robots.txt,
  and `astro.config.mjs` (`strip-dev-helpers`) fails the build if any helper text,
  class or link is left in `dist/`.
- `<MissingContent spot="…" problem={…} />` (components/ui) renders the red,
  italic helper in place: on event cards, event pages, group pages, leader
  cards, the pastor page and Foundations.

## `src/utils/locations.ts`: addresses

| Export | What |
|---|---|
| `HENRY` | `{ key, label: 'River of Life - Henry', city, state, zip, street, cityStateZip, full, directionsUrl: '/directions#henry', mapsUrl, mapEmbedUrl }` |
| `LOCATIONS` | `[HENRY]`, every listed campus (Directions page) |
| `postalAddress(loc)` | schema.org `PostalAddress` for JSON-LD |
| `resolveEventLocation(text)` | Turns a Planning Center location string into `{ name, address, url, external, campus }`: anything at the church shows as "River of Life - Henry" linking to `/directions`; other places link to Google Maps |

The church is always called "River of Life - Henry". Chillicothe is not a
listed location (its page `/chillicothe` is separate).

## `src/utils/liveSchedule.ts`: when we're live

`SERVICES` (Sunday 9:55 AM–12:30 PM, Wednesday 6:55–8:00 PM Central),
`getChicagoTime()`, `currentService()`, `isDuringService()`,
`currentServiceKey()`. Used by the header live dot, `/live` (countdown and
player) and `LivePopup`. "Live" is the schedule, never a poll of the real stream.

## `src/utils/calendar.ts`: calendar subscription

`CHURCH_CALENDAR = { apple, google, outlook, other }`: subscribe links (all but Outlook through
https://ca.rol.church; same as `CAL` in `design/church-center/pco/pages.js`) for the
Planning Center iCal feed "River of Life Church Calendar" (River of Life
calendar, listed events, public times). If the feed is ever recreated in PCO
Calendar, paste the new path into `FEED_PATH` and
`pages.js`, then redeploy ca.rol.church (`infra/CLAUDE.md`).

## `src/utils/pagePhotos.ts`: photos

- `PHOTOS`: named, hand-picked photos (`/hero/fb_<YYYYMMDD>_….jpg`, each with a
  `.webp` twin). Always use these stable Facebook-sync names, never
  `/hero/1.jpg` (those are reshuffled on every sync).
- `PAGE_HERO`: which photo heads each page.
- `HOME_SLIDES`: the home page slider (`HeroSlider`), in order, each with its
  `alt` and `kind` (`worship` / `praise` / `teaching` / `sanctuary`; David,
  2026-12-12: show what a Sunday looks like; 2026-12-14: 15 slides, alternating
  worship/praise/preaching (from `design/worship-photos/`) with outdoor/family/fun
  smiles (Facebook photos in `public/hero/`); the `family` kind). Every slide is `homeSlide('<name>')`:
  a color-corrected, web-sized copy in `public/hero/home/` made by
  `python3 scripts/enhance-slide-photos.py <name>` from `public/hero/<name>.jpg`
  (worship-library photos were first cropped to 16:9 on their faces and named
  `fb_YYYYMMDD_<slug>` so the 3-year photo check reads their date)
  (the original stays untouched for other pages; the sync never writes to
  `hero/home/`). Then run `scripts/update-photo-faces.py`.
  `stream_<YYYYMMDD>_….jpg` files are frames of the Sunday service recordings on
  Cloudflare Stream (how to pull one: design/church-center/README.md → "Watch Live
  photo"); the sync keeps `stream_*` files.
- `GROUP_PHOTOS` / `groupPhotos(slug)`: two photos per group page (`sure: false`
  = best guess: red helper on the page and listed on /content-check/;
  `DEFAULT_GROUP_PHOTOS` for a group not in the map).
- `TESTIMONIAL_PHOTOS`: the six smiling photos washed behind "What People Are
  Saying" on the home page (decorative, `aria-hidden`).
- `PHOTO_FOCUS`: optional `background-position` per photo for `PageHero`.

Rules: real, smiling River of Life people, from the last 3 years (the date is
in the filename). `src/data/facebook_photo_scores.json` has people/smiling
counts for every synced photo. See [recipes.md → Add a photo](recipes.md#add-a-photo).

## `src/utils/icons.ts`: icons

`ICONS` (name → SVG path) and `IconName`. Render with `<Icon>`. See
[components.md → Icon](components.md#icon).

## `src/utils/analytics.ts`: tracking

`track(name, params)` sends one event to GA4 (`gtag`), Microsoft Clarity
(custom tag: `event_label` › `method` › `event_category` › name) and the Meta
Pixel, whichever are loaded. Use it in every client `<script>`:

```astro
<script>
  import { track } from '../utils/analytics';
  button.addEventListener('click', () => track('share', { event_category: 'events', event_label: title }));
</script>
```

Every interaction is already tracked by `src/utils/interactions.ts`; the full
event catalog, the tool list and the on/off/debug switches are in
[analytics.md](analytics.md).

## `src/utils/images.ts`: image helpers

`webp(path)` (the `.webp` twin) and `isLocal(path)`. Used by `Photo` and `HeroSlider`.

## `src/utils/eventFilters.ts` and `eventGroups.ts`: event rules

- `isListedOnWebsite(event)`: false for events mentioning an `OFF_SITE_WORDS`
  word in name, location or tags; used by the lists, event pages and the
  hello bar. The list is empty: Chillicothe events are listed (2026-12-07).
- `filterEventsForDisplay(events)`: listed on the website, not ended; starts within 6 weeks, or 12
  weeks for featured events. `groupEventsByMonth()`.
- `getEventGroupsForDisplay(event, groups)`: an event's groups for display
  ("Whole Church" for All Church Events; link to `/groups/<slug>` when the
  group has a page). `eventMatchesGroup()` (connected groups from Planning
  Center; falls back to tags/name only when connections couldn't be synced).

The website's featured-event rules are mirrored by the daily PCO calendar
alert job (`phonelive/pco-calendar-all-day-check`), so keep them in step.

## `src/data/*.json`: synced data (do not edit)

Written by `scripts/*.rb` in `daily-sync.yml`; edits by hand are overwritten.

| File | Shape (top level) | From |
|---|---|---|
| `events.json` | `{ updated_at, events: [{ id, name, slug, description, summary, startsAt, endsAt, location, allDay, tags, groups:[{id,name}], featured, imageUrl, registrationUrl }] }` | PCO Calendar: River of Life calendar only (`CHURCH_CALENDAR_ID` 137221 in `sync_events.rb`), approved, visible in Church Center, no "hidden" tag, next 12 weeks |
| `featured_event.json` | `{ updated_at, event }` | First upcoming featured event (hello bar) |
| `groups.json` | `{ updated_at, groups: [{ id, name, slug, description, schedule, contactEmail, headerImage, hasHeaderImage, leaders }] }` | PCO Groups |
| `team.json` | `{ team: [{ slug, displayName, image, bio, … }] }` (`bio` is never shown. It is still synced because production, built from the last release tag with this data, shows it; stop syncing it, here and in groups.json, after the next release) | PCO People |
| `hero_images.json` | `{ headers: { pageKey: path }, images: [paths] }` | PCO Media + Facebook |
| `reviews.json` | `{ summary: { google, facebook }, reviews }` | Google Places, Facebook |
| `cloudflare_video.json` | Latest recording | Cloudflare Stream |
| `facebook_photo_scores.json` | `{ photos: { path: { people, smiling, date, … } } }` | Facebook photo sync |
| `facebook_sync_state.json` | Sync bookkeeping | |

To change what the website shows, change it in Planning Center (publish an
event, mark it featured, connect a group, set a header image) and let the sync
run (or run `daily-sync.yml` from the Actions tab).
