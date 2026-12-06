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
 * recreated, paste the new link into FEED_PATH below.
 */

const FEED_PATH =
  'calendar.planningcenteronline.com/icals/eJwlyDEOgjAUANAEtFSIg4OJc72AMsl3lqQ7mwP5ttU0ltLQ0phwZC8h6vKGt6DTCkiv02qfQK5878JUABVorkSny10CZNTp632CTHnOtujc0EclW6es1PZBgFwaIE_OKBpDznkDNArBWWG0D0r-JouBs40bb0aLNuhO-X_fLWfrQ4XiWFblXDUUDgfs_EQh81jPyC-2_gDeYi4Q7bdfc76a23677ee33bb788dd776ded2e1acacaba';

const webcal = `webcal://${FEED_PATH}`;

/** Subscribe links for the River of Life calendar (formats from PCO's own share dialog). */
export const CHURCH_CALENDAR = {
  /** Apple Calendar (iPhone/Mac) and most desktop apps open webcal:// links */
  apple: webcal,
  google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
  outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(webcal)}`,
  /** Plain https link, for copying into any other calendar app */
  https: `https://${FEED_PATH}`,
} as const;
