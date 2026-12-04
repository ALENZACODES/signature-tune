// measured-fit.test.js
//
// R13.12/R13.13/R13.14: the card fits the name and the sender to the 78 mm name
// column using the REAL drawn width of the font, not a per-character guess. In
// the browser the width comes from getComputedTextLength(); in a test we inject
// a measurer (options.measureText) that returns the real measured fixture width
// scaled to the font size. These tests use the widths measured from the actual
// Cormorant Garamond 600 subset (tests/fixtures/real-text-widths.json, produced
// by scripts/measure-widths.mjs in headless Chrome), so they catch a font that
// draws wider than the code assumes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FakeDocument } from './fake-dom.js';
import { buildCard, estimateTextWidth, charAdvanceFactor, SERIF_ADVANCE } from '../src/card.js';

const fixture = JSON.parse(
  readFileSync(fileURLToPath(new URL('./fixtures/real-text-widths.json', import.meta.url)), 'utf8')
);
const WIDTH100 = fixture.widthPer100px;
const STRINGS = fixture.strings;

// The name column is 78 mm, starting at x = 18 mm (LEFT_X). The scan block
// starts at 106 mm; the column ends at 96 mm. These mirror card.js constants.
const LEFT_X = 18;
const NAME_COL = 78; // (CARD_W - 54) - LEFT_X
const MIN_NAME_FONT = 4;

// A measurer backed by the real fixture widths. Returns the drawn width (in mm
// user units) of `text` at `fontSize`, from the measured width per 100 px.
// It knows the exact fixture strings; "From X" sender lines are measured by the
// matching "From Sarah" fixture scaled by character count as a safe proxy only
// when the exact string is a fixture, otherwise it falls back to a wide
// per-code-point width so the test never under-measures.
function fixtureMeasurer(widthMap) {
  // Map each known fixture string to its width-per-100.
  const byText = {};
  for (const [key, str] of Object.entries(STRINGS)) {
    byText[str] = widthMap[key];
  }
  return (text, fontSize) => {
    const per100 = byText[text];
    if (per100 !== undefined) return (per100 / 100) * fontSize;
    // Unknown string: measure from its known-fixture building blocks where we
    // can, else a generous 1.0 em per code point so we never under-measure.
    let per = 0;
    for (const _ch of text) per += 1.0;
    return per * fontSize;
  };
}

// Find the drawn <text> element whose content starts with `startsWith`.
function findText(svg, startsWith) {
  return svg.querySelectorAll('text').find((t) => {
    const content = t.children.map((c) => c.textContent).join('');
    return content.startsWith(startsWith);
  });
}

function nameRightEdge(nameText, measurer) {
  const x = Number(nameText.getAttribute('x'));
  const fs = Number(nameText.getAttribute('font-size'));
  const content = nameText.children.map((c) => c.textContent).join('');
  const tl = nameText.getAttribute('textLength');
  const width = tl !== null ? Number(tl) : measurer(content, fs);
  return { x, fs, width, right: x + width, textLength: tl };
}

// --- Every fixture name fits the 78 mm column at its real measured width ---

const NAME_FIXTURE_KEYS = [
  'ten-O', 'twentyfour-W', 'GRANDMOTHER', 'MOHAMMED', 'Michael Smith',
  'katakana', 'cjk', 'twelve-star', 'twelve-watch', 'twelve-play', 'twelve-grin'
];

