/**
 * Event structured data (schema.org Event) for /events/<slug>/ pages, following
 * Google's Event rules (developers.google.com/search/docs/appearance/structured-data/event).
 * Only true facts go in (a wrong price or place is worse for search than a
 * missing "recommended" field):
 *
 *   location   known places only. No location in Planning Center → no Event markup
 *              (location is required, and it must never default to our address)
 *   offers     our own events are free unless their signup has a price. Events
 *              hosted elsewhere (conventions, rallies) get a price only when the
 *              signup charges one; otherwise the cost is unknown, so it is left out
 *   performer  River of Life, for events at the church. Left out for events
 *              hosted elsewhere (we don't know who is on their platform)
 *   organizer  the same: we organize what happens at the church
 *
 * Checked at build by scripts/check-seo.mjs (EVENT RULES).
 */
import { CHURCH } from '../config/church';
import { chicagoDay } from './dates';
import type { Event } from './eventFilters';
import { resolveEventLocation, postalAddress } from './locations';
import { absoluteUrl, ids } from './seo';

export type SchemaEvent = Event & {
  /** Lowest price of the event's signup in dollars (0 = the signup is free), null = unknown */
  registrationPrice?: number | null;
  /** When the event was added in Planning Center: open to the public since */
  createdAt?: string | null;
};

/** What we can honestly say about the cost: a price in dollars, or null when we don't know. */
export function eventPrice(event: SchemaEvent): number | null {
  const atChurch = !!resolveEventLocation(event.location)?.campus;
  const price = event.registrationPrice ?? null;
  if (event.registrationUrl) return price !== null && (atChurch || price > 0) ? price : null;
  return atChurch ? 0 : null;
}

/** The Event JSON-LD, or undefined when the event has no known location. */
export function eventSchema(event: SchemaEvent, description: string) {
  const loc = resolveEventLocation(event.location);
  if (!loc) return undefined;
  const { campus } = loc;
  const url = absoluteUrl(`/events/${event.slug}/`);
  const price = eventPrice(event);
  const host = { '@type': 'Organization', '@id': ids.organization, name: CHURCH.name, url: absoluteUrl('/') };

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.name,
    description,
    url,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    // All-day events: date-only start/end (Chicago), not midnight-to-23:59 times
    startDate: event.allDay ? chicagoDay(event.startsAt) : event.startsAt,
    endDate: event.allDay ? chicagoDay(event.endsAt || event.startsAt) : event.endsAt,
    // Only the event's own image (never the generic fallback photo)
    image: event.imageUrl ? [event.imageUrl] : undefined,
    location: campus
      ? { '@type': 'Place', '@id': ids.church, name: campus.label, address: postalAddress(campus) }
      : { '@type': 'Place', name: loc.name, address: loc.address || loc.name },
    organizer: campus ? host : undefined,
    performer: campus ? { '@type': 'PerformingGroup', name: CHURCH.name, url: absoluteUrl('/') } : undefined,
    offers: price === null ? undefined : {
      '@type': 'Offer',
      url: event.registrationUrl || url,
      price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      validFrom: event.createdAt || undefined,
    },
    isAccessibleForFree: price === null ? undefined : price === 0,
  };
}
