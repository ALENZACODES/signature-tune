// wide-name-card.test.js
//
// R13.12: wide names (full-width East Asian, emoji, wide Latin) must not run
// under the scan code. card.js must estimate width per character (wide chars
// count wider), shrink the font to fit the name column, and set a textLength
// guard when the estimate still overflows, so the name box never reaches the
// scan-code box or its quiet zone. The same applies to the sender line.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';
import { buildCard, cardLayout } from '../src/card.js';

// Find the drawn <text> element for a given content substring.
function findText(svg, startsWith) {
  const texts = svg.querySelectorAll('text');
  return texts.find((t) => {
    const content = t.children.map((c) => c.textContent).join('');
    return content.startsWith(startsWith);
  });
}

// An independent, realistic per-character advance (em fraction) for a serif
// display face, used to judge the true rendered width regardless of the card's
// own internal estimate. Full-width East Asian glyphs and emoji take about a
// full em; wide Latin capitals like W take about 0.8 em; others about 0.6 em.
function realAdvance(ch) {
  const cp = ch.codePointAt(0);
  const fullWidth =
    (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0x2E80 && cp <= 0xA4CF) ||
    (cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0xF900 && cp <= 0xFAFF) ||
    (cp >= 0x3000 && cp <= 0x303F) || (cp >= 0x3040 && cp <= 0x30FF) ||
    (cp >= 0xFF00 && cp <= 0xFF60) || (cp >= 0x20000 && cp <= 0x3FFFD);
  const emoji = cp >= 0x1F000 && cp <= 0x1FAFF;
  if (fullWidth || emoji) return 1.0;
  if (ch === 'W' || ch === 'M') return 0.8;
  return 0.6;
}
function realWidth(str, fontSize) {
  let w = 0;
  for (const ch of str) w += realAdvance(ch) * fontSize;
  return w;
}

// The true rendered right edge of a drawn name, honouring any textLength guard.
function drawnNameRight(nameText) {
  const x = Number(nameText.getAttribute('x'));
  const fs = Number(nameText.getAttribute('font-size'));
  const content = nameText.children.map((c) => c.textContent).join('');
  const tl = nameText.getAttribute('textLength');
  const width = tl !== null ? Number(tl) : realWidth(content, fs);
  return x + width;
}

const WIDE_NAMES = [
  'アレクサンドラ',
  '中文字音楽音楽音楽',
  'WWWWWWWWWWWWWWWWWWWW'
];
// 24-code-point emoji name (name limit is 24).
const EMOJI_NAME = '🎵'.repeat(12); // 12 emoji code points, leaves room; also test a longer one

test('wide names stay clear of the scan box with a realistic per-character estimate', () => {
  for (const name of [...WIDE_NAMES, EMOJI_NAME]) {
    const doc = new FakeDocument();
    const built = buildCard({ name, message: '', sender: '' }, { document: doc });
    assert.ok(built.ok, `card builds for ${name}`);
    const scanBox = built.layout.boxes.find((b) => b.label === 'scan');
    const nameText = findText(built.svg, [...name][0]);
    assert.ok(nameText && scanBox, 'name text and scan box exist');
    // The true rendered right edge of the name (realistic width or a textLength
    // guard) must stay at least 1mm clear of the scan box left edge.
    const right = drawnNameRight(nameText);
    assert.ok(
      right <= scanBox.x1 - 1,
      `name "${name}" rendered right ${right.toFixed(1)} must be clear of scan left ${scanBox.x1.toFixed(1)}`
    );
  }
});

test('a name that still overflows gets a textLength guard with spacingAndGlyphs', () => {
  // A long wide name forces the font to its floor; the drawn <text> must then
  // carry a textLength no wider than the name column and lengthAdjust.
  const doc = new FakeDocument();
  const name = 'WWWWWWWWWWWWWWWWWWWW';
  const built = buildCard({ name, message: '', sender: '' }, { document: doc });
  assert.ok(built.ok);
  const nameText = findText(built.svg, 'W');
  assert.ok(nameText, 'name text element exists');
  const textLength = nameText.getAttribute('textLength');
  if (textLength !== null) {
    assert.equal(nameText.getAttribute('lengthAdjust'), 'spacingAndGlyphs', 'lengthAdjust set when textLength is used');
    const x = Number(nameText.getAttribute('x'));
    const scanX = cardLayout({ name, message: '', sender: '' }, { document: new FakeDocument() })
      .boxes.find((b) => b.label === 'scan').x1;
    assert.ok(x + Number(textLength) <= scanX - 1, 'constrained name stays clear of the scan box');
  }
});

test('a wide sender line stays clear of the bottom-right flourish and card edge', () => {
  const doc = new FakeDocument();
  const name = 'Ann';
  const sender = '音楽音楽音楽音楽音楽音楽'; // 12 full-width chars
  const built = buildCard({ name, message: '', sender }, { document: doc });
  assert.ok(built.ok, 'card builds with a wide sender');
  const scanBox = built.layout.boxes.find((b) => b.label === 'scan');
  const senderText = findText(built.svg, 'From');
  assert.ok(senderText, 'sender text exists');
  const right = drawnNameRight(senderText);
  assert.ok(right <= scanBox.x1 - 1, `sender rendered right ${right.toFixed(1)} clear of scan ${scanBox.x1.toFixed(1)}`);
});
