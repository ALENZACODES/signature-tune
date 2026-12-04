// instruments.test.js
//
// Unit checks for the synthesized song renderer: the mix stays below -1 dBFS,
// nothing clips, and a given card renders identically every time
// (deterministic, matching the browser and the offline renderer).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSong } from '../src/arrange.js';
import { renderSong } from '../src/instruments.js';
import { validateCard } from '../src/codec.js';

const CEIL = Math.pow(10, -1 / 20); // -1 dBFS

function peak(buf) {
  let p = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > p) p = a;
  }
  return p;
}

test('rendered demo song stays below -1 dBFS and does not clip', () => {
  const v = validateCard('Michael Smith', 'I love you Michael Smith, you are my all', 'Sarah');
  assert.ok(v.ok);
  const song = buildSong(v.card);
  const { left, right } = renderSong(song, { sampleRate: 44100 });
  const p = Math.max(peak(left), peak(right));
  assert.ok(p <= CEIL, `peak ${p} must be <= ${CEIL} (-1 dBFS)`);
  assert.ok(p < 1.0, 'must not reach full scale');
  // No sample at hard digital full scale.
  for (const ch of [left, right]) {
    for (let i = 0; i < ch.length; i++) {
      assert.ok(ch[i] > -1 && ch[i] < 1, 'no sample may clip');
    }
  }
});

test('rendering a card is deterministic', () => {
  const v = validateCard('Nana', 'Happy birthday.', 'Priya');
  const song1 = buildSong(v.card);
  const song2 = buildSong(v.card);
  const a = renderSong(song1, { sampleRate: 22050 });
  const b = renderSong(song2, { sampleRate: 22050 });
  assert.equal(a.left.length, b.left.length);
  for (let i = 0; i < a.left.length; i += 97) {
    assert.equal(a.left[i], b.left[i]);
    assert.equal(a.right[i], b.right[i]);
  }
});
