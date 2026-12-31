/**
 * Printable month calendar (/print/calendar/<yyyy-mm>/): the data behind
 * components/print/PrintCalendar.astro.
 *
 * Shows event NAMES only (David, 2026-12-18: "remove locations and times"), one
 * name per day the event runs (a 2-day conference shows on both days), from
 * the same events the website lists (src/data/events.json: the River of Life
 * calendar, published, not hidden; isListedOnWebsite()).
 *
 * The "check" copy (/print/calendar/<yyyy-mm>/check/, dev site only) marks
 * each event that is missing something in red, using the same rules as the
 * daily Planning Center calendar check text (pco-calendar-all-day-check):
 * no time (all day), no location, no group.
 *
 * Months: from LAST month (events.json keeps the past 90 days) through the
 * last month events.json fully covers (it syncs 12 weeks ahead), so next month
 * always exists two weeks before the end of this one
 * (Pastor's monthly text links to it then: phonelive/pco-calendar-all-day-check).
 *
 * Static links (David, 2026-12-18): /print/calendar/this_month/, last_month/,
 * next_month/ (and hyphen aliases) are built as the month they mean at build
 * time (Central), and a tiny script on them jumps to the right month if the
 * month has turned since the build (PRINT_ALIASES, monthKeyFrom()).
 */
import eventsJson from '../data/events.json';
import { isListedOnWebsite } from './eventFilters';
import { chicagoDay } from './dates';
import { SPOTS, type SpotKey } from './contentCheck';

export interface PrintEvent {
  id: string;
  name: string;
  /** Group line under the name ("Youth"); empty for church-wide events or when the title names the group */
  group: string;
  /** Block color: featured = gold "Don't miss", group = teal, church-wide = navy */
  kind: 'featured' | 'group' | 'church';
  /** What's missing, for the red "check" copy (empty = nothing) */
  problems: SpotKey[];
}

export interface PrintDay {
  /** yyyy-mm-dd */
  date: string;
  day: number;
  /** false for the leading/trailing days of the neighbouring months */
  inMonth: boolean;
  events: PrintEvent[];
}

/** A multi-day event drawn as one bar across its days in a week (columns 0-6) */
export interface PrintSpan {
  event: PrintEvent;
  start: number;
  end: number;
}

export interface PrintMonth {
  /** "2027-01" (the URL segment) */
  key: string;
  /** "January 2027" */
  title: string;
  /** Sunday-first weeks, 4 to 6 of them */
  weeks: PrintDay[][];
  /** Per week: events running 2+ days of that week (one bar each), top to bottom */
  spans: PrintSpan[][];
  /** Per week, per day: the events that day that aren't in a bar */
  singles: PrintEvent[][][];
}

export interface RawEvent {
  id: string;
  name: string;
  startsAt: string;
  endsAt?: string | null;
  location?: string | null;
  allDay?: boolean;
  tags?: string[];
  groups?: { id: string; name: string }[];
  featured?: boolean;
}

