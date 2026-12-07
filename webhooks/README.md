# ROL Church Webhooks

Keeps the website in step with Planning Center and Cloudflare, 100% serverless
(API Gateway, Lambda, DynamoDB, SQS, EventBridge; no servers), for well under
$1/month. Prod: `https://7mirffknzi.execute-api.us-east-1.amazonaws.com/prod`
(AWS account 460698887884, `aws --profile rol`).

## How a change reaches the website

```
 Planning Center ─ webhooks (16 events) ─┐
   Groups, People, Event Requests        │
                                         ▼
 Cloudflare Stream ─ "video ready" ─▶ API Gateway ─▶ receive (Lambda)
 Cloudflare Notifications ─ live              │  verify signature, log (DynamoDB),
   start/stop ─────────────────────────────▶  │  relevant to the site? (lib/sync_rules.rb)
                                              │        no → status "ignored"
                                              ▼        yes
 EventBridge every 5 min ─▶ poll (Lambda)   SyncQueue#enqueue (lib/sync_queue.rb)
   ChangeWatch: Calendar events/times/        DynamoDB "pending" burst + SQS msg, 180 s delay
   deletions, home hero photos (no webhooks)    │
   hourly: re-enable the GitHub workflow,       ▼   3 min later
   flush a stuck burst                       dispatch (Lambda, 1 at a time)
                                              quiet 3 min, or burst older than 15 min?
                                               no  → drop (a newer check is coming)
                                               yes → GitHub workflow_dispatch daily-sync.yml
                                                      │ (one running + one waiting, max)
                                                      ▼
                                              sync scripts → commit if data changed
                                              → "Deploy to GitHub Pages" → dev.rol.church
```

Also on a timer, independent of all of this: `daily-sync.yml` every 6 hours
(GitHub runs it roughly twice a day). That catches anything without a signal:
Google reviews, Facebook photos, adding a tag or group to a Calendar event
without editing it.

### What triggers a sync

| Website data | Comes from | Signal |
|---|---|---|
| Events list, event pages, hello bar | PCO Calendar | **Poll** (PCO has no Calendar event webhooks; only `event_request.*`) |
| Groups, group leaders | PCO Groups (+ People) | `groups.v2.events.group.*`, `membership.*` |
| Team pages | PCO People | `people.v2.events.person.*`, `field_datum.*` |
| Home hero photos | PCO Services Media | **Poll** (no webhook) |
| Latest service video | Cloudflare Stream | Stream webhook, video ready; live input **disconnected** |
| "We're live" (dot, popup, /live) | Cloudflare live input | **Browser** asks Cloudflare directly (`utils/liveSchedule.ts`), instant, no rebuild |
| Reviews, Facebook photos | Google, Facebook | 6-hourly schedule only |

The 16 PCO events are `SyncRules::PCO_EVENTS`; the deploy (scripts/verify_and_setup_webhooks.rb)
subscribes exactly those and deletes any other subscription on our URL.
Until Dec 2026 all 81 non-giving events were subscribed "to collect data":
90 days showed 9,556 deliveries, ~95% irrelevant (people lists, workflows,
Services plans), and PCO-triggered syncs were switched off in code.

### Timing and limits

- **3 minutes** after the last change in a burst, one sync starts; a steady
  stream of edits still syncs every **15 minutes**. Then ~2–4 minutes for the
  sync and ~1 minute for the deploy.
- Replay of the real 90-day history (`ruby test/replay.rb items.json`): 469
  relevant webhooks → **69 syncs** (0.8/day, busiest day 11).
- Calendar edits: seen within 5 minutes (15 overnight, 11 PM–5 AM Central).
- Polling: 5 small PCO GETs per run (~1,440/day; PCO allows 100 per 20 s).

### Failure handling

| Failure | What happens |
|---|---|
| GitHub API error | Check fails → SQS retries (5×, then dead-letter queue); the burst stays pending and `poll` retries it every 5 min (`flush_stale`) |
| GitHub disabled the workflow (60 days without commits, public repo; this stopped all syncs Aug–Dec 2026) | Dispatch re-enables it and retries; `poll` also checks hourly |
| A check message is lost or early | Early → rescheduled; lost → `flush_stale` |
| One ChangeWatch check fails | Keeps its old value (no false sync), logged to Bugsnag; the others still run |
| Bad/forged webhook | PCO: HMAC-SHA256 of the body with that subscription's secret (`X-PCO-Webhooks-Authenticity`; the event name is `X-PCO-Webhooks-Name`, while `X-PCO-Webhooks-Event` is the delivery UUID); Cloudflare live: confirmed against the stream's lifecycle status; Stream: signed `Webhook-Signature`. Rejected with 401 |
| Two checks at once | Impossible: `dispatch` has reserved concurrency 1, and clearing a burst is a conditional write |

