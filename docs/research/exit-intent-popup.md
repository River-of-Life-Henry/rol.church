# Exit-intent "May we pray for you?" popup: research (2026-12-07)

Decision: build a limited version (src/components/layout/PrayerPopup.astro,
settings PRAYER_POPUP in src/config/church.ts) and measure it with a holdout.

## Evidence

- Vendor benchmarks (marketing pages, not independent): Wisepops 2.81% average
  exit-popup conversion (top 10%: 19.26%); Flint 3.94%; Popupsmart's own 2026
  data 1.10% with exit intent vs 0.78% without ("could be chance").
- Closest independent test: NextAfter on Harvest Ministries (a ministry):
  desktop-only exit popup for a devotional sign-up, 0.49% -> 0.95% (+94%),
  19,944 visitors. No church data exists for prayer-request popups.
- Phones have no exit signal. Faking one with the back button is now Google
  spam ("back button hijacking", enforced from 2026-06-15). Scroll-up and
  timers misfire. So: desktop only; the floating prayer button covers phones.
- Google's intrusive-interstitials guidance targets popups that cover
  content on arrival from mobile search; a desktop, on-exit, after-engagement
  popup is outside it.
- NN/g: never before the visitor got value, only when relevant, one at a
  time. A pastoral question with a clear "No thanks" reads as care.
- Accessibility: native <dialog> + showModal() (focus moves in and is
  trapped, Escape closes, focus returns), visible close.

- The form pop-up (FormModal) also touches Back, but is not this: it adds a
  history entry only after a visitor taps to open a form, and Back then closes
  it (checked 2026-12-27). Google's post doesn't mention pop-ups either way, so
  keep to its test: never add an entry on page load, and never send Back
  somewhere the visitor didn't go.

## Rules implemented

Desktop mouse only; mouse leaves through the top; after 25 s on the site or
2 pages this visit; not on /live, /give, /about/contact or a page with a
form; never during a service (the "Watch live?" popup) or over another
dialog; once per visit and once per 30 days; never after the prayer form was
opened (button, link or popup); never after 2 "No thanks".

## Measuring (GA4)

Each browser is put once in `popup` or `holdout` (50/50). Both send
`prayer_popup_eligible` when it would show (param `popup_variant`); only
`popup` sees it (`prayer_popup_shown` / `_click` / `_dismiss`). Compare
prayer `form_open` (form_type prayer) per eligible user by variant, and watch
engagement. Expect 8-12+ weeks at this site's traffic. Remove it if the lift
isn't clear.

## Sources

- https://wisepops.com/use-cases/exit-popups
- https://popupsmart.com/blog/do-exit-intent-popups-work
- https://www.flint.com/blog/exit-intent-popup-conversion-statistics
- https://www.nextafter.com/experiments/how-an-exit-intent-popup-impacts-name-conversion/
- https://www.nngroup.com/articles/popups/
- https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials
- https://developers.google.com/search/blog/2026/04/back-button-hijacking
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
