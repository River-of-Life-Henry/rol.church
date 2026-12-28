# SEO and AI search (GEO): research, what's done, what's next

Researched and implemented 2026-12-06. Sources at the bottom (official docs
marked; vendor posts marked as opinion).

## What actually matters (2025–2026)

- **No special "AI" files or markup are needed.** Google's AI features
  (AI Overviews, AI Mode) and the other answer engines (ChatGPT search,
  Perplexity, Claude, Copilot) cite pages that are crawlable, indexable and
  state clear facts. Our job: accurate, consistent facts on indexable pages,
  plus an accurate Google Business Profile.
- **Structured data** helps engines understand entities: WebSite +
  Organization + Church (place of worship) linked by `@id`, Event for real
  one-off events, ProfilePage/Person for the pastor, VideoObject for recordings.
  FAQ rich results are gone (Google stopped showing them in May 2026); FAQPage
  markup is still clean Q&A for machines. Don't mark weekly services as Events;
  don't add self-serving review markup.
- **llms.txt** is a proposal; Google says Search doesn't use it and most files
  get no requests. Cheap to keep accurate, not worth more.
- **robots.txt:** allow everything. Blocking OAI-SearchBot, Claude-SearchBot or
  PerplexityBot removes us from those answers; GPTBot/ClaudeBot/CCBot/
  Google-Extended/Applebot-Extended are training controls only.
  Google-Extended does **not** control AI Overviews (that's the Search Console
  "Search generative AI" setting; leave it on Include).
- **Local:** consistent name/address/phone everywhere, Google Business Profile
  (category "Pentecostal church", hours, photos, posts, review replies), Bing
  Places, Apple Business Connect.
- **Consistency matters to AI:** conflicting facts (times, names) lower an
  engine's confidence. Central config keeps the site consistent.

## Done (Dec 2026)

| Area | Change | Where |
|---|---|---|
| Structured data | Site-wide `@graph`: WebSite, Organization (logo, contact, address, sameAs, employee → pastor), Church (address, geo, map, opening hours from `SERVICE_TIMES`) | `utils/seo.ts` `siteGraph()`, `Base.astro` |
| | Pastor page ProfilePage + Person (`@id` referenced by the Organization) | `pages/about/pastor.astro` |
| | Event: date-only start/end for all-day events, own image only (no generic fallback), slashed URL, organizer/location by `@id`, removed `performer` and the retired attendance-mode property | `pages/events/[slug].astro` |
| | Live: VideoObject for the latest recorded service | `pages/live.astro` |
| | Visitor FAQ (FAQPage) generated from central facts | `config/faq.ts` |
| Share previews | Real 1200×630 default image (`/og-default.jpg`, a 2026 photo by the River of Life sign) with width/height/alt; pages pass their own hero photo (`<Base image=…>`) | `Base.astro`, pages |
| Crawling | robots.txt points at `sitemap-index.xml` (was a 404); sitemap excludes unlisted pages (`UNLISTED_PAGES`: /chillicothe, internal groups); internal groups are `noindex`; internal deck `presentation.html` is `noindex` | `public/robots.txt`, `astro.config.mjs`, `config/church.ts` |
| Links | Every internal link uses the canonical trailing-slash URL (no 301 hop) | site-wide |
| llms.txt | Generated at build from `config/church.ts`, `config/faq.ts`, groups | `pages/llms.txt.ts` |
| Meta | New titles/descriptions per page (≤160 chars, location in each); group/event descriptions trimmed at a word boundary (`metaDescription()`), never mid-word | pages, `utils/seo.ts` |
| Head | Removed `maximum-scale=1` (blocked zoom), `meta keywords`, duplicate `meta title`/`googlebot`, and a preload of an image no page used | `Base.astro` |
| Performance | Directions building photo 3.5 MB → 184 KB JPG / 121 KB WebP with dimensions | `public/building.*`, `Photo` |
| Accessibility | "We're live!" popup title is no longer an `<h2>` ahead of each page's `<h1>`; first home slide has alt text | `LivePopup`, `HeroSlider` |
| Chillicothe | Only on /chillicothe: not in the menu, sitemap, llms.txt, events | see conventions |
| Guardrails | `npm run build` fails on: missing share/schema images, pages without exactly one h1/title/description/canonical/og:image, descriptions >160 chars, duplicate titles/descriptions, invalid JSON-LD, "Chillicothe" outside its page, "Apostolic" anywhere | `scripts/check-assets.mjs`, `scripts/check-seo.mjs` |

## Needs a decision or facts from the church

1. **Affiliation: done.** River of Life is a UPCI church: footer, schema
   `memberOf`, FAQ and llms.txt say so (`CHURCH.fellowship`).
2. **What We Believe page: decided against** (Dec 2026). The church prefers
   people contact them with questions. Evidence for revisiting it is in
   [conversion.md](conversion.md).
