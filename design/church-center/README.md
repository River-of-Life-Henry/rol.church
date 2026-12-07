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
| Navigation (to do when publishing) | **Home · Events (Calendar) · Give · Groups · More** (Next Steps, Watch Live, Subscribe to Calendar, Signups, Facebook Group) | Events and Groups are what guests look for |

### Home page (top to bottom): draft

| # | Block | Content | Link |
|---|---|---|---|
| 1 | Image | `home-header.jpg` | New Here page |
| 2 | Text | Mission line; Sunday Christian Education 10 AM, Worship Service 11 AM; Wednesday Bible Study 7 PM | |
| 3 | Image | `plan-your-visit.jpg` | New Here page |
| 4 | Collection (custom, 3 desktop / 2 mobile, square) | 6 tiles | Watch Live page, /calendar, /groups, /giving, prayer form, Next Steps page |
| 5 | Image + Button (large) | `subscribe-calendar.jpg` + "Subscribe to Calendar" | Subscribe To ROL Calendar page |
| 6 | Calendar | Upcoming Events (kept) | |
| 7 | Registrations | Current Registrations (kept) | |
| 8 | Text + Location | "We are located at..." + map (kept) | |
| 9 | Image | `google-review.jpg` | Google review link |
| 10 | Contact | Phone, email, website (kept) | |

Removed: the logo Collection and the stock "hands raised" and laptop Section
headers. Fixed: "Main Service" → "Worship Service".

### Other pages: drafts

- **New Here? Plan Your Visit** (`new-here`): `plan-your-visit.jpg` → visit form, welcome text + times, "Let us know" button, map, "Contact us", contact.
- **Next Steps** (`next-steps`): `next-steps-header.jpg`, one sentence, `step-foundations` / `step-baptism` / `step-volunteer` → their People forms.
- **Watch Live** (`watch-live`): photo, times, "Watch on YouTube", "Past services".
- **Subscribe To ROL Calendar**: banner, Google and Outlook buttons, iPhone steps + feed link (Church Center can't link to `webcal:`; see API.md §5).

### Going live

See [`API.md` → "To go live"](API.md#to-go-live-by-a-person): publish the four
new pages (Link only), then Home, then set the navigation.

## Social headers (Facebook, YouTube) and the showcase page

The same renderer makes `kind: "cover"` graphics: `facebook-page-cover.jpg`
(1640×624, text inside the middle 1240×560), `facebook-group-cover.jpg`
(1640×856, middle 1200×700) and `youtube-banner.jpg` (2560×1440, middle
1546×423: all that phones and desktop show; TVs show everything). Sources for
the sizes: current 2026 guides (contentstudio.io, socialsizes.io,
socialrails.com, snappa.com, havecamerawilltravel.com); Facebook publishes no
official group-cover spec and YouTube's 1546×423 is derived from its
1235×338 minimum-size safe area, so text stays well inside.

**Framing:** `faces.swift` (Apple Vision, macOS) finds every face once and
writes `faces.json`; `render.cjs` centers all faces in the visible part of
each graphic (zooming in when people are small). Per graphic: `fill` (how much
of the width the faces fill) or `zoom` (forced zoom). The accent slash is
drawn on the panel's own edge line, so it always lines up with the navy→photo
transition.

**Watch Live / YouTube photo:** `photos/stream_20261206_pulpit.jpg`, a frame
of Pastor Andrew preaching "The Branch" from the 12/6/2026 Sunday service
recording (Cloudflare Stream), until a real pulpit photo is available.

**Showcase:** `design/social/index.html` (published privately as "River of
Life social redesign"): Church Center mockups, the Facebook page and group
covers and the YouTube banner in desktop/phone/TV frames with a "Show safe
area" toggle, and every file to upload.
