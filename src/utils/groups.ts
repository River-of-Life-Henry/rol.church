/**
 * Groups from Planning Center (data/groups.json), as the site uses them.
 *
 *   LISTED_GROUPS   // the groups visitors see: nav menu, /groups, llms.txt
 *   GROUP_REFS      // every group, as event matching needs it (utils/eventGroups.ts)
 *
 * UNLISTED_GROUPS (config/church.ts) still get a page, just not a listing.
 */
import groupsJson from '../data/groups.json';
import { UNLISTED_GROUPS } from '../config/church';
import type { GroupRef } from './eventGroups';

export type Group = (typeof groupsJson.groups)[number];

export const ALL_GROUPS: Group[] = groupsJson.groups || [];

/** Ministry groups (not Leadership, Maintenance, All Church Events) */
export const LISTED_GROUPS: Group[] = ALL_GROUPS.filter(g => !UNLISTED_GROUPS.includes(g.slug));

/** Every group, with its header image when it has a real one */
export const GROUP_REFS: GroupRef[] = ALL_GROUPS.map(g => ({
  id: g.id,
  name: g.name,
  slug: g.slug,
  image: g.hasHeaderImage ? g.headerImage : null,
}));
