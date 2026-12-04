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

// Note names for the twelve pitch classes, using sharps. Used only to label the
// canonical pitches in the How it works demo (for example 60 -> "C4").
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/**
 * Human-readable note name for a MIDI pitch, for example 67 -> "G4". Uses
 * scientific pitch notation with middle C as C4 (MIDI 60).
 * @param {number} midi
 * @returns {string}
 */
export function noteName(midi) {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return NOTE_NAMES[pc] + String(octave);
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

// ---------------------------------------------------------------------------
// Canonical note decoding (P12)
//
// The functions below map between the canonical cipher text and the canonical
// {pitch, duration} pairs with no character field. decodeNotes recovers the
// text from the notes alone, so the A to Z cipher can be demonstrated as
// genuinely readable from music, not just preserved as event text.
// ---------------------------------------------------------------------------

// Inverse pitch lookup: canonical MIDI pitch -> its index in PITCHES.
const PITCH_INDEX = new Map(PITCHES.map((p, i) => [p, i]));
// Inverse duration lookup: duration in ms -> its index in DURATIONS.
const DURATION_INDEX = new Map(DURATIONS.map((d, i) => [d, i]));

// Full inverse of DIRECT_MAP: slot 0 to 29 back to its canonical character.
// Slots 0 to 25 are A to Z, 26 is a space, 27 '.', 28 '!', 29 '?'.
const SLOT_TO_CHAR = (() => {
  const arr = new Array(SLOT_COUNT).fill(null);
  for (const [ch, slot] of DIRECT_MAP) {
    arr[slot] = ch;
  }
  return arr;
})();

/**
 * Recover the slot (0 to 29) for a canonical {pitch, duration} pair. The pitch
 * must be one of PITCHES and the duration one of DURATIONS, matching the pair
 * that canonicalPairs would produce. Throws a clear error otherwise.
 * @param {{pitch: number, duration: number}} pair
 * @returns {number} slot index 0 to 29
 */
export function slotForPair(pair) {
  if (!pair || typeof pair !== 'object') {
    throw new Error('decodeNotes: each note must be an object with pitch and duration');
  }
  const pitchIndex = PITCH_INDEX.get(pair.pitch);
  if (pitchIndex === undefined) {
    throw new Error(`decodeNotes: unknown pitch ${pair.pitch}`);
  }
  const durationIndex = DURATION_INDEX.get(pair.duration);
  if (durationIndex === undefined) {
    throw new Error(`decodeNotes: unknown duration ${pair.duration}`);
  }
  return pitchIndex * 3 + durationIndex;
}

/**
 * Build the canonical {pitch, duration} pairs for a string, with no char field.
 * One pair per Unicode code point, in order. These are the same pitch and
 * duration values that encode() assigns to each code point's slot, so they can
 * be fed straight back into decodeNotes for A to Z text.
 * @param {string} text
 * @returns {Array<{pitch: number, duration: number}>}
 */
export function canonicalPairs(text) {
  const pairs = [];
  for (const ch of text) {
    const slot = slotForCodePoint(ch);
    const pitchIndex = Math.floor(slot / 3);
    const durationIndex = slot % 3;
    pairs.push({ pitch: PITCHES[pitchIndex], duration: DURATIONS[durationIndex] });
  }
  return pairs;
}

/**
 * Decode an array of canonical {pitch, duration} pairs (no char field) back to
 * the canonical text, reading from the notes alone. Each pair maps to its slot
 * (pitchIndex * 3 + durationIndex), and each slot maps to its canonical
 * character: slots 0 to 25 to A to Z, 26 to a space, 27 '.', 28 '!', 29 '?'.
 * An unknown pitch or duration throws a clear error.
 * @param {Array<{pitch: number, duration: number}>} pairs
 * @returns {string} the recovered canonical text
 */
export function decodeNotes(pairs) {
  if (!Array.isArray(pairs)) {
    throw new Error('decodeNotes: expected an array of {pitch, duration} notes');
  }
  let out = '';
  for (const pair of pairs) {
    const slot = slotForPair(pair);
    const ch = SLOT_TO_CHAR[slot];
    if (ch === null || ch === undefined) {
      throw new Error(`decodeNotes: slot ${slot} has no canonical character`);
    }
    out += ch;
  }
  return out;
}
