#!/usr/bin/env node
// Tell IndexNow (Bing, Yandex, Seznam, Naver; feeds Copilot/ChatGPT search) that rol.church changed.
//
//   node scripts/indexnow.mjs            # every URL in dist/sitemap-*.xml (after a prod build)
//   node scripts/indexnow.mjs URL ...    # just these URLs
//
// The key is the file public/<key>.txt (served at https://rol.church/<key>.txt). Never fails the
// caller: deploy.yml runs it after each prod deploy and a ping problem must not fail the release.
// Docs: docs/research/seo.md (IndexNow).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const HOST = 'rol.church';
const KEY = '5a7eb0ce647893a17022d838ae7ba25b';
const DIST = process.env.DIST_DIR || 'dist';

function sitemapUrls() {
  const files = readdirSync(DIST).filter((f) => /^sitemap-\d+\.xml$/.test(f));
  return files.flatMap((f) =>
    [...readFileSync(join(DIST, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
  );
}

try {
  const urls = (process.argv.length > 2 ? process.argv.slice(2) : sitemapUrls()).filter((u) =>
    u.startsWith(`https://${HOST}/`),
  );
  if (!urls.length) {
    console.log('IndexNow: no rol.church URLs to submit');
    process.exit(0);
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
  });
  console.log(`IndexNow: submitted ${urls.length} URLs → HTTP ${res.status} ${await res.text()}`);
} catch (err) {
  console.log(`IndexNow: skipped (${err.message})`);
}
