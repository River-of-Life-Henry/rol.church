# Styles

Two layers:

1. **Global CSS** in `src/styles/`, imported once by `layouts/Base.astro`
   (`import '../styles/global.css'`). Design tokens and every class that more
   than one component or page uses.
2. **Scoped CSS** in each component's/page's `<style>` block, for what's
   unique to that file. Astro scopes it to that file's elements.

Rule of thumb: if you are about to copy a CSS rule from another file, it
belongs in `src/styles/` (or in a component) instead.

## Files

| File | Contains |
|---|---|
| `global.css` | `@import`s the files below in this order (order matters for equal-specificity rules) |
| `tokens.css` | `:root` CSS variables (colors, fonts, sizes, slants) |
| `base.css` | Header clearance (`--top-bar`, `--header-offset`, `--header-offset-compact`, `scroll-padding-top`), reset (`* { margin:0; padding:0; box-sizing:border-box }`), `html`/`body`/`main`, headings, `blockquote`, links, `.script-font`, `.sr-only`, `.tap-target` |
| `layout.css` | `.page-content` (+ `.compact-mobile`), `.intro`, `.lead-text`, `.signup-section` |
| `buttons.css` | `.btn`, `.btn-large`, `.btn-cta`, `.btn-gold`, `.btn-ghost` |
| `slant.css` | `.slant-box`, `.slant-box-sm`, `.slant-section`, the "nothing overlaps a header" rule, the open-menu exception |

Some layout components still keep `<style is:global>` blocks for their own
global needs (`HelloBar`: header offset and the bar; `Header`: menu states).

## Design tokens (`tokens.css`)

Use the variable, never the hex value.

| Variable | Value | Use |
|---|---|---|
| `--color-teal` | `#22779a` | Primary buttons, icons, links on hover. Deepened 2026-12-07 from the logo's `#2d9cca` (white on it was 3.1:1; now 5.0:1, WCAG AA) |
| `--color-teal-dark` | `#1b5d79` | Link color, button hover, subscribe button (white on it 7.3:1) |
| `--color-teal-light` | `#54b2d9` | Teal text on navy (footer, dark panels): 5.0:1 |
| `--color-gold` | `#f5c542` | Accent: featured events, hello bar, gold buttons, stripes |
| `--color-navy` | `#1a3a4a` | Headings, dark panels, footer, header (scrolled) |
| `--color-navy-light` | `#2a4a5a` | Mobile menu gradient, secondary dark panels |
| `--color-text` | `#1a3a4a` | Body text |
| `--color-text-light` | `#4a6a7a` | Secondary text, lead paragraphs |
| `--color-bg` | `#ffffff` | Page background |
| `--color-bg-alt` | `#f0f7fa` | Light-blue panels, cards, alternate sections |
| `--font-sans` | Montserrat, system fallbacks | Everything |
| `--font-script` | Dancing Script | Subtitles, scripture, "Bring a friend!", taglines (`.script-font`) |
| `--header-bar` | `110px` (64px ≤1024px) | The fixed header's own height at the top of the page (no hello bar) |
| `--header-bar-compact` | `76px` (64px ≤1024px) | The header's height once scrolled, or on pages that start compact (`<Base headerScrolled>`) |
| `--hello-bar-height` | `44px` | The gold announcement bar (a full tap tall) |
| `--tap` | `44px` | Smallest tap target (buttons on phones, `.tap-target`); see [mobile.md](mobile.md) |
| `--hello-slant` | `10px` (6px ≤768px) | How far the hello bar's slanted bottom reaches over the header (the header adds it to its top padding) |
| `--hero-slant` | `clamp(28px, 5vw, 72px)` | How far a page header's bottom edge rises |
| `--box-slant` | `16px` (8px with `.slant-box-sm`) | Box/card slant |
| `--box-radius` / `--box-radius-sm` | `0.875rem` / `0.5rem` | Rounded corners of every slanted box/widget (`.slant-box` / `.slant-box-sm`) |
| `--section-slant` | `clamp(20px, 3vw, 44px)` | Full-width section slant |

Other recurring values (not yet tokens): gold hover `#e0a420`; card
background `#f8fafb` (ActionCard); shadows `0 8px 24px rgba(26,58,74,.15)`
(photos) and `0 18px 44px rgba(26,58,74,.28)` (featured event).

### Breakpoints

