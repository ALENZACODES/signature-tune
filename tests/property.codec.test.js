// property.codec.test.js
//
// Property tests P4, P5, and P6. Each runs at least 200 seeded cases plus fixed
// regression cases, and records its seed and count. All greeting data here is
// fictional.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCard,
  packFragment,
  unpackFragment,
  buildLink,
  linkByteLength,
  fitsUrlBudget,
  MAX_URL_BYTES
} from '../src/codec.js';
import { checkCapacity, MAX_MODULE_COUNT } from '../src/scan-code.js';
import { forAll, Rng } from './prop.js';
import { validCard, malformedFragment, unicodeString } from './generators.js';

const CASES = 200;

// Seeds an outside review found failing because the generator could build a
// blank (space-only) name. They must now produce only valid cards. The mixing
// here mirrors forAll(): effectiveSeed = (regressionSeed ^ propertySeed).
const REGRESSION_SEEDS = [91, 121, 171, 181, 201, 4242];

/**
 * Replay validCard over a property's seed space for the fixed regression seeds
 * and assert every generated card validates and round-trips.
 * @param {number} propertySeed the property's fixed base seed
 */
function assertRegressionSeedsValidate(propertySeed) {
  for (const base of REGRESSION_SEEDS) {
    const effectiveSeed = ((base >>> 0) ^ (propertySeed >>> 0)) >>> 0;
    const rng = new Rng(effectiveSeed);
    for (let i = 0; i < CASES; i++) {
      const card = validCard(rng);
      const v = validateCard(card.name, card.message, card.sender);
      assert.ok(
        v.ok,
        `regression seed ${base} case ${i} should validate: ` +
          `name=${JSON.stringify(card.name)}`
      );
      const r = unpackFragment(packFragment(v.card));
      assert.ok(r.ok, `regression seed ${base} case ${i} should round trip`);
      assert.deepEqual(r.card, v.card);
    }
  }
}

// P4. Card serialization round trip.
test('P4 card serialization round trip', () => {
  const { seed, cases } = forAll({
    name: 'P4',
    seed: 0x50345034,
    cases: CASES,
    generate: (rng) => validCard(rng),
    check: (card) => {
      const validated = validateCard(card.name, card.message, card.sender);
      assert.ok(validated.ok, 'generated card should validate');
      const frag = packFragment(validated.card);
      const r = unpackFragment(frag);
      assert.ok(r.ok, 'round trip should succeed');
      assert.deepEqual(r.card, validated.card);
    }
  });
  // Fixed regression: spaces, punctuation, accents, combining marks, emoji, RTL.
  const fixtures = [
    { name: '  Nana  ', message: 'Hi, there.', sender: 'Alex' },
    { name: 'José', message: 'Feliz cumpleaños!', sender: 'María' },
    { name: 'e\u0301', message: 'combining', sender: '' },
    { name: '🎵 Kiro', message: 'Enjoy 🎶', sender: '👋' },
    { name: 'مرحبا', message: 'שלום', sender: '中文' }
  ];
  for (const card of fixtures) {
    const v = validateCard(card.name, card.message, card.sender);
    assert.ok(v.ok, `fixture should validate: ${card.name}`);
    const r = unpackFragment(packFragment(v.card));
    assert.ok(r.ok);
    assert.deepEqual(r.card, v.card);
  }
  // Regression: seeds an outside review found producing a blank name under P4.
  assertRegressionSeedsValidate(0x50345034);
  console.log(`P4 passed: seed=${seed} cases=${cases} + ${fixtures.length} regression`);
});

