/**
 * Deferring work until the page is ready: the shared way to keep anything
 * that isn't needed for the first screen off the critical path.
 *
 *   whenIdleAfterLoad(() => loadScript('https://...'));   // trackers (utils/analytics.ts)
 *   whenIdleAfterLoad(loadNextSlides, 500);                 // HeroSlider slides 2-5
 */

const w = globalThis as any;

/** Run `fn` once the page has loaded and the browser is idle (at most `timeout` ms after load). */
export function whenIdleAfterLoad(fn: () => void, timeout = 1500): void {
  const idle = () => ('requestIdleCallback' in w ? w.requestIdleCallback(fn, { timeout }) : setTimeout(fn, 1));
  if (document.readyState === 'complete') idle();
  else w.addEventListener('load', idle, { once: true });
}

/** Load a script without blocking anything. */
export function loadScript(src: string, onload?: () => void): void {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  if (onload) s.onload = onload;
  document.head.appendChild(s);
}
