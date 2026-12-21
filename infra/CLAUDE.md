# rol.church Domain → Planning Center Redirect (AI Context & Learnings)

**Superseded 2026-12-18:** rol.church now serves the Astro site from S3 through this same
distribution (function `rol-church-site`; see **[`site/README.md`](site/README.md)**). The redirect
below (Nov–Dec 2026) is history; its function `rol-church-redirect` is detached but kept, so
re-attaching it is an instant fallback to Church Center.

## Architecture

```
Browser ──https──> rol.church / www.rol.church
                   Route 53 (zone Z09450921BDTVHGC7PXAE):
                     rol.church = A/AAAA ALIAS, www.rol.church = CNAME (see gotcha 5)
                     └─> CloudFront E3T0LOM52WUO80 (d11x1260z41ms5.cloudfront.net)
                          ├─ ACM cert (us-east-1): rol.church + www.rol.church
                          │    arn:aws:acm:us-east-1:460698887884:certificate/d48c0b95-a427-4984-8895-bdbeb36b62c4
                          ├─ Viewer protocol: redirect-to-https (http → https on same host)
                          └─ CloudFront Function `rol-church-redirect` (viewer-request)
                               → 301 Location: https://rolhenry.churchcenter.com/<mapped path>
                          (origin S3 bucket `rol.church`, us-east-2, is never reached;
                           its index.html holds a JS redirect as a last-resort fallback)
```

- **AWS account:** `460698887884` — use `AWS_PROFILE=rol`.
- **Function source:** [`rol-church-redirect.js`](./rol-church-redirect.js) (cloudfront-js-2.0).
- **Path mapping:** `/events*`, `/calendar*` → `/calendar`; `/groups*` → `/groups`;
  `/give*`, `/giving*` → `/giving`; `/registrations*`, `/directory*` → same; everything else → `/home`.

## Why this design (research summary)

- **Planning Center cannot host a custom domain.** Church Center and Publishing sites always
  live on `*.churchcenter.com`; only the subdomain (`rolhenry`) can be changed, on any plan
  (planningcenter.com/publishing, help.planningcenter.com "Set up Church Center and Publishing").
  So there are no PCO DNS records to add — the only option is to redirect our domain.
- **A real 301 beats the old JS redirect** (`window.location.replace` in S3 `index.html`):
  works without JavaScript, passes SEO signals to Church Center, is cacheable, and lets
  old deep links (`/events/...`, `/give`) land on the right Church Center page.
- **CloudFront Function vs S3 `RedirectAllRequestsTo`:** the function needs no bucket logic,
  allows path mapping, runs at the edge, and costs fractions of a cent at church traffic.

## Incident: "Not secure" / expired certificate (fixed 2026-11-30)

- **Symptom:** browsers showed an HTTPS warning on rol.church; `curl` said
  `certificate has expired`.
- **Root cause:** the old ACM cert (`846fc48b-…`) covered `rol.church`, `*.rol.church`
  **and `*.dev.rol.church`**. `dev.rol.church` is a CNAME to `river-of-life-henry.github.io`.
  CAA checks follow CNAMEs (RFC 8659), and `github.io`'s CAA records allow only
  Let's Encrypt / DigiCert / Sectigo — **not Amazon**. ACM renewal therefore failed with
  `RenewalStatusReason: CAA_ERROR`, and the cert expired on 2026-11-11.
- **Fix:** issued a new DNS-validated ACM cert for only `rol.church` + `www.rol.church`,
  swapped it onto the distribution, added `www` alias + Route 53 records, and attached the
  301 function.

## Lessons / Gotchas

1. **Never put a name that CNAMEs to a third party (GitHub Pages, Netlify, Vercel, etc.)
   into an ACM certificate.** The CAA of the CNAME target applies, and renewal will silently
   fail ~60 days before expiry. Keep ACM certs scoped to names that AWS actually serves.
2. **You can't add a CAA record "next to" a CNAME** — the only fix is dropping the SAN.
3. **Watch ACM renewal status**, not just expiry: `aws acm describe-certificate … --query
   Certificate.RenewalSummary`. ACM emails the account root address about failures.
4. ACM reuses the same validation CNAME for a domain across certs in an account
   (`_546dac6a….rol.church` was already present, so the apex validated instantly).
