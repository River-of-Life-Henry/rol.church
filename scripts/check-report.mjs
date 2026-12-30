/**
 * How every build check (check-seo, check-faces, check-photos, check-assets,
 * check-golive) reports what it found, so the log, the GitHub annotations and the
 * alert text/email (scripts/site_alert.rb reads these exact lines) say the same thing.
 *
 *   finish('SEO check', { blocking, problems, notices })
 *
 *   blocking  never deploy with this (private content, broken files): always fails
 *   problems  fails a push or a tag (someone is changing the code and can fix it), but
 *             only warns when CONTENT_BUILD=1: deploy.yml sets it when already released
 *             code is rebuilt with new synced data. A heading or a word typed in Planning
 *             Center must never keep every other update off the website.
 *   notices   caused by synced content, whoever is deploying: only ever warns
 *
 * Docs: docs/alerts.md.
 */
const inActions = process.env.GITHUB_ACTIONS === 'true';
/** Already released code + new synced data (deploy.yml) */
export const contentBuild = process.env.CONTENT_BUILD === '1';

// GitHub reads one line per command; % and line breaks are escaped
const esc = s => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

/** Prints everything and exits 1 when something must stop the deploy. */
export function finish(name, { blocking = [], problems = [], notices = [] }) {
  const errors = [...blocking, ...(contentBuild ? [] : problems)];
  const warnings = [...notices, ...(contentBuild ? problems : [])];
  for (const w of warnings) console.log(inActions ? `::warning::${name}: ${esc(w)}` : `⚠ ${name}: ${w}`);
  if (!errors.length) return;
  console.error(`\n✗ ${name}: ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  ${e}`);
  if (inActions) for (const e of errors) console.log(`::error::${name}: ${esc(e)}`);
  process.exit(1);
}
