/**
 * Analytics and error monitoring: the ONE place tools are listed.
 *
 * Add a tool: add an entry here and an adapter in src/utils/analytics.ts
 * (ADAPTERS). Remove or pause one: set `enabled: false`. Nothing else in the
 * site names a tool; components only call track() / trackConversion().
 *
 * Who can see each tool's data, and how to query it: docs/analytics.md.
 */

export const ANALYTICS = {
  /** Google Analytics 4 (property 514380110) */
  ga4: { enabled: true, id: 'G-1MTDYTX4L7' },
  /** Microsoft Clarity: heatmaps and session recordings */
  clarity: { enabled: true, id: 'uby5dkdz7o' },
  /** Meta (Facebook) Pixel: ad audiences and conversions */
  metaPixel: { enabled: true, id: '1073250371492877' },
} as const;

/** Bugsnag: JavaScript errors (not analytics; loaded the same late way) */
export const ERROR_MONITORING = {
  enabled: true,
  apiKey: 'd40fd193e2e3a965cee32be1243fcee3',
  script: 'https://d2wy8f7a9ursnm.cloudfront.net/v8/bugsnag.min.js',
  /** Hostname that counts as production; anything else is "development" */
  productionHost: 'rol.church',
} as const;

/**
 * Hosts that never send analytics (the dev server, `astro preview` and the
 * screenshot tools would otherwise count as visits). Add `?analytics=on` to a
 * URL to test tracking there anyway (remembered for the browser tab).
 */
export const ANALYTICS_OFF_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/**
 * When the tools' scripts download: after the page has finished loading and
 * the browser is idle (at most this many ms after `load`). Events that happen
 * earlier are queued and sent once they arrive, so nothing is lost, but the
 * ~350 KB of tracker code no longer competes with the page's first load on a
 * phone.
 */
export const ANALYTICS_LOAD_IDLE_TIMEOUT_MS = 1500;