5. **`www` uses a CNAME, not an ALIAS.** A new A/AAAA ALIAS for `www.rol.church` →
   the distribution kept returning NXDOMAIN from all four Route 53 nameservers for 10+ minutes
   (even though the identical apex ALIAS works and the change was INSYNC). Replacing it with
   `CNAME www.rol.church → d11x1260z41ms5.cloudfront.net` worked immediately. Also, a local
   resolver may cache an earlier NXDOMAIN (SOA negative TTL is 86400s here) — test with
   DNS over HTTPS (`curl "https://dns.google/resolve?name=www.rol.church&type=A"`) or `curl --resolve`.
   **2026-12-21: the ALIAS was probably never the problem.** David's network answers all port-53 queries from its own
   cache, even `dig @<Route 53 nameserver>` (the reply has the `ra` flag, which Route 53 never sets, and its SOA TTL counts down), so a new name looks NXDOMAIN there
   for up to ~15 minutes while the rest of the world resolves it. Don't trust `dig` from here for new records.
6. CloudFront Functions must be **published** (LIVE stage) before associating; test first
   with `aws cloudfront test-function --stage DEVELOPMENT`.

## Common operations

```bash
export AWS_PROFILE=rol

# Change redirect target / path mapping
#   1. edit infra/rol-church-redirect.js
ETAG=$(aws cloudfront describe-function --name rol-church-redirect --query ETag --output text)
ETAG=$(aws cloudfront update-function --name rol-church-redirect --if-match $ETAG \
  --function-config Comment="301 rol.church to Church Center",Runtime=cloudfront-js-2.0 \
  --function-code fileb://infra/rol-church-redirect.js --query ETag --output text)
aws cloudfront publish-function --name rol-church-redirect --if-match $ETAG
# (live within a few minutes; no distribution update needed)

# Verify
curl -sI https://rol.church/give | grep -i location
curl -sI https://www.rol.church/ | grep -i location

# Check certificate health
aws acm describe-certificate --region us-east-1 \
  --certificate-arn arn:aws:acm:us-east-1:460698887884:certificate/d48c0b95-a427-4984-8895-bdbeb36b62c4 \
  --query 'Certificate.[Status,NotAfter,RenewalSummary]'
```

## Rollback to the Astro site

Detach the function (set `DefaultCacheBehavior.FunctionAssociations.Quantity` to 0) and
point the distribution origin back at a host serving the built site — or re-enable the
GitHub Actions triggers and move DNS for `rol.church` to GitHub Pages
(note: GitHub Pages issues its own Let's Encrypt cert; don't put those names in ACM).

## ca.rol.church: calendar subscribe page (2026-12-10)

Church Center can't link to `webcal:`, the only kind of link an iPhone subscribes through. So the
Church Center cards **and** every website Add to Calendar / Subscribe button (one link, no menu) link to **https://ca.rol.church**,
one small page that opens Planning Center's own feed. Both sites behave the same:

| Link | iPhone / iPad | Android | Computer |
|---|---|---|---|
| `/` (iPhone, iPad or Mac) | Opens Apple's "Add Subscription Calendar" | Google steps | Buttons, Apple first |
| `/?google` | Steps (Google adds calendars only from a computer) | Steps | Goes straight to Google Calendar |
| `/?copy` (Other apps) | Copy button first | Copy button first | Copy button first |

Outlook links go straight to Outlook. Reload or Back never re-opens the prompt.

- **Code:** `infra/calendar-subscribe/` (`page.html` + `deploy.py`). The feed comes from `FEED_PATH`
  in `src/utils/calendar.ts`; **if the feed is recreated, redeploy this page too.**
- **Deploy:** `AWS_PROFILE=rol python3 infra/calendar-subscribe/deploy.py` (`--build` = build only).
  It is not deployed by GitHub Actions.
- **AWS:** CloudFormation stack `rol-calendar-subscribe` (us-east-1): ACM cert, CloudFront Function
  that returns the whole page (10 KB limit), distribution, A/AAAA records. The origin is never reached.
- Delete the stack to remove it, after pointing the Church Center card elsewhere.

## Other records in the zone (don't break these)

Email is Microsoft 365 (MX, autodiscover, SPF, enterpriseenrollment/registration), SES DKIM,
Twilio + Apple verification TXT, `l.rol.church` → short.io, `live.rol.church` /
`live-dev.rol.church` → separate CloudFront, and `*.projection.rol.church` (separate app,
separate certs).
