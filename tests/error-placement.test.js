// error-placement.test.js
//
// The oversized-message error (and the name and sender errors) must be shown
// exactly once: under the field that has the problem, as the only role=alert
// region, with a neutral line in the card preview. These tests use the pure
// errorPlacement() helper and a small fake-DOM simulation of how app.js renders
// it, asserting the real wording appears in exactly one place.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorPlacement } from '../src/make-helpers.js';
import { MESSAGE_MAX, NAME_MAX, SENDER_MAX } from '../src/codec.js';
import { FakeDocument } from './fake-dom.js';

// ---------- the pure helper ----------

test('a valid card has no error to place', () => {
  const r = errorPlacement({ name: 'Nana', message: 'Hello', sender: 'Priya' });
  assert.equal(r.ok, true);
});

test('an empty name is not an error placement (the empty prompt handles it)', () => {
  const r = errorPlacement({ name: '', message: '', sender: '' });
  assert.equal(r.ok, true);
});

test('an over-long message places the exact wording under the message field', () => {
  const r = errorPlacement({ name: 'Michael', message: 'x'.repeat(120), sender: '' });
  assert.equal(r.ok, false);
  assert.equal(r.field, 'message');
  assert.equal(r.message, `Your message is 120 characters. The limit is ${MESSAGE_MAX}.`);
  // The preview line is neutral and never repeats the error text.
  assert.equal(r.preview, 'Fix the highlighted field to see your card.');
  assert.notEqual(r.preview, r.message);
});

test('an over-long name places under the name field', () => {
  const r = errorPlacement({ name: 'N'.repeat(NAME_MAX + 2), message: '', sender: '' });
  assert.equal(r.field, 'name');
  assert.equal(r.message, `The name is ${NAME_MAX + 2} characters. The limit is ${NAME_MAX}.`);
});

test('an over-long sender places under the sender field', () => {
  const r = errorPlacement({ name: 'Nana', message: '', sender: 'S'.repeat(SENDER_MAX + 1) });
  assert.equal(r.field, 'sender');
  assert.equal(r.message, `The sender is ${SENDER_MAX + 1} characters. The limit is ${SENDER_MAX}.`);
});

// ---------- fake-DOM simulation of app.js rendering ----------
//
// Mirrors renderFieldError() in app.js: it writes the field wording to exactly
// one per-field error element, sets aria-invalid on that field, and puts the
// neutral line in the preview. This simulation lets a test count how many
// visible places show the real error text.

function makeMakeDom() {
  const doc = new FakeDocument();
  const ids = [
    'name-error', 'message-error', 'sender-error',
    'name-input', 'message-input', 'sender-input',
    'card-preview-host'
  ];
  for (const id of ids) {
    const node = doc.createElement(id.endsWith('-input') ? 'input' : 'p');
    node.hidden = true;
    doc.register(id, node);
  }
  return doc;
}

function renderFieldError(doc, placement) {
  const fields = ['name', 'message', 'sender'];
  // Clear all field errors and aria-invalid.
  for (const f of fields) {
    const errEl = doc.getElementById(`${f}-error`);
    errEl.textContent = '';
    errEl.hidden = true;
    doc.getElementById(`${f}-input`).removeAttribute('aria-invalid');
  }
  const preview = doc.getElementById('card-preview-host');
  preview.textContent = '';

  if (placement.ok) {
    preview.textContent = 'Enter a name to see your card.';
    return;
  }
  // Show the one error under its field (a general problem falls to the message
  // field as the single place).
  const key = placement.field || 'message';
  const errEl = doc.getElementById(`${key}-error`);
  errEl.textContent = placement.message;
  errEl.hidden = false;
  doc.getElementById(`${key}-input`).setAttribute('aria-invalid', 'true');
  preview.textContent = placement.preview;
}

