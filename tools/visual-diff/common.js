/**
 * Shared setup for the visual tools (shoot.js, header-audit.js, clip-audit.js,
 * mobile-audit.js), so they all test the same pages at the same sizes.
 *
 *   const { BASE, listPages, chromePath, testSizes, freezeClock } = require('./common');
 *
 * - SIZES come from src/config/breakpoints.json ("test"): phones on both sides
 *   of every breakpoint, tablets, laptop and desktop. Narrow a run with
 *   SIZES=iphone15,desktop1440 (names from that file).
 * - Pages: every dist/** /index.html (run `npm run build` first), or
 *   PAGES=/,/live/ (comma list) or PAGES=file.txt (one path per line).
 * - Chrome: CHROME_PATH, else the newest Playwright Chromium in the user cache.
 * - playwright-core comes from this folder's node_modules (npm install here) or
 *   NODE_PATH.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.resolve(__dirname, '../..');
const BREAKPOINTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/config/breakpoints.json'), 'utf8'));

/** Base URL from argv[index] (default the local `astro preview` on 4329). */
function baseUrl(argIndex = 2) {
  return (process.argv[argIndex] || 'http://localhost:4329').replace(/\/$/, '');
}

/** Paths of every built page, sorted, or the PAGES override. */
function listPages() {
  const env = process.env.PAGES;
  if (env) {
    // A file of paths (one per line), or a comma list of page paths ('/' is a page, not a file)
    if (!env.startsWith('/') && fs.existsSync(env) && fs.statSync(env).isFile()) return fs.readFileSync(env, 'utf8').trim().split('\n');
    return env.split(',');
  }
  // DIST=dist-x when the site was built elsewhere (astro build --outDir dist-x)
  const dist = path.join(ROOT, process.env.DIST || 'dist');
  const found = [];
  (function walk(dir) {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      // Short-link pages (pages/[short].astro) forward at once: nothing to look at
      else if (f.name === 'index.html' && !/http-equiv="refresh"/.test(fs.readFileSync(p, 'utf8'))) found.push(('/' + path.relative(dist, path.dirname(p)).split(path.sep).join('/') + '/').replace(/\/+/g, '/'));
    }
  })(dist);
  return found.sort();
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  const dirs = fs.existsSync(cache) ? fs.readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort() : [];
  if (!dirs.length) throw new Error('No Chrome found: set CHROME_PATH or install a Playwright Chromium');
  return path.join(cache, dirs.pop(), 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
}

/**
 * Test sizes: [{ name, width, height, mobile }] from breakpoints.json,
 * optionally filtered by SIZES=… and by a predicate (e.g. touch devices only).
 */
function testSizes(filter = () => true) {
  const only = process.env.SIZES ? new Set(process.env.SIZES.split(',')) : null;
  return BREAKPOINTS.test.filter(s => (!only || only.has(s.name)) && filter(s));
}

/** Browser context options for a size (touch + mobile viewport on phones/tablets). */
function contextOptions(size, extra = {}) {
  return { viewport: { width: size.width, height: size.height }, isMobile: size.mobile, hasTouch: size.mobile, ...extra };
}

/**
 * Init script that freezes the clock at `at` (ms). With `ticking`, time runs
 * on from there (countdowns move); otherwise it stands still (screenshots).
 */
function freezeClock(at, { ticking = false, fixRandom = false } = {}) {
  const now = ticking ? `F + (D.now() - S)` : 'F';
  return `{ const F=${at}; const D=Date; const S=D.now(); class FD extends D { constructor(...a){ super(...(a.length?a:[${now}])); } static now(){ return ${now}; } } window.Date=FD;${fixRandom ? ' Math.random=()=>0.42;' : ''} }`;
}

/** Saturday 2 PM Chicago: no service running (countdown on /live). */
const SATURDAY = Date.parse('2026-12-05T20:00:00Z');
/** Sunday 10:30 AM Chicago: a service is live. */
const SUNDAY_LIVE = Date.parse('2026-12-06T16:30:00Z');

module.exports = { ROOT, BREAKPOINTS, baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY, SUNDAY_LIVE };
