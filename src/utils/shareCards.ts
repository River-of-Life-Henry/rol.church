/**
 * Share cards: the 1200×630 image every page shows when its link is shared
 * (Facebook, Messenger, Instagram DMs, X, LinkedIn, iMessage, WhatsApp, Slack,
 * Discord, Telegram, Signal, Google). One registry for the whole site:
 *
 *   shareCardFor('/about/')     → { key, title, kicker, lines, photo, alt, path, labels }
 *   allShareCards()             → every card (the og/[card].jpg endpoint renders them all)
 *
 * - Pages: their own header photo (PAGE_HERO) and a short kicker line.
 * - Groups: the group's first photo (GROUP_PHOTOS) and its meeting time.
 * - Featured events (the ones with their own page): date, time and place, on
 *   a photo of the event's group (never a Planning Center image, so builds
 *   never call Planning Center).
 * - Anything else: the home card.
 *
 * The file name carries a hash of the card's content (/og/about-1a2b3c4d.jpg),
 * so when a title, time or photo changes, the URL changes and every platform
 * fetches the new picture instead of its cached copy.
 *
 * Rendering is in utils/shareCardImage.ts (satori + resvg + sharp, build only).
 * Tags are written by layouts/Base.astro. Docs: docs/research/social-sharing.md.
 */
import eventsJson from '../data/events.json';
import groupsJson from '../data/groups.json';
import { PHOTOS, PAGE_HERO, groupPhotos } from './pagePhotos';
import { isListedOnWebsite, isUpcoming } from './eventFilters';
import { resolveEventLocation } from './locations';
import { CHURCH } from '../config/church';

/** Bump to re-render every card (changes every hash) after a design change. */
export const SHARE_CARD_VERSION = 1;
export const SHARE_CARD_SIZE = { width: 1200, height: 630 } as const;

export interface ShareCard {
  /** Page path this card belongs to ('/about/') */
  page: string;
  /** File-name stem ('about') */
  key: string;
  /** Big white title on the card (also og:title) */
  title: string;
  /** Gold Dancing Script line above the title */
  kicker: string;
  /** Up to 3 short info lines (times, place) */
  lines: string[];
  /** Local photo under public/ ('/hero/fb_….jpg') */
  photo: string;
  /** og:image:alt / twitter:image:alt */
  alt: string;
  /** Slack/X field pairs (twitter:label1/data1…), e.g. When / Where */
  labels?: [string, string][];
  /** Served path of the image ('/og/about-1a2b3c4d.jpg') */
  path: string;
}

type CardInput = Omit<ShareCard, 'key' | 'path' | 'alt'> & { alt?: string };

const SERVICE_LINE = 'Sundays 10 & 11 AM · Wednesdays 7 PM';
const PLACE_LINE = '425 University Ave, Henry, IL';

/** Pages and their cards. A page missing here gets the home card. */
const PAGE_CARDS: Record<string, Omit<CardInput, 'page'>> = {
  '/': { title: 'River of Life', kicker: 'Welcome home', lines: [SERVICE_LINE, PLACE_LINE], photo: PHOTOS.familyGroup },
  '/about/': { title: 'About River of Life', kicker: 'Where life begins', lines: ['A Pentecostal church in Henry, IL'], photo: PAGE_HERO.about },
  '/about/contact/': { title: 'Contact Us', kicker: "We'd love to hear from you", lines: [CHURCH.phone, PLACE_LINE], photo: PAGE_HERO.contact },
  '/about/pastor/': { title: 'Our Pastors', kicker: 'Andrew & Chelsea Coffield', lines: ['Senior Pastors, River of Life'], photo: '/team/andrew_coffield.jpg' },
  // Pastor Andrew preaching (a frame of the 12/6/2026 service recording)
  '/live/': { title: 'Watch Live', kicker: 'Join us from anywhere', lines: ['Sundays 11 AM · Wednesdays 7 PM Central'], photo: '/hero/stream_20261206_pulpit.jpg' },
  '/give/': { title: 'Give Online', kicker: 'Thank you for your generosity', lines: ['Secure giving through Church Center'], photo: PAGE_HERO.give },
  '/directions/': { title: 'Directions', kicker: 'Find us in Henry', lines: [PLACE_LINE, 'Free parking'], photo: PAGE_HERO.directions },
  '/connect/': { title: 'Connect With Us', kicker: "We're glad you're here", lines: ['Prayer, questions, next steps'], photo: PAGE_HERO.connect },
  '/events/': { title: 'Events', kicker: "What's coming up", lines: ['Everyone is welcome. Bring a friend!'], photo: PAGE_HERO.events },
  '/groups/': { title: 'Groups', kicker: 'Find your people', lines: ['Kids · Youth · Hyphen · Ladies · Men'], photo: PAGE_HERO.groups },
  '/next-steps/': { title: 'Next Steps', kicker: 'Grow with us', lines: ['Foundations · Baptism · Volunteer'], photo: PAGE_HERO.nextSteps },
  '/next-steps/visit/': { title: 'Plan Your Visit', kicker: 'New here? Welcome!', lines: [SERVICE_LINE, PLACE_LINE], photo: PAGE_HERO.visit },
  '/next-steps/foundations/': { title: 'Foundations Class', kicker: 'Step 1', lines: ['Start here at River of Life'], photo: PAGE_HERO.foundations },
  '/next-steps/baptism/': { title: 'Baptism', kicker: 'Step 2', lines: ["In Jesus' name"], photo: PAGE_HERO.baptism },
  '/next-steps/volunteer/': { title: 'Volunteer', kicker: 'Step 3', lines: ['Serve with a team'], photo: PAGE_HERO.volunteer },
  '/chillicothe/': { title: 'Prepare a Place', kicker: 'A new church plant', lines: ['River of Life'], photo: PHOTOS.familyGroup },
};

