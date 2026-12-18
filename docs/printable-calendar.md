# Printable calendar and the monthly calendar email

What David asked for (2026-12-18):

> On the printable church calendar - remove locations and times - and try and make the font of the
> events larger, and we will want to make this a job, 2 weeks before the end of the month - to send
> the 2 calendars to Pastor (one with red items showing what is missing, and one with the public
> version - without the errors) - maybe combine this with the below daily calendar item job?
> Add Pastor to the daily calendar items job - events missing times/locations/etc.

Before this, the paper calendar on the bulletin board was made by hand: Pastor built it in Canva
each month ("Black White Simple Modern 2026 Monthly Calendar") and emailed the PDF to be printed
(Gmail, "August Calendar", 2026-07-29: 25 copies, one on the bulletin board, the rest on the table).
In Nov 2024 he asked for "fixing the font to make it more readable". Now the website builds it from
Planning Center, so it is never retyped and always matches the website and subscribed calendars.

## The pages

| URL | What | Built on |
|---|---|---|
| `/print/calendar/` | The three static links (big buttons) and every month that can be printed | every build |
| `/print/calendar/this_month/`, `/last_month/`, `/next_month/` (also `this-month/`, `last-month/`, `next-month/`) | **Static links** (David, 2026-12-18) that always show the right month: safe to text out, put on the website, a QR code or a bookmark | every build |
| `/print/calendar/<yyyy-mm>/` | **Public copy**: one US Letter landscape page, event **names only** (no times, no locations), as large as the month allows | every build |
| `/print/calendar/<yyyy-mm>/check/` | **Check copy**: the same page with every event missing a **time**, **location** or **group** in red (with a short "no time · no location" tag), plus a second page listing each one with where to fix it in Planning Center | dev site only (`SHOW_CONTENT_HELPERS`), like the red missing-content helpers |

Open a month on https://dev.rol.church/print/calendar/ (or text https://dev.rol.church/print/calendar/this_month/) and print it (Chrome: landscape, margins
none or default; the page sets `@page { size: letter landscape; margin: 0 }`).

All `/print/` pages are internal: `INTERNAL_PATHS` in `src/config/church.ts` (robots.txt
disallows `/print/`), `noindex`, left out of the sitemap (`astro.config.mjs`), and
`scripts/check-seo.mjs` only requires their `noindex` (they are bare print documents: no header,
footer, share card or tracking).

### Code

| File | Does |
|---|---|
| `src/utils/printCalendar.ts` | `printMonthKeys()` (which months exist), `printMonth(key)` (Sunday-first weeks with each day's events), `monthProblems()`, `dateRanges()`, `PROBLEM_LABELS` |
| `src/components/print/PrintCalendar.astro` | The whole document (its own `<html>`): grid, check marks, page 2 list, the text-fitting script, print CSS |
| `src/pages/print/calendar/index.astro`, `[month]/index.astro`, `[month]/check.astro` | The routes |

**Events shown** are exactly the website's (`src/data/events.json`: the River of Life calendar,
published, no "hidden" tag, `isListedOnWebsite()`). A multi-day event appears on every day it runs
(a 2-day conference shows on both days), like Pastor's Canva calendar did. Regular weekly services
(Regular Services calendar) are not on the website and not on the printout; add a recurring event to
the River of Life calendar if it should be.

**Months**: last month through the last month the synced events fully cover. `sync_events.rb` keeps
the past 90 days (so last month is always complete) and syncs 12 weeks ahead (so next month always
exists, including by the 14th-17th, when the email goes out).

### Static month links and rollover

The site is static, so `this_month/` etc. can't be worked out when someone opens them. Two things
keep them right:

**They redirect; they are not copies** (David, 2026-12-18). GitHub Pages can't send a server
301, so each alias (`[month]/index.astro`, `PRINT_ALIASES` in `utils/printCalendar.ts`) is a tiny
page: an inline script in `<head>` works out the month in America/Chicago **when the link is
opened** and `location.replace()`s to `/print/calendar/<yyyy-mm>/` (the address bar shows the real
month page; Back skips the alias). Without JavaScript, a 1-second meta refresh goes to the month the
alias meant at build time, and a "Continue" link is on the page. The month pages themselves are
rebuilt on every push and Planning Center sync, plus `deploy.yml`'s schedule at 06:20 UTC on the 1st,
so the target month page always exists (last month through ~3 months ahead: `printMonthKeys()`).

The aliases are under `/print/`, so they are noindex, out of the sitemap and disallowed in
robots.txt like the other print pages (`INTERNAL_PATHS`).

**Missing rules** (check copy) are the same three as the daily calendar text
(`pco-calendar-all-day-check`): *no time* (all-day event: in Planning Center that means nobody set a
time), *no location* (blank), *no group* (no connected group). "Where to fix it" comes from
`SPOTS` in `src/utils/contentCheck.ts`, the same text as the site's red helpers.

