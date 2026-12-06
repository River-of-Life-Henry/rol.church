/**
 * Page photos — hand-picked smiling-faces photos for each page's hero/banner.
 *
 * Always reference the stable Facebook-sync filenames (/hero/fb_*.jpg). The numbered
 * /hero/1.jpg, 2.jpg… files are regenerated from Planning Center Media on every sync
 * and can change which photo they are.
 *
 * Goal: every page shows real, smiling River of Life people. Avoid photos of the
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
  family: fb('fb_20261029_147553505345372_1398537739107818'),        // family portrait outdoors
  youngAdultsSign: fb('fb_20261108_147553505345372_1409048868056705_p1409046671390258'), // young adults smiling in front of the River of Life sign
  christmasFamily: fb('fb_20241221_147553505345372_874907168137547_p874905468137717'), // church family in Christmas sweaters by the River of Life sign
  ladiesSign: fb('fb_20250803_147553505345372_1034749692153293_p1034748855486710'),      // ladies smiling in front of the River of Life sign
  ladiesGroup: fb('fb_20230423_147553505345372_527192059575728'),     // ladies' group gathering
  banquet: fb('fb_20230214_147553505345372_490397226588545_p490397196588548'),         // big dressed-up church group
  foursomeSign: fb('fb_20251204_147553505345372_1132033455758249_p1132026775758917'), // four smiling in front of the River of Life sign
  baptismPrayer: fb('fb_20261108_147553505345372_1409048868056705'), // praying in the baptism tank
  bigGroup: fb('fb_20190407_147553505345372_1730363690397671'),     // big church family group up front, everyone smiling
  certificates: fb('fb_20200202_147553505345372_2236438423123526'),  // big group holding class certificates up front
  foursomeSmiling: fb('fb_20190520_147553505345372_1790496504384389_p1790495534384486'), // four smiling in the foyer
  paradeTeam: fb('fb_20190704_147553505345372_1860348064065899_p1860343404066365'), // serving team in matching shirts at the parade float
  kidsBasketballs: fb('fb_20260315_147553505345372_1208179184810342_p1208178558143738'), // kids grinning in a pile of basketballs
} as const;

/** Hero photo per page (path → photo) */
export const PAGE_HERO: Record<string, string> = {
  about: PHOTOS.familyGroup,
  directions: PHOTOS.banquet,
  give: PHOTOS.kidsHayride,
  contact: PHOTOS.ladiesSign,
  visit: PHOTOS.christmasFamily,
  groups: PHOTOS.ladiesGroup,
  events: PHOTOS.paintNight,
  foundations: PHOTOS.foursomeSign,
  volunteer: PHOTOS.science,
  nextSteps: PHOTOS.youngAdultsSign,
  connect: PHOTOS.youngAdults,
  eventFallback: PHOTOS.paintNight,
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