/** True when the group's name (or its singular) already appears in the event title, any case */
const inTitle = (group: string, title: string) => {
  const t = title.toLowerCase(), g = group.toLowerCase().replace(/[’']s$/, '');
  return t.includes(g) || (g.endsWith('s') && t.includes(g.slice(0, -1)));
};
/** "All Church Events" reads as "Everyone" (never printed; marks church-wide events) */
const groupLabel = (g: { name: string }) => (/all church/i.test(g.name) ? 'Everyone' : g.name.trim());

/** When Planning Center events were last synced (printed into the page for the email job) */
export const EVENTS_UPDATED_AT: string = (eventsJson as { updated_at?: string }).updated_at || '';

/** How far ahead scripts/sync_events.rb syncs (keep equal) */
const SYNC_WEEKS_AHEAD = 12;

const pad = (n: number) => String(n).padStart(2, '0');
const key = (y: number, m: number) => `${y}-${pad(m)}`;
/** Days in month m (1-12) */
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Short label for each problem (the check copy shows these under the name) */
export const PROBLEM_LABELS: Partial<Record<SpotKey, string>> = {
  eventTime: 'no time',
  eventLocation: 'no location',
  eventGroup: 'no group',
};

/** Where to fix each problem in Planning Center (from contentCheck SPOTS) */
export function whereToFix(spot: SpotKey): string {
  return SPOTS[spot].where;
}

function problemsFor(e: RawEvent): SpotKey[] {
  const out: SpotKey[] = [];
  if (e.allDay) out.push('eventTime');
  if (!(e.location || '').trim()) out.push('eventLocation');
  if (!(e.groups || []).length) out.push('eventGroup');
  return out;
}

/** Every day (yyyy-mm-dd, Central) an event runs on */
export function eventDays(e: RawEvent): string[] {
  const first = chicagoDay(e.startsAt);
  // An end at exactly midnight belongs to the day before
  const endMs = e.endsAt ? new Date(e.endsAt).getTime() - 1 : new Date(e.startsAt).getTime();
  const last = chicagoDay(Math.max(endMs, new Date(e.startsAt).getTime()));
  const days: string[] = [];
  const d = new Date(`${first}T12:00:00Z`);
  for (let i = 0; i < 62; i++) {
    const s = d.toISOString().slice(0, 10);
    days.push(s);
    if (s >= last) break;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return days;
}

/** The events the website lists, in start order (shared with the Facebook graphics, utils/calendarGraphics.ts) */
export function listedEvents(): RawEvent[] {
  return ((eventsJson as { events: RawEvent[] }).events || [])
    .filter(e => isListedOnWebsite(e) && !(e.tags || []).some(t => /hidden/i.test(t)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Block color: featured = gold, a group's event = teal, church-wide = navy */
export function eventKind(e: RawEvent): PrintEvent['kind'] {
  const groups = (e.groups || []).map(groupLabel);
  return e.featured ? 'featured' : groups.every(g => g === 'Everyone') ? 'church' : 'group';
}

/** Events listed by day (yyyy-mm-dd), in start order */
function eventsByDay(): Map<string, PrintEvent[]> {
  const raw = listedEvents();
  const map = new Map<string, PrintEvent[]>();
  for (const e of raw) {
    const groups = (e.groups || []).map(groupLabel);
    // Group line (David, 2026-12-18): never "Everyone"; skip a group whose name is already
    // in the title ("Regional Hyphen Events" doesn't repeat "Hyphen")
    const title = e.name.trim();
    const shown = groups.filter(g => g !== 'Everyone' && !inTitle(g, title));
    const ev: PrintEvent = {
      id: e.id, name: title, group: shown.join(' · '),
      kind: eventKind(e), problems: problemsFor(e),
    };
    for (const day of eventDays(e)) {
      const list = map.get(day) || [];
      if (!list.some(x => x.id === ev.id)) list.push(ev);
      map.set(day, list);
    }
  }
  return map;
}

/** The month grid for "yyyy-mm" */
export function printMonth(monthKey: string, byDay = eventsByDay()): PrintMonth {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const start = new Date(Date.UTC(y, m - 1, 1 - firstDow, 12));
  const total = Math.ceil((firstDow + daysIn(y, m)) / 7) * 7;
  const days: PrintDay[] = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const inMonth = d.getUTCMonth() === m - 1;
    days.push({ date, day: d.getUTCDate(), inMonth, events: inMonth ? byDay.get(date) || [] : [] });
  }
  const weeks: PrintDay[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const title = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  // Multi-day events become one bar per week (David, 2026-12-18: same-size names need the room)
  const spans: PrintSpan[][] = [];
  const singles: PrintEvent[][][] = [];
  for (const week of weeks) {
    const cols = new Map<string, { event: PrintEvent; days: number[] }>();
    week.forEach((day, i) => day.events.forEach(ev => {
      const c = cols.get(ev.id) || { event: ev, days: [] };
      c.days.push(i);
      cols.set(ev.id, c);
    }));
    const bars = [...cols.values()].filter(c => c.days.length > 1);
    const barIds = new Set(bars.map(b => b.event.id));
    spans.push(bars.map(b => ({ event: b.event, start: Math.min(...b.days), end: Math.max(...b.days) })).sort((a, b) => a.start - b.start));
    singles.push(week.map(day => day.events.filter(ev => !barIds.has(ev.id))));
  }
  return { key: monthKey, title, weeks, spans, singles };
}

/** "yyyy-mm" of the month `offset` months from `now`'s month (Central): -1 last, 0 this, 1 next */
export function monthKeyFrom(offset: number, now: Date = new Date()): string {
  const [y, m] = chicagoDay(now).split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + offset, 1));
  return key(d.getUTCFullYear(), d.getUTCMonth() + 1);
}

/**
 * Static month links (David typed them with underscores; hyphens work too):
 * URL segment -> months from now. Built in pages/print/calendar/[month]/index.astro.
 */
export const PRINT_ALIASES: Record<string, number> = {
  last_month: -1, this_month: 0, next_month: 1,
  'last-month': -1, 'this-month': 0, 'next-month': 1,
};

/**
 * Months that get a printable page: last month (Central; events.json keeps
 * the past 90 days) through the last month the synced events fully cover
 * (SYNC_WEEKS_AHEAD from the build).
 */
export function printMonthKeys(now: Date = new Date()): string[] {
  const covered = chicagoDay(now.getTime() + SYNC_WEEKS_AHEAD * 7 * 86400000);
  const keys: string[] = [];
  for (let i = -1; i < 6; i++) {
    const k = monthKeyFrom(i, now);
    const [yy, mm] = k.split('-').map(Number);
    if (i > 1 && `${k}-${pad(daysIn(yy, mm))}` > covered) break;
    keys.push(k);
  }
  return keys;
}

/** Every problem in a month, one row per event (the check copy's second page) */
export function monthProblems(month: PrintMonth): { event: PrintEvent; dates: string[] }[] {
  const rows = new Map<string, { event: PrintEvent; dates: string[] }>();
  for (const week of month.weeks) for (const day of week) for (const ev of day.events) {
    if (!ev.problems.length) continue;
    const row = rows.get(ev.id) || { event: ev, dates: [] };
    row.dates.push(day.date);
    rows.set(ev.id, row);
  }
  return [...rows.values()];
}

/**
 * "Jan 3–10; Jan 22" from sorted yyyy-mm-dd days (consecutive days become a range).
 */
export function dateRanges(days: string[]): string {
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const next = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const out: string[] = [];
  let start = days[0];
  let prev = days[0];
  for (const d of [...days.slice(1), '']) {
    if (d && d === next(prev)) { prev = d; continue; }
    out.push(start === prev ? fmt(start) : `${fmt(start)}–${new Date(`${prev}T12:00:00Z`).getUTCDate()}`);
    start = d; prev = d;
  }
  return out.join('; ');
}
