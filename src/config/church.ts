/**
 * Church facts — the single source for every phone number, link, form, giving
 * page and service time the site shows. Change a fact here and every page,
 * component and the schema.org data follow.
 *
 * Addresses live in utils/locations.ts (HENRY); the live-stream windows live in
 * utils/liveSchedule.ts.
 */
import groupsData from '../data/groups.json';
import { HENRY } from '../utils/locations';
import type { IconName } from '../utils/icons';

/**
 * The site's public address: canonical links, share tags and images, the
 * sitemap, robots.txt and llms.txt are all built from it. Set by the build's
 * SITE_URL environment variable (deploy.yml): https://rol.church for a release
 * tag (the live site, since 2026-12-18), https://dev.rol.church for a push to
 * main (the hidden test copy). Hosting: infra/site/README.md.
 */
export const SITE_URL = (process.env.SITE_URL || 'https://rol.church').replace(/\/$/, '');
/**
 * True on the dev site (SITE_URL https://dev.rol.church). The red missing-content
 * helpers and the /content-check/ admin list exist only there (and on a local
 * `astro dev`); a rol.church build has no trace of them (astro.config.mjs
 * strips the pages and fails the build if any helper text or style is left).
 */
export const IS_DEV_SITE = new URL(SITE_URL).hostname === 'dev.rol.church';
/** The admin "stuff to update" pages: built on the dev site only. */
export const CONTENT_CHECK_PATHS = ['/content-check/', '/content-check.txt'];
export const CHURCH_CENTER_URL = 'https://rolhenry.churchcenter.com';

