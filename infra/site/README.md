# Website hosting: rol.church and dev.rol.church (AWS S3 + CloudFront)

Live since **2026-12-18**. GitHub Pages is **off** for this repo. Both sites are built by
`.github/workflows/deploy.yml` and uploaded by `scripts/deploy-s3.sh`.

| | rol.church (prod) | dev.rol.church (test copy) |
|---|---|---|
| Deployed by | **pushing a git tag** (any name, e.g. `v1.0.1`) | every **push to `main`** |
| Code | the tag | `main` |
| Synced data (`src/data`, `public/hero`, `public/team`, `public/groups`, `src/pages/live.astro`) | always the latest from `main` | `main` |
| `SITE_URL` | `https://rol.church` | `https://dev.rol.church` (red helpers, `/content-check/`, `/print/calendar/<m>/check/`, `noindex`, robots.txt open so crawlers can see it) |
| Build check | `check-golive.mjs prod` | `check-golive.mjs dev` |
| S3 website bucket (us-east-2) | `rol.church` | `dev.rol.church` |
| CloudFront | `E3T0LOM52WUO80` (d11x1260z41ms5.cloudfront.net) | `E2IL3PK4E8RZKA` (d3qzhqzxdlyikz.cloudfront.net) |
| Names | rol.church, www.rol.church (→ 301 to rol.church) | dev.rol.church |
| ACM cert (us-east-1) | `d48c0b95-…` rol.church + www | `5c109ae0-…` dev.rol.church |
| Route 53 | A/AAAA alias + www CNAME → CloudFront | A/AAAA alias → CloudFront |

**Rebuilds without a tag:** `daily-sync.yml` runs `gh workflow run deploy.yml -f target=both` after new
Planning Center / Facebook / video data lands, and a schedule rebuilds both on the 1st (print-calendar
month roll-over). Prod then rebuilds the **newest tag** plus the new data, so events stay current but
code changes only reach rol.church when you tag. By hand: Actions → Deploy site → Run workflow
(target both / dev / prod).

**Release to prod:**
```bash
git tag -a v1.0.1 -m "what changed" && git push origin v1.0.1   # then: gh run watch
```
**Roll back prod:** re-run the prod job of an older tag's run (Actions → Deploy site → that run →
Re-run), or `git tag -a v1.0.2 <old-sha> -m rollback && git push origin v1.0.2`.

## Both distributions

- Origin: the bucket's **S3 website endpoint** (http-only), which serves `folder/index.html` for
  `/folder/`, 302s `/folder` → `/folder/`, and returns `404.html` (status 404) for missing paths
  (the 404 page forwards old addresses like `/calendar`, `/giving`; `src/pages/404.astro`).
  Buckets allow public `s3:GetObject` only (website endpoints require it); writes need IAM.
- Viewer-request function **`rol-church-site`** (`infra/site/site-fn.js`): `www.rol.church` → 301
  `https://rol.church` + same path and query; everything else passes through.
  (The old `rol-church-redirect` function, which sent everything to Church Center, is detached but kept.)
- Response headers policy **`rol-church-site-headers`** (`cb979c1b-…`): HSTS 1 year (no subdomains,
  no preload), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  and CORS `Access-Control-Allow-Origin: *` (as GitHub Pages sent; Church Center uploads fetch
  `/preview/cc-upload/...` from the page, and fail without it).
  dev uses its own copy, **`rol-church-dev-headers`**: the same plus `X-Robots-Tag: noindex, nofollow`.
  dev's robots.txt must not block anything: a blocked crawler never sees the noindex, and dev showed
  up in search results that way (fixed 2026-12-21). Never attach the dev policy to rol.church.
- Cache policy CachingOptimized; `deploy-s3.sh` sets `max-age=300` on pages and `immutable` on
  `_astro/*`, then invalidates `/*`.
- **US visitors only** (David, 2026-12-18): geo restriction allow-list `US`; everyone else gets a
  CloudFront 403. Price class 100. To open it up: Restrictions → Geographic → None.
- HTTP/2 + HTTP/3, IPv6, redirect HTTP → HTTPS.

## Logging (David: "detailed logging for all this")

All in the private, encrypted bucket **`rol-church-logs`** (us-east-1), kept 400 days (lifecycle):
- `cloudfront/prod/`, `cloudfront/dev/`: CloudFront standard access logs (every request: time, IP,
  country edge, path, status, bytes, referrer, user agent, cookies, cache result, TLS, timing).
  Arrive within ~5–60 minutes as `.gz` files.
- `cloudtrail/`: trail **`rol-church-audit`**, all regions, management events + log-file
  validation (every AWS change: who, what, when).
- CloudFront **additional metrics** on both distributions (CloudWatch: 4xx/5xx by code, cache hit
  rate, origin latency) — small monthly CloudWatch charge.
- S3 server access logs are not on (they need a log bucket in us-east-2; CloudFront logs already
  record every visitor request, and CloudTrail records the deploys' bucket changes at the API level).

```bash
export AWS_PROFILE=rol
aws s3 ls s3://rol-church-logs/cloudfront/prod/ | tail
aws s3 cp s3://rol-church-logs/cloudfront/prod/<file>.gz - | gunzip | head
aws cloudtrail lookup-events --region us-east-1 --max-results 20
```

## Gotchas
- A name in an ACM cert must point at AWS (not a CNAME to github.io etc.), or renewal fails with
  `CAA_ERROR` (infra/CLAUDE.md, Nov 2026 incident). dev.rol.church's CNAME to GitHub was removed
  before its cert was requested.
- `paths-ignore` (webhooks/, eddm/) applies to branch pushes only; tags always deploy.
- Don't push to main while `daily-sync.yml` is running (it rebases its data commit).

## Old domain: riveroflifeupc.church → rol.church (2026-12-21)

rol.church is the primary address (David); the old domain only forwards.

- CloudFront `E36X9P1Z31Y566` (riveroflifeupc.church + www), function `rol-church-old-domain` (`old-domain-fn.js`): one-hop 301 to
  `https://rol.church` + same path and query, from http and https. It replaced an S3 page that sent people to Church Center with JavaScript.
  Logs: `rol-church-logs/cloudfront/old-domain/`.
- DNS zone `Z094400329JJVX7DS7UC9`: www CNAME, the google-site-verification TXT (next to SPF and Apple) and the
  verify.bing.com CNAME were added. **Keep them, and keep the redirect running** (Google: at least a year; best forever).
  MX/SPF (Microsoft 365) untouched.
- Google Search Console: domain property verified; **Change of Address** to rol.church started 2026-12-21 (lasts 180 days).
  Bing Webmaster Tools: verified, home page submitted (Bing has no move tool; it follows the 301).

