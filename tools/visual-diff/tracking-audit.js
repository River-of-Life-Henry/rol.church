/**
 * Tracking audit: proves every kind of interaction reaches every analytics
 * tool, WITHOUT sending anything (each tool's "send" endpoint is intercepted
 * and answered locally). Loads /next-steps/visit/ with ?analytics=debug, then
 * hovers, scrolls, opens a <details>, clicks a phone, email, Church Center
 * form, menu, outbound and internal link, copies text, waits 10s and leaves.
 * Prints the events each tool tried to send.
 *
 *   node tools/visual-diff/tracking-audit.js [baseUrl]   (default https://dev.rol.church)
 *
 * A normal Chrome user agent is required: the Meta Pixel sends nothing from
 * "HeadlessChrome". The Pixel also never sends from localhost (its allowed
 * domains), so audit the deployed site for Meta. Catalog: docs/analytics.md.
 */
const base = (process.argv[2] || 'https://dev.rol.church').replace(/\/$/, '');
const { chromium } = require('playwright-core');
const { chromePath } = require('./common.js');
const sent = { ga4: [], meta: [], clarity: [] };
const tally = (arr) => arr.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' });
  // Intercept the "send data" endpoints only: record, answer 204, never forward
  await ctx.route(/google-analytics\.com\/g\/collect|analytics\.google\.com\/g\/collect/, (r) => {
    const req = r.request(); const all = [req.url(), req.postData() || ''].join('\n');
    for (const m of all.matchAll(/(?:^|[?&\n])en=([^&\n]+)/g)) sent.ga4.push(decodeURIComponent(m[1]));
    r.fulfill({ status: 204 });
  });
  await ctx.route(/facebook\.com\/tr/, (r) => {
    const req = r.request(); const u = new URL(req.url()); let ev = u.searchParams.get('ev');
    if (!ev && req.postData()) ev = (req.postData().match(/ev=([^&]+)/) || [])[1];
    sent.meta.push(decodeURIComponent(ev || '?')); r.fulfill({ status: 200, body: '' });
  });
  await ctx.route(/clarity\.ms\/collect/, (r) => { sent.clarity.push('collect'); r.fulfill({ status: 204 }); });
  const p = await ctx.newPage();
  const logs = []; p.on('console', (m) => { if (m.type() === 'debug') logs.push(m.text().split(' ')[0] + ' ' + m.text().split(' ')[1]); });
  await p.goto(base + '/next-steps/visit/?analytics=debug', { waitUntil: 'load' });
  await p.waitForTimeout(2500); // trackers load after load+idle
  await p.evaluate(() => { const orig = window.clarity; window.__cl = []; window.clarity = function () { window.__cl.push(Array.from(arguments).slice(0, 2).join(':')); return orig.apply(this, arguments); }; });
  // Stop navigations, keep our capture-phase listener first
  await p.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()));
  await p.hover('main .btn:visible >> nth=0'); await p.waitForTimeout(900);
  await p.mouse.wheel(0, 20000); await p.waitForTimeout(1600);
  const sum = await p.$('details summary'); if (sum) { await sum.click(); await p.waitForTimeout(200); }
  for (const sel of ['a[href^="tel:"]', 'a[href^="mailto:"]', '[data-open-in-church-center-modal]', '.nav-menu a', 'footer a[href^="http"]', 'a[href^="/"]']) {
    const el = await p.$(sel); if (el) { await el.evaluate((n) => n.click()); await p.waitForTimeout(150); }
  }
  await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1') || document.body); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy'); });
  await p.waitForTimeout(10500); // time_on_page 10s
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(9000);
  const cl = await p.evaluate(() => window.__cl);
  console.log('track() calls (debug console):', JSON.stringify(tally(logs)));
  console.log('\nGA4 hits by event:', JSON.stringify(tally(sent.ga4)));
  console.log('\nMeta Pixel hits by event:', JSON.stringify(tally(sent.meta)));
  console.log('\nClarity calls after load:', JSON.stringify(tally(cl.filter((c) => c.startsWith('event:')).map((c) => c.slice(6)))));
  console.log('Clarity collect requests:', sent.clarity.length);
  await b.close();
})();
