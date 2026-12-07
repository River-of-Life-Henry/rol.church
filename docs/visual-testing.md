# Visual testing (screenshot diff)

Refactors and style changes must not change how the site looks unless that's
the point. `tools/visual-diff/` screenshots every page at desktop (1300px) and
mobile (390px) width and pixel-diffs two runs.

## One-time setup

```bash
cd tools/visual-diff
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
```

It needs a Chrome: either set `CHROME_PATH`, or have a Playwright Chromium in
`~/Library/Caches/ms-playwright/` (`npx playwright install chromium` puts one there).

## Before/after

```bash
# 1. Baseline from the current version
git stash            # or check out the commit you compare against
npm run build && npx astro preview --port 4329 &
node tools/visual-diff/shoot.js tools/visual-diff/shots/before

# 2. Your change
git stash pop
npm run build        # preview serves the new dist/ (restart it if needed)
node tools/visual-diff/shoot.js tools/visual-diff/shots/after

# 3. Compare
node tools/visual-diff/diff.js tools/visual-diff/shots/before tools/visual-diff/shots/after tools/visual-diff/shots/diff
```

Output: `ALL IDENTICAL`, or one line per changed page (`DIFF <file> <pixels>`,
or `SIZE` when the page height changed) with a red-highlight image in
`shots/diff/`. Open the before/after/diff images and confirm each change was
intended. `shots/` is git-ignored.

Only some pages: `PAGES=list.txt node tools/visual-diff/shoot.js …` with one
path per line (`/events/`, `/groups/kids/`).

## How it stays deterministic

- The clock is frozen at Saturday 2 PM Chicago (not a service time), so
  countdowns, "This week" badges and live state don't move. `Math.random` is fixed.
- Animations and transitions are disabled.
- Requests to any other host (analytics, Church Center, fonts CDN, video) are
  blocked, so third-party widgets don't vary.
- Lazy images are forced to load before the screenshot.

Known noise: occasionally `mobile_events_` or `mobile_next-steps_baptism_`
differ between two runs of the same build (image decode timing). Re-shoot
those pages; a real change reproduces.

## Also check

- Console errors on the pages you touched (a broken client script can change
  the page without failing the build; e.g. the live countdown bar disappears).
- `npm run build` (includes the missing-asset check).
- `node tools/visual-diff/header-audit.js`: nothing hidden under the fixed
  header on any page or screen size.
- `node tools/visual-diff/clip-audit.js`: no text, button or picture cut off by
  a slant, covered by another element, or off the side of the screen; in
  every state (hello bar on/off, live/not live, menus and Add to Calendar
  open, every testimonial).
- `node tools/visual-diff/slant-radius-audit.js`: every slanted box/widget (not
  full-width sections) has rounded corners. Clean run: "Every slanted box has
  rounded corners."
- `node tools/visual-diff/seam-audit.js`: no white streak where two colored
  slanted sections meet (e.g. a light-blue section and the footer).
- `node tools/visual-diff/mobile-audit.js`: tap targets and text size on every
  touch-device size.
- `node tools/visual-diff/face-audit.js`: every face in every photo is in
  frame: not outside the box, not cut by a slant or rounded corner, not under
  the header or a caption (5 points per face, elementsFromPoint), at every
  size. Lists photo files that already cut someone off (re-crop at the source).
- `ALL=1 node tools/visual-diff/shoot.js <dir>`: screenshots of every page at
  every breakpoint size, to look at.

All tools share `common.js`: pages from `dist/`, sizes from
`src/config/breakpoints.json` (`test`), narrowed with `PAGES=/,/live/` and
`SIZES=iphone15,ipad1024`. A clean run of the four audits prints
`No content under the header.`, `Nothing clipped or covered.`,
`No white streaks between colored sections.` and only the
`--- tiny text (<12px):` header.
- After deploy, spot-check https://dev.rol.church.
