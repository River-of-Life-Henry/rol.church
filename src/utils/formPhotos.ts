/**
 * The photo at the top of each Planning Center form pop-up
 * (components/layout/FormModal.astro), when the link that opened it has no
 * photo of its own nearby: the photo of the page each form belongs to
 * (chosen 2026-12-07; Planning Center forms have no image setting of their
 * own). Keyed by Planning Center form id, plus 'giving'.
 */
import { FORMS } from '../config/church';
import { PAGE_HERO } from './pagePhotos';
import { PASTOR } from './pastor';

export const FORM_PHOTO: Record<string, string> = {
  [FORMS.visit]: PAGE_HERO.visit,
  [FORMS.foundations]: PAGE_HERO.foundations,
  [FORMS.baptism]: PAGE_HERO.baptism,
  [FORMS.volunteer]: PAGE_HERO.volunteer,
  [FORMS.contact]: PAGE_HERO.contact,
  [FORMS.prayer]: PASTOR.photo,
  giving: PAGE_HERO.give,
};
