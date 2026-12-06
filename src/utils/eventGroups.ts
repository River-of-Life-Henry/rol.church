/**
 * Event ↔ Group Matching
 *
 * Primary source: the groups connected to an event in Planning Center Calendar
 * (Event → Connections → Connected groups), synced into events.json as
 * `event.groups` by scripts/sync_events.rb.
 *
 * Fallback (only when `event.groups` is missing, i.e. the connections couldn't be
 * synced): match by tags and whole words in the event name, so "Men" matches
 * "Men's Breakfast" but not "Women's Brunch".
 *
 * Used by both the events page and group pages, so the two always agree.
 */

export interface GroupRef {
  id?: string;
  name: string;
  slug: string;
  /** Header image path from groups.json (e.g. /groups/kids_header.jpg) */
  image?: string | null;
}

export interface ConnectedGroup {
  id: string;
  name: string;
}

interface EventLike {
  name?: string;
  tags?: string[];
  groups?: ConnectedGroup[] | null;
}

/** Shown in place of the "All Church Events" group, without a link. */
export const WHOLE_CHURCH_LABEL = 'Whole Church';
const WHOLE_CHURCH_GROUP = 'all church events';

export interface EventGroupDisplay {
  name: string;
  url: string | null;
  /** Group header image, if the group has one */
  image: string | null;
  /** Stable key for filtering, e.g. "kids", "whole-church" */
  key: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWord(haystack: string, needle: string): boolean {
  if (!needle.trim()) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}($|[^a-z0-9])`, 'i').test(haystack);
}

/**
 * Score how strongly an event belongs to a group (0 = no match).
 *   3 - a tag names the group
 *   2 - the event name contains the group name
 *   1 - the event's first word (minus a possessive 's) is a word in the group name
 */
export function eventGroupScore(event: EventLike, group: GroupRef): number {
  const groupName = group.name.toLowerCase().trim();
  if (!groupName) return 0;
  const eventName = (event.name || '').toLowerCase();
  const tags = (event.tags || []).map(t => t.toLowerCase().trim()).filter(Boolean);

  if (tags.some(tag => tag === groupName || containsWord(tag, groupName))) return 3;
  if (containsWord(eventName, groupName)) return 2;

  const firstWord = (eventName.split(/\s+/)[0] || '').replace(/['’]s$/, '');
  if (firstWord && containsWord(groupName, firstWord)) return 1;

  return 0;
}

function hasConnections(event: EventLike): event is EventLike & { groups: ConnectedGroup[] } {
  return Array.isArray(event.groups);
}

function sameGroup(connected: ConnectedGroup, group: GroupRef): boolean {
  if (group.id && connected.id) return String(group.id) === String(connected.id);
  return connected.name?.toLowerCase().trim() === group.name.toLowerCase().trim();
}

export function eventMatchesGroup(event: EventLike, group: GroupRef): boolean {
  if (hasConnections(event)) return event.groups.some(c => sameGroup(c, group));
  return eventGroupScore(event, group) > 0;
}

/** The best-matching group for an event, or null if none match. */
export function findEventGroup<G extends GroupRef>(event: EventLike, groups: G[]): G | null {
  let best: G | null = null;
  let bestScore = 0;
  for (const group of groups) {
    const score = eventGroupScore(event, group);
    if (score > bestScore) {
      best = group;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Groups to display for an event: "Whole Church" (no link) for All Church Events,
 * a link to /groups/<slug> for groups on the site, or the plain name otherwise.
 * Empty array = no group (shown as "TBD").
 */
export function getEventGroupsForDisplay(event: EventLike, groups: GroupRef[]): EventGroupDisplay[] {
  const toKey = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const toDisplay = (name: string, group: GroupRef | null): EventGroupDisplay =>
    name.toLowerCase().trim() === WHOLE_CHURCH_GROUP
      ? { name: WHOLE_CHURCH_LABEL, url: null, image: group?.image || null, key: 'whole-church' }
      : {
          name: group?.name || name,
          url: group ? `/groups/${group.slug}/` : null,
          image: group?.image || null,
          key: group?.slug || toKey(name),
        };

  let items: EventGroupDisplay[];
  if (hasConnections(event)) {
    items = event.groups
      .filter(c => c && c.name)
      .map(c => toDisplay(c.name, groups.find(g => sameGroup(c, g)) || null));
  } else {
    const match = findEventGroup(event, groups);
    items = match ? [toDisplay(match.name, match)] : [];
  }
  // De-dupe by name
  return items.filter((item, i) => items.findIndex(o => o.name === item.name) === i);
}
