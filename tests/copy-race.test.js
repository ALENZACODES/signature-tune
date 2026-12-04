// copy-race.test.js
//
// R19.2: copying the card link must be safe against a race. If the sender edits
// the greeting or starts another copy before the first promise resolves, the
// stale result must not set a stale status or show a stale fallback link, and an
// older success timer must not clear a newer status. "Copy this link:" is shown
// exactly when the fallback field is visible.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { createCopyController } from '../src/make-helpers.js';

// A tiny controllable timer: records scheduled callbacks and lets a test fire
// them on demand, and reports whether a given id is still pending.
function fakeTimers() {
  let next = 1;
  const pending = new Map();
  return {
    setTimer: (cb, ms) => {
      const id = next++;
      pending.set(id, { cb, ms });
      return id;
    },
    clearTimer: (id) => { pending.delete(id); },
    fire: (id) => {
      const entry = pending.get(id);
      if (entry) { pending.delete(id); entry.cb(); }
    },
    isPending: (id) => pending.has(id),
    size: () => pending.size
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
  return { status, fallback, field, timers, controller };
}

test('an edit during a pending copy leaves no stale status or fallback', () => {
  const { status, fallback, controller } = setup();

  const token = controller.begin();          // copy started, promise in flight
  controller.invalidate();                    // sender edits the greeting

  // The stale copy now resolves (the clipboard was blocked, say):
  controller.settle(token, { copied: false, link: 'https://example/#v1.X' });

  assert.equal(status.textContent, '', 'no stale copy status after an edit');
  assert.equal(fallback.hidden, true, 'no stale fallback after an edit');
});

test('a stale successful copy does not set a status after an edit', () => {
  const { status, fallback, controller } = setup();
  const token = controller.begin();
  controller.invalidate();
  controller.settle(token, { copied: true, link: 'https://example/#v1.X' });
  assert.equal(status.textContent, '', 'no stale "Link copied." after an edit');
  assert.equal(fallback.hidden, true, 'fallback stays hidden');
});

test('a second copy within 4 s is not cleared by the first copy timer', () => {
  const { status, timers, controller } = setup();

  // First copy succeeds and schedules a 4 s clear.
  const t1 = controller.begin();
  controller.settle(t1, { copied: true, link: 'https://example/#v1.A' });
  assert.equal(status.textContent, 'Link copied.');
  const firstTimer = 1; // the only timer scheduled so far

  // A second copy starts before the first timer fires. begin() must cancel the
  // first timer, so firing it (if it somehow survived) would do nothing.
  const t2 = controller.begin();
  assert.equal(timers.isPending(firstTimer), false, 'the first copy timer was cancelled by the new copy');
  controller.settle(t2, { copied: true, link: 'https://example/#v1.B' });
  assert.equal(status.textContent, 'Link copied.', 'the second copy status is shown');

  // Firing the (cancelled) first timer must not clear the newer status.
  timers.fire(firstTimer);
  assert.equal(status.textContent, 'Link copied.', 'the newer status survives the old timer');
});

test('"Copy this link:" is visible exactly when the fallback field is visible', () => {
  const { status, fallback, field, controller } = setup();

  // A failed copy shows both the status and the fallback together.
  const t = controller.begin();
  controller.settle(t, { copied: false, link: 'https://example/#v1.C' });
  assert.equal(status.textContent, 'Copy this link:');
  assert.equal(fallback.hidden, false, 'the fallback is visible with the status');
  assert.equal(field.value, 'https://example/#v1.C', 'the real link is placed in the field');

  // A successful copy hides the fallback and does not show "Copy this link:".
  const t2 = controller.begin();
  controller.settle(t2, { copied: true, link: 'https://example/#v1.D' });
  assert.equal(status.textContent, 'Link copied.');
  assert.equal(fallback.hidden, true, 'the fallback is hidden on success');
});

test('the success timer clears the status only when it is still current', () => {
  const { status, timers, controller } = setup();
  const t = controller.begin();
  controller.settle(t, { copied: true, link: 'https://example/#v1.E' });
  assert.equal(status.textContent, 'Link copied.');
  // Fire the current timer: it clears the status.
  timers.fire(1);
  assert.equal(status.textContent, '', 'the current success timer clears its own status');
});
