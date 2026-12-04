// codec.test.js
//
// Unit tests for card validation, link packing, and defensive unpacking.
// All greeting data here is fictional.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCard,
  packFragment,
  unpackFragment,
  buildLink,
  linkByteLength,
  fitsUrlBudget,
  codePointLength,
  CANONICAL_BASE,
  FRAGMENT_PREFIX,
  NAME_MAX,
  MESSAGE_MAX,
  SENDER_MAX,
  MAX_URL_BYTES
} from '../src/codec.js';

test('codePointLength counts code points not UTF-16 units', () => {
  assert.equal(codePointLength('abc'), 3);
  assert.equal(codePointLength('🎵🎶'), 2);
  assert.equal(codePointLength('e\u0301'), 2); // e + combining acute
});

test('valid card accepted and preserved exactly', () => {
  const r = validateCard('  Nana  ', 'Happy birthday!', 'Alex');
  assert.ok(r.ok);
  assert.equal(r.card.name, '  Nana  '); // not trimmed
  assert.equal(r.card.message, 'Happy birthday!');
  assert.equal(r.card.sender, 'Alex');
});

test('message and sender are optional', () => {
  const r = validateCard('Nana');
  assert.ok(r.ok);
  assert.equal(r.card.message, '');
  assert.equal(r.card.sender, '');
});

test('blank name rejected (empty)', () => {
  assert.equal(validateCard('').ok, false);
});

test('blank name rejected (whitespace only)', () => {
  assert.equal(validateCard('   ').ok, false);
});

test('name over 24 code points rejected', () => {
  assert.equal(validateCard('a'.repeat(NAME_MAX + 1)).ok, false);
  assert.equal(validateCard('a'.repeat(NAME_MAX)).ok, true);
});

test('message over 80 code points rejected', () => {
  assert.equal(validateCard('Nana', 'm'.repeat(MESSAGE_MAX + 1)).ok, false);
  assert.equal(validateCard('Nana', 'm'.repeat(MESSAGE_MAX)).ok, true);
});

test('sender over 24 code points rejected', () => {
  assert.equal(validateCard('Nana', '', 's'.repeat(SENDER_MAX + 1)).ok, false);
  assert.equal(validateCard('Nana', '', 's'.repeat(SENDER_MAX)).ok, true);
});

test('line breaks rejected', () => {
  assert.equal(validateCard('Na\nna').ok, false);
  assert.equal(validateCard('Nana', 'line\rbreak').ok, false);
});

test('control characters rejected', () => {
  assert.equal(validateCard('Na\u0000na').ok, false);
  assert.equal(validateCard('Nana', 'tab\there').ok, false);
  assert.equal(validateCard('Nana', '', '\u0007bell').ok, false);
});

test('lone surrogate rejected', () => {
  // A lone high surrogate.
  assert.equal(validateCard('Na\uD800na').ok, false);
});

test('accents, scripts, and emoji accepted', () => {
  assert.ok(validateCard('José').ok);
  assert.ok(validateCard('中文').ok);
  assert.ok(validateCard('مرحبا').ok);
  assert.ok(validateCard('Nana 🎵').ok);
});

test('non-string input rejected without throwing', () => {
  assert.equal(validateCard(42).ok, false);
  assert.equal(validateCard('Nana', {}).ok, false);
});

test('pack then unpack round trips exactly', () => {
  const card = { name: '  Nana  ', message: 'Happy birthday! 🎵', sender: 'Alex' };
  const frag = packFragment(card);
  assert.ok(frag.startsWith(FRAGMENT_PREFIX));
  const r = unpackFragment(frag);
  assert.ok(r.ok);
  assert.deepEqual(r.card, card);
});

test('unpack accepts a full URL', () => {
  const card = { name: 'Kiro', message: 'Hello', sender: '' };
  const link = buildLink(card);
  assert.ok(link.startsWith(CANONICAL_BASE));
  const r = unpackFragment(link);
  assert.ok(r.ok);
  assert.deepEqual(r.card, card);
});

test('canonical URL is ASCII with expected base', () => {
  const link = buildLink({ name: 'Nana', message: '', sender: '' });
  assert.ok(/^[\x00-\x7F]*$/.test(link));
  assert.ok(link.startsWith('https://alenza.dev/signature-tune/#v1.'));
});

test('linkByteLength and fitsUrlBudget', () => {
  const small = { name: 'Nana', message: '', sender: '' };
  assert.ok(linkByteLength(small) < MAX_URL_BYTES);
  assert.ok(fitsUrlBudget(small));
});

test('unpack rejects unsupported version', () => {
  assert.equal(unpackFragment('#v2.AAAA').ok, false);
  assert.equal(unpackFragment('#v0.AAAA').ok, false);
});

test('unpack rejects garbage, markup, and non-strings', () => {
  assert.equal(unpackFragment('not a fragment').ok, false);
  assert.equal(unpackFragment('#v1.<script>').ok, false);
  assert.equal(unpackFragment('').ok, false);
  assert.equal(unpackFragment(null).ok, false);
  assert.equal(unpackFragment(undefined).ok, false);
  assert.equal(unpackFragment(123).ok, false);
});

test('unpack rejects invalid base64url characters', () => {
  assert.equal(unpackFragment('#v1.****').ok, false);
  assert.equal(unpackFragment('#v1.a b c').ok, false);
});

test('unpack rejects oversized payload', () => {
  assert.equal(unpackFragment('#v1.' + 'A'.repeat(1000)).ok, false);
});

test('unpack rejects wrong JSON shapes', () => {
  const b64 = (s) => Buffer.from(s, 'utf8').toString('base64url');
  assert.equal(unpackFragment('#v1.' + b64('not json')).ok, false);
  assert.equal(unpackFragment('#v1.' + b64('[1,2,3]')).ok, false);
  assert.equal(unpackFragment('#v1.' + b64('["a","b"]')).ok, false);
  assert.equal(unpackFragment('#v1.' + b64('["a","b","c","d"]')).ok, false);
  assert.equal(unpackFragment('#v1.' + b64('{"a":1}')).ok, false);
});

test('unpack re-rejects a payload whose decoded card is invalid', () => {
  const b64 = (s) => Buffer.from(s, 'utf8').toString('base64url');
  // Blank name encoded in a well-formed payload.
  assert.equal(unpackFragment('#v1.' + b64('["   ","hi","me"]')).ok, false);
  // A line break smuggled into the message.
  assert.equal(unpackFragment('#v1.' + b64('["Nana","hi\\nthere","me"]')).ok, false);
});

test('error results never carry technical detail', () => {
  const r = unpackFragment('#v1.****');
  assert.equal(r.ok, false);
  assert.equal(typeof r.reason, 'string');
  assert.ok(!/error|exception|stack|undefined|base64|json/i.test(r.reason));
});

test('maximum-length card within budget round trips', () => {
  const card = {
    name: 'N'.repeat(NAME_MAX),
    message: 'm'.repeat(MESSAGE_MAX),
    sender: 's'.repeat(SENDER_MAX)
  };
  assert.ok(validateCard(card.name, card.message, card.sender).ok);
  const r = unpackFragment(packFragment(card));
  assert.ok(r.ok);
  assert.deepEqual(r.card, card);
});