test('the oversized-message error appears in exactly one place', () => {
  const doc = makeMakeDom();
  const fields = { name: 'Michael', message: 'x'.repeat(120), sender: '' };
  const placement = errorPlacement(fields);
  renderFieldError(doc, placement);

  const wording = `Your message is 120 characters. The limit is ${MESSAGE_MAX}.`;
  const places = ['name-error', 'message-error', 'sender-error', 'card-preview-host']
    .map((id) => doc.getElementById(id).textContent)
    .filter((t) => t === wording);
  assert.equal(places.length, 1, 'the exact error wording appears exactly once');

  // It is under the message field, and only that field is marked invalid.
  assert.equal(doc.getElementById('message-error').textContent, wording);
  assert.equal(doc.getElementById('message-error').hidden, false);
  assert.equal(doc.getElementById('message-input').getAttribute('aria-invalid'), 'true');
  assert.equal(doc.getElementById('name-input').getAttribute('aria-invalid'), null);
  assert.equal(doc.getElementById('sender-input').getAttribute('aria-invalid'), null);

  // The preview shows the neutral line, not the error.
  assert.equal(
    doc.getElementById('card-preview-host').textContent,
    'Fix the highlighted field to see your card.'
  );
});

test('clearing the problem removes the alert and the invalid mark', () => {
  const doc = makeMakeDom();
  renderFieldError(doc, errorPlacement({ name: 'Michael', message: 'x'.repeat(120), sender: '' }));
  // Now fix it.
  renderFieldError(doc, errorPlacement({ name: 'Michael', message: 'Hi', sender: '' }));
  for (const f of ['name', 'message', 'sender']) {
    assert.equal(doc.getElementById(`${f}-error`).hidden, true);
    assert.equal(doc.getElementById(`${f}-input`).getAttribute('aria-invalid'), null);
  }
});

// ---------- control-character field attribution (Part B item 6) ----------
//
// A control character (for example a tab, U+0009) must be reported against the
// field it is in, so the app marks only that field aria-invalid, not always the
// message field.

test('a control character in the name marks only the name field', () => {
  const doc = makeMakeDom();
  const placement = errorPlacement({ name: 'Ann\tie', message: 'Hi', sender: 'Sam' });
  assert.equal(placement.ok, false);
  assert.equal(placement.field, 'name', 'the control-character error is attributed to the name');
  renderFieldError(doc, placement);
  assert.equal(doc.getElementById('name-input').getAttribute('aria-invalid'), 'true');
  assert.equal(doc.getElementById('message-input').getAttribute('aria-invalid'), null);
  assert.equal(doc.getElementById('sender-input').getAttribute('aria-invalid'), null);
  assert.equal(doc.getElementById('name-error').hidden, false);
  assert.equal(doc.getElementById('message-error').hidden, true);
});

test('a control character in the sender marks only the sender field', () => {
  const doc = makeMakeDom();
  const placement = errorPlacement({ name: 'Ann', message: 'Hi', sender: 'Sa\tm' });
  assert.equal(placement.ok, false);
  assert.equal(placement.field, 'sender', 'the control-character error is attributed to the sender');
  renderFieldError(doc, placement);
  assert.equal(doc.getElementById('sender-input').getAttribute('aria-invalid'), 'true');
  assert.equal(doc.getElementById('name-input').getAttribute('aria-invalid'), null);
  assert.equal(doc.getElementById('message-input').getAttribute('aria-invalid'), null);
  assert.equal(doc.getElementById('sender-error').hidden, false);
});

test('a control character in the message marks only the message field', () => {
  const doc = makeMakeDom();
  const placement = errorPlacement({ name: 'Ann', message: 'Hel\tlo', sender: 'Sam' });
  assert.equal(placement.ok, false);
  assert.equal(placement.field, 'message');
  renderFieldError(doc, placement);
  assert.equal(doc.getElementById('message-input').getAttribute('aria-invalid'), 'true');
  assert.equal(doc.getElementById('name-input').getAttribute('aria-invalid'), null);
  assert.equal(doc.getElementById('sender-input').getAttribute('aria-invalid'), null);
});

// ---------- counter and budget agreement (R15.10) ----------

test('a message at the code-point limit that still fails the URL budget states the reason in plain words', () => {
  // 80 emoji count as 80 code points ("80 of 80"), within MESSAGE_MAX, but
  // exceed the URL byte budget. The single message-field error must explain the
  // budget reason in plain words rather than contradict the counter silently.
  const message = '\u{1F600}'.repeat(MESSAGE_MAX); // 80 emoji
  assert.equal([...message].length, MESSAGE_MAX, 'the counter would read 80 of 80');
  const placement = errorPlacement({ name: 'Ann', message, sender: '' });
  assert.equal(placement.ok, false);
  assert.equal(placement.field, 'message');
  // The approved capacity warning is the plain-words budget reason.
  assert.equal(placement.message, 'This message is a little too long for the card. Try shortening it.');
});
