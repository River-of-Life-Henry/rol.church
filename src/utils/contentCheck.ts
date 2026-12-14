/**
 * Content check — finds Planning Center content the website shows that is
 * missing, too short, too long or doesn't look like real text, and says where
 * in Planning Center to fix it.
 *
 * Used two ways:
 *   1. <MissingContent> (components/ui) shows a red helper right where the
 *      content belongs on the page (dev site only; see SHOW_CONTENT_HELPERS).
 *   2. collectContentIssues() lists everything for /content-check/ and
 *      /content-check.txt (the admin "stuff to update" list).
 *
 * Add a new content spot to SPOTS, then call checkText()/the helpers where it renders.
 */
import { groupImageProblem } from './groupImages';
import { VISIT_FACTS } from '../config/visit';
import { CHURCH, IS_DEV_SITE } from '../config/church';
import eventsJson from '../data/events.json';
import groupsJson from '../data/groups.json';
import teamJson from '../data/team.json';
import { filterEventsForDisplay, filterRecentPastEvents } from './eventFilters';
import { showsAsFeatured } from './eventFeed';
import { chicago } from './dates';
import { PHOTOS, GROUP_PHOTOS, groupPhotos } from './pagePhotos';
import { photoDate, PHOTO_MAX_AGE_YEARS } from './images';

/**
 * Show the red helpers on pages: only on the dev site (SITE_URL dev.rol.church,
 * IS_DEV_SITE in config/church.ts) and a local `astro dev`. Never on rol.church:
 * there the helpers render nothing, and astro.config.mjs removes /content-check/
 * and fails the build if any trace of them is left in dist/.
 */
export const SHOW_CONTENT_HELPERS = import.meta.env.DEV || IS_DEV_SITE;

export type Problem = 'missing' | 'too short' | 'too long' | 'looks like placeholder text' | 'turns 3 years old soon' | 'best guess, confirm or replace' | 'stock Planning Center pattern, not a real photo' | 'sample text, confirm or replace';

export interface Spot {
  /** What the content is, e.g. "Event description" */
  label: string;
  /** Where to fix it in Planning Center */
  where: string;
  /** Text rules (omit for yes/no spots like images) */
  min?: number;
  max?: number;
}

/** Every piece of Planning Center content the site shows, and where it is edited. */
export const SPOTS = {
  eventDescription: {
    label: 'Event description',
    where: 'Planning Center Calendar → Events → open the event → Edit → Description',
    min: 20,
    max: 1500,
  },
  eventImage: {
    label: 'Featured event image',
    where: 'Planning Center Calendar → Events → open the event → Edit → Image (header image, 16:9, at least 1920×1080)',
  },
  eventTime: {
    label: 'Start time',
    where: 'Planning Center Calendar → Events → open the event → Edit → Times → turn off "All day" and set a start and end time',
  },
  eventLocation: {
    label: 'Event location',
    where: 'Planning Center Calendar → Events → open the event → Edit → Location (each date can have its own)',
  },
  eventGroup: {
    label: 'Group that owns the event',
    where: 'Planning Center Calendar → Events → open the event → Connections → connect a group',
  },
  groupDescription: {
    label: 'Group description',
    where: 'Planning Center Groups → open the group → Settings → Description',
    min: 40,
    max: 1500,
  },
  groupSchedule: {
    label: 'Group meeting schedule',
    where: 'Planning Center Groups → open the group → Settings → Schedule (e.g. "Meets weekly on Sundays from 10–10:45 AM")',
    min: 5,
    max: 200,
  },
  groupImage: {
    label: 'Group header image',
    where: 'Planning Center Groups → open the group → Settings → Basic info → Image (upload a real photo of the group, 16:9; leaders can do this too)',
  },
  leaderBio: {
    label: 'Leader bio',
    where: 'Planning Center People → open the person → "Website - ROL.Church" tab → Bio',
    min: 20,
    max: 800,
  },
  leaderPhoto: {
    label: 'Leader photo',
    where: 'Planning Center People → open the person → profile photo',
  },
  photoAging: {
    label: 'Photo',
    where: 'src/utils/pagePhotos.ts in the website code: swap in a photo from the last 3 years (docs/recipes.md → Add a photo)',
  },
  groupPhotos: {
    label: 'Group photos',
    where: 'src/utils/pagePhotos.ts in the website code → GROUP_PHOTOS: pick two recent photos of this group (or send them to the web team), then set sure: true',
  },
  teamBio: {
    label: 'Bio',
    where: 'Planning Center People → open the person → "Website - ROL.Church" tab → Bio',
    min: 40,
    max: 3000,
  },
  pagePhoto: {
    label: 'Photo',
    where: 'src/utils/pagePhotos.ts in the website code: add a real, recent River of Life photo for this spot (send it to the web team)',
  },
  mailingAddress: {
    label: 'Mailing PO Box',
    where: "src/config/church.ts in the website code → CHURCH.mailingAddress: send the church's PO Box to the web team",
  },
  visitFact: {
    label: 'First-time guest question',
    where: "src/config/visit.ts in the website code → VISIT_FACTS: send the church's real answer to the web team (it's hidden on the live site until then)",
  },
} satisfies Record<string, Spot>;

