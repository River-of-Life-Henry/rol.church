/**
 * Interaction tracking: everything a visitor does, reported through track()
 * (src/utils/analytics.ts), so it reaches every analytics tool at once.
 * Started once per page by components/layout/EventTracking.astro.
 *
 * One listener per kind of interaction on the whole document (no per-element
 * loops), so content added later is tracked too. Thresholds:
 * INTERACTIONS in src/config/analytics.ts. Event catalog: docs/analytics.md.
 *
 * Opting an element in or labelling it, without any JavaScript:
 *   data-track="name"           send this event name too on click (with ui_click)
 *   data-track-label="..."      the label to report (default: its text / aria-label)
 *   data-track-section="..."    names the page section its contents belong to
 *   data-track-hover            report hovers on this element (links, buttons
 *                               and cards are covered already)
 *   data-track-ignore           never report this element
 */

import { track, trackConversion, type TrackParams } from './analytics';
import { INTERACTIONS } from '../config/analytics';
import { FORMS } from '../config/church';

const CLICKABLE = 'a[href], button, summary, [role="button"], [data-track], input[type="checkbox"], input[type="radio"]';
const HOVERABLE = `${CLICKABLE}, .event-card, .group-card, .hero-card, .action-card, [data-track-hover]`;
/** Buttons whose impressions (cta_view) are reported */
const CTA = '.btn, .btn-large, .btn-primary, .btn-secondary, .hero-card, [data-track-cta]';

/** Planning Center form id → its name in reports (from config FORMS) */
const FORM_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(FORMS).map(([key, id]) => [id, key]),
);

// ---------------------------------------------------------------------------
// Describing an element
// ---------------------------------------------------------------------------

/** The text a person sees on (or hears for) an element */
function labelOf(el: Element): string {
  const own = (el as HTMLElement).dataset?.trackLabel || el.getAttribute('aria-label') || el.getAttribute('title');
  if (own) return own;
  const text = (el as HTMLElement).innerText || el.textContent || '';
  if (text.trim()) return text;
  const img = el.querySelector('img[alt]');
  return img?.getAttribute('alt') || el.tagName.toLowerCase();
}

/** Which part of the page an element is in: header, footer, nav or the nearest named section */
function sectionOf(el: Element): string {
  const named = el.closest<HTMLElement>('[data-track-section]');
  if (named) return named.dataset.trackSection!;
  if (el.closest('header')) return 'header';
  if (el.closest('footer')) return 'footer';
  if (el.closest('nav')) return 'nav';
  const section = el.closest('section, aside, [class*="section"]');
  if (!section) return 'page';
  return section.id || section.querySelector('h1, h2, h3')?.textContent?.trim() || String(section.className).split(' ')[0] || 'section';
}

/** What kind of destination a link goes to */
function linkType(a: HTMLAnchorElement): string {
  const href = a.getAttribute('href') || '';
  if (href.startsWith('tel:')) return 'phone';
  if (href.startsWith('mailto:')) return 'email';
  if (href.startsWith('sms:')) return 'sms';
  if (href.startsWith('#')) return 'in_page';
  if (a.hasAttribute('download') || /\.(pdf|ics|docx?|xlsx?|zip)(\?|$)/i.test(href)) return 'download';
  if (a.matches('[data-open-in-church-center-modal]')) return href.includes('/giving') ? 'giving' : 'church_center_form';
  let url: URL;
  try { url = new URL(href, location.href); } catch { return 'other'; }
  if (url.host === location.host) return 'internal';
  if (/google\.[a-z.]+\/maps|maps\.google|maps\.apple/.test(url.href)) return 'directions';
  if (/churchcenter\.com/.test(url.host)) return 'church_center';
  if (/(facebook|instagram|youtube|youtu\.be|x\.com|twitter|tiktok)\./.test(url.host)) return 'social';
  return 'outbound';
}

