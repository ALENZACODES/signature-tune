// samples.js
//
// Three sample cards for the judges page and the demo. Each card is built with
// the real codec packer, so it passes the same validation as any card made by a
// sender. All greeting data here is fictional. The cards are:
//
//   1. The primary demo card for Michael, from Sarah.
//   2. A birthday card for Nana.
//   3. A thank you from a student to a teacher.

import { validateCard, packFragment, buildLink } from './codec.js';

// Raw fictional card fields.
const RAW_SAMPLES = [
  {
    title: 'For Michael',
    name: 'Michael Smith',
    message: 'I love you Michael Smith, you are my all',
    sender: 'Sarah'
  },
  {
    title: 'Birthday card',
    name: 'Nana',
    message: 'Happy birthday. Thank you for every song you sang to me.',
    sender: 'Priya'
  },
  {
    title: 'Thank you note',
    name: 'Mr Okafor',
    message: 'Thank you for a wonderful year. I learned so much from you.',
    sender: 'Alex'
  }
];

/**
 * Build the validated sample cards with their real card links. Throws if any
 * sample fails validation, which would signal a broken sample rather than a
 * user error.
 * @returns {Array<{title: string, card: {name: string, message: string, sender: string}, fragment: string, link: string}>}
 */
export function buildSamples() {
  return RAW_SAMPLES.map((raw) => {
    const result = validateCard(raw.name, raw.message, raw.sender);
    if (!result.ok) {
      throw new Error(`Sample "${raw.title}" failed validation: ${result.reason}`);
    }
    const fragment = packFragment(result.card);
    const link = buildLink(result.card);
    return { title: raw.title, card: result.card, fragment, link };
  });
}

export const SAMPLES = buildSamples();