3. **Directions page content:** only ~30 words. Add honest "coming from
   Lacon / Peoria / Princeton / Wyoming" directions with drive times the church
   confirms, parking/entrance/accessibility notes. One page, no per-town
   doorway pages.
4. **Fact conflicts:** youth time settled as Wednesdays 7:15–8:15 PM
   (`YOUTH_TIME`); the Youth group's Planning Center schedule/description still
   says 7:15–8 PM and should be updated there;
   "Christian Education" vs "Sunday School" naming. Pick one and update
   `SERVICE_TIMES` / Planning Center.
5. **Pastor bio facts** (pastor since, background) for the pastor page.
6. **/chillicothe: hidden from search** (`noindex`, Dec 2026); still live by direct link.
7. **Planning Center event hygiene** (the daily calendar alert flags these):
   real start times instead of all-day, a description and a header image on
   featured events.

## Search engine registration (done 2026-12-18, at launch)

- **Google Search Console:** Domain property `sc-domain:rol.church` (account david@phonelive.io),
  verified by the `google-site-verification=…` value in the apex TXT set in Route 53 (kept alongside
  SPF and Apple; never replace that set, add to it). Sitemap `https://rol.church/sitemap-index.xml`
  submitted; key pages sent to "Request indexing". The Domain property also covers dev.rol.church.
- **Bing Webmaster Tools:** site `https://rol.church/` (Microsoft account david.plappert@rol.church),
  verified by the Route 53 CNAME `e46aec8a1a455f8ba1b3ab0f92618058.rol.church → verify.bing.com` (keep it);
  sitemap submitted. Bing's index also feeds Yahoo, DuckDuckGo, Copilot and ChatGPT search.
