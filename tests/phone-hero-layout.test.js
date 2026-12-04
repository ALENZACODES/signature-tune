// phone-hero-layout.test.js
//
// R15.17: on narrow screens the hero music box must not push the name input
// below the first screen. The stylesheet's narrow-screen rule (max-width about
// 600px) must shrink or hide the hero art and move it below the form, and
// tighten the hero spacing, so the top of the name input is within the first
// screen at 375x667, 390x844, and 360x800.
//
// This is a static check of the stylesheet that runs without a browser. The
// real pixel measurement is recorded in evidence/phone-layout.txt from a
// headless-Chrome run.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

/**
 * Return the body text of every @media block whose query contains the given
 * substring (for example "max-width: 600px"). Handles nested braces.
 */
function mediaBlocks(querySubstr) {
  const blocks = [];
  const re = /@media([^{]*)\{/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    if (!m[1].includes(querySubstr)) continue;
    let depth = 1;
    let i = re.lastIndex;
    const start = i;
    for (; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') { depth--; if (depth === 0) break; }
    }
    blocks.push(css.slice(start, i));
    re.lastIndex = i + 1;
  }
  return blocks;
}

/** Pull one rule body (the braces content) for a selector out of a CSS string. */
function ruleBody(source, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(esc + '\\s*\\{([^}]*)\\}', 'm');
  const m = re.exec(source);
  return m ? m[1] : null;
}

test('a narrow-screen media rule targets up to about 600px', () => {
  // Find a max-width media query at 600px (or close) that holds the phone rules.
  const candidates = ['max-width: 600px', 'max-width:600px'];
  const found = candidates.some((q) => mediaBlocks(q).length > 0);
  assert.ok(found, 'a max-width: 600px media block exists for the phone layout');
});

test('the narrow-screen rule shrinks or hides the hero art and reorders it below the form', () => {
  const blocks = mediaBlocks('max-width: 600px').concat(mediaBlocks('max-width:600px'));
  assert.ok(blocks.length > 0, 'a narrow-screen media block exists');
  const source = blocks.join('\n');

  // The hero art is shrunk (small max-height or display:none) and moved after
  // the hero text (order), so it no longer pushes the form off the first screen.
  const artRule = ruleBody(source, '.hero-art');
  const boxRule = ruleBody(source, '.music-box-svg');
  const combined = (artRule || '') + '\n' + (boxRule || '');

  const shrunkOrHidden =
    /display\s*:\s*none/.test(combined) ||
    /max-height\s*:/.test(combined) ||
    /max-width\s*:\s*\d/.test(combined) ||
    /height\s*:\s*\d/.test(combined);
  assert.ok(
    shrunkOrHidden,
    'the narrow-screen rule shrinks or hides the hero art / music box'
  );

  // The hero art is placed after the hero text on narrow screens.
  const movedBelow =
    (artRule && /order\s*:\s*[1-9]/.test(artRule)) ||
    (ruleBody(source, '.hero-text') && /order\s*:\s*-?\d/.test(ruleBody(source, '.hero-text'))) ||
    /display\s*:\s*none/.test(combined);
  assert.ok(
    movedBelow,
    'the hero art is reordered below the form text (or hidden) on narrow screens'
  );
});