/** Short, stable hash (FNV-1a, 8 hex chars). */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const keyFor = (page: string) => page.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';

function finish(input: CardInput): ShareCard {
  const key = keyFor(input.page);
  const alt = input.alt ?? `${input.kicker}: ${input.title}${input.lines.length ? '. ' + input.lines.join('. ') : ''}. River of Life, Henry, Illinois.`;
  const h = hash(JSON.stringify([SHARE_CARD_VERSION, input.title, input.kicker, input.lines, input.photo]));
  return { ...input, key, alt, path: `/og/${key}-${h}.jpg` };
}

function chicago(date: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleString('en-US', { timeZone: 'America/Chicago', ...opts });
}

/** Event-name keywords → a fitting photo for that event's card. */
const SEASONAL_PHOTOS: [RegExp, string][] = [
  [/christmas/i, PHOTOS.christmasFamily],
  [/baptism/i, PHOTOS.baptismRiver],
];

/** Cards for featured events (the events that have their own page). */
function eventCards(): ShareCard[] {
  const groups = groupsJson.groups;
  return eventsJson.events
    .filter(e => e.featured && isListedOnWebsite(e) && isUpcoming(e))
    .map(e => {
      const day = chicago(e.startsAt, { weekday: 'long', month: 'long', day: 'numeric' });
      const time = e.allDay ? '' : chicago(e.startsAt, { hour: 'numeric', minute: '2-digit' }).replace(':00', '');
      const where = resolveEventLocation(e.location)?.name ?? '';
      const group = groups.find(g => (e.groups || []).some(eg => String(eg.id) === String(g.id)));
      // Seasonal photo first (a Christmas event gets the Christmas photo), then the group's photo
      const seasonal = SEASONAL_PHOTOS.find(([re]) => re.test(e.name))?.[1];
      const photo = seasonal ?? (group ? groupPhotos(group.slug).photos[0].src : PHOTOS.paintNight);
      const when = time ? `${day} · ${time}` : day;
      return finish({
        page: `/events/${e.slug}/`,
        title: e.name,
        kicker: 'Join us',
        lines: [when, where].filter(Boolean),
        photo,
        labels: [['When', when], ...(where ? [['Where', where] as [string, string]] : [])],
      });
    });
}

/** Cards for every group page. */
function groupCards(): ShareCard[] {
  return groupsJson.groups.map(g => {
    const schedule = (g.schedule || '').replace(/\s+/g, ' ').trim()
      .replace(/(\d)\s*-\s*(\d)/g, '$1–$2')
      .replace(/\s*(am|pm)\b/gi, (_, m) => ` ${m.toUpperCase()}`);
    return finish({
      page: `/groups/${g.slug}/`,
      title: g.name,
      kicker: 'Groups at River of Life',
      lines: schedule && schedule.length <= 48 ? [schedule] : ['Henry, Illinois'],
      photo: groupPhotos(g.slug).photos[0].src,
    });
  });
}

let cache: ShareCard[] | null = null;

/** Every share card on the site. */
export function allShareCards(): ShareCard[] {
  if (!cache) {
    cache = [
      ...Object.entries(PAGE_CARDS).map(([page, c]) => finish({ page, ...c })),
      ...groupCards(),
      ...eventCards(),
    ];
  }
  return cache;
}

/** The card for a page path (falls back to the home card). */
export function shareCardFor(pathname: string): ShareCard {
  const page = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const cards = allShareCards();
  return cards.find(c => c.page === page) ?? cards.find(c => c.page === '/')!;
}