/** Common parameters for an element */
function describe(el: Element): TrackParams {
  const a = el.closest('a[href]') as HTMLAnchorElement | null;
  return {
    event_label: labelOf(el),
    element: el.tagName.toLowerCase(),
    element_class: String((el as HTMLElement).className || '').split(' ').filter((c) => c && !c.startsWith('astro-')).slice(0, 3).join(' '),
    section: sectionOf(el),
    link_url: a?.href,
    link_type: a ? linkType(a) : undefined,
  };
}

// ---------------------------------------------------------------------------
// Clicks (and the business meaning of some of them)
// ---------------------------------------------------------------------------

function onClick(e: MouseEvent): void {
  const el = (e.target as Element | null)?.closest(CLICKABLE);
  if (!el || el.closest('[data-track-ignore]')) return;
  const p = describe(el);
  track('ui_click', p);

  const own = (el as HTMLElement).dataset?.track;
  if (own) track(own, p);

  // Named events (kept from the first tracking setup, so reports continue)
  if (el.matches(CTA)) track('cta_click', p);
  if (el.closest('.nav-menu')) track('navigation_click', p);
  if (el.closest('.social-links')) track('social_click', p);
  if (el.matches('.group-link')) track('event_group_click', p);

  switch (p.link_type) {
    case 'phone':
      track('phone_call', p);
      trackConversion('contact', { ...p, event_category: 'contact' });
      break;
    case 'email':
      track('email_click', p);
      trackConversion('contact', { ...p, event_category: 'contact' });
      break;
    case 'church_center_form':
    case 'giving': {
      const id = String(p.link_url).match(/forms\/(\d+)/)?.[1];
      const form = p.link_type === 'giving' ? 'giving' : (id && FORM_NAMES[id]) || 'form';
      track('form_open', { ...p, form_type: form });
      trackConversion('lead', { ...p, form_type: form });
      break;
    }
    case 'outbound':
    case 'social':
    case 'directions':
    case 'church_center':
      track('outbound_click', p);
      break;
  }
}

// ---------------------------------------------------------------------------
// Hovers (mouse only): once per element, after resting on it
// ---------------------------------------------------------------------------

function startHovers(): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const seen = new WeakSet<Element>();
  let count = 0;
  let timer = 0;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || count >= INTERACTIONS.hoverMaxPerPage) return;
    const el = (e.target as Element | null)?.closest(HOVERABLE);
    if (!el || seen.has(el) || el.closest('[data-track-ignore]')) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!el.matches(':hover') || seen.has(el)) return;
      seen.add(el);
      count++;
      track('ui_hover', describe(el));
    }, INTERACTIONS.hoverDwellMs);
  }, { passive: true });
}

// ---------------------------------------------------------------------------
// Scrolling, sections seen, buttons seen
// ---------------------------------------------------------------------------

let maxScroll = 0;

function startScroll(): void {
  const marks: number[] = [...INTERACTIONS.scrollMarks];
  let ticking = false;
  const check = () => {
    ticking = false;
    const room = document.documentElement.scrollHeight - innerHeight;
    const pct = room <= 0 ? 100 : Math.min(100, Math.round((scrollY / room) * 100));
    maxScroll = Math.max(maxScroll, pct);
    while (marks.length && pct >= marks[0]) {
      const mark = marks.shift()!;
      track('scroll_depth', { event_label: `${mark}%`, percent_scrolled: mark });
    }
    if (!marks.length) removeEventListener('scroll', onScroll);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
  addEventListener('scroll', onScroll, { passive: true });
  check(); // a short page is fully seen without scrolling
}

/** Report each matching element once, after it has been on screen long enough */
function onceSeen(selector: string, ratio: number, dwellMs: number, max: number, report: (el: Element) => void): void {
  if (!('IntersectionObserver' in window)) return;
  const timers = new Map<Element, number>();
  let count = 0;
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const el = entry.target;
      if (entry.isIntersecting) {
        timers.set(el, window.setTimeout(() => {
          if (count >= max) return io.disconnect();
          count++;
          io.unobserve(el);
          report(el);
        }, dwellMs));
      } else {
        clearTimeout(timers.get(el));
      }
    }
  }, { threshold: ratio });
  document.querySelectorAll(selector).forEach((el) => { if (!el.closest('[data-track-ignore]')) io.observe(el); });
}

