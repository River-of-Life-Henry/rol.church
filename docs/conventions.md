# Conventions (house rules)

These rules are how this site is written. They exist so that a change made in
one place shows up correctly everywhere, and so that the site looks like one
designed thing instead of a pile of pages.

## 1. Components first, always

Break every part of a page (section, card, button, list, photo, widget) into a
component and reuse it.

- **Before writing markup, look for a component** in
  [components.md](components.md). Most things already exist: `Section`,
  `SectionIntro`, `Button`, `ActionCard`, `CardGrid`, `SignupSection`,
  `PhotoPair`, `Photo`, `Icon`, `EventsFeed`, `EventCard`, `AddToCalendar`,
  `PageHero`…
- **If something appears twice, extract it.** The second copy is the signal.
  Move it into `src/components/ui/` (generic building block) or
  `src/components/shared/` (site-specific widget) and give it props for the
  differences.
- **Extend with a prop, don't fork.** If a component is almost right, add a
  prop (e.g. `Section compactOnMobile`, `PageHero focus`, `AddToCalendar
  variant`) rather than copying it.
- **One widget per job.** Events are only ever rendered by `EventsFeed` →
  `EventList` → `EventCard`. "Add to Calendar" is only ever `AddToCalendar`.
  Photos are only ever `Photo` (or `PhotoPair`, which uses it).
- **Every component has a doc comment** at the top of its frontmatter: what it
  is, usage examples and every prop. Keep it current when you change the
  component, and update [components.md](components.md).

## 2. Global and central, never hardcoded

| Kind of thing | The one place it lives |
|---|---|
| Phone, email, site URL, social links, giving URL, Planning Center forms, service times | `src/config/church.ts` |
| Addresses, maps links, campus names | `src/utils/locations.ts` |
| Live-stream schedule (when "live" starts/ends) | `src/utils/liveSchedule.ts` |
| Calendar subscribe links (PCO iCal feed) | `src/utils/calendar.ts` |
| Icons | `src/utils/icons.ts` (render with `<Icon>`) |
| Page and section photos | `src/utils/pagePhotos.ts` (`PHOTOS`, `PAGE_HERO`) |
| Analytics events | `src/utils/analytics.ts` (`track()`) |
| Colors, fonts, sizes, slant amounts | `src/styles/tokens.css` (CSS variables) |
| Shared CSS (buttons, sections, slants, base) | `src/styles/*.css` |

So: no phone numbers, addresses, form URLs, `https://www.facebook.com/…`,
hex colors (use variables), inline `<svg>`s or copies of the GA/Clarity/Pixel
snippet in pages or components. If you find one, move it to its home.

The few exceptions are deliberate and commented: long-form copy that mentions a
time inside a sentence (FAQ answers on Plan a Visit, the kids paragraph) and
the schema.org `openingHoursSpecification` in `Base.astro`.

## 3. Nothing is square

The pastor doesn't like square edges. Everything slants, rising from left to
right, parallel to the page header's bottom edge:

- Page headers (`PageHero`, the event page hero) end in a slant (`--hero-slant`).
- Boxes and cards carry `slant-box` (small ones add `slant-box-sm`).
- Full-width colored sections carry `slant-section` (they overlap their
  neighbors so no white wedge shows).
- Menus (header dropdowns, mobile menu) are slanted.
- The hello bar's bottom, the footer's top and the home page cards are slanted.
- Keep rounded corners: `border-radius` still shows on the high corners.
- Outlines don't survive a slant (the top/bottom border gets cut). Use a fill
  or a left stripe (`border-left`) instead of a full border on slanted boxes.
- Nothing may overlap a page header.
- Nothing may hide under the fixed header/hello bar: the first block on a page
  pads its top with `var(--header-offset)` (or `--header-offset-compact`),
  never a pixel value. See [styles.md → Clearing the fixed header](styles.md#clearing-the-fixed-header).

See [styles.md → Slants](styles.md#slants).

## 4. Real people, recent photos

**Standing rule: no photo of people older than 3 years anywhere on the site**
(logos and branding exempt). Synced photo filenames start with the date
(`fb_YYYYMMDD_…`; service-recording frames `stream_YYYYMMDD_…`); `npm run build` fails if a page uses an older one
(`scripts/check-photos.mjs`), the slider and fallback headers skip them
(`isCurrentPhoto()` in `utils/images.ts`), and /content-check/ lists photos
turning 3 within 90 days. Every page shows real, smiling River of Life people. No stock photos, no
backs of heads, no slides. Pick from `src/utils/pagePhotos.ts`; to add one see
[recipes.md → Add a photo](recipes.md#add-a-photo).

**Retired photos:** a photo taken off the site on request goes in
`RETIRED_PHOTOS` (Facebook photo id) in `utils/images.ts`; `isCurrentPhoto()`
then leaves it out of the slider and fallback headers even if the Facebook sync
keeps it in `hero_images.json`. Don't delete the file (eddm/ postcards may use
it) and don't hand-pick it in `pagePhotos.ts`. Retired so far: the Coffield
family portrait, Pastor in the red shirt (`…1398537739107818`, 2026-12-18).

## 5. Wording and naming

- The church location is always "River of Life - Henry".
- Chillicothe appears only on `/chillicothe` (the campus page); it is not in the
  menu or sitemap, and no other page mentions it, except events: Chillicothe
  events (e.g. Chillicothe Life Group) are listed like any other event.
- Every subscribe/Add to Calendar button subscribes to the **whole** River of
  Life calendar, whatever its label says.

## 5b. Missing content is called out

When Planning Center content is missing or not right, the page shows a red,
italic helper saying where in Planning Center to fix it (`<MissingContent>`),
and /content-check/ lists everything. Add new content spots to `SPOTS` in
`utils/contentCheck.ts`. Never paper over missing content with made-up text.

## 6. Thumb-friendly

Every button and link is at least 44×44px on phones, text is at least 12px,
nothing scrolls sideways. Use `Button`, `--tap` and `.tap-target`; run
`node tools/visual-diff/mobile-audit.js`, `header-audit.js` and `clip-audit.js` after layout changes. Only the five breakpoints in `src/config/breakpoints.json` (375 / 480 / 768 / 1024 / 1280); the build enforces it. See [mobile.md](mobile.md).

## 7. Search and AI

- Every page: one `<h1>`, a unique title and a description ≤160 characters
  that names River of Life and Henry, IL (`<Base title description>`), a share
  image (`<Base image={PAGE_HERO.x}>`).
- Structured data comes from `utils/seo.ts` and the page's `schema` prop;
  facts in it come from config, never typed in.
- Internal links use the trailing-slash URL (`/next-steps/visit/`).
- Say "Pentecostal", never "Apostolic", in our own wording (code, config, public files). Text synced
  from Planning Center may say it; `check-seo.mjs` only reads our source.
- `npm run build` enforces these (`scripts/check-seo.mjs`). See
  [research/seo.md](research/seo.md).

## 8. Verify, then ship

1. `npm run build` must pass (it also checks every local asset exists).
2. For any refactor or styling change, run the screenshot diff
   ([visual-testing.md](visual-testing.md)) against the previous version and
   look at every difference. "Looks the same" means pixel-identical unless the
   change was intended.
3. Check the browser console on the pages you touched (no errors).
4. Commit with a clear message and push to `main`; `deploy.yml` deploys to
   https://dev.rol.church. Watch the run (`gh run watch`) and spot-check the live page.
5. When `scripts/` change, also run `daily-sync.yml`.
6. Update the docs (`docs/`, the component's doc comment, `CLAUDE.md`) in the
   same commit as the change.
