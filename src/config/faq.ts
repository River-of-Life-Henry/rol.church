/**
 * Visitor FAQ — plain Q&A that search engines and AI assistants read.
 * Used by Plan a Visit (FAQPage JSON-LD; the page copy says the same things)
 * and /llms.txt. Times and the address come from the central facts, so the
 * answers can't drift from the rest of the site.
 */
import { AGES, CHURCH, SERVICE_TIMES, YOUTH_TIME } from './church';

const sunday = SERVICE_TIMES.find(d => d.day === 'Sunday')!;
const wednesday = SERVICE_TIMES.find(d => d.day === 'Wednesday')!;
const at = (day: typeof sunday, name: string) => day.services.find(s => s.name === name)?.time ?? '';

export interface Faq {
  q: string;
  a: string;
}

export const VISIT_FAQ: Faq[] = [
  {
    q: 'What time are services at River of Life in Henry, IL?',
    a: `Sunday Christian Education is at ${at(sunday, 'Christian Education')} and the Sunday worship service is at ${at(sunday, 'Worship Service')}. Wednesday Bible Study is at ${at(wednesday, 'Bible Study')}.`,
  },
  {
    q: 'Where is River of Life?',
    a: `${CHURCH.location.label} is at ${CHURCH.location.full}. Free parking is in the lot behind the building; enter through the main doors.`,
  },
  {
    q: 'What kind of church is River of Life?',
    a: `River of Life is a Pentecostal church, part of the ${CHURCH.fellowship.name} (${CHURCH.fellowship.short}). Worship is lively and heartfelt, with energetic music, singing, clapping, raised hands and prayer. Guests are welcome to join in or simply take it all in.`,
  },
  {
    q: 'What should I wear?',
    a: "Wear whatever makes you comfortable. You'll see everything from jeans and t-shirts to dresses and button-ups.",
  },
  {
    q: 'How long is the service?',
    a: "The Sunday worship service lasts about 90 minutes: worship followed by a practical message from God's Word.",
  },
  {
    q: 'Is there something for kids?',
    a: `Yes. Sunday School for children ${AGES.kids} meets at ${at(sunday, 'Christian Education')} every Sunday, and youth ages ${AGES.youth} meet ${YOUTH_TIME}.`,
  },
  {
    q: 'When should I arrive?',
    a: `A few minutes before ${at(sunday, 'Worship Service')} gives you time to park in the lot behind the building, check the kids in and find a seat. Families with kids in Sunday School come for ${at(sunday, 'Christian Education')}.`,
  },
  {
    q: 'Can I watch a service online first?',
    a: `Yes. Sunday worship (${at(sunday, 'Worship Service')}) and Wednesday Bible Study (${at(wednesday, 'Bible Study')}) stream live on our Watch Live page, and past services are on YouTube.`,
  },
  {
    q: 'Will I be singled out as a visitor?',
    a: "No. You're free to observe, participate as much as you'd like, and explore at your own pace.",
  },
];

/** FAQPage JSON-LD for a list of questions. */
export function faqSchema(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}
