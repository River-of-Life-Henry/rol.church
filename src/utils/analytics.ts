/**
 * Analytics (browser-side): the one way the site reports anything.
 *
 *   import { track, trackConversion } from '../utils/analytics';
 *   track('add_to_calendar', { event_category: 'events', event_label: name });
 *   trackConversion('lead', { event_label: 'Plan Your Visit', form_type: 'visit' });
 *
 * Each tool is an ADAPTER below; which tools run is src/config/analytics.ts.
 * startAnalytics() (called once by components/layout/Analytics.astro):
 *   1. installs each tool's tiny command queue right away (no network), so
 *      track() works from the first moment and nothing is dropped;
 *   2. downloads the tools' scripts once the page has loaded and the browser
 *      is idle (they then send the queued events).
 *
 * Every interaction (clicks, hovers, scroll, sections, timers, ...) is
 * reported by src/utils/interactions.ts through track(). Event catalog:
 * docs/analytics.md.
 *
 * Debugging: add ?analytics=debug to any URL (remembered for the tab): every
 * event is logged to the console, and GA4 shows it live in DebugView
 * (Admin → DebugView). ?analytics=on turns tracking on for localhost.
 */

import { ANALYTICS, ANALYTICS_LOAD_IDLE_TIMEOUT_MS, ANALYTICS_OFF_HOSTS } from '../config/analytics';
import { whenIdleAfterLoad, loadScript } from './idle';

export type TrackParams = Record<string, unknown>;

/** Business outcomes each tool has its own standard event for */
export type Conversion = 'lead' | 'contact';

interface Adapter {
  /** Event names this tool skips (config skipEvents) */
  skip: ReadonlySet<string>;
  /** Set up the tool's command queue and page view (no network) */
  init(): void;
  /** URL of the tool's script, downloaded once the page is idle */
  script(): string;
  /** A custom event */
  event(name: string, params: TrackParams): void;
  /** A business outcome, in the tool's own vocabulary */
  conversion(kind: Conversion, params: TrackParams): void;
}

// globalThis, not window: safe to import from server-rendered code too
const w = globalThis as any;

const ADAPTERS: Record<keyof typeof ANALYTICS, Omit<Adapter, 'skip'>> = {
  ga4: {
    init() {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() { w.dataLayer.push(arguments); };
      w.gtag('js', new Date());
      w.gtag('config', ANALYTICS.ga4.id, debug ? { debug_mode: true } : {});
    },
    script: () => `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS.ga4.id}`,
    event: (name, params) => w.gtag('event', name, params),
    conversion(kind, params) {
      // GA4 recommended event names
      w.gtag('event', kind === 'lead' ? 'generate_lead' : 'contact', params);
    },
  },

  clarity: {
    init() {
      w.clarity = w.clarity || function clarity() { (w.clarity.q = w.clarity.q || []).push(arguments); };
      w.clarity('set', 'mask', false);
    },
    script: () => `https://www.clarity.ms/tag/${ANALYTICS.clarity.id}`,
    event(name, params) {
      // A Clarity "event" (filterable) plus a tag holding its main detail
      w.clarity('event', name);
      w.clarity('set', name, String(params.event_label ?? params.method ?? params.event_category ?? name));
    },
    conversion(kind, params) {
      w.clarity('event', kind);
      w.clarity('set', kind, String(params.event_label ?? kind));
      w.clarity('upgrade', kind); // always keep the recording of a conversion
    },
  },

  metaPixel: {
    init() {
      if (w.fbq) return;
      const fbq: any = function fbq() {
        fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
      };
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.queue = [];
      w.fbq = w._fbq = fbq;
      fbq('init', ANALYTICS.metaPixel.id);
      fbq('track', 'PageView');
    },
    script: () => 'https://connect.facebook.net/en_US/fbevents.js',
    event: (name, params) => w.fbq('trackCustom', name, params),
    conversion(kind, params) {
      // Meta standard events
      w.fbq('track', kind === 'lead' ? 'Lead' : 'Contact', {
        content_name: params.event_label,
        content_category: params.form_type ?? params.event_category,
      });
    },
  },
};

let active: Adapter[] = [];
let debug = false;

/** The ?analytics= switch (on | debug | off), remembered for the tab */
function mode(): string | null {
  const q = new URLSearchParams(location.search).get('analytics');
  if (q) sessionStorage.setItem('analytics', q);
  return q ?? sessionStorage.getItem('analytics');
}

/** Is tracking switched off on this host (dev server, local preview)? */
function offHere(m: string | null): boolean {
  if (m === 'off') return true;
  if (m === 'on' || m === 'debug') return false;
  return ANALYTICS_OFF_HOSTS.includes(location.hostname);
}

/**
 * Parameters every tool accepts: strings trimmed to 100 characters (GA4's
 * limit), names to 40, empty values dropped.
 */
function clean(params: TrackParams): TrackParams {
  const out: TrackParams = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    out[k.slice(0, 40)] = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 100) : v;
  }
  return out;
}

/** Start every enabled tool (once per page). */
export function startAnalytics(): void {
  if (w.__analyticsStarted) return;
  w.__analyticsStarted = true;
  const m = mode();
  if (offHere(m)) return;
  debug = m === 'debug';

  active = (Object.keys(ANALYTICS) as (keyof typeof ANALYTICS)[])
    .filter((key) => ANALYTICS[key].enabled)
    .map((key) => Object.assign(ADAPTERS[key], { skip: new Set<string>(ANALYTICS[key].skipEvents) }));
  each((a) => a.init());
  whenIdleAfterLoad(() => each((a) => loadScript(a.script())), ANALYTICS_LOAD_IDLE_TIMEOUT_MS);
}

/** One failing tool must never stop the others (or the page). */
function each(fn: (a: Adapter) => void, event?: string): void {
  active.forEach((a) => {
    if (event && a.skip.has(event)) return;
    try { fn(a); } catch { /* analytics must never break the site */ }
  });
}

/** Report an event to every active tool. */
export function track(name: string, params: TrackParams = {}): void {
  startAnalytics(); // no-op once started; covers a component's script running first
  const p = clean(params);
  if (debug) console.debug('[track]', name, p);
  each((a) => a.event(name, p), name);
}

/** Report a business outcome in each tool's own conversion vocabulary. */
export function trackConversion(kind: Conversion, params: TrackParams = {}): void {
  startAnalytics();
  const p = clean(params);
  if (debug) console.debug('[conversion]', kind, p);
  each((a) => a.conversion(kind, p), `conversion_${kind}`);
}
