// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { UNLISTED_PAGES, IS_DEV_SITE, CONTENT_CHECK_PATHS, INTERNAL_PATHS } from './src/config/church.ts';
import { UNLISTED_GROUPS } from './src/utils/groups.ts';
import { rm, readdir, readFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import path from 'path';

/**
 * Production (any SITE_URL but dev.rol.church): remove the dev-only content
 * check pages and fail the build if any red missing-content helper, its text
 * or a link to the admin list is left anywhere in dist/ (David, 2026-12-14:
 * "not just hidden, but nowhere to be found").
 */
const stripDevHelpers = {
  name: 'strip-dev-helpers',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (IS_DEV_SITE) return;
      const root = fileURLToPath(dir);
      for (const p of CONTENT_CHECK_PATHS) await rm(path.join(root, p), { recursive: true, force: true });
      const traces = /missing-content|content-check|Update it in Planning Center/;
      const found = [];
      const walk = async (d) => {
        for (const e of await readdir(d, { withFileTypes: true })) {
          const f = path.join(d, e.name);
          if (e.isDirectory()) await walk(f);
          else if (/\.(html|css|js|txt|xml|json)$/.test(e.name) && traces.test(await readFile(f, 'utf8'))) found.push(path.relative(root, f));
        }
      };
      await walk(root);
      if (found.length) throw new Error(`Dev-only content helpers left in a production build: ${found.join(', ')}`);
    },
  },
};

// https://astro.build/config
export default defineConfig({
  // The public address (SITE_URL in deploy.yml; see src/config/church.ts)
  site: (process.env.SITE_URL || 'https://rol.church').replace(/\/$/, ''),
  integrations: [
    stripDevHelpers,
    sitemap({
      // Unlisted pages (config/church.ts UNLISTED_PAGES, utils/groups.ts UNLISTED_GROUPS)
      // stay live by direct link but are left out of the sitemap
      // (exact path match: /visit/ is a short link, /next-steps/visit/ is listed).
      // Internal folders (INTERNAL_PATHS ending in "/", e.g. /print/) are left out whole.
      filter: (page) => {
        const path = new URL(page).pathname;
        return !UNLISTED_PAGES.includes(path) && !UNLISTED_GROUPS.some(slug => path === `/groups/${slug}/`) && !INTERNAL_PATHS.some(p => p.endsWith('/') && path.startsWith(p));
      },
    }),
  ],
});
