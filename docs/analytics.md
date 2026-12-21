# Analytics: Google Analytics 4, Microsoft Clarity, Meta Pixel

Who uses the site and what they do. Every interaction (page views, clicks,
hovers, scrolling, sections and buttons seen, time on page, toggles, copying,
forms, conversions) reaches **every enabled tool** through one function,
`track()`. Errors go to Bugsnag.

## How it's built (add or remove a tool in one place)

| File | What it is |
|---|---|
| `src/config/analytics.ts` | **The list of tools** (`ANALYTICS`: id, `enabled`, `skipEvents`), the interaction thresholds (`INTERACTIONS`), hosts that never track, Bugsnag settings |
| `src/utils/analytics.ts` | `track()` / `trackConversion()`, and one **adapter** per tool (how that tool loads, receives an event and a conversion) |
| `src/utils/interactions.ts` | The interaction tracker: one document-wide listener per kind of interaction, so new content is tracked automatically |
| `src/components/layout/Analytics.astro` | In `<head>`: starts the tools, loads Bugsnag |
| `src/components/layout/EventTracking.astro` | Before `</body>`: starts the interaction tracker |

- **Add a tool:** an entry in `ANALYTICS` and an adapter in `ADAPTERS`
  (`init`, `script`, `event`, `conversion`). Nothing else changes.
- **Remove or pause one:** `enabled: false`.
- **Send a tool fewer events:** list them in its `skipEvents`.
- **Speed:** the tools' scripts (~350 KB) download after the page has loaded
  and the browser is idle; events before that are queued, nothing is lost.
- **Localhost never tracks** (dev server, preview, screenshot tools).
  `?analytics=on` turns it on for a test; `?analytics=debug` also logs every
  event to the console and shows it live in GA4 DebugView; `?analytics=off`
  turns it off on the real site for that tab. Remembered per tab.
- **Without JavaScript in components:** `data-track="name"` (extra event on
  click), `data-track-label`, `data-track-section`, `data-track-hover`,
  `data-track-ignore` (see the top of `interactions.ts`).

### Checking it works

**Checked live 2026-12-21 (v1.0.2):** a real rol.church visit reached GA4 (realtime), Clarity, Meta and Bugsnag. Search Console:
sitemap Success, 20 pages, first impressions. Bing: sitemap Success, 21 URLs. Meta's "Some website data blocked" warning is only for
visitors in Europe (religion category); the site is US-only, so ignore it.

`node tools/visual-diff/tracking-audit.js` (or with `http://localhost:4329`
for a local build; Meta only on the deployed site) does every kind of
interaction in Chrome and prints what each tool would have received; nothing
is sent. 2026-12-07: every event type reached GA4, Clarity and Meta.

## IDs and where to look

| Tool | ID in the code | Where the data is | Access |
|---|---|---|---|
| Google Analytics 4 | Measurement ID `G-1MTDYTX4L7` | analytics.google.com → account **River of Life** (376070039) → property **rol.church** (514380110) | David: Administrator. The Analytics MCP's service account (`ga-mcp@phonelive-analytics-mcp.iam.gserviceaccount.com`): **Viewer**, added 2026-12-07 so Claude can run reports |
| Microsoft Clarity | Project `uby5dkdz7o` ("ROL.Church") | clarity.microsoft.com → ROL.Church: dashboard, heatmaps, session recordings | David: admin |
| Meta Pixel | Dataset `1073250371492877` ("ROL.Church") | Meta Events Manager → Datasets → ROL.Church (River of Life-Henry business). Websites: rol.church, dev.rol.church | Meta business admins |
| Bugsnag | `ERROR_MONITORING` in `src/config/analytics.ts` | app.bugsnag.com | see CLAUDE.md |

The Meta business also has datasets "ROL.Church Website" and "ROL Streaming Sync". The
site doesn't use them.

