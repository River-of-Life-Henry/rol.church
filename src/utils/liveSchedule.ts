/**
 * Live stream status (browser-side) — single source for "are we live?".
 *
 * "Live" = the service schedule (Sunday 9:55 AM–12:30 PM and Wednesday
 * 6:55–8:00 PM, Central) OR the Cloudflare live input actually streaming.
 * The second part makes one-off streams (a funeral, a special service, a
 * Christmas program) show up everywhere without a rebuild: the browser asks
 * Cloudflare's public lifecycle endpoint
 *   https://customer-<code>.cloudflarestream.com/<live input>/lifecycle
 *   → {"isInput":true,"live":true|false,"videoUID":…}   (CORS *, free)
 * once per page load and every 60 s while the tab is visible, cached for
 * 45 s across pages (sessionStorage). If the check fails, the schedule alone
 * decides, as before.
 *
 * Used by the header's live dot, the /live page (countdown + player) and the
 * site-wide "We're live" popup (LivePopup.astro). Listeners can also react
 * at once to `window` event 'rol:live-change' (detail: { live: boolean }).
 * Server side, webhooks/ also hears Cloudflare's live start/stop
 * notifications; stopping re-syncs the "latest service" recording.
 */

import { TIME_ZONE } from './dates';

/** Cloudflare Stream account and the church's live input (also used by live.astro) */
export const STREAM = {
  customerCode: 'ysn6m98an1n31qj6',
  liveInputId: '7b2cc63f97205c30dfa1b6c1ed7c8a93',
} as const;

const LIFECYCLE_URL = `https://customer-${STREAM.customerCode}.cloudflarestream.com/${STREAM.liveInputId}/lifecycle`;
const CACHE_KEY = 'rol-stream-live';
const CACHE_MS = 45_000;

let streamLive = false;
let streamVideo: string | null = null;

/** Whether the live input is streaming right now (last known; see refreshStreamStatus). */
export function isStreamLive(): boolean {
  return streamLive;
}

function setStream(live: boolean, video: string | null) {
  const changed = live !== streamLive;
  streamLive = live;
  streamVideo = video;
  if (changed && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rol:live-change', { detail: { live: isDuringService() } }));
  }
}

/** Ask Cloudflare whether the live input is streaming (cached 45 s). */
export async function refreshStreamStatus(): Promise<boolean> {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.at < CACHE_MS) {
      setStream(cached.live, cached.video);
      return streamLive;
    }
    const res = await fetch(LIFECYCLE_URL, { cache: 'no-store' });
    if (!res.ok) return streamLive;
    const data = await res.json();
    const live = data?.live === true;
    const video = typeof data?.videoUID === 'string' ? data.videoUID : null;
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), live, video }));
    setStream(live, video);
  } catch {
    // Offline or blocked: keep the last known state (the schedule still works)
  }
  return streamLive;
}

let watching = false;
/** Start checking the stream (once per page; safe to call from every component). */
export function watchStream(): void {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  refreshStreamStatus();
  setInterval(() => { if (document.visibilityState === 'visible') refreshStreamStatus(); }, 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshStreamStatus();
  });
}

export interface ServiceWindow {
  /** 0 = Sunday … 6 = Saturday */
  day: number;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}

export const SERVICES: ServiceWindow[] = [
  { day: 0, startHour: 9, startMinute: 55, endHour: 12, endMinute: 30 }, // Sunday
  { day: 3, startHour: 18, startMinute: 55, endHour: 20, endMinute: 0 }, // Wednesday
];

/** The current wall-clock time in Chicago, as a local Date (for getDay/getHours). */
export function getChicagoTime(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: TIME_ZONE }));
}

/** The service window we're in right now, or null. */
export function currentService(now: Date = getChicagoTime()): ServiceWindow | null {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return (
    SERVICES.find(s => {
      if (s.day !== now.getDay()) return false;
      return minutes >= s.startHour * 60 + s.startMinute && minutes <= s.endHour * 60 + s.endMinute;
    }) || null
  );
}

/** Live now: a scheduled service OR the stream actually on air. */
export function isDuringService(now: Date = getChicagoTime()): boolean {
  return currentService(now) !== null || streamLive;
}

/** Stable id for the current service, e.g. "Sun Dec 06 2026 9:55", or null. */
export function currentServiceKey(now: Date = getChicagoTime()): string | null {
  const s = currentService(now);
  if (s) return `${now.toDateString()} ${s.startHour}:${String(s.startMinute).padStart(2, '0')}`;
  // A one-off stream outside the schedule: one key per broadcast
  return streamLive ? `stream ${streamVideo || now.toDateString()}` : null;
}
