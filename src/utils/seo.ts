/**
 * SEO helpers — the one place that builds search/AI metadata from the central
 * church facts (config/church.ts, utils/locations.ts):
 *
 *   siteGraph()            schema.org @graph on every page: WebSite, Organization
 *                          and the Church (place of worship), linked by @id
 *   ids                    the @id of each node, for pages that reference them
 *                          (e.g. an Event's organizer, the pastor's worksFor)
 *   absoluteUrl(path)      https://rol.church/… with a trailing slash for pages
 *   metaDescription(text)  plain text trimmed to ≤155 characters at a word
 *                          boundary (never mid-word), for <meta name="description">
 *   descriptionHtml(html, top)  a Planning Center description, its headings moved
 *                          below the page's own (Planning Center's "Heading" is an <h1>)
 *
 * Rules (docs/conventions.md, docs/research/seo.md): no self-serving review
 * markup, no Event markup for weekly services, nothing about Chillicothe, say
 * "Pentecostal" (never "Apostolic").
 */
import { CHURCH, SITE_URL, SOCIAL, SERVICE_TIMES } from '../config/church';
import { postalAddress } from './locations';

export const ids = {
  website: `${SITE_URL}/#website`,
  organization: `${SITE_URL}/#organization`,
  church: `${SITE_URL}/#church`,
  pastor: `${SITE_URL}/about/pastor/#andrew-coffield`,
} as const;

/** Absolute URL on the canonical domain. Page paths get a trailing slash. */
export function absoluteUrl(path: string): string {
  const url = new URL(path, SITE_URL);
  const isFile = /\.[a-z0-9]+$/i.test(url.pathname);
  if (!isFile && !url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

/** Plain text (HTML stripped, whitespace collapsed) trimmed to `max` characters at a word boundary. */
export function metaDescription(text: string, max = 155): string {
  const plain = text.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  const sentence = cut.lastIndexOf('. ');
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\-–—]$/, '') + '…';
}

/**
 * A Planning Center description, ready for set:html. Its editor's "Heading" button
 * writes <h1>, but a page has one <h1> (its title; scripts/check-seo.mjs fails the
 * deploy otherwise), so every heading moves down: <h1> becomes <h{top}>, <h2> the
 * next level, and so on, to <h6> at most. Use this for every synced description.
 */
export function descriptionHtml(html: string, top: number): string {
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/gi, (_, slash, level) => `<${slash}h${Math.min(6, Number(level) + top - 1)}`);
}

/** "10:00" style 24-hour time from "10 AM" / "7 PM". */
function to24h(time: string): string {
  const m = time.match(/^(\d+)(?::(\d+))?\s*(AM|PM)$/i);
  if (!m) return time;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${m[2] || '00'}`;
}

/** Hours, one entry per gathering (David, 2026-12-21: Sunday 10–10:45 and 11–12:30). Google, Apple and Bing listings say the same. */
function openingHours() {
  return SERVICE_TIMES.flatMap(day => day.services.map(service => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: `https://schema.org/${day.day}`,
    opens: to24h(service.time),
    closes: to24h(service.ends),
  })));
}

/** The site-wide JSON-LD @graph (WebSite + Organization + Church). */
export function siteGraph() {
  const address = postalAddress(CHURCH.location);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': ids.website,
        url: absoluteUrl('/'),
        name: CHURCH.name,
        alternateName: CHURCH.alternateNames,
        publisher: { '@id': ids.organization },
        inLanguage: 'en-US',
      },
      {
        '@type': 'Organization',
        '@id': ids.organization,
        name: CHURCH.name,
        alternateName: CHURCH.alternateNames,
        description: CHURCH.description,
        slogan: CHURCH.slogan,
        url: absoluteUrl('/'),
        logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') },
        image: absoluteUrl(CHURCH.shareImage),
        email: CHURCH.email,
        telephone: CHURCH.phoneIntl,
        // The organization's mailing address is the PO Box (checks, mail); the Church place keeps the street
        address: CHURCH.mailingPoBox ? {
          '@type': 'PostalAddress', postOfficeBoxNumber: CHURCH.mailingPoBox,
          addressLocality: CHURCH.location.city, addressRegion: CHURCH.location.state,
          postalCode: CHURCH.location.zip, addressCountry: 'US',
        } : address,
        location: { '@id': ids.church },
        memberOf: { '@type': 'Organization', name: CHURCH.fellowship.name, alternateName: CHURCH.fellowship.short, url: CHURCH.fellowship.url },
        employee: [{ '@id': ids.pastor }],
        sameAs: [SOCIAL.facebook, SOCIAL.youtube, CHURCH.mapsPlaceUrl],
      },
      {
        '@type': 'Church',
        '@id': ids.church,
        name: CHURCH.location.label,
        description: CHURCH.description,
        url: absoluteUrl('/'),
        telephone: CHURCH.phoneIntl,
        address,
        geo: { '@type': 'GeoCoordinates', ...CHURCH.geo },
        hasMap: CHURCH.mapsPlaceUrl,
        isAccessibleForFree: true,
        publicAccess: true,
        image: absoluteUrl(CHURCH.shareImage),
        openingHoursSpecification: openingHours(),
      },
    ],
  };
}
