/**
 * Dates and times, always in the church's time zone (Central, America/Chicago),
 * whatever the build machine's or visitor's time zone. Every page, card, share
 * image and check formats dates through here, so they all read the same.
 *
 *   chicago(iso, { month: 'short', day: 'numeric' })  // "Dec 14"
 *   chicagoDay(iso)                                    // "2026-12-14" (for keys, anchors, all-day dates)
 *   eventDate(iso)                                     // "Sunday, December 14"
 *   eventDate(iso, { year: true })                     // "Sunday, December 14, 2026"
 *   eventTime(iso, allDay)                             // "6:30 PM", or "TBD" for an all-day event
 *
 * Safe in browser scripts too (EventList's "Today" badges).
 */

export const TIME_ZONE = 'America/Chicago';

/** Any date/time format, in Central time */
export function chicago(date: string | number | Date, opts: Intl.DateTimeFormatOptions): string {
  return new Date(date).toLocaleString('en-US', { timeZone: TIME_ZONE, ...opts });
}

/** The Central calendar day, "yyyy-mm-dd" */
export function chicagoDay(date: string | number | Date): string {
  return new Date(date).toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}

/** "Sunday, December 14" (with `year`: ", 2026") */
export function eventDate(date: string | number | Date, { year = false } = {}): string {
  return chicago(date, { weekday: 'long', month: 'long', day: 'numeric', ...(year ? { year: 'numeric' } : {}) });
}

/**
 * An event's start time, "6:30 PM". All-day events show "TBD": in Planning
 * Center "all day" means nobody set a time (the daily calendar check flags them).
 */
export function eventTime(startsAt: string, allDay = false): string {
  return allDay ? 'TBD' : chicago(startsAt, { hour: 'numeric', minute: '2-digit' });
}
