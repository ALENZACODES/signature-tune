// svg.test.js
//
// Tests for the SVG builders (tune strip and scan code). These use DOM methods
// only, so a fake document is enough to confirm structure, palette, and the
// quiet zone, with no markup ever built from strings.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { buildTuneStrip } from '../src/tune-strip.js';
import { buildCard, cardLayout, FLOURISH_REGIONS, CARD_W, CARD_FLOURISH_SCALE } from '../src/card.js';
import { cornerScrollPoints } from '../src/ornament.js';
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

// Parse an SVG transform string of the form "translate(x, y) rotate(r) scale(s)"
// in the order written. Returns the translate, rotate (degrees), and scale, with
// scale defaulting to 1 when absent.
function parseTransform(t) {
  const trans = /translate\(\s*(-?\d+(?:\.\d+)?)\s*,?\s*(-?\d+(?:\.\d+)?)\s*\)/.exec(t);
  const rot = /rotate\(\s*(-?\d+(?:\.\d+)?)/.exec(t);
  const scale = /scale\(\s*(-?\d+(?:\.\d+)?)/.exec(t);
  return {
    tx: trans ? Number(trans[1]) : 0,
    ty: trans ? Number(trans[2]) : 0,
    rot: rot ? Number(rot[1]) : 0,
    scale: scale ? Number(scale[1]) : 1,
    hasScale: !!scale
  };
}

// Find the four corner flourish groups in a built card SVG. Each is a <g> whose
// transform carries a rotate (the crest group has a scale but no rotate) and
// that contains the burgundy jewel circle.
function findFlourishGroups(svg) {
  const groups = svg.querySelectorAll('g');
  return groups.filter((g) => {
    const t = g.getAttribute('transform') || '';
    if (!/rotate\(/.test(t)) return false;
    return g.children.some((c) => c.nodeName === 'circle' && c.getAttribute('fill') === '#6E1423');
  });
}

// Apply a parsed transform (translate then rotate then scale, matching the
// written order) to a local point, yielding a card-space point.
function applyTransform(tf, [x, y]) {
  const sx = x * tf.scale;
  const sy = y * tf.scale;
  const rad = (tf.rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [tf.tx + (sx * cos - sy * sin), tf.ty + (sx * sin + sy * cos)];
}

test('flourish keep-out boxes from the built SVG transform clear every card element', () => {
  const MM = 1;
  const card = {
    name: 'Michael Smith',
    message: 'I love you Michael Smith, you are my all',
    sender: 'Sarah'
  };
  const doc = new FakeDocument();
  const built = buildCard(card, { document: doc });
  assert.ok(built.ok, 'demo card builds');

  const groups = findFlourishGroups(built.svg);
  assert.equal(groups.length, 4, 'four corner flourish groups are present in the built SVG');

  const localPoints = cornerScrollPoints();
  const { boxes } = built.layout;

  for (let i = 0; i < groups.length; i++) {
    const tf = parseTransform(groups[i].getAttribute('transform'));
    // The scale written on the element must match the card builder's scale.
    assert.ok(tf.hasScale, `flourish ${i} carries a scale in its transform`);
    assert.equal(tf.scale, CARD_FLOURISH_SCALE, `flourish ${i} is drawn at the card's flourish scale`);

    // Rendered extent, point by point through the real transform.
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const p of localPoints) {
      const [X, Y] = applyTransform(tf, p);
      if (X < x1) x1 = X;
      if (Y < y1) y1 = Y;
      if (X > x2) x2 = X;
      if (Y > y2) y2 = Y;
    }
    const region = { x1, y1, x2, y2 };

    for (const box of boxes) {
      assert.ok(
        !withinClearance(box, region, MM),
        `${box.label} (${box.kind}) comes within ${MM} mm of the rendered flourish ${i}`
      );
    }
  }
});

