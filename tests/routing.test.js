// routing.test.js
//
// R7.1 / R15.5: an unsupported version or any malformed card hash must route to
// the damaged-card screen, not the card maker. A plain page anchor still routes
// to the maker. These test the pure routeFor() and isVersionedHash() helpers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routeFor, isVersionedHash, packFragment } from '../src/codec.js';

const validFragment = packFragment({ name: 'Nana', message: 'Hi', sender: 'Alex' });

test('a valid v1 card fragment routes to the player', () => {
  assert.equal(routeFor(validFragment), 'play');
});

test('an unsupported version hash routes to the damaged-card screen', () => {
  assert.equal(routeFor('#v2.WyJhIiwiIiwiIl0'), 'damaged');
  assert.equal(routeFor('#v10.whatever'), 'damaged');
  assert.equal(routeFor('#v0.'), 'damaged');
});

test('a malformed v1 card hash routes to the damaged-card screen', () => {
  assert.equal(routeFor('#v1.not-valid-base64-$$$'), 'damaged');
  assert.equal(routeFor('#v1.'), 'damaged');
});

test('an empty hash or a plain page anchor routes to the maker', () => {
  assert.equal(routeFor(''), 'make');
  assert.equal(routeFor('#'), 'make');
  assert.equal(routeFor('#main'), 'make');
  assert.equal(routeFor('#section-2'), 'make');
  assert.equal(routeFor(null), 'make');
});

test('isVersionedHash detects any version marker but not page anchors', () => {
  assert.equal(isVersionedHash('#v1.abc'), true);
  assert.equal(isVersionedHash('#v2.abc'), true);
  assert.equal(isVersionedHash('v12.abc'), true);
  assert.equal(isVersionedHash('#main'), false);
  assert.equal(isVersionedHash('#version'), false);
  assert.equal(isVersionedHash(''), false);
});