### Cost (per month, approximate)

Lambda ~9,000 poll runs + a few thousand webhook/dispatch runs (free tier,
otherwise ~$0.05); API Gateway ~1,000 requests (~$0.004); DynamoDB on-demand
(~$0.02); SQS (free tier); CloudWatch logs kept 30 days (~$0.05). Total well
under **$1/month**. GitHub Actions minutes are free (public repo).

## Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/webhook/pco` | POST | Planning Center webhooks |
| `/webhook/cloudflare` | POST | Cloudflare Stream webhook (video ready) |
| `/webhook/cloudflare-live` | POST | Cloudflare Notifications: Stream Live Input (connected/disconnected) |
| `/health` | GET | Health check |

## Stages

| Stage | URL | Behavior |
|-------|-----|----------|
| prod | `https://7mirffknzi.execute-api.us-east-1.amazonaws.com/prod` | Registered with PCO and Cloudflare; dispatches GitHub |
| dev | `https://r7wo20yad1.execute-api.us-east-1.amazonaws.com/dev` | **Dry run** (`SYNC_DRY_RUN=true`, logs "would dispatch"); not registered anywhere; for tests |

The `webhooks.api.rol.church` custom domains are not set up (DNS/ACM).

## Cloudflare live start/stop (Notifications)

Cloudflare dashboard → Notifications: a webhook destination "ROL website" with
URL `…/prod/webhook/cloudflare-live` (no secret), and a "Stream Live Input"
notification for live input `7b2cc63f97205c30dfa1b6c1ed7c8a93`, events
connected + disconnected. (Included with Stream; webhooks are on all plans.)

Each notification is **confirmed with Cloudflare** before use: it must name our
live input, and the input's public lifecycle status must match (connected →
live, disconnected → not live; 3 tries, 2 s apart). So no shared secret is
needed, and a forged request can't change anything. Setting
`CLOUDFLARE_LIVE_WEBHOOK_SECRET` (and the same secret on the destination)
switches to the `cf-webhook-auth` check instead.

## Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/webhook/pco` | POST | Planning Center webhooks |
| `/webhook/cloudflare` | POST | Cloudflare Stream webhook (video ready) |
| `/webhook/cloudflare-live` | POST | Cloudflare Notifications: Stream Live Input (connected/disconnected) |
| `/health` | GET | Health check |

## Stages

| Stage | URL | Behavior |
|-------|-----|----------|
| prod | `https://7mirffknzi.execute-api.us-east-1.amazonaws.com/prod` | Registered with PCO and Cloudflare; dispatches GitHub |
| dev | `https://r7wo20yad1.execute-api.us-east-1.amazonaws.com/dev` | **Dry run** (`SYNC_DRY_RUN=true`, logs "would dispatch"); not registered anywhere; for tests |

The `webhooks.api.rol.church` custom domains are not set up (DNS/ACM).

## Cloudflare live start/stop (Notifications)

