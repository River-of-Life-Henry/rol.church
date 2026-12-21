> **DONE 2026-12-18, differently than planned below:** David chose one repo, S3 + CloudFront for both
> sites (push to main → dev, tag → prod) instead of GitHub Pages + a dev repo. What was actually built:
> **[`infra/site/README.md`](../infra/site/README.md)**. The plan below is kept for its checks and history.

# Go live: rol.church → this website (GO-TIME RUNBOOK)

Researched and validated 2026-12-18 (read-only: nothing in DNS, CloudFront, GitHub Pages or
Church Center was changed). When David says **go**, do sections 3 → 6 in order.
Checker: `scripts/check-golive.mjs` (`prod` / `dev`, reads `dist/`).

## 1. Decision

**Production: GitHub Pages serves `rol.church` directly** (option a).

- Apex `rol.church` A/AAAA → GitHub Pages IPs, `www` CNAME → `river-of-life-henry.github.io`.
  GitHub then redirects `www` → apex and `http` → `https` itself, and issues and renews a free
  Let's Encrypt certificate for both names. No CAA record on the apex, so nothing blocks it.
- The org already proved it owns the domain (`_github-pages-challenge-river-of-life-henry.rol.church`
  TXT, Pages `protected_domain_state: verified`), so nobody else can claim rol.church or a subdomain.
- Rejected, (b) CloudFront in front of GitHub Pages: Pages only serves a custom domain when the
  `Host` header is that domain, and then needs its own certificate for it, which it can't get while DNS
  points at CloudFront: you'd need an HTTP-only origin, two caches and extra cost to run, for nothing
  the site needs. The one gain (server-side 301s for old paths) is handled by a 404 page (2.4).

**Dev: a second repo, `River-of-Life-Henry/dev.rol.church`, holds the dev build; the dev site is
hidden from search and AI.** GitHub Pages allows **one custom domain per repository**, so after the
switch this repo's Pages site is `rol.church` and `dev.rol.church` needs another home. `deploy.yml`
builds twice (prod and dev) and pushes the dev `dist/` to that repo's `gh-pages` branch.
DNS for `dev.rol.church` does not change (it already CNAMEs to `river-of-life-henry.github.io`; GitHub
routes by domain to whichever repo claims it).

Why keep dev at all (instead of 301 dev → rol.church): the red missing-content helpers,
`/content-check/` and the red **check** copy of the printable calendar exist only in the dev build, and
Pastor's monthly calendar text (phonelive/pco-calendar-all-day-check, `website_url`) links to
`https://dev.rol.church/print/calendar/<month>/check/`. Church Center graphics are also
uploaded from `dev.rol.church/preview/...` (design/church-center/API.md). Keeping dev at the same
address means none of that changes. Hidden = `noindex, nofollow` on every page + `robots.txt`
`Disallow: /` for every crawler + no analytics. (`X-Robots-Tag` headers aren't possible on GitHub
Pages; the meta tag and robots.txt do the job.)

