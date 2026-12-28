/**
 * The people the site shows by name outside the group pages: one place for
 * their name, title and photo. Photos come from team.json (Planning Center
 * People), with a fixed fallback. Group leaders come from groups.json.
 *
 * Everyone is shown through components/shared/LeaderCards.astro (photo and
 * name) or PersonPhoto.astro (just the round photo). No bios anywhere on the
 * site (David, 2026-12-28): team.json and groups.json still carry the text,
 * so never read `bio`.
 */
import teamData from '../data/team.json';
import { CHURCH } from '../config/church';

/** Anyone shown with a round photo: a group leader, a teacher, the pastors. */
export interface Person {
  name: string;
  image?: string | null;
  hasPhoto: boolean;
  firstName?: string;
  lastName?: string;
}

const TEAM = (teamData as { team?: (Person & { slug: string; displayName: string })[] }).team || [];

/** A person in team.json; the fallback name and photo if a sync ever drops them. */
function teamMember(slug: string, fallbackName: string): Person & { image: string } {
  const found = TEAM.find((m) => m.slug === slug);
  const [firstName, ...rest] = fallbackName.split(' ');
  return {
    name: found?.displayName || fallbackName,
    firstName: found?.firstName || firstName,
    lastName: found?.lastName || rest.join(' '),
    image: found?.image || `/team/${slug}.jpg`,
    hasPhoto: true,
  };
}

/** The senior pastor (prayer button, prayer popup, structured data) */
export const PASTOR = { ...teamMember('andrew_coffield', 'Andrew Coffield'), title: 'Senior Pastor' };

/** Both pastors, as their card shows them (the photo is of the two of them) */
export const PASTORS: Person = { ...PASTOR, name: CHURCH.pastors.replace(' and ', ' & ') };

/** Teaches the Foundations class */
export const FOUNDATIONS_TEACHER: Person = teamMember('christopher_huff', 'Christopher Huff');
