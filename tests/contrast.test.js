// contrast.test.js
//
// Parses styles/main.css, resolves the :root custom properties to hex, and
// computes the WCAG 2.x relative-luminance contrast ratio for the text and
// background pairs the brand steering lists, plus the judges primary-button
// pair. Every pair must clear AA body text (4.5:1). It also asserts that a rule
// at least as specific as `.judges a` sets the button text colour to the ivory
// variable, so the button link never falls back to the burgundy link colour.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cssPath = fileURLToPath(new URL('../styles/main.css', import.meta.url));
const css = readFileSync(cssPath, 'utf8');

// --- resolve :root custom properties to hex ---
function readRootVars(source) {
  const rootMatch = source.match(/:root\s*\{([^}]*)\}/);
  assert.ok(rootMatch, ':root block exists');
  const vars = {};
  for (const decl of rootMatch[1].split(';')) {
    const m = decl.match(/\s*(--[\w-]+)\s*:\s*([^;]+)/);
    if (m) vars[m[1].trim()] = m[2].trim();
  }
  return vars;
}

const vars = readRootVars(css);

function resolveHex(name) {
  const value = vars[name];
  assert.ok(value, `variable ${name} defined`);
  const m = value.match(/#[0-9a-fA-F]{3,8}/);
  assert.ok(m, `variable ${name} resolves to a hex colour (got "${value}")`);
  return m[0];
}

// --- WCAG contrast ---
function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

// --- pairs the steering lists plus the judges button ---
// Steering (brand.md): navy on ivory, navy on white, navy on each pastel wash,
// burgundy on ivory, ivory on navy, ivory on burgundy, gold on ivory/white.
const pairs = [
  ['navy on ivory', '--navy', '--ivory'],
  ['navy on white', '--navy', '--white'],
  ['navy on rose', '--navy', '--rose'],
  ['navy on powder blue', '--navy', '--powder'],
  ['navy on sage', '--navy', '--sage'],
  ['burgundy on ivory', '--burgundy', '--ivory'],
  ['ivory on navy', '--ivory', '--navy'],
  ['ivory on burgundy', '--ivory', '--burgundy'],
  ['gold on ivory', '--gold', '--ivory'],
  ['gold on white', '--gold', '--white'],
  ['muted navy on ivory', '--muted-navy', '--ivory'],
  ['muted navy on white', '--muted-navy', '--white'],
  // Judges primary button: ivory text on navy, and ivory on burgundy (hover).
  ['judges button text on navy', '--ivory', '--navy'],
  ['judges button hover on burgundy', '--ivory', '--burgundy']
];

for (const [label, fg, bg] of pairs) {
  test(`contrast >= 4.5:1 for ${label}`, () => {
    const ratio = contrastRatio(resolveHex(fg), resolveHex(bg));
    assert.ok(ratio >= 4.5, `${label} is ${ratio.toFixed(2)}:1, want >= 4.5:1`);
  });
}

// --- a rule at least as specific as `.judges a` sets the button text colour ---
test('a rule at least as specific as .judges a sets the button text to ivory', () => {
  // Find a selector that targets the judges primary button and sets color.
  // `.judges a.btn-primary` has specificity (0,2,1), beating `.judges a`
  // (0,1,1). Require such a rule with color: var(--ivory).
  const rule = /\.judges\s+a\.btn-primary(?:[^,{]*)\{([^}]*)\}/.exec(css);
  assert.ok(rule, '.judges a.btn-primary rule exists');
  assert.match(
    rule[1],
    /color\s*:\s*var\(--ivory\)/,
    '.judges a.btn-primary sets color: var(--ivory)'
  );
});

test('judges a link base colour is burgundy (so the override is needed)', () => {
  const rule = /\.judges\s+a\s*\{([^}]*)\}/.exec(css);
  assert.ok(rule, '.judges a rule exists');
  assert.match(rule[1], /color\s*:\s*var\(--burgundy\)/);
});

// --- the keyboard focus ring is distinct from the error highlight ---
//
// Part B item 7: :focus-visible must use a colour distinct from the Burgundy
// error border, and clear at least 3:1 against the page backgrounds so the ring
// is visible. The focus ring is navy with a gilt offset ring; the error border
// is Burgundy.

test('the focus-visible ring colour is distinct from the burgundy error border', () => {
  // The global :focus-visible rule (not .judges a:focus-visible).
  const rule = /(?:^|[^.\w])\:focus-visible\s*\{([^}]*)\}/m.exec(css);
  assert.ok(rule, 'a global :focus-visible rule exists');
  const body = rule[1];
  // The outline colour must be navy (or gold/gilt), not burgundy.
  const outline = /outline\s*:[^;]*var\(--(navy|gold|gilt)\b/.exec(body);
  assert.ok(outline, `:focus-visible outline uses a navy/gold/gilt variable (got "${body.trim()}")`);
  assert.doesNotMatch(body, /outline\s*:[^;]*var\(--burgundy\)/, 'the focus ring must not be burgundy (the error colour)');

  // The aria-invalid error border is burgundy, so they differ.
  const invalid = /\[aria-invalid="true"\][^{]*\{([^}]*)\}/.exec(css);
  assert.ok(invalid, 'an [aria-invalid="true"] rule exists');
  assert.match(invalid[1], /border-color\s*:\s*var\(--burgundy\)/, 'error border stays burgundy');
});

test('the focus-ring colours clear 3:1 against ivory and white backgrounds', () => {
  const rule = /(?:^|[^.\w])\:focus-visible\s*\{([^}]*)\}/m.exec(css);
  assert.ok(rule, 'a global :focus-visible rule exists');
  const body = rule[1];
  // Gather the variables used for outline and box-shadow colours.
  const names = new Set();
  for (const m of body.matchAll(/var\((--[\w-]+)\)/g)) names.add(m[1]);
  assert.ok(names.size >= 1, 'focus ring uses at least one palette variable');
  for (const name of names) {
    const hex = resolveHex(name);
    for (const bg of ['--ivory', '--white']) {
      const ratio = contrastRatio(hex, resolveHex(bg));
      assert.ok(
        ratio >= 3,
        `focus ring ${name} on ${bg} is ${ratio.toFixed(2)}:1, want >= 3:1`
      );
    }
  }
});
