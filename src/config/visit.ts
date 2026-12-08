/**
 * First-visit content: the one place for what a first-time guest is told about
 * their first Sunday. Used by the FirstSunday widget (home page and Plan Your
 * Visit), the "Good to know" cards on Plan Your Visit, /content-check/ and
 * llms.txt. Research behind it: docs/research/first-time-visitors.md.
 *
 *   FIRST_SUNDAY   the steps of a first Sunday, in order (parking → doors →
 *                  classes → worship → after), built from the central facts
 *                  (SERVICE_TIMES, HENRY), so times and places can't drift
 *   VISIT_FACTS    answers to the questions guests ask that the church still
 *                  has to confirm. `answer: null` = not known yet: the card is
 *                  hidden on the live site; on dev it shows its `sample`
 *                  under a red "sample text, confirm or replace" helper
 *                  (MissingContent, spot "visitFact"), also listed on
 *                  /content-check/. Never present a guess as fact.
 */
import { AGES, SERVICE_TIMES, YOUTH_TIME } from './church';
import { HENRY } from '../utils/locations';
import type { IconName } from '../utils/icons';

const sunday = SERVICE_TIMES.find(d => d.day === 'Sunday')!;
const at = (name: string) => sunday.services.find(s => s.name === name)?.time ?? '';

export interface VisitStep {
  /** Short time or label shown in the step's badge ("10 AM", "Arrive") */
  when: string;
  title: string;
  text: string;
  icon: IconName;
}

/** A first Sunday, step by step. */
export const FIRST_SUNDAY: VisitStep[] = [
  {
    when: 'Arrive',
    title: 'Park out back',
    text: `Free parking in the lot behind the building at ${HENRY.street}. No need to come early, but a few extra minutes makes it easy.`,
    icon: 'car',
  },
  {
    when: 'Doors',
    title: 'Come in the main doors',
    text: "Our welcome team will say hello, help you find your way and get the kids checked in. Tell us you're coming and we'll be watching for you.",
    icon: 'people',
  },
  {
    when: at('Christian Education'),
    title: 'Sunday School',
    text: `Christian Education classes, including Sunday School for kids ${AGES.kids}.`,
    icon: 'stroller',
  },
  {
    when: at('Worship Service'),
    title: 'Worship service',
    text: "Lively, heartfelt worship and a practical message from God's Word, about 90 minutes. Come as you are.",
    icon: 'music',
  },
  {
    when: 'After',
    title: 'Say hello',
    text: "Stick around after service. Pastors Andrew and Chelsea would love to meet you.",
    icon: 'heart',
  },
];

export interface VisitFact {
  /** The guest's question, as they'd ask it */
  q: string;
  /** The church's confirmed answer; null = not confirmed yet */
  answer: string | null;
  /**
   * Sample answer written to read naturally while the real one is pending.
   * Shown ONLY with the red "sample text, confirm or replace" helper (dev site
   * and /content-check/); never on the live site as if it were true.
   */
  sample?: string;
  icon: IconName;
}

/**
 * Questions first-time guests check before coming (accessibility, babies,
 * kids' safety, where to go, giving). Fill in each `answer` with the church's
 * real answer (never a guess): the card then shows everywhere, with no helper.
 * Until then dev shows the `sample` under a red helper and the live site hides
 * the card.
 */
export const VISIT_FACTS: VisitFact[] = [
  {
    q: 'Where do I go when I get there?',
    answer: null,
    sample: "Park in the lot behind the building and come in the main doors. A greeter will say hello, help you check the kids in and show you to a seat. First time? Stop by the welcome table so we can meet you.",
    icon: 'pin',
  },
  {
    q: 'Is the building accessible?',
    answer: null,
    sample: 'Yes. There is a step-free entrance and accessible parking close to the doors, and the sanctuary and restrooms are on one level. Need a hand? Any greeter is glad to help.',
    icon: 'person',
  },
  {
    q: 'Is there a nursery for babies and toddlers?',
    answer: null,
    sample: 'Little ones are always welcome in the service with you. A nursery is available for babies and toddlers during the 11 AM worship service, and you can step out to it any time.',
    icon: 'stroller',
  },
  {
    q: 'How do you keep kids safe?',
    answer: null,
    sample: 'Kids are checked in when you arrive and handed back only to the parent or guardian who checked them in. Our kids\' teachers are trusted, background-checked volunteers.',
    icon: 'checkCircle',
  },
  {
    q: 'Am I expected to give?',
    answer: null,
    sample: "Not at all. You're our guest. If you'd like to give, there's an envelope box at the back of the sanctuary and online giving, but there's no pressure.",
    icon: 'heart',
  },
  {
    q: 'What about my teenager?',
    answer: `Youth (ages ${AGES.youth}) have their own gathering ${YOUTH_TIME}, during Wednesday Bible Study.`,
    icon: 'people',
  },
];

/** The facts that are confirmed (shown on the live site). */
export const knownVisitFacts = () => VISIT_FACTS.filter(f => f.answer);