export type SpotKey = keyof typeof SPOTS;

/** HTML stripped, entities decoded, whitespace collapsed. */
export function plainText(value: string | null | undefined): string {
  return (value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Text that isn't real content: keyboard mashing ("afjakfjdaksfj"), the same
 * letter 4+ times ("SWEEEEET"), or no letters at all.
 */
export function looksLikePlaceholder(text: string): boolean {
  if (!/[a-z]/i.test(text)) return true;
  if (/([a-z])\1{3,}/i.test(text)) return true;
  if (/^(test|testing|tbd|todo|lorem ipsum|asdf|n\/a|none|na|x+)\b/i.test(text)) return true;
  return text.split(/\s+/).some(word => {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length < 10) return false;
    const runs = w.match(/[^aeiouy]{4,}/g) || [];
    const vowels = (w.match(/[aeiouy]/g) || []).length / w.length;
    return runs.length >= 2 || vowels < 0.2;
  });
}

/** The problem with a piece of text for a spot, or null if it's fine. */
export function checkText(value: string | null | undefined, spot: SpotKey): Problem | null {
  const rule = SPOTS[spot] as Spot;
  const text = plainText(value);
  if (text.length < 3) return 'missing';
  if (looksLikePlaceholder(text)) return 'looks like placeholder text';
  if (rule.min && text.length < rule.min) return 'too short';
  if (rule.max && text.length > rule.max) return 'too long';
  return null;
}

export interface ContentIssue {
  /** Page area, e.g. "Events", "Groups → Kids" */
  area: string;
  /** What it belongs to, e.g. the event or person name */
  item: string;
  spot: SpotKey;
  problem: Problem;
  /** The current text (trimmed), when there is some */
  current?: string;
  /** Page on the site where it shows */
  url: string;
}

/** The event fields the checks read (events.json records or EventCard props). */
export interface EventFields {
  description?: string | null;
  allDay?: boolean;
  location?: string | null;
  groups?: unknown[] | null;
  featured?: boolean;
  imageUrl?: string | null;
}

/**
 * An event's problems (description, time, location, group; image if it shows
 * as featured). Upcoming and past cards get the same checks; a past featured
 * event is an ordinary past event (showsAsFeatured), so no image check.
 */
export function eventIssues(event: EventFields, past = false): { spot: SpotKey; problem: Problem }[] {
  const out: { spot: SpotKey; problem: Problem }[] = [];
  const desc = checkText(event.description, 'eventDescription');
  if (desc) out.push({ spot: 'eventDescription', problem: desc });
  if (event.allDay) out.push({ spot: 'eventTime', problem: 'missing' });
  if (plainText(event.location).length < 3) out.push({ spot: 'eventLocation', problem: 'missing' });
  if (!event.groups || event.groups.length === 0) out.push({ spot: 'eventGroup', problem: 'missing' });
  if (showsAsFeatured(event, past) && !event.imageUrl) out.push({ spot: 'eventImage', problem: 'missing' });
  return out;
}

/** Everything that needs updating, for the admin list. */
export function collectContentIssues(): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const clip = (s: string) => (s.length > 80 ? s.slice(0, 77) + '…' : s);

  // The events the site actually shows: upcoming (same window as the events
  // page) and past (Past 90 Days), with the same checks as their cards
  const listed = [
    ...filterEventsForDisplay(eventsJson.events).map(event => ({ event, past: false })),
    ...filterRecentPastEvents(eventsJson.events).map(event => ({ event, past: true })),
  ];
  for (const { event, past } of listed) {
    const date = chicago(event.startsAt, { month: 'short', day: 'numeric' });
    for (const { spot, problem } of eventIssues(event, past)) {
      issues.push({
        area: past ? 'Events (past)' : 'Events',
        item: `${event.name} (${date})`,
        spot,
        problem,
        current: spot === 'eventDescription' && plainText(event.description) ? clip(plainText(event.description)) : undefined,
        url: showsAsFeatured(event, past) ? `/events/${event.slug}/` : past ? '/events/#past-events-title' : '/events/',
      });
    }
  }

  for (const group of groupsJson.groups) {
    const area = `Groups → ${group.name}`;
    const url = `/groups/${group.slug}/`;
    const d = checkText(group.description, 'groupDescription');
    if (d) issues.push({ area, item: group.name, spot: 'groupDescription', problem: d, current: clip(plainText(group.description)) || undefined, url });
    const s = checkText(group.schedule, 'groupSchedule');
    if (s) issues.push({ area, item: group.name, spot: 'groupSchedule', problem: s, current: clip(plainText(group.schedule)) || undefined, url });
    // No header image, or Planning Center's stock triangle pattern (utils/groupImages.ts)
    const img = groupImageProblem(group);
    if (img) issues.push({ area, item: group.name, spot: 'groupImage', problem: img, url });
    if (!groupPhotos(group.slug).sure) issues.push({ area, item: group.name, spot: 'groupPhotos', problem: 'best guess, confirm or replace', url });
    for (const leader of group.leaders) {
      const b = checkText(leader.bio, 'leaderBio');
      if (b) issues.push({ area, item: leader.name, spot: 'leaderBio', problem: b, current: clip(plainText(leader.bio)) || undefined, url });
      if (!leader.hasPhoto) issues.push({ area, item: leader.name, spot: 'leaderPhoto', problem: 'missing', url });
    }
  }

  const teamPages: Record<string, string> = { andrew_coffield: '/about/pastor/', christopher_huff: '/next-steps/foundations/' };
  for (const member of teamJson.team) {
    const url = teamPages[member.slug];
    if (!url) continue;
    const b = checkText(member.bio, 'teamBio');
    if (b) issues.push({ area: 'Team', item: member.displayName, spot: 'teamBio', problem: b, current: clip(plainText(member.bio)) || undefined, url });
  }

  if (!CHURCH.mailingAddress) issues.push({ area: 'Give', item: 'Give by mail', spot: 'mailingAddress', problem: 'missing', url: '/give/' });

  // Questions first-time guests ask that the church hasn't answered yet (config/visit.ts)
  for (const fact of VISIT_FACTS) {
    if (!fact.answer) issues.push({ area: 'Plan Your Visit', item: fact.q, spot: 'visitFact', problem: fact.sample ? 'sample text, confirm or replace' : 'missing', current: fact.sample, url: '/next-steps/visit/' });
  }

  // Site photos that will break the 3-year rule within 90 days
  const soon = new Date();
  soon.setDate(soon.getDate() + 90);
  soon.setFullYear(soon.getFullYear() - PHOTO_MAX_AGE_YEARS);
  const groupPhotoEntries = Object.entries(GROUP_PHOTOS).flatMap(([slug, g]) => g.photos.map((p, i) => [`${slug} group photo ${i + 1}`, p.src] as const));
  for (const [name, path] of [...Object.entries(PHOTOS), ...groupPhotoEntries]) {
    const date = photoDate(path);
    if (date && date < soon) {
      issues.push({ area: 'Photos', item: `${name} (${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})`, spot: 'photoAging', problem: 'turns 3 years old soon', url: '/' });
    }
  }

  return issues;
}
