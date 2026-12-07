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
 *                  hidden on the live site and shows a red "fill this in"
 *                  helper (MissingContent, spot "visitFact") on dev and on
 *                  /content-check/. Never guess an answer: ask the church.
 */
import { SERVICE_TIMES } from './church';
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
    text: 'Christian Education classes, including Sunday School for kids through age 11.',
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
  /** The church's answer; null = not confirmed yet (hidden on the live site) */
  answer: string | null;
  icon: IconName;
}

/**
 * Questions first-time guests check before coming (accessibility, babies,
 * kids' safety, where to go). Fill in each `answer` with the church's real
 * answer (never a guess); the card then shows everywhere automatically.
 */
export const VISIT_FACTS: VisitFact[] = [
  {
    q: 'Is the building accessible?',
    answer: null, // e.g. step-free entrance, accessible restroom, accessible parking spots
    icon: 'person',
  },
  {
    q: 'Is there a nursery for babies and toddlers?',
    answer: null, // e.g. a staffed nursery during the 11 AM service, a mothers' room, or "little ones stay with you"
    icon: 'stroller',
  },
  {
    q: 'How do you keep kids safe?',
    answer: null, // e.g. check-in/pick-up process, background-checked volunteers, two adults in every room
    icon: 'checkCircle',
  },
  {
    q: 'Where do I go when I get there?',
    answer: null, // e.g. "a greeter at the main doors walks you to the welcome table, where first-time guests get a small gift"
    icon: 'pin',
  },
];

/** The facts that are confirmed (shown on the live site). */
export const knownVisitFacts = () => VISIT_FACTS.filter(f => f.answer);
