# Calendar mirror

Keeps the shared Google calendar **River of Life-Henry Master** an exact copy
of Planning Center's "River of Life" iCal feed, by editing it through this
Mac's Calendar app (the Google account is already signed in there). Why and
alternatives: `docs/google-calendar.md`.

## Rule (no others)

From the 1st of the previous month on:

- every feed event is in the calendar, with the same title, start and end (or
  all-day dates), location, notes and URL;
- every other event is removed: single events are deleted, and repeating
  series are ended (that date and later removed, older history kept);
- a changed feed event: the old copy is removed and the new one added.

Matching uses the content itself (title + times + location + notes + URL), so
a run where nothing changed does nothing.

## Safety

- Dry run by default; `--live` writes.
- Stops if the feed can't be read or is empty.
- Stops if it would remove more than 40 events, unless `--bulk` (the first
  hand-over only).
- Events with guests are never removed unless `--allow-guest-events`, because
  removing them can email the guests a cancellation.
- Every removal is logged with its details first. Log:
  `~/Library/Logs/rol-calendar-mirror.log`.

## Use

```bash
echo 'https://calendar.planningcenteronline.com/icals/…' > ~/.config/rol-calendar-mirror/feed-url
swiftc -O -o ~/.local/bin/rol-calendar-mirror main.swift
rol-calendar-mirror                 # dry run: prints the plan
rol-calendar-mirror --live --bulk   # first hand-over (once)
./install.sh                        # every 15 minutes from now on (launchd)
./install.sh uninstall              # stop
```

The first run asks for calendar access (System Settings → Privacy & Security
→ Calendars). Updates only happen while this Mac is on and awake; when it
wakes, the next run catches up.
