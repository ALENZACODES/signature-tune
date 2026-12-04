// cipher.test.js
//
// Unit tests for the fixed cipher tables, known vectors, and edge cases.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PITCHES,
  DURATIONS,
  SLOT_COUNT,
  encode,
  slotForCodePoint,
  noteEventFromSlot,
  decodeSlot,
  decodeSlots,
  decodeEvents,
  fnv1a32,
  midiToFrequency
} from '../src/cipher.js';

test('fixed pitch table', () => {
  assert.deepEqual(PITCHES, [60, 62, 64, 67, 69, 72, 74, 76, 79, 81]);
});

test('fixed duration table', () => {
  assert.deepEqual(DURATIONS, [160, 240, 320]);
});

test('thirty slots', () => {
  assert.equal(SLOT_COUNT, 30);
});

test('A to Z map to slots 0 to 25', () => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < alphabet.length; i++) {
    assert.equal(slotForCodePoint(alphabet[i]), i, `${alphabet[i]} -> ${i}`);
  }
});

test('space and punctuation slots', () => {
  assert.equal(slotForCodePoint(' '), 26);
  assert.equal(slotForCodePoint('.'), 27);
  assert.equal(slotForCodePoint('!'), 28);
  assert.equal(slotForCodePoint('?'), 29);
});

test('each slot maps to a defined pitch and duration pair', () => {
  const seen = new Set();
  for (let s = 0; s < SLOT_COUNT; s++) {
    const ev = noteEventFromSlot(s, 'x');
    assert.ok(PITCHES.includes(ev.pitch), `pitch for slot ${s}`);
    assert.ok(DURATIONS.includes(ev.duration), `duration for slot ${s}`);
    const key = `${ev.pitch}:${ev.duration}`;
    assert.ok(!seen.has(key), `slot ${s} pair ${key} is distinct`);
    seen.add(key);
  }
  assert.equal(seen.size, 30);
});

test('slot formula: floor(s/3) pitch, s%3 duration', () => {
  for (let s = 0; s < SLOT_COUNT; s++) {
    const ev = noteEventFromSlot(s, 'x');
    assert.equal(ev.pitch, PITCHES[Math.floor(s / 3)]);
    assert.equal(ev.duration, DURATIONS[s % 3]);
  }
});

test('lowercase letters match uppercase slots', () => {
  assert.equal(slotForCodePoint('a'), slotForCodePoint('A'));
  assert.equal(slotForCodePoint('z'), slotForCodePoint('Z'));
});

test('fnv1a32 is deterministic and unsigned', () => {
  const h1 = fnv1a32('signature');
  const h2 = fnv1a32('signature');
  assert.equal(h1, h2);
  assert.ok(h1 >= 0 && h1 <= 0xffffffff);
  // Known FNV-1a 32-bit vectors.
  assert.equal(fnv1a32(''), 0x811c9dc5);
  assert.equal(fnv1a32('a'), 0xe40c292c);
  assert.equal(fnv1a32('foobar'), 0xbf9cf968);
});

test('encode produces one event per code point, original char kept', () => {
  const events = encode('Hi!');
  assert.equal(events.length, 3);
  assert.equal(events[0].char, 'H');
  assert.equal(events[1].char, 'i');
  assert.equal(events[2].char, '!');
});

test('encode counts code points, including astral emoji as one event', () => {
  const events = encode('A🎵B');
  assert.equal(events.length, 3);
  assert.equal(events[1].char, '🎵');
});

test('blank name encodes to empty sequence', () => {
  assert.deepEqual(encode(''), []);
});

test('decodeSlot only for 0 to 25', () => {
  assert.equal(decodeSlot(0), 'A');
  assert.equal(decodeSlot(25), 'Z');
  assert.equal(decodeSlot(26), null);
  assert.equal(decodeSlot(29), null);
  assert.equal(decodeSlot(-1), null);
  assert.equal(decodeSlot(1.5), null);
});

test('decodeSlots returns null when any slot is out of A to Z range', () => {
  assert.equal(decodeSlots([0, 1, 26]), null);
  assert.equal(decodeSlots([0, 1, 2]), 'ABC');
});

test('round trip A to Z: encode then decode gives uppercase', () => {
  const events = encode('kiro');
  assert.equal(decodeEvents(events), 'KIRO');
});

test('fallback hashed slots stay within 0 to 29', () => {
  for (const ch of ['é', '中', '🎵', 'д', 'م', '@']) {
    const slot = slotForCodePoint(ch);
    assert.ok(slot >= 0 && slot < 30, `${ch} -> ${slot}`);
  }
});

test('midiToFrequency: A4 is 440', () => {
  assert.equal(midiToFrequency(69), 440);
  assert.ok(Math.abs(midiToFrequency(60) - 261.6256) < 0.01);
});
