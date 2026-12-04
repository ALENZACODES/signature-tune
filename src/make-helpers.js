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
