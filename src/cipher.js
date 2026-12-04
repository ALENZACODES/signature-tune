// cipher.js
//
// Pure letter-to-note cipher for Signature Tune. No DOM, no audio, no network.
//
// It maps each Unicode code point of an input string to one of 30 musical
// slots, and it decodes A to Z slots back to their canonical uppercase letter.
// Slots 0 to 25 are the letters A to Z, 26 is space, 27 is a period, 28 is an
// exclamation mark, and 29 is a question mark. Every other code point is mapped
// deterministically with a fixed 32-bit hash of the UTF-8 bytes of its
// locale-independent uppercase form.

// Two octaves of the C major pentatonic scale, as MIDI note numbers.
export const PITCHES = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];

// Three fixed note lengths, in milliseconds.
export const DURATIONS = [160, 240, 320];

// The total number of musical slots: ten pitches times three durations.
export const SLOT_COUNT = 30;

// Direct slot assignments for A to Z, space, and three punctuation marks.
const DIRECT_MAP = new Map([
  ['A', 0], ['B', 1], ['C', 2], ['D', 3], ['E', 4], ['F', 5], ['G', 6],
  ['H', 7], ['I', 8], ['J', 9], ['K', 10], ['L', 11], ['M', 12], ['N', 13],
  ['O', 14], ['P', 15], ['Q', 16], ['R', 17], ['S', 18], ['T', 19], ['U', 20],
  ['V', 21], ['W', 22], ['X', 23], ['Y', 24], ['Z', 25],
  [' ', 26], ['.', 27], ['!', 28], ['?', 29]
]);

// Inverse table for slots 0 to 25 back to the uppercase alphabet.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const encoder = new TextEncoder();

/**
 * Deterministic 32-bit FNV-1a hash of a string's UTF-8 bytes.
 * Returned as an unsigned 32-bit integer. Fixed forever; covered by tests.
 * @param {string} str
 * @returns {number} unsigned 32-bit hash
 */
export function fnv1a32(str) {
  const bytes = encoder.encode(str);
  let hash = 0x811c9dc5; // FNV offset basis
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    // hash *= 16777619 (FNV prime), kept inside 32 bits with Math.imul.
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Resolve the slot (0 to 29) for a single code point.
 * @param {string} ch a string holding exactly one code point
 * @returns {number} slot index 0 to 29
 */
export function slotForCodePoint(ch) {
  // Locale-independent uppercase of the single code point.
  const upper = ch.toUpperCase();
  if (upper.length >= 1) {
    const direct = DIRECT_MAP.get(upper);
    if (direct !== undefined) {
      return direct;
    }
  }
  return fnv1a32(upper) % SLOT_COUNT;
}

/**
 * Build a note event from a slot and the original character.
 * @param {number} slot 0 to 29
 * @param {string} ch original code point (preserved for the reveal)
 * @returns {{slot: number, pitch: number, duration: number, char: string}}
 */
export function noteEventFromSlot(slot, ch) {
  const pitchIndex = Math.floor(slot / 3);
  const durationIndex = slot % 3;
  return {
    slot,
    pitch: PITCHES[pitchIndex],
    duration: DURATIONS[durationIndex],
    char: ch
  };
}

/**
 * Encode a string into a sequence of note events, one per Unicode code point.
 * The original character is kept on each event for the visual reveal. The input
 * text is never normalized, trimmed, or altered.
 * @param {string} text
 * @returns {Array<{slot: number, pitch: number, duration: number, char: string}>}
 */
export function encode(text) {
  const events = [];
  for (const ch of text) {
    const slot = slotForCodePoint(ch);
    events.push(noteEventFromSlot(slot, ch));
  }
  return events;
}

/**
 * Convert a MIDI note number to its frequency in hertz.
 * @param {number} midi
 * @returns {number}
 */
export function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * Decode a single slot back to a canonical uppercase letter.
 * Defined only for slots 0 to 25. Other slots are not uniquely invertible and
 * return null. A received message is never reconstructed from notes; it always
 * comes from the card link text.
 * @param {number} slot
 * @returns {string|null}
 */
export function decodeSlot(slot) {
  if (Number.isInteger(slot) && slot >= 0 && slot <= 25) {
    return ALPHABET[slot];
  }
  return null;
}

/**
 * Decode a sequence of slots that are all in the A to Z range (0 to 25) back to
 * the uppercase string. Returns null if any slot is outside that range, since
 * only A to Z is uniquely invertible.
 * @param {number[]} slots
 * @returns {string|null}
 */
export function decodeSlots(slots) {
  let out = '';
  for (const slot of slots) {
    const letter = decodeSlot(slot);
    if (letter === null) {
      return null;
    }
    out += letter;
  }
  return out;
}

/**
 * Decode a sequence of note events (A to Z only) back to canonical uppercase.
 * @param {Array<{slot: number}>} events
 * @returns {string|null}
 */
export function decodeEvents(events) {
  return decodeSlots(events.map((e) => e.slot));
}
