// control-focus.test.js
//
// R8.9: when a playback control that holds keyboard focus is hidden by a swap,
// focus moves to the control that replaces it (Stop when playback starts, Play
// again when it ends or is stopped). Focus only moves when it was on the hidden
// control, so a mouse user is not disturbed.
//
// moveFocusOnSwap(hiddenEl, replacementEl, activeEl) returns the element that
// should receive focus (replacementEl) only when activeEl === hiddenEl and the
// replacement is visible/focusable; otherwise null (do not move focus).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveFocusOnSwap, moveFocusFromAny } from '../src/control-focus.js';

function btn(hidden = false) {
  let focused = false;
  return {
    hidden,
    disabled: false,
    focus() { focused = true; },
    get wasFocused() { return focused; }
  };
}

test('focus moves to the replacement when the hidden control held focus', () => {
  const start = btn(false);
  const stop = btn(false);
  const moved = moveFocusOnSwap(start, stop, start);
  assert.equal(moved, stop, 'returns the replacement to focus');
  assert.equal(stop.wasFocused, true, 'the replacement got focus');
});

test('focus does not move when another element held focus (mouse user)', () => {
  const start = btn();
  const stop = btn();
  const somethingElse = btn();
  const moved = moveFocusOnSwap(start, stop, somethingElse);
  assert.equal(moved, null, 'does not move focus');
  assert.equal(stop.wasFocused, false, 'the replacement was not focused');
});

test('focus does not move when the replacement is hidden or disabled', () => {
  const start = btn(false);
  const hiddenReplacement = btn(true);
  assert.equal(moveFocusOnSwap(start, hiddenReplacement, start), null, 'hidden replacement: no move');
  const disabled = btn(false);
  disabled.disabled = true;
  assert.equal(moveFocusOnSwap(start, disabled, start), null, 'disabled replacement: no move');
});

test('handles missing elements safely', () => {
  assert.equal(moveFocusOnSwap(null, btn(), null), null);
  assert.equal(moveFocusOnSwap(btn(), null, btn()), null);
});

test('play screen: Play again -> Stop moves focus (not only Tap to play -> Stop)', () => {
  // On the play screen, pressing "Play again" (replay) restarts playback, which
  // hides both "Tap to play" (start) and "Play again" (replay) and shows Stop.
  // moveFocusFromAny runs the swap for both, so whichever held focus hands it to
  // Stop. Previously only start -> stop was handled, so pressing Play again
  // dropped focus to document.body and Tab skipped Stop.
  const start = btn(false);
  const replay = btn(false);
  const stop = btn(false);
  assert.equal(moveFocusFromAny([start, replay], stop, replay), stop, 'Play again -> Stop moved focus');
  assert.equal(stop.wasFocused, true);

  // Tap to play still hands focus to Stop.
  const start2 = btn(false);
  const replay2 = btn(false);
  const stop2 = btn(false);
  assert.equal(moveFocusFromAny([start2, replay2], stop2, start2), stop2, 'Tap to play -> Stop still moves focus');
  assert.equal(stop2.wasFocused, true);

  // A mouse user focused elsewhere is not disturbed.
  const start3 = btn(false);
  const replay3 = btn(false);
  const stop3 = btn(false);
  const elsewhere = btn(false);
  assert.equal(moveFocusFromAny([start3, replay3], stop3, elsewhere), null, 'no move for an unrelated focus');
  assert.equal(stop3.wasFocused, false);
});
