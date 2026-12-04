// name-count.test.js
//
// R19.3: the field count must count what the limit counts (Unicode code points,
// as validateCard does), must never show a number above the limit, and when a
// field is over the limit the maker shows the field error instead of an
// impossible count. The input maxlength must be consistent with the code-point
// limit validateCard enforces.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { countLabel } from '../src/make-helpers.js';
import { codePointLength, NAME_MAX } from '../src/codec.js';

const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}'; // family of four

test('four family emoji never shows a count above the limit', () => {
  const name = FAMILY.repeat(4);
  // This name is 28 code points, over the 24 limit.
  assert.equal(codePointLength(name), 28);
  const label = countLabel(name, NAME_MAX);
  assert.equal(label.over, true, 'the field is flagged as over the limit');
  assert.ok(label.count > NAME_MAX, 'the real code-point count is known');
  // The visible number is capped at the limit, never "28 of 24".
  assert.equal(label.text, `${NAME_MAX} of ${NAME_MAX}`);
  assert.ok(!/28 of 24/.test(label.text), 'no impossible count is shown');
});

test('an exactly-24 name shows "24 of 24" and is not over', () => {
  const name = 'A'.repeat(NAME_MAX);
  assert.equal(codePointLength(name), NAME_MAX);
  const label = countLabel(name, NAME_MAX);
  assert.equal(label.over, false);
  assert.equal(label.text, `${NAME_MAX} of ${NAME_MAX}`);
});

test('the count uses code points, not UTF-16 units', () => {
  const name = FAMILY; // 7 code points, 11 UTF-16 units
  assert.equal(countLabel(name, NAME_MAX).count, codePointLength(name));
  assert.notEqual(codePointLength(name), name.length);
});

test('the name input maxlength is consistent with the code-point limit', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
  const m = html.match(/<input[^>]*id="name-input"[^>]*>/);
  assert.ok(m, 'the name input exists');
  const mlMatch = m[0].match(/maxlength="(\d+)"/);
  assert.ok(mlMatch, 'the name input has a maxlength');
  const maxlen = Number(mlMatch[1]);
  // maxlength counts UTF-16 units. It must not let the sender type more than the
  // code-point limit's worth of ordinary characters, so for plain text the input
  // caps at exactly NAME_MAX. Astral characters count as two UTF-16 units each,
  // so a code-point overflow is still caught by validateCard and the field error.
  assert.equal(maxlen, NAME_MAX, 'the name input maxlength equals the code-point limit');
});
