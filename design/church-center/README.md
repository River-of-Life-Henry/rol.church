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

## The proposal

See `out/mockup-desktop-light.jpg`, `out/mockup-phone-light.jpg`,
`out/mockup-phone-dark.jpg`.

### Settings (Publishing → Customize)

| Setting | Change to | Why |
|---|---|---|
| Theme color, light mode | **`#1a7ba8`** (site `--color-teal-dark`) | White button text 4.73:1 (passes AA); matches the site's links and buttons |
| Theme color, dark mode | **`#2d9cca`** (site `--color-teal`) | 5.99:1 on the dark background |
| App header color | Theme | Brand color across the top |
| Logo | Keep the round River of Life logo (light and dark) | Already the site's mark |
| Navigation | **Home · Events (Calendar) · Give · Groups · More** (More: Signups, Watch Live, Facebook Group) | Events and Groups are what guests look for; Watch Live is one tap on Home |

### Home page (top to bottom)

| # | Block | Content | Link |
|---|---|---|---|
| 1 | Image | `home-header.jpg` ("Welcome home / River of Life", times, address) | https://rol.church/next-steps/visit/ |
| 2 | Text + Button | Sunday Christian Education 10 AM, Worship Service 11 AM; Wednesday Bible Study 7 PM; 425 University Ave, Henry, IL · "Get directions" | Google Maps |
| 3 | Image | `plan-your-visit.jpg` | https://rol.church/next-steps/visit/ |
| 4 | Collection: Grid, Card, image only, 2 columns (3 desktop) | `tile-watch-live`, `tile-events`, `tile-groups`, `tile-give`, `tile-prayer`, `tile-next-steps` (alt text in `graphics.json`) | /live, /calendar, /groups, /giving, prayer form, Next Steps page |
| 5 | Calendar (list) | Featured first, ~4 events | |
| 6 | Registrations | Current signups (give IYC/NAYC real 720×405 images) | |
| 7 | Image | `google-review.jpg` (replaces the laptop stock photo) | Google review link |
| 8 | Social | Facebook, YouTube | |

Remove: the logo Collection (the header has the logo), the stock "hands
raised" header, the duplicated map (the Text block links to directions).
Fix: "Main Service" → "Worship Service" (match the site).

### New page: Next Steps (custom page, in "More" or linked from the tile)

Image `next-steps-header.jpg` → Text (one sentence) → Collection (Stack, Full):
`step-foundations`, `step-baptism`, `step-volunteer`, each linking to its
People form (`FORMS` in `src/config/church.ts`).

## Applying it (when approved)

All in Publishing, in as few page loads as possible, as a **draft** first:
1. Customize → Theme colors (light `#1a7ba8`, dark `#2d9cca`), Navigation.
2. Pages → Home → add/replace blocks per the table, upload the JPGs, set alt
   text and links → **Save draft** → check Draft preview in the app (light and
   dark) → Publish.
3. Pages → Add page "Next Steps" → blocks → Publish.
