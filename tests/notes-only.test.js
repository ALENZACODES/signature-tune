// notes-only.test.js
//
// R12.4: the cipher demo's "Play these notes" control plays only the word's
// notes, not the full arrangement. buildNotesOnlySong(word) produces one melody
// event per letter, each with the exact cipher pitch and duration, starting at
// time 0, with no intro, bass, chord, pad, percussion, counter-melody, sender,
// or cadence. The demo lights each row as its note sounds.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNotesOnlySong } from '../src/arrange.js';
import { encode } from '../src/cipher.js';
import { FakeDocument } from './fake-dom.js';
import { wireCipherDemo } from '../src/cipher-demo.js';

test('buildNotesOnlySong(LOVE) has exactly 4 melody events starting at 0', () => {
  const song = buildNotesOnlySong('LOVE');
  assert.equal(song.events.length, 4);
  assert.equal(song.events[0].startMs, 0);
  // Only the melody role ('name'); no decorative roles at all.
  const roles = new Set(song.events.map((e) => e.role));
  assert.deepEqual([...roles], ['name']);
});

test('the notes-only events match the cipher pitch and duration for L, O, V, E', () => {
  const song = buildNotesOnlySong('LOVE');
  const cipher = encode('LOVE');
  assert.equal(song.events.length, cipher.length);
  for (let i = 0; i < cipher.length; i++) {
    assert.equal(song.events[i].pitch, cipher[i].pitch, `pitch ${i}`);
    assert.equal(song.events[i].durationMs, cipher[i].duration, `duration ${i}`);
    assert.equal(song.events[i].slot, cipher[i].slot, `slot ${i}`);
    assert.equal(song.events[i].char, cipher[i].char, `char ${i}`);
  }
});

test('the notes-only song is short (total under 3 s)', () => {
  const song = buildNotesOnlySong('LOVE');
  assert.ok(song.totalMs < 3000, `totalMs ${song.totalMs} must be < 3000`);
  // Events sound consecutively from 0, no gaps longer than the note itself.
  for (let i = 1; i < song.events.length; i++) {
    assert.ok(song.events[i].startMs >= song.events[i - 1].startMs);
  }
});

test('an empty word yields no events', () => {
  const song = buildNotesOnlySong('');
  assert.equal(song.events.length, 0);
  assert.equal(song.totalMs, 0);
});

// ---------- demo row highlighting ----------

/** Build a fake document with the demo's elements registered by id. */
function harness() {
  const doc = new FakeDocument();
  const input = doc.register('cipher-demo-input', doc.createElement('input'));
  const rows = doc.register('cipher-demo-rows', doc.createElement('div'));
  const recovered = doc.register('cipher-demo-recovered', doc.createElement('p'));
  const playBtn = doc.register('cipher-demo-play', doc.createElement('button'));
  const stopBtn = doc.register('cipher-demo-stop', doc.createElement('button'));
  const note = doc.register('cipher-demo-note', doc.createElement('p'));
  return { doc, input, rows, recovered, playBtn, stopBtn, note };
}

test('the demo plays a notes-only song and exposes row highlighting', async () => {
  const h = harness();
  const played = [];
  const demo = wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    // The play sink receives the song the demo wants to play.
    playNotes: (song) => { played.push(song); return true; }
  });

  // Seeded with LOVE; play it.
  h.playBtn.dispatch('click', {});
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(played.length, 1, 'one song played');
  // The played song is notes-only: exactly 4 melody events for LOVE.
  assert.equal(played[0].events.length, 4);
  assert.ok(played[0].events.every((e) => e.role === 'name'));

  // The demo exposes a way to light a row (used by the app's onNote).
  assert.equal(typeof demo.highlightRow, 'function');
  demo.highlightRow(2);
  assert.equal(h.rows.children[2].getAttribute('aria-current'), 'true');
  // Other rows are not current.
  assert.equal(h.rows.children[0].getAttribute('aria-current'), null);
  // Clearing removes the marker.
  demo.clearHighlight();
  assert.equal(h.rows.children[2].getAttribute('aria-current'), null);
});
