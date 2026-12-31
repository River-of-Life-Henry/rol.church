# Link previews and social sharing

Researched and built 2026-12-06. What a rol.church link shows when it's shared
on Facebook, Messenger, Instagram DMs, X, LinkedIn, iMessage, WhatsApp, Slack,
Discord, Telegram, Signal and Google, and the icons people see when they save
the site. Sources at the bottom ([O] official, [3P] third party).

## How it works here

| Piece | Where |
|---|---|
| A branded 1200×630 card for every page, group and featured event | `src/utils/shareCards.ts` (registry), `src/utils/shareCardImage.ts` (satori → resvg → sharp JPEG), `src/pages/og/[card].jpg.ts` (build-time endpoint) |
| The tags, once for every page | `src/layouts/Base.astro` |
| The site's address (canonical, og:url, images, sitemap, robots, llms.txt) | `SITE_URL` env (`deploy.yml`), `src/config/church.ts` |
| Icons + manifest | `scripts/make-icons.py` → `public/favicon.ico`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-mask.png`, `site.webmanifest` |
| Checks | `scripts/check-seo.mjs` (every page: one of each tag, og:url = canonical, card exists ≤ 300 KB, alt, `summary_large_image`, no `twitter:url`) |

**Cards:** pages use their header photo and a Dancing Script kicker; groups
their first group photo and meeting time; featured events their date, time and
place on a photo of the event's group (never a Planning Center image, so builds
never call Planning Center). The file name has a hash of the content
(`/og/events-christmas-program-87a1bb23.jpg`): change a title, time or photo
and the URL changes, so Facebook/LinkedIn/X fetch the new picture instead of
their cached one. Design changes: bump `SHARE_CARD_VERSION`.

**No slogan on social:** never "Where life begins" on a card or graphic (David, 2026-12-31).

**Add a page:** add it to `PAGE_CARDS` in `shareCards.ts` (title, kicker,
lines, photo). Without an entry a page gets the home card.

## Tags (what and why)

| Tag | Why |
|---|---|
| `og:type website` | Only standard type that fits pages and events (there is no `og:type=event`) [O ogp.me] |
| `og:site_name`, `og:locale en_US` | Site name line; locale |
| `og:url` = canonical | Facebook groups shares by `og:url` [O Meta] |
| `og:title` = bare page title | The site name shows on its own line; Apple and Meta advise not repeating the brand [O Apple TT205] |
| `og:description` | Same as the meta description (≤160, essentials in the first ~80 for WhatsApp) |
| `og:image` + `:type :width :height :alt` | Width/height let Facebook show it on the first share [O Meta]; alt for screen readers |
| `twitter:card summary_large_image` | The only tag X has no OG fallback for; title/description/image fall back to OG but are set anyway |
| `twitter:image:alt` | ≤420 chars |
| `twitter:label1/data1`, `label2/data2` | Slack shows them as "When / Where" fields on event links |
| `theme-color #1a3a4a` | Browser bar on phones; Discord's embed accent color [O Discord] |
| `robots … max-image-preview:large` | Lets Google show large images (Discover) [O Google] |
| No `fb:app_id` | Only for Facebook Insights; the Sharing Debugger warning is harmless [3P Yoast] |
| No `twitter:site` | The church has no X account; never use a placeholder |
| No `twitter:url` | Not a real card tag |
| No oEmbed | WordPress only embeds allow-listed sites; a pasted rol.church link stays a link. Not worth an embed endpoint now [O WordPress] |

## Image rules

1200×630 JPEG (1.91:1), 60–120 KB (WhatsApp fails above ~300 KB [O/3P]; build
fails above 300). No WebP for `og:image` (LinkedIn). Text inside the left
560px and the middle of the height: survives X's 2:1 crop and square crops.

## Testing (on the live site)

1. Facebook Sharing Debugger (developers.facebook.com/tools/debug): Scrape Again.
2. LinkedIn Post Inspector (linkedin.com/post-inspector).
3. X: paste into a draft post (no validator anymore).
4. iMessage, WhatsApp, Slack, Discord, Telegram: send the link to yourself;
   add `?v=2` to dodge a cached preview (Telegram: @WebpageBot).
5. Google Rich Results Test for an event page.
6. Chrome DevTools → Application → Manifest; maskable.app for `icon-mask.png`.

## Launch checklist

When rol.church goes live: set `SITE_URL: https://rol.church` in
`.github/workflows/deploy.yml`, 301 `dev.rol.church` → `rol.church`, then
re-scrape the home page and a few key pages in the Facebook debugger and
LinkedIn inspector.

## Sources

[O] https://ogp.me/ · https://developers.facebook.com/docs/sharing/webmasters/ ·
https://developers.facebook.com/docs/sharing/webmasters/images ·
https://developers.facebook.com/docs/sharing/best-practices/ ·
https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/ ·
https://developer.x.com/cards/markup · https://www.linkedin.com/help/linkedin/answer/46687 ·
https://developer.apple.com/videos/play/tech-talks/205/ ·
https://docs.slack.dev/messaging/unfurling-links-in-messages/ ·
https://docs.discord.com/developers/link-previews/overview ·
https://developer.wordpress.org/advanced-administration/wordpress/oembed/ ·
https://developers.google.com/search/docs/appearance/google-images ·
https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color ·
https://github.com/vercel/satori.
[3P] https://yoast.com/help/fb-app-id-warnings/ ·
https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs ·
https://discourse.webflow.com/t/never-use-webp-images-in-the-webflow-open-graph/232412.
