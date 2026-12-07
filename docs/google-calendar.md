# Planning Center Calendar → shared Google calendar

Planning Center Calendar is the only place events are edited. The church's
shared Google calendar ("River of Life-Henry Master", already on ~25 phones)
becomes a read-only copy written by `scripts/sync_google_calendar.rb`.
Nobody re-subscribes; the same calendar just fills from Planning Center.

## Options considered (researched 2026-12-07)

| Option | Verdict |
| --- | --- |
| Everyone subscribes to Planning Center's iCal feed in Google ("From URL") | No script, but all 25 people must remove the old calendar and add a new one, and Google refreshes URL calendars on its own schedule (hours, up to a day, cannot be forced). A test subscription in David's account ("River of Life") shows multi-hour lag. |
| Zapier / Pipedream | No Planning Center *Calendar event* trigger in Zapier (Plans, Forms, Workflow cards only); Pipedream has one but adds a paid third party and doesn't handle edits/deletes as a mirror. |
| Apps Script inside the Google account polling PCO | Works, but the code and the PCO token would live outside the repo, with no tests or logs here. |
| **GitHub Actions step on the existing sync (chosen)** | Same calendar on every phone, updated a few minutes after a PCO change (ChangeWatch polls Calendar every 5 min and dispatches the sync), free, tested, logged. |

## How it works

`daily-sync.yml` → step "Mirror Planning Center Calendar to Google Calendar"
(every 6 h and after every Planning Center change):

1. Reads PCO `calendar_instances` (include=event) from yesterday to ~13
   months out: 4 API calls.
2. Keeps approved, not canceled instances in River of Life (137221) and
   Regular Services (954). Reminders (714) is skipped. With repo variable
   `GOOGLE_CALENDAR_PUBLISHED_ONLY=true` only Church Center–visible events.
3. One Google event per instance, id `pco<instance id>` (idempotent; edits
   update in place; a re-created id is restored). Title, time or all-day,
   location, PCO summary, Church Center link. No guests, no emails
   (`sendUpdates=none`). A content hash skips unchanged events.
4. Instances that disappear from PCO are removed from Google (today onward;
   the past stays as history).
5. Events not created by the mirror are left alone, unless
   `GOOGLE_CALENDAR_STRICT=true` (then deleted from today on, each printed as
   JSON in the run log first).

Safety: dry run unless repo variable `GOOGLE_CALENDAR_SYNC=live`; no-op
without Google credentials; stops if PCO returns nothing or a normal run
would delete more than 40 events.

## One-time cutover

Run **Daily Website Sync** manually with `google_cutover=true` (after a dry
run with the same input):

- one-off Google events from today on → deleted
- repeating Google series that started earlier → ended yesterday (history kept)
- repeating series starting later → deleted
- everything before today → untouched

Dry run on real data (2026-12-07): 296 PCO dates from today would be
written; 288 future Google dates would be removed/ended.

Before the cutover, these Google-only items must be added to Planning Center
(or moved elsewhere), or they disappear from the shared calendar:
Sunday 9:00 Music Practice (weekly), Chillicothe and Henry Life Group monthly
dates for 2027, Renew Fire Extinguishers (Apr 1), Pastor Appreciation Day
(Oct 10), and the private pastoral 1-on-1 series (these belong on the
pastor's own calendar, not a shared one).

## Google access (keyless)

1. Google Cloud project → enable Google Calendar API.
2. Service account `rol-calendar-mirror` (no keys).
3. Workload Identity Federation pool/provider for GitHub, restricted to
   `repository == River-of-Life-Henry/rol.church`; grant the GitHub principal
   `roles/iam.workloadIdentityUser` on the service account.
4. Share the Google calendar with the service account's email:
   "Make changes to events".
5. Repo variables: `GCP_WORKLOAD_IDENTITY_PROVIDER`,
   `GCP_CALENDAR_SERVICE_ACCOUNT`, then `GOOGLE_CALENDAR_SYNC=live`.
   (Fallback: secret `GOOGLE_CALENDAR_SERVICE_ACCOUNT_JSON` with a key.)
6. Recommended: set the other people's sharing to "See all event details"
   so edits can't be made in Google (they'd be overwritten anyway).

## Tests

`ruby scripts/test/sync_google_calendar_test.rb` (also runs in the workflow
before the mirror).
