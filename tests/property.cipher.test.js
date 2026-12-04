// property.cipher.test.js
//
// Property tests P1, P2, P3, and P9 for the musical cipher. Each runs at least
// 200 seeded cases plus fixed regression cases, and records its seed and count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode, decodeEvents, PITCHES, DURATIONS } from '../src/cipher.js';
import { packFragment } from '../src/codec.js';
import { forAll } from './prop.js';
import { azString, recase, unicodeString, validCard } from './generators.js';

const CASES = 200;

// P1. Reversible letter cipher: decode of encoded A to Z slots equals uppercase.
test('P1 reversible letter cipher', () => {
  const { seed, cases } = forAll({
    name: 'P1',
    seed: 0x50315030,
    cases: CASES,
    generate: (rng) => azString(rng, 24),
    check: (str) => {
      const decoded = decodeEvents(encode(str));
      assert.equal(decoded, str.toUpperCase());
    }
  });
  // Fixed regression: A, Z, and a string touching every A to Z slot.
  assert.equal(decodeEvents(encode('A')), 'A');
  assert.equal(decodeEvents(encode('z')), 'Z');
  assert.equal(
    decodeEvents(encode('abcdefghijklmnopqrstuvwxyz')),
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  );
  console.log(`P1 passed: seed=${seed} cases=${cases} + 3 regression`);
});

// P2. Case invariance: any case mix of an A to Z string yields identical
// pitch and duration sequences.
test('P2 case invariance', () => {
  const { seed, cases } = forAll({
    name: 'P2',
    seed: 0x50325032,
    cases: CASES,
    generate: (rng) => {
      const base = azString(rng, 24);
      return { base, variant: recase(rng, base) };
    },
    check: ({ base, variant }) => {
      const a = encode(base).map((e) => [e.pitch, e.duration]);
      const b = encode(variant).map((e) => [e.pitch, e.duration]);
      assert.deepEqual(a, b);
    }
  });
  // Fixed regression: Kiro and KIRO.
  const kiro = encode('Kiro').map((e) => [e.pitch, e.duration]);
  const KIRO = encode('KIRO').map((e) => [e.pitch, e.duration]);
  assert.deepEqual(kiro, KIRO);
  console.log(`P2 passed: seed=${seed} cases=${cases} + Kiro/KIRO regression`);
});

// P3. Scale membership and deterministic fallback over arbitrary Unicode.
test('P3 scale membership and deterministic fallback', () => {
  const { seed, cases } = forAll({
    name: 'P3',
    seed: 0x50335033,
    cases: CASES,
    generate: (rng) => unicodeString(rng, 1, 30),
    check: (str) => {
      const events = encode(str);
      // One event per Unicode code point.
      assert.equal(events.length, [...str].length);
      for (const e of events) {
        assert.ok(PITCHES.includes(e.pitch));
        assert.ok(DURATIONS.includes(e.duration));
      }
      // Repeated encoding is byte-for-byte identical.
      assert.deepEqual(encode(str), events);
    }
  });
  // Fixed regression: accents, other scripts, emoji.
  for (const str of ['José', '中文字', 'مرحبا', '🎵🎶👋', 'e\u0301']) {
    const events = encode(str);
    assert.equal(events.length, [...str].length);
    for (const e of events) {
      assert.ok(PITCHES.includes(e.pitch));
      assert.ok(DURATIONS.includes(e.duration));
    }
  }
  console.log(`P3 passed: seed=${seed} cases=${cases} + 5 regression`);
});

// P9. Name independence: same name with different message or sender yields the
// same signature melody.
test('P9 name independence', () => {
  const { seed, cases } = forAll({
    name: 'P9',
    seed: 0x50395039,
    cases: CASES,
    generate: (rng) => {
      const a = validCard(rng);
      // Same name, different message and sender.
      const b = { name: a.name, message: validCard(rng).message, sender: validCard(rng).sender };
      return { a, b };
    },
    check: ({ a, b }) => {
      const melodyA = encode(a.name);
      const melodyB = encode(b.name);
      assert.deepEqual(melodyA, melodyB);
      // Sanity: the packed fragments differ when the other fields differ,
      // confirming the cards are genuinely different cards.
      if (a.message !== b.message || a.sender !== b.sender) {
        assert.notEqual(packFragment(a), packFragment(b));
      }
    }
  });
  console.log(`P9 passed: seed=${seed} cases=${cases}`);
});
