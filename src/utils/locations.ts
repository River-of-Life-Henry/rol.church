/**
 * Church locations — single source of truth for addresses shown on the site.
 *
 * Henry is the current campus. Chillicothe (the former Chillicothe Assembly of God
 * building) is "Coming Soon" — show the ComingSoon badge next to it everywhere.
 * When it opens, set comingSoon: false.
 *
 * Every on-site address links to /directions (with an anchor per campus).
 */

export interface ChurchLocation {
  key: 'henry' | 'chillicothe';
  /** Name used when giving directions, e.g. on events: "River of Life - Henry" */
  label: string;
  city: string;
  street: string;
  cityStateZip: string;
  full: string;
  directionsUrl: string;
  mapsUrl: string;
  mapEmbedUrl: string;
  comingSoon: boolean;
}

function build(loc: Omit<ChurchLocation, 'full' | 'mapsUrl' | 'mapEmbedUrl'>): ChurchLocation {
  const full = `${loc.street}, ${loc.cityStateZip}`;
  const q = encodeURIComponent(full);
  return {
    ...loc,
    full,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${q}`,
    mapEmbedUrl: `https://www.google.com/maps?q=${q}&output=embed`,
  };
}

export const HENRY = build({
  key: 'henry',
  label: 'River of Life - Henry',
  city: 'Henry',
  street: '425 University Ave',
  cityStateZip: 'Henry, IL 61537',
  directionsUrl: '/directions#henry',
  comingSoon: false,
});

export const CHILLICOTHE = build({
  key: 'chillicothe',
  label: 'River of Life - Chillicothe',
  city: 'Chillicothe',
  street: '422 W Truitt Ave',
  cityStateZip: 'Chillicothe, IL 61523',
  directionsUrl: '/directions#chillicothe',
  comingSoon: true,
});

export const LOCATIONS = [HENRY, CHILLICOTHE];

export interface EventLocationDisplay {
  /** Short name shown on cards, e.g. "River of Life - Henry" or "Swanee's" */
  name: string;
  /** Street address for detail views ('' if unknown) */
  address: string;
  url: string;
  external: boolean;
  campus: ChurchLocation | null;
}

/**
 * Resolve a Planning Center location string ("Name - Address" or
 * "River of Life - Henry - 425 University Ave, ...") for display.
 * Church campuses always show "River of Life - Henry"/"- Chillicothe" and link
 * to that campus on /directions; anything else links to Google Maps.
 */
export function resolveEventLocation(location: string | null | undefined): EventLocationDisplay | null {
  const raw = (location || '').trim();
  if (!raw || raw.toUpperCase() === 'TBD') return null;
  const lower = raw.toLowerCase();

  let campus: ChurchLocation | null = null;
  if (lower.includes('chillicothe') && (lower.includes('river of life') || lower.includes('truitt'))) {
    campus = CHILLICOTHE;
  } else if (lower.includes('river of life') || lower.includes('425 university')) {
    campus = HENRY;
  }
  if (campus) {
    return { name: campus.label, address: campus.full, url: campus.directionsUrl, external: false, campus };
  }

  const parts = raw.split(' - ');
  const name = parts[0].trim();
  const address = parts.length > 1 ? parts.slice(1).join(' - ').trim() : '';
  return {
    name,
    address,
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(raw)}`,
    external: true,
    campus: null,
  };
}