One GA property, one Clarity project and one Pixel cover every hostname. Filter by host:
GA `hostName`, Clarity URL. `rol.church` is the live site (since 2026-12-18); `dev.rol.church` is the test copy, so
filter reports to `rol.church`. `localhost` stopped sending data on 2026-12-07
(before that, `npm run dev` and the visual tools sent some, e.g. ~100 GA views on Dec 6:
leave `localhost` out of reports for earlier dates). The Meta Pixel never sends from
`localhost` (its allowed domains).

## What's tracked (event catalog)

Every event goes to GA4 (as an event with its parameters), Clarity (a custom
event, plus a tag with its label) and Meta (`trackCustom`), unless that tool's
`skipEvents` lists it. Meta skips `ui_hover`, `cta_view`, `section_view`,
`ui_toggle` and `copy_text` (decided 2026-12-07: Meta is for ad audiences;
GA4 and Clarity keep that detail). Common parameters: `event_label` (what the person saw),
`section` (header / footer / nav / the page section), `element`,
`element_class`, `link_url`, `link_type` (internal, outbound, phone, email,
sms, in_page, download, church_center_form, giving, church_center,
directions, social).

| Event | When |
|---|---|
| *(automatic)* | GA4 `page_view` (plus GA's own enhanced-measurement events), Clarity recording + heatmaps (`mask` off: no private fields), Meta `PageView` |
| `ui_click` | **Every** click on a link, button, summary, checkbox/radio or `[data-track]` |
| `cta_click` | Click on a button-style link (`.btn`, hero cards) |
| `navigation_click` | Click in the main menu |
| `outbound_click` | Link to another site (incl. social, maps, Church Center pages) |
| `social_click` | Footer social links |
| `phone_call` / `email_click` | `tel:` / `mailto:` links (also the **Contact** conversion) |
| `form_open` | A Church Center form or giving opens in the modal (also the **Lead** conversion); `form_type` = visit, foundations, baptism, volunteer, contact, prayer, giving (names from `FORMS` in `config/church.ts`) |
| `form_start` / `form_submit` | A form on the site itself is first focused / submitted (none today) |
| `ui_hover` | Mouse rests 0.6s on a link, button or card (once per element, max 25 per page; never on touch) |
| `scroll_depth` | 25, 50, 75, 90, 100% of the page |
| `section_view` | A page section was 40% on screen for 1s (once each) |
| `cta_view` | A button was on screen (impressions, for click-through rates; max 30 per page) |
| `time_on_page` | 10s, 30s, 1, 2, 5, 10 min of **visible** time |
| `page_engagement` | On leaving: `engaged_seconds` (visible) and `max_scroll_percent` |
| `ui_toggle` | A `<details>` opened/closed (`state`) |
| `copy_text` | Text copied (first 80 characters) |
| Component events | `add_to_calendar`, `event_register_click`, `event_group_link`, `event_group_click`, `share`, `live_page_view`, `live_stream_started`, `video_ready`, `video_play`, `video_pause`, `video_progress`, `video_complete`, `video_error` |

**Conversions** (`trackConversion`), in each tool's own vocabulary:

| | GA4 | Meta | Clarity |
|---|---|---|---|
| Lead (form/giving opened, site form sent) | `generate_lead` | `Lead` | event `lead` + recording kept |
| Contact (phone, email) | `contact` | `Contact` | event `contact` + recording kept |

Church Center forms run on Planning Center's site, in a modal: the site sees
the form **open**, not its submission.

To track something new: `track('name', { event_label })` from a component's
script, or `data-track="name"` on the element. See [recipes.md](recipes.md).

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

## Prayer popup A/B (since 2026-12-07)

`prayer_popup_eligible` (both groups, when it would show), `prayer_popup_shown`,
`prayer_popup_click`, `prayer_popup_dismiss`; param `popup_variant` =
`popup` | `holdout`. Read-out: docs/research/exit-intent-popup.md.

