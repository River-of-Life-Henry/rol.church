/*
 * River of Life · Church Center pages as code (Planning Center Publishing)
 * =======================================================================
 * Builds the Church Center pages (Home, Next Steps, Subscribe To ROL Calendar, Events, Groups, Prepare a Place),
 * graphics only (Events also has Planning Center's live Registrations and Calendar blocks), and SAVES THEM AS DRAFTS. It never publishes:
 * publishing is a human step in Publishing → Content → Pages → (page) → Publish.
 *
 * Full reference: design/church-center/API.md
 *
 * HOW TO RUN
 *   1. Log in to https://publishing.planningcenteronline.com (any Publishing page).
 *   2. Open DevTools → Console, paste this whole file, press Enter.
 *   3. Run what you need, e.g.
 *        await ROLCC.saveDraft('home')        // one page
 *        await ROLCC.saveAll()                // every page in PAGES
 *        await ROLCC.uploadImage('https://dev.rol.church/preview/social/img/tile-give.jpg')
 *   4. Check the draft in the block editor, then Publish there.
 *
 * Planning Center has no public API for Church Center pages; this uses the
 * same session-authenticated endpoints the block editor uses (/~api/publishing/v2,
 * /rails/active_storage). Be gentle: the church's login gets rate-limited if
 * one machine sends too many requests.
 */
