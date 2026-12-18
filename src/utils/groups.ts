/**
 * Groups from Planning Center (data/groups.json), as the site uses them.
 *
 *   LISTED_GROUPS   // the groups visitors see: nav menu, /groups, llms.txt
 *   GROUP_REFS      // every group, as event matching needs it (utils/eventGroups.ts)
 *
 *   groupHeaderPhoto(slug)   // the photo behind a group's name on the website
 *
 * Planning Center's own header image (groups.json headerImage) has the group's
 * name drawn on it (design/church-center/graphics.json, kind "group"). The site
 * writes the name over the photo itself, so it uses the group's plain photo
 * (GROUP_PHOTOS) instead; otherwise every name would show twice.
 *
 * UNLISTED_GROUPS (config/church.ts: every group Closed for enrollment in Planning Center,
 * automatically, plus a hand list) still get a page, just not a listing.
 */
import groupsJson from '../data/groups.json';
import { UNLISTED_GROUPS } from '../config/church';
import type { GroupRef } from './eventGroups';
import { groupPhotos } from './pagePhotos';

export type Group = (typeof groupsJson.groups)[number];

export const ALL_GROUPS: Group[] = groupsJson.groups || [];

/** Ministry groups (not Leadership, Maintenance, All Church Events) */
export const LISTED_GROUPS: Group[] = ALL_GROUPS.filter(g => !UNLISTED_GROUPS.includes(g.slug));

/** The photo behind a group's name: cards, page header, event cards */
export const groupHeaderPhoto = (slug: string): string => groupPhotos(slug).photos[0].src;

/** Every group, with its photo */
export const GROUP_REFS: GroupRef[] = ALL_GROUPS.map(g => ({
  id: g.id,
  name: g.name,
  slug: g.slug,
  image: groupHeaderPhoto(g.slug),
}));
