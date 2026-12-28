/**
 * What happens after someone says they're interested (Foundations, baptism,
 * volunteering): the three steps SignupSection shows over its button.
 *
 * Research (docs/research/conversion.md): say what happens next, and don't let
 * anyone think they start this Sunday. Promise only what the church does: it
 * tries to reply within REPLY_TIME (config/church.ts), so say "we try to".
 */
import { FOUNDATIONS_CLASS, REPLY_TIME } from './church';
import type { IconName } from '../utils/icons';

export interface InterestStep {
  title: string;
  text: string;
  icon: IconName;
}

/**
 * The button on each page (under the intro and at the end). Each says what the
 * tap gets you, in the visitor's words; never "Register", "Sign Up" or "Join",
 * which sound like enrolling. Why: docs/research/conversion.md → Button wording.
 */
export const INTEREST_BUTTON = {
  foundations: 'Ask About the Next Class',
  baptism: "Let's Talk About Baptism",
  volunteer: "I'm Interested in Serving",
} as const;

export const AFTER_INTEREST = {
  foundations: [
    { title: "Tell us you're interested", text: "Fill out a short form. You're not signing up for this Sunday.", icon: 'contactCard' },
    { title: "We'll contact you", text: `We try to reply within ${REPLY_TIME}. We'll contact you again when the next start date is set.`, icon: 'chat' },
    { title: 'Join the class', text: `Meet with us ${FOUNDATIONS_CLASS.time} for ${FOUNDATIONS_CLASS.length}.`, icon: 'school' },
  ],
  baptism: [
    { title: "Tell us you're interested", text: 'Ready now or still have questions? Either one is fine.', icon: 'contactCard' },
    { title: "We'll reach out", text: `We try to reply within ${REPLY_TIME}. Someone from River of Life will talk with you and answer your questions.`, icon: 'chat' },
    { title: 'Plan your baptism', text: "Together we'll pick a time and place: the Illinois River or our heated tank.", icon: 'water' },
  ],
  volunteer: [
    { title: 'Tell us about you', text: "Share what you enjoy and what you'd like to do.", icon: 'contactCard' },
    { title: "We'll reach out", text: `We try to reply within ${REPLY_TIME}. We'll get to know you and answer your questions.`, icon: 'chat' },
    { title: 'Find your fit', text: "Together we'll find the team that suits you best.", icon: 'heart' },
  ],
} satisfies Record<string, InterestStep[]>;
