/**
 * Page photos — hand-picked smiling-faces photos for each page's hero/banner.
 *
 * Always reference the stable Facebook-sync filenames (/hero/fb_*.jpg). Numbered
 * /hero/1.jpg, 2.jpg… files (photos added straight to Planning Center Media) are
 * renumbered on every sync. When two files are the same photo, the sync keeps the
 * one named here (scripts/photo_fingerprint.rb).
 *
 * Goal: every page shows real, smiling River of Life people, from the last 3 years. Avoid photos of the
 * backs of heads, slides/graphics, or no visible faces.
 * src/data/facebook_photo_scores.json has people/smiling counts for synced photos.
 */
const fb = (name: string) => `/hero/${name}.jpg`;

export const PHOTOS = {
  familyGroup: fb('fb_20251012_147553505345372_1090757146552547'),   // big smiling family group outdoors
  kidsHayride: fb('fb_20241013_147553505345372_828078592820405'),    // kids smiling on hay bales
  paintNight: fb('fb_20250125_147553505345372_898235835804680'),     // ladies' paint night, everyone smiling
  youngAdults: fb('fb_20250207_147553505345372_906995144928749'),    // three young adults smiling
  baptismRiver: fb('fb_20260726_147553505345372_1316190987342494'),  // five people at the river baptism
  baptismJoy: fb('fb_20250803_147553505345372_1034749692153293'),    // hands raised in the baptism tank
  farmKids: fb('fb_20251012_147553505345372_1090114143283514'),      // kids and mom at the farm
  science: fb('fb_20260704_147553505345372_1298633592431567'),       // volunteers in lab coats
  trio: fb('fb_20260615_147553505345372_1282255884069338'),          // three smiling in front of backdrop
  youngAdultsSign: fb('fb_20261108_147553505345372_1409048868056705_p1409046671390258'), // young adults smiling in front of the River of Life sign
  christmasFamily: fb('fb_20241221_147553505345372_874907168137547_p874905468137717'), // church family in Christmas sweaters by the River of Life sign
  ladiesSign: fb('fb_20250803_147553505345372_1034749692153293_p1034748855486710'),      // ladies smiling in front of the River of Life sign
  foursomeSign: fb('fb_20251204_147553505345372_1132033455758249_p1132026775758917'), // four smiling in front of the River of Life sign
  baptismPrayer: fb('fb_20261108_147553505345372_1409048868056705'), // praying in the baptism tank
  kidsBasketballs: fb('fb_20260315_147553505345372_1208179184810342_p1208178558143738'), // kids grinning in a pile of basketballs
  celebrationFour: fb('fb_20250623_147553505345372_1003430335285229_p1003427668618829'), // four smiling, dressed up, at a church celebration
  signTrio: fb('fb_20250309_147553505345372_927633952864868_p927632362865027'), // three smiling in front of the River of Life sign
  servingKids: fb('fb_20260706_147553505345372_1299624472332479_p1299624202332506'), // volunteers serving kids at a church event
  picnicFamilies: fb('fb_20260525_147553505345372_1264905272471066_p1264904715804455'), // families together at a church picnic
  parkFriends: fb('fb_20250527_147553505345372_983535903941339_p983535190608077'), // three friends smiling outdoors at a church picnic
  fallFestFriends: fb('fb_20261013_147553505345372_1383151043979821_p1383150273979898'), // grandmas and kids with balloon animals at the fall fest
} as const;

/**
 * Home page slider (HeroSlider.astro): what a Sunday at River of Life looks like,
 * worship, praise, teaching/preaching and the sanctuary (David, 2026-12-12),
 * alternating with outdoor/family/fun smiles (David, 2026-12-14), in slide order. The first slide is the page's main image (loads first).
 *
 * stream_* photos are frames of the Sunday service recordings on Cloudflare
 * Stream (how to pull one: design/church-center/README.md → "Watch Live photo").
 * Swap in real photos of a service when the church has them (docs/recipes.md →
 * Add a photo). Every slide needs face data (scripts/update-photo-faces.py).
 */
export type HomeSlideKind = 'worship' | 'praise' | 'teaching' | 'sanctuary' | 'family';

export interface HomeSlide {
  src: string;
  alt: string;
  kind: HomeSlideKind;
}

/** A slider photo: a color-corrected, web-sized copy in /hero/home/ (originals in /hero/ are untouched). */
const homeSlide = (name: string) => `/hero/home/${name}.jpg`;

