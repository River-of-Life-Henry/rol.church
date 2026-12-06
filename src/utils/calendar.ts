/**
 * Add-to-calendar helpers (build time).
 *
 * - googleCalendarUrl(): Google Calendar "create event" link
 * - buildIcs(): .ics file text for Apple Calendar / Outlook (downloaded client-side
 *   from a data-ics attribute; see EventList.astro / events/[slug].astro)
 */
import { resolveEventLocation } from './locations';

interface CalEvent {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  allDay?: boolean;
}

// rol.church redirects to Church Center, so calendar entries link to the Church Center calendar
const DEFAULT_URL = 'https://rolhenry.churchcenter.com/calendar';

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** YYYYMMDD of the date in Chicago time */
function chicagoDate(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }).replace(/-/g, '');
}

function addDays(yyyymmdd: string, days: number): string {
  const d = new Date(Date.UTC(+yyyymmdd.slice(0, 4), +yyyymmdd.slice(4, 6) - 1, +yyyymmdd.slice(6, 8) + days));
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

function plainText(html?: string): string {
  return (html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Location text for calendars: campus label + full address, or the PCO location */
function calendarLocation(location?: string): string {
  const loc = resolveEventLocation(location);
  if (!loc) return '';
  if (loc.campus) return `${loc.campus.label}, ${loc.campus.full}`;
  return (location || '').trim();
}

function dates(e: CalEvent): { start: string; end: string; allDay: boolean } {
  const start = new Date(e.startsAt);
  const end = e.endsAt ? new Date(e.endsAt) : new Date(start.getTime() + 60 * 60 * 1000);
  if (e.allDay) {
    const s = chicagoDate(start);
    const last = chicagoDate(end);
    return { start: s, end: addDays(last, 1), allDay: true };
  }
  return { start: utcStamp(start), end: utcStamp(end), allDay: false };
}

export function googleCalendarUrl(e: CalEvent, detailsUrl?: string): string {
  const { start, end } = dates(e);
  const details = [plainText(e.description), detailsUrl || `${DEFAULT_URL}`].filter(Boolean).join('\n\n');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${e.name} | River of Life`,
    dates: `${start}/${end}`,
    details,
    location: calendarLocation(e.location),
    ctz: 'America/Chicago',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function icsEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold lines to 75 octets per RFC 5545 (approximate by characters) */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ' ' + rest.slice(74);
  }
  out.push(rest);
  return out.join('\r\n');
}

export function buildIcs(e: CalEvent, detailsUrl?: string): string {
  const { start, end, allDay } = dates(e);
  const desc = [plainText(e.description), detailsUrl || `${DEFAULT_URL}`].filter(Boolean).join('\n\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//River of Life//rol.church//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.id}@rol.church`,
    `DTSTAMP:${utcStamp(new Date())}`,
    allDay ? `DTSTART;VALUE=DATE:${start}` : `DTSTART:${start}`,
    allDay ? `DTEND;VALUE=DATE:${end}` : `DTEND:${end}`,
    `SUMMARY:${icsEscape(`${e.name} | River of Life`)}`,
    `DESCRIPTION:${icsEscape(desc)}`,
    `LOCATION:${icsEscape(calendarLocation(e.location))}`,
    `URL:${detailsUrl || `${DEFAULT_URL}`}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
