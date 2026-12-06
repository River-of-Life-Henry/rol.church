/**
 * Church locations — single source of truth for addresses shown on the site.
 *
 * Henry is the only location listed for now; it is always called
 * "River of Life - Henry". (A Chillicothe location was listed alongside it and
 * removed in Dec 2026; the /chillicothe campus page is separate and stays.
 * To list another campus again, add it to LOCATIONS and to resolveEventLocation.)
 *
 * Every on-site address links to /directions (with an anchor per campus).
 */

export interface ChurchLocation {
  key: 'henry';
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

export const LOCATIONS = [HENRY];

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
 * The church always shows as "River of Life - Henry" and links to /directions;
 * anything else links to Google Maps.
 */
export function resolveEventLocation(location: string | null | undefined): EventLocationDisplay | null {
  const raw = (location || '').trim();
  if (!raw || raw.toUpperCase() === 'TBD') return null;
  const lower = raw.toLowerCase();

  let campus: ChurchLocation | null = null;
  if (lower.includes('425 university') || (lower.includes('river of life') && !lower.includes('chillicothe'))) {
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
