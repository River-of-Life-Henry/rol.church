/**
 * /robots.txt, generated so its sitemap address and blocked paths come from
 * the central config: SITE_URL and INTERNAL_PATHS (src/config/church.ts).
 * Production: all crawlers welcome, including AI search and assistant bots and every
 * link-preview bot (facebookexternalhit, Twitterbot, LinkedInBot, Slackbot,
 * Discordbot, WhatsApp, TelegramBot), except the internal files.
 * The dev site (IS_DEV_SITE) blocks nothing on purpose: a crawler that can't open a page never
 * sees its noindex, so the address can still be listed. Dev is kept out of search by noindex on
 * every page plus the X-Robots-Tag header (infra/site/README.md).
 * scripts/check-seo.mjs fails the build if an internal path isn't disallowed.
 */
import type { APIRoute } from 'astro';
import { SITE_URL, INTERNAL_PATHS, IS_DEV_SITE } from '../config/church';

export const GET: APIRoute = () => new Response(
  IS_DEV_SITE ? [
    '# dev.rol.church is the test copy of https://rol.church: every page is noindex.',
    '# Crawling is allowed so crawlers can see that.',
    'User-agent: *',
    'Allow: /',
    '',
  ].join('\n') : [
    '# River of Life. All crawlers welcome, including AI search and assistant bots,',
    '# except the internal pages below.',
    'User-agent: *',
    'Allow: /',
    ...INTERNAL_PATHS.map(p => `Disallow: ${p}`),
    '',
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
    '',
  ].join('\n'),
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
