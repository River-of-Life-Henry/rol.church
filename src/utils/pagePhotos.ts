/**
 * Page photos — hand-picked smiling-faces photos for each page's hero/banner.
 *
 * Always reference the stable Facebook-sync filenames (/hero/fb_*.jpg). The numbered
 * /hero/1.jpg, 2.jpg… files are regenerated from Planning Center Media on every sync
 * and can change which photo they are.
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
  family: fb('fb_20261029_147553505345372_1398537739107818'),        // family portrait outdoors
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
} as const;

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