// P5. Scan-code capacity.
test('P5 scan-code capacity', () => {
  const { seed, cases } = forAll({
    name: 'P5',
    seed: 0x50355035,
    cases: CASES,
    generate: (rng) => validCard(rng),
    check: (card) => {
      const validated = validateCard(card.name, card.message, card.sender);
      assert.ok(validated.ok);
      const link = buildLink(validated.card);
      const bytes = linkByteLength(validated.card);
      if (fitsUrlBudget(validated.card)) {
        // Printable: URL within budget and encoder succeeds within the ceiling.
        assert.ok(bytes <= MAX_URL_BYTES);
        const cap = checkCapacity(link);
        assert.ok(cap.ok, 'encoder should succeed for a card within budget');
        assert.ok(cap.moduleCount <= MAX_MODULE_COUNT);
        assert.ok(cap.version <= 15);
      } else {
        // Not printable: must exceed the budget.
        assert.ok(bytes > MAX_URL_BYTES);
      }
    }
  });
  // Fixed regression: a card at the maximum field lengths, and an overflow card.
  const maxCard = {
    name: 'N'.repeat(24),
    message: 'm'.repeat(80),
    sender: 's'.repeat(24)
  };
  const vMax = validateCard(maxCard.name, maxCard.message, maxCard.sender);
  assert.ok(vMax.ok);
  if (fitsUrlBudget(vMax.card)) {
    const cap = checkCapacity(buildLink(vMax.card));
    assert.ok(cap.ok);
    assert.ok(cap.moduleCount <= MAX_MODULE_COUNT);
  }
  // Overflow: long multibyte message that blows the byte budget but is within
  // the 80 code-point limit. Four-byte emoji at the limit exceed 400 bytes.
  const overflow = {
    name: 'Nana',
    message: '🎵'.repeat(80),
    sender: 'Alex'
  };
  const vOver = validateCard(overflow.name, overflow.message, overflow.sender);
  assert.ok(vOver.ok, 'field lengths within limits');
  assert.ok(!fitsUrlBudget(vOver.card), 'multibyte overflow exceeds the byte budget');
  // Regression: seeds an outside review found producing a blank name under P5.
  assertRegressionSeedsValidate(0x50355035);
  console.log(`P5 passed: seed=${seed} cases=${cases} + boundary and overflow`);
});

// P6. Total and safe decoding.
test('P6 total and safe decoding', () => {
  const { seed, cases } = forAll({
    name: 'P6',
    seed: 0x50365036,
    cases: CASES,
    generate: (rng) => malformedFragment(rng),
    check: (frag) => {
      let result;
      // Must never throw to the caller.
      assert.doesNotThrow(() => {
        result = unpackFragment(frag);
      });
      // Result is either a validated card or a controlled error.
      assert.ok(result && typeof result.ok === 'boolean');
      if (result.ok) {
        // If it validated, the recovered fields are plain strings and the card
        // re-encodes cleanly (no markup escaped into a working link).
        assert.equal(typeof result.card.name, 'string');
        assert.equal(typeof result.card.message, 'string');
        assert.equal(typeof result.card.sender, 'string');
        const relink = buildLink(result.card);
        assert.ok(/^[\x00-\x7F]*$/.test(relink), 'canonical link is ASCII');
      } else {
        // Controlled error: friendly string with no technical detail.
        assert.equal(typeof result.reason, 'string');
        assert.ok(!/stack|exception|<|>|base64|SyntaxError/i.test(result.reason));
      }
    }
  });
  // Fixed regression: explicit malicious and malformed inputs.
  const nasty = [
    '#v1.<script>alert(1)</script>',
    '#v1.' + Buffer.from('["<img src=x onerror=alert(1)>","",""]', 'utf8').toString('base64url'),
    '#v1.' + Buffer.from('["javascript:alert(1)","",""]', 'utf8').toString('base64url'),
    '#v2.AAAA',
    '#v1.' + 'A'.repeat(5000),
    '#v1.%%%%',
    'javascript:alert(1)',
    '#v1.' + Buffer.from('{"__proto__":{"x":1}}', 'utf8').toString('base64url'),
    '#v1.' + Buffer.from(Uint8Array.from([0xff, 0xfe, 0xfd])).toString('base64url')
  ];
  for (const frag of nasty) {
    let result;
    assert.doesNotThrow(() => { result = unpackFragment(frag); });
    assert.ok(result && typeof result.ok === 'boolean');
    if (result.ok) {
      // Even if a payload happens to validate (markup is just text in a name),
      // the recovered value stays a plain string. It is never markup to us.
      assert.equal(typeof result.card.name, 'string');
    }
  }
  console.log(`P6 passed: seed=${seed} cases=${cases} + ${nasty.length} regression`);
});
