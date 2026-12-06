/**
 * Live stream schedule (browser-side) — single source for "are we live?".
 *
 * "Live" is the service schedule, not the stream's real status (no polling):
 * Sunday 9:55 AM–12:30 PM and Wednesday 6:55–8:00 PM, Central time.
 *
 * Used by the header's live dot, the /live page (countdown + player) and the
 * site-wide "We're live" popup (LivePopup.astro).
 */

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
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' }));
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

export function isDuringService(now: Date = getChicagoTime()): boolean {
  return currentService(now) !== null;
}

/** Stable id for the current service, e.g. "Sun Dec 06 2026 9:55", or null. */
export function currentServiceKey(now: Date = getChicagoTime()): string | null {
  const s = currentService(now);
  return s ? `${now.toDateString()} ${s.startHour}:${String(s.startMinute).padStart(2, '0')}` : null;
}
