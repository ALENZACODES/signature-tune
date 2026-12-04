// samples.test.js
//
// Each sample card is built through the real codec packer and must decode back
// to itself exactly. This confirms the samples are genuine working cards, not
// hardcoded links that bypass validation (R9.3).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLES, buildSamples } from '../src/samples.js';
import { unpackFragment, fitsUrlBudget } from '../src/codec.js';

test('three samples are provided', () => {
  assert.equal(SAMPLES.length, 3);
});

test('each sample decodes back to its original fields', () => {
  for (const sample of SAMPLES) {
    const decoded = unpackFragment(sample.fragment);
    assert.ok(decoded.ok, `sample "${sample.title}" should decode`);
    assert.deepEqual(decoded.card, sample.card);
  }
});

test('each sample fits the scan-code URL budget', () => {
  for (const sample of SAMPLES) {
    assert.ok(fitsUrlBudget(sample.card), `sample "${sample.title}" should fit the budget`);
  }
});

test('rebuilding the samples is deterministic', () => {
  const again = buildSamples();
  assert.deepEqual(again.map((s) => s.fragment), SAMPLES.map((s) => s.fragment));
});

test('each sample link uses the canonical base and v1 fragment', () => {
  for (const sample of SAMPLES) {
    assert.ok(sample.link.startsWith('https://alenza.dev/signature-tune/#v1.'));
  }
});
