// print-sync.test.js
//
// R5.8 / R5.9: browser-menu print (Ctrl+P) must print the current valid card,
// not a stale or blank one. syncPrintCard(deps) fills #print-card with the
// current valid card and toggles a body class that scopes the hide-everything
// print rule; when there is no valid card it clears the holder and removes the
// class so the page prints its content. The print CSS must be scoped so a page
// with no card (and the judges page) still prints.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FakeDocument } from './fake-dom.js';
import { syncPrintCard, PRINTING_CARD_CLASS } from '../src/print-sync.js';
import { buildCard } from '../src/card.js';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

function setup() {
  const doc = new FakeDocument();
  const host = doc.createElement('div');
  doc.register('print-card', host);
  // Minimal body with a class list.
  const classes = new Set();
  const body = {
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c)
    }
  };
  return { doc, host, body };
}

test('syncPrintCard fills #print-card with the current valid card', () => {
  const { doc, host, body } = setup();
  const card = { name: 'Michael Smith', message: 'Hello there.', sender: 'A Friend' };
  const result = syncPrintCard({ document: doc, body, card, buildCard });
  assert.equal(result.hasCard, true, 'reports a card present');
  assert.equal(host.children.length, 1, 'print holder has the card svg');
  assert.equal(host.children[0].nodeName, 'svg', 'the child is an svg');
  assert.equal(body.classList.contains(PRINTING_CARD_CLASS), true, 'body marks a card present');
});

test('syncPrintCard clears and unmarks when there is no valid card', () => {
  const { doc, host, body } = setup();
  body.classList.add(PRINTING_CARD_CLASS);
  host.appendChild(doc.createElement('svg')); // stale card
  const result = syncPrintCard({ document: doc, body, card: null, buildCard });
  assert.equal(result.hasCard, false, 'reports no card');
  assert.equal(host.children.length, 0, 'stale card cleared');
  assert.equal(body.classList.contains(PRINTING_CARD_CLASS), false, 'body class removed');
});

test('syncPrintCard clears when the card is invalid rather than leaving a stale one', () => {
  const { doc, host, body } = setup();
  const card = { name: '   ', message: '', sender: '' }; // blank name -> not buildable
  const result = syncPrintCard({ document: doc, body, card, buildCard });
  assert.equal(result.hasCard, false, 'invalid card is not printed');
  assert.equal(host.children.length, 0, 'holder cleared for invalid card');
});

test('the print hide-everything rule is scoped to a card-present body class', () => {
  // The blanket rule `body > *:not(.print-card) { display:none }` must be scoped
  // so a page without the card-present class still prints its content.
  const hideRules = css.match(/body[^{]*>\s*\*:not\(\.print-card\)[^{]*\{[^}]*\}/g) || [];
  for (const rule of hideRules) {
    const selector = rule.split('{')[0];
    assert.ok(
      new RegExp('\\.' + PRINTING_CARD_CLASS).test(selector),
      `hide-everything print rule must be scoped by .${PRINTING_CARD_CLASS}: ${selector.trim()}`
    );
  }
  assert.ok(hideRules.length >= 1, 'a scoped hide-everything print rule exists');
});

test('judges page print styles do not hide all content', () => {
  // There must be a print rule that keeps the judges content visible.
  const printBlock = /@media\s+print\s*\{([\s\S]*)\}/.exec(css);
  assert.ok(printBlock, 'a @media print block exists');
  // The judges container must not be hidden in print. A rule scoped to the body
  // card class is fine; an unconditional hide of all children is not.
  const unconditionalHide = /(^|\s)body\s*>\s*\*:not\(\.print-card\)\s*\{\s*display:\s*none/m.test(css);
  assert.ok(!unconditionalHide, 'no unconditional hide-all-children print rule');
});
