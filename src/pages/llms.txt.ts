/**
 * /llms.txt — a plain-Markdown fact sheet for AI assistants (llmstxt.org).
 *
 * Generated at build time from the central facts (config/church.ts,
 * config/faq.ts, utils/locations.ts, groups.json), so it can never drift from
 * the site. Search engines don't rank on it; it's a cheap, accurate summary.
 * Never mention Chillicothe here (it is only on /chillicothe).
 */
import type { APIRoute } from 'astro';
import { AGES, CHURCH, FOUNDATIONS_CLASS, SERVICE_TIMES, SOCIAL, YOUTH_TIME, FEATURES } from '../config/church';
import { VISIT_FAQ } from '../config/faq';
import { absoluteUrl } from '../utils/seo';
import { LISTED_GROUPS } from '../utils/groups';

const groups = LISTED_GROUPS;

const pages: [string, string, string][] = [
  ['Plan Your Visit', '/next-steps/visit/', 'service times, parking, kids, what to expect'],
  ['Directions', '/directions/', 'map and parking'],
  ['Next Steps', '/next-steps/', 'visit, connect, Foundations class, baptism, groups, volunteering'],
  ['Connect', '/connect/', 'let us know you visited, prayer requests, questions'],
  ['Events', '/events/', 'upcoming events'],
  ['Groups', '/groups/', groups.map(g => g.name).join(', ')],
  ['Watch Live', '/live/', 'live stream of Sunday worship and Wednesday Bible Study'],
  ['Baptism', '/next-steps/baptism/', 'baptism by immersion in the name of Jesus Christ (Acts 2:38)'],
  ['Foundations Class', '/next-steps/foundations/', `what we believe and how to get connected; a new class starts ${FOUNDATIONS_CLASS.frequency}`],
  ['Our Pastor', '/about/pastor/', `Pastors ${CHURCH.pastors}`],
  ['About', '/about/', 'who we are'],
  ['Contact', '/about/contact/', 'phone, email, message form'],
  ['Give', '/give/', 'online giving'],
];

export const GET: APIRoute = () => {
  const loc = CHURCH.location;
  const lines = [
    `# ${CHURCH.name}`,
    '',
    `> ${CHURCH.description}`,
    '',
    '## Facts',
    '',
    `- Address: ${loc.label}, ${loc.full} (free parking behind the building; enter through the main doors)`,
    `- Phone: ${CHURCH.phone}`,
    ...(CHURCH.mailingAddress ? [`- Mailing address (mail and checks; not for visits): ${CHURCH.mailingAddress.join(', ')}`] : []),
    `- Email: ${CHURCH.email}`,
    `- Pastors: ${CHURCH.pastors}`,
    `- Fellowship: ${CHURCH.fellowship.name} (${CHURCH.fellowship.short}), ${CHURCH.fellowship.url}`,
    `- Website: ${absoluteUrl('/')}`,
    `- Facebook: ${SOCIAL.facebook}`,
    `- YouTube (past services): ${SOCIAL.youtube}`,
    `- Church Center (events, groups, giving, forms): ${SOCIAL.churchCenter}`,
    '',
    '## Service times (Central Time)',
    '',
    ...SERVICE_TIMES.flatMap(d => d.services.map(s => `- ${d.day} ${s.time}: ${s.name}`)),
    `- Kids (${AGES.kids}): Sunday School during Christian Education`,
    `- Youth (ages ${AGES.youth}): ${YOUTH_TIME}`,
    `- Watch live: ${absoluteUrl('/live/')} (Sundays and Wednesdays)${FEATURES.phoneLive ? `; listen by phone at ${CHURCH.phone}` : ''}`,
    '',
    '## Visiting: questions and answers',
    '',
    ...VISIT_FAQ.flatMap(f => [`### ${f.q}`, '', f.a, '']),
    '## Key pages',
    '',
    ...pages.map(([name, path, what]) => `- [${name}](${absoluteUrl(path)}): ${what}`),
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
