// svg.test.js
//
// Tests for the SVG builders (tune strip and scan code). These use DOM methods
// only, so a fake document is enough to confirm structure, palette, and the
// quiet zone, with no markup ever built from strings.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { buildTuneStrip } from '../src/tune-strip.js';
import { buildCard, cardLayout, FLOURISH_REGIONS, CARD_W } from '../src/card.js';
import {
  makeMatrix,
  matrixToSvg,
  scanCodeSvg,
  checkCapacity,
  QUIET_ZONE_MODULES,
  MAX_MODULE_COUNT
} from '../src/scan-code.js';
import { buildLink, NAME_MAX, SENDER_MAX } from '../src/codec.js';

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

// Two axis-aligned boxes overlap when they intersect after shrinking one by the
// clearance margin. Returns true when box A comes within `clearance` of box B.
function withinClearance(a, b, clearance) {
  return (
    a.x1 < b.x2 + clearance &&
    a.x2 > b.x1 - clearance &&
    a.y1 < b.y2 + clearance &&
    a.y2 > b.y1 - clearance
  );
}

test('card elements keep 1 mm clearance from every corner flourish', () => {
  const MM = 1; // required clearance in card units (1 unit = 1 mm)
  // Exercise the demo card and a longest-case card built at the true field
  // maximums (NAME_MAX and SENDER_MAX) so the bottom-left sender line and the
  // long name are tested at their widest. The message stays short so the whole
  // card still fits the URL budget.
  const maxName = 'Alexander' + 'x'.repeat(NAME_MAX - 'Alexander'.length);
  const maxSender = 'Priyanka ' + 'y'.repeat(SENDER_MAX - 'Priyanka '.length);
  const cards = [
    { name: 'Michael Smith', message: 'I love you Michael Smith, you are my all', sender: 'Sarah' },
    { name: maxName, message: 'Happy birthday today', sender: maxSender },
    { name: 'Nana', message: 'Happy birthday.', sender: 'Alex' }
  ];
  for (const card of cards) {
    const doc = new FakeDocument();
    const layout = cardLayout(card, { document: doc });
    assert.ok(layout, `card builds for ${card.name}`);
    const { boxes, flourishRegions } = layout;
    assert.ok(boxes.length >= 5, 'card records its real bounding boxes');
    for (const box of boxes) {
      for (let i = 0; i < flourishRegions.length; i++) {
        const region = flourishRegions[i];
        assert.ok(
          !withinClearance(box, region, MM),
          `${box.label} (${box.kind}) comes within ${MM} mm of flourish ${i} for "${card.name}"`
        );
      }
    }
  }
});

test('card text boxes do not overlap the scan box', () => {
  // The name and other left-column text must not run under the scan block.
  const doc = new FakeDocument();
  const layout = cardLayout(
    { name: 'Wolfeschlegelstein', message: 'Hello there friend', sender: 'Alexandra Smithson' },
    { document: doc }
  );
  assert.ok(layout);
  const scan = layout.boxes.find((b) => b.kind === 'scan');
  for (const box of layout.boxes.filter((b) => b.kind === 'text' && b.label !== 'caption')) {
    assert.ok(
      !withinClearance(box, scan, 0),
      `${box.label} overlaps the scan box`
    );
  }
});

test('card caption fits inside the card width', () => {
  const doc = new FakeDocument();
  const result = buildCard(
    { name: 'Michael Smith', message: 'I love you', sender: 'Sarah' },
    { document: doc }
  );
  assert.ok(result.ok);
  const caption = result.layout.anchors.find((a) => a.label === 'caption');
  assert.ok(caption, 'the card records a caption anchor');
  assert.equal(caption.anchor, 'middle');
  const left = caption.x - caption.halfWidth;
  const right = caption.x + caption.halfWidth;
  assert.ok(left >= 0, 'caption left edge stays on the card');
  assert.ok(right <= CARD_W, 'caption right edge stays within the card width');
});