for (const key of NAME_FIXTURE_KEYS) {
  test(`name "${key}" fits the 78 mm column at its real measured width`, () => {
    const name = STRINGS[key];
    const measurer = fixtureMeasurer(WIDTH100);
    const doc = new FakeDocument();
    doc.body = doc.createElement('body'); // present but no real layout
    const built = buildCard({ name, message: '', sender: '' }, {
      document: doc,
      measureText: measurer
    });
    assert.ok(built.ok, `card builds for ${key}`);
    const nameText = findText(built.svg, [...name][0]);
    assert.ok(nameText, `name text element exists for ${key}`);

    const { fs, width, right, textLength } = nameRightEdge(nameText, measurer);

    // The chosen font size times the real width must fit the column.
    assert.ok(
      width <= NAME_COL + 1e-6,
      `${key}: measured width ${width.toFixed(2)} must fit the ${NAME_COL} mm column (font ${fs})`
    );
    // Right edge stays inside the column (x = 18 .. 96).
    assert.ok(right <= LEFT_X + NAME_COL + 1e-6, `${key}: right edge ${right.toFixed(2)} within column`);

    // textLength must be ABSENT whenever the text fits at or above the minimum
    // font size (it is only a last resort at the floor).
    if (fs > MIN_NAME_FONT + 1e-9) {
      assert.equal(textLength, null, `${key}: no textLength while fitting at font ${fs} (> min)`);
    }
  });
}

// --- The sender line fits its column at the real measured width ---

test('a measured sender line fits its column and uses no textLength while it fits', () => {
  const measurer = fixtureMeasurer(WIDTH100);
  const doc = new FakeDocument();
  doc.body = doc.createElement('body');
  const built = buildCard({ name: 'Ann', message: '', sender: 'Sarah' }, {
    document: doc,
    measureText: measurer
  });
  assert.ok(built.ok);
  const senderText = findText(built.svg, 'From');
  assert.ok(senderText, 'sender text exists');
  const fs = Number(senderText.getAttribute('font-size'));
  const content = senderText.children.map((c) => c.textContent).join('');
  assert.equal(content, 'From Sarah');
  const width = measurer(content, fs);
  assert.ok(width <= NAME_COL + 1e-6, `sender width ${width.toFixed(2)} fits the column`);
  assert.equal(senderText.getAttribute('textLength'), null, 'no textLength while the sender fits');
});

// --- The pure fallback estimate is never narrower than the real width ---

test('the pure fallback estimate is never narrower than the real drawn width (Node safety)', () => {
  // For every fixture string, estimateTextWidth at font size 100 (the serif
  // advance) must be >= the real measured width at font size 100. This keeps
  // the Node fallback conservative so a card built without layout never lets a
  // name run under the scan code.
  for (const [key, str] of Object.entries(STRINGS)) {
    const real = WIDTH100[key]; // px per 100 font size
    const est = estimateTextWidth(str, 100, SERIF_ADVANCE);
    assert.ok(
      est >= real - 1e-6,
      `fallback estimate for "${key}" (${est.toFixed(1)}) must be >= real width (${real.toFixed(1)})`
    );
  }
});

// --- ⭐ ⌚ ▶ count as wide in the fallback ---

test('star, watch, and play symbols count as wide in the fallback estimate', () => {
  // Each of these symbols measured about 0.6 to 1.25 em; the fallback must
  // treat them as clearly wider than a base narrow Latin letter so a run of
  // them is not under-counted. Compare the advance factor to a plain letter.
  const plain = charAdvanceFactor('a');
  for (const sym of ['\u2B50', '\u231A', '\u25B6']) {
    const f = charAdvanceFactor(sym);
    assert.ok(
      f > plain,
      `symbol U+${sym.codePointAt(0).toString(16).toUpperCase()} advance factor ${f} must exceed a plain letter ${plain}`
    );
    // And the estimated single-glyph width must be at least the real measured
    // width of that symbol (using the twelve-glyph fixture / 12).
    const map = { '\u2B50': 'twelve-star', '\u231A': 'twelve-watch', '\u25B6': 'twelve-play' };
    const realPer = WIDTH100[map[sym]] / 12; // real width of one symbol per 100
    const estPer = estimateTextWidth(sym, 100, SERIF_ADVANCE);
    assert.ok(estPer >= realPer - 1e-6, `estimate for one ${map[sym]} (${estPer.toFixed(1)}) >= real (${realPer.toFixed(1)})`);
  }
});
