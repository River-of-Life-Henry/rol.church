/**
 * Analytics (browser-side) — the one way the site reports an event.
 * Sends to Google Analytics 4, Microsoft Clarity (as a custom tag) and the
 * Meta Pixel, whichever are loaded (Analytics.astro).
 *
 *   import { track } from '../utils/analytics';
 *   track('add_to_calendar', { event_category: 'events', event_label: name });
 */

export type TrackParams = Record<string, any>;

export function track(name: string, params: TrackParams = {}): void {
  const w = window as any;
  if (typeof w.gtag === 'function') w.gtag('event', name, params);
  if (typeof w.clarity === 'function') {
    w.clarity('set', name, String(params.event_label ?? params.method ?? params.event_category ?? name));
  }
  if (typeof w.fbq === 'function') w.fbq('trackCustom', name, params);
}
