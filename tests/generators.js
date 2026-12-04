// generators.js
//
// Seeded generators and fixtures for the property tests. All sample greeting
// data is fictional. Builders use the project's own limits so generated cards
// stay within the validation rules unless a test deliberately overflows them.

import { NAME_MAX, MESSAGE_MAX, SENDER_MAX } from '../src/codec.js';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

/**
 * Build a random A to Z string (mixed case) of length 1..maxLen.
 * @param {import('./prop.js').Rng} rng
 * @param {number} [maxLen]
 * @returns {string}
 */
export function azString(rng, maxLen = NAME_MAX) {
  const len = rng.intInRange(1, maxLen);
  let out = '';
  for (let i = 0; i < len; i++) {
    const upper = rng.next() < 0.5;
    const idx = rng.intInRange(0, 25);
    out += upper ? UPPER[idx] : LOWER[idx];
  }
  return out;
}

/**
 * Re-case every letter of an A to Z string randomly, preserving length.
 * @param {import('./prop.js').Rng} rng
 * @param {string} str
 * @returns {string}
 */
export function recase(rng, str) {
  let out = '';
  for (const ch of str) {
    out += rng.next() < 0.5 ? ch.toUpperCase() : ch.toLowerCase();
  }
  return out;
}

// A pool of varied, well-formed Unicode code points for fallback coverage:
// ASCII letters and punctuation, accented Latin, Greek, Cyrillic, Arabic,
// Hebrew, CJK, and astral-plane emoji.
const UNICODE_POOL = [
  ...UPPER, ...LOWER,
  ' ', '.', '!', '?', ',', ';', ':', "'", '"', '-', '(', ')', '&', '@', '#',
  'á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', 'ç', 'å', 'ø', 'Æ', 'ß', 'É', 'Ñ',
  'α', 'β', 'γ', 'δ', 'Ω', 'λ', 'π',
  'д', 'ж', 'я', 'Щ', 'Ц',
  'م', 'ر', 'ح', 'ب', 'ا',
  'ש', 'ל', 'ו', 'ם',
  '中', '文', '字', '音', '楽',
  'あ', 'か', 'き', 'ん',
  '🎵', '🎶', '🎹', '😀', '🎁', '✉️', '👋'
].filter((ch) => ch.trim().length > 0 || ch === ' ');

/**
 * Build a random well-formed Unicode string from the pool, by code points.
 * @param {import('./prop.js').Rng} rng
 * @param {number} minLen
 * @param {number} maxLen
 * @returns {string}
 */
export function unicodeString(rng, minLen, maxLen) {
  const target = rng.intInRange(minLen, maxLen);
  let out = '';
  let count = 0;
  while (count < target) {
    const ch = rng.pick(UNICODE_POOL);
    out += ch;
    // Count by code points.
    for (const _ of ch) count++;
  }
  return out;
}

// A pool of non-space code points, used to guarantee that a generated name is
// not blank. validateCard() rejects a name that is only whitespace, so the name
// must carry at least one of these.
const NON_SPACE_POOL = UNICODE_POOL.filter((ch) => ch.trim().length > 0);

/**
 * Build a random valid card (short enough to always fit the budget).
 * Lengths are kept well under the limits so the URL budget is respected. The
 * name always carries at least one non-space code point, because validateCard()
 * rejects a name that is blank after trimming; message and sender may be empty
 * or contain spaces, which validateCard() accepts.
 * @param {import('./prop.js').Rng} rng
 * @returns {{name: string, message: string, sender: string}}
 */
export function validCard(rng) {
  // Keep total code points modest so the Base64 URL fits the 400-byte budget.
  const name = unicodeName(rng, Math.min(NAME_MAX, 12));
  const message = rng.next() < 0.3 ? '' : unicodeString(rng, 1, Math.min(MESSAGE_MAX, 24));
  const sender = rng.next() < 0.4 ? '' : unicodeString(rng, 1, Math.min(SENDER_MAX, 10));
  return { name, message, sender };
}

/**
 * Build a random Unicode name of 1..maxLen code points that is guaranteed not
 * to be blank after trimming: it always contains at least one non-space code
 * point. Other positions may be any pool character, including spaces.
 * @param {import('./prop.js').Rng} rng
 * @param {number} maxLen
 * @returns {string}
 */
function unicodeName(rng, maxLen) {
  const target = rng.intInRange(1, maxLen);
  // Collect code points so leading/trailing spaces are preserved as entered,
  // while one chosen position is forced to a non-space character.
  const parts = [];
  let count = 0;
  while (count < target) {
    const ch = rng.pick(UNICODE_POOL);
    parts.push(ch);
    for (const _ of ch) count++;
  }
  // Force at least one non-space code point so the name is never blank.
  const anchorIndex = rng.intInRange(0, parts.length - 1);
  parts[anchorIndex] = rng.pick(NON_SPACE_POOL);
  return parts.join('');
}

/**
 * Build a random, probably-malformed fragment string for the safe-decoding
 * property. Mixes valid prefixes with junk, wrong versions, markup, oversized
 * payloads, and random bytes.
 * @param {import('./prop.js').Rng} rng
 * @returns {string}
 */
export function malformedFragment(rng) {
  const kind = rng.intInRange(0, 9);
  const junk = () => {
    const len = rng.intInRange(0, 40);
    let out = '';
    const chars = 'ABCdef0123-_=.!<>#{}[]"\\/ \n\t';
    for (let i = 0; i < len; i++) out += rng.pick([...chars]);
    return out;
  };
  switch (kind) {
    case 0: return '#v1.' + junk();
    case 1: return '#v2.' + junk();
    case 2: return '#' + junk();
    case 3: return junk();
    case 4: return '#v1.' + '<script>alert(1)</script>';
    case 5: return '#v1.' + 'A'.repeat(rng.intInRange(500, 1200));
    case 6: return '#v1.' + Buffer.from('not json at all', 'utf8').toString('base64url');
    case 7: return '#v1.' + Buffer.from('["only","two"]', 'utf8').toString('base64url');
    case 8: return '#v1.' + Buffer.from('{"a":1}', 'utf8').toString('base64url');
    case 9: return '#v1.' + Buffer.from('[1,2,3]', 'utf8').toString('base64url');
    default: return junk();
  }
}