export const HOME_SLIDES: HomeSlide[] = [
  {
    kind: 'worship',
    src: homeSlide('fb_20240521_installation-praying-over-pastor'),
    alt: 'The church laying hands and praying over Pastor Andrew and Chelsea Coffield at the River of Life pastoral installation service',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20260525_147553505345372_1264905272471066_p1264904715804455'),
    alt: 'River of Life families relaxing together on the lawn at the church picnic',
  },
  {
    kind: 'worship',
    src: homeSlide('fb_20240521_installation-singer-hand-raised'),
    alt: 'A singer lifting her hand in worship at the pulpit with the band behind her',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20261013_147553505345372_1383151043979821_p1383149833979942'),
    alt: 'Friends with balloon animals and kids playing on the lawn at the River of Life fall fest',
  },
  {
    kind: 'teaching',
    src: homeSlide('fb_20240521_installation-preaching-fist-raised'),
    alt: 'A preacher with his fist raised, preaching at the River of Life installation service',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20260726_147553505345372_1316190987342494'),
    alt: 'Smiling friends on the Illinois River shore after a baptism',
  },
  {
    kind: 'worship',
    src: homeSlide('fb_20260726_park-singers'),
    alt: 'Singers leading worship from the park gazebo at the River of Life tent revival',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20260706_147553505345372_1299624472332479'),
    alt: 'Two moms in matching gingham dresses holding a little girl on a sunny farm field',
  },
  {
    kind: 'worship',
    src: homeSlide('fb_20260726_park-altar-prayer'),
    alt: 'Men laying hands and praying over people at the altar during the tent revival in the park',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20250527_147553505345372_983535903941339_p983535190608077'),
    alt: 'Three young women smiling together at the church picnic in the park',
  },
  {
    kind: 'worship',
    src: homeSlide('fb_20250505_sanctuary-kids-revival-worship'),
    alt: 'Two kids lifting their hands in worship in the sanctuary at the River of Life kids revival',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20261013_147553505345372_1383151043979821_p1383149580646634'),
    alt: 'Church family smiling around a fall dinner table with pumpkins',
  },
  {
    kind: 'sanctuary',
    src: homeSlide('fb_20260511_sanctuary-rows-dominion'),
    alt: 'The River of Life sanctuary on a Sunday, with a speaker at the pulpit and the church in the rows',
  },
  {
    kind: 'family',
    src: homeSlide('fb_20251012_147553505345372_1090757146552547'),
    alt: 'A smiling church family group outdoors at the River of Life fall festival',
  },
  {
    kind: 'teaching',
    src: homeSlide('fb_20250824_sanctuary-pastor-preaching-even-there'),
    alt: 'A preacher at the pulpit in the River of Life sanctuary during the youth revival',
  },
];

/** Hero photo per page (path → photo) */
export const PAGE_HERO: Record<string, string> = {
  about: PHOTOS.familyGroup,
  directions: PHOTOS.parkFriends,
  give: PHOTOS.kidsHayride,
  contact: PHOTOS.ladiesSign,
  visit: PHOTOS.christmasFamily,
  groups: PHOTOS.picnicFamilies,
  events: PHOTOS.christmasFamily,
  foundations: PHOTOS.foursomeSign,
  volunteer: PHOTOS.science,
  nextSteps: PHOTOS.youngAdultsSign,
  connect: PHOTOS.youngAdults,
  eventFallback: PHOTOS.paintNight,
  pastor: PHOTOS.christmasFamily,
  baptism: PHOTOS.baptismJoy, // body shows the river group + praying-in-the-water photos // the smiling river + celebration photos are in the page body
};

/**
 * Focal point (CSS background-position) for photos whose faces aren't ~1/3 from the
 * top. PageHero uses this automatically; default is 'center 30%'.
 */
export const PHOTO_FOCUS: Record<string, string> = {
  // Synced photos are smart-cropped to 16:9 with faces ~1/3 from the top, so the
  // default works for them. Add an entry only for a photo that needs it.
};

/**
 * Two photos of each group, shown on its page (/groups/<slug>/) as a PhotoPair
 * under the description and meeting time. Real River of Life people from the
 * last 3 years (the build enforces it), picked by eye from the synced Facebook
 * photos (facebook_photo_scores.json has no captions).
 *
 * sure: false = a best guess. While a group's photos aren't confirmed, its
 * page shows a red "Group photos: best guess" helper (dev builds) and the pair
 * is listed on /content-check/. Swap in better photos (docs/recipes.md → Add a
 * photo) and set sure: true.
 * A group missing from this map shows DEFAULT_GROUP_PHOTOS with the helper.
 */
export interface GroupPhoto {
  src: string;
  alt: string;
  caption?: string;
}

export interface GroupPhotos {
  photos: [GroupPhoto, GroupPhoto];
  sure: boolean;
}

