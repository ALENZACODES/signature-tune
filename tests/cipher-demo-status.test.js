// cipher-demo-status.test.js
//
// R12.13: the cipher-demo status line ("Playing L O V E: 4 notes.") must not
// linger after the notes end or when playback is stopped. When onDone fires or
// Stop is pressed, the status is cleared (or replaced with a finished message)
// and hidden.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { wireCipherDemo } from '../src/cipher-demo.js';

function harness() {
  const doc = new FakeDocument();
  doc.register('cipher-demo-input', doc.createElement('input'));
  doc.register('cipher-demo-rows', doc.createElement('div'));
  doc.register('cipher-demo-recovered', doc.createElement('p'));
  doc.register('cipher-demo-play', doc.createElement('button'));
  doc.register('cipher-demo-stop', doc.createElement('button'));
  const note = doc.register('cipher-demo-note', doc.createElement('p'));
  return { doc, note };
}

test('the "Playing ..." status clears when the notes finish', async () => {
  const h = harness();
  let capturedHooks = null;
  wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    stopNotes: () => {},
    playNotes: (song, hooks) => { capturedHooks = hooks; return true; }
  });

  h.doc.getElementById('cipher-demo-input').value = 'LOVE';
  h.doc.getElementById('cipher-demo-input').dispatch('input', {});
  await h.doc.getElementById('cipher-demo-play').dispatch('click', {});
  await new Promise((r) => setTimeout(r, 0));

  // While playing, the status shows what is playing.
  assert.ok(/Playing/.test(h.note.textContent), 'status shows while playing');
  assert.equal(h.note.hidden, false);

  // When playback finishes, onDone must clear/replace the status.
  assert.ok(capturedHooks && typeof capturedHooks.onDone === 'function', 'onDone hook captured');
  capturedHooks.onDone();
  assert.ok(
    h.note.textContent === '' || /done|finished|played/i.test(h.note.textContent),
    `status cleared or replaced on done, got "${h.note.textContent}"`
  );
  if (h.note.textContent === '') assert.equal(h.note.hidden, true, 'empty status is hidden');
});

test('the "Playing ..." status clears when Stop is pressed', async () => {
  const h = harness();
  wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    stopNotes: () => {},
    playNotes: () => true
  });

  h.doc.getElementById('cipher-demo-input').value = 'LOVE';
  h.doc.getElementById('cipher-demo-input').dispatch('input', {});
  await h.doc.getElementById('cipher-demo-play').dispatch('click', {});
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(/Playing/.test(h.note.textContent), 'status shows while playing');

  // Press Stop.
  h.doc.getElementById('cipher-demo-stop').dispatch('click', {});
  assert.ok(
    h.note.textContent === '' || /done|finished|played/i.test(h.note.textContent),
    `status cleared or replaced on stop, got "${h.note.textContent}"`
  );
});