// ---------------------------------------------------------------------------
// Time (visible time only) and the page summary when leaving
// ---------------------------------------------------------------------------

function startTimers(): void {
  const marks: number[] = [...INTERACTIONS.timeMarks];
  let visibleMs = 0;
  let since = document.visibilityState === 'visible' ? performance.now() : 0;
  const elapsed = () => visibleMs + (since ? performance.now() - since : 0);

  const tick = () => {
    const s = elapsed() / 1000;
    while (marks.length && s >= marks[0]) {
      const mark = marks.shift()!;
      track('time_on_page', { event_label: `${mark}s`, time_seconds: mark });
    }
  };
  const interval = setInterval(() => { tick(); if (!marks.length) clearInterval(interval); }, 1000);

  let summarized = false;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      visibleMs = elapsed();
      since = 0;
      // Leaving (or switching away): one summary per page view
      if (!summarized) {
        summarized = true;
        track('page_engagement', {
          engaged_seconds: Math.round(visibleMs / 1000),
          max_scroll_percent: maxScroll,
          event_label: location.pathname,
        });
      }
    } else {
      since = performance.now();
    }
  });
}

// ---------------------------------------------------------------------------
// Toggles, copying, forms
// ---------------------------------------------------------------------------

function startOther(): void {
  // <details> opened / closed (the toggle event doesn't bubble: capture it)
  document.addEventListener('toggle', (e) => {
    const d = e.target as HTMLDetailsElement;
    if (!(d instanceof HTMLDetailsElement) || d.closest('[data-track-ignore]')) return;
    const summary = d.querySelector('summary');
    track('ui_toggle', { ...describe(summary || d), state: d.open ? 'open' : 'closed' });
  }, true);

  document.addEventListener('copy', () => {
    const text = String(getSelection() || '').trim();
    if (text) track('copy_text', { event_label: text.slice(0, 80), section: sectionOf(getSelection()!.anchorNode?.parentElement || document.body) });
  });

  // Site forms (none today: every form is a Church Center form in a modal)
  const started = new WeakSet<Element>();
  document.addEventListener('focusin', (e) => {
    const form = (e.target as Element).closest?.('form');
    if (!form || started.has(form)) return;
    started.add(form);
    track('form_start', { event_label: form.getAttribute('name') || form.id || form.getAttribute('action') || 'form', section: sectionOf(form) });
  });
  document.addEventListener('submit', (e) => {
    const form = e.target as HTMLFormElement;
    const p = { event_label: form.getAttribute('name') || form.id || form.getAttribute('action') || 'form', section: sectionOf(form) };
    track('form_submit', p);
    trackConversion('lead', { ...p, form_type: 'site_form' });
  }, true);
}

// ---------------------------------------------------------------------------

/** Start tracking every interaction on this page (once). */
export function startInteractionTracking(): void {
  const w = window as any;
  if (w.__interactionsStarted) return;
  w.__interactionsStarted = true;

  document.addEventListener('click', onClick, true);
  startHovers();
  startScroll();
  startTimers();
  startOther();
  onceSeen('main section, main > aside, footer', INTERACTIONS.sectionVisibleRatio, INTERACTIONS.sectionVisibleMs, 50,
    (el) => track('section_view', { event_label: sectionOf(el), section: sectionOf(el) }));
  onceSeen(CTA, 0.75, 500, INTERACTIONS.ctaViewMaxPerPage, (el) => track('cta_view', describe(el)));
}
