// print-sync.js
//
// Keeps the hidden #print-card element in sync with the current valid card so a
// browser-menu print (Ctrl+P) prints the current card, not a stale or blank
// one. When there is no valid card, the holder is cleared and the body's
// card-present class is removed, so the print stylesheet prints the ordinary
// page content instead of a blank page.
//
// The print CSS hides every top-level element except .print-card only while the
// body carries PRINTING_CARD_CLASS; without a card the page prints as-is.

import { validateCard } from './codec.js';

/** Body class that scopes the "hide everything but the card" print rule. */
export const PRINTING_CARD_CLASS = 'has-print-card';

/**
 * Fill #print-card with the current valid card (if any) and toggle the body's
 * card-present class accordingly.
 *
 * @param {object} deps
 * @param {Document} deps.document the DOM document (or a stub)
 * @param {{classList: {add:Function, remove:Function, contains?:Function}}} deps.body the body element
 * @param {{name:string, message:string, sender:string}|null} deps.card the current valid card, or null
 * @param {(card: object, options: object) => {ok: boolean, svg?: Element}} deps.buildCard the card builder
 * @returns {{hasCard: boolean}}
 */
export function syncPrintCard({ document: doc, body, card, buildCard }) {
  const host = doc.getElementById('print-card');
  if (!host) return { hasCard: false };

  let built = null;
  if (card) {
    const validation = validateCard(card.name, card.message, card.sender);
    if (validation.ok) {
      try {
        built = buildCard(validation.card, { document: doc });
      } catch {
        built = null;
      }
    }
  }

  if (built && built.ok && built.svg) {
    host.replaceChildren();
    host.appendChild(built.svg);
    if (body && body.classList) body.classList.add(PRINTING_CARD_CLASS);
    return { hasCard: true };
  }

  // No valid card: clear any stale card and let the page print its content.
  host.replaceChildren();
  if (body && body.classList) body.classList.remove(PRINTING_CARD_CLASS);
  return { hasCard: false };
}
