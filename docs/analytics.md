# Analytics: Google Analytics 4, Microsoft Clarity, Meta Pixel

Who uses the site and what they do. Every page loads all three trackers, plus Bugsnag
for errors, from `src/components/layout/Analytics.astro` (included by `Base.astro`).
Custom events go through `track()` in `src/utils/analytics.ts`, which sends each one to
all three. Never copy the gtag, clarity or fbq snippets.

Checked working on dev.rol.church 2026-12-07. GA4 `page_view` was accepted (204),
Clarity `collect` was accepted (204), and the Meta `PageView` was accepted (200). The
events below were arriving in all three.

## IDs and where to look

| Tool | ID in the code | Where the data is | Access |
|---|---|---|---|
| Google Analytics 4 | Measurement ID `G-1MTDYTX4L7` | analytics.google.com → account **River of Life** (376070039) → property **rol.church** (514380110) | David: Administrator. The Analytics MCP's service account (`ga-mcp@phonelive-analytics-mcp.iam.gserviceaccount.com`): **Viewer**, added 2026-12-07 so Claude can run reports |
| Microsoft Clarity | Project `uby5dkdz7o` ("ROL.Church") | clarity.microsoft.com → ROL.Church: dashboard, heatmaps, session recordings | David: admin |
| Meta Pixel | Dataset `1073250371492877` ("ROL.Church") | Meta Events Manager → Datasets → ROL.Church (River of Life-Henry business). Websites: dev.rol.church | Meta business admins |
| Bugsnag | API key in `Analytics.astro` | app.bugsnag.com | see CLAUDE.md |

The Meta business also has datasets "ROL.Church Website" and "ROL Streaming Sync". The
site doesn't use them.

One GA property, one Clarity project and one Pixel cover every hostname. Filter by host:
GA `hostName`, Clarity URL. `dev.rol.church` is the site until launch, and `rol.church`
redirects to Church Center for now. **`localhost` is tracked too:** `npm run dev` and the
visual tools send data from the developer's machine (Dec 6, 2026: ~100 GA views). Leave
`localhost` out of reports. It could be stopped by skipping the trackers on localhost in
`Analytics.astro`; not done yet.

## What's tracked

- **Automatic:** GA4 page views, Clarity recordings and
  heatmaps (`mask` off: the site has no private fields), Meta `PageView`.
- **`track()` events** (sent to GA4 as events, to Clarity as custom tags, and to Meta as
  `trackCustom`): `cta_click`, `navigation_click`, `outbound_click`, `social_click`,
  `phone_call`, `email_click`, `share`, `form_open`, `add_to_calendar`, `event_register_click`,
  `event_group_click`, `event_group_link`, `scroll_depth`, `time_on_page`, `live_page_view`,
  `live_stream_started`, `video_ready`, `video_play`, `video_pause`, `video_progress`,
  `video_complete`, `video_error`.
- **Meta standard event:** `Lead` when a Planning Center form opens
  (`EventTracking.astro`).

To track something new, see [recipes.md](recipes.md) (`track()`).

## Answering "who used the site, and when"

**Claude (MCP tools):**

- **GA4:** `run_report` on property `514380110`, e.g. dimensions `date, hostName, city,
  deviceCategory, sessionSource, pagePath`, metrics `activeUsers, sessions, screenPageViews`.
  Any date range. `run_realtime_report` covers the last 30 minutes. The tool signs in as the
  service account above. If you get a 403, check it's still a Viewer (GA → Admin → Property
  access management).
- **Clarity:** the tool must be **signed in** (`login`). A Data Export token only reaches
  one project, and the one configured on David's machine is PhoneLive's. Pass
  `projectId: "uby5dkdz7o"`.
  - `query-analytics-dashboard` covers the **last 1–3 days only**: pages, devices, cities,
    referrers.
  - `list-session-recordings` takes any date range (filter `visitedUrls` contains
    `dev.rol.church`). It returns each session with a time (UTC), duration, pages and a player
    link. The visitor id is the second-to-last part of the link
    (`…/player/uby5dkdz7o/<visitor>/<session>`). Results are large; ask for ≤ 250 and summarize
    with a script.
- **Meta:** no MCP. Open Events Manager in Chrome (see above): the Overview tab lists every
  event with counts and "last received".

**By hand:** GA4 → Reports → Engagement → Pages and screens (set the date range; add
"Hostname" as a secondary dimension), or Explore. Clarity → Recordings (filter URL contains
dev.rol.church). Meta → Events Manager → ROL.Church → Overview / Test events.

**Reading the numbers:** cities come from IP addresses, so phones often show as Chicago and
Ashburn, VA is usually a bot or link checker. GA "(direct)" means a typed or shared link.
Church Center (rolhenry.churchcenter.com) is not tracked by any of these: it's Planning
Center's site.