**Text size** (the "make the font larger" part): the page is a fixed 11in × 8.5in sheet on screen
and on paper, so what fits on screen fits when printed. **Every event name on a page is the same
size** (David): an inline script tries 24px and steps down by 0.5px until the month fits: nothing
cut off and **no word broken mid-word** (a word wider than its block counts as not fitting; a name
may wrap after a "/", e.g. "Party/ Practice"). Weeks share the height, but a busy week's row grows
to fit its blocks. If the month doesn't fit at a size, up to **two of the busiest weeks go compact**
(`.week.tight`: no group line, smaller slant and padding) before the size drops. 6-week months get a
shorter header. It runs after the web fonts load and again before printing, and records the result
on `<body>`: `data-name-size` (e.g. `14.5`), `data-tight` (weeks compacted) and `data-fitted="yes"`
(or `overflow`). The email job refuses to send a calendar that isn't `yes`. Measured 2026-12-18
(headless Chrome, as the email job prints): November 15px, December 14.5px, January (6 weeks, busy
Jan 3 and 10) 12.5-13.5px, February 13-14px; check copies about 1px smaller (the red "no time"
lines). Pastor's Canva calendar used about 9px.

**Print checks** (2026-12-18, `--print-to-pdf` exactly like `monthly_calendar_email.rb`, and
Playwright `page.pdf`, Letter landscape, margin 0): public copies are exactly 1 page, check copies 2
(grid + list), 792 × 612 pt; Montserrat and Dancing Script embedded (`pdffonts`); the only image is
the logo (all text is real text: `pdftotext` reads it); everything stays 0.26in+ inside the paper
edge so home printers don't cut it. The check copy's "→" arrows come from a system font (Montserrat
has no arrow).

## The monthly email (`.github/workflows/monthly-calendar.yml`)

Two weeks before the end of each month, Pastor gets next month's calendar as two PDFs:

1. `<Month> <Year> Calendar.pdf`: the public copy, ready to print.
2. `<Month> <Year> Calendar - CHECK.pdf`: the red check copy and its list of fixes.

The email body lists the events in red too, so it can be read on a phone without opening the PDF.
`scripts/monthly_calendar_email.rb` does the work: it loads both pages from
https://dev.rol.church with headless Chrome (`--dump-dom`) to check they are the right month and
that the text fits, prints both to PDF (`--print-to-pdf`, preinstalled Chrome on the GitHub runner),
writes the email as a `.eml`, then sends it with AWS SES (`send_raw_email`, attachments). The PDFs
and the `.eml` are kept as the run's `monthly-calendar` artifact for 30 days.

### When it sends

"2 weeks before the end of the month" can't be written as a cron expression (months have 28-31
days), so:

- The cron runs at 13:15 UTC (7:15 AM CST / 8:15 AM CDT) on the **14th-17th**, the only days the send
  day can fall on.
- The script sends only when today (Central) is exactly **14 days before the month's last day**
  (`DAYS_BEFORE_MONTH_END`): Feb 14 (Feb 15 in a leap year), the 16th of 30-day months, the 17th of
  31-day months. The other runs log "Not the send day" and exit.
- It prints **next** month.
- Missed or failed run? Run it by hand (below) with mode `send`; manual runs skip the date rule
  (`force`, on by default).

### Recipients (one place)

`RECIPIENTS` at the top of `scripts/monthly_calendar_email.rb`: **To** Pastor Andrew Coffield
(`andrew.coffield@yahoo.com`, his address in Gmail and his signature; the repo has no church address
for him), **Cc** David. Reply-To is David. Sent from `SES_FROM_EMAIL` (repo secret, the same sender as
the sync report email; the `rol.church` domain is verified in SES with DKIM, and the SES account has
production access, so any recipient address works: checked 2026-12-18 with
`aws sesv2 get-account`, `ProductionAccessEnabled: true`).

### Modes (testing never emails Pastor)

| `MODE` | Does |
|---|---|
| `dry-run` (default) | Writes both PDFs and the `.eml` to `OUT_DIR`; sends nothing |
| `david` | Sends to David only, subject starts with `[TEST]` |
| `send` | Sends to `RECIPIENTS` (scheduled runs use this) |

```bash
# By hand on GitHub: Actions → Monthly Calendar Email → Run workflow (mode, month, force)
gh workflow run monthly-calendar.yml -f mode=dry-run            # artifact only
gh workflow run monthly-calendar.yml -f mode=david -f month=2027-01

# Locally (needs Google Chrome; prints from the live dev site unless BASE_URL is set)
cd scripts
MODE=dry-run FORCE=1 ruby monthly_calendar_email.rb
MODE=dry-run TODAY=2027-01-17 ruby monthly_calendar_email.rb   # test the send-day rule
# Against a local build: SITE_URL=https://dev.rol.church npx astro build --outDir /tmp/d
#   (cd /tmp/d && python3 -m http.server 8765) then BASE_URL=http://localhost:8765
```

## Why a separate workflow, not part of the daily calendar check

