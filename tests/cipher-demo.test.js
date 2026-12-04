// cipher-demo.test.js
//
// Item 2: the interactive cipher demo. The module renders, using the real
// cipher functions, one row per letter (letter, canonical note name, duration)
// and a "Recovered from canonical pitch and duration only:" line computed by
// decodeNotes on pairs with no char field. It renders user input as text only.
//
// Tested with the fake DOM harness, no browser.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { wireCipherDemo } from '../src/cipher-demo.js';
import { canonicalPairs, decodeNotes, noteName } from '../src/cipher.js';

/** Build a fake document with the demo's elements registered by id. */
function harness() {
  const doc = new FakeDocument();
  const input = doc.register('cipher-demo-input', doc.createElement('input'));
  const rows = doc.register('cipher-demo-rows', doc.createElement('div'));
  const recovered = doc.register('cipher-demo-recovered', doc.createElement('p'));
  const playBtn = doc.register('cipher-demo-play', doc.createElement('button'));
  const note = doc.register('cipher-demo-note', doc.createElement('p'));
  return { doc, input, rows, recovered, playBtn, note };
}

test('the demo seeds with LOVE as four rows that recover to LOVE', () => {
  const h = harness();
  const played = [];
  wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    playNotes: (song) => { played.push(song); return true; }
  });

  // Four rows, one per letter of LOVE.
  assert.equal(h.rows.children.length, 4);
  const word = 'LOVE';
  const pairs = canonicalPairs(word);
  h.rows.children.forEach((row, i) => {
    // Row holds letter, note name, duration spans in order.
    const texts = row.children.map((c) => c.textContent);
    assert.equal(texts[0], word[i]);
    assert.equal(texts[1], 'note ' + noteName(pairs[i].pitch));
    assert.equal(texts[2], pairs[i].duration + ' ms');
  });

  // The recovered line uses decodeNotes on pairs with no char field.
  assert.equal(
    h.recovered.textContent,
    'Recovered from canonical pitch and duration only: ' + decodeNotes(pairs)
  );
  assert.equal(decodeNotes(pairs), 'LOVE');
});

test('typing a word updates the rows and the recovered line, input only A to Z', () => {
  const h = harness();
  wireCipherDemo({ document: h.doc, stopOthers: () => {}, playNotes: () => true });

  // Simulate typing "Gift!" with stray characters; only A to Z survive.
  h.input.value = 'Gift!';
  h.input.dispatch('input', {});
  assert.equal(h.input.value, 'GIFT');
  assert.equal(h.rows.children.length, 4);
  assert.equal(
    h.recovered.textContent,
    'Recovered from canonical pitch and duration only: GIFT'
  );
});

test('the word is capped at twelve letters', () => {
  const h = harness();
  wireCipherDemo({ document: h.doc, stopOthers: () => {}, playNotes: () => true });
  h.input.value = 'ABCDEFGHIJKLMNOP';
  h.input.dispatch('input', {});
  assert.equal(h.input.value, 'ABCDEFGHIJKL'); // 12
  assert.equal(h.rows.children.length, 12);
});

test('rows and recovered text are rendered as plain text nodes, never markup', () => {
  const h = harness();
  wireCipherDemo({ document: h.doc, stopOthers: () => {}, playNotes: () => true });
  h.input.value = '<p>go!</p>';
  h.input.dispatch('input', {});
  // Markup punctuation is stripped; only the A to Z letters remain (PGOP).
  assert.equal(h.input.value, 'PGOP');
  // Every piece of user-derived content is a textContent string on a node.
  for (const row of h.rows.children) {
    for (const span of row.children) {
      assert.equal(typeof span.textContent, 'string');
    }
  }
  // The recovered line is a single text string, not markup.
  assert.ok(h.recovered.textContent.startsWith('Recovered from canonical'));
});

test('the play button stops other playback and plays just those notes', () => {
  const h = harness();
  let stopped = 0;
  const played = [];
  wireCipherDemo({
    document: h.doc,
    stopOthers: () => { stopped++; },
    playNotes: (song) => { played.push(song); return true; }
  });
  h.input.value = 'HELLO';
  h.input.dispatch('input', {});
  return Promise.resolve(h.playBtn.dispatch('click', {})).then(() => {
    // The click handler is async; give the microtask queue a turn.
    return new Promise((r) => setTimeout(r, 0));
  }).then(() => {
    assert.equal(stopped, 1);
    assert.equal(played.length, 1);
    // The song played is a notes-only song for the typed word: one melody
    // event per letter, all with the melody role, nothing decorative.
    assert.equal(played[0].events.length, 5); // HELLO
    assert.ok(played[0].events.every((e) => e.role === 'name'));
  });
});