- **Rich Results Test (/):** 2 Local business + 1 Organization item valid; one optional note (the
  Organization's PO Box address has no `streetAddress`). Schema Markup Validator: 0 errors, 0 warnings.
- **IndexNow:** key `5a7eb0ce647893a17022d838ae7ba25b`, served from
  `public/5a7eb0ce647893a17022d838ae7ba25b.txt` → https://rol.church/5a7eb0ce647893a17022d838ae7ba25b.txt
  (the file must contain exactly the key; don't delete or rename it). `scripts/indexnow.mjs` POSTs
  every sitemap URL to `https://api.indexnow.org/indexnow`; `deploy.yml` runs it after each prod
  deploy (non-fatal). By hand: `node scripts/indexnow.mjs https://rol.church/events/`.

## Next (off-site, at launch when rol.church stops redirecting)

- Set `SITE_URL: https://rol.church` in `.github/workflows/deploy.yml` (canonical, share tags,
  sitemap, robots.txt all follow; see [social-sharing.md](social-sharing.md)).
- Point `rol.church` (apex) at this site, `www` → 301 to apex, HTTPS enforced;
  301 `dev.rol.church` to `rol.church`.
- Google Search Console (Domain property): submit
  `https://rol.church/sitemap-index.xml`, URL-inspect key pages, keep
  "Search generative AI" on Include, watch the AI performance report.
- Bing Webmaster Tools: import from Search Console, submit the sitemap, AI
  Performance report; add IndexNow (key file in `public/`, POST changed URLs
  after each deploy).
- Google Business Profile: website `https://rol.church/`, category
  "Pentecostal church", hours matching the site, weekly photos/posts, reply to
  every review. Same name/address/phone on Bing Places, Apple Business Connect,
  Facebook, YouTube, Church Center (and any fellowship directory).
- Verify: Rich Results Test (/, an event page, /about/pastor/), Schema Markup
  Validator, Facebook Sharing Debugger (share image), PageSpeed Insights
  (/, /directions/, /events/).
- Ask ChatGPT (search), Perplexity, Gemini, Claude and Copilot "Pentecostal
  church in Henry IL service times" and check the answer cites rol.church with
  correct facts.

## Avoid

Town doorway pages; Chillicothe outside /chillicothe; self-serving
review/rating markup; Event markup for weekly services; blocking AI search
bots; `nosnippet`; fake `lastmod`; keyword-stuffed titles; expecting FAQ/HowTo
rich results; treating llms.txt as a ranking lever.

## Sources

Official: [OpenAI bots](https://developers.openai.com/api/docs/bots) ·
[Anthropic crawlers](https://support.claude.com/en/articles/8896518) ·
[Perplexity bots](https://docs.perplexity.ai/guides/bots) ·
[Google-Extended](https://developers.google.com/crawling/docs/google-extended) ·
[Google gen-AI controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) ·
[Search Console generative-AI setting](https://support.google.com/webmasters/answer/16908024) ·
[Google AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) ·
[Succeeding in AI search (2025)](https://developers.google.com/search/blog/2025/05/succeeding-in-ai-search) ·
[Applebot](https://support.apple.com/en-us/119829) · [CCBot](https://commoncrawl.org/ccbot) ·
[llms.txt proposal](https://llmstxt.org) ·
[FAQ/HowTo changes](https://developers.google.com/search/blog/2023/08/howto-faq-changes) ·
[Event](https://developers.google.com/search/docs/appearance/structured-data/event) ·
[Organization](https://developers.google.com/search/docs/appearance/structured-data/organization) ·
[Local business](https://developers.google.com/search/docs/appearance/structured-data/local-business) ·
[ProfilePage](https://developers.google.com/search/docs/appearance/structured-data/profile-page) ·
[Video](https://developers.google.com/search/docs/appearance/structured-data/video) ·
[schema.org Church](https://schema.org/Church) ·
[Local ranking](https://support.google.com/business/answer/7091) ·
[Sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) ·
[IndexNow](https://www.indexnow.org/faq) ·
[Core Web Vitals](https://web.dev/articles/vitals) · [Open Graph](https://ogp.me/) ·
[Title links](https://developers.google.com/search/docs/appearance/title-link) ·
[Snippets](https://developers.google.com/search/docs/appearance/snippet) ·
[GEO paper (KDD 2024)](https://arxiv.org/abs/2311.09735).
Opinion/vendor: [Search Engine Roundtable on llms.txt](https://www.seroundtable.com/google-llms-txt-39607.html) ·
[Ahrefs llms.txt study](https://ahrefs.com/blog/llmstxt-study/) ·
[Ahrefs AI citations vs rankings](https://ahrefs.com/blog/search-rankings-ai-citations) ·
[Whitespark local ranking factors](https://whitespark.ca/local-search-ranking-factors/).

## Search Console emails, December 2026

- **Events: missing "offers" and "performer"** (Dec 20, from /events/christmas-program/). Fixed in v1.0.3: `utils/eventSchema.ts` is the
  only place Event markup is built; rules at the top of the file, enforced by `check-seo.mjs` (EVENT RULES). Rich Results Test: valid, no
  warnings. Events hosted elsewhere may still show "missing performer/organizer/offers": those are left out because we don't know them.
  An event's price comes from its Registrations signup (`registrationPrice`); the CI key can't read Registrations, so it is usually unknown.
- **"Page with redirect" / "Excluded by noindex"** (Dec 20): expected (www/http addresses; short links, print calendars, unlisted groups).
- **Wrong icon in Google results** (the Planning Center house): cached from when both domains went to Church Center. Our icons are correct;
  Google fetched them again on Dec 21 and a home page re-crawl was requested. It can take days to weeks.

## Listings that point to us (2026-12-21)

| Listing | Website | State |
|---|---|---|
| YouTube @rol-henry | rol.church (the only link) | done |
| Facebook rolhenry | rol.church (was riveroflifeupc.church) | done |
| Google Business Profile "River of Life - Henry" | rol.church (was empty) | saved, Google reviews edits |
| Bing Places (david.plappert@rol.church work account) | rol.church | Google import done 2026-12-21: new listing "Pending publish" (7–12 days). Don't edit or click Verify again until it publishes; then remove the old "Needs verification" duplicate and the PhoneLive entry that came along (ask David first). Edit in Google, it syncs weekly |
| The Church Map, Christianity.com, Churches List | rol.church requested | corrections sent 2026-12-21 from info@rol.church, waiting on them |
| MapQuest (2 old listings) | rol.church requested | request sent 2026-12-21; not filed until someone clicks the link emailed to info@rol.church. Its data comes from Foursquare and Data Axle |
| Data Axle | none | still "Henry Apostolic Tabernacle"; feeds other sites. Claiming calls the church phone, so ask by email: contentfeedback@data-axle.com |
| City of Henry, DisciplePair | rol.church requested | forms filled in 2026-12-21; David passes the human check and submits |
| UPCI locator, Join My Church | none | email drafts in David's rol.church Outlook. Leave the 248 number where it already is (David); anything we add uses (309) 364-3165 |
| Yelp `henry-apostolic-tabernacle-henry`, Yellow Pages | old name / unclaimed | need David's login |
| Apple Maps (Apple Business, David's **Smart Talk, LLC** organization, which already owns the rol.church domain there) | rol.church | submitted 2026-12-21, in review (up to 5 days): name, phone, hours, About, Church + Pentecostal Church, Good to Know, logo, cover. Images: `design/listings/`. Apple bans added text, graphics and borders on covers and wants rights from every person and brand shown. Actions (Plan a Visit, Request Prayer, Watch Live) and phone unlock after approval |
| ChatGPT Business Hub | none shown | name, address, phone right; claim stuck: it refuses the church's phone number and offers no other method |

Also old: FaithStreet, Yahoo Local, Braanches, Henry News Republican (old service times). `river-of-life.org` is not ours.

**dev.rol.church in search (2026-12-21):** robots.txt blocked crawlers from seeing its noindex. Fixed (`infra/site/README.md`), and a six-month Google removal was requested in Search Console for `https://dev.rol.church/` only.

