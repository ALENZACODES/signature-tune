// demo-links.test.js
//
// Item 8: the static demo links for the judges page. The build-demo-links
// script derives the Michael Smith card URL from the real codec and samples.
// This test confirms that link decodes, through codec.js, back to exactly the
// Michael Smith fields, matching src/samples.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { unpackFragment, CANONICAL_BASE } from '../src/codec.js';
import { SAMPLES } from '../src/samples.js';

const SCRIPT = fileURLToPath(new URL('../scripts/build-demo-links.mjs', import.meta.url));

/** Run the script and parse its JSON output. */
function runScript() {
  const out = execFileSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
  return JSON.parse(out);
}

test('the script prints the canonical base and the Michael Smith card', () => {
  const data = runScript();
  assert.equal(data.base, CANONICAL_BASE);
  assert.equal(data.michaelSmith.name, 'Michael Smith');
  assert.equal(data.michaelSmith.message, 'I love you Michael Smith, you are my all');
  assert.equal(data.michaelSmith.sender, 'Sarah');
  assert.ok(data.michaelSmith.url.startsWith(CANONICAL_BASE + '#v1.'));
});

test('the Michael Smith link decodes through codec.js back to exactly those fields', () => {
  const data = runScript();
  const result = unpackFragment(data.michaelSmith.url);
  assert.equal(result.ok, true);
  assert.deepEqual(result.card, {
    name: 'Michael Smith',
    message: 'I love you Michael Smith, you are my all',
    sender: 'Sarah'
  });
});

test('the script matches src/samples.js exactly for every sample', () => {
  const data = runScript();
  assert.equal(data.samples.length, SAMPLES.length);
  data.samples.forEach((link, i) => {
    assert.equal(link.url, SAMPLES[i].link);
    assert.equal(link.name, SAMPLES[i].card.name);
    assert.equal(link.message, SAMPLES[i].card.message);
    assert.equal(link.sender, SAMPLES[i].card.sender);
    // Each printed URL round-trips through the real decoder.
    const result = unpackFragment(link.url);
    assert.equal(result.ok, true);
    assert.deepEqual(result.card, SAMPLES[i].card);
  });
});
