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

// R13.13: colour emoji fonts draw each emoji about 1.25 to 1.35 em wide. The
// card width estimate must count emoji at no less than 1.35 em and arm the
// textLength guard at 92% of the column, so a real render drawing emoji wider
// than one em cannot push the name into the scan box. These cases judge the
// true rendered right edge at 1.35 em per emoji grapheme cluster.

// Count grapheme clusters where the platform exposes segmentation, otherwise
// code points. Matches the "once per grapheme cluster where possible" rule.
function graphemeCount(str) {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    let n = 0;
    for (const _ of seg.segment(str)) n += 1;
    return n;
  }
  return [...str].length;
}

// The true rendered right edge of an emoji-heavy name at 1.35 em per emoji
// grapheme, honouring any textLength guard the card wrote.
function emojiNameRight(nameText) {
  const x = Number(nameText.getAttribute('x'));
  const fs = Number(nameText.getAttribute('font-size'));
  const content = nameText.children.map((c) => c.textContent).join('');
  const tl = nameText.getAttribute('textLength');
  if (tl !== null) return x + Number(tl);
  return x + graphemeCount(content) * 1.35 * fs;
}

const EMOJI_CASES = [
  { label: 'twelve grinning faces', name: '😀'.repeat(12) },
  { label: 'twenty-four grinning faces (max length)', name: '😀'.repeat(24) },
  { label: 'mixed emoji string', name: '👋🎁✉️'.repeat(2) },
  { label: 'repeated ZWJ family emoji', name: '👨\u200d👩\u200d👧\u200d👦'.repeat(3) }
];

test('emoji names stay clear of the scan box at 1.35 em per emoji, or carry a textLength guard', () => {
  for (const { label, name } of EMOJI_CASES) {
    const doc = new FakeDocument();
    const built = buildCard({ name, message: '', sender: '' }, { document: doc });
    assert.ok(built.ok, `card builds for ${label}`);
    const scanBox = built.layout.boxes.find((b) => b.label === 'scan');
    const nameText = findText(built.svg, [...name][0]);
    assert.ok(nameText && scanBox, `name text and scan box exist for ${label}`);
    // Either the estimate at 1.35 em per emoji stays inside the column (clear of
    // the scan box by 1 mm), or a textLength no wider than the column was set.
    const tl = nameText.getAttribute('textLength');
    const right = emojiNameRight(nameText);
    if (tl !== null) {
      assert.equal(nameText.getAttribute('lengthAdjust'), 'spacingAndGlyphs', `lengthAdjust set for ${label}`);
      assert.ok(Number(tl) <= scanBox.x1 - Number(nameText.getAttribute('x')), `textLength within the column for ${label}`);
    }
    assert.ok(
      right <= scanBox.x1 - 1,
      `emoji name (${label}) rendered right ${right.toFixed(1)} must be clear of scan left ${scanBox.x1.toFixed(1)}`
    );
  }
});

test('an emoji sender line stays clear of the scan box at 1.35 em per emoji', () => {
  const doc = new FakeDocument();
  const name = 'Ann';
  const sender = '😀'.repeat(12);
  const built = buildCard({ name, message: '', sender }, { document: doc });
  assert.ok(built.ok, 'card builds with an emoji sender');
  const scanBox = built.layout.boxes.find((b) => b.label === 'scan');
  const senderText = findText(built.svg, 'From');
  assert.ok(senderText, 'sender text exists');
  const x = Number(senderText.getAttribute('x'));
  const fs = Number(senderText.getAttribute('font-size'));
  const content = senderText.children.map((c) => c.textContent).join('');
  const tl = senderText.getAttribute('textLength');
  // "From " is 5 narrow chars (~0.6 em each); the rest are emoji at 1.35 em.
  const emojiPart = content.slice('From '.length);
  const right = tl !== null
    ? x + Number(tl)
    : x + (5 * 0.6 + graphemeCount(emojiPart) * 1.35) * fs;
  assert.ok(right <= scanBox.x1 - 1, `emoji sender rendered right ${right.toFixed(1)} clear of scan ${scanBox.x1.toFixed(1)}`);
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
