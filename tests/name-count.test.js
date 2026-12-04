// name-count.test.js
//
// R19.3: the field count must count what the limit counts (Unicode code points,
// as validateCard does), must never show a number above the limit, and when a
// field is over the limit the maker shows the field error instead of an
// impossible count.
//
// R20.1 and R20.2: the name, message, and sender inputs carry no native
// maxlength attribute, because maxlength counts UTF-16 code units and would
// truncate an emoji name or sender below the real code-point limit and silently
// cut a pasted message. The code-point limit is enforced only by validateCard
// and the field error, so the browser never truncates typing or pasting, and a
// value over the limit (typed or pasted whole) shows the field error with the
// real count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { countLabel, errorPlacement } from '../src/make-helpers.js';
import { codePointLength, NAME_MAX, MESSAGE_MAX } from '../src/codec.js';

const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}'; // family of four
const PARTY = '\u{1F389}'; // party popper: 1 code point, 2 UTF-16 units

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
  // Over the limit the maker shows the field error with the real count.
  const r = errorPlacement({ name, message: '', sender: '' });
  assert.equal(r.ok, false);
  assert.equal(r.field, 'name');
  assert.equal(r.message, `The name is 28 characters. The limit is ${NAME_MAX}.`);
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

test('24 party emoji in the name are valid and show "24 of 24"', () => {
  // 24 party emoji are 24 code points but 48 UTF-16 units. A native maxlength of
  // 24 would cut these at 12; with no maxlength the whole name is kept.
  const name = PARTY.repeat(NAME_MAX);
  assert.equal(codePointLength(name), NAME_MAX);
  assert.equal(name.length, NAME_MAX * 2, 'these emoji are two UTF-16 units each');
  const label = countLabel(name, NAME_MAX);
  assert.equal(label.over, false);
  assert.equal(label.text, `${NAME_MAX} of ${NAME_MAX}`);
  // The name alone is a valid card, so it is not an error placement.
  assert.equal(errorPlacement({ name, message: '', sender: '' }).ok, true);
});

test('25 party emoji in the name show the over-limit error', () => {
  const name = PARTY.repeat(NAME_MAX + 1); // 25 code points
  assert.equal(codePointLength(name), NAME_MAX + 1);
  const label = countLabel(name, NAME_MAX);
  assert.equal(label.over, true);
  assert.equal(label.text, `${NAME_MAX} of ${NAME_MAX}`);
  const r = errorPlacement({ name, message: '', sender: '' });
  assert.equal(r.ok, false);
  assert.equal(r.field, 'name');
  assert.equal(r.message, `The name is ${NAME_MAX + 1} characters. The limit is ${NAME_MAX}.`);
});

test('a pasted 120-character message is kept whole and shows the real count error', () => {
  // With no maxlength the whole 120-character paste is kept; the code-point
  // validator reports the real count, not a value truncated at 80.
  const message = 'x'.repeat(120);
  assert.equal(codePointLength(message), 120);
  const label = countLabel(message, MESSAGE_MAX);
  assert.equal(label.over, true);
  assert.equal(label.text, `${MESSAGE_MAX} of ${MESSAGE_MAX}`);
  const r = errorPlacement({ name: 'Michael', message, sender: '' });
  assert.equal(r.ok, false);
  assert.equal(r.field, 'message');
  assert.equal(r.message, `Your message is 120 characters. The limit is ${MESSAGE_MAX}.`);
});

test('the name, message, and sender inputs carry no native maxlength', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
  for (const id of ['name-input', 'message-input', 'sender-input']) {
    const tag = id === 'message-input'
      ? html.match(new RegExp(`<textarea[^>]*id="${id}"[^>]*>`))
      : html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`));
    assert.ok(tag, `the ${id} field exists`);
    assert.ok(
      !/maxlength=/i.test(tag[0]),
      `the ${id} field has no maxlength (maxlength counts UTF-16 units and would truncate emoji)`
    );
  }
});
