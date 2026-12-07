/**
 * /robots.txt, generated so its sitemap address and blocked paths come from
 * the central config: SITE_URL and INTERNAL_PATHS (src/config/church.ts).
 * All crawlers welcome, including AI search and assistant bots and every
 * link-preview bot (facebookexternalhit, Twitterbot, LinkedInBot, Slackbot,
 * Discordbot, WhatsApp, TelegramBot), except the internal files.
 * scripts/check-seo.mjs fails the build if an internal path isn't disallowed.
 */
import type { APIRoute } from 'astro';
import { SITE_URL, INTERNAL_PATHS } from '../config/church';

export const GET: APIRoute = () => new Response(
  [
    '# River of Life. All crawlers welcome, including AI search and assistant bots,',
    '# except the internal pages below (admin list of Planning Center fixes, internal slide deck).',
    'User-agent: *',
    'Allow: /',
    ...INTERNAL_PATHS.map(p => `Disallow: ${p}`),
    '',
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
    '',
  ].join('\n'),
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
