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
 * Months: from this month through the last month events.json fully covers
 * (it syncs 12 weeks ahead), so next month always exists two weeks before the
 * end of this one (scripts/monthly_calendar_email.rb prints it then).
 */
import eventsJson from '../data/events.json';
import { isListedOnWebsite } from './eventFilters';
import { chicagoDay } from './dates';
import { SPOTS, type SpotKey } from './contentCheck';

export interface PrintEvent {
  id: string;
  name: string;
  /** Group line under the name ("Youth", "Everyone"); no times or locations */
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

export interface PrintMonth {
  /** "2027-01" (the URL segment) */
  key: string;
  /** "January 2027" */
  title: string;
  /** Sunday-first weeks, 4 to 6 of them */
  weeks: PrintDay[][];
}

interface RawEvent {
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

/** "All Church Events" reads as "Everyone" (as on the old block calendar) */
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
function eventDays(e: RawEvent): string[] {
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

/** Events listed by day (yyyy-mm-dd), in start order */
function eventsByDay(): Map<string, PrintEvent[]> {
  const raw = ((eventsJson as { events: RawEvent[] }).events || [])
    .filter(e => isListedOnWebsite(e) && !(e.tags || []).some(t => /hidden/i.test(t)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const map = new Map<string, PrintEvent[]>();
  for (const e of raw) {
    const groups = (e.groups || []).map(groupLabel);
    const churchWide = !groups.length || groups.every(g => g === 'Everyone');
    const ev: PrintEvent = {
      id: e.id, name: e.name.trim(), group: groups.join(' · '),
      kind: e.featured ? 'featured' : churchWide ? 'church' : 'group', problems: problemsFor(e),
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
  return { key: monthKey, title, weeks };
}

/**
 * Months that get a printable page: this month (Central) through the last
 * month the synced events fully cover (SYNC_WEEKS_AHEAD from the build).
 */
export function printMonthKeys(now: Date = new Date()): string[] {
  const [y, m] = chicagoDay(now).split('-').map(Number);
  const covered = chicagoDay(now.getTime() + SYNC_WEEKS_AHEAD * 7 * 86400000);
  const keys: string[] = [];
  for (let i = 0; i < 6; i++) {
    const yy = y + Math.floor((m - 1 + i) / 12);
    const mm = ((m - 1 + i) % 12) + 1;
    const lastDay = `${key(yy, mm)}-${pad(daysIn(yy, mm))}`;
    if (i > 0 && lastDay > covered) break;
    keys.push(key(yy, mm));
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
