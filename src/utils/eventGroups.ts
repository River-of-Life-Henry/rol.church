/**
 * Event ↔ Group Matching
 *
 * Planning Center Calendar events don't carry a group reference, so events are
 * matched to groups (from groups.json) by name and tags. Used by both the events
 * page (to show each event's group) and group pages (to list a group's events),
 * so the two always agree.
 *
 * Matching uses whole words so "Men" matches "Men's Breakfast" but not
 * "Women's Brunch".
 */

export interface GroupRef {
  name: string;
  slug: string;
}

interface EventLike {
  name?: string;
  tags?: string[];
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

export function eventMatchesGroup(event: EventLike, group: GroupRef): boolean {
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
