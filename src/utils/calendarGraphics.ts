/**
 * Facebook calendar graphics (/social/calendar/<yyyy-mm>/): which designs exist
 * and the month's events as a short list. Drawing is in calendarGraphicImage.ts;
 * docs in docs/social-calendar.md.
 *
 * Same months and same events as the printable calendar (printCalendar.ts), but
 * a list for a phone screen instead of a grid for paper:
 *   - an event on back-to-back days is one row ("4–9")
 *   - in a busy month, a weekly event is one row ("also 10, 17")
 *   - an event outside Henry shows its town, never a street address (some are homes)
 *   - an all-day event shows no time (in Planning Center that means nobody set one)
 */
import { chicago, chicagoDay } from './dates';
import { eventDays, eventKind, listedEvents, printMonth, type PrintEvent, type RawEvent } from './printCalendar';
import { HENRY } from './locations';

/** 4:5 is the tallest picture Facebook shows whole in the feed; under its 2048px limit, so it isn't resized. */
export const GRAPHIC_SIZE = { width: 1632, height: 2040, dpi: 300 } as const;

export interface CalendarGraphic {
  id: string;
  name: string;
  about: string;
  /** Has smiling photos (five do, five don't: David, 2026-12-31) */
  photos: boolean;
}

export const CALENDAR_GRAPHICS: CalendarGraphic[] = [
  { id: '01-timeline', name: 'Timeline', about: 'Month down the side, dates on a line', photos: true },
  { id: '02-photo-top', name: 'Photo Top', about: 'Wide photo over a navy banner', photos: true },
  { id: '03-photo-bottom', name: 'Photo Bottom', about: 'Dates first, photo below', photos: true },
  { id: '04-evening', name: 'Evening', about: 'Navy, with the photo fading in', photos: true },
  { id: '05-snapshots', name: 'Snapshots', about: 'Three photos over the list', photos: true },
  { id: '06-blocks', name: 'Color Blocks', about: 'Matches the printed calendar', photos: false },
  { id: '07-month-view', name: 'Month View', about: 'Small calendar and a list', photos: false },
  { id: '08-big-month', name: 'Big Month', about: 'Large type, one line per event', photos: false },
  { id: '09-week-by-week', name: 'Week by Week', about: 'Events grouped by week', photos: false },
  { id: '10-date-cards', name: 'Date Cards', about: 'A card for every event', photos: false },
];

/** Served path; the file name is what people see after downloading. */
export const graphicFile = (monthKey: string, id: string) => `river-of-life-calendar-${monthKey}-${id}`;
export const graphicPath = (monthKey: string, id: string, ext: 'png' | 'jpg') => `/social/calendar/${monthKey}/${graphicFile(monthKey, id)}.${ext}`;

export interface AgendaRow {
  name: string;
  kind: PrintEvent['kind'];
  /** Days of this month it covers, first and last */
  first: number;
  last: number;
  /** "4" or "4–9" */
  date: string;
  /** "Sat" or "Mon–Sat" */
  weekday: string;
  /** "2 PM"; empty when there's no single time */
  time: string;
  /** Extra facts: town, other dates */
  notes: string[];
}

/** More rows than this and weekly events fold into one row */
const FOLD_ABOVE = 12;

const dayNumber = (d: string) => Number(d.slice(8));
const weekday = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
const shortDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const plusDay = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };

/** "Bloomington" from "…, Bloomington, IL 61704, USA"; empty for Henry or no address */
export function townOf(location?: string | null): string {
  const town = (location || '').match(/([^,]+),\s*[A-Z]{2}\s+\d{5}/)?.[1].trim() || '';
  return town === HENRY.city ? '' : town;
}

/** The month's events, one row each, in date order */
export function monthAgenda(monthKey: string, events: RawEvent[] = listedEvents()): AgendaRow[] {
  interface Run { e: RawEvent; days: string[]; events: number }
  const runs: Run[] = [];
  for (const e of events) {
    const days = eventDays(e);
    if (!days.some(d => d.startsWith(monthKey))) continue;
    // The same event entered once per day (a week of revival) is one run
    const before = runs.find(r => r.e.name.trim() === e.name.trim() && plusDay(r.days[r.days.length - 1]) === days[0]);
    if (before) { before.days.push(...days); before.events++; } else runs.push({ e, days: [...days], events: 1 });
  }
  const weekly = new Map<string, Run[]>();
  for (const r of runs) {
    const k = [r.e.name.trim(), r.days.length > 1 ? r.days[0] : weekday(r.days[0]), r.e.allDay ? '' : r.e.startsAt.slice(11, 16), townOf(r.e.location)].join('|');
    weekly.set(k, [...(weekly.get(k) || []), r]);
  }
  const fold = runs.length > FOLD_ABOVE;
  const rows = (fold ? [...weekly.values()] : runs.map(r => [r])).map((same): AgendaRow => {
    const { e, days } = same[0];
    const inMonth = days.filter(d => d.startsWith(monthKey));
    const a = inMonth[0], b = inMonth[inMonth.length - 1];
    const lastDay = days[days.length - 1];
    const town = townOf(e.location);
    return {
      name: e.name.trim(), kind: eventKind(e),
      first: dayNumber(a), last: dayNumber(b),
      date: a === b ? `${dayNumber(a)}` : `${dayNumber(a)}–${dayNumber(b)}`,
      weekday: a === b ? weekday(a) : `${weekday(a)}–${weekday(b)}`,
      time: days.length > 1 || e.allDay || chicagoDay(e.startsAt) !== a ? '' : chicago(e.startsAt, { hour: 'numeric', minute: '2-digit' }).replace(':00', ''),
      notes: [
        ...(town ? [`in ${town}`] : []),
        ...(lastDay > b ? [`through ${shortDate(lastDay)}`] : []),
        ...(same.length > 1 ? [`also ${same.slice(1).map(r => dayNumber(r.days[0])).join(', ')}`] : []),
      ],
    };
  });
  return rows.sort((x, y) => x.first - y.first);
}

/** Alt text: the whole list in words */
export function agendaText(monthKey: string): string {
  const rows = monthAgenda(monthKey);
  return `River of Life events for ${printMonth(monthKey).title}: ` +
    (rows.map(r => `${r.date} ${r.name}, ${[[r.weekday, r.time].filter(Boolean).join(' '), ...r.notes].join(', ')}`).join('; ') || 'none listed yet') + '.';
}
