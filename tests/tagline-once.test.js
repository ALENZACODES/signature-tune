// tagline-once.test.js
//
// R19.4: the product tagline "Every name has a tune." must appear exactly once
// as visible text at the top of the maker, outside any card artwork. The card
// artwork (built in SVG by src/card.js and src/ornament.js) keeps its own
// tagline; index.html itself must carry the tagline exactly once.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('index.html has exactly one visible instance of the tagline outside the card SVG', () => {
  // index.html builds cards in JavaScript, so there is no inline card SVG in the
  // markup. Count the literal tagline occurrences in the page text.
  const matches = html.match(/Every name has a tune\./g) || [];
  assert.equal(matches.length, 1, `expected exactly one tagline in index.html, found ${matches.length}`);
});
