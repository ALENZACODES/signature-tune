// reveal-announce.test.js
//
// R18.2: the visual letter-by-letter reveal element must not carry aria-live,
// and the full message must be announced exactly once per playback through a
// separate visually hidden live region.
//
// R18.4: when the clipboard fallback hides again, the copy-status text must be
// cleared so a stale "Copy this link:" does not remain.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FakeDocument } from './fake-dom.js';
import { announceReveal, fullRevealText, hideCopyFallback } from '../src/make-helpers.js';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Pull the attributes of a single HTML element by id from the markup.
function elementById(id) {
  const re = new RegExp('<[^>]*id="' + id + '"[^>]*>');
  const m = html.match(re);
  return m ? m[0] : null;
}

test('the visual reveal element #reveal-text has no aria-live', () => {
  const tag = elementById('reveal-text');
  assert.ok(tag, '#reveal-text exists in index.html');
  assert.ok(!/aria-live/.test(tag), '#reveal-text must not carry aria-live');
});

test('a separate visually hidden live region exists for the reveal announcement', () => {
  const tag = elementById('reveal-announce');
  assert.ok(tag, '#reveal-announce live region exists');
  assert.ok(/aria-live=/.test(tag), 'the announce region carries aria-live');
});

test('the live region receives the full message exactly once per playback', () => {
  const doc = new FakeDocument();
  const announce = doc.createElement('p');
  doc.register('reveal-announce', announce);

  // Count how many times the live region's text is set during one playback.
  let sets = 0;
  let stored = '';
  Object.defineProperty(announce, 'textContent', {
    get() { return stored; },
    set(v) { stored = v; sets += 1; },
    configurable: true
  });

  const card = { name: 'Sarah', message: 'Happy birthday, Sarah.', sender: 'Dad' };
  announceReveal(doc.getElementById('reveal-announce'), card);

  assert.equal(sets, 1, 'the live region is written exactly once');
  assert.equal(stored, card.message, 'the live region holds the complete message');
});

test('fullRevealText uses the name when there is no message', () => {
  assert.equal(fullRevealText({ name: 'Nana', message: '' }), 'Nana');
  assert.equal(fullRevealText({ name: 'Nana', message: 'Hello' }), 'Hello');
});

test('hiding the copy fallback clears the copy-status text', () => {
  const doc = new FakeDocument();
  const fallback = doc.createElement('div');
  const status = doc.createElement('span');
  fallback.hidden = false;
  status.textContent = 'Copy this link:';

  hideCopyFallback(fallback, status);

  assert.equal(fallback.hidden, true, 'the fallback is hidden');
  assert.equal(status.textContent, '', 'the copy-status is cleared');
});
