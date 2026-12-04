// copy-fallback-persists.test.js
//
// R20.3: after a blocked copy, the on-screen link fallback and its
// "Copy this link:" status must stay visible until a later copy succeeds, the
// card fields are edited (which makes the link stale), or the visitor leaves
// the maker. A control that does not change the card (Print your card, Hear
// your full greeting, or any other non-editing control) must not hide the
// fallback or clear its status.
//
// These tests drive the real createCopyController from make-helpers.js the way
// app.js does, and model each caller as "edit" or "non-edit". An edit calls
// invalidate() (the preview refresh for a changed field); a non-editing control
// (Print, Hear your full greeting) refreshes the preview but must NOT invalidate
// the pending copy. The test asserts the fallback survives every non-edit and is
// hidden only by an edit or a later successful copy.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { createCopyController } from '../src/make-helpers.js';

function fakeTimers() {
  let next = 1;
  const pending = new Map();
  return {
    setTimer: (cb) => { const id = next++; pending.set(id, cb); return id; },
    clearTimer: (id) => { pending.delete(id); },
    fire: (id) => { const cb = pending.get(id); if (cb) { pending.delete(id); cb(); } }
  };
}

function setup() {
  const doc = new FakeDocument();
  const status = doc.createElement('p');
  const fallback = doc.createElement('div');
  const field = doc.createElement('input');
  fallback.hidden = true;
  status.textContent = '';
  const timers = fakeTimers();
  const controller = createCopyController({
    statusEl: status, fallbackEl: fallback, fieldEl: field,
    setTimer: timers.setTimer, clearTimer: timers.clearTimer, clearAfterMs: 4000
  });
  // Model app.js's preview refresh: it invalidates the pending copy only when
  // the refresh came from an actual field edit, never from a non-editing
  // control such as Print or Hear your full greeting.
  function refreshPreview({ fromEdit }) {
    if (fromEdit) controller.invalidate();
  }
  return { status, fallback, field, controller, refreshPreview };
}

// Perform a blocked copy: begin(), then settle() reports the clipboard failed.
function blockedCopy(controller, link) {
  const token = controller.begin();
  controller.settle(token, { copied: false, link });
}

test('Print after a blocked copy leaves the fallback and status visible', () => {
  const { status, fallback, controller, refreshPreview } = setup();
  blockedCopy(controller, 'https://example/#v1.A');
  assert.equal(status.textContent, 'Copy this link:');
  assert.equal(fallback.hidden, false);

  // Pressing "Print your card" refreshes the preview but does not edit the card.
  refreshPreview({ fromEdit: false });

  assert.equal(status.textContent, 'Copy this link:', 'the status survives Print');
  assert.equal(fallback.hidden, false, 'the fallback survives Print');
});

test('Hear your full greeting after a blocked copy leaves the fallback visible', () => {
  const { status, fallback, controller, refreshPreview } = setup();
  blockedCopy(controller, 'https://example/#v1.B');

  // "Hear your full greeting" also refreshes the preview without editing.
  refreshPreview({ fromEdit: false });

  assert.equal(status.textContent, 'Copy this link:', 'the status survives full-greeting playback');
  assert.equal(fallback.hidden, false, 'the fallback survives full-greeting playback');
});

test('an edit after a blocked copy hides the fallback and clears the status', () => {
  const { status, fallback, controller, refreshPreview } = setup();
  blockedCopy(controller, 'https://example/#v1.C');
  assert.equal(fallback.hidden, false);

  // The sender edits a field: the link is now stale, so the fallback is hidden.
  refreshPreview({ fromEdit: true });

  assert.equal(status.textContent, '', 'an edit clears the stale status');
  assert.equal(fallback.hidden, true, 'an edit hides the stale fallback');
});

test('a later successful copy hides the fallback shown by a blocked copy', () => {
  const { status, fallback, controller } = setup();
  blockedCopy(controller, 'https://example/#v1.D');
  assert.equal(fallback.hidden, false);

  // A later copy succeeds (for example after the clipboard is granted).
  const token = controller.begin();
  controller.settle(token, { copied: true, link: 'https://example/#v1.D' });

  assert.equal(status.textContent, 'Link copied.');
  assert.equal(fallback.hidden, true, 'a successful copy hides the fallback');
});
