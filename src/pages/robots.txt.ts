/**
 * /robots.txt, generated so its sitemap address and blocked paths come from
 * the central config: SITE_URL and INTERNAL_PATHS (src/config/church.ts).
 * Production: all crawlers welcome, including AI search and assistant bots and every
 * link-preview bot (facebookexternalhit, Twitterbot, LinkedInBot, Slackbot,
 * Discordbot, WhatsApp, TelegramBot), except the internal files.
 * The dev site (IS_DEV_SITE) blocks every crawler.
 * scripts/check-seo.mjs fails the build if an internal path isn't disallowed.
 */
import type { APIRoute } from 'astro';
import { SITE_URL, INTERNAL_PATHS, IS_DEV_SITE, CONTENT_CHECK_PATHS } from '../config/church';

export const GET: APIRoute = () => new Response(
  IS_DEV_SITE ? [
    // dev.rol.church is the test copy of https://rol.church: hidden from search engines and AI
    // (docs/go-live.md 2.2). User-agent * covers GPTBot, ClaudeBot, Google-Extended, PerplexityBot, CCBot...
    '# dev.rol.church is the test copy of https://rol.church: not for search engines or AI.',
    'User-agent: *',
    'Disallow: /',
    ...[...CONTENT_CHECK_PATHS, ...INTERNAL_PATHS].map(p => `Disallow: ${p}`),
    '',
  ].join('\n') : [
    '# River of Life. All crawlers welcome, including AI search and assistant bots,',
    '# except the internal pages below.',
    'User-agent: *',
    'Allow: /',
    // the content check pages exist on the dev site only
    ...[...(IS_DEV_SITE ? CONTENT_CHECK_PATHS : []), ...INTERNAL_PATHS].map(p => `Disallow: ${p}`),
    '',
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
    '',
  ].join('\n'),
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
