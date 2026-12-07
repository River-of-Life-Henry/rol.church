# Planning Center iCal feed → shared Google calendar

Goal: the church's shared Google calendar ("River of Life-Henry Master", on
~25 phones) is an **exact copy** of Planning Center's "River of Life" iCal
feed. Events are edited only in Planning Center. Planning Center is never
written to; only the Google calendar is.

## How

`tools/calendar-mirror/` (code and how-to in its README): a small Mac
program that edits the calendar through this Mac's Calendar app (EventKit),
which is already signed in to the Google account — the same as editing it
by hand in Calendar. No Google API, Cloud project or keys. launchd runs it
every 15 minutes while the Mac is on.

## Options considered (2026-12-07)

| Option | Verdict |
| --- | --- |
| Everyone subscribes to the iCal feed in Google | All 25 people must swap calendars; Google refreshes URL calendars every few hours to a day and it can't be forced. |
| Zapier / Pipedream | No Planning Center *Calendar event* trigger in Zapier; Pipedream adds a paid third party. |
| GitHub Actions + Google Calendar API | Built and dry-run tested (commits d2390580, 97526995), then retired: it needs a Google Cloud service account or OAuth setup. |
| Apps Script in the Google account | Works, needs an OAuth "Allow" and code outside the repo. |
| **Mac Calendar app (chosen)** | Uses the existing signed-in calendar; no new credentials. Only runs while the Mac is on. |

## Feed facts (verified 2026-12-07)

- `https://calendar.planningcenteronline.com/icals/<token>` (kept in
  `~/.config/rol-calendar-mirror/feed-url`, never in this public repo).
- 498 VEVENTs, one per date (no RRULE), from the 1st of the previous month;
  a few long all-day events (year-long reminders) start earlier.
- Fields: SUMMARY, DESCRIPTION, LOCATION, URL (some), GEO, UID,
  DTSTART/DTEND as local `TZID=America/Chicago` times or all-day DATEs.
