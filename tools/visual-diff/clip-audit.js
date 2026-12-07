/**
 * Clipped / covered content audit.
 *
 *   node tools/visual-diff/clip-audit.js [baseUrl]      (default http://localhost:4329)
 *   PAGES=/,/live/ SIZES=iphone15,ipad1024 node tools/visual-diff/clip-audit.js
 *
 * Finds text, links, buttons, form fields and pictures that a visitor cannot
 * fully see because something is painted over them or cuts them off:
 *   - a slant (`clip-path`) cutting into its own content (the home address
 *     under the service bar's slanted bottom on phones; review avatars in the
 *     slanted corner of their card)
 *   - the next/previous section's slanted edge drawn over it
 *   - an `overflow: hidden` box too small for its content, or content wider
 *     than the screen
 *   - a menu opening behind the content after it (z-index)
 *   - anything else laid over it
 *
 * How: fixed chrome (header, hello bar, popups) is hidden, so only page content
 * is tested (header clearance is header-audit.js's job). Then, one screen at a
 * time, it samples points across every line of text (left, middle and right, a
 * third and two thirds down) and every control/picture, and asks the browser
 * what is painted on top there (`elementFromPoint`, which respects clip-path
 * and overflow clipping). If that isn't the element itself or something inside
 * it, the point is covered. Text cut short on purpose (ellipsis, line clamp),
 * collapsed submenus and closed menus are skipped.
 *
 * States, at every test size in src/config/breakpoints.json (common.js):
 *   - every page, with the hello bar (featured event), Saturday 2 PM
 *     (countdown on /live)
 *   - home, /live, the pastor page and the first event page also without the
 *     hello bar, and on Sunday 10:30 AM (live: header dot, player, popup)
 *   - the first and last "Add to Calendar" menu on each page, open
 *   - every testimonial on the home page
 *   - the mobile menu open with each submenu open (≤1024px), or each desktop
 *     dropdown open
 * A clean run prints "Nothing clipped or covered."
 */
const { chromium } = require('playwright-core');
const { baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY, SUNDAY_LIVE } = require('./common');

const BASE = baseUrl();

/**
 * Runs in the page: hides fixed chrome, then checks everything in [root]
 * (default the whole body) screen by screen. Returns problem strings.
 */