The site has exactly **five** breakpoints, defined once in
`src/config/breakpoints.json`. CSS can't use variables in media queries, so
`scripts/check-breakpoints.mjs` (part of `npm run build`) fails the build if
any `@media` in `src/` uses another width. Always write `max-width` ("this
size and narrower"); `min-width` is allowed only at one above a breakpoint
(e.g. `769px`).

| Name | Query | Devices | What changes there |
|---|---|---|---|
| xs | `max-width: 375px` | iPhone SE / mini (375), small Android (360) | Smallest tweaks (prayer button) |
| sm | `max-width: 480px` | Phones: iPhone 15/16 (390–393), Pro Max (430), Pixel (412) | Footer → one column, PhotoPair and Start Here steps stack, pastor photo square, smaller paddings |
| md | `max-width: 768px` | iPad mini portrait, phones in landscape | Most components' phone/tablet layout; two-column grids → one (`Section compactOnMobile`, Connect, Plan a Visit, live page), testimonials → one column, admin table → cards |
| lg | `max-width: 1024px` | iPad Air/Pro (820–1024), iPad landscape, small laptops | **Hamburger menu** (header + hello bar offsets), footer → two columns, service bar dividers hidden, pastor page stacks |
| xl | `max-width: 1280px` | Laptops | (reserved: use for wide-screen-only layout) |

Above 1280 is desktop (1440, 1920). Choosing a breakpoint: stack/shrink at
the *largest* one where the layout stops fitting, so all devices in that band
get the same layout.

Every visual tool tests every page at the sizes in `breakpoints.json`'s
`test` list (13 sizes: 360, 375, 390, 430, 481, 667 landscape, 768, 820, 1024,
1025, 1280, 1440, 1920), i.e. inside every band and on both sides of each edge.
See [visual-testing.md](visual-testing.md).

## Clearing the fixed header

The header and the hello bar are `position: fixed`; the page scrolls under
them and the body has **no** top padding. So whatever comes first on a page
must leave room itself, always with these variables (defined on `:root` in
`base.css`, never hard-coded pixels):

| Variable | Value | Use |
|---|---|---|
| `--top-bar` | hello bar + its slant (`54px`, `50px` on phones), `0px` when there is no hello bar | Rarely directly: e.g. the event page header is `calc(400px + var(--top-bar))` tall because the bar covers its top |
| `--header-offset` | `--top-bar` + `--header-bar` | Top padding of the first block on a page: `padding-top: calc(var(--header-offset) + 5rem)` (`PageHero`, `HeroSlider`, Chillicothe) |
| `--header-offset-compact` | `--top-bar` + `--header-bar-compact` | Pages that start with the compact header (`/live`, `/about/pastor/`), `position: sticky` tops, fixed panels |

- They update on their own when the hello bar goes away (event over).
- `html { scroll-padding-top }` uses them, so `#anchor` links and
  `scrollIntoView` stop below the header. Don't add `scroll-margin-top` by hand.
- Changing the header's or hello bar's size? Update `--header-bar*` /
  `--hello-*` in `tokens.css`, and keep the hello bar's header-padding rule on
  the same lg (1024px) breakpoint as the header's hamburger layout.
- Check with `node tools/visual-diff/header-audit.js` (every page, six screen
  sizes, with and without the hello bar). It must print
  `No content under the header.`

## Global classes

### Buttons (`buttons.css`)

Render buttons with the [`Button`](components.md#button) component; these
are the classes it sets.

| Class | Look |
|---|---|
| `.btn` | Teal, white text, `0.5rem 1rem`, radius `0.375rem`, weight 600, hover darker + lifts 1px; `svg` 1.125em |
| `.btn-large` | `0.875rem 1.75rem`, 1rem; `svg` 1.25em |
| `.btn-cta` (with `.btn-large`) | The big sign-up size: `1rem 2.5rem`, 1.1rem, radius `0.5rem`, lifts 2px |
| `.btn-gold` | Gold with navy text, hover `#e0a420`; bold when also `.btn-cta` |
| `.btn-ghost` | Transparent with a white 2px inset outline (dark backgrounds) |

### Layout (`layout.css`)

| Class | Look | Component |
|---|---|---|
| `.page-content` | Section padding `4rem 2rem`; `> .container` centered, max `var(--content-width, 900px)` | `Section` |
| `.page-content.compact-mobile` | `3rem 1.25rem` at ≤768px (md) | `Section compactOnMobile` |
| `.intro` | Centered, `margin-bottom: 3rem`; `h2` navy 2rem; `p` text-light 1.1rem / 1.8 | `SectionIntro` |
| `.lead-text` | Same voice as the intro paragraph, for closing notes | (class) |
| `.signup-section` | Centered; `h2` navy 2rem; `> p` text-light | `SignupSection` |

### Slants

The pastor doesn't like square edges, so everything slants, rising from left
to right, parallel to the page header's bottom edge.

| Class | Use | How |
|---|---|---|
| `.slant-box` | Any box/card/panel | `clip-path` cuts `--box-slant` off the top-left and bottom-right; `border-radius: var(--box-radius)` rounds the two square corners (top-right, bottom-left). Never set it to 0; full-width sections stay square |
| `.slant-box-sm` | Small boxes (with `.slant-box`) | `--box-slant: 8px` |
| `.slant-bottom` | Full-width block with a slanted **bottom** edge (page headers, event page header, home service bar) | `clip-path` by `--hero-slant`, and `padding-bottom: calc(var(--slant-pad-bottom) + var(--hero-slant)) !important`. Set the padding you want with `--slant-pad-bottom` (also inside media queries), never `padding-bottom`, so content can't end up in the cut-off corner |
| `.slant-top` | Full-width block with a slanted **top** edge (footer) | Same, with `--slant-pad-top` |
| `.slant-section` | Full-width colored sections | Transparent top/bottom borders of `--section-slant` + matching negative margins, so the slanted edges overlap the neighboring sections (no white wedges). `z-index: 1` |

Rules built in:

- `.slant-box:has(.add-cal[open])` drops the clip while an Add to Calendar menu
  is open, so the menu isn't cut off, and every box around an open menu (up to
  `<main>`) gets `z-index: 50`, so the menu sits on top of the next card,
  section or the footer.
- `:is(.page-hero, .event-hero) + .slant-section { margin-top: 0 }`: nothing
  overlaps a page header.

Using them:

- Keep `border-radius` on slanted boxes; the high corners stay rounded (like
  the event cards and home cards).
- Pad a `slant-box` with the slant **plus** your padding:
  `padding: calc(var(--box-slant) + 1.25rem) 1.5rem` (and the same pattern in
  phone media queries). Less and the slant cuts into avatars, stars and text
  near the corners (this happened to the home page reviews on phones).
- Don't give slanted boxes a full outline: the slant cuts the top and bottom
  border. Use a fill, or a left stripe (`border-left: 6px solid var(--color-gold)`).
- `clip-path` also clips `box-shadow` and anything that overflows the box.
  Popups inside a box must be exempted like `.add-cal[open]`.
- **Seams:** where two colored slanted blocks meet, their edges must coincide
  (same slant, the lower one tucked up by it), or a white wedge of page shows
  between them. `.slant-section` + `.slant-section` already do; a page ending
  in a `.slant-section` gives the footer's top that section's slant (rule in
  `slant.css`). One-edge slants (`.slant-bottom`/`.slant-top`) read their angle
  from `--slant-size` (default `--hero-slant`) so such joins can match.
  `tools/visual-diff/seam-audit.js` finds any white streak.
- Need a shadow that follows the slant (e.g. a white menu over a white page)?
  Put the background on a clipped `::before` (`position:absolute; inset:0;
  z-index:-1; clip-path:…`) and give the element `filter: drop-shadow(…)`, as
  the header dropdowns do.
- Components with their own slant amounts (`PageHero`, `HeroCards`
  `--card-slant`, `HelloBar` `--hello-slant`, the footer, header menus) use the
  same polygon shape: `polygon(0 S, 100% 0, 100% calc(100% - S), 0 100%)` for top and
  bottom, `polygon(0 0, 100% 0, 100% calc(100% - S), 0 100%)` for bottom only.

## Scoped styles and components

Astro adds a `data-astro-cid-…` attribute to every element a file renders and
rewrites that file's selectors to require it. So:

- A file's `<style>` styles only the elements written in that file.
- **Child component roots:** `ui/` components forward the caller's scope
  attribute to their root element, so `.my-class` on `<Button class="my-class">`
  or `<SectionIntro class="my-intro">` is styled by the caller's scoped CSS.
- **Inside a child component:** use `:global()`:
  `.my-intro :global(p) { … }`, `.contact-item :global(svg) { … }`.
- **Icons are components.** A selector like `.card svg` in a scoped style no
  longer matches; write `.card :global(svg)`.
- Avoid naming a scoped class the same as a global class (`.intro`,
  `.lead-text`, `.signup-section`, `.btn-*`, `.slant-*`): the global rule
  applies too. (This is why the Plan a Visit CTA wrapper is `.visit-cta` and
  Chillicothe's paragraph `.lead` stays page-local.)

## Fonts

Self-hosted (`src/styles/fonts.css`, files in `public/fonts/`): Montserrat
(variable, 400–700) and Dancing Script (400–500), one woff2 per alphabet,
`font-display: swap`. `Base.astro` preloads `montserrat-latin.woff2`. (Google
Fonts blocked the first paint ~0.85s on a phone.) Headings are Montserrat 600
by default.