Alternatives if a second repo is unwanted: Cloudflare Pages for dev (wrangler deploy from `deploy.yml`,
`dev` CNAME → `<project>.pages.dev`, allows a `_headers` file with `X-Robots-Tag: noindex`; needs a
token with Pages: Edit, the Stream token can't); or retire dev: 301 it to rol.church via the old CloudFront
distribution, and host the red check page elsewhere for Pastor's monthly text.

## 2. Findings and what must change first (blockers)

### 2.1 Validation results (real builds, 2026-12-18, `npm run build` incl. all check-*.mjs)

| Check | `SITE_URL=https://rol.church` | `SITE_URL=https://dev.rol.church` (today) |
|---|---|---|
| Build + check-seo/photos/faces/breakpoints | pass | pass |
| HTML files | 44 | 49 |
| Red missing-content helper / "Update it in Planning Center" / `content-check` text | **0 files** (astro.config.mjs `strip-dev-helpers` also fails the build if any is left) | 14 files (expected) |
| `/content-check/`, `/content-check.txt` | absent | present |
| Red check calendars `/print/calendar/<month>/check/` | **0** | 4 |
| `dev.rol.church` anywhere | 1 file: `/preview/social/index.html` (internal deck: noindex, robots-disallowed; harmless) | 38 |
| canonical / og:url / og:image hosts | 30/30/30 all `https://rol.church` | all dev.rol.church |
| JSON-LD `@id` | 185, all `https://rol.church` | all dev.rol.church |
| Indexable / noindex pages | 21 / 23 (noindex: short links, unlisted groups incl. Board, /chillicothe, /subscribe/apple, /print/*, /preview/*) | **21 indexable** / 28 |
| robots.txt | `User-agent: * Allow: /`, disallows /presentation.html, /preview/, /print/; `Sitemap: https://rol.church/sitemap-index.xml` | **same "all welcome" file** + content-check lines, sitemap on dev |
| sitemap | 21 URLs, all `https://rol.church/` | 21 URLs on dev |
| llms.txt | 15 links, all `https://rol.church` | dev links |
| `check-golive.mjs` | **✓ Ready for rol.church** | **✗ 23 problems** (dev is open to search + AI) |
| with fix 2.2 applied (trial build in a temp copy) | (unchanged) | ✓ 0 indexable / 49 noindex, `Disallow: /`, no Sitemap line; check-seo still passes |

Analytics on prod: GA4 `G-1MTDYTX4L7` (property 514380110), Clarity `uby5dkdz7o`, Meta Pixel
`1073250371492877` all load on any host except `localhost`; Bugsnag `releaseStage` is `production`
when `location.hostname === 'rol.church'` (`ERROR_MONITORING.productionHost`). `www` is redirected by
GitHub, so it never reaches the page. "Happening now" event badges are red with white text **by design**
(`.when-badge.is-now`, a real feature, not a dev alert).

### 2.2 DONE 2026-12-18: dev is hidden (robots meta + robots.txt shipped; analytics item 3 left for go day)

> **Changed 2026-12-21:** dev's robots.txt no longer says `Disallow: /`. Blocking crawlers hid the
> noindex from them. Dev is now hidden by the noindex tag plus an `X-Robots-Tag` header
> (`infra/site/README.md`). The `Disallow: /` steps and checks on this page are history.

Today dev serves `index, follow`, a canonical on dev, and a robots.txt that welcomes every crawler.

1. `src/layouts/Base.astro`: add `IS_DEV_SITE` to the existing `import { CHURCH } from '../config/church';`
   and change the robots meta (line ~113) to
   ```astro
   <meta name="robots" content={IS_DEV_SITE ? 'noindex, nofollow' : noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'} />
   ```
2. `src/pages/robots.txt.ts`: on dev, block everything (keep the internal lines so check-seo passes):
   ```ts
   export const GET: APIRoute = () => new Response(
     IS_DEV_SITE ? [
       '# dev.rol.church is the test copy of https://rol.church: not for search engines or AI.',
       'User-agent: *',
       'Disallow: /',
       ...[...CONTENT_CHECK_PATHS, ...INTERNAL_PATHS].map(p => `Disallow: ${p}`),
       '',
     ].join('\n') : [ /* today's lines, unchanged */ ].join('\n'),
     { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
   );
   ```
   `User-agent: *` covers GPTBot, ClaudeBot, Claude-SearchBot, Google-Extended, PerplexityBot, CCBot,
   Applebot-Extended, Bytespider, meta-externalagent, Amazonbot (none has its own group, so all obey `*`).
3. `src/config/analytics.ts`: `ANALYTICS_OFF_HOSTS = ['localhost', '127.0.0.1', '[::1]', 'dev.rol.church']`
   so dev visits (us, the screenshot tools, the monthly-email Chrome) stop counting in the one GA4 /
   Clarity / Pixel property. `?analytics=on` still turns it on for testing.

Both 1 and 2 were trial-built in a temp copy: dev = 0 indexable / 49 noindex, check-seo passes, prod
output unchanged. Ship this **before** go day (it only affects dev).

### 2.3 BLOCKER: `deploy.yml` must build prod and dev (go-day commit)

`.github/workflows/deploy.yml`, job `build`, step "Build Astro": `SITE_URL: https://rol.church` and run
`node scripts/check-golive.mjs prod` after `npm run build`. Add a job (same file) for dev:

```yaml
  build-dev:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with: { node-version: "22", cache: npm }
      - run: npm ci
      - name: Build dev copy (red helpers, check calendars; hidden from search)
        run: npm run build && node scripts/check-golive.mjs dev
        env:
          SITE_URL: https://dev.rol.church
      - name: Publish to River-of-Life-Henry/dev.rol.church (gh-pages)
        uses: peaceiris/actions-gh-pages@v4
        with:
          deploy_key: ${{ secrets.DEV_SITE_DEPLOY_KEY }}
          external_repository: River-of-Life-Henry/dev.rol.church
          publish_branch: gh-pages
          publish_dir: ./dist
          cname: dev.rol.church
          force_orphan: true
```
(peaceiris adds `.nojekyll`, needed for the `_astro/` folder.) Also flip the comments in
`src/config/church.ts` (SITE_URL doc) and the "dev.rol.church until launch" comment in deploy.yml.

### 2.4 DONE 2026-12-18: old addresses forward (src/pages/404.astro)

The CloudFront redirect sent `/calendar*`, `/giving*`, `/registrations*`, `/directory*` (and everything
else → `/home`) to Church Center; people and Google have those. The new site has `/events/`, `/groups/`,
`/give/` but **no** `/calendar`, `/giving`, `/registrations`, `/directory`, `/home`, and **no 404 page**
(GitHub's plain "404 File not found" would show). Add `src/pages/404.astro` (Base, `noindex`, branded
"Page not found" with Plan a Visit / Events / Give buttons) whose inline script forwards known prefixes:
```js
const MOVED = { '/calendar': '/events/', '/giving': '/give/', '/home': '/',
  '/registrations': CHURCH_CENTER_URL + '/registrations', '/directory': CHURCH_CENTER_URL + '/directory' };
const p = location.pathname.toLowerCase().replace(/\/+$/, '');
for (const [from, to] of Object.entries(MOVED)) if (p === from || p.startsWith(from + '/')) location.replace(to);
```
(GitHub Pages serves `404.html` for every missing path; pass `CHURCH_CENTER_URL` via `define:vars`.)
Optional: add `calendar: '/events/'`, `giving: '/give/'` to `SHORT_LINKS` for real 200 + share card.
Printed EDDM cards: none in `eddm/` prints a rol.church path; `rol.church/hope` is only an idea in
`eddm/2027-02-winter-blues/research/` (add it to `SHORT_LINKS` if that card prints it).

### 2.5 Links outside the repo

| Where | Today | At go |
|---|---|---|
| Church Center Events page, Print Calendar card (`design/church-center/pco/pages.js` `LINKS.printCalendar`, line 53; note in `graphics.json` and API.md) | `https://dev.rol.church/print/calendar/this_month/` | `https://rol.church/print/calendar/this_month/`, run the page script = **draft only; David publishes** |
| Pastor's monthly calendar text (phonelive/pco-calendar-all-day-check `config.rb` `website_url`) | dev.rol.church | check link **stays on dev** (dev-only `/check/` page); point the print-copy link at rol.church |
| ca.rol.church subscribe page (`infra/calendar-subscribe/`) | no link to the website, noindex | no change |
| Webhooks Lambda (`webhooks/`) | triggers `daily-sync.yml` in this repo; dev names are comments only | no change |
| `tools/visual-diff/tracking-audit.js` default base | dev | run it with `https://rol.church` after go |
| Google Business Profile website | (check) | `https://rol.church/` (David, by hand) |
| Facebook page, YouTube, Instagram "website" | (check; likely churchcenter) | `https://rol.church/` |
| Planning Center Accounts → organization website (used in PCO emails) | (check) | `https://rol.church/` |
| Clarity project URL / GA4 web stream URL | (check) | `https://rol.church` (labels only; data flows either way) |

### 2.6 Current DNS (Route 53 zone `Z09450921BDTVHGC7PXAE`, account 460698887884, 2026-12-18)

| Name | Type | Value | TTL | At go |
|---|---|---|---|---|
| rol.church | A, AAAA | ALIAS → d11x1260z41ms5.cloudfront.net (E3T0LOM52WUO80, function `rol-church-redirect`, HSTS 1 year) | alias (~60 s) | **→ GitHub IPs** |
| www.rol.church | CNAME | d11x1260z41ms5.cloudfront.net | 300 | **→ river-of-life-henry.github.io** |
| dev.rol.church | CNAME | river-of-life-henry.github.io | 300 | unchanged |
| rol.church | MX | 0 rol-church.mail.protection.outlook.com | 3600 | **don't touch** |
| rol.church | TXT | `v=spf1 include:spf.protection.outlook.com -all`, `apple-domain-verification=…` | 3600 | don't touch (add Google's value **into this same record set**, 5.1) |
| _dmarc, 3× SES `_domainkey`, autodiscover, enterpriseenrollment/registration, _twilio, _github-pages-challenge-… | | | | don't touch |
| ca, l (short.io), live, live-dev, *.projection, webhooks.api(.dev) ACM validations | | | | don't touch |
| rol.church | CAA | none | | none needed (Let's Encrypt allowed) |

TTLs are already short (alias ~60 s, www 300 s): **no TTL lowering the day before is needed.**

## 3. Pre-flight (day before or morning of)

```bash
cd ~/repos/River-of-Life-Henry/rol.church && git pull
export AWS_PROFILE=rol
# a) fixes 2.2 (+2.4) are on main and dev is hidden
curl -s https://dev.rol.church/robots.txt | head -4   # expect "Disallow: /"
curl -s https://dev.rol.church/ | grep -o '<meta name="robots"[^>]*>'                                       # expect noindex, nofollow
# b) both builds clean
SITE_URL=https://rol.church npm run build && node scripts/check-golive.mjs prod      # ✓ Ready for rol.church.
SITE_URL=https://dev.rol.church npm run build && node scripts/check-golive.mjs dev   # ✓ Ready for a hidden dev.rol.church.
# c) state matches this doc
gh api repos/River-of-Life-Henry/rol.church/pages --jq '{cname,https_enforced,build_type}'   # cname dev.rol.church
aws route53 list-resource-record-sets --hosted-zone-id Z09450921BDTVHGC7PXAE \
  --query "ResourceRecordSets[?Name=='rol.church.'||Name=='www.rol.church.']" --output table
gh run list --limit 3 --workflow daily-sync.yml   # no sync running (don't push while one runs)
```

**Create the dev repo + deploy key (any time before go; harmless):**
```bash
gh repo create River-of-Life-Henry/dev.rol.church --public \
  --description "Built test copy of rol.church (pushed by rol.church deploy.yml). Do not edit."
ssh-keygen -t ed25519 -N "" -C "rol.church deploy.yml" -f ~/devsite_key
gh repo deploy-key add ~/devsite_key.pub -R River-of-Life-Henry/dev.rol.church --allow-write -t "rol.church deploy.yml"
gh secret set DEV_SITE_DEPLOY_KEY -R River-of-Life-Henry/rol.church < ~/devsite_key
rm ~/devsite_key ~/devsite_key.pub
```

**When:** a weekday evening. Not Sunday 9 AM–1 PM or Wednesday 6–9 PM (people look up service times,
the live page and giving). rol.church sends HSTS (`max-age=31536000`), so between the DNS switch and
GitHub's certificate (usually 5–30 min, up to ~1 h) returning visitors get a hard certificate error
they can't click past. Budget 1 hour.

## 4. GO (in order)

```bash
cd ~/repos/River-of-Life-Henry/rol.church && export AWS_PROFILE=rol
```

**Step 1. Ship the go-day commit (2.3):** `SITE_URL: https://rol.church` + `build-dev` job, docs
updated. `npm run build`, commit, push, `gh run watch`. Then the first dev publish lands in
`dev.rol.church` repo's `gh-pages`:
```bash
gh api repos/River-of-Life-Henry/dev.rol.church/branches/gh-pages --jq .name    # gh-pages
gh api -X POST repos/River-of-Life-Henry/dev.rol.church/pages \
  -f 'source[branch]=gh-pages' -f 'source[path]=/'                               # turn Pages on (no domain yet)
```
(For a few minutes dev.rol.church serves the prod build: fine.)

**Step 2. Point this repo's Pages at rol.church** (frees dev.rol.church):
```bash
gh api -X PUT repos/River-of-Life-Henry/rol.church/pages -f cname=rol.church
```

**Step 3. Give dev.rol.church to the dev repo:**
```bash
gh api -X PUT repos/River-of-Life-Henry/dev.rol.church/pages -f cname=dev.rol.church
```

**Step 4. DNS (one atomic Route 53 batch):**
```bash
cat > /tmp/golive-dns.json <<'EOF'
{ "Comment": "rol.church → GitHub Pages (docs/go-live.md)", "Changes": [
  { "Action": "DELETE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "A",
    "AliasTarget": { "HostedZoneId": "Z2FDTNDATAQYW2", "DNSName": "d11x1260z41ms5.cloudfront.net.", "EvaluateTargetHealth": false } } },
  { "Action": "DELETE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "AAAA",
    "AliasTarget": { "HostedZoneId": "Z2FDTNDATAQYW2", "DNSName": "d11x1260z41ms5.cloudfront.net.", "EvaluateTargetHealth": false } } },
  { "Action": "CREATE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "A", "TTL": 300, "ResourceRecords": [
    {"Value": "185.199.108.153"}, {"Value": "185.199.109.153"}, {"Value": "185.199.110.153"}, {"Value": "185.199.111.153"} ] } },
  { "Action": "CREATE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "AAAA", "TTL": 300, "ResourceRecords": [
    {"Value": "2606:50c0:8000::153"}, {"Value": "2606:50c0:8001::153"}, {"Value": "2606:50c0:8002::153"}, {"Value": "2606:50c0:8003::153"} ] } },
  { "Action": "UPSERT", "ResourceRecordSet": { "Name": "www.rol.church.", "Type": "CNAME", "TTL": 300,
    "ResourceRecords": [ {"Value": "river-of-life-henry.github.io"} ] } }
] }
EOF
aws route53 change-resource-record-sets --hosted-zone-id Z09450921BDTVHGC7PXAE --change-batch file:///tmp/golive-dns.json
# wait for INSYNC (≈1 min)
aws route53 get-change --id <ChangeInfo.Id from above> --query ChangeInfo.Status
dig +short rol.church A @ns-391.awsdns-48.com      # 185.199.108-111.153
dig +short www.rol.church @ns-391.awsdns-48.com    # river-of-life-henry.github.io. …
dig +short rol.church MX                           # 0 rol-church.mail.protection.outlook.com. (unchanged)
```
Leave CloudFront E3T0LOM52WUO80, its function and ACM cert **as they are** (no traffic reaches them
now; they are the instant rollback for 2 weeks).

**Step 5. Certificate, then Enforce HTTPS:**
```bash
gh api repos/River-of-Life-Henry/rol.church/pages --jq '{cname,https_certificate,https_enforced}'
#   repeat every few minutes until https_certificate.state == "approved" and domains include rol.church + www.rol.church
#   stuck > 45 min ("new"/"authorization_pending" with DNS correct)? re-trigger:
#   gh api -X PUT repos/River-of-Life-Henry/rol.church/pages -F cname=null     # (clear)
#   gh api -X PUT repos/River-of-Life-Henry/rol.church/pages -f cname=rol.church
gh api -X PUT repos/River-of-Life-Henry/rol.church/pages -F https_enforced=true
gh api repos/River-of-Life-Henry/dev.rol.church/pages --jq '{cname,https_certificate}'   # then:
gh api -X PUT repos/River-of-Life-Henry/dev.rol.church/pages -F https_enforced=true
```
(The same can be seen in repo Settings → Pages: "DNS check successful", then tick "Enforce HTTPS".)

**Step 6. Church Center print card:** set `LINKS.printCalendar` in `design/church-center/pco/pages.js`
to `https://rol.church/print/calendar/this_month/` (+ the notes in API.md / graphics.json), run the
Events page script → **save draft**; David publishes.

## 5. Post-flight (all must pass)

```bash
curl -sI https://rol.church/ | grep -iE '^(HTTP|server|location)'           # HTTP/2 200, server: GitHub.com
curl -sI http://rol.church/ | grep -iE '^(HTTP|location)'                   # 301 → https://rol.church/
curl -sI https://www.rol.church/ | grep -iE '^(HTTP|location)'              # 301 → https://rol.church/
curl -sI http://www.rol.church/events/ | grep -iE '^(HTTP|location)'        # 301 → https://rol.church/events/ (maybe via http://rol.church)
for p in / /events/ /groups/ /give/ /next-steps/visit/ /visit/ /live/ /directions/ /about/pastor/ \
         /print/calendar/this_month/ /llms.txt /robots.txt /sitemap-index.xml /og-default.jpg; do
  printf '%-30s %s\n' $p "$(curl -s -o /dev/null -w '%{http_code}' https://rol.church$p)"; done   # all 200
curl -s -o /dev/null -w '%{http_code}\n' https://rol.church/content-check/   # 404
curl -s https://rol.church/robots.txt | tail -2                               # Sitemap: https://rol.church/sitemap-index.xml
curl -s https://rol.church/ | grep -oE '<link rel="canonical"[^>]*>|<meta name="robots"[^>]*>'  # rol.church, index
curl -s https://rol.church/ | grep -c 'dev.rol.church'                         # 0
curl -s https://rol.church/ | grep -c 'missing-content'                        # 0
curl -s https://rol.church/calendar | grep -c 'MOVED'                          # (if 2.4 shipped) the 404 page with the forwarder
echo | openssl s_client -connect rol.church:443 -servername rol.church 2>/dev/null | openssl x509 -noout -issuer -enddate -ext subjectAltName
# dev: alive, hidden, red helpers present
curl -s https://dev.rol.church/robots.txt | head -3                           # Disallow: /
curl -s https://dev.rol.church/ | grep -o '<meta name="robots"[^>]*>'         # noindex, nofollow
curl -s -o /dev/null -w '%{http_code}\n' https://dev.rol.church/content-check/   # 200
curl -s -o /dev/null -w '%{http_code}\n' "https://dev.rol.church/print/calendar/$(date -v+1m +%Y-%m)/check/"  # 200
# Pastor's monthly text still works (test mode texts David only)
gh workflow run run.yml -R phonelive/pco-calendar-all-day-check   # with FORCE_MONTHLY_NOTICE=1 if supported, else locally
node tools/visual-diff/tracking-audit.js https://rol.church
```
Then in a browser: home page has no red boxes; Bugsnag shows `production`; GA4 Realtime shows the visit
on hostname rol.church; Clarity live.

## 6. By hand (David), after post-flight

1. **Google Search Console:** Add property → **Domain** → `rol.church`. Google shows a
   `google-site-verification=…` TXT. Add it **to the existing apex TXT record set** (Route 53 holds one
   TXT set per name: edit it and add a line; never replace it, or SPF breaks and church email bounces):
   ```bash
   aws route53 change-resource-record-sets --hosted-zone-id Z09450921BDTVHGC7PXAE --change-batch '{"Changes":[{"Action":"UPSERT","ResourceRecordSet":{"Name":"rol.church.","Type":"TXT","TTL":3600,"ResourceRecords":[{"Value":"\"v=spf1 include:spf.protection.outlook.com -all\""},{"Value":"\"apple-domain-verification=mDaRqIyKeSkwmA1c\""},{"Value":"\"google-site-verification=PASTE\""}]}}]}'
   ```
   Verify → Sitemaps → submit `https://rol.church/sitemap-index.xml` → URL Inspection → Request indexing
   for `/`, `/next-steps/visit/`, `/events/`, `/about/pastor/`, `/give/`. If dev pages were indexed (search
   `site:dev.rol.church`), Removals → New request → "Remove all URLs with this prefix"
   `https://dev.rol.church/` (works in the Domain property, which covers dev).
2. **Bing Webmaster Tools:** Add site → Import from Google Search Console → submit the sitemap.
3. **Google Business Profile:** Website = `https://rol.church/` (and Bing Places / Apple Business Connect).
4. **Facebook, YouTube, Instagram, Planning Center (Accounts → organization website):** `https://rol.church/`.
   Facebook Sharing Debugger: scrape `https://rol.church/` and `/next-steps/visit/` (old cache = Church Center).
5. **Church Center:** publish the Events draft (Print Calendar card → rol.church).
6. Rich Results Test on `/`, an `/events/<slug>/`, `/about/pastor/`; PageSpeed `/`, `/events/`.

## 7. Rollback (back to the Church Center redirect, ~5 minutes)

CloudFront still has `rol.church`/`www` as aliases, the valid ACM cert (expires 2027-06-16, renewal
eligible) and the 301 function, so only DNS has to move back:
```bash
export AWS_PROFILE=rol
cat > /tmp/rollback-dns.json <<'EOF'
{ "Comment": "rollback: rol.church → CloudFront 301 to Church Center", "Changes": [
  { "Action": "DELETE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "A", "TTL": 300, "ResourceRecords": [
    {"Value": "185.199.108.153"}, {"Value": "185.199.109.153"}, {"Value": "185.199.110.153"}, {"Value": "185.199.111.153"} ] } },
  { "Action": "DELETE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "AAAA", "TTL": 300, "ResourceRecords": [
    {"Value": "2606:50c0:8000::153"}, {"Value": "2606:50c0:8001::153"}, {"Value": "2606:50c0:8002::153"}, {"Value": "2606:50c0:8003::153"} ] } },
  { "Action": "CREATE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "A",
    "AliasTarget": { "HostedZoneId": "Z2FDTNDATAQYW2", "DNSName": "d11x1260z41ms5.cloudfront.net.", "EvaluateTargetHealth": false } } },
  { "Action": "CREATE", "ResourceRecordSet": { "Name": "rol.church.", "Type": "AAAA",
    "AliasTarget": { "HostedZoneId": "Z2FDTNDATAQYW2", "DNSName": "d11x1260z41ms5.cloudfront.net.", "EvaluateTargetHealth": false } } },
  { "Action": "UPSERT", "ResourceRecordSet": { "Name": "www.rol.church.", "Type": "CNAME", "TTL": 300,
    "ResourceRecords": [ {"Value": "d11x1260z41ms5.cloudfront.net"} ] } }
] }
EOF
aws route53 change-resource-record-sets --hosted-zone-id Z09450921BDTVHGC7PXAE --change-batch file:///tmp/rollback-dns.json
curl -sI https://rol.church/give | grep -i location     # https://rolhenry.churchcenter.com/giving
```
To also put the Astro site back on dev in this repo: `gh api -X PUT repos/River-of-Life-Henry/dev.rol.church/pages -F cname=null`
then `gh api -X PUT repos/River-of-Life-Henry/rol.church/pages -f cname=dev.rol.church`, and revert the
go-day commit (`git revert <sha>`, push). Revert the Church Center draft if it was published.

## 8. Cleanup (2+ weeks after a stable launch)

- Disable, then delete, CloudFront `E3T0LOM52WUO80`; delete function `rol-church-redirect`, ACM cert
  `d48c0b95-…`, its validation CNAMEs (`_546dac6a….rol.church`, `_071f494e….www.rol.church`), the S3 bucket
  `rol.church` (us-east-2), and the stale `_9d1e45cb….dev.rol.church` validation CNAME (from the expired cert).
- Delete `public/CNAME` / root `CNAME` (ignored by Actions-based Pages; misleading).
- Update `CLAUDE.md` (status banner, Live/Dev URLs), `infra/CLAUDE.md` (architecture, rollback),
  `docs/architecture.md`, `docs/research/seo.md` + `social-sharing.md` launch checklists, `README.md`,
  design/church-center/API.md ("never link to rol.church" note).
