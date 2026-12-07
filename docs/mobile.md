# Mobile usability

Most visitors are on phones. Every button and link must be easy to hit with a
thumb, text must be readable without zooming, and nothing may scroll sideways.

## Standards we hold

| Rule | Value | Why |
|---|---|---|
| Tap targets | at least **44×44 px** (`--tap`) | Apple Human Interface Guidelines (44pt); Material Design asks 48dp, so 44 is the floor |
| Spacing | small targets ≥ 8px apart; stacked links get their own full-height row | prevents mis-taps (WCAG 2.5.8) |
| Text | nothing under **12px**; body 16px | readable without zoom |
| Form fields | ≥ 16px font | iOS zooms into smaller fields |
| Layout | no horizontal scroll at 360px wide | small Androids |
| Zoom | never disabled (`viewport` has no `maximum-scale`) | accessibility |
| Floating button | page content and the footer end above it | the prayer button must not cover anything at the end of a page |

Exempt: text links inside sentences (WCAG 2.5.8 inline exception).

## How it's built in

- `--tap: 44px` token (`styles/tokens.css`).
- On phones **and every touch screen** every `.btn` is at least `--tap` tall
  (`styles/buttons.css`); Add to Calendar, chips, footer links, event
  location/group links, the hamburger (48px) and the logo link too. Write these
  rules as `@media (max-width: 768px), (pointer: coarse)`: `pointer: coarse`
  catches iPads (768–1024 wide), which are touch screens but wider than a phone.
- `.tap-target` (`styles/base.css`): an invisible 44px hit area centered on a
  small text link (e.g. "Learn more →", "View All Groups", phone numbers)
  without changing layout. Only for links that stand alone; links stacked close
  together get a real `min-height: var(--tap)` instead (event card
  location/group links, footer links), so hit areas never overlap.
- Hello bar: 44px tall on every screen, 15px text (13.6px on phones).

## Checking

```bash
npm run build && npx astro preview --port 4329 &
node tools/visual-diff/mobile-audit.js
```

It loads every page at every touch-device size in `src/config/breakpoints.json`
(360, 375, 390, 430, 481, 667 landscape, iPad mini 768, iPad Air 820, iPad
1024), and prints any tap target
under 44px (`CROWDED` when it's also within 8px of another), any page wider
than the screen, and any text under 12px. A clean run prints only the
`--- tiny text (<12px):` header. Run it after any layout change, and look at
the pages on a real phone too.

Then check nothing hides under the header (desktop, laptop, tablet, three
phones; with and without the hello bar):

```bash
node tools/visual-diff/header-audit.js
```

Audited 2026-12-06: before the fixes, the hello bar was 34px with 10px text,
the hamburger 30px, footer links 24px, chips 36px, buttons 40–42px and many
text links 18–23px tall; all now pass on all four devices.
