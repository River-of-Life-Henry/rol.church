# Facebook calendar graphics

Ten ready-to-post pictures of a month's events (David and Pastor, 2026-12-31): like the
[printable calendar](printable-calendar.md), but for Facebook. Pastor sent a "Worship Schedule" sample
(month down the side, dates on a line); design 01 follows it. Five have smiling photos, five have none.

## The pages

| URL | What |
|---|---|
| `/social/calendar/` | Links to every month |
| `/social/calendar/next_month/`, `/this_month/`, `/last_month/` (hyphens work too) | Always the right month when opened (`MonthRedirect.astro`) |
| `/social/calendar/<yyyy-mm>/` | The ten graphics, each with PNG and JPG downloads |

On dev and on rol.church. Internal like `/print/`: `INTERNAL_PATHS`, noindex, not in the sitemap.

**Which months exist:** the printable calendar's (`printMonthKeys()`): last month through the last month
the synced events fully cover (12 weeks ahead). Any other month is a 404: its events aren't on the website.
To reach further, raise the window in `scripts/sync_events.rb` and `SYNC_WEEKS_AHEAD` together.

## The files

- **1632 × 2040 (4:5), sRGB:** 4:5 is the tallest shape Facebook shows whole in the feed, and staying under
  2048px means Facebook doesn't resize it. DPI (300) only matters if one is printed (5.4 × 6.8 in).
- **PNG** has the sharpest text; **JPG** (quality 92, full color detail) is smaller, for texting.

## What's on them

The website's events (`listedEvents()`), as a list (`monthAgenda()` in `utils/calendarGraphics.ts`):

- back-to-back days of one event are one row ("4–9")
- every date of a repeating event has its own row, however busy the month (David, 2026-12-31: no "also 10, 17")
- **no slogan** ("Where life begins"), here or on any social graphic or link preview (David, 2026-12-31)
- **no event times or locations** (David, 2026-12-31), like the printed calendar. Only Date Cards (10)
  shows the weekday. The footer still has the church's address and service times

## Code

| File | Does |
|---|---|
| `src/utils/calendarGraphics.ts` | List of designs, file names, the month's rows, alt text |
| `src/utils/calendarGraphicImage.ts` | Draws them: `Board` (measured text, slants), `drawList` (biggest text that fits), `DESIGNS`, photo picking |
| `src/utils/pagePhotos.ts` `SOCIAL_PHOTOS` | The photos, some only for certain months |
| `src/components/print/CalendarPage.astro`, `MonthRedirect.astro` | The bare page; the this/next/last month links (also used by `/print/calendar/`) |
| `src/pages/social/calendar/` | The routes |

Colors come from `tokens.css`, facts from `config/church.ts`. A photo is used only when it is under 3 years
old, and the first one whose main faces all fit the space wins; it changes every month. If a month can't fit
a design even at the smallest text, the build log says `WARN: calendar graphic …`. Tested with 0, 1, 3 and 20
events. Four months of ten add under 10 seconds to a build and 48 MB to the site.

**Add a design:** add it to `CALENDAR_GRAPHICS` and draw it in `DESIGNS` under the same id.