export const GROUP_PHOTOS: Record<string, GroupPhotos> = {
  kids: {
    sure: true,
    photos: [
      { src: fb('fb_20250805_147553505345372_1036209485340647_p1036207095340886'), alt: 'Girls in red clown noses at the River of Life kids carnival', caption: 'Carnival day' },
      { src: fb('fb_20251214_147553505345372_1139533058341622_p1139532751674986'), alt: 'Kids singing on stage at the Christmas program', caption: 'Christmas program' },
    ],
  },
  youth: {
    sure: false, // teen-age, but not confirmed as Youth group events
    photos: [
      { src: fb('fb_20260315_147553505345372_1208179184810342_p1208178601477067'), alt: 'Three teen girls smiling together', caption: 'Friends for life' },
      { src: fb('fb_20260525_147553505345372_1264905272471066_p1264904749137785'), alt: 'Teen guys hanging out at the church picnic', caption: 'Church picnic' },
    ],
  },
  ladies: {
    sure: true,
    photos: [
      { src: fb('fb_20241013_147553505345372_828078592820405_p828076629487268'), alt: 'Three ladies in chili cook-off aprons, smiling', caption: 'Chili cook-off' },
      { src: fb('fb_20250125_147553505345372_898235835804680_p898235669138030'), alt: 'Ladies holding their paintings at paint night', caption: 'Paint night' },
    ],
  },
  men: {
    sure: false, // men together at church events, not confirmed Men's group events
    photos: [
      { src: fb('fb_20251012_147553505345372_1090114143283514_p1090116309949964'), alt: 'Men of River of Life together outside at a fall night event', caption: 'Fall fun night' },
      { src: fb('fb_20260726_147553505345372_1316187064009553_p1316186984009561'), alt: 'Men talking and laughing at the outdoor service', caption: 'Outdoor service' },
    ],
  },
  hyphen: {
    sure: false, // young adults, not confirmed as Hyphen events
    photos: [
      // First photo = event cards and share cards too, cropped to ~2 people: pick one where any
      // two of them look like friends, never Pastor beside one young woman (David, 2026-12-11)
      { src: PHOTOS.parkFriends, alt: 'Three young women smiling at the church picnic', caption: 'Church picnic' },
      { src: PHOTOS.youngAdultsSign, alt: 'A group smiling together in front of the River of Life sign', caption: 'Sunday together' },
    ],
  },
  'all-church-events': {
    sure: true,
    photos: [
      { src: fb('fb_20260525_147553505345372_1264905272471066_p1264904842471109'), alt: 'Families relaxing together at the church picnic', caption: 'Church picnic' },
      { src: fb('fb_20261013_147553505345372_1383151043979821_p1383150060646586'), alt: 'The fellowship hall full for a church dinner', caption: 'Fall dinner' },
    ],
  },
  leadership: {
    sure: false,
    photos: [
      { src: fb('fb_20261110_147553505345372_1411108361184089_p1411107301184195'), alt: 'Pastor and leaders at an Illinois District event', caption: 'Illinois District' },
      { src: fb('fb_20260110_147553505345372_1158397826455145_p1158396516455276'), alt: 'River of Life leaders smiling together', caption: 'Serving together' },
    ],
  },
  maintenance: {
    sure: false, // no work-day photos yet: people at the building instead
    photos: [
      { src: fb('fb_20251012_147553505345372_1090114143283514_p1090114029950192'), alt: 'People gathered outside the River of Life building', caption: 'Our building' },
      { src: fb('fb_20241013_147553505345372_828078592820405_p828076589487272'), alt: 'Cornhole in the River of Life parking lot', caption: 'Parking lot games' },
    ],
  },
};

/** Shown for a group that isn't in GROUP_PHOTOS yet (with the helper). */
export const DEFAULT_GROUP_PHOTOS: GroupPhotos = {
  sure: false,
  photos: [
    { src: PHOTOS.familyGroup, alt: 'The River of Life church family outdoors', caption: 'Our church family' },
    { src: PHOTOS.picnicFamilies, alt: 'Families together at the church picnic', caption: 'Church picnic' },
  ],
};

/** A group's photos: its own pair, or the default pair. */
export const groupPhotos = (slug: string): GroupPhotos => GROUP_PHOTOS[slug] ?? DEFAULT_GROUP_PHOTOS;

/**
 * Smiling faces behind "What People Are Saying" on the home page (a soft
 * photo backdrop: faces show at the edges, fade behind the review cards).
 * Six recent photos; order = left to right, top row first.
 */
export const TESTIMONIAL_PHOTOS: string[] = [
  PHOTOS.paintNight,
  PHOTOS.kidsHayride,
  PHOTOS.christmasFamily,
  PHOTOS.youngAdultsSign,
  PHOTOS.picnicFamilies,
  PHOTOS.celebrationFour,
];

/**
 * Smiling photos for the monthly Facebook calendar graphics (/social/calendar/,
 * utils/calendarGraphics.ts). Indoor photos work in any month; `months` keeps
 * summer and Christmas photos in season. The graphics rotate through the list
 * month by month and skip a photo when its faces don't all fit the space or
 * it is over 3 years old.
 */
export const SOCIAL_PHOTOS: { src: string; months?: number[] }[] = [
  { src: PHOTOS.christmasFamily, months: [12] },
  { src: PHOTOS.ladiesSign },
  { src: PHOTOS.signTrio },
  { src: PHOTOS.youngAdultsSign },
  { src: PHOTOS.kidsBasketballs },
  { src: PHOTOS.foursomeSign },
  { src: PHOTOS.paintNight },
  { src: PHOTOS.trio },
  { src: PHOTOS.youngAdults },
  { src: PHOTOS.celebrationFour },
  { src: PHOTOS.parkFriends, months: [5, 6, 7, 8, 9] },
  { src: PHOTOS.kidsHayride, months: [9, 10, 11] },
  { src: PHOTOS.familyGroup, months: [9, 10, 11] },
];
