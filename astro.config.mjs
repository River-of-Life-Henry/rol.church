// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://rol.church',
  integrations: [
    sitemap({
      // /chillicothe stays live but unlisted for now (not in the menu or sitemap)
      filter: (page) => !page.includes('/chillicothe'),
    }),
  ],
});
