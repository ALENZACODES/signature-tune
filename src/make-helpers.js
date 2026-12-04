// make-helpers.js
//
// Small pure helpers for the Make screen, kept out of app.js so they can be
// unit-tested without a browser. They decide what the card-preview area should
// say and what the per-field error should say, using the real limits and
// validation from codec.js, and they decide whether the clipboard fallback
// should be shown.

import {
  validateCard,
  fitsUrlBudget,
  codePointLength,
  NAME_MAX,
  MESSAGE_MAX,
  SENDER_MAX
} from './codec.js';

/**
 * Decide what the card preview area should show for the current fields.
 *
 * Returns an object describing the state:
 *   - kind 'card'      : a printable card can be shown (card is the validated card)
 *   - kind 'empty'     : the name is actually blank; show "Enter a name to see your card."
 *   - kind 'problem'   : a real problem (too long, over budget, invalid); message
 *                        states the real issue and field names which field it is about
 *
 * The honest-feedback rule: only say "Enter a name to see your card." when the
 * name is genuinely empty. When a name is present but something else is wrong,
 * report the real problem with the real numbers, not the empty-name prompt.
 *
 * @param {{name:string, message:string, sender:string}} fields
 * @returns {{kind:'card', card:object} |
 *           {kind:'empty', message:string} |
 *           {kind:'problem', message:string, field:'name'|'message'|'sender'|null}}
 */
export function previewState(fields) {
  const name = fields.name || '';
  const message = fields.message || '';
  const sender = fields.sender || '';

  // Genuinely empty name: the only case that gets the "enter a name" prompt.
  if (name.trim().length === 0) {
    return { kind: 'empty', message: 'Enter a name to see your card.' };
  }

  const nameLen = codePointLength(name);
  const messageLen = codePointLength(message);
  const senderLen = codePointLength(sender);

  // Over-length fields: report the real count and the real limit.
  if (nameLen > NAME_MAX) {
    return {
      kind: 'problem',
      field: 'name',
      message: `The name is ${nameLen} characters. The limit is ${NAME_MAX}.`
    };
  }
  if (messageLen > MESSAGE_MAX) {
    return {
      kind: 'problem',
      field: 'message',
      message: `Your message is ${messageLen} characters. The limit is ${MESSAGE_MAX}.`
    };
  }
  if (senderLen > SENDER_MAX) {
    return {
      kind: 'problem',
      field: 'sender',
      message: `The sender is ${senderLen} characters. The limit is ${SENDER_MAX}.`
    };
  }

  const validation = validateCard(name, message, sender);
  if (!validation.ok) {
    // Some other validation problem (malformed Unicode, control characters).
    // Carry the specific field so the maker marks only that field, not always
    // the message field.
    return { kind: 'problem', field: validation.field || null, message: validation.reason };
  }

  if (!fitsUrlBudget(validation.card)) {
    return {
      kind: 'problem',
      field: 'message',
      message: 'This message is a little too long for the card. Try shortening it.'
    };
  }

  return { kind: 'card', card: validation.card };
}

/**
 * Decide where the one form error goes and what each place should say, so the
 * problem is shown exactly once. Given the fields, returns:
 *   - ok: true with no error when every field is within limits
 *   - ok: false with the field key ('name' | 'message' | 'sender' | null for a
 *     general problem), the exact field wording, and a neutral preview line
 *
 * The field wording is identical to previewState's problem message, so the real
 * numbers ("Your message is 120 characters. The limit is 80.") are preserved.
 * The preview line never repeats the error; it is a neutral prompt.
 *
 * @param {{name:string, message:string, sender:string}} fields
 * @returns {{ok:true} |
 *           {ok:false, field:'name'|'message'|'sender'|null, message:string, preview:string}}
 */
export function errorPlacement(fields) {
  const state = previewState(fields);
  if (state.kind === 'card' || state.kind === 'empty') {
    return { ok: true };
  }
  // state.kind === 'problem'
  return {
    ok: false,
    field: state.field,
    message: state.message,
    preview: 'Fix the highlighted field to see your card.'
  };
}

/**
 * Decide the copy-status wording and whether the on-screen fallback link should
 * be shown. When the clipboard write succeeded, show a brief confirmation and
 * no fallback. When it failed or is unavailable, show the actual link on screen
 * and never tell the visitor to copy an address that is not visible.
 *
 * @param {boolean} copied whether navigator.clipboard.writeText succeeded
 * @returns {{status:string, showFallback:boolean}}
 */
export function copyResult(copied) {
  if (copied) {
    return { status: 'Link copied.', showFallback: false };
  }
  return { status: 'Copy this link:', showFallback: true };
}

/**
 * Hide the clipboard fallback field and clear the copy-status text. Whenever
 * the fallback is hidden again (after an edit to the card fields or after a
 * successful copy), the "Copy this link:" status must be cleared so a stale
 * status does not remain on screen. Safe to call with missing elements.
 *
 * @param {{hidden:boolean}|null} fallbackEl the copy fallback field element
 * @param {{textContent:string}|null} statusEl the copy-status element
 */
export function hideCopyFallback(fallbackEl, statusEl) {
  if (fallbackEl) fallbackEl.hidden = true;
  if (statusEl) statusEl.textContent = '';
}

