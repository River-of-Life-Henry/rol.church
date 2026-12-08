/**
 * The photo at the top of each Planning Center form pop-up
 * (components/layout/FormModal.astro), when the link that opened it has no
 * photo of its own nearby: the photo of the page each form belongs to
 * (chosen 2026-12-07; Planning Center forms have no image setting of their
 * own). Keyed by Planning Center form id, plus 'giving'. Each comes with its
 * face data (utils/faceData.ts) so the pop-up keeps the faces in frame.
 */
import { FORMS } from '../config/church';
import { PAGE_HERO } from './pagePhotos';
import { PASTOR } from './pastor';
import { faceAttrs } from './faceData';
import { webp } from './images';

const photo = (src: string) => ({ src: webp(src), face: faceAttrs(src)['data-face'] || '' });

export const FORM_PHOTO: Record<string, { src: string; face: string }> = {
  [FORMS.visit]: photo(PAGE_HERO.visit),
  [FORMS.foundations]: photo(PAGE_HERO.foundations),
  [FORMS.baptism]: photo(PAGE_HERO.baptism),
  [FORMS.volunteer]: photo(PAGE_HERO.volunteer),
  [FORMS.contact]: photo(PAGE_HERO.contact),
  [FORMS.prayer]: photo(PASTOR.photo),
  [FORMS.joinGroup]: photo(PAGE_HERO.groups),
  giving: photo(PAGE_HERO.give),
};
