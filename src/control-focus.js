// control-focus.js
//
// A tiny pure helper for keeping keyboard focus with a control across a swap.
// When a playback control that holds focus is hidden by a swap (Tap to play ->
// Stop, Stop -> Play again, and the maker equivalents), focus would otherwise
// fall to document.body. This moves focus to the control that replaces it, but
// only when focus was actually on the hidden control, so a mouse user who
// clicked elsewhere is not disturbed.

/**
 * Decide whether focus should move to a replacement control after a swap, and
 * move it if so.
 *
 * @param {Element|null} hiddenEl the control being hidden by the swap
 * @param {Element|null} replacementEl the control that takes its place
 * @param {Element|null} activeEl the element that currently holds focus
 *   (document.activeElement in the browser)
 * @returns {Element|null} the element that received focus, or null if focus
 *   did not move
 */
export function moveFocusOnSwap(hiddenEl, replacementEl, activeEl) {
  if (!hiddenEl || !replacementEl) return null;
  // Only move focus if the hidden control is the one that held focus.
  if (activeEl !== hiddenEl) return null;
  // Do not focus a control that is itself hidden or disabled.
  if (replacementEl.hidden || replacementEl.disabled) return null;
  if (typeof replacementEl.focus !== 'function') return null;
  replacementEl.focus();
  return replacementEl;
}

/**
 * Like moveFocusOnSwap, but for a swap where more than one control is hidden at
 * once (for example the play screen hides both "Tap to play" and "Play again"
 * when playback starts, and either could have held focus). Moves focus to the
 * single replacement when any one of the hidden controls held focus.
 *
 * @param {Array<Element|null>} hiddenEls the controls being hidden by the swap
 * @param {Element|null} replacementEl the control that takes their place
 * @param {Element|null} activeEl the element that currently holds focus
 * @returns {Element|null} the element that received focus, or null
 */
export function moveFocusFromAny(hiddenEls, replacementEl, activeEl) {
  for (const hiddenEl of hiddenEls) {
    const moved = moveFocusOnSwap(hiddenEl, replacementEl, activeEl);
    if (moved) return moved;
  }
  return null;
}
