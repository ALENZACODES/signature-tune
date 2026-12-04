// measuring-svg.test.js
//
// R18.1: the DOM width measurer in card.js must reuse a single hidden measuring
// SVG and not leave one behind after every build. Building the card many times
// must leave at most one measuring SVG in document.body.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { buildCard } from '../src/card.js';

// A measuring SVG is the hidden host the DOM measurer creates: an <svg> with
// aria-hidden and an off-screen style. Count those in the body.
function measuringSvgCount(doc) {
  return doc.body.children.filter(
    (c) => c.kind === 'element' && c.nodeName === 'svg' &&
      c.getAttribute('aria-hidden') === 'true'
  ).length;
}

test('building the card 50 times leaves at most one measuring SVG in the body', () => {
  const doc = new FakeDocument();
  const card = { name: 'Michael Smith', message: 'Happy birthday, Sarah.', sender: 'Dad' };
  for (let i = 0; i < 50; i++) {
    const built = buildCard(card, { document: doc });
    assert.equal(built.ok, true, 'card builds');
  }
  assert.ok(
    measuringSvgCount(doc) <= 1,
    `body should hold at most one measuring SVG, found ${measuringSvgCount(doc)}`
  );
});
