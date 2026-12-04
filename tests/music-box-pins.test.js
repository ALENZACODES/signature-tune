// music-box-pins.test.js
//
// R18.3 and R19.1: the hero music-box drum must have enough pin columns that
// the sideways pin sweep loops seamlessly with the drum full the whole time.
//
// The pins alternate a small vertical stagger, so the pin pattern repeats every
// two columns, not every one. The sweep distance in the stylesheet must equal
// that full two-column period, the drum must carry 13 columns so it stays full
// through the sweep, and at the end of one sweep step every pin must land
// exactly where a pin sat at the start (so the loop boundary matches frame for
// frame). No keyhole disc or stem may remain under the drum.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FakeDocument } from './fake-dom.js';
import { buildMusicBox } from '../src/ornament.js';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

// Collect the (x, y) of every pin inside the animated .music-box-pins group.
function pinPoints(svg) {
  const groups = svg.querySelectorAll('g');
  const pinGroup = groups.find((g) => /music-box-pins/.test(g.getAttribute('class') || ''));
  assert.ok(pinGroup, 'the animated pin group exists');
  const pts = [];
  for (const c of pinGroup.querySelectorAll('circle')) {
    pts.push([Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]);
  }
  return pts;
}

// The distinct x coordinates of the pins, sorted, one per column.
function pinColumns(svg) {
  const xs = new Set(pinPoints(svg).map((p) => p[0]));
  return [...xs].sort((a, b) => a - b);
}

// The pin-sweep keyframe end translate distance, in px (absolute value).
function sweepDistancePx() {
  const start = css.indexOf('@keyframes pin-sweep');
  assert.ok(start >= 0, 'pin-sweep keyframe exists');
  const open = css.indexOf('{', start);
  let depth = 0, i = open, end = open;
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') { depth--; if (depth === 0) { end = i; break; } }
  }
  const body = css.slice(open + 1, end);
  const m = body.match(/to\s*\{[^}]*translateX\(\s*(-?\d+(?:\.\d+)?)px\s*\)/);
  assert.ok(m, 'the pin-sweep keyframe translates by a px distance');
  return Math.abs(Number(m[1]));
}

test('the drum has 13 pin columns', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const cols = pinColumns(svg);
  assert.equal(cols.length, 13, `expected 13 pin columns, found ${cols.length}`);
});

test('the pin columns are evenly spaced', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const cols = pinColumns(svg);
  const spacing = cols[1] - cols[0];
  for (let k = 1; k < cols.length; k++) {
    assert.ok(
      Math.abs((cols[k] - cols[k - 1]) - spacing) < 1e-9,
      'pin columns are evenly spaced'
    );
  }
});

test('the sweep distance equals the full pattern period (two columns, including the stagger)', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const cols = pinColumns(svg);
  const columnSpacing = cols[1] - cols[0];
  const sweep = sweepDistancePx();
  // The vertical stagger repeats every two columns, so the pattern period is
  // two column spacings; the sweep must move that whole period.
  assert.equal(sweep, columnSpacing * 2, 'sweep distance equals two column spacings');
});

test('at the loop boundary every pin lands exactly where a pin sat at the start', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const start = pinPoints(svg);
  const sweep = sweepDistancePx();
  // The animation translates X by -sweep over the loop. At the end frame a pin
  // at the start position (x, y) has moved to (x - sweep, y). The loop is
  // seamless only if, for every start pin, there is a start pin at its moved
  // position (so the end frame is pixel-identical to the start frame within the
  // drum). Build a set of the start positions and check each moved pin.
  const key = (x, y) => `${x.toFixed(6)},${y.toFixed(6)}`;
  const startSet = new Set(start.map(([x, y]) => key(x, y)));
  // A pin whose moved x still falls on the drum must coincide with a start pin.
  // Count how many pins coincide; with a full two-period sweep every column
  // except the leftmost period maps onto an existing column at the same y.
  let matched = 0;
  for (const [x, y] of start) {
    const movedX = x - sweep;
    if (startSet.has(key(movedX, y))) matched += 1;
  }
  // Each row has 13 columns; shifting by two columns leaves 11 columns of the
  // 13 landing on an existing start column at the same y (5 rows -> 55 pins).
  assert.ok(matched >= 55, `expected at least 55 coincident pins, found ${matched}`);
});

test('no keyhole element remains on the body under the drum', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const keyholeCircle = svg.querySelectorAll('circle').find((c) => {
    const cx = Number(c.getAttribute('cx'));
    const cy = Number(c.getAttribute('cy'));
    const r = Number(c.getAttribute('r'));
    return cx === 160 && cy === 150 && r <= 7;
  });
  assert.equal(keyholeCircle, undefined, 'the keyhole disc must be removed');
  const keyholeRect = svg.querySelectorAll('rect').find((rct) => {
    const w = Number(rct.getAttribute('width'));
    const h = Number(rct.getAttribute('height'));
    const x = Number(rct.getAttribute('x'));
    const y = Number(rct.getAttribute('y'));
    return w <= 6 && h >= 10 && x > 150 && x < 170 && y >= 148;
  });
  assert.equal(keyholeRect, undefined, 'no keyhole stem rect remains');
});
