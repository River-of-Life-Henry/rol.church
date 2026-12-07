/**
 * Event Filtering Utilities
 *
 * Shared utilities for filtering events by date/time.
 * All filtering uses Central Time (America/Chicago).
 */

export interface Event {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  allDay?: boolean;
  tags?: string[];
  featured?: boolean;
  imageUrl?: string;
  registrationUrl?: string;
}

/**
 * Get the effective end time for an event.
 * Uses endsAt if available, otherwise falls back to startsAt.
 * For all-day events without an end time, uses end of day (11:59 PM Central).
 */
export function getEventEndTime(event: Event): Date {
  if (event.endsAt) {
    return new Date(event.endsAt);
  }

  // Fall back to start time if no end time
  const startDate = new Date(event.startsAt);

  // For all-day events, use end of day
  if (event.allDay) {
    // Set to 11:59:59 PM on the same day
    startDate.setHours(23, 59, 59, 999);
  }

  return startDate;
}

/**
 * Check if an event has ended (based on end time in Central Time).
 */
export function hasEventEnded(event: Event, now: Date = new Date()): boolean {
  const endTime = getEventEndTime(event);
  return endTime < now;
}

/**
 * Filter out events that have already ended.
 * Events are considered ended when their endsAt time has passed.
 */
export function filterPastEvents(events: Event[], now: Date = new Date()): Event[] {
  return events.filter(event => !hasEventEnded(event, now));
}

/**
 * Words that keep an event off the website entirely (name, location or tag,
 * case-insensitive); such events stay in Planning Center and the calendar feed.
 * Empty for now. History: 'chillicothe' was here 2026-12-06 and was removed
 * the next day at David's request, so Chillicothe events (e.g. Chillicothe
 * Life Group) are listed like any other event. Add a word to hide events again.
 */
export const OFF_SITE_WORDS: string[] = [];

/** Whether an event may appear anywhere on the website (lists, detail pages, hello bar). */
export function isListedOnWebsite(event: Pick<Event, 'name'> & { location?: string | null; tags?: string[] }): boolean {
  const text = [event.name, event.location || '', ...(event.tags || [])].join(' ').toLowerCase();
  return !OFF_SITE_WORDS.some(word => text.includes(word));
}

/**
 * Filter events for the main events page.
 * - Regular events: within 6 weeks
 * - Featured events: within 12 weeks
 * - Excludes events that have ended
 */
export function filterEventsForDisplay(events: Event[], now: Date = new Date()): Event[] {
  const sixWeeksFromNow = new Date(now.getTime() + (6 * 7 * 24 * 60 * 60 * 1000));
  const twelveWeeksFromNow = new Date(now.getTime() + (12 * 7 * 24 * 60 * 60 * 1000));

  return events.filter(event => {
    if (!isListedOnWebsite(event)) return false;

    // Filter out ended events
    if (hasEventEnded(event, now)) return false;

    const eventDate = new Date(event.startsAt);

    // Featured events can be up to 12 weeks out
    if (event.featured) return eventDate <= twelveWeeksFromNow;

    // Regular events only within 6 weeks
    return eventDate <= sixWeeksFromNow;
  });
}

/** How far back "Past Events" goes (scripts/sync_events.rb PAST_DAYS syncs the same window) */
export const PAST_EVENTS_DAYS = 90;

/** Not ended yet (featured detail pages and share cards exist only for these) */
export function isUpcoming(event: Event, now: Date = new Date()): boolean {
  return !hasEventEnded(event, now);
}

/**
 * Events that have ended within the last PAST_EVENTS_DAYS days, newest first
 * ("Past Events" under the upcoming ones on /events and group pages: shows a
 * busy church with something for everyone).
 */
export function filterRecentPastEvents(events: Event[], now: Date = new Date(), days: number = PAST_EVENTS_DAYS): Event[] {
  const since = now.getTime() - days * 24 * 60 * 60 * 1000;
  return events
    .filter(e => isListedOnWebsite(e) && hasEventEnded(e, now) && new Date(e.startsAt).getTime() >= since)
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
}

/**
 * Group events by month for display.
 */
export function groupEventsByMonth(events: Event[]): Record<string, Event[]> {
  const grouped: Record<string, Event[]> = {};

  events.forEach(event => {
    const date = new Date(event.startsAt);
    const monthKey = date.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Chicago'
    });

    if (!grouped[monthKey]) {
      grouped[monthKey] = [];
    }
    grouped[monthKey].push(event);
  });

  return grouped;
}
