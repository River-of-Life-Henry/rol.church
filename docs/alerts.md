# Site alerts: a push when something breaks

> Since 2027-01-02 every alert and the sync's report is a **Church Center push** with a button that opens
> the run (David: no texts, no emails). The longer email is sent only when Planning Center refuses the push.

Since 2026-12-30 (David: "I want texts if possible ... more verbose and specific to what is
happening"). Before this, a failed deploy was silent: the sync showed green once it had *started*
a deploy, and nothing tried again until Planning Center changed. In December 2026 new
leader photos without face data, the word "Apostolic" in an event and one event's headings each did that.

## What David gets

| | Push | How often |
|---|---|---|
| **FAILED** rol.church, the sync, the Google calendar copy, webhooks, video | yes | right away; the same problem at most once a day |
| **FAILED** dev.rol.church only: starts with **[DEV]** | yes | same |
| **Warning**: the site updated, but the checks noticed something new in the content | yes | once |
| **FIXED**: works again after a failure | yes | once |

Anything only about dev.rol.church starts with **[DEV]**, in the title. When dev and
rol.church have the same news it is one alert (no [DEV]); different news, one each.

Each one names the site, the step, the exact error, how to fix it and the log's address. The fallback
email also has every problem, why it ran, and the log up to the error. Cancelled runs are ignored.

## How it works

- `.github/workflows/alerts.yml` runs after every run of the workflows in its list. **Add new
  workflows to that list** (`scripts/test/site_alert_test.rb` checks it).
- **GitHub doesn't report runs started with its own token**, and the sync starts deploys that way. So
  `deploy.yml` and `daily-sync.yml` end with an `alert` job that asks for the alert (`-f live=true`) when
  the bot started them. Any workflow another workflow starts needs that job (the tests check it).
- `scripts/site_alert.rb` reads the run's jobs and logs and compares them with the run before, so
  nothing is stored (the repo is public: no GitHub issues). Pushes: Planning Center People
  `church_center_announcements`, to `PUSH_TO`. Fallback emails: SES, to `EMAIL_TO`. If neither can be
  sent, the Site alerts run itself fails.
- `FIXES` in that file maps an error to its "Fix:" line; `JOBS` names each job.

Try it: `ruby scripts/site_alert.rb RUN_ID` prints the alert for any past run (needs `GH_TOKEN` and
`GITHUB_REPOSITORY`). `gh workflow run alerts.yml -f run_id=RUN_ID -f send=true` sends it, marked TEST.
Tests: `ruby scripts/test/site_alert_test.rb`.

## Content can't block a deploy

The build checks report through `scripts/check-report.mjs`:

| Kind | Examples | Push or tag | New synced data (`CONTENT_BUILD=1`) |
|---|---|---|---|
| `blocking` | leader's bio, internal page listed, missing file | fails | fails |
| `problems` | headings, wording, titles, old photos | fails | warns |
| `notices` | new photo without face data | warns | warns |

"Apostolic" in Planning Center text is fine and never reported; only our own wording (`src/`) must say
"Pentecostal".

`deploy.yml` sets `CONTENT_BUILD=1` for `workflow_dispatch` (the sync) and the monthly rebuild. So a tag
that failed only on `problems` still goes out with the next sync: fix it or delete the tag.

## Failed deploys are tried again

The sync's last step, `scripts/deploy-and-wait.sh`, waits for the deploy and fails with it. It also
deploys when nothing changed but the last dev or prod deploy failed, so every sync (6 hours at most)
retries. Inside a deploy, installing packages and uploading are tried 3 times.
