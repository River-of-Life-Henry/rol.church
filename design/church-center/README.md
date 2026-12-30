# Church Center redesign (rolhenry.churchcenter.com)

Goal: make Church Center (the Planning Center app and site members use for
events, groups, signups, giving and forms) look and work like the new website,
and turn its home page into a clear "what do I do next" screen.

Not deployed with the website: this folder lives outside `src/` and `public/`,
so nothing here ships to rol.church (`scripts/check-seo.mjs` fails the build if
docs ever end up in `dist/`).

- `graphics.json`: every graphic (file, size, photo, words, alt text, where it goes)
- `render.cjs`: renders them from the site's brand (`tokens.css` colors,
  `icons.ts` icons, `public/hero` photos, Montserrat + Dancing Script) and
  screenshots `mockup.html` → `out/`
- `mockup.html`: the proposed Home and Next Steps pages, built only from blocks
  Church Center has
- `out/`: the JPGs to upload, plus `mockup-*.jpg`

```bash
NODE_PATH=tools/visual-diff/node_modules node design/church-center/render.cjs
ONLY=tile-give.jpg node design/church-center/render.cjs     # one graphic
```

Also here: `make-map.py` builds the Find-us map photo (OpenStreetMap + a logo pin),
`label-sizes.py` makes size-labeled review copies, `faces.swift` finds faces for framing,
and `pco/pages.js` builds the pages (the full recipe is in [`API.md` → "Rebuild from
scratch"](API.md#rebuild-from-scratch-everything-in-order)).

### `graphics.json` fields

One entry per graphic in `graphics[]`. `render.cjs` writes `out/<file>`.

| Field | Kinds | What it does |
|---|---|---|
| `file` | all | Output name in `out/` (also the key in `IMAGES` in `pco/pages.js`) |
| `kind` | all | `header` (1920×1080), `banner` (1920×720), `tile` (1080×1080), `choice` (1920×480, no photo), `services` (1920×1080, photo + each day's service times from `services`: `[day, [[time, name], …]]`; no button), `cover` (social headers, any size), `group` (Planning Center group header, 1920×1080; see API.md → "Group header images") |
| `size` | all | `[w, h]` in pixels |
| `photo` | not `choice` | `/hero/fb_<YYYYMMDD>_….jpg` (from `public/`) or `photos/<name>_<YYYYMMDD>_….jpg`. The date in the name is required, and older than 3 years fails the render |
| `script` | all | Gold handwriting line (Dancing Script). Above the title, except on tiles and choice cards where it sits below |
| `title` | all | Big white Montserrat title (shrinks automatically when long) |
| `titleSize` | group | Title size in px when the name is too long for the circle (default 130) |
| `lines` | header, banner, cover | Smaller white lines under the title (times, address); `""` (header, banner) adds a gap, e.g. between the times and the address |
| `button` | banner | Pill "button" drawn into the image (the whole image is the link) |
| `icon` | banner, tile, choice | Icon name from `src/utils/icons.ts`: on the button, in the gold circle on tiles and choice cards |
| `accent` | banner | `gold` = gold button with navy text; default = teal button with white text |
| `fill` | photo kinds | 0.2–0.9: how much of the photo window the group of faces fills (smaller = wider shot) |
| `zoom` | photo kinds | Force a zoom (× "cover"), overriding `fill` |
| `focus` | photo kinds | `[x, y]` in graphic pixels: where the center of the faces lands (default per kind, e.g. header `[1470, 470]`). Larger x moves the people right |
| `safe` | cover | `[w, h]` centered safe area the text must stay inside |
| `alt` | all | Alt text (use the same in `pages.js`) |
| `use` | all | Note: where it goes and what it links to (`pages.js` is the source of truth) |

## Shaped graphics (slant + rounded corners), tested 2026-12-09

The pastor didn't like the square "blocks". Church Center takes no CSS, but it **keeps
transparency** in uploaded PNG and WebP images (checked in an Image block and a Collection
tile, on the dark and the light background, in the real Church Center draft preview). So
`shape.py` cuts every graphic (not the social covers) to the website's `.slant-box` shape:
top and bottom edges rising left to right, two rounded corners
(slant 4.5% of the width since 2026-12-09, was 3%; radius 2.4%; all four corners rounded since 2026-12-09, `ROUND_TIPS`), written to `out/shaped/<name>.webp` (~100-150 KB each).
The sizes live in `graphics.json` → `"shape"` (`slant`, `radius`, `pad`).

**Clear space inside the slant (2026-12-09, David: "ensure we have padding after the slant"; the
header logo sat tight and Find us lost the C of "Come see us").** `render.cjs` checks every word
(its full glyph box, Dancing Script reaches above its line), logo, icon circle, pill button and
arrow against the cut shape: each must sit `pad` × width (3%, 58px at 1920) inside the slanted
top/bottom and the sides. Headers and banners start their words below the slant; tiles keep the
icon and words off the corners; choice cards went from 1920×400 to 1920×480 (the 4.5% slant left
too little band) and center each part in the band where it sits. If words still don't fit, the
`.fit` block shrinks in 2% steps (to 76% at most; it prints which ones). Anything still too close
fails the render.

```bash
python3 design/church-center/shape.py              # after render.cjs
```

**Option 1 (slant 4.5%) is the chosen look and on every draft** (`IMAGES_SHAPED` in `pco/pages.js`).
David tried option 2 (photo a plain rectangle with faded edges, only the navy card slanted:
`STYLE=photo`, `IMAGES_PHOTO`) and went back to option 1 the same day. Every version is kept
as a backup: [versions/README.md](versions/README.md).

**Clear background? Compared on the draft-only page `shape-test` ("Shape test (delete me)",
archived 2026-12-09).**
One image shows on both the white (light mode) and near-black (dark mode) page, and Church
Center can't swap it per mode, so words need their own background. Three looks, same six
graphics each (`render.cjs` `STYLE=…`, then `shape.py --style …`):

| Option | Look | `STYLE` |
|---|---|---|
| 1 (chosen) | Navy panel with the words, photo beside it, clear slanted rounded edges | (none) |
| 2 (tried, backup) | Rectangular photo with faded edges; words on a slanted navy card or band | `photo` |
| 3 | No navy at all (transparent); white words with a dark outline | `clear` |

Uploaded mockup ids (shape-test only): photo 2414332-2414337, clear 2414338-2414343, in the
order header, plan-your-visit, tile-watch-live, tile-events, tile-groups, subscribe-apple.
Option 2 leaves the choice cards (no photo) as they are in option 1.

```bash
L=home-header.jpg,plan-your-visit.jpg,tile-watch-live.jpg,tile-events.jpg,tile-groups.jpg,subscribe-apple.jpg
STYLE=photo ONLY=$L node design/church-center/render.cjs && python3 design/church-center/shape.py --style photo
```

**Dark background always: not possible.** Church Center on the web follows each device's
light/dark setting (no setting to lock it); in the app each member can pick Light, Dark or
Match system on the Me page. The shaped graphics read well on both.

## Planning Center: be gentle

The church's login gets blocked if Planning Center / Church Center see too many
requests from this machine. Everything here was designed offline. The current
state was captured once (2026-12-06):

| What | Now |
|---|---|
| Plan | Publishing with custom theme (so **Plus** or higher) |
| Theme color | `#14A0C3`, dark-mode site look; white text on it is only 3.07:1 (fails WCAG AA) |
| Navigation | Home (start page) · Give · Live Stream · More (Groups, Signups, Calendar, Facebook Group) |
| Home page blocks | Collection (logo graphic) → Section header (stock "hands raised" photo + "Watch ROL Live" button) → Registrations (IYC, NAYC with default polygon images) → Calendar (list) → Text (mission + times, says "Main Service") → Location (map) → Section header (stock laptop photo, "Leave a Google Review") → Contact |
| Pages | Home, Give, Groups, Signups, Calendar (in nav); Announcements, Check-In, "Prepare a Place: Chillicothe" (link only); Directory, David Test Embed, Welcome (drafts) |
| Blocks available | Basic: Button, Collection, Contact, Divider, Event schedule, Image, Location, Podcast, Section header, Social, Text, Video. Planning Center: Announcements, Calendar, Giving, Registrations, Sermons. **No HTML/CSS/fonts.** |

## What we learned (research, 2025–2026)

Sources: Planning Center help/changelog (via search snippets only, see above),
digitaloutreach.com, threefold.solutions, nucleus.church, Tithely/ChurchTrac
guides. No published A/B data on church app layouts exists; ordering is expert
consensus.

1. **The brand can only come in through images.** No custom HTML, CSS or fonts;
   only a theme color, an app header color (Theme/Neutral) and light/dark logos.
   So the fonts, slants and photos live inside the graphics.
2. **Section header images crop by device** (2000×1125 recommended, 16:9). For
   pixel-exact branded graphics use an **Image block** (shown up to 960px wide,
   never cropped) and set alt text.
3. **Big tappable tiles** (Collection block, grid, up to ~12 items, 2 columns on
   phones) are the most common and most usable Church Center home pattern.
4. **One primary action at the top** (Plan Your Visit), not five competing
   buttons; real photos of your own people; service times and address as real
   text on the home page; giving obvious; 3–5 upcoming events, refreshed weekly.
5. **Guests see Home; members can land on "Me".** The home page is mostly for
   guests and the occasional member: make it a front door.
6. **Dark mode:** members on dark mode see the dark theme color and dark logo;
   images don't change, so every graphic is a full photo with a navy panel
   (works on white and near-black, see `mockup-phone-dark.jpg`).
7. **Text on phones:** a 1920px graphic shows ~390px wide on a phone (about
   1/5), so titles are 130–170px in the source and lines ≥ 60px.
8. **Image specs:** header 2000×1125 (16:9); Image block up to 960 wide shown;
   calendar event image 960×540; registration image 720×405; logo ≥150 (shown
   1000×1000); 10 MB max; JPG/PNG/WebP.
9. **App icon can't be branded** (it's the Church Center app).

## The proposal, as built (2026-12-07)

**Built in Planning Center as drafts. Full reference, API and how to change it:
[`API.md`](API.md). Pages as code: [`pco/pages.js`](pco/pages.js).**

See `out/mockup-desktop-dark.jpg`, `out/mockup-phone-dark.jpg` (and `-light`), or the
live demo at https://dev.rol.church/preview/social/church-center.html.

### Settings (Publishing → Customize): live

| Setting | Value | Why |
|---|---|---|
| Theme color, light **and** dark mode | **`#1A7BA8`** (site `--color-teal-dark`), Auto off | White button text 4.73:1 ("Great contrast" in light mode; "Moderate" in dark mode, where it's also checked against the dark background). Brighter teals (`#14A0C3`, `#2d9cca`, `#39acc9`) fail the white-text check |
| App header color | Theme | Brand color across the top |
| Logo | `brand/church-center/logo-light.png` / `logo-dark.png` | Transparent corners (the old upload had a white square); dark version has a white rim |
| Navigation (to do when publishing) | **Home · Events (Calendar → `/pages/events`, saved as a Customize draft 2026-12-08) · Give · Groups (→ `/pages/groups`, Customize draft 2026-12-08) · More** (Next Steps, Subscribe to Calendar, Signups, Facebook Group). Give → `/giving/to/offering-general?recurring=monthly` (saved as a Customize draft 2026-12-07) | Events and Groups are what guests look for |

### Home page (top to bottom): draft, images only

> The current drafts use **option 1** (`IMAGES_SHAPED`, 2026-12-09) and a **Connect Card** card in
> place of Plan Your Visit: see [API.md → "Connect Card"](API.md).

| # | Block | Content | Link |
|---|---|---|---|
| 1 | Image | `home-header.jpg` | Next Steps page |
| 2 | Image | `plan-your-visit.jpg` | Visit form |
| 3 | Collection (custom, 3 desktop / 2 mobile, square) | 6 tiles | YouTube, Events page (/pages/events), Groups page (/pages/groups), /giving/to/offering-general?recurring=monthly, prayer form, Next Steps page |
| 4 | Image | `subscribe-calendar.jpg` | Subscribe To ROL Calendar page |
| 5 | Image | `find-us.jpg` (branded map) | Google Maps directions |
| 6 | Image | `google-review.jpg` | Google review link |

Nothing else (David, 2026-12-07: "all our images look best"). Removed: the
old logo Collection, stock section headers, text, calendar, registrations, map, contact.

### Other pages: drafts, graphics only

Every page we build is graphics only (David, 2026-12-07), not just Home.

- **Next Steps** (`next-steps`): `next-steps-header.jpg` (with "Wherever you are in your walk with God, there's a next step."), Plan Your Visit, `step-foundations` / `step-baptism` / `step-volunteer` → their People forms, `service-times.jpg`, `find-us.jpg`, `contact-us.jpg` → contact form.
- **Events** (/pages/events, our calendar page): Sign Up (Registrations block), `events-subscribe.jpg` (→ Subscribe page), `events-groups.jpg` (→ Groups page), Upcoming Events (CalendarEvents block, next 6), `see-all-events.jpg` (→ /calendar), then `print-calendar.jpg` (Print Calendar → the website's printable month, https://dev.rol.church/print/calendar/this_month/; added 2026-12-18 as a draft). Its two live blocks are the one exception to graphics only.
- **Groups** (/pages/groups, our group list; draft): `groups-header.jpg`, one photo card per open group (`group-<slug>.jpg`: Kids, Youth, Hyphen, Ladies, Men, Sages → `/groups/<type>/<slug>` on Church Center), `groups-see-all.jpg` (→ /groups, which also shows "my groups"), `contact-us.jpg`. Photos are the website's `GROUP_PHOTOS`; Sages has none yet (an older couple cropped from the July 2026 outdoor-service picnic photo, `photos/picnic_20260726_couple.jpg`). A new group needs a card (graphics.json, render, upload, `GROUPS` in pages.js).
- **Subscribe To ROL Calendar**: `subscribe-header.jpg`, then `choice` cards: iPhone & iPad, Google, Other apps (→ https://ca.rol.church, `/?google`, `/?copy`: the subscribe page, also used by the website), Outlook (→ Outlook), See all events (→ the Events page, /pages/events).
- **Prepare a Place Revival** (`prepare-a-place`, Link only, draft 2026-12-18): Pastor's Jan 3–10, 2027 revival: header, three signup cards (work shift, bring a meal, Saturday Jan 2 prep crew; links in `LINKS.revival*`, TODO until the Registrations signups exist), day banners (Vision Sunday Jan 3, The Work Jan 3–9 with 9 AM / 1 PM / 5 PM shifts, Prayer Night Jan 6 in Henry and Chillicothe, Celebration Jan 10 + volunteer lunch), the four "why" tiles (Vision, Unity, Prayer, Sacrifice), the projects, kids' encouragement notes, Questions? (`pap-contact`, a choice card: the `contact-us` banner uses the retired family portrait). Home links to it with `home-revival.jpg` under the Connect Card (draft). Prayer photo: `photos/prayer_20260726_park-altar.jpg` (worship library #04).
- Archived: Watch Live (tile → YouTube), New Here (merged into Next Steps), Chillicothe.

### Going live

See [`API.md` → "To go live"](API.md#to-go-live-by-a-person): publish Next
Steps and Subscribe (Link only), then Home, then set the navigation.

## Social headers (Facebook, YouTube) and the showcase page

The same renderer makes `kind: "cover"` graphics in the **Church Center header look**
(2026-12-09): solid navy panel left (logo, gold script line, white title, info lines),
one straight slant at the Church Center headers' 9° lean with the gold slash, people on the
right; the Facebook covers also get a slanted navy edge on the right, so the photo is framed
between two slants and its people sit inside the phone crop.

| File | Size | Photo |
|---|---|---|
| `facebook-page-cover.jpg` | 1640×624 | Pastor Andrew & Chelsea Coffield and their boys (same as the Church Center home header) |
| `facebook-group-cover.jpg` | 1640×856 | Two River of Life moms and a baby at the July 2026 picnic |
| `youtube-banner.jpg` | 2560×1440 | Pastor Andrew & Chelsea Coffield and their boys (same as the Church Center home header). No live stream pictures (David, 2026-12-11); "Sundays 10 AM". On the channel since 2026-12-11 |

**Every breakpoint:** each cover lists its `views` in `graphics.json`: the part of the image
each device shows (`crop`), how wide it shows (`css`), and what the platform draws on top
(`overlays`: the Facebook profile picture). YouTube: TV (all), desktop (middle 423 px band,
full width), tablet (1855×423), phone (1546×423). Facebook page: desktop (about 2.7:1, profile
picture over the bottom-left) and phone (middle 1110×624, a big profile picture over its
bottom-left, so the words stay in the top of the left side). Facebook group: desktop (all) and
phone (middle 1200×856). Words are sized from the phone view (`phone`). `render.cjs` fails the
render unless every word, the logo and every face is inside every view, clear of the overlays,
off the slants, and words show at 10 CSS px or more on every device.

**Previews:** `python3 design/church-center/social-previews.py` → `out/social/`: the three
upload files, one PNG per device view (profile picture drawn in) and
`social-headers-preview.png` with everything.

**Framing:** `faces.swift` (Apple Vision, macOS) finds every face once and
writes `faces.json`; `render.cjs` centers all faces in the visible part of
each graphic (zooming in when people are small). Per graphic: `fill` (how much
of the width the faces fill) or `zoom` (forced zoom). The accent slash is
drawn on the panel's own edge line, so it always lines up with the navy→photo
transition.

**Placed photos:** `place` (`scale`, `left`, `top`, canvas px) puts a cover's photo exactly there, framed as a
slant box on a navy-to-teal gradient that fills the whole cover (what a TV shows). For a group photo too tall to
fill the cover and still keep everyone in the strip phones and desktops show: the YouTube banner has the whole
family inside the middle 1546×423, with clear space above Pastor's head (David, 2026-12-11). `place.extendTop`
mirrors that many px of the photo's blurred background upward when the photo itself has no more headroom.

**Watch Live photo:** frames of Pastor Andrew preaching, pulled from
the Sunday service recordings on Cloudflare Stream until a real pulpit photo is
available. The Watch Live tile uses `photos/stream_20261129_pulpit.jpg` ("Sons of
God", 11/29/2026, 7180 s into the recording: eyes up, fist raised mid-point; it
was picked over every 20 s frame of both recent sermons). To pull frames
from a recording (public, 1080p max):
`https://customer-ysn6m98an1n31qj6.cloudflarestream.com/<video_id>/thumbnails/thumbnail.jpg?time=<sec>s&height=1080`
(past `video_id`s are in the git history of `src/data/cloudflare_video.json`;
send a curl/browser user agent, Python's default gets 403).

**Showcase:** `design/social/index.html` (published privately as "River of
Life social redesign"): Church Center mockups, the Facebook page and group
covers and the YouTube banner in desktop/phone/TV frames with a "Show safe
area" toggle, and every file to upload.