Set up once in the Cloudflare dashboard (not the API token's scope):
Notifications → Destinations → Webhooks → Create: name "ROL website",
URL `…/prod/webhook/cloudflare-live`, secret = GitHub secret
`CLOUDFLARE_LIVE_WEBHOOK_SECRET` (sent back in `cf-webhook-auth`). Then
Notifications → Add → Stream → "Stream Live Input", live input
`7b2cc63f97205c30dfa1b6c1ed7c8a93`, events connected + disconnected,
destination "ROL website". (Included with a Stream subscription; webhooks are
on all plans.)

## Prerequisites

1. **Node.js** (for Serverless Framework)
2. **Serverless Framework v3+**
3. **Ruby 3.4** (for setup/teardown scripts)
4. **AWS CLI** configured with credentials

```bash
npm install -g serverless
npm install -g serverless-domain-manager
```

## Deployment

### 1. Set up environment variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

### 2. Deploy to AWS

```bash
# Deploy to dev
sls deploy --stage dev

# Deploy to prod
sls deploy --stage prod
```

### 3. Set up custom domain (first time only)

```bash
# Create the custom domain
sls create_domain --stage prod

# Then deploy again
sls deploy --stage prod
```

### 4. Register webhooks with PCO and Cloudflare

```bash
# Load environment variables
source .env

# Register webhooks for prod
bundle exec ruby scripts/setup_webhooks.rb --stage prod
```

**Important:** Save the Cloudflare webhook secret returned by the setup script!

### 5. Update Lambda environment

After getting the Cloudflare webhook secret, update the Lambda environment:

```bash
# Option 1: Use AWS Console
# Lambda > Functions > rol-webhooks-prod-webhook > Configuration > Environment variables

# Option 2: Redeploy with updated .env
sls deploy --stage prod
```

## Testing

```bash
ruby webhooks/test/sync_queue_test.rb          # debounce + ChangeWatch (no AWS, no gems)
ruby webhooks/test/replay.rb items.json        # replay real history (see "Timing")
curl https://r7wo20yad1.execute-api.us-east-1.amazonaws.com/dev/health
aws lambda invoke --profile rol --function-name rol-webhooks-dev-poll \
  --payload '{"force":true}' --cli-binary-format raw-in-base64-out /dev/stdout
```

Deploy dev locally (dry run): `AWS_PROFILE=rol npx serverless@3 deploy --stage dev`
with the variables below exported (any value for `GITHUB_PAT`). Prod deploys
from GitHub Actions on every push to `webhooks/**` (tests run first).

## Removing Webhooks

To remove webhook subscriptions before deleting the Lambda:

```bash
# Remove webhooks for a specific stage
bundle exec ruby scripts/teardown_webhooks.rb --stage prod

# Remove webhooks for all stages
bundle exec ruby scripts/teardown_webhooks.rb --all
```

## Removing the Lambda

```bash
# Remove Lambda and API Gateway
sls remove --stage prod

# Remove custom domain (optional)
sls delete_domain --stage prod
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `GITHUB_PAT` | GitHub token with Actions write (dispatch + re-enable the workflow) |
| `GITHUB_REPO` | `River-of-Life-Henry/rol.church` |
| `ROL_PLANNING_CENTER_CLIENT_ID` / `_SECRET` | PCO API: ChangeWatch, webhook secrets, setup script |
| `PCO_WEBSITE_HERO_MEDIA_ID` | Services media with the home hero photos (ChangeWatch) |
| `CLOUDFLARE_WEBHOOK_SECRET` | Stream video webhook signing secret |
| `CLOUDFLARE_LIVE_WEBHOOK_SECRET` | Notifications webhook secret (`cf-webhook-auth`) |
| `PCO_SIGNATURES` | `enforce` (default) or `report` (log only) |
| `SYNC_QUIET_SECONDS` / `SYNC_MAX_WAIT_SECONDS` | 180 / 900 |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | Setup script (Stream webhook) |

## Files

```
webhooks/
├── serverless.yml            # Lambdas, API, queue + dead-letter queue, tables, 5-min schedule
├── handler.rb                # receive / dispatch / poll / health
├── lib/
│   ├── sync_rules.rb         # which events change the website (one table)
│   ├── sync_queue.rb         # 3-min debounce, 15-min ceiling, GitHub dispatch
│   ├── change_watch.rb       # polls Calendar + hero photos (no webhooks)
│   ├── github_trigger.rb     # workflow_dispatch + re-enable a disabled workflow
│   ├── webhook_verifier.rb   # PCO HMAC, Cloudflare signatures
│   ├── webhook_logger.rb     # DynamoDB webhook log (90 days)
│   └── webhook_manager.rb    # PCO/CF subscription API
├── scripts/                  # verify_and_setup (run by the deploy), setup, teardown
└── test/                     # minitest suite, fakes, history replay
```

## DynamoDB Webhook Logs

All incoming webhooks are logged to a DynamoDB table for auditing, debugging, and analytics.

### Table Structure

| Column | Type | Description |
|--------|------|-------------|
| `id` | String | Sortable unique ID (timestamp + random hex) |
| `received_at` | String | ISO8601 timestamp in CST (sort key) |
| `platform` | String | Source platform: `planningcenter` or `cloudflare` |
| `event_type` | String | Event type from payload (e.g., `event.updated`) |
| `status` | String | Processing status (see below) |
| `platform_event` | String | Composite key: `platform:event_type` |
| `date_partition` | String | Date in `YYYY-MM-DD` format for daily queries |
| `received_at_unix` | Number | Unix timestamp |
| `received_at_cst` | String | Human-readable CST timestamp |
| `payload` | Map | Full JSON payload |
| `payload_raw` | String | Raw request body (truncated if >400KB) |
| `payload_size_bytes` | Number | Size of raw payload |
| `headers` | Map | Relevant HTTP headers |
| `metadata` | Map | Lambda context (request ID, function name, IP, etc.) |
| `ttl` | Number | TTL timestamp (auto-delete after 90 days) |
| `error_message` | String | Error details if processing failed |
| `workflow_triggered` | Boolean | Whether GitHub workflow was triggered |
| `workflow_run_id` | String | GitHub Actions run ID if triggered |

### Processing Statuses

| Status | Description |
|--------|-------------|
| `received` | Webhook received, not yet verified |
| `signature_failed` | Signature verification failed |
| `verified` | Signature verified, processing |
| `queued` | Relevant: added to the debounced sync (`sync_source` attribute) |
| `ignored` | Valid, but nothing the website shows |
| `logged_only`, `processed`, `workflow_failed` | Older statuses (before Dec 2026) |

Sync state (pending burst, last dispatch, ChangeWatch cursors) is in
`rol-sync-state-<stage>`: `aws dynamodb get-item --profile rol --table-name
rol-sync-state-prod --key '{"id":{"S":"last_dispatch"}}'`.

### Global Secondary Indexes

The table includes 5 GSIs for flexible querying:

| Index | Partition Key | Sort Key | Use Case |
|-------|--------------|----------|----------|
| `PlatformDateIndex` | `platform` | `received_at` | All webhooks from PCO in last 7 days |
| `EventTypeDateIndex` | `event_type` | `received_at` | All "event.updated" webhooks |
| `StatusDateIndex` | `status` | `received_at` | All failed webhooks for debugging |
| `PlatformEventIndex` | `platform_event` | `received_at` | All "planningcenter:event.created" |
| `DatePartitionIndex` | `date_partition` | `received_at` | Everything on 2024-01-15 |

### Example Queries

**Get all Planning Center webhooks from the last 24 hours:**
```ruby
logger = WebhookLogger.new
webhooks = logger.query_by_platform(
  platform: "planningcenter",
  start_date: Time.now - 86400
)
```

**Get all failed webhooks:**
```ruby
webhooks = logger.query_by_status(
  status: "signature_failed",
  start_date: Time.now - 604800  # Last 7 days
)
```

**Get all webhooks on a specific date:**
```ruby
webhooks = logger.query_by_date(date: "2024-01-15")
```

**Get specific platform + event combinations:**
```ruby
webhooks = logger.query_by_platform_event(
  platform: "planningcenter",
  event_type: "event.updated",
  start_date: Time.now - 86400
)
```

### AWS CLI Queries

**Query by platform:**
```bash
aws dynamodb query \
  --table-name rol-webhook-logs-prod \
  --index-name PlatformDateIndex \
  --key-condition-expression "platform = :p AND received_at > :d" \
  --expression-attribute-values '{
    ":p": {"S": "planningcenter"},
    ":d": {"S": "2024-01-01T00:00:00"}
  }'
