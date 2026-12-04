// generators.test.js
//
// Guards that the property-test generators stay inside the product's valid
// domain (R16.6). validCard() must only build cards that validateCard accepts,
// for any seed. All greeting data here is fictional and generated.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCard } from '../src/codec.js';
import { Rng } from './prop.js';
import { validCard } from './generators.js';

// Several independent seeds, including the ones an outside review found failing.
const SEEDS = [1, 7, 42, 91, 121, 171, 181, 201, 300, 1000, 4242];
const CASES_PER_SEED = 2000;

test('validCard only produces cards validateCard accepts', () => {
  let total = 0;
  for (const seed of SEEDS) {
    const rng = new Rng(seed);
    for (let i = 0; i < CASES_PER_SEED; i++) {
      const card = validCard(rng);
      const v = validateCard(card.name, card.message, card.sender);
      assert.ok(
        v.ok,
        `seed=${seed} case=${i} rejected: "${v.reason}" ` +
          `name=${JSON.stringify(card.name)} ` +
          `message=${JSON.stringify(card.message)} ` +
          `sender=${JSON.stringify(card.sender)}`
      );
      // The name must carry at least one non-space character.
      assert.ok(
        card.name.trim().length > 0,
        `seed=${seed} case=${i} produced a blank name`
      );
      total++;
    }
  }
  console.log(`generators passed: ${total} cards across ${SEEDS.length} seeds`);
});
