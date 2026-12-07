# Planning Center iCal feed → shared Google calendar

Goal: the church's shared Google calendar ("River of Life-Henry Master", on
~25 phones) is an **exact copy** of Planning Center's "River of Life" iCal
feed. Events are edited only in Planning Center. Planning Center is never
written to; only the Google calendar is.

## How

`scripts/sync_google_calendar.rb`, run by `.github/workflows/calendar-mirror.yml`
on GitHub's servers (not anyone's Mac). It reads the feed, compares it with
the Google calendar, and adds/updates/removes events so they match exactly.
Dry run unless started with mode `live`.

Google access is a robot account with no password and no key file:

- Google Cloud project `rol-calendar-mirror-6c9e8c`, owned by
  riveroflifeboard@gmail.com.
- Service account `calendar-mirror@rol-calendar-mirror-6c9e8c.iam.gserviceaccount.com`.
- Keyless sign-in (Workload Identity Federation): pool `github`, provider
  `rol-church`, which only accepts GitHub's token for repo
  River-of-Life-Henry/rol.church (by numeric id) on branch `main`.
- The robot can edit only calendars shared with it. Right now that is just
  the test calendar **ROL Mirror Test** (created by the robot, shared with
  riveroflifeboard@gmail.com). The Master calendar is NOT shared with it.

Repo settings: secret `PCO_ICAL_FEED_URL`; variables `GOOGLE_CALENDAR_ID`
(the test calendar), `GCP_WORKLOAD_IDENTITY_PROVIDER`,
`GCP_CALENDAR_SERVICE_ACCOUNT`.

### Going live on the Master calendar (not done)

1. In Google Calendar (as riveroflifeboard@gmail.com): Master → Settings →
   Share with specific people → add the robot's email, "Make changes to events".
2. Set `GOOGLE_CALENDAR_ID` to the Master id.
3. Dry run, read the plan (every removal is printed with a JSON backup).
4. Live run with `bulk` once; then add a schedule / ChangeWatch dispatch.

## Options considered (2026-12-07)

| Option | Verdict |
| --- | --- |
| Everyone subscribes to the iCal feed in Google | All 25 people must swap calendars; Google refreshes URL calendars every few hours to a day and it can't be forced. |
| Zapier / Pipedream | No Planning Center *Calendar event* trigger in Zapier; Pipedream adds a paid third party. |
| **GitHub Actions + Google Calendar API (chosen)** | Runs without any Mac; one-time robot account setup (keyless). |
| Apps Script in the Google account | Works, needs an OAuth "Allow" and code outside the repo. |
| Mac Calendar app (EventKit) | Worked (commit 0f3de534), retired: only runs while a Mac is on. |

## Feed facts (verified 2026-12-07)

- `https://calendar.planningcenteronline.com/icals/<token>` (GitHub secret
  `PCO_ICAL_FEED_URL`, never in this public repo).
- 498 VEVENTs, one per date (no RRULE), from the 1st of the previous month;
  a few long all-day events (year-long reminders) start earlier.
- Fields: SUMMARY, DESCRIPTION, LOCATION, URL (some), GEO, UID,
  DTSTART/DTEND as local `TZID=America/Chicago` times or all-day DATEs.
