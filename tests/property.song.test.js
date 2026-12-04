// property.song.test.js
//
// Property tests P10 (full-card song round trip) and P11 (decorative events are
// ignored) for the song arranger. Each property runs 200+ seeded cases plus
// boundary and regression cases, and records its seed and count.
//
// P10: arranging a card into the full song and reading only the melody events
// (name motif, verse, sender line) recovers the exact name, message, and sender.
// P11: decorative events carry no decodable character, and adding or removing
// them never changes the decoded fields; the melody is lossless regardless of
// the accompaniment.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSong, decodeSong, melodyEvents } from '../src/arrange.js';
import { validateCard, NAME_MAX, MESSAGE_MAX, SENDER_MAX } from '../src/codec.js';
import { forAll } from './prop.js';
import { validCard, unicodeString, azString } from './generators.js';

const CASES = 200;
const DECORATIVE_ROLES = new Set(['intro', 'bass', 'chord', 'pad', 'perc', 'counter', 'cadence', 'refrain']);
const MELODY_ROLES = new Set(['name', 'verse', 'sender']);

/** Build a validated card or skip (generators stay within limits). */
function validate(card) {
  const r = validateCard(card.name, card.message, card.sender);
  return r.ok ? r.card : null;
}

// Boundary and regression cards exercising spaces, punctuation, accents, emoji,
// empty optional fields, and the length limits.
const REGRESSION_CARDS = [
  { name: 'Michael Smith', message: 'I love you Michael Smith, you are my all', sender: 'Sarah' },
  { name: 'A', message: '', sender: '' },
  { name: 'Nana', message: 'Hi, there! How are you?', sender: 'Priya' },
  { name: 'José', message: 'Feliz día. Te quiero.', sender: 'Álex' },
  { name: '中文', message: 'こんにちは 🎵 ✉️', sender: '🎁' },
  { name: 'Zoe'.padEnd(NAME_MAX, 'x').slice(0, NAME_MAX), message: 'm'.repeat(MESSAGE_MAX), sender: 's'.repeat(SENDER_MAX) },
  { name: 'Full Stops', message: 'One. Two. Three. Four. Five.', sender: '' },
  { name: 'Spaces', message: 'a b c d e f g h', sender: 'Someone' }
];

// ---------- P10. Full-card song round trip ----------

test('P10 full-card song round trip', () => {
  const run = (card) => {
    const v = validate(card);
    if (!v) return;
    const song = buildSong(v);
    // Recover from the melody events alone.
    const recovered = decodeSong(song.events, song.fieldLengths);
    assert.equal(recovered.name, v.name, 'name must round-trip from the melody');
    assert.equal(recovered.message, v.message, 'message must round-trip from the melody');
    assert.equal(recovered.sender, v.sender, 'sender must round-trip from the melody');

    // One melody note per original code point of each field.
    const melody = melodyEvents(song);
    const nameNotes = melody.filter((e) => e.role === 'name');
    const verseNotes = melody.filter((e) => e.role === 'verse');
    const senderNotes = melody.filter((e) => e.role === 'sender');
    assert.equal(nameNotes.length, [...v.name].length);
    assert.equal(verseNotes.length, [...v.message].length);
    assert.equal(senderNotes.length, [...v.sender].length);

    // Melody events are in non-decreasing time order within the whole song.
    for (let i = 1; i < melody.length; i++) {
      assert.ok(melody[i].startMs >= melody[i - 1].startMs);
    }
  };

  const { seed, cases } = forAll({
    name: 'P10',
    seed: 0x5010A001,
    cases: CASES,
    generate: (rng) => {
      // Mix the standard valid card with occasional boundary-length fields.
      if (rng.next() < 0.15) {
        return {
          name: azString(rng, NAME_MAX),
          message: unicodeString(rng, 0, MESSAGE_MAX),
          sender: rng.next() < 0.5 ? '' : unicodeString(rng, 1, SENDER_MAX)
        };
      }
      return validCard(rng);
    },
    check: run
  });

  for (const card of REGRESSION_CARDS) run(card);
  console.log(`P10 passed: seed=${seed} cases=${cases} + ${REGRESSION_CARDS.length} regression`);
});

// ---------- P11. Decorative events are ignored ----------

test('P11 decorative events are ignored', () => {
  const run = (card) => {
    const v = validate(card);
    if (!v) return;
    const song = buildSong(v);

    // Every decorative event carries no decodable character.
    for (const e of song.events) {
      if (DECORATIVE_ROLES.has(e.role)) {
        assert.equal(e.char, null, `decorative role ${e.role} must carry no char`);
        assert.ok(!e.reveals, `decorative role ${e.role} must not reveal`);
      } else {
        assert.ok(MELODY_ROLES.has(e.role), `unexpected role ${e.role}`);
      }
    }

    const baseline = decodeSong(song.events, song.fieldLengths);

    // Removing all decorative events does not change the decode.
    const melodyOnly = song.events.filter((e) => MELODY_ROLES.has(e.role));
    const fromMelodyOnly = decodeSong(melodyOnly, song.fieldLengths);
    assert.deepEqual(fromMelodyOnly, baseline);

    // Adding more decorative events (duplicates and extras) does not change it.
    const extra = song.events
      .filter((e) => DECORATIVE_ROLES.has(e.role))
      .map((e) => ({ ...e, startMs: e.startMs + 1 }));
    const injected = [
      ...song.events,
      ...extra,
      { role: 'pad', char: null, reveals: false, slot: -1, soundingMidi: 60, durationMs: 100, startMs: 5 },
      { role: 'perc', char: null, reveals: false, slot: -1, soundingMidi: 0, durationMs: 50, startMs: 7 }
    ];
    const fromInjected = decodeSong(injected, song.fieldLengths);
    assert.deepEqual(fromInjected, baseline);

    // The decoded fields still equal the originals.
    assert.equal(baseline.name, v.name);
    assert.equal(baseline.message, v.message);
    assert.equal(baseline.sender, v.sender);
  };

  const { seed, cases } = forAll({
    name: 'P11',
    seed: 0x5011B001,
    cases: CASES,
    generate: (rng) => validCard(rng),
    check: run
  });

  for (const card of REGRESSION_CARDS) run(card);
  console.log(`P11 passed: seed=${seed} cases=${cases} + ${REGRESSION_CARDS.length} regression`);
});
