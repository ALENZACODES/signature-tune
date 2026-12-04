// music-box-pins.test.js
//
// R18.3: the hero music-box drum must have enough pin columns that the sideways
// pin sweep loops seamlessly with the drum full the whole time. The column
// spacing must equal the sweep distance in the stylesheet (so the period
// matches), there must be 11 columns, and no keyhole disc or stem may remain
// under the drum.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FakeDocument } from './fake-dom.js';
import { buildMusicBox } from '../src/ornament.js';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

// Collect the x coordinates of the pins inside the animated .music-box-pins
// group, grouped into columns (pins in a column share one x).
function pinColumns(svg) {
  const groups = svg.querySelectorAll('g');
  const pinGroup = groups.find((g) => /music-box-pins/.test(g.getAttribute('class') || ''));
  assert.ok(pinGroup, 'the animated pin group exists');
  const xs = new Set();
  for (const c of pinGroup.querySelectorAll('circle')) {
    xs.add(Number(c.getAttribute('cx')));
  }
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

test('the drum has 11 pin columns', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const cols = pinColumns(svg);
  assert.equal(cols.length, 11, `expected 11 pin columns, found ${cols.length}`);
});

test('the pin column spacing equals the sweep distance so the loop is seamless', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const cols = pinColumns(svg);
  const spacing = cols[1] - cols[0];
  // Every gap is the same spacing.
  for (let k = 1; k < cols.length; k++) {
    assert.ok(
      Math.abs((cols[k] - cols[k - 1]) - spacing) < 1e-9,
      'pin columns are evenly spaced'
    );
  }
  assert.equal(spacing, sweepDistancePx(), 'column spacing equals the sweep distance');
});

test('no keyhole element remains on the body under the drum', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  // The old keyhole was a gold circle at cx=160, cy=150, r=6 on the body. No
  // such keyhole circle or stem should remain.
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
