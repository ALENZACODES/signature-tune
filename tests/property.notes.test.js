// property.notes.test.js
//
// Property P12 (Canonical note decoding): the A to Z cipher can be read back
// from the canonical notes alone, with no character field. canonicalPairs(text)
// produces {pitch, duration} pairs; decodeNotes(pairs) recovers the canonical
// text from those pairs only. The melody events of a full song, stripped down
// to their canonical pitch and duration, decode to the uppercase greeting.
//
// Runs in Node without a browser. Each property runs 200 seeded cases and
// records its seed and count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalPairs,
  decodeNotes,
  PITCHES,
  DURATIONS
} from '../src/cipher.js';
import { buildSong } from '../src/arrange.js';
import { forAll, Rng } from './prop.js';

const CASES = 200;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// The code points the canonical cipher can read back from notes alone.
const CANONICAL_CHARS = (ALPHABET + ' .!?').split('');

/**
 * Keep only the canonical pitch and duration of each melody event, stripping
 * char and every other field, as a judge or a test would read from the notes.
 * @param {Array} events melody events (role name/verse/sender)
 * @returns {Array<{pitch:number, duration:number}>}
 */
function pairsFromMelody(events) {
  return events.map((e) => ({ pitch: e.pitch, duration: e.durationMs }));
}

/** Collect melody events of one role, in time order. */
function melodyOfRole(song, role) {
  return song.events
    .filter((e) => e.role === role && e.char !== null)
    .slice()
    .sort((a, b) => a.startMs - b.startMs);
}

// ---------- (a) every letter round-trips ----------

test('P12a every A to Z letter round-trips through canonicalPairs then decodeNotes', () => {
  for (const letter of ALPHABET) {
    const pairs = canonicalPairs(letter);
    assert.equal(pairs.length, 1);
    assert.ok(PITCHES.includes(pairs[0].pitch));
    assert.ok(DURATIONS.includes(pairs[0].duration));
    assert.equal(decodeNotes(pairs), letter);
  }
  // The four non-letter canonical slots too.
  for (const ch of ' .!?') {
    assert.equal(decodeNotes(canonicalPairs(ch)), ch);
  }
  console.log('P12a passed: 26 letters + 4 marks');
});

// ---------- (b) random canonical strings round-trip exactly ----------

test('P12b random A to Z strings (with spaces and . ! ?) round-trip exactly', () => {
  const { seed, cases } = forAll({
    name: 'P12b',
    seed: 0x50120001,
    cases: CASES,
    generate: (rng) => {
      const len = rng.intInRange(1, 40);
      let out = '';
      for (let i = 0; i < len; i++) out += rng.pick(CANONICAL_CHARS);
      return out;
    },
    check: (text) => {
      assert.equal(decodeNotes(canonicalPairs(text)), text);
    }
  });
  console.log(`P12b passed: seed=${seed} cases=${cases}`);
});

// ---------- (c) full-song melody decodes to the uppercase greeting ----------

/** Build a random A to Z greeting (uppercase, with spaces and marks). */
function uppercaseGreeting(rng) {
  const word = (maxLen) => {
    const len = rng.intInRange(1, maxLen);
    let out = '';
    for (let i = 0; i < len; i++) {
      const roll = rng.next();
      if (roll < 0.1 && i > 0) out += rng.pick([' ', '.', '!', '?']);
      else out += ALPHABET[rng.intInRange(0, 25)];
    }
    return out;
  };
  const name = word(10);
  const message = rng.next() < 0.3 ? '' : word(30);
  const sender = rng.next() < 0.4 ? '' : word(8);
  return { name, message, sender };
}

test('P12c full-song melody canonical pitch and duration decode to the greeting', () => {
  const { seed, cases } = forAll({
    name: 'P12c',
    seed: 0x50120002,
    cases: CASES,
    generate: (rng) => uppercaseGreeting(rng),
    check: (card) => {
      const song = buildSong(card);
      const name = decodeNotes(pairsFromMelody(melodyOfRole(song, 'name')));
      const message = decodeNotes(pairsFromMelody(melodyOfRole(song, 'verse')));
      const sender = decodeNotes(pairsFromMelody(melodyOfRole(song, 'sender')));
      assert.equal(name, card.name);
      assert.equal(message, card.message);
      assert.equal(sender, card.sender);
      // The joined order: name, then message, then sender.
      const joined = name + message + sender;
      assert.equal(joined, card.name + card.message + card.sender);
    }
  });
  console.log(`P12c passed: seed=${seed} cases=${cases}`);
});

// ---------- (d) lowercase decodes to uppercase ----------

test('P12d lowercase letters decode to their uppercase form', () => {
  const { seed, cases } = forAll({
    name: 'P12d',
    seed: 0x50120003,
    cases: CASES,
    generate: (rng) => {
      const len = rng.intInRange(1, 24);
      let out = '';
      for (let i = 0; i < len; i++) {
        out += ALPHABET[rng.intInRange(0, 25)].toLowerCase();
      }
      return out;
    },
    check: (lower) => {
      // Canonical pairs for lowercase equal those for uppercase (case folds),
      // and decodeNotes always returns the uppercase canonical letters.
      assert.equal(decodeNotes(canonicalPairs(lower)), lower.toUpperCase());
    }
  });
  console.log(`P12d passed: seed=${seed} cases=${cases}`);
});

// ---------- error handling ----------

test('decodeNotes throws a clear error on an unknown pitch or duration', () => {
  assert.throws(() => decodeNotes([{ pitch: 61, duration: DURATIONS[0] }]), /unknown pitch/);
  assert.throws(() => decodeNotes([{ pitch: PITCHES[0], duration: 999 }]), /unknown duration/);
  assert.throws(() => decodeNotes('not an array'), /expected an array/);
  assert.throws(() => decodeNotes([null]), /pitch and duration/);
});
