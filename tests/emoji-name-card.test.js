// emoji-name-card.test.js
//
// R18.5: a short emoji name (one to four emoji) was drawn at 15 mm, leaving the
// emoji glyph overlapping the "An invitation for" label. The name must start at
// a font size no larger than 13 mm and chosen so the emoji glyph box (1.2 em
// above the name baseline) stays at least 2 mm below the label's baseline.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { buildCard } from '../src/card.js';

const EMOJI_BOX_EM = 1.2;   // emoji glyph box height above the baseline
const MIN_CLEARANCE = 2;    // mm required below the label baseline

function layoutFor(name) {
  const doc = new FakeDocument();
  const built = buildCard({ name, message: '', sender: '' }, { document: doc });
  assert.equal(built.ok, true, 'card builds for ' + name);
  const labelBaseline = built.layout.anchors.find((a) => a.label === 'invitation-label').y;
  const nameBaseline = built.layout.anchors.find((a) => a.label === 'name').y;
  // The name box y1 is nameBaseline - fontSize * 0.8, so recover the font size.
  const nameBox = built.layout.boxes.find((b) => b.label === 'name');
  const fontSize = (nameBaseline - nameBox.y1) / 0.8;
  return { labelBaseline, nameBaseline, fontSize };
}

for (const count of [1, 2, 3, 4]) {
  const name = '😀'.repeat(count);
  test(`a name of ${count} emoji starts at <= 13 mm and clears the label by 2 mm`, () => {
    const { labelBaseline, nameBaseline, fontSize } = layoutFor(name);
    assert.ok(fontSize <= 13 + 1e-9, `font size ${fontSize} must be <= 13`);
    // Top of the emoji glyph box, 1.2 em above the name baseline.
    const emojiBoxTop = nameBaseline - EMOJI_BOX_EM * fontSize;
    // "At least 2 mm below the label baseline" means the box top is at or below
    // (greater y than) the label baseline plus the clearance.
    assert.ok(
      emojiBoxTop >= labelBaseline + MIN_CLEARANCE - 1e-9,
      `emoji box top ${emojiBoxTop.toFixed(2)} must be >= label baseline ${labelBaseline} + ${MIN_CLEARANCE}`
    );
  });
}

test('an ordinary short Latin name is unaffected (still starts at 15 mm)', () => {
  const { fontSize } = layoutFor('Nana');
  assert.equal(fontSize, 15, 'a short Latin name keeps its 15 mm start');
});
