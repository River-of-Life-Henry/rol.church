/**
 * /content-check.txt — plain-text version of /content-check/ (the "stuff to
 * update" list), easy to paste into a message or an AI chat.
 */
import type { APIRoute } from 'astro';
import { collectContentIssues, SPOTS } from '../utils/contentCheck';
import { absoluteUrl } from '../utils/seo';

export const GET: APIRoute = () => {
  const issues = collectContentIssues();
  const lines = [
    `River of Life website: ${issues.length} things to update in Planning Center`,
    `(checked ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })} Central)`,
    '',
  ];
  for (const area of new Set(issues.map(i => i.area))) {
    lines.push(`== ${area} ==`);
    for (const i of issues.filter(x => x.area === area)) {
      lines.push(`- ${i.item}: ${SPOTS[i.spot].label} ${i.problem}${i.current ? ` (now: "${i.current}")` : ''}`);
      lines.push(`  Fix: ${SPOTS[i.spot].where}`);
      lines.push(`  Page: ${absoluteUrl(i.url)}`);
    }
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
