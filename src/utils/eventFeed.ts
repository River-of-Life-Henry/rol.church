/**
 * Event feeds: the events a list shows, ready for EventCard.
 *
 * The one place that reads events.json for a list, picks the window, keeps a
 * group's events and attaches each event's group(s) (`displayGroups`). Upcoming
 * (EventsFeed) and past (PastEvents) both come from here, so the two lists
 * always agree on which events belong to a group and how groups show.
 *
 *   upcomingEvents()            // next 6 weeks (featured 12), soonest first
 *   upcomingEvents(group)       // only that group's
 *   pastEvents(group?)          // ended in the last PAST_EVENTS_DAYS, newest first
 *   showsAsFeatured(event, past)
 *   featuredEventPages()        // the featured events that get /events/<slug>/ and a share card
 */
import eventsJson from '../data/events.json';
import { filterEventsForDisplay, filterRecentPastEvents, isListedOnWebsite, isUpcoming, type Event } from './eventFilters';
import { GROUP_REFS } from './groups';
import { eventMatchesGroup, getEventGroupsForDisplay, type EventGroupDisplay, type GroupRef } from './eventGroups';

export type FeedEvent = Event & { displayGroups: EventGroupDisplay[]; groups?: { id: string; name: string }[] | null };

const ALL_EVENTS = ((eventsJson as { events?: Event[] }).events || []) as Event[];

function prepare(events: Event[], group?: GroupRef): FeedEvent[] {
  const mine = group ? events.filter(e => eventMatchesGroup(e, group)) : events;
  return mine.map(e => ({ ...e, displayGroups: getEventGroupsForDisplay(e, GROUP_REFS) }));
}

/** Events the site lists as upcoming (filterEventsForDisplay), optionally one group's */
export function upcomingEvents(group?: GroupRef, now: Date = new Date()): FeedEvent[] {
  return prepare(filterEventsForDisplay(ALL_EVENTS, now), group);
}

/** Events that ended in the last PAST_EVENTS_DAYS, newest first, optionally one group's */
export function pastEvents(group?: GroupRef, now: Date = new Date()): FeedEvent[] {
  return prepare(filterRecentPastEvents(ALL_EVENTS, now), group);
}

/**
 * Whether an event gets the featured treatment (navy-and-gold card, month on
 * the badge, detail page link, the "needs a header image" check). Only while
 * it is upcoming: once it has happened it is an ordinary past event.
 */
export function showsAsFeatured(event: Pick<Event, 'featured'>, past = false): boolean {
  return !past && !!event.featured;
}

/**
 * Featured events with their own page (/events/<slug>/) and share card:
 * upcoming only (events.json also holds the past 90 days, and a past and an
 * upcoming date can share a slug).
 */
export function featuredEventPages(now: Date = new Date()): (Event & Record<string, any>)[] {
  return ALL_EVENTS.filter(e => e.featured && isListedOnWebsite(e) && isUpcoming(e, now));
}