```

**Query by status (failed webhooks):**
```bash
aws dynamodb query \
  --table-name rol-webhook-logs-prod \
  --index-name StatusDateIndex \
  --key-condition-expression "#s = :status" \
  --expression-attribute-names '{"#s": "status"}' \
  --expression-attribute-values '{":status": {"S": "signature_failed"}}'
```

**Get all webhooks for a specific date:**
```bash
aws dynamodb query \
  --table-name rol-webhook-logs-prod \
  --index-name DatePartitionIndex \
  --key-condition-expression "date_partition = :d" \
  --expression-attribute-values '{":d": {"S": "2024-01-15"}}'
```

### Data Retention

- Logs are automatically deleted after **90 days** via DynamoDB TTL
- Table uses `DeletionPolicy: Retain` so data survives stack updates/deletes
- Use `PAY_PER_REQUEST` billing for cost-effective serverless usage

## Troubleshooting

### Webhook signature verification failed

- Check that the webhook secret in Lambda matches what was configured in PCO/Cloudflare
- Ensure the raw request body is being used for verification (not parsed JSON)
- Check CloudWatch logs for detailed error messages

### GitHub Actions not triggering

- Verify the `GITHUB_PAT` has `actions:write` permission
- Check that the token hasn't expired
- Verify the repository name is correct (owner/repo format)

### Webhooks not being received

- Check the Lambda function logs in CloudWatch
- Verify the domain is correctly configured in Route53
- Test the health endpoint to confirm the Lambda is running
