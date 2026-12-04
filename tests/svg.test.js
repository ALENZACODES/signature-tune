// svg.test.js
//
// Tests for the SVG builders (tune strip and scan code). These use DOM methods
// only, so a fake document is enough to confirm structure, palette, and the
// quiet zone, with no markup ever built from strings.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { buildTuneStrip } from '../src/tune-strip.js';
import {
  makeMatrix,
  matrixToSvg,
  scanCodeSvg,
  checkCapacity,
  QUIET_ZONE_MODULES,
  MAX_MODULE_COUNT
} from '../src/scan-code.js';
import { buildLink } from '../src/codec.js';

const NAVY = '#1A2238';
const GOLD = '#8A6D1D';
const WHITE = '#FFFFFF';

test('tune strip builds an svg with one note per code point', () => {
  const doc = new FakeDocument();
  const svg = buildTuneStrip('Kiro 🎵', { document: doc });
  assert.equal(svg.nodeName, 'svg');
  // Notes are rounded beads (rect) carrying the note-bead class.
  const beads = svg.querySelectorAll('rect').filter((r) => r.getAttribute('class') === 'note-bead');
  assert.equal(beads.length, [...'Kiro 🎵'].length);
  // Notes are navy only.
  for (const bead of beads) {
    assert.equal(bead.getAttribute('fill'), NAVY);
  }
});

test('tune strip uses only approved palette fills', () => {
  const doc = new FakeDocument();
  const svg = buildTuneStrip('Nana', { document: doc });
  const fills = new Set();
  const strokes = new Set();
  const walk = (node) => {
    const f = node.getAttribute && node.getAttribute('fill');
    const s = node.getAttribute && node.getAttribute('stroke');
    if (f) fills.add(f);
    if (s) strokes.add(s);
    for (const c of node.children) walk(c);
  };
  walk(svg);
  for (const f of fills) assert.ok([NAVY, GOLD, WHITE].includes(f), `fill ${f}`);
  for (const s of strokes) assert.ok([NAVY, GOLD, WHITE].includes(s), `stroke ${s}`);
});

test('makeMatrix returns a square matrix within version 15', () => {
  const link = buildLink({ name: 'Nana', message: 'Happy birthday', sender: 'Alex' });
  const result = makeMatrix(link);
  assert.ok(result.ok);
  assert.equal(result.matrix.length, result.moduleCount);
  for (const row of result.matrix) {
    assert.equal(row.length, result.moduleCount);
  }
  assert.ok(result.moduleCount <= MAX_MODULE_COUNT);
  assert.ok(result.version >= 1 && result.version <= 15);
});

test('scan code svg has a quiet zone and dark blue modules', () => {
  const doc = new FakeDocument();
  const link = buildLink({ name: 'Kiro', message: '', sender: '' });
  const result = scanCodeSvg(link, { document: doc, moduleSize: 4 });
  assert.ok(result.ok);
  const svg = result.svg;
  // Size accounts for the quiet zone on both sides.
  const expected = (result.moduleCount + QUIET_ZONE_MODULES * 2) * 4;
  assert.equal(svg.getAttribute('width'), String(expected));
  assert.equal(svg.getAttribute('height'), String(expected));

  const rects = svg.querySelectorAll('rect');
  // First rect is the white surface.
  assert.equal(rects[0].getAttribute('fill'), WHITE);
  // Dark module rects are navy and all sit inside the quiet-zone offset.
  const offset = QUIET_ZONE_MODULES * 4;
  for (let i = 1; i < rects.length; i++) {
    assert.equal(rects[i].getAttribute('fill'), NAVY);
    assert.ok(Number(rects[i].getAttribute('x')) >= offset);
    assert.ok(Number(rects[i].getAttribute('y')) >= offset);
  }
});

test('capacity check succeeds for a typical card', () => {
  const link = buildLink({ name: 'Nana', message: 'Happy birthday!', sender: 'Alex' });
  const cap = checkCapacity(link);
  assert.ok(cap.ok);
  assert.ok(cap.version <= 15);
});

test('matrixToSvg requires a document', () => {
  assert.throws(() => matrixToSvg([[true]], {}), /requires a DOM document/);
});
