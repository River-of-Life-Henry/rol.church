/**
 * Church facts — the single source for every phone number, link, form, giving
 * page and service time the site shows. Change a fact here and every page,
 * component and the schema.org data follow.
 *
 * Addresses live in utils/locations.ts (HENRY); the live-stream windows live in
 * utils/liveSchedule.ts.
 */
import { HENRY } from '../utils/locations';
import type { IconName } from '../utils/icons';

export const SITE_URL = 'https://rol.church';
export const CHURCH_CENTER_URL = 'https://rolhenry.churchcenter.com';

export const CHURCH = {
  name: 'River of Life',
  /** As shown to people */
  phone: '(309) 364-3165',
  /** tel: link */
  phoneHref: 'tel:+13093643165',
  /** schema.org format */
  phoneIntl: '+1-309-364-3165',
  email: 'info@rol.church',
  location: HENRY,
} as const;

export const SOCIAL = {
  facebook: 'https://www.facebook.com/rolhenry',
  youtube: 'https://www.youtube.com/@rol-henry',
  youtubeVideos: 'https://www.youtube.com/@rol-henry/videos',
  churchCenter: CHURCH_CENTER_URL,
} as const;

/** The social/app links listed together (footer, contact page), in order. */
export const SOCIAL_LINKS = [
  { label: 'Facebook', url: SOCIAL.facebook, icon: 'facebook' },
  { label: 'YouTube', url: SOCIAL.youtube, icon: 'youtube' },
  { label: 'Church Center', url: SOCIAL.churchCenter, icon: 'churchCenter' },
] as const satisfies readonly { label: string; url: string; icon: IconName }[];

export const GIVING_URL = `${CHURCH_CENTER_URL}/giving`;

/** Planning Center People forms (open in the Church Center modal). */
export const FORMS = {
  visit: '1102408',
  foundations: '1102413',
  baptism: '1102414',
  volunteer: '1102447',
  contact: '1102449',
  prayer: '1112381',
} as const;

export type FormKey = keyof typeof FORMS;

export function formUrl(key: FormKey): string {
  return `${CHURCH_CENTER_URL}/people/forms/${FORMS[key]}`;
}

export interface Service {
  /** Short time as listed, e.g. "10 AM" */
  time: string;
  name: string;
}

export interface ServiceDay {
  day: 'Sunday' | 'Wednesday';
  services: Service[];
}

/** Weekly gatherings, in order. */
export const SERVICE_TIMES: ServiceDay[] = [
  {
    day: 'Sunday',
    services: [
      { time: '10 AM', name: 'Christian Education' },
      { time: '11 AM', name: 'Worship Service' },
    ],
  },
  {
    day: 'Wednesday',
    services: [{ time: '7 PM', name: 'Bible Study' }],
  },
];

/** A time with minutes, e.g. "10 AM" → "10:00 AM". */
export function longTime(time: string): string {
  return time.includes(':') ? time : time.replace(/^(\d+)/, '$1:00');
}

/** A day's times joined for one line, e.g. "10 AM & 11 AM". */
export function dayTimes(day: ServiceDay['day']): string {
  return (SERVICE_TIMES.find(d => d.day === day)?.services || []).map(s => s.time).join(' & ');
}