export const CHURCH = {
  name: 'River of Life',
  /** Other names people use (schema.org alternateName) */
  alternateNames: ['River of Life Church', 'River of Life - Henry', 'ROL Henry'],
  /** One-sentence description used for SEO, schema and llms.txt. Say "Pentecostal", never "Apostolic". */
  description:
    'River of Life is a Pentecostal church in Henry, Illinois. Everyone is welcome: Sunday Christian Education at 10 AM, Sunday worship at 11 AM and Wednesday Bible Study at 7 PM.',
  slogan: 'Where life begins',
  pastors: 'Andrew and Chelsea Coffield',
  /** Fellowship River of Life belongs to (footer, schema memberOf, llms.txt) */
  fellowship: { name: 'United Pentecostal Church International', short: 'UPCI', url: 'https://www.upci.org/' },
  /** Google Maps listing (Google Business Profile place) */
  mapsPlaceUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJE3ycD3_NC4gR0ko5wg9J2nw',
  /** Building coordinates: the Google listing's pin, confirmed on the building by David 2026-12-21 */
  geo: { latitude: 41.10598, longitude: -89.37409 },
  /** Default share image (1200×630), relative to the site root */
  shareImage: '/og-default.jpg',
  /** As shown to people */
  phone: '(309) 364-3165',
  /** tel: link */
  phoneHref: 'tel:+13093643165',
  /** schema.org format */
  phoneIntl: '+1-309-364-3165',
  email: 'info@rol.church',
  /**
   * Where checks are mailed (Give → By Mail). null = not confirmed yet: the
   * By Mail card shows a red "fill this in" helper on dev and is hidden on the
   * live site. Not the street address (David: mail goes to a PO Box).
   * Confirmed by David 2026-12-18. One line per entry (the Give page shows each on its own line).
   */
  mailingAddress: ['River of Life - Henry', 'PO Box 236', 'Henry, IL 61537'] as readonly string[] | null,
  /** The PO Box number alone, for structured data (utils/seo.ts postOfficeBoxNumber) */
  mailingPoBox: '236' as string | null,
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

/**
 * A Church Center giving link, prefilled. Every Give button on the site uses
 * GIVING_URL (Offering (General) fund, Monthly); /chillicothe uses its own fund.
 *
 *   givingUrl()                                                   → Offering (General), Monthly
 *   givingUrl({ fund: 'chillicothe-campus', amount: 25, frequency: 'weekly' })
 *
 * Church Center link rules, checked on rolhenry.churchcenter.com (Dec 2026):
 *   /giving/to/<fund-slug>   picks the fund (slug = the fund's name in Giving,
 *                            e.g. "Offering (General)" → offering-general)
 *   ?default_amount=25       fills in the amount
 *   ?recurring=monthly       selects Monthly
 *   ?recurring=true          selects Weekly (Church Center's recurring default)
 */
export function givingUrl({ fund = 'offering-general', frequency = 'monthly', amount }: {
  fund?: string;
  frequency?: 'once' | 'weekly' | 'monthly';
  amount?: number;
} = {}): string {
  const params = new URLSearchParams();
  if (amount) params.set('default_amount', String(amount));
  if (frequency === 'monthly') params.set('recurring', 'monthly');
  if (frequency === 'weekly') params.set('recurring', 'true');
  const query = params.toString();
  return `${CHURCH_CENTER_URL}/giving/to/${fund}${query ? `?${query}` : ''}`;
}

/** The site's Give link: Offering (General) fund, Monthly (David, Dec 2026). */
export const GIVING_URL = givingUrl();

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
const CLOSED_GROUPS = ((groupsData as { groups?: { slug: string; enrollment?: string | null }[] }).groups || [])
  .filter(g => g.enrollment === 'closed').map(g => g.slug);
export const UNLISTED_GROUPS = [...new Set([...HIDDEN_GROUPS, ...CLOSED_GROUPS])];

/** Pages that stay live by direct link but are left out of the sitemap. */
/**
 * Features that can be switched off site-wide without deleting them.
 *   phoneLive: the PhoneLive "listen by phone" section on /live and the phone
 *              line in /live's description and llms.txt. Off (hidden) for now
 *              (Dec 2026); set to true to bring all of it back.
 */
export const FEATURES = {
  phoneLive: false,
};

/**
 * "May we pray for you?" exit popup (components/layout/PrayerPopup.astro).
 * Rules from research (docs/research/exit-intent-popup.md): desktop mouse
 * only (phones have no exit signal, and faking one breaks Google's rules),
 * only after real engagement, at most once per visit and once per
 * `quietDays`, never for someone who already opened the prayer form, never
 * during a service (the "Watch live?" popup), never on excluded pages.
 * A/B test: `holdoutShare` of visitors never see it, so GA4 can compare
 * prayer requests per visitor with and without it (event param popup_variant).
 */
export const PRAYER_POPUP = {
  enabled: true,
  /** Seconds on the site (this visit, across pages) before it may show... */
  minSeconds: 25,
  /** ...or this many pages viewed this visit */
  minPages: 2,
  /** Days after it shows before it may show again */
  quietDays: 30,
  /** After this many "No thanks", never again */
  maxDismissals: 2,
  /** Share of visitors in the holdout group (never shown; for measuring) */
  holdoutShare: 0.5,
  /** Paths (prefixes) it never shows on */
  excludePaths: ['/live', '/give', '/about/contact'],
} as const;

/**
 * Internal files that are deployed but must never be crawled, indexed or read
 * by AI: the admin list of Planning Center fixes, the internal slide deck and
 * /preview/ (pages to show the pastor, e.g. /preview/social/, the social redesign)
 * and /print/ (the printable month calendars, docs/printable-calendar.md).
 * public/robots.txt disallows each one; scripts/check-seo.mjs fails the build
 * if robots.txt misses one, if the sitemap or llms.txt lists one, or if any
 * docs/research/design file (.md, docs/, design/) ends up in dist/.
 * (docs/ and design/ themselves are never deployed: only dist/ is.)
 */
export const INTERNAL_PATHS = ['/presentation.html', '/preview/', '/print/'];

/**
 * Short, easy-to-say links for announcements, printed cards, QR codes and texts
 * ("rol.church/visit"). Each builds a tiny page (pages/[short].astro) that
 * forwards to the real one at once, with that page's title, description and
 * share card, so a shared short link still shows a proper preview. noindex,
 * not in the sitemap.
 */
export const SHORT_LINKS: Record<string, string> = {
  visit: '/next-steps/visit/',
  new: '/next-steps/visit/',
  'im-new': '/next-steps/visit/',
};

export const UNLISTED_PAGES = ['/chillicothe/', '/content-check/', '/subscribe/apple/', ...UNLISTED_GROUPS.map(slug => `/groups/${slug}/`), ...Object.keys(SHORT_LINKS).map(s => `/${s}/`)];

/** Planning Center People forms (open in the Church Center modal). */
export const FORMS = {
  visit: '1102408',
  foundations: '1102413',
  baptism: '1102414',
  volunteer: '1102447',
  contact: '1102449',
  prayer: '1112381',
  joinGroup: '1384870',
} as const;

/**
 * Foundations class facts, used by the class page, Next Steps and llms.txt.
 * It is not always running: a new class starts about once a quarter (David,
 * 2026-12-27), so pages ask people to register interest, never to "sign up"
 * as if they could start this Sunday.
 */
export const FOUNDATIONS_CLASS = {
  frequency: 'about once a quarter',
  time: 'Sundays at 10:00 AM',
  length: '4 weeks',
} as const;

/** How soon the church tries to answer every form (David, Dec 2026). A goal, so word it "we try to". */
export const REPLY_TIME = '48 hours';

/**
 * Groups people ask to join through the "Join a Group" form (FORMS.joinGroup),
 * by group slug → that form's "Which groups would you like to join?" checkbox
 * (keep in step with the form's options in Planning Center People → Forms).
 * Requests come through the form, not Church Center's request-to-join, so
 * leadership sees and follows up on every one (Submissions, plus the form's
 * notification list). Church Center can't pre-fill an answer from the link,
 * so the group page names the box to check. Other groups' pages offer
 * Contact Us.
 */
export const JOIN_GROUP_OPTIONS: Record<string, string> = {
  men: 'Men',
  ladies: 'Ladies',
  kids: 'Kids',
  youth: 'Youth',
  hyphen: 'Hyphen',
};

export type FormKey = keyof typeof FORMS;

export function formUrl(key: FormKey): string {
  return `${CHURCH_CENTER_URL}/people/forms/${FORMS[key]}`;
}

export interface Service {
  /** Short time as listed, e.g. "10 AM" */
  time: string;
  /** When it usually ends, e.g. "10:45 AM" (schema.org opening hours; the last one = "Usually wraps up around") */
  ends: string;
  name: string;
  /** One line on what it is (Plan Your Visit schedule) */
  about?: string;
  /** Where to learn more, e.g. the Kids group page */
  link?: { href: string; label: string };
}

/**
 * Who each age group is for: every page, FAQ answer and llms.txt line reads
 * these. Keep the Kids and Youth group descriptions in Planning Center
 * (Groups → the group → Settings) saying the same.
 */
export const AGES = {
  /** Kids group, Sunday School: "birth to 11" */
  kids: 'birth to 11',
  /** The oldest kid: Sunday School is "through age 11" */
  kidsThrough: 11,
  /** Youth group: "12–18" */
  youth: '12–18',
} as const;

/** Youth (AGES.youth) meet during Wednesday Bible Study (Youth group page; FAQ). */
export const YOUTH_TIME = 'Wednesdays 7:15–8:15 PM';

export interface ServiceDay {
  day: 'Sunday' | 'Wednesday';
  services: Service[];
}

/** Weekly gatherings, in order. */
export const SERVICE_TIMES: ServiceDay[] = [
  {
    day: 'Sunday',
    services: [
      { time: '10 AM', ends: '10:45 AM', name: 'Christian Education', about: `Sunday School classes, including kids through age ${AGES.kidsThrough}.`, link: { href: '/groups/kids/', label: 'Kids' } },
      { time: '11 AM', ends: '12:30 PM', name: 'Worship Service', about: "Lively worship and a practical message from God's Word, about 90 minutes." },
    ],
  },
  {
    day: 'Wednesday',
    services: [{ time: '7 PM', ends: '8 PM', name: 'Bible Study', about: `Midweek Bible study. Youth (12–18) meet ${YOUTH_TIME.replace('Wednesdays ', '')}.`, link: { href: '/groups/youth/', label: 'Youth' } }],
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
