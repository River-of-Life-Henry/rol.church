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
| `CHURCH.name` | "River of Life" | |
| `CHURCH.phone` / `phoneHref` / `phoneIntl` | `(309) 364-3165` / `tel:+13093643165` / `+1-309-364-3165` | `<a href={CHURCH.phoneHref}>{CHURCH.phone}</a>` |
| `CHURCH.email` | `info@rol.church` | schema.org |
| `CHURCH.location` | `HENRY` (see locations) | |
| `SOCIAL` | `facebook`, `youtube`, `youtubeVideos`, `churchCenter` URLs | |
| `SOCIAL_LINKS` | `[{ label, url, icon }]` for Facebook, YouTube, Church Center, in display order | footer, contact page |
| `GIVING_URL` | Church Center giving page | `<Button href={GIVING_URL} churchCenter …>` |
| `FORMS` | Planning Center People form ids by key: `visit`, `foundations`, `baptism`, `volunteer`, `contact`, `prayer` | `<Button form="visit">`, `formUrl('prayer')` |
| `formUrl(key)` | Full form URL | |
| `SERVICE_TIMES` | `[{ day: 'Sunday', services: [{ time: '10 AM', name: 'Christian Education' }, …] }, { day: 'Wednesday', … }]` | footer, contact, visit, about, service bar |
| `dayTimes(day)` | "10 AM & 11 AM" | service bar |
| `longTime(time)` | "10 AM" → "10:00 AM" | about page |

**Changing service times:** edit `SERVICE_TIMES`. Then also check:
`utils/liveSchedule.ts` (when the stream is live), the schema.org
`openingHoursSpecification` and description in `layouts/Base.astro`, the FAQ
answers and kids paragraph in `pages/next-steps/visit.astro`, the `/live`
"Join us in person…" sentence, `public/llms.txt`, and the Planning Center events.

**Adding a form:** add its id to `FORMS` with a key; use `<Button form="key">`
or `formUrl('key')`. The Church Center modal script is already on every page.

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

`CHURCH_CALENDAR = { apple, google, outlook, https }`: subscribe links for the
Planning Center iCal feed "River of Life Church Calendar" (River of Life
calendar, listed events, public times). If the feed is ever recreated in PCO
Calendar, paste the new path into `FEED_PATH`.

## `src/utils/pagePhotos.ts`: photos

- `PHOTOS`: named, hand-picked photos (`/hero/fb_<YYYYMMDD>_….jpg`, each with a
  `.webp` twin). Always use these stable Facebook-sync names, never
  `/hero/1.jpg` (those are reshuffled on every sync).
- `PAGE_HERO`: which photo heads each page.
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

Events in use: `cta_click`, `form_open`, `outbound_click`, `phone_call`,
`email_click`, `navigation_click`, `event_group_click`, `social_click`,
`scroll_depth`, `time_on_page` (EventTracking); `add_to_calendar`;
`event_register_click`; `event_group_link`; `share`; `live_popup_shown/watch/dismiss`;
`live_page_view`, `live_stream_started`, `video_play/pause/complete/ready/progress/error`.

## `src/utils/images.ts`: image helpers

`webp(path)` (the `.webp` twin) and `isLocal(path)`. Used by `Photo` and `HeroSlider`.

## `src/utils/eventFilters.ts` and `eventGroups.ts`: event rules

- `isListedOnWebsite(event)`: false for events mentioning an `OFF_SITE_WORDS`
  word (currently "chillicothe") in name, location or tags; used by the lists,
  event pages and the hello bar.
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
| `events.json` | `{ updated_at, events: [{ id, name, slug, description, summary, startsAt, endsAt, location, allDay, tags, groups:[{id,name}], featured, imageUrl, registrationUrl }] }` | PCO Calendar: River of Life calendar, approved, visible in Church Center, no "hidden" tag, next 12 weeks |
| `featured_event.json` | `{ updated_at, event }` | First upcoming featured event (hello bar) |
| `groups.json` | `{ updated_at, groups: [{ id, name, slug, description, schedule, contactEmail, headerImage, hasHeaderImage, leaders }] }` | PCO Groups |
| `team.json` | `{ team: [{ slug, displayName, image, bio, … }] }` | PCO People |
| `hero_images.json` | `{ headers: { pageKey: path }, images: [paths] }` | PCO Media + Facebook |
| `reviews.json` | `{ summary: { google, facebook }, reviews }` | Google Places, Facebook |
| `cloudflare_video.json` | Latest recording | Cloudflare Stream |
| `facebook_photo_scores.json` | `{ photos: { path: { people, smiling, date, … } } }` | Facebook photo sync |
| `facebook_sync_state.json` | Sync bookkeeping | |

To change what the website shows, change it in Planning Center (publish an
event, mark it featured, connect a group, set a header image) and let the sync
run (or run `daily-sync.yml` from the Actions tab).
