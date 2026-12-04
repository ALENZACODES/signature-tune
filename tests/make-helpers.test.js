// make-helpers.test.js
//
// Unit tests for the Make-screen helpers: the honest preview-message selection
// (item 7), the clipboard fallback decision (item 3), and the router card
// fragment guard (item 5). These are pure functions tested without a browser.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewState, copyResult } from '../src/make-helpers.js';
import { isCardFragment, NAME_MAX, MESSAGE_MAX, SENDER_MAX } from '../src/codec.js';

// ---------- preview message selection (item 7) ----------

test('empty name shows the enter-a-name prompt', () => {
  const state = previewState({ name: '', message: '', sender: '' });
  assert.equal(state.kind, 'empty');
  assert.equal(state.message, 'Enter a name to see your card.');
});

test('whitespace-only name is treated as empty', () => {
  const state = previewState({ name: '   ', message: '', sender: '' });
  assert.equal(state.kind, 'empty');
});

test('a valid card yields a printable card state, not the empty prompt', () => {
  const state = previewState({ name: 'Nana', message: 'Hello', sender: 'Priya' });
  assert.equal(state.kind, 'card');
  assert.deepEqual(state.card, { name: 'Nana', message: 'Hello', sender: 'Priya' });
});

test('an over-long message reports the real count and limit, name present', () => {
  const longMessage = 'a'.repeat(MESSAGE_MAX + 132); // 412 when MESSAGE_MAX is 80
  const state = previewState({ name: 'Michael', message: longMessage, sender: '' });
  assert.equal(state.kind, 'problem');
  assert.equal(state.field, 'message');
  assert.equal(
    state.message,
    `Your message is ${MESSAGE_MAX + 132} characters. The limit is ${MESSAGE_MAX}.`
  );
  // It never falls back to the empty-name prompt when a name is present.
  assert.notEqual(state.message, 'Enter a name to see your card.');
});

test('the item 7 example wording is produced for a 412-character message', () => {
  // The task's worked example: "Your message is 412 characters. The limit is 280."
  // uses the real limit, which in this project is 80. Verify the format with the
  // real limit and a 412-character message.
  const state = previewState({ name: 'Michael', message: 'x'.repeat(412), sender: '' });
  assert.equal(state.message, `Your message is 412 characters. The limit is ${MESSAGE_MAX}.`);
});

test('an over-long name reports its real count and limit', () => {
  const state = previewState({ name: 'N'.repeat(NAME_MAX + 5), message: '', sender: '' });
  assert.equal(state.kind, 'problem');
  assert.equal(state.field, 'name');
  assert.equal(state.message, `The name is ${NAME_MAX + 5} characters. The limit is ${NAME_MAX}.`);
});

test('an over-long sender reports its real count and limit', () => {
  const state = previewState({ name: 'Nana', message: '', sender: 'S'.repeat(SENDER_MAX + 3) });
  assert.equal(state.kind, 'problem');
  assert.equal(state.field, 'sender');
  assert.equal(state.message, `The sender is ${SENDER_MAX + 3} characters. The limit is ${SENDER_MAX}.`);
});

// ---------- clipboard fallback (item 3) ----------

test('a successful copy confirms and shows no fallback', () => {
  const r = copyResult(true);
  assert.equal(r.showFallback, false);
  assert.equal(r.status, 'Link copied.');
});

test('a failed copy shows the on-screen fallback and never points at an off-screen address', () => {
  const r = copyResult(false);
  assert.equal(r.showFallback, true);
  // The old "copy from the address bar" wording is gone.
  assert.ok(!/address bar/i.test(r.status));
});

// ---------- router card fragment guard (item 5) ----------

test('a v1 card fragment is recognised as a card fragment', () => {
  assert.equal(isCardFragment('#v1.WyJhIiwiIiwiIl0'), true);
  assert.equal(isCardFragment('v1.WyJhIiwiIiwiIl0'), true);
});

test('a page anchor like #main is not a card fragment', () => {
  assert.equal(isCardFragment('#main'), false);
  assert.equal(isCardFragment('#section'), false);
});

test('an empty or non-string hash is not a card fragment', () => {
  assert.equal(isCardFragment(''), false);
  assert.equal(isCardFragment('#'), false);
  assert.equal(isCardFragment(null), false);
  assert.equal(isCardFragment(undefined), false);
});

test('an unsupported version marker is not treated as a v1 card fragment', () => {
  assert.equal(isCardFragment('#v2.whatever'), false);
});
