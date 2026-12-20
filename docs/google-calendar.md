# Planning Center iCal feed → shared Google calendar

Goal: the church's shared Google calendar ("River of Life-Henry Master", on
~25 phones) is an **exact copy** of Planning Center's "River of Life" iCal
feed. Events are edited only in Planning Center. Planning Center is never
written to; only the Google calendar is.

## How

`scripts/sync_google_calendar.rb` (classes in `scripts/google_calendar_mirror/`:
IcalFeed, GoogleCalendar, Plan, Mirror, CentralTime), run on GitHub's servers
(not anyone's Mac) by `.github/workflows/calendar-mirror.yml`:

- as a **separate job of the Daily Website Sync** (every 6 hours and minutes
  after a Planning Center change, via the webhooks ChangeWatch), skipped for
  Cloudflare-only syncs; it never stops the website from syncing or deploying
- or by hand (Actions → Google Calendar Mirror → Run workflow).

Each run reads the feed, compares it with what is really in the Google
calendar, and adds/updates/removes events so they match exactly (a hand edit
made in Google is put back). Writes only when the repo variable
`GOOGLE_CALENDAR_SYNC` is `live` (hand runs: the mode input).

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
(the test calendar), `GOOGLE_CALENDAR_SYNC` (`live`), `GCP_WORKLOAD_IDENTITY_PROVIDER`,
`GCP_CALENDAR_SERVICE_ACCOUNT`.

### Going live on the Master calendar (not done)

1. In Google Calendar (as riveroflifeboard@gmail.com): Master → Settings →
   Share with specific people → add the robot's email, "Make changes to events".
2. Set `GOOGLE_CALENDAR_ID` to the Master id.
3. Dry run, read the plan (every removal is printed with a JSON backup).
4. Live hand run with `bulk` once; after that the sync keeps it matched.

## Backup, restore and wipe (2026-12-20)

Workflow **Google Calendar Maintenance** (`.github/workflows/calendar-maintenance.yml`, hand runs
only; code `scripts/google_calendar_maintenance.rb` + `scripts/google_calendar_mirror/backup.rb`,
tests `scripts/test/google_calendar_backup_test.rb`). It works on the calendar in
`GOOGLE_CALENDAR_ID` and shares the mirror's concurrency group, so it never runs while the mirror writes.

**Every run backs up first**: every event exactly as Google returns it (deleted ones too) in one
JSON file (`format: rol-google-calendar-backup/1`), kept as the run's artifact **`calendar-backup`
for 90 days**. Download one: `gh run download <run id> -n calendar-backup`. (The repo is public,
so signed-in GitHub users can download artifacts; the contents are the public Planning Center feed.)

| action | does |
| --- | --- |
| `backup` | only the backup |
| `restore` | writes events from run `restore_run_id`'s backup back, **all** of them or only those matching every filter given: `restore_ids` (Google ids, comma-separated), `restore_from` / `restore_to` (start date, Central, YYYY-MM-DD), `restore_match` (title contains, any case). Same ids, so the mirror recognizes them. Then reads every one back and fails if any is missing or different. |
| `wipe-and-mirror` | deletes every event (refuses unless this run's backup holds every event there), runs the mirror live to rebuild from Planning Center, then fails unless a second mirror pass has nothing to do |

`mode`: `dry-run` (default) prints what it would do; `live` writes.

```bash
gh workflow run calendar-maintenance.yml -f action=backup
gh workflow run calendar-maintenance.yml -f action=restore -f mode=live -f restore_run_id=<id> -f restore_match="Bible Study" -f restore_from=2027-01-01
gh workflow run calendar-maintenance.yml -f action=wipe-and-mirror -f mode=live
```

Note: the mirror deletes anything in its window that isn't in the feed, so events restored there
that Planning Center no longer has are removed again at the next sync (every 6 hours). To keep one,
add it in Planning Center. Restoring is for recovering from a bad run or checking an old state.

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

## Validation on the test calendar (2026-12-07)

- First live run: 498 inserted, 0 errors. Field-by-field check of every
  event against the feed (title, description, location, start/end, link):
  498 = 498, nothing extra, 0 differences.
- Second run: keep 498, nothing changed.
- Tamper test: a made-up event was deleted; a title renamed by hand in
  Google was NOT put back, because only a stored note was compared. Fixed: it
  now compares the real contents (and times in Central, not the server's UTC).
