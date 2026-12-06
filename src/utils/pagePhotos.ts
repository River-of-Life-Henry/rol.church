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
  baptismPrayer: fb('fb_20261108_147553505345372_1409048868056705'), // praying in the baptism tank
} as const;

/** Hero photo per page (path → photo) */
export const PAGE_HERO: Record<string, string> = {
  about: PHOTOS.familyGroup,
  directions: PHOTOS.familyGroup,
  give: PHOTOS.kidsHayride,
  contact: PHOTOS.youngAdults,
  visit: PHOTOS.kidsHayride,
  groups: PHOTOS.paintNight,
  events: PHOTOS.paintNight,
  foundations: PHOTOS.trio,
  volunteer: PHOTOS.science,
  nextSteps: PHOTOS.youngAdults,
  connect: PHOTOS.familyGroup,
  eventFallback: PHOTOS.paintNight,
  baptism: PHOTOS.baptismPrayer, // the smiling river + celebration photos are in the page body
};