(() => {
  const CC = 'https://rolhenry.churchcenter.com';
  const page = (slug) => `${CC}/pages/${slug}`;
  const form = (id) => `${CC}/people/forms/${id}`;

  // People forms (same ids as FORMS in src/config/church.ts)
  const FORMS = { connect: 1048900, visit: 1102408, foundations: 1102413, baptism: 1102414, volunteer: 1102447, contact: 1102449, prayer: 1112381 };

  // Subscribe feed (same as FEED_PATH in src/utils/calendar.ts)
  const FEED = 'calendar.planningcenteronline.com/icals/eJwlyDEOgjAUANAEtFSIg4OJc72AMsl3lqQ7mwP5ttU0ltLQ0phwZC8h6vKGt6DTCkiv02qfQK5878JUABVorkSny10CZNTp632CTHnOtujc0EclW6es1PZBgFwaIE_OKBpDznkDNArBWWG0D0r-JouBs40bb0aLNuhO-X_fLWfrQ4XiWFblXDUUDgfs_EQh81jPyC-2_gDeYi4Q7bdfc76a23677ee33bb788dd776ded2e1acacaba';
  const CAL = {
    // ca.rol.church = the subscribe page (infra/calendar-subscribe/); the website uses the same links
    apple: 'https://ca.rol.church/',
    google: 'https://ca.rol.church/?google',
    other: 'https://ca.rol.church/?copy',
    outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(`webcal://${FEED}`)}`,
  };

  const LINKS = {
    // Give: Offering (General) fund, Monthly preselected (same as GIVING_URL in src/config/church.ts;
    // /giving/to/<fund-slug> picks the fund, ?recurring=monthly picks Monthly; ?recurring=true = Weekly)
    give: `${CC}/giving/to/offering-general?recurring=monthly`,
    youtube: 'https://www.youtube.com/@rol-henry',
    googleReview: 'https://g.page/r/CdJKOcIPSdp8EAE/review',
    directions: 'https://www.google.com/maps/dir/?api=1&destination=425+University+Ave%2C+Henry%2C+IL+61537',
    // The website's printable calendar: forwards to the current month (Central time) when opened.
    // The ONE Church Center link to the website besides ca.rol.church (David, 2026-12-18: "add printable
    // calendar to calendar page in church center"). dev.rol.church until the site launches: rol.church
    // 301-redirects to Church Center today (infra/CLAUDE.md), so change this when the site moves.
    printCalendar: 'https://dev.rol.church/print/calendar/this_month/',
    // Prepare a Place Revival (Jan 3-10, 2027) signups, kept in Planning Center Registrations.
    // TODO(revival signups): swap these three for the real signup URLs when the Registrations exist
    // (https://rolhenry.churchcenter.com/registrations/events/<id>), then saveDraft('prepare-a-place').
    revivalWork: `${CC}/registrations/events/4109095`, // Registrations: Prepare a Place Revival: Work Shifts (draft until opened)
    revivalMeals: `${CC}/registrations/events/4109113`, // Registrations: Meals (draft until opened)
    revivalPrep: `${CC}/registrations/events/4109122`, // Registrations: Saturday Prep Crew Jan 2 (draft until opened)
  };

  // Uploaded images, SQUARE (the first set): file name → active_storage_blob_id (uploaded 2026-12-07 from
  // design/church-center/out/ via dev.rol.church/preview/social/img/).
  // To change a graphic: re-render it, deploy, ROLCC.uploadImage(url) → put the new id here.
  const IMAGES = {
    'home-header.jpg': 2414190,
    'plan-your-visit.jpg': 2409351,
    'tile-watch-live.jpg': 2409360,
    'tile-events.jpg': 2409356,
    'tile-groups.jpg': 2409357,
    'tile-give.jpg': 2409348,
    'tile-prayer.jpg': 2409359,
    'tile-next-steps.jpg': 2409358,
    'subscribe-calendar.jpg': 2414167,
    'events-subscribe.jpg': 2411913,
    'events-groups.jpg': 2411914,
    'groups-header.jpg': 2412355,
    'group-kids.jpg': 2414179,
    'group-youth.jpg': 2412357,
    'group-hyphen.jpg': 2412358,
    'group-ladies.jpg': 2412359,
    'group-men.jpg': 2412360,
    'group-sages.jpg': 2412593,
    'groups-see-all.jpg': 2412362,
    'google-review.jpg': 2414170,
    'next-steps-header.jpg': 2409365, // 2026-12-07 v2 (sentence in the graphic)
    'step-foundations.jpg': 2409353,
    'step-baptism.jpg': 2409352,
    'step-volunteer.jpg': 2409354,
    'find-us.jpg': 2409364,
    'service-times.jpg': 2409366,
    'contact-us.jpg': 2409367,
    'subscribe-header.jpg': 2414177,
    'subscribe-apple.jpg': 2409369,
    'subscribe-google.jpg': 2409370,
    'subscribe-outlook.jpg': 2409371,
    'subscribe-other.jpg': 2409372,
    'see-all-events.jpg': 2409373,
  };

  // CURRENT (on all five drafts): option 1, slant 4.5%, ALL FOUR corners rounded (David 2026-12-09:
  // round the two sharp slant tips too; shape.py ROUND_TIPS), re-rendered from graphics.json (latest
  // photos and framing). Uploaded from dev.rol.church/preview/cc-upload/shaped/. Ready to publish.
  // 2026-12-09 (David: "ensure we have padding after the slant"): every word, logo and button sits
  // 3% of the width inside the cut shape (render.cjs checks it); choice cards 1920×480.
  // 2026-12-09 (later): tile-watch-live re-uploaded with a cleaner preaching frame (11/29 "Sons of
  // God", photos/stream_20261129_pulpit.jpg) → 2416497 (was 2414638, the 12/6 "The Branch" frame).
  // Same day: new photos (sent by David) for tile-give (photos/give_20261209_friends.jpg) → 2416514
  // (was 2414641) and connect-card (photos/connect_20261209_friends.jpg, fill 0.55) → 2416515 (was 2414671).
  // Later 2026-12-09: Watch Live photo from David (photos/stream_20261209_pulpit-standing.jpg) and one title
  // size (150px) on all six tiles → tiles re-uploaded 2416523-2416528 (Home draft).
  // 2026-12-10: subscribe-other says "Copy the calendar link" → 2417982 (was 2414669).
  // 2026-12-11: one button text size (56px) on every banner → the 15 banners with a button re-uploaded,
  // 2419203-2419217 (Home, Next Steps, Groups published). The set before: IMAGES_SHAPED_BTN_MIXED.
  // 2026-12-11 (later): group-hyphen has a new photo (three friends at the picnic) → 2419579
  // (was 2419213), saved to the Groups draft; not published yet.
  const IMAGES_SHAPED = {
    'home-header.jpg': 2414636, 'plan-your-visit.jpg': 2419203, 'tile-watch-live.jpg': 2416523,
    'tile-events.jpg': 2416524, 'tile-groups.jpg': 2416525, 'tile-give.jpg': 2416526,
    'tile-prayer.jpg': 2416527, 'tile-next-steps.jpg': 2416528, 'subscribe-calendar.jpg': 2419208,
    'find-us.jpg': 2419209, 'google-review.jpg': 2419217, 'events-subscribe.jpg': 2414648,
    'events-groups.jpg': 2414649, 'groups-header.jpg': 2414650, 'group-kids.jpg': 2419211,
    'group-youth.jpg': 2419212, 'group-hyphen.jpg': 2419579, 'group-ladies.jpg': 2419214,
    'group-men.jpg': 2419215, 'group-sages.jpg': 2419216, 'groups-see-all.jpg': 2414658,
    'next-steps-header.jpg': 2414659, 'step-foundations.jpg': 2419205, 'step-baptism.jpg': 2419206,
    'step-volunteer.jpg': 2419207, 'service-times.jpg': 2414663, 'contact-us.jpg': 2419210,
    'subscribe-header.jpg': 2414665, 'subscribe-apple.jpg': 2414666, 'subscribe-google.jpg': 2414667,
    'subscribe-outlook.jpg': 2414668, 'subscribe-other.jpg': 2417982, 'see-all-events.jpg': 2414670,
    'connect-card.jpg': 2419204,
    'print-calendar.jpg': 2432853, // 2026-12-18: Events page, last card (Print Calendar)
    // 2026-12-18: Prepare a Place Revival page + its Home card (drafts)
    'home-revival.jpg': 2432941, 'pap-header.jpg': 2432942, 'pap-work-shift.jpg': 2432943, 'pap-meal.jpg': 2432944,
    'pap-prep.jpg': 2432946, 'pap-vision-sunday.jpg': 2432947, 'pap-work-days.jpg': 2432948, 'pap-prayer-night.jpg': 2432949,
    'pap-celebration.jpg': 2432950, 'pap-why-vision.jpg': 2432951, 'pap-why-unity.jpg': 2432952, 'pap-why-prayer.jpg': 2432953,
    'pap-why-sacrifice.jpg': 2432954, 'pap-projects.jpg': 2432955, 'pap-kids.jpg': 2432981, 'pap-contact.jpg': 2432957,
  };
  // BACKUP: before 2026-12-11, button text differed from banner to banner.
  const IMAGES_SHAPED_BTN_MIXED = {
    'home-header.jpg': 2414636, 'plan-your-visit.jpg': 2414637, 'tile-watch-live.jpg': 2416523,
    'tile-events.jpg': 2416524, 'tile-groups.jpg': 2416525, 'tile-give.jpg': 2416526,
    'tile-prayer.jpg': 2416527, 'tile-next-steps.jpg': 2416528, 'subscribe-calendar.jpg': 2414645,
    'find-us.jpg': 2414646, 'google-review.jpg': 2414647, 'events-subscribe.jpg': 2414648,
    'events-groups.jpg': 2414649, 'groups-header.jpg': 2414650, 'group-kids.jpg': 2414651,
    'group-youth.jpg': 2414652, 'group-hyphen.jpg': 2414653, 'group-ladies.jpg': 2414654,
    'group-men.jpg': 2414655, 'group-sages.jpg': 2414656, 'groups-see-all.jpg': 2414658,
    'next-steps-header.jpg': 2414659, 'step-foundations.jpg': 2414660, 'step-baptism.jpg': 2414661,
    'step-volunteer.jpg': 2414662, 'service-times.jpg': 2414663, 'contact-us.jpg': 2414664,
    'subscribe-header.jpg': 2414665, 'subscribe-apple.jpg': 2414666, 'subscribe-google.jpg': 2414667,
    'subscribe-outlook.jpg': 2414668, 'subscribe-other.jpg': 2417982, 'see-all-events.jpg': 2414670,
    'connect-card.jpg': 2416515,
  };
  // BACKUP: the same look before the clear-space fix (logo tight, "Come see us" clipped), 2026-12-09.
  const IMAGES_SHAPED_TIGHT = {
    'home-header.jpg': 2414508, 'plan-your-visit.jpg': 2414509, 'tile-watch-live.jpg': 2414510,
    'tile-events.jpg': 2414511, 'tile-groups.jpg': 2414512, 'tile-give.jpg': 2414513,
    'tile-prayer.jpg': 2414514, 'tile-next-steps.jpg': 2414515, 'subscribe-calendar.jpg': 2414516,
    'find-us.jpg': 2414517, 'google-review.jpg': 2414518, 'events-subscribe.jpg': 2414519,
    'events-groups.jpg': 2414520, 'groups-header.jpg': 2414521, 'group-kids.jpg': 2414522,
    'group-youth.jpg': 2414523, 'group-hyphen.jpg': 2414524, 'group-ladies.jpg': 2414525,
    'group-men.jpg': 2414526, 'group-sages.jpg': 2414527, 'groups-see-all.jpg': 2414528,
    'next-steps-header.jpg': 2414529, 'step-foundations.jpg': 2414530, 'step-baptism.jpg': 2414531,
    'step-volunteer.jpg': 2414532, 'service-times.jpg': 2414533, 'contact-us.jpg': 2414534,
    'subscribe-header.jpg': 2414535, 'subscribe-apple.jpg': 2414536, 'subscribe-google.jpg': 2414537,
    'subscribe-outlook.jpg': 2414538, 'subscribe-other.jpg': 2414539, 'see-all-events.jpg': 2414540,
    'connect-card.jpg': 2414541,
  };
  // BACKUP: OPTION 2 (2026-12-09, on the drafts briefly; David: "I don't like that, go back"): a plain
  // rectangular photo whose edges fade to transparent, words on a slanted navy card (render.cjs
  // STYLE=photo). Every set is kept (files: design/church-center/versions/); switch with
  // ROLCC.useImages(ROLCC.<SET>); await ROLCC.saveAll(). THE DRAFTS USE IMAGES_SHAPED (below).
  const IMAGES_PHOTO = {
    'home-header.jpg': 2414423, 'plan-your-visit.jpg': 2414424, 'tile-watch-live.jpg': 2414425,
    'tile-events.jpg': 2414426, 'tile-groups.jpg': 2414427, 'tile-give.jpg': 2414428,
    'tile-prayer.jpg': 2414429, 'tile-next-steps.jpg': 2414430, 'subscribe-calendar.jpg': 2414432,
    'find-us.jpg': 2414433, 'google-review.jpg': 2414434, 'events-subscribe.jpg': 2414435,
    'events-groups.jpg': 2414436, 'groups-header.jpg': 2414437, 'group-kids.jpg': 2414438,
    'group-youth.jpg': 2414439, 'group-hyphen.jpg': 2414440, 'group-ladies.jpg': 2414441,
    'group-men.jpg': 2414442, 'group-sages.jpg': 2414443, 'groups-see-all.jpg': 2414444,
    'next-steps-header.jpg': 2414445, 'step-foundations.jpg': 2414446, 'step-baptism.jpg': 2414447,
    'step-volunteer.jpg': 2414448, 'service-times.jpg': 2414449, 'contact-us.jpg': 2414450,
    'subscribe-header.jpg': 2414451, 'subscribe-apple.jpg': 2414452, 'subscribe-google.jpg': 2414453,
    'subscribe-outlook.jpg': 2414454, 'subscribe-other.jpg': 2414455, 'see-all-events.jpg': 2414456,
  };
  // BACKUP: option 1 with the first, gentler slant (3%), on the drafts 2026-12-09 for about an hour.
  const IMAGES_SHAPED_3PCT = {
    'home-header.jpg': 2414214, 'plan-your-visit.jpg': 2414205, 'tile-watch-live.jpg': 2414211,
    'tile-events.jpg': 2414206, 'tile-groups.jpg': 2414208, 'tile-give.jpg': 2414207,
    'tile-prayer.jpg': 2414210, 'tile-next-steps.jpg': 2414209, 'subscribe-calendar.jpg': 2414212,
    'find-us.jpg': 2414204, 'google-review.jpg': 2414213, 'events-subscribe.jpg': 2414307,
    'events-groups.jpg': 2414308, 'groups-header.jpg': 2414309, 'group-kids.jpg': 2414310,
    'group-youth.jpg': 2414311, 'group-hyphen.jpg': 2414312, 'group-ladies.jpg': 2414313,
    'group-men.jpg': 2414314, 'group-sages.jpg': 2414315, 'groups-see-all.jpg': 2414316,
    'next-steps-header.jpg': 2414317, 'step-foundations.jpg': 2414318, 'step-baptism.jpg': 2414319,
    'step-volunteer.jpg': 2414320, 'service-times.jpg': 2414321, 'contact-us.jpg': 2414322,
    'subscribe-header.jpg': 2414323, 'subscribe-apple.jpg': 2414324, 'subscribe-google.jpg': 2414325,
    'subscribe-outlook.jpg': 2414326, 'subscribe-other.jpg': 2414327, 'see-all-events.jpg': 2414329,
  };
  // BACKUP: the option mockups from the (archived) "shape-test" page, six graphics each:
  // header, plan-your-visit, tile-watch-live, tile-events, tile-groups, subscribe-apple.
  const MOCKS = {
    photoV1: [2414332, 2414333, 2414334, 2414335, 2414336, 2414337], // option 2 first try (whole graphic slant-cut)
    clear: [2414338, 2414339, 2414340, 2414341, 2414342, 2414343],   // option 3 (outlined text, no navy)
  };
  // BACKUP: SHAPED (2026-12-09, option 1, David: "install in draft mode"): every graphic cut to the website's
  // .slant-box shape (shape.py → out/shaped/*.webp, transparent outside the shape), uploaded from
  // dev.rol.church/preview/cc-upload/shaped/. BACKUP: on the drafts 2026-12-09 until the slant tips
  // got rounded too (IMAGES_SHAPED below). Some renders here were older than graphics.json.
  // Re-uploaded 2026-12-09 with the steeper slant (shape.py SLANT 4.5%; the 3% set was 2414204-2414329).
  const IMAGES_SHAPED_SHARP_TIPS = {
    'home-header.jpg': 2414367, 'plan-your-visit.jpg': 2414368, 'tile-watch-live.jpg': 2414369,
    'tile-events.jpg': 2414370, 'tile-groups.jpg': 2414371, 'tile-give.jpg': 2414372,
    'tile-prayer.jpg': 2414373, 'tile-next-steps.jpg': 2414374, 'subscribe-calendar.jpg': 2414375,
    'find-us.jpg': 2414376, 'google-review.jpg': 2414377, 'events-subscribe.jpg': 2414378,
    'events-groups.jpg': 2414379, 'groups-header.jpg': 2414380, 'group-kids.jpg': 2414381,
    'group-youth.jpg': 2414382, 'group-hyphen.jpg': 2414383, 'group-ladies.jpg': 2414384,
    'group-men.jpg': 2414385, 'group-sages.jpg': 2414386, 'groups-see-all.jpg': 2414387,
    'next-steps-header.jpg': 2414388, 'step-foundations.jpg': 2414389, 'step-baptism.jpg': 2414390,
    'step-volunteer.jpg': 2414391, 'service-times.jpg': 2414392, 'contact-us.jpg': 2414393,
    'subscribe-header.jpg': 2414394, 'subscribe-apple.jpg': 2414395, 'subscribe-google.jpg': 2414396,
    'subscribe-outlook.jpg': 2414397, 'subscribe-other.jpg': 2414398, 'see-all-events.jpg': 2414399,
    'connect-card.jpg': 2414476, // 2026-12-09: replaces plan-your-visit on Home + Next Steps
  };
  // REVIEW COPIES (2026-12-07): the same graphics, square, with "W × H px · ratio / file name" stamped
  // in the top-right corner (label-sizes.py). No draft uses them any more (replaced by IMAGES_SHAPED).
  const IMAGES_LABELED = {
    'contact-us.jpg': 2409588,
    'find-us.jpg': 2409589,
    'google-review.jpg': 2414171,
    'home-header.jpg': 2414191,
    'next-steps-header.jpg': 2409592,
    'plan-your-visit.jpg': 2409593,
    'see-all-events.jpg': 2409594,
    'service-times.jpg': 2409595,
    'step-baptism.jpg': 2409596,
    'step-foundations.jpg': 2409597,
    'step-volunteer.jpg': 2409598,
    'subscribe-apple.jpg': 2409599,
    'subscribe-calendar.jpg': 2414168,
    'events-subscribe.jpg': 2411918,
    'events-groups.jpg': 2411919,
    'groups-header.jpg': 2412363,
    'group-kids.jpg': 2414180,
    'group-youth.jpg': 2412365,
    'group-hyphen.jpg': 2412366,
    'group-ladies.jpg': 2412367,
    'group-men.jpg': 2412368,
    'group-sages.jpg': 2412594,
    'groups-see-all.jpg': 2412370,
    'subscribe-google.jpg': 2409601,
    'subscribe-header.jpg': 2414178,
    'subscribe-other.jpg': 2409603,
    'subscribe-outlook.jpg': 2409604,
    'tile-events.jpg': 2409605,
    'tile-give.jpg': 2409606,
    'tile-groups.jpg': 2409607,
    'tile-next-steps.jpg': 2409608,
    'tile-prayer.jpg': 2409609,
    'tile-watch-live.jpg': 2409610,
  };

  // Groups page cards, in order: [slug, Church Center group type, alt text]
  const GROUPS = [
    ['kids', 'life-stages', 'Kids: birth to 11, Sundays 10 AM. Learn more.'],
    ['youth', 'life-stages', 'Youth: ages 12 to 18, Wednesdays 7:15 PM. Learn more.'],
    ['hyphen', 'life-stages', 'Hyphen: single young adults, ages 18 to 30, monthly. Learn more.'],
    ['ladies', 'unique', 'Ladies: women of every age, every other month. Learn more.'],
    ['men', 'unique', 'Men: men and young men, monthly Saturday breakfast. Learn more.'],
    ['sages', 'life-stages', 'Sages: ages 55 and up. Learn more.'],
  ];

  // Events page lists (Planning Center's live blocks; see PAGES.events)
  const REG_COUNT = 6; // sign-ups shown before "View all" (6 is the most Planning Center allows)
  // The CalendarEvents block shows at most 6 events: the API stores a larger limit_count as 6, the
  // editor offers 1-6, and with limit_by 'days' it still fetches only 6. An Iframe block can't replace
  // it (see B.iframe). So: the next 6 events (each recurring event once), then "See all events" → /calendar.
  const CAL_LIMIT = { by: 'count', count: 6, days: 7 };

  const CONNECT_ALT = "Here today? Say hi! Fill out the Connect Card: let us know you're here and how we can pray for you.";

  const REVIVAL_ALT = 'Prepare a Place Revival, January 3 to 10: a week of prayer and work to get our church ready. See the plan and sign up.';

  const TIMES = '<strong>Sunday</strong><br>Christian Education · 10:00 AM<br>Worship Service · 11:00 AM<br><br><strong>Wednesday</strong><br>Bible Study · 7:00 PM';

  // ---------------------------------------------------------------- API ----
  const csrf = () => document.querySelector('meta[name=csrf-token]').content;
  const headers = () => ({ 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrf() });
  const api = {
    get: (path) => fetch(`/~api/publishing/v2/${path}`, { credentials: 'include' }).then((r) => r.json()),
    /** Current draft of a page (falls back to the published version if no draft). */
    draft: async (slug) => (await api.get(`pages?filter=current_draft&where[slug]=${slug}`)).data[0],
    published: async (slug) => (await api.get(`pages?filter=current_published&where[slug]=${slug}`)).data[0],
    /** POST a new DRAFT version of a page (creates the page if the slug is new). */
    saveDraft: async (slug, title, blocks) => {
      const r = await fetch('/~api/publishing/v2/pages?include=draft_page_restrictions', {
        method: 'POST', credentials: 'include', headers: headers(),
        body: JSON.stringify({ data: { type: 'Page', attributes: { slug, title, blocks } } }),
      });
      const j = await r.json().catch(() => null);
      if (r.status !== 201) throw new Error(`${slug}: ${r.status} ${JSON.stringify(j?.errors?.map((e) => `${e.source?.parameter}: ${e.detail}`))}`);
      return { slug, id: j.data.id, version: j.data.attributes.version };
    },
    file: async (id) => (await api.get(`files/${id}`)).data.attributes,
  };

  // MD5 (ActiveStorage wants the base64 MD5 of the bytes)
  function md5(bytes) {
    const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
    const n = bytes.length, total = ((n + 8) >>> 6) + 1, buf = new Uint8Array(total * 64);
    buf.set(bytes); buf[n] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total * 64 - 8, (n * 8) >>> 0, true);
    dv.setUint32(total * 64 - 4, Math.floor(n / 2 ** 29) >>> 0, true);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let off = 0; off < buf.length; off += 64) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        const s = S[(i >> 4) * 4 + (i % 4)];
        F = (F + A + K[i] + dv.getUint32(off + g * 4, true)) >>> 0;
        A = D; D = C; C = B; B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new DataView(new ArrayBuffer(16));
    [a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v, true));
    return btoa(String.fromCharCode(...new Uint8Array(out.buffer)));
  }

  /** Upload an image (any CORS-readable URL, e.g. dev.rol.church) → { id } to put in IMAGES. */
  async function uploadImage(url, filename = url.split('/').pop()) {
    return uploadBlob(await fetch(url).then((r) => r.blob()), filename);
  }
  /** Upload local files picked in an <input type=file multiple> → { 'name.jpg': id, ... }.
   *  (How the size-labeled review copies were uploaded: no deploy needed.) */
  async function uploadFiles(input) {
    const out = {};
    for (const f of input.files) out[f.name] = (await uploadBlob(f, f.name)).id;
    return out;
  }
  async function uploadBlob(blob, filename) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const r = await fetch('/rails/active_storage/direct_uploads', {
      method: 'POST', credentials: 'include', headers: headers(),
      body: JSON.stringify({ blob: { filename, content_type: blob.type || 'image/jpeg', byte_size: bytes.length, checksum: md5(bytes) } }),
    });
    const j = await r.json();
    const put = await fetch(j.direct_upload.url, { method: 'PUT', headers: j.direct_upload.headers, body: bytes });
    if (!put.ok) throw new Error(`S3 upload failed: ${put.status}`);
    return { filename, id: j.id };
  }

  // ------------------------------------------------------------- blocks ----
  // Field names/limits: see API.md → "Block types".
  const uid = () => crypto.randomUUID();
  let F = {}; // filename → { id, src, srcset, sizes } (filled by loadImages)
  let ACTIVE = IMAGES_SHAPED; // which image set: option 1, slant 4.5%, four rounded corners (others are backups) saveDraft uses (useImages(IMAGES_LABELED) for review drafts)
  /** Switch image sets: ROLCC.useImages(ROLCC.IMAGES_LABELED) or ROLCC.useImages(ROLCC.IMAGES). */
  function useImages(map) { ACTIVE = map; F = {}; }
  async function loadImages() {
    for (const [name, id] of Object.entries(ACTIVE)) {
      const a = await api.file(id);
      F[name] = { id, src: a.variants.large || a.variants.original, srcset: a.image_srcset.split(',').slice(0, 3).join(',').trim(), sizes: a.image_sizes };
    }
  }
  const imgFields = (name) => ({ active_storage_blob_id: F[name].id, src: F[name].src, srcset: F[name].srcset, sizes: F[name].sizes });
  const B = {
    /** Image block: full width, never cropped. */
    image: (name, alt, link = '') => ({ id: uid(), type: 'Image', attributes: { ...imgFields(name), alt, link_target: '_self', link_url: link, link_url_enabled: !!link } }),
    /** Text block: limited HTML (div, h1, strong, em, br, a). */
    text: (html, align = 'center') => ({ id: uid(), type: 'Text', attributes: { content: html, text_align: align } }),
    /** Button block: text ≤ 22 chars; http(s) links only (no webcal:). */
    button: (text, url, size = 'large', style = 'filled') => ({ id: uid(), type: 'Button', attributes: { text, link_target: '_self', link_url: url, size, style, position: 'center' } }),
    divider: () => ({ id: uid(), type: 'Divider', attributes: {} }),
    /** Registrations (Signups) block: every open sign-up, newest first. Hidden by Church Center when there are none. */
    registrations: (headline = 'Sign Up') => ({ id: uid(), type: 'Registrations', attributes: {
      headline, headline_enabled: !!headline, headline_alignment: 'left',
      limit_by: 'count', limit_count: REG_COUNT, limit_days: 7, event_times_scope: 'all',
      only_featured: false, campus_tag_id: null, category_tag_id: null, view_all_enabled: true } }),
    /** CalendarEvents block: upcoming events as a list (layout 'list' | 'gallery'). */
    calendar: (headline = 'Upcoming Events') => ({ id: uid(), type: 'CalendarEvents', attributes: {
      headline, headline_enabled: !!headline, headline_alignment: 'left', layout: 'list',
      limit_by: CAL_LIMIT.by, limit_count: CAL_LIMIT.count, limit_days: CAL_LIMIT.days,
      only_featured: false, only_next_instance: true, campus_tag_id: null, category_tag_id: null, view_all_enabled: true } }),
    /** Iframe (embed) block: the API keeps only `url` (no height), so it renders as a small 300×150 box. Not used. */
    iframe: (url) => ({ id: uid(), type: 'Iframe', attributes: { url } }),
    /** Collection of image tiles. layout_type 'custom' allows 3 desktop columns ('grid' must be 2). */
    tiles: (items, columnsDesktop = 3, columnsMobile = 2) => {
      const id = uid();
      return { id, type: 'Collection', attributes: {
        id, layout_style: 'card', layout_type: 'custom', columns_desktop: columnsDesktop, columns_mobile: columnsMobile,
        image_enabled: true, image_constraint_enabled: false, image_scale_up_enabled: true,
        title_enabled: false, body_enabled: false, button_enabled: false,
        items_position: 'center', button_size: 'medium', button_style: 'filled', button_position: 'center',
        items: items.map(([name, alt, url]) => ({ ...imgFields(name), alt, title: '', body: '', button_text: '', position: null, link_target: '_self', link_url: url })),
      } };
    },
  };
  /** Copy an existing block (Calendar, Registrations, Location, Contact) from a page's current draft.
   *  (Not used now that Home is images only; kept for pages that want one.) */
  async function keep(slug, type) {
    const b = (await api.draft(slug)).attributes.blocks.find((x) => x.type === type);
    if (!b) throw new Error(`no ${type} block on ${slug}`);
    return { ...JSON.parse(JSON.stringify(b)), id: uid() };
  }

  // -------------------------------------------------------------- pages ----
  const PAGES = {
    // Home is IMAGES ONLY (David, 2026-12-07): branded Image blocks + the tile Collection.
    // No text, buttons, calendar, registrations, map or contact blocks: those live behind the tiles.
    home: async () => ['Home', [
      B.image('home-header.jpg', 'Welcome home to River of Life, with Pastor Andrew and Chelsea Coffield and their boys. Sundays 10 AM and 11 AM, Wednesdays 7 PM, 425 University Ave, Henry, Illinois.', page('next-steps')),
      // Connect Card, not Plan Your Visit (David, 2026-12-09): people on Church Center are usually
      // already AT church, so the card is for everyone in the room: guests and regulars.
      B.image('connect-card.jpg', CONNECT_ALT, form(FORMS.connect)),
      // Prepare a Place Revival card, right under the Connect Card (David, 2026-12-18; draft).
      // Take it off after the revival (Jan 10, 2027).
      B.image('home-revival.jpg', REVIVAL_ALT, page('prepare-a-place')),
      B.tiles([
        // Watch Live goes straight to YouTube (no Church Center page), like the old "Watch ROL Live" button
        ['tile-watch-live.jpg', 'Watch Live: Sundays and Wednesdays', LINKS.youtube],
        ['tile-events.jpg', "Events: what's coming up", page('events')],
        ['tile-groups.jpg', 'Groups: find your people', page('groups')],
        ['tile-give.jpg', 'Give: online, anytime', LINKS.give],
        ['tile-prayer.jpg', 'Prayer: how can we pray?', form(FORMS.prayer)],
        ['tile-next-steps.jpg', 'Next Steps: grow with us', page('next-steps')],
      ]),
      B.image('subscribe-calendar.jpg', 'Never miss a thing: subscribe to the River of Life calendar on your phone.', page('subscribe-to-rol-calendar')),
      B.image('find-us.jpg', 'Come see us: River of Life, 425 University Ave, Henry, IL 61537. Get directions.', LINKS.directions),
      B.image('google-review.jpg', 'Loved your visit? Leave River of Life a Google review.', LINKS.googleReview),
    ]],

    // EVERY page we build is IMAGES ONLY (David, 2026-12-07): no Text or Button blocks.
    // Words go into graphics (graphics.json); a page only links out to Planning Center's
    // own pages and forms, Google Maps, YouTube, or the calendar subscribe links.

    // Next Steps = Connect Card (everyone; was Plan Your Visit until 2026-12-09) + Foundations, Baptism, Volunteer
    // (the website's /next-steps/ with /next-steps/visit/ folded in). One page, no separate "New Here".
    'next-steps': async () => ['Next Steps', [
      B.image('next-steps-header.jpg', "Your next step. Wherever you are in your walk with God, there's a next step."),
      B.image('connect-card.jpg', CONNECT_ALT, form(FORMS.connect)),
      B.image('step-foundations.jpg', 'Step 1: Foundations Class. Sign up.', form(FORMS.foundations)),
      B.image('step-baptism.jpg', "Step 2: Baptism. I'm ready.", form(FORMS.baptism)),
      B.image('step-volunteer.jpg', 'Step 3: Volunteer. Serve with us.', form(FORMS.volunteer)),
      B.image('service-times.jpg', 'Join us. Service times: Sundays 10 AM (Christian Education) and 11 AM (Worship Service), Wednesdays 7 PM (Bible Study).'),
      B.image('find-us.jpg', 'Come see us: River of Life, 425 University Ave, Henry, IL 61537. Get directions.', LINKS.directions),
      B.image('contact-us.jpg', "Questions? We're happy to help. Contact us.", form(FORMS.contact)),
    ]],

    // Subscribe: one header graphic + one choice card per calendar app.
    // No card links to the website (rol.church / dev.rol.church; David, 2026-12-09). Church Center
    // rejects webcal: ("Url is not a supported link"), and an iPhone only subscribes through
    // webcal:, so the Apple, Google and Other cards go to https://ca.rol.church (David, 2026-12-10):
    // a tiny page that opens Planning Center's own feed (infra/calendar-subscribe/). The website's
    // Add to Calendar menu uses the same four links, so both work the same way.
    'subscribe-to-rol-calendar': async () => ['Subscribe To ROL Calendar', [
      B.image('subscribe-header.jpg', "Never miss a thing. Subscribe: every River of Life event in your phone's calendar; changes update on their own."),
      B.image('subscribe-apple.jpg', 'iPhone and iPad: subscribe in Apple Calendar', CAL.apple),
      B.image('subscribe-google.jpg', 'Google Calendar: subscribe on Android or Gmail', CAL.google),
      B.image('subscribe-outlook.jpg', 'Outlook: subscribe in Outlook', CAL.outlook),
      B.image('subscribe-other.jpg', 'Other calendar apps: copy the calendar link', CAL.other),
      B.image('see-all-events.jpg', 'See all River of Life events', page('events')),
    ]],

    // Events (David, 2026-12-08): our own calendar page instead of Church Center's /calendar.
    // Top to bottom: Subscribe card (first, David 2026-12-09), sign-ups (Registrations; Church
    // Center shows nothing when there are none), Events by Group card, the next 6 events (CalendarEvents, list), then a
    // "See all events" card to Church Center's full calendar (/calendar; see CAL_LIMIT for why).
    // The two live blocks are the only non-image blocks we use: they can't be pictures.
    // Then, at the very bottom, the Print Calendar card (2026-12-18).
    // Home's Events tile, the Subscribe page's "See all events" card and the menu link here.
    events: async () => ['Events', [
      B.image('events-subscribe.jpg', 'Subscribe to the River of Life calendar', page('subscribe-to-rol-calendar')),
      B.registrations(),
      B.image('events-groups.jpg', "Events by group: see each group's events", page('groups')),
      B.calendar(),
      B.image('see-all-events.jpg', 'See all River of Life events', `${CC}/calendar`),
      // Last (David, 2026-12-18: "put it at the bottom"): the website's printable month (LINKS.printCalendar)
      B.image('print-calendar.jpg', "Print the River of Life calendar: this month, ready to print", LINKS.printCalendar),
    ]],

    // Prepare a Place Revival 2027 (David, 2026-12-18; Pastor's plan, Jan 3-10, 2027). Link only, not in
    // the menu; linked from Home's card under the Connect Card. Graphics only. Signup cards → LINKS.revival*
    // (TODO: real Registrations URLs). Celebration Sunday is Sun Jan 10 (the plan said "January 9th", a Saturday).
    // Kids: supervised encouragement notes, never in the work areas (the plan's safety section).
    'prepare-a-place': async () => ['Prepare a Place Revival', [
      B.image('pap-header.jpg', 'Prepare a Place Revival 2027, January 3 to 10 at River of Life - Henry. Every person has a place in the work.'),
      B.image('pap-ways.jpg', 'Three ways to help with the Prepare a Place Revival: 1, work a shift; 2, bring a meal; 3, join the Saturday prep crew. Sign up below.'),
      B.image('pap-work-shift.jpg', 'Sign up for a work shift: Sunday January 3 to Saturday January 9, shifts start at 9 AM, 1 PM and 5 PM.', LINKS.revivalWork),
      B.image('pap-meal.jpg', 'Bring a meal: sign up to make or bring food for the volunteers.', LINKS.revivalMeals),
      B.image('pap-prep.jpg', 'Saturday prep crew, January 2: help rip up carpet and tile and pick up materials.', LINKS.revivalPrep),
      B.image('pap-vision-sunday.jpg', 'Sunday, January 3: Vision Sunday. Our 2027 theme is Not My Will. Write a Scripture or a prayer on the foyer floor before it is covered.'),
      B.image('pap-work-days.jpg', 'January 3 to 9: the work. Shifts start at 9 AM, 1 PM and 5 PM every day, with meals for every volunteer. Sign up for a shift.', LINKS.revivalWork),
      B.image('pap-prayer-night.jpg', 'Wednesday, January 6: Dual Prayer Night. We pray together in the Henry fellowship hall and at the prospective Chillicothe campus.'),
      B.image('pap-celebration.jpg', 'Sunday, January 10: Celebration Sunday. Look what God has done! Volunteer appreciation lunch after the service.'),
      // Why: the four pillars, 2 × 2 (no links)
      B.tiles([
        ['pap-why-vision.jpg', 'Vision: we are reminded why we are building.', ''],
        ['pap-why-unity.jpg', 'Unity: every person has a place in the work.', ''],
        ['pap-why-prayer.jpg', 'Prayer: we are asking God to do what no renovation can accomplish.', ''],
        ['pap-why-sacrifice.jpg', 'Sacrifice: we give our time, energy, skills and resources to build together.', ''],
      ], 2, 2),
      B.image('pap-projects.jpg', 'The projects: paint the fellowship hall, nursery designs and sound panels, restrooms, doors and ceiling tiles, soft-white lighting, and a new foyer floor.'),
      B.image('pap-kids.jpg', 'Kids can help too.'),
      B.image('pap-contact.jpg', 'Questions about Prepare a Place? We\'re happy to help. Contact us.', form(FORMS.contact)),
    ]],

    // Groups (David, 2026-12-08): our own group list instead of Church Center's /groups (which
    // shows group TYPES first: Life Stages, Unique). One photo card per open group (photos =
    // GROUP_PHOTOS in src/utils/pagePhotos.ts) → that group's Church Center page (about, events,
    // Request to join). Same groups as the website's /groups/ (UNLISTED_GROUPS hidden: Maintenance).
    // A new group in Planning Center needs a card here (graphics.json + render + upload).
    groups: async () => ['Groups', [
      B.image('groups-header.jpg', "Find your people. Groups: there's a place for everyone at River of Life."),
      ...GROUPS.map(([slug, type, alt]) => B.image(`group-${slug}.jpg`, alt, `${CC}/groups/${type}/${slug}`)),
      B.image('groups-see-all.jpg', "See all River of Life groups, including the groups you're in", `${CC}/groups`),
      B.image('contact-us.jpg', "Questions? We're happy to help. Contact us.", form(FORMS.contact)),
    ]],
  };

  async function saveDraft(slug) {
    if (!Object.keys(F).length) await loadImages();
    const [title, blocks] = await PAGES[slug]();
    return api.saveDraft(slug, title, blocks);
  }
  async function saveAll() {
    const out = [];
    for (const slug of Object.keys(PAGES)) { out.push(await saveDraft(slug)); await new Promise((r) => setTimeout(r, 500)); }
    return out;
  }

  window.ROLCC = { api, uploadImage, uploadFiles, useImages, IMAGES_PHOTO, IMAGES_SHAPED, IMAGES_SHAPED_BTN_MIXED, IMAGES_SHAPED_TIGHT, IMAGES_SHAPED_SHARP_TIPS, IMAGES_SHAPED_3PCT, MOCKS, IMAGES_LABELED, md5, saveDraft, saveAll, PAGES, IMAGES, FORMS, CAL, LINKS, B, keep, loadImages };
  console.log('ROLCC ready: await ROLCC.saveDraft("home") | await ROLCC.saveAll()  (drafts only, never publishes)');
})();
