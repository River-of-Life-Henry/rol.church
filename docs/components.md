# Components

Every component lives in `src/components/<folder>/<Name>.astro` and has a doc
comment at the top of its frontmatter with the same information as here. If you
change a component, update both.

- [UI building blocks (`components/ui/`)](#ui-building-blocks)
  - [Icon](#icon) · [Button](#button) · [Photo](#photo) · [Section](#section) ·
    [SectionIntro](#sectionintro) · [SignupSection](#signupsection) ·
    [CardGrid](#cardgrid) · [ActionCard](#actioncard)
- [Site widgets (`components/shared/`)](#site-widgets)
  - [PageHero](#pagehero) · [PhotoPair](#photopair) · [EventsFeed](#eventsfeed) · [EventMonths](#eventsfeed) ·
    [EventList](#eventlist) · [EventCard](#eventcard) · [AddToCalendar](#addtocalendar) ·
    [GroupCard](#groupcard) · [LeaderCards](#leadercards-leadercard-and-personphoto)
- [Every-page pieces (`components/layout/`)](#every-page-pieces)
- [Home page sections (`components/home/`)](#home-page-sections)
- [How props, classes and scoped styles pass through](#how-props-classes-and-scoped-styles-pass-through)

Import paths below are from a page in `src/pages/`; adjust `../` for depth.

---

## UI building blocks

Generic shapes. They don't know about events or groups; they read church facts
only through `config/church.ts` types (e.g. a form key).

### MissingContent

`components/ui/MissingContent.astro`, the red "fill this in" helper. Renders
nothing when there's no problem or off the dev site (`SHOW_CONTENT_HELPERS`: dev.rol.church and local
`astro dev` only). Its look is inline styles, so a rol.church build ships no helper CSS.

| Prop | Type | |
|---|---|---|
| `spot` | `SpotKey` | Which content (`SPOTS` in `utils/contentCheck.ts`): label and where to fix it |
| `problem` | `Problem \| null` | Usually `checkText(value, spot)`; `'missing'` for images |
| `inline` | `boolean` | Inline instead of block |

```astro
<MissingContent spot="groupDescription" problem={checkText(group.description, 'groupDescription')} />
<MissingContent spot="groupImage" problem={group.hasHeaderImage ? null : 'missing'} />
```

### Icon

`components/ui/Icon.astro` renders a named icon from `utils/icons.ts`
(40 Material-style 24×24 icons). The SVG inherits the text color
(`fill="currentColor"`) and is hidden from screen readers.

| Prop | Type | Default | |
|---|---|---|---|
| `name` | `IconName` | required | Key of `ICONS` in `utils/icons.ts` (typed: typos fail the build) |
| `size` | `number` | none | Width/height in px. Omit to size with CSS (e.g. `.btn svg { width: 1.125em }`) |
| `class` | `string` | | Class on the `<svg>` |
| any other | | | Passed to the `<svg>` |

```astro
import Icon from '../components/ui/Icon.astro';

<Icon name="pin" size={18} />
<Icon name="star" class={filled ? 'filled' : 'empty'} />
```

Available names: `arrowLeft arrowRight book calendar calendarEvent calendarNote
car cash chat checkCircle churchCenter clipboardCheck clock contactCard
creditCard email facebook feedback group heart home moon music pauseCircle
people person phone phoneAlt pin play schedule school share star stroller tv
water waterFilled youtube youtubePlay`. To add one see
[recipes.md → Add an icon](recipes.md#add-an-icon).

Styling an icon from a parent's scoped CSS: target it with `:global(svg)`
(e.g. `.contact-item :global(svg) { color: var(--color-teal); }`) or give it a
class; see [scoped styles](#how-props-classes-and-scoped-styles-pass-through).

### Button

`components/ui/Button.astro`, the one link-button. Renders `<a class="btn …">`
with an optional icon. Styles are global (`styles/buttons.css`).

| Prop | Type | Default | |
|---|---|---|---|
| `href` | `string` | | Link target (or use `form`) |
| `form` | `FormKey` | | A Planning Center form from `FORMS` (`visit`, `foundations`, `baptism`, `volunteer`, `contact`, `prayer`); sets the URL and opens it in the Church Center modal |
| `churchCenter` | `boolean` | `false` | Open `href` in the Church Center modal (giving, other Church Center links) |
| `size` | `'md' \| 'large' \| 'cta'` | `'md'` | `md` small, `large` = `.btn-large`, `cta` = the big sign-up size (`.btn-large.btn-cta`) |
| `color` | `'teal' \| 'gold' \| 'ghost'` | `'teal'` | `gold` = Plan Your Visit / Chillicothe; `ghost` = outlined, for dark backgrounds |
| `icon` | `IconName` | | Icon before the text |
| `iconSize` | `number` | `20` | Icon px (CSS sizes it per button size anyway) |
| `external` | `boolean` | `false` | New tab + `rel="noopener noreferrer"` |
| `class` | `string` | | Extra class |
| any other | | | Passed to the `<a>` (`aria-label`, `data-*`…) |

```astro
import Button from '../components/ui/Button.astro';
import { GIVING_URL } from '../config/church';

<Button href="/next-steps/visit" icon="calendarNote">Plan Your Visit</Button>
<Button form="baptism" size="cta" icon="water">Sign Up</Button>
<Button form="visit" size="cta" color="gold" icon="contactCard">Plan My Visit</Button>
<Button href={GIVING_URL} churchCenter size="cta" icon="heart">Give Now</Button>
<Button href={loc.mapsUrl} external size="cta" icon="pin">Open in Google Maps</Button>
<Button href="#the-building" size="large" color="ghost" icon="home">See the building</Button>
```

Clicks on `.btn` are tracked automatically as `cta_click` (EventTracking), and
Church Center modal opens as `form_open`.

Not yet on Button (own styles, candidates to migrate): the event card action
pills (`.action-btn`), the contact page's `.btn-primary`/`.btn-outline`, the
Live page buttons and the home `HeroCards` buttons.

### StarRating

`components/ui/StarRating.astro`: five stars filled to the exact rating (4.4 =
four gold stars and a fifth 40% gold; never rounded). Screen readers hear
"Rated 4.4 out of 5", or the `label` you pass. Used on each home
review card. (The home "What People Are Saying" summary row, stars plus "4.4
on Google · 100% on Facebook", was removed at David's request, Dec 2026.)

| Prop | Type | Default | |
|---|---|---|---|
| `rating` | `number` | | 0–5, decimals allowed |
| `size` | `number` | `18` | Star size in px |

```astro
<StarRating rating={googleSummary.rating} size={22} />   <!-- home reviews summary -->
<StarRating rating={review.rating} size={14} />          <!-- each review card -->
```

### Photo

`components/ui/Photo.astro`, the one way to show a photo. Renders a
`<picture>` with the `.webp` twin of a site photo (`utils/images.ts`) and the
original as fallback; remote images (Planning Center event images) are served as-is.

| Prop | Type | Default | |
|---|---|---|---|
| `src` | `string` | required | `/hero/fb_….jpg` (from `PHOTOS`) or a URL |
| `alt` | `string` | required | What the photo shows; `""` if purely decorative |
| `eager` | `boolean` | `false` | Load immediately (above-the-fold photos); otherwise lazy |
| `width`, `height` | `number` | | On the `<img>` (prevents layout shift) |
| `class` | `string` | | Class on the `<img>` |
| any other | | | On the `<picture>` |

```astro
import Photo from '../components/ui/Photo.astro';
import { PHOTOS } from '../utils/pagePhotos';

<Photo src={PHOTOS.familyGroup} alt="Smiling River of Life church family gathered outdoors" />
```

The caller's style scope is applied to both `<picture>` and `<img>`, so a
parent's scoped `.in-person img { … }` keeps working.

**Faces in frame.** A photo with face data (`src/data/photo_faces.json`) gets
`data-face` and a fallback `object-position` (`utils/faceData.ts`), and
`FaceFrame` moves it inside its box so every face is visible. The caller only
says, on the `<img>`, what must stay clear of faces (any length, or a % of the
box):

```css
.card img { object-fit: cover; --face-safe-top: var(--box-slant); --face-safe-bottom: 2.75rem; }
```

`faces={false}` leaves the position to the caller's CSS. A raw `<img>` or a
background photo gets the same with `{...faceAttrs(src)}` /
`faceAttrs(src, { background: true })` (merge its `style` into yours).

### FaceFrame

`components/ui/FaceFrame.astro`, included once in `layouts/Base.astro`. For
every `[data-face]` element (an `<img>` with `object-fit: cover`, or an element
with `background-size: cover`) it sets `object-position` / `background-position`
in px so every main face (with headroom) is inside the box minus its
`--face-safe-top/right/bottom/left`, and recomputes when the box resizes. Sets
`--face-x` / `--face-y` (the faces' center in the box; the home slider zooms
toward it). Math: `utils/faceFraming.mjs` `coverFrame`. Insets in use:

| Where | Insets |
|---|---|
| `PhotoPair` | top `--box-slant`, bottom 2.75rem (caption) |
| `PageHero`, event page hero, `HeroSlider` | top `--header-offset` (fixed header), bottom `--slant-size` |
| `EventCard` photo | left 35% (the fade) |
| `PersonPhoto` (every round photo) | 8% each side |
| `GroupCard` header | bottom 3.5rem (group name) |
| Chillicothe family photo | bottom 3rem (caption) |

Checked by `scripts/check-faces.mjs` (build) and
`tools/visual-diff/face-audit.js` (every face at every size).

### Section

`components/ui/Section.astro`, a page body section: `<section class="page-content">`
(padding `4rem 2rem`) with a centered container.

| Prop | Type | Default | |
|---|---|---|---|
| `width` | `number` | `900` | Max content width in px (sets `--content-width`) |
| `compactOnMobile` | `boolean` | `false` | `3rem 1.25rem` padding at ≤768px (md) |
| `class` | `string` | | Extra class on `<section>` |

```astro
<Section width={800}> … </Section>
<Section compactOnMobile> … </Section>
```

### SectionIntro

`components/ui/SectionIntro.astro`, the centered `h2` + lead paragraph that
opens a section (global `.intro`). The slot is the paragraph (optional).

| Prop | Type | |
|---|---|---|
| `title` | `string` | The `h2` |
| `class` | `string` | Extra class, e.g. to tweak the paragraph from the page: `.give-intro :global(p) { max-width: 600px; }` |

```astro
<SectionIntro title="Serve With Us">At River of Life, we believe…</SectionIntro>
```

Optional `action` slot: a `Button` under the paragraph, so the page's main step is near the top.

### SignupSection

`components/ui/SignupSection.astro`, the closing "ready? sign up" block:
`h2`, one line and a big `Button` that opens a Planning Center form.

| Prop | Type | |
|---|---|---|
| `title` | `string` | Heading |
| `form` | `FormKey` | Which form the button opens |
| `button` | `string` | Button text |
| `steps` | `InterestStep[]` | Optional "what happens next" cards over the button (`AFTER_INTEREST` in `config/interest.ts`) |
| `icon` | `IconName` | Button icon |

```astro
<SignupSection title="Interested in Being Baptized?" form="baptism" icon="water" button={INTEREST_BUTTON.baptism}>
  Let us know you're interested, and we'll reach out to…
</SignupSection>
```

**Wording:** these pages ask who's **interested** and offer to talk, never "Register", "Sign Up" or
"Join". Button text lives in `INTEREST_BUTTON` (`config/interest.ts`). Never imply a start date:
Foundations runs about once a quarter (`FOUNDATIONS_CLASS` in `config/church.ts`), and baptism and
volunteering start with a conversation.

Used by Baptism, Foundations and Volunteer.

### StepCards

`components/ui/StepCards.astro`, numbered steps as slanted cards: badge (`when`, or the step's number),
icon, title, one line. Prop: `steps`. Used by FirstSunday and SignupSection.

### CardGrid

`components/ui/CardGrid.astro`, an `h3` over a responsive grid
(`minmax(200px, 1fr)`) of simple light-blue text cards (title + one line),
each slanted.

| Prop | Type | Default | |
|---|---|---|---|
| `title` | `string` | required | Heading over the grid |
| `items` | `{ title: string; text: string; verse?: { text, cite } }[]` | required | The cards; a `verse` (see Verse) is pinned to the card's bottom so verses line up across a row |
| `centered` | `boolean` | `false` | Center the card text |
| `accent` | `boolean` | `false` | Gold stripe on each card's left edge |

```astro
<CardGrid title="Why Get Baptized?" centered items={[
  { title: "For Remission of Sins", text: "Baptism in Jesus' name washes away our sins…" },
]} />
```

Used by Baptism ("Why Get Baptized?", centered, each card with its KJV verse) and Volunteer ("Serving Opportunities", accent).

### Verse

`components/ui/Verse.astro`: a short Bible quote under a thin gold rule, the
reference in small caps with "KJV". Quote the KJV word for word (public
domain); trim with "…". Props: `text`, `cite`, `onDark`.

```astro
<Verse text="Arise, and be baptized, and wash away thy sins, calling on the name of the Lord." cite="Acts 22:16" />
```

### ActionCard

`components/ui/ActionCard.astro`, a card that leads somewhere: title, text
(slot) and a `Button`.

| Prop | Type | Default | |
|---|---|---|---|
| `title` | `string` | required | |
| `cta` | `string` | required | Button text |
| `icon` | `IconName` | required | Button icon |
| `href` / `form` | `string` / `FormKey` | | Where the button goes (`form` opens the Church Center modal) |
| `number` | `number` | | Numbered step: number badge left, teal stripe on the left edge. Without it: teal stripe on top, button at the bottom |
| `as` | `'div' \| 'li'` | `'div'` | Use `li` inside an `<ol>` |

```astro
<ActionCard title="Prayer Request" form="prayer" cta="Share a Request" icon="heart">
  How can we pray for you? We would be honored to pray with you.
</ActionCard>

<ol class="steps">
  {steps.map((s, i) => (
    <ActionCard as="li" number={i + 1} title={s.title} href={s.href} cta={s.cta} icon={s.icon}>{s.text}</ActionCard>
  ))}
</ol>
```

Used by Connect (top-stripe cards) and Start Here (numbered steps).

---

## Site widgets

### PageHero

`components/shared/PageHero.astro`, the photo header at the top of a page:
`h1` (+ optional script subtitle) over a photo with a navy overlay and a
slanted bottom edge (`--hero-slant`).

| Prop | Type | Default | |
|---|---|---|---|
| `title` | `string` | required | The page's `h1` |
| `subtitle` | `string` | | Script-font line under the title |
| `image` | `string \| null` | auto | Photo path. Omitted: picked from `hero_images.json` by URL. `null`: no photo (plain navy) |
| `focus` | `string` | `PHOTO_FOCUS[image]` or `center 30%` | CSS `background-position` |

```astro
<PageHero title="Events" subtitle="Everyone is welcome at every event. Bring a friend!" image={PAGE_HERO.events} />
<PageHero title={group.name} image={groupHeaderPhoto(group.slug)} />
```

The event detail page has its own left-aligned hero (`.event-hero`); it slants the same way.

### PhotoPair

`components/shared/PhotoPair.astro`, two captioned photos side by side
(first wider, `3fr 2fr`; stacked on phones), each a slanted box with a navy
caption fade. Uses `Photo`.

| Prop | Type | |
|---|---|---|
| `photos` | `[{ src, alt, caption? }, { src, alt, caption? }]` | Exactly two, from `PHOTOS` |

```astro
<PhotoPair photos={[
  { src: PHOTOS.family, alt: 'A smiling River of Life family…', caption: 'Bring the whole family' },
  { src: PHOTOS.farmKids, alt: 'A smiling mom with two boys…', caption: 'Kids are welcome here' },
]} />
```

Used by Start Here, Plan a Visit, Baptism, Foundations and Volunteer.

### EventsFeed

`components/shared/EventsFeed.astro`, **the** upcoming-events widget. Events
come from `upcomingEvents(group?)` (`utils/eventFeed.ts`: display window 6
weeks, featured 12, each event's groups attached) and render as
`EventMonths` → `EventList` → `EventCard`. `PastEvents` is the same chain with
`pastEvents(group?)` and `past`, so upcoming and past events look the same.

**Event pieces, one of each:**

| Piece | Where | Job |
|---|---|---|
| `upcomingEvents` / `pastEvents` | `utils/eventFeed.ts` | Pick the window, keep a group's events, attach `displayGroups` |
| `showsAsFeatured(event, past)` | `utils/eventFeed.ts` | Featured treatment only while upcoming (card, badge month, detail link, image check) |
| `eventIssues(event, past)` | `utils/contentCheck.ts` | Red helpers on every card, upcoming and past; `/content-check/` lists both |
| `EventMonths` | `components/shared` | Month headings + an `EventList` per month (`heading`, `past`, `showGroup`) |
| `EventList` / `EventCard` | `components/shared` | The list and the one event card |
| `featuredEventPages()` | `utils/eventFeed.ts` | Which featured events get `/events/<slug>/` and a share card |
| `chicago` / `chicagoDay` / `eventDate` / `eventTime` | `utils/dates.ts` | Every date and time on the site, in Central time; all-day events read "TBD" |
| `LISTED_GROUPS` / `GROUP_REFS` | `utils/groups.ts` | Groups visitors see (nav, /groups, llms.txt); every group for event matching |

The event detail page shows the same red helpers as the event's card (`eventIssues`).

| Prop | Type | Default | |
|---|---|---|---|
| `group` | `GroupRef` | | Only events connected to this group |
| `filters` | `boolean` | `false` | Toolbar with a chip per group (linking to its group page) + the subscribe button. Old `/events?group=<slug>` links redirect to the group page |
| `spotlight` | `boolean` | `false` | Featured events pinned first (same navy-and-gold card they get in their month) |
| `title` | `string` | | Heading above the feed (month headings become `h3`) |
| `emptyText` | `string \| null` | "No upcoming events…" | `null` hides the whole feed when empty |

```astro
<EventsFeed filters spotlight />                                         <!-- /events -->
<EventsFeed group={group} title="Upcoming Events" emptyText={null} />   <!-- group page -->
```

Every feed shows a subscribe button: "Subscribe to the River of Life Calendar"
on `/events`, "Subscribe to <Group> Events Calendar" on a group page. Both
subscribe to the **whole** church calendar.

Client side it hides months whose events have all ended and hides an empty feed.

### EventList

`components/shared/EventList.astro`, a list of `EventCard`s plus the
client-side behavior for all cards on the page: "Happening now / Today /
Tomorrow / This week" badges (Chicago time), hiding ended events (re-checked
every minute; fires `events:updated`) and Register click tracking. Normally
used only through `EventsFeed`.

| Prop | Type | |
|---|---|---|
| `events` | event[] | Already filtered/sorted |
| `title` | `string` | Optional heading |
| `showGroup` | `boolean` | Show each event's group(s) |
| `past` | `boolean` | Events that already happened (passed to `EventCard`) |

### EventCard

`components/shared/EventCard.astro`, one event. Date badge, flags
(`when-badge`, Featured), title (links to the detail page for featured events,
else the registration link), time, location (River of Life - Henry →
`/directions`, elsewhere → Google Maps), group(s), short description, and
actions: Register, View Details, `AddToCalendar`.

- Photo panel on the right: the event's Planning Center header image; only if it
  has none (and `showGroup`), the first connected group's photo.
- Featured events are always the big navy-and-gold card.
- Accents are left stripes (teal = has registration, gold = featured list card),
  never full borders (the slant would cut them).
- Each card has an anchor id `event-<slug>-<yyyy-mm-dd>` (links to one event's card).

| Prop | Type | Default | |
|---|---|---|---|
| `event` | event | required | From `events.json` (+ `displayGroups` from EventsFeed) |
| `showGroup` | `boolean` | `false` | Show group(s) and allow the group photo |
| `pinned` | `boolean` | `false` | The copy pinned at the top of `/events` (no anchor id, to avoid duplicates) |
| `past` | `boolean` | `false` | Already happened: the same card and red helpers, minus Register / View Details / Add to Calendar / "Today" badge; a featured event is an ordinary past card |

### AddToCalendar

`components/shared/AddToCalendar.astro`, the one "Add to Calendar" control.
One plain link, no menu (David, 2026-12-14), to **https://ca.rol.church**
(`CALENDAR_SUBSCRIBE_URL` in `utils/calendar.ts`), the same subscribe page Church Center's cards
use: Apple devices go straight to "Add Subscription Calendar", computers to Google Calendar,
phones get Google's steps, other apps a copy button. It subscribes to the **whole** River of Life
calendar (Planning Center iCal feed), never a single event. Clicks are tracked as `add_to_calendar`.

| Prop | Type | Default | |
|---|---|---|---|
| `variant` | `'pill' \| 'block' \| 'subscribe' \| 'link'` | `'pill'` | Event card pill · full-width on the event page · big teal button atop every feed · plain link that matches the links around it (footer Connect: "Subscribe to Calendar") |
| `label` | `string` | "Add to Calendar" | Button text |

```astro
<AddToCalendar />
<AddToCalendar variant="block" />
<AddToCalendar variant="subscribe" label="Subscribe to the River of Life Calendar" />
<AddToCalendar variant="link" label="Subscribe to Calendar" />   <!-- footer -->
```

One menu open at a time; closes on outside click/Escape; tracks `add_to_calendar`.

### GroupCard

`components/shared/GroupCard.astro`, a group on `/groups`: header image, name,
description and leader avatars, linking to `/groups/<slug>`. Props: `group`,
`cacheVersion`.

### LeaderCards, LeaderCard and PersonPhoto

**Everyone the site introduces looks the same: a round photo and a name, never a bio** (David,
2026-12-28; the build fails if a bio reaches a page or a script, `check-seo.mjs`).

- `components/shared/LeaderCards.astro`: the widget pages use: a heading over a grid of cards (one
  person: one centered card). Props: `people`, `title`, `cacheVersion`; the slot goes under the cards.
  Group pages, Foundations ("Meet the Teacher"), the pastor page and `PastorWelcome`.
- `components/shared/LeaderCard.astro`: one card (`leader`, `cacheVersion`); used by LeaderCards.
- `components/shared/PersonPhoto.astro`: the round photo, or initials without one. Props: `person`,
  `alt`, `cacheVersion`. The parent sets `--person-size`, `--person-border`, `--person-shadow`. Also
  used by GroupCard, PrayerRequestButton and PrayerPopup.

People outside groups (`PASTOR`, `PASTORS`, `FOUNDATIONS_TEACHER`) come from `utils/people.ts`.

```astro
<LeaderCards title="Meet the Teacher" people={[FOUNDATIONS_TEACHER]} />
```

---

### FirstSunday

`components/shared/FirstSunday.astro`: "Your First Sunday", step by step
(`config/visit.ts` FIRST_SUNDAY: park → doors → 10 AM Sunday School → 11 AM
worship → say hello), five slanted cards (2 columns ≤1024, a numbered list
≤480), then Plan Your Visit + Get Directions. Props: `title`, `intro`, `cta`
(default true). Home page and Plan Your Visit (`cta={false}`).

### PastorWelcome

`components/shared/PastorWelcome.astro`: "Our Pastors": the pastors' LeaderCards card, "Meet Our
Pastors" and "Watch a service online first". Home, Plan Your Visit, About.

### ServiceSchedule

`components/shared/ServiceSchedule.astro`: the weekly schedule on Plan Your
Visit: a navy panel per day (`SERVICE_TIMES`: gold time badge, name, `about`
line, `link` such as Kids / Youth, "usually wraps up around" the day's `ends`)
and a "Where" panel (address → /directions, parking, Get Directions, watch
online). 3 columns desktop, 2 + full-width Where ≤1024, stacked ≤768.

### ChoiceCards

`components/shared/ChoiceCards.astro`: "your choice" between two options, photo
cards side by side with a gold "or" badge (stacked ≤768). An option without a
photo shows MissingContent (spot `pagePhoto`), never a stock image. Baptism
("Your Choice": the Illinois River or the heated baptismal tank).

## Every-page pieces

Mounted by `layouts/Base.astro` (or the Footer); you don't add these to pages.

| Component | What it does |
|---|---|
| `Header` | Logo, nav (Watch Live with live dot, Next Steps ▾, Groups ▾ from `groups.json`, Events, About ▾; Chillicothe is deliberately not listed), the gold **Plan a Visit** pill after the menu on desktop; ≤1024 it is the **last item of the menu panel** (a gold button; the panel scrolls on short screens and pads its bottom clear of the prayer button), hamburger menu on mobile. Dropdowns and the mobile panel are slanted with rounded corners. The live dot uses `utils/liveSchedule.ts`. |
| `HelloBar` | Gold bar at the top announcing the featured event (`featured_event.json`); hides after the event ends. Slanted bottom edge. |
| `LivePopup` | "We're live!" dialog on any page the moment a service starts (the service schedule or the stream actually on air, `utils/liveSchedule.ts`). "Not now" holds for that service. On `/live`, "Watch Live" switches the player in place. |
| `Footer` | `VisitInvite` on top, then service times (`SERVICE_TIMES`), location (`HENRY`), contact (`CHURCH.phone`), social links (`SOCIAL_LINKS`). Slanted top. Mounts `PrayerRequestButton`. |
| `VisitInvite` | "New here? We'd love to meet you." + times/address line + Plan Your Visit / Get Directions, at the top of every footer except on `NO_VISIT_INVITE` pages (Plan Your Visit itself, content check, previews; `layouts/Base.astro`). |
| `PrayerRequestButton` | Floating "How can I pray for you?" button with the pastor's photo; opens the `prayer` form. |
| `PastEvents` | "Past 90 Days" under the upcoming events on /events and each group page (`group` prop): events that ended in the last `PAST_EVENTS_DAYS`, newest first: `pastEvents()` → `EventMonths past`, the same months, cards and red helpers as `EventsFeed` (no Register / Details / Add to Calendar; featured past events are ordinary past cards). |
| `FormModal` | Our pop-up for Planning Center forms and giving (replaces Church Center's modal script): slanted rounded box, photo across the top (the link's/card's photo, else the page header photo, else `utils/formPhotos.ts`), the form in a frame (scaled to fit on phones). Any `data-open-in-church-center-modal="true"` link; `data-open-form-on-load` opens one on load (Give page). Back closes it, and "Form not loading? Open it here" goes to the form in the same tab. Warm-up: a form starts loading when its link is hovered (100ms), touched or focused, and pages with a form link preconnect to Church Center, so it opens almost instantly; never all forms up front (page weight, and each load counts a view in Planning Center form analytics). |
| `PrayerPopup` | "May we pray for you?" exit popup: desktop only, after engagement, once per visit / 30 days, never after the prayer form was opened, 50/50 holdout for measuring. Settings: `PRAYER_POPUP` in `config/church.ts`. |
| `Analytics` | Starts the analytics tools listed in `config/analytics.ts` (loaded after the page) and Bugsnag (head). |
| `EventTracking` | Starts the interaction tracker (`utils/interactions.ts`): every click, hover, scroll, section, timer, toggle, copy, form and conversion, to every tool. See docs/analytics.md. |

---

## Home page sections

| Component | What it does |
|---|---|
| `HeroSlider` | Full-screen rotating photos (`HOME_SLIDES` in `utils/pagePhotos.ts`: worship, praise, teaching/preaching, the sanctuary) with Ken Burns motion; holds the `HeroCards`. |
| `HeroCards` | "Plan Your Visit" and "Watch Live" cards (slanted, rounded). Watch Live shows the live dot during services. |
| `ServiceInfoBar` | Navy bar: each day's service times (`dayTimes()`) and the address; slanted bottom. |
| `AboutSection` | "Where life begins" intro with a link to `/about`. |
| `FirstSunday`, `PastorWelcome` | (shared widgets above) after the About section, in `Section`s |
| `TestimonialsCarousel` | Three flipping columns of reviews (`reviews.json`). Long reviews open in place ("Read more", which stops that column turning); cards never link off the site. A `slant-section`. Every card is the same size (the cards of a column share one grid cell; rows are `1fr`, so all as tall as the longest review) with its content centered top to bottom; cards pad `calc(var(--box-slant) + …)` so the slant never touches the avatar or stars. |

---

## Print documents

### PrintCalendar

`components/print/PrintCalendar.astro`: a whole printable document (its own `<html>`, no `Base`):
one US Letter landscape month grid with event names only, sized to the largest text that fits.

| Prop | Type | |
|---|---|---|
| `month` | `PrintMonth` | from `printMonth('2027-01')` (`utils/printCalendar.ts`) |
| `check` | `boolean` | red marks on events missing a time, location or group, plus a page listing them (dev site only) |
| `follow` | `number` | static month links (`this_month` 0, `last_month` -1, `next_month` 1): an inline script jumps to the right month if it has turned since the build |

Used by `pages/print/calendar/[month]/index.astro` (months and the static links) and `[month]/check.astro`; printed to PDF by the
monthly email job. Each event is a `PrintEventBlock` (`components/print/PrintEventBlock.astro`:
props `event`, `check`, `room`, `bar`, `style`): a `.slant-box.slant-box-sm` block (navy, teal, or gold
with the *Don't miss* kicker) inside a wrapper that draws its shadow strip. Details: [printable-calendar.md](printable-calendar.md).

## How props, classes and scoped styles pass through

Astro scopes a component's `<style>` to elements rendered **in that file**
(it adds `data-astro-cid-…` attributes). Two consequences:

1. **A page's scoped CSS can style a child component's root element.** Every
   `ui/` component forwards unknown attributes (`...attrs`) to its root, which
   includes the caller's scope attribute. So on a page:
   ```astro
   <Button class="ask-btn" …>…</Button>
   <style> .ask-btn { font-size: 1.1rem; } </style>   <!-- works -->
   ```
2. **It cannot reach elements inside the child.** Use `:global()` for those:
   ```css
   .give-intro :global(p) { max-width: 600px; }      /* <p> inside SectionIntro */
   .contact-item :global(svg) { color: var(--color-teal); }  /* <svg> inside Icon */
   ```

When you write a new `ui/` component, follow the same pattern: accept
`[attr: string]: unknown` in `Props`, destructure `...attrs` and spread it on
the root element.

### PrintCalendarButton (`components/shared/PrintCalendarButton.astro`)

"Print This Month's Calendar" pill (print icon) that opens `PRINT_CALENDAR_URL`
(`/print/calendar/this_month/`, utils/calendar.ts) in a new tab; the printable page opens the print
dialog itself. Used once: the events page toolbar, under the Subscribe button (EventsFeed). Tracked as
`print_calendar`. Props: `label` (default "Print This Month's Calendar").