async function checkPage(page, label, rootSelector) {
  return page.evaluate(async ({ label, rootSelector }) => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    // Hide fixed/sticky chrome so it doesn't count as "covering" content
    // (except the thing we're testing, e.g. an open mobile menu)
    const root = rootSelector ? document.querySelector(rootSelector) : document.body;
    if (!root) return [];
    // Run again on every screen: popups (prayer prompt, live popup) appear on a timer
    const hideChrome = () => {
      for (const el of document.querySelectorAll('body *')) {
        if (el.contains(root) || (root !== document.body && root.contains(el))) continue;
        const pos = getComputedStyle(el).position;
        if (pos === 'fixed' || pos === 'sticky') el.style.setProperty('display', 'none', 'important');
      }
    };
    hideChrome();
    // Chrome lays out (but doesn't paint) a closed <details>'s content: skip it
    const inClosedDetails = el => { const d = el.closest('details:not([open])'); return !!d && !d.querySelector(':scope > summary')?.contains(el); };
    const ancestors = function* (el) { for (let e = el; e && e !== document.body; e = e.parentElement) yield e; };
    const visible = el => {
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
        // Inside a collapsed panel (e.g. a closed submenu: max-height 0 + overflow hidden)
        if (e !== el && s.overflow !== 'visible' && e.getBoundingClientRect().height < 2) return false;
      }
      return true;
    };
    // Targets: elements with their own text, plus controls
    const targets = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script, style, noscript, .sr-only, svg, [aria-hidden="true"], template')) continue;
      if (inClosedDetails(el)) continue;
      // Cut short on purpose: ellipsis, or a line clamp with a "read more"
      if (getComputedStyle(el).textOverflow === 'ellipsis') continue;
      if ([...ancestors(el)].some(a => getComputedStyle(a).webkitLineClamp !== 'none')) continue;
      targets.push({ el, node: n });
      seen.add(el);
    }
    // Controls and pictures (an avatar or photo poking into a slant counts too)
    for (const el of root.querySelectorAll('a[href], button, input, select, textarea, summary, img')) {
      // decorative pictures (aria-hidden, e.g. the faces behind the reviews) are meant to sit under a wash
      if (!seen.has(el) && !el.closest('.sr-only, .hero-slider, [aria-hidden="true"]') && !inClosedDetails(el)) targets.push({ el, node: null });
    }
    const vh = window.innerHeight, vw = window.innerWidth;
    const problems = new Map();
    const report = (el, why) => {
      const name = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).filter(c => !c.startsWith('astro-')).join('.') : ''}`;
      const text = (el.textContent || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 45);
      const key = `${name} "${text}"`;
      if (!problems.has(key)) problems.set(key, why);
    };
    const docH = document.documentElement.scrollHeight;
    // Walk the page a screen at a time (scroll is instant: the html has smooth scrolling off here)
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y < docH; y += Math.floor(vh * 0.8)) {
      window.scrollTo(0, y);
      await sleep(60);
      hideChrome();
      for (const { el, node } of targets) {
        if (!visible(el)) continue;
        let rects;
        if (node) { const r = document.createRange(); r.selectNodeContents(node); rects = [...r.getClientRects()]; }
        else rects = [el.getBoundingClientRect()];
        for (const rc of rects) {
          if (rc.width < 2 || rc.height < 2) continue;
          // Only test lines fully on this screen
          if (rc.top < 0 || rc.bottom > vh) continue;
          if (rc.right < 0 || rc.left > vw) { report(el, `off screen sideways (x=${Math.round(rc.left)})`); continue; }
          // Pictures: test inside their visible shape (round photos have empty
          // corners), and only for being clipped (photos behind captions or
          // text are by design). Text and controls: edge to edge.
          const isImg = el.tagName === 'IMG';
          const xs = isImg ? [rc.left + rc.width * 0.3, rc.left + rc.width / 2, rc.right - rc.width * 0.3]
            : [rc.left + Math.min(3, rc.width / 4), rc.left + rc.width / 2, rc.right - Math.min(3, rc.width / 4)];
          const ys = isImg ? [rc.top + rc.height * 0.3, rc.top + rc.height * 0.7] : [rc.top + rc.height / 3, rc.top + rc.height * 2 / 3];
          for (const x of xs) for (const yy of ys) {
            if (x < 0 || x >= vw) { report(el, `cut off at the screen edge (x=${Math.round(x)})`); continue; }
            const hit = document.elementFromPoint(x, yy);
            if (!hit || hit === el || el.contains(hit)) continue;
            // An ancestor answered: fine if el just doesn't take pointer events
            if (hit.contains(el) && getComputedStyle(el).pointerEvents === 'none') continue;
            if (hit.contains(el)) {
              // The ancestor is hit at a point inside el's text: el is clipped
              // away there (clip-path / overflow) while the ancestor isn't.
              // Confirm by checking el's own box contains the point.
              report(el, `clipped (shows ${hit.tagName.toLowerCase()}.${String(hit.className).split(' ')[0]} there)`);
              continue;
            }
            if (isImg) continue;
            // An invisible enlarged tap area (.tap-target::after) isn't painted
            const hr = hit.getBoundingClientRect();
            if (hit.closest('.tap-target') && (x < hr.left || x > hr.right || yy < hr.top || yy > hr.bottom)) continue;
            const hn = `${hit.tagName.toLowerCase()}.${String(hit.className).trim().split(/\s+/)[0] || ''}`;
            report(el, `covered by ${hn}`);
          }
        }
      }
    }
    window.scrollTo(0, 0);
    return [...problems].map(([k, why]) => `${label}: ${k} — ${why}`);
  }, { label, rootSelector });
}

(async () => {
  const pages = listPages();
  const firstEvent = pages.find(p => /^\/events\/[^/]+\/$/.test(p));
  const extraStatePages = new Set(['/', '/live/', '/about/pastor/', firstEvent]);
  const b = await chromium.launch({ executablePath: chromePath() });
  const all = [];
  const STATES = [
    { name: 'saturday', at: SATURDAY, hello: true, pages: () => true, interact: true },
    { name: 'saturday no-hello', at: SATURDAY, hello: false, pages: p => extraStatePages.has(p) },
    { name: 'sunday-live', at: SUNDAY_LIVE, hello: true, pages: p => extraStatePages.has(p) },
  ];
  for (const size of testSizes()) {
    for (const state of STATES) {
      const ctx = await b.newContext(contextOptions(size));
      await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
      await ctx.addInitScript(freezeClock(state.at, { ticking: true }));
      const tag = `${size.name} ${state.name}`;
      const open = async pagePath => {
        const p = await ctx.newPage();
        await p.goto(BASE + pagePath, { waitUntil: 'networkidle' }).catch(() => {});
        await p.evaluate(() => document.fonts.ready);
        if (!state.hello) await p.evaluate(() => { document.querySelector('.hello-bar')?.remove(); document.body.classList.remove('has-hello-bar'); });
        await p.waitForTimeout(300);
        return p;
      };
      for (const pagePath of pages.filter(state.pages)) {
        const p = await open(pagePath);
        const label = `${tag} ${pagePath}`;
        all.push(...await checkPage(p, label));
        if (state.interact) {
          // First and last Add to Calendar menu, open (they share one component)
          const n = await p.$$eval('details.add-cal', d => d.length);
          for (const i of n ? [...new Set([0, n - 1])] : []) {
            await p.reload({ waitUntil: 'networkidle' });
            await p.evaluate(i => { const d = document.querySelectorAll('details.add-cal')[i]; if (!d) return; d.open = true; d.scrollIntoView({ block: 'center' }); }, i);
            await p.waitForTimeout(150);
            all.push(...await checkPage(p, `${label} [add-to-calendar #${i + 1} open]`, 'details.add-cal[open]'));
          }
          // Every testimonial (each column shows one at a time)
          if (pagePath === '/') {
            const count = await p.$$eval('.testimonial-stack', st => Math.max(0, ...st.map(s => s.children.length))).catch(() => 0);
            for (let i = 1; i < count; i++) {
              await p.evaluate(i => {
                for (const st of document.querySelectorAll('.testimonial-stack')) {
                  [...st.children].forEach((c, j) => { c.classList.toggle('exiting', false); c.classList.toggle('active', j === i % st.children.length); });
                }
              }, i);
              await p.waitForTimeout(700);
              all.push(...await checkPage(p, `${label} [testimonials ${i + 1}]`, '.testimonials-section'));
            }
          }
        }
        await p.close();
      }
      // Menus: once per size
      if (state.interact) {
        const p = await open('/about/');
        if (size.width <= 1024) {
          await p.click('.hamburger');
          await p.waitForTimeout(500);
          all.push(...await checkPage(p, `${tag} [mobile menu open]`, '.nav-menu'));
          // Each submenu open (they open on tap/focus: :focus-within)
          const subs = await p.$$('.nav-menu > li.has-dropdown');
          for (let i = 0; i < subs.length; i++) {
            await subs[i].evaluate(li => li.querySelector('.dropdown a')?.focus({ preventScroll: true }));
            await p.waitForTimeout(500);
            all.push(...await checkPage(p, `${tag} [mobile menu, submenu ${i + 1} open]`, '.nav-menu'));
          }
        } else {
          const drops = await p.$$('.nav-menu > li.has-dropdown');
          for (let i = 0; i < drops.length; i++) {
            await drops[i].hover();
            await p.waitForTimeout(400);
            const sel = await drops[i].evaluate((el, i) => { el.setAttribute('data-audit', i); return `[data-audit="${i}"]`; }, i);
            all.push(...await checkPage(p, `${tag} [dropdown ${i + 1} open]`, sel));
          }
        }
        await p.close();
      }
      await ctx.close();
    }
  }
  await b.close();
  console.log(all.length ? all.join('\n') : 'Nothing clipped or covered.');
})();