The daily check (`pco-calendar-all-day-check`, its own repo) texts David and Pastor every morning
through Planning Center People messaging when an event in the next 6 weeks is missing a time,
location or group (or a featured event is missing its description or image). We looked at folding
the monthly email into it and kept them separate, sharing the rules instead:

- **Different channel.** The daily job sends SMS through PCO, which can't carry PDF attachments. The
  monthly job needs email (SES), and the AWS credentials and `SES_FROM_EMAIL` already live in this
  repo.
- **The PDFs come from the website.** The printable pages are built here from the same synced data
  the website shows, so the printout always matches the website. The daily job would have to
  fetch them from here anyway.
- **Different cadence and failure mode.** A daily SMS job that fails one day sends the next; the
  monthly email has one send day, so it gets its own run history, artifacts and a manual re-run.
- **Same rules.** "Missing" means the same three things in both (no time, no location, no group), and
  the CHECK copy's page 2 points to the same Planning Center screens. If a rule changes, change it
  in both: `problemsFor()` in `src/utils/printCalendar.ts` and the checks in the daily job's
  `init.rb`.

Pastor was added back to the daily text on 2026-12-18 (`recipient_ids` in that repo's
`config.rb`; he was off it from 2026-11-13). Its test mode still texts David only.

## Look (2026-12-18, David: "the one with the blocks", then "use the branding guide")

The layout follows the block-style calendar David liked (made in the Claude app, Dec 2026; not in
any repo), but every color, font and shape comes from the brand (**docs/brand-guide.md**), not from
that screenshot (David: "the screenshot was a template or direction"; "we need the slant and rounded
corners"; "shadows, rounded corners, not so harsh and hard, more spacing"):

- **Shapes**: the header, the weekday bar and every event block or bar are `.slant-box` (header,
  `--box-slant` 16px, `--box-radius`) or `.slant-box.slant-box-sm` (8px, `--box-radius-sm`) from
  `styles/slant.css`: they rise left to right and are rounded on the two corners the slant leaves
  square. No outlines.
- **Shadows**: a soft two-step strip under each box (same slant and corners, nudged 2px and 4px
  down, navy at 24%), drawn as shapes (`.sh::before/::after`). Not `filter: drop-shadow`: Chrome
  turns filtered content into a picture in the PDF (text became an image, fonts weren't embedded).
- **Colors** (tokens only, brand-guide §3 PASS pairs): header and weekday bar navy with white text,
  gold year line and gold *Where life begins* (gold on navy 7.4:1); **church-wide events navy**
  (white 12:1), **group events teal** (white 5.0:1), **featured events gold with navy text** (7.4:1)
  and a Dancing Script *Don't miss* kicker just above the block's top-right (Dec 20 Christmas
  Program; works on a multi-day bar too); day numbers navy on days with events,
  `--color-text-light` otherwise (5.8:1); footer navy with teal separators; the check copy's red is
  `--color-missing` (the site's missing-content red, white on it 6.5:1). The brand's 60/25/10/5
  proportion holds: the page is mostly white, navy is the most common block (church-wide is about
  half of all events), teal next, gold only for the rare featured event.
- **Type**: Montserrat everywhere, Dancing Script only for the slogan (header) and the *Don't miss*
  kicker (one script line per block).
- **Spacing**: 0.14in between day columns, 0.08in between blocks and between a day number and its
  first block, roomier padding inside blocks; a day no bar crosses starts its blocks right under
  its number.

Blocks show the **name and group only: no times, no locations**. The group line is left off when the
group's name is already in the title, and never says "Everyone". Multi-day events are one bar across
their days in each week. The check copy turns blocks with something missing **red** and names what's
missing.

Before/after screenshots (2026-12-18): `/private/tmp/claude-501/s/386690937683/scratchpad/print-qa/`
(temporary).

## Opens the print dialog (2026-12-18)

Opening any printable month (or the check copy) pops up the browser's print dialog by itself once
the fonts load and the month is fitted (David). It is skipped for automated browsers
(`navigator.webdriver`, HeadlessChrome) and when the address has `?noprint`; the monthly email job
(`scripts/monthly_calendar_email.rb`) adds `?noprint`. The events page has a "Print This Month's
Calendar" button under Subscribe (`PrintCalendarButton`, `PRINT_CALENDAR_URL` in utils/calendar.ts).

## Pastor's one calendar text (2026-12-18)

On the send day (14 days before month end) the monthly job also **texts** Pastor and David through
Planning Center People SMS (`send_text` in `scripts/monthly_calendar_email.rb`, PCO ids in
`TEXT_PASTOR` / `TEXT_DAVID`, repo secrets `ROL_PLANNING_CENTER_CLIENT_ID/SECRET`):
"[ROL] <Month> calendar is ready for your OK. N events need a fix in Planning Center (in red):
<check link> Print copy: <link>". This is the **only** calendar text Pastor gets: the daily calendar
check (phonelive/pco-calendar-all-day-check) texts David only (reverted 2026-12-18, b489478).
The email with both PDFs still goes too. MODE=david texts and emails David only.
