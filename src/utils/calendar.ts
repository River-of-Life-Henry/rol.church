/**
 * The River of Life calendar feed (used by AddToCalendar.astro).
 *
 * "Add to Calendar" subscribes people to the whole church calendar rather than
 * adding one event, so new and changed events show up on their own.
 *
 * The feed is hosted and served by Planning Center Calendar (calendar apps
 * re-check it about hourly). It was created in PCO Calendar → Events →
 * Actions → Share events → iCal feed, named "River of Life Church Calendar":
 *   - Calendars: River of Life (the same calendar the website shows)
 *   - Church Center filter: Listed on the calendar page (published, not link-only)
 *   - Feeds: Calendar + Event Request Form
 *   - Notes, rooms and resources: not included
 *   - Schedule: public times only
 * Manage or revoke it on PCO Calendar's iCal feeds page. If it is ever
 * recreated, paste the new link into FEED_PATH below and in design/church-center/pco/pages.js,
 * then redeploy the subscribe page (infra/CLAUDE.md, "ca.rol.church").
 */

const FEED_PATH =
  'calendar.planningcenteronline.com/icals/eJwlyDEOgjAUANAEtFSIg4OJc72AMsl3lqQ7mwP5ttU0ltLQ0phwZC8h6vKGt6DTCkiv02qfQK5878JUABVorkSny10CZNTp632CTHnOtujc0EclW6es1PZBgFwaIE_OKBpDznkDNArBWWG0D0r-JouBs40bb0aLNuhO-X_fLWfrQ4XiWFblXDUUDgfs_EQh81jPyC-2_gDeYi4Q7bdfc76a23677ee33bb788dd776ded2e1acacaba';

const webcal = `webcal://${FEED_PATH}`;

/**
 * The subscribe page (infra/calendar-subscribe/, deployed separately). The website and
 * Church Center send every option through it, so subscribing works the same everywhere:
 * Apple devices go straight to Apple's "Add Subscription Calendar", computers straight to
 * Google Calendar, phones get Google's steps, and other apps get a copy button.
 */
const SUBSCRIBE_PAGE = 'https://ca.rol.church/';

/**
 * Where every "Subscribe" / "Add to Calendar" on the website goes (David, 2026-12-14):
 * the same subscribe page Church Center links to, one tap, no menu.
 */
export const CALENDAR_SUBSCRIBE_URL = SUBSCRIBE_PAGE;

/** Subscribe links for the River of Life calendar. Keep the same as CAL in design/church-center/pco/pages.js. */
export const CHURCH_CALENDAR = {
  apple: SUBSCRIBE_PAGE,
  google: `${SUBSCRIBE_PAGE}?google`,
  outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(webcal)}`,
  /** Any other calendar app: copy the feed's link */
  other: `${SUBSCRIBE_PAGE}?copy`,
} as const;

/**
 * Printable calendar for the current month (David, 2026-12-18): a static link that forwards to
 * /print/calendar/<yyyy-mm>/ for this month (Central time). Used by PrintCalendarButton
 * (events page) and the Church Center Events page card.
 */
export const PRINT_CALENDAR_URL = '/print/calendar/this_month/';
