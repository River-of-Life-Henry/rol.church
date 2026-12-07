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
  ga4: { enabled: true, id: 'G-1MTDYTX4L7', skipEvents: [] },
  /** Microsoft Clarity: heatmaps and session recordings */
  clarity: { enabled: true, id: 'uby5dkdz7o', skipEvents: [] },
  /**
   * Meta (Facebook) Pixel: ad audiences and conversions. Gets clicks, page
   * views, conversions and real engagement (scroll, time, page summary), not
   * the high-volume impression/hover detail: Meta is for audiences and ads,
   * and Google Analytics + Clarity keep that detail.
   */
  metaPixel: {
    enabled: true,
    id: '1073250371492877',
    skipEvents: ['ui_hover', 'cta_view', 'section_view', 'ui_toggle', 'copy_text'],
  },
} as const satisfies Record<string, { enabled: boolean; id: string; skipEvents: readonly string[] }>;

/*
 * `skipEvents`: event names one tool should NOT receive (every tool gets
 * every event by default). The event catalog is docs/analytics.md.
 */

/**
 * What the interaction tracker (src/utils/interactions.ts) reports, and when.
 * Every number here is a trade-off between detail and noise.
 */
export const INTERACTIONS = {
  /** scroll_depth fires once at each of these % of the page */
  scrollMarks: [25, 50, 75, 90, 100],
  /** time_on_page fires at these seconds of VISIBLE time (a background tab doesn't count) */
  timeMarks: [10, 30, 60, 120, 300, 600],
  /** ui_hover: the pointer must rest this long on an element (mouse only, never touch) */
  hoverDwellMs: 600,
  /** ui_hover: at most this many per page */
  hoverMaxPerPage: 25,
  /** section_view: a section counts as seen at this share of it on screen... */
  sectionVisibleRatio: 0.4,
  /** ...for this long */
  sectionVisibleMs: 1000,
  /** cta_view: at most this many button impressions per page */
  ctaViewMaxPerPage: 30,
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