/**
 * The complete text a playback reveals: the message when there is one, else the
 * name (the signature reveal when the card has no message). This is what a
 * single visually hidden live region announces once per playback, instead of
 * the visual element announcing each letter as it appears (R18.2).
 *
 * @param {{name:string, message:string}} card
 * @returns {string}
 */
export function fullRevealText(card) {
  const message = card && card.message ? card.message : '';
  const name = card && card.name ? card.name : '';
  return message.length > 0 ? message : name;
}

/**
 * Announce the complete revealed message exactly once into a visually hidden
 * live region. Called once when a playback starts, so a screen reader hears the
 * whole message a single time rather than one announcement per revealed letter.
 * The visual letter-by-letter element is untouched.
 *
 * @param {{textContent:string}|null} announceEl the hidden live region
 * @param {{name:string, message:string}} card
 */
export function announceReveal(announceEl, card) {
  if (!announceEl) return;
  announceEl.textContent = fullRevealText(card);
}

/**
 * Count a field in Unicode code points, the same unit the limits and
 * validateCard use, and build the "N of MAX" count label. The count never
 * exceeds the limit: when the field is over the limit, the number shown is the
 * limit itself, and the caller shows the field error for the real overflow, so
 * the counter never displays an impossible value like "28 of 24" (R19.3).
 *
 * @param {string} value the field text
 * @param {number} max the code-point limit for the field
 * @returns {{count:number, over:boolean, text:string}}
 */
export function countLabel(value, max) {
  const len = codePointLength(value || '');
  const over = len > max;
  const shown = over ? max : len;
  return { count: len, over, text: `${shown} of ${max}` };
}

/**
 * A copy-request controller that makes the clipboard copy safe against a race.
 *
 * Copying the card link awaits navigator.clipboard.writeText. If the sender
 * edits the greeting or starts another copy before the first promise resolves,
 * the stale result must not set a stale status or show a stale fallback link,
 * and an older success timer (about 4 s) must not clear a newer status. This
 * controller keeps a request counter; every begin() and every invalidate()
 * bumps it and clears any pending status timer. A settle() only touches the
 * status and fallback while its token is still the current request (R19.2).
 *
 * The controller is pure of any clipboard access: the caller performs the
 * write and reports success to settle(). It only owns the counter, the timer,
 * and the status and fallback elements, so it is testable with a fake DOM and a
 * fake timer.
 *
 * @param {object} deps
 * @param {{textContent:string}|null} deps.statusEl the #copy-status element
 * @param {{hidden:boolean}|null} deps.fallbackEl the #copy-fallback element
 * @param {{value:string, focus?:Function, select?:Function}|null} deps.fieldEl the link field
 * @param {(cb:Function, ms:number)=>any} deps.setTimer schedule a timer
 * @param {(id:any)=>void} deps.clearTimer cancel a timer
 * @param {number} [deps.clearAfterMs] how long a success message stays (default 4000)
 */
export function createCopyController(deps) {
  const { statusEl, fallbackEl, fieldEl, setTimer, clearTimer } = deps;
  const clearAfterMs = deps.clearAfterMs != null ? deps.clearAfterMs : 4000;
  let counter = 0;
  let timerId = null;

  function cancelTimer() {
    if (timerId != null) {
      clearTimer(timerId);
      timerId = null;
    }
  }

  /** Start a new copy request. Returns a token to pass to settle(). */
  function begin() {
    counter += 1;
    cancelTimer();
    return counter;
  }

  /**
   * An edit (or any reason to drop a pending copy): bump the counter so any
   * in-flight copy's settle() is ignored, cancel any pending clear timer, and
   * hide the fallback and clear the status so nothing stale remains.
   */
  function invalidate() {
    counter += 1;
    cancelTimer();
    if (fallbackEl) fallbackEl.hidden = true;
    if (statusEl) statusEl.textContent = '';
  }

  /**
   * Apply a resolved copy result, but only if its token is still current. On
   * success, show the "Link copied." status, hide the fallback, and schedule a
   * clear after clearAfterMs. On failure, show "Copy this link:" and the
   * fallback field with the link. Keep "Copy this link:" visible exactly when
   * the fallback field is visible.
   *
   * @param {number} token the token begin() returned for this request
   * @param {{copied:boolean, link:string}} outcome
   */
  function settle(token, outcome) {
    if (token !== counter) return; // a newer copy or an edit has superseded this
    const result = copyResult(!!outcome.copied);
    if (statusEl) statusEl.textContent = result.status;
    if (result.showFallback) {
      if (fallbackEl && fieldEl) {
        fieldEl.value = outcome.link || '';
        fallbackEl.hidden = false;
        if (typeof fieldEl.focus === 'function') fieldEl.focus();
        if (typeof fieldEl.select === 'function') fieldEl.select();
      }
    } else {
      if (fallbackEl) fallbackEl.hidden = true;
      cancelTimer();
      timerId = setTimer(() => {
        // Only clear if this request is still the current one.
        if (token === counter && statusEl) statusEl.textContent = '';
        timerId = null;
      }, clearAfterMs);
    }
  }

  return { begin, invalidate, settle };
}
