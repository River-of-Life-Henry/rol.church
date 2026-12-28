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
 * UNLISTED_GROUPS (below: every group Closed for enrollment in Planning Center,
 * automatically, plus a hand list) still get a page, just not a listing.
 *
 * Build time only: never import this from a browser <script> (it would send
 * all of groups.json to every visitor).
 */
import groupsJson from '../data/groups.json';
import type { GroupRef } from './eventGroups';
import { groupPhotos } from './pagePhotos';

export type Group = (typeof groupsJson.groups)[number];

export const ALL_GROUPS: Group[] = groupsJson.groups || [];

/**
 * Planning Center groups that are internal teams or catch-alls: not in the
 * menu or on /groups, kept out of search (noindex) and the sitemap. Their
 * pages still build (events link to them).
 *
 * Two sources (David, 2026-12-18):
 *  - every group set to **Closed** for enrollment in Planning Center Groups (synced as
 *    `enrollment: "closed"` in data/groups.json by scripts/sync_groups.rb), automatically,
 *    however many groups are added, removed or changed;
 *  - plus this hand list, for open groups that still shouldn't be listed.
 */
const HIDDEN_GROUPS = ['all-church-events', 'board', 'leadership', 'maintenance'];
const CLOSED_GROUPS = (ALL_GROUPS as { slug: string; enrollment?: string | null }[])
  .filter(g => g.enrollment === 'closed').map(g => g.slug);
export const UNLISTED_GROUPS = [...new Set([...HIDDEN_GROUPS, ...CLOSED_GROUPS])];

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
