// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { UNLISTED_PAGES } from './src/config/church.ts';

// https://astro.build/config
export default defineConfig({
  // The public address (SITE_URL in deploy.yml; see src/config/church.ts)
  site: (process.env.SITE_URL || 'https://rol.church').replace(/\/$/, ''),
  integrations: [
    sitemap({
      // Unlisted pages (config/church.ts UNLISTED_PAGES: /chillicothe, internal groups)
      // stay live by direct link but are left out of the sitemap
      // (exact path match: /visit/ is a short link, /next-steps/visit/ is listed)
      filter: (page) => !UNLISTED_PAGES.includes(new URL(page).pathname),
    }),
  ],
});
