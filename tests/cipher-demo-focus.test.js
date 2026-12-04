// cipher-demo-focus.test.js
//
// R8.9b and R12.14: the cipher demo swaps "Play these notes" (cipher-demo-play)
// with Stop (cipher-demo-stop). When one hides while it holds keyboard focus,
// focus must move to its replacement through moveFocusOnSwap, in both
// directions, so focus is never lost to document.body. And when another
// playback takes over (or the demo's audio is stopped by someone else), the
// demo must reset: show "Play these notes", clear its status, remove its
// row highlight.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { wireCipherDemo } from '../src/cipher-demo.js';

function harness() {
  const doc = new FakeDocument();
  const input = doc.register('cipher-demo-input', doc.createElement('input'));
  const rows = doc.register('cipher-demo-rows', doc.createElement('div'));
  doc.register('cipher-demo-recovered', doc.createElement('p'));
  const playBtn = doc.register('cipher-demo-play', doc.createElement('button'));
  const stopBtn = doc.register('cipher-demo-stop', doc.createElement('button'));
  const note = doc.register('cipher-demo-note', doc.createElement('p'));
  return { doc, input, rows, playBtn, stopBtn, note };
}

test('focus moves from Play to Stop when playback starts with Play focused', async () => {
  const h = harness();
  wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    stopNotes: () => {},
    playNotes: () => true
  });
  h.input.value = 'LOVE';
  h.input.dispatch('input', {});
  // Play holds focus, then the visitor presses it.
  h.playBtn.focus();
  assert.equal(h.doc.activeElement, h.playBtn);
  await h.playBtn.dispatch('click', {});
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(h.doc.activeElement, h.stopBtn, 'focus moved to Stop');
});

test('focus moves from Stop back to Play when the notes are stopped', async () => {
  const h = harness();
  wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    stopNotes: () => {},
    playNotes: () => true
  });
  h.input.value = 'LOVE';
  h.input.dispatch('input', {});
  await h.playBtn.dispatch('click', {});
  await new Promise((r) => setTimeout(r, 0));
  // Stop now holds focus; pressing it must return focus to Play.
  h.stopBtn.focus();
  assert.equal(h.doc.activeElement, h.stopBtn);
  h.stopBtn.dispatch('click', {});
  assert.equal(h.doc.activeElement, h.playBtn, 'focus moved back to Play');
});

test('reset() restores Play, clears status, and removes the row highlight', async () => {
  const h = harness();
  const demo = wireCipherDemo({
    document: h.doc,
    stopOthers: () => {},
    stopNotes: () => {},
    playNotes: () => true
  });
  h.input.value = 'LOVE';
  h.input.dispatch('input', {});
  await h.playBtn.dispatch('click', {});
  await new Promise((r) => setTimeout(r, 0));
  // Light a row and confirm the playing state.
  demo.highlightRow(1);
  assert.equal(h.stopBtn.hidden, false, 'Stop is showing while playing');
  assert.ok(/Playing/.test(h.note.textContent), 'status shows while playing');
  assert.ok(
    h.rows.children.some((r) => (r.className || '').includes('is-current')),
    'a row is highlighted'
  );

  // Another playback takes over: reset must run.
  assert.equal(typeof demo.reset, 'function', 'the demo exposes reset()');
  demo.reset();

  assert.equal(h.playBtn.hidden, false, 'Play these notes shows again');
  assert.equal(h.stopBtn.hidden, true, 'Stop is hidden again');
  assert.ok(h.note.hidden === true || h.note.textContent === '', 'status cleared');
  assert.ok(
    !h.rows.children.some((r) => (r.className || '').includes('is-current')),
    'no row stays highlighted'
  );
});
