// name-input-style.test.js
//
// Part B item 5: the name field must show the serif display face (Cormorant
// Garamond). A bare `.name-input { font-family: var(--serif) }` rule has
// specificity (0,1,0), which loses to the generic `input[type="text"]` rule
// (0,1,1) that sets `font-family: var(--sans)`. The fix is `input.name-input`
// (0,1,1), appearing after the generic rule, so the serif family wins.
//
// This test parses styles/main.css, finds the rule that sets the name field's
// font-family to the serif variable, and asserts its selector is at least as
// specific as any input rule that sets font-family to the sans variable, and
// appears after it in source order (so the cascade resolves to serif).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

// Collect top-level rules as {selector, body, index} in source order. (Nested
// @media rules are flattened by also scanning rules inside blocks.)
function collectRules(source) {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    const selector = m[1].trim();
    // Skip @font-face / @media wrappers (their selector is an at-rule or empty).
    if (selector.startsWith('@') || selector === ':root' || selector === '') continue;
    rules.push({ selector, body: m[2], index: m.index });
  }
  return rules;
}

// A crude specificity for simple selectors: count id (#), class/attr/pseudo-class,
// and type/pseudo-element tokens. Enough to compare the two rules in play.
function specificity(selector) {
  // Use the last selector in a comma list that mentions name-input or input,
  // but for our purposes the whole selector is a single compound.
  const ids = (selector.match(/#[\w-]+/g) || []).length;
  const classesAttrsPseudo =
    (selector.match(/\.[\w-]+/g) || []).length +
    (selector.match(/\[[^\]]+\]/g) || []).length +
    (selector.match(/:[\w-]+(?:\([^)]*\))?/g) || []).length;
  const types = (selector.match(/\b[a-z][\w-]*\b/g) || []).length;
  return [ids, classesAttrsPseudo, types];
}

function cmpSpec(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

const rules = collectRules(css);

test('a rule sets the name field font-family to the serif variable', () => {
  const serifNameRules = rules.filter(
    (r) => /name-input/.test(r.selector) && /font-family\s*:\s*var\(--serif\)/.test(r.body)
  );
  assert.ok(serifNameRules.length >= 1, 'a name-input rule sets font-family: var(--serif)');

  // Its selector must target input (so it matches the generic input rule's
  // specificity), not a bare class.
  const serifRule = serifNameRules[0];
  assert.match(
    serifRule.selector,
    /input\.name-input/,
    'the serif name rule is input.name-input (specificity at least input[type="text"])'
  );
});

test('the serif name rule is not overridden by a later, more specific input font rule', () => {
  const serifRule = rules.find(
    (r) => /name-input/.test(r.selector) && /font-family\s*:\s*var\(--serif\)/.test(r.body)
  );
  assert.ok(serifRule, 'serif name rule found');
  const serifSpec = specificity(serifRule.selector);

  // Any rule that could set font-family on the name input to the sans family.
  // A generic `input[type="text"]` / `input`/ `textarea` rule qualifies.
  const sansInputRules = rules.filter(
    (r) =>
      /\binput\b/.test(r.selector) &&
      /font-family\s*:\s*var\(--sans\)/.test(r.body)
  );
  for (const r of sansInputRules) {
    const rSpec = specificity(r.selector);
    const moreSpecificLater = cmpSpec(rSpec, serifSpec) > 0 && r.index > serifRule.index;
    const equalSpecLater = cmpSpec(rSpec, serifSpec) === 0 && r.index > serifRule.index;
    assert.ok(
      !moreSpecificLater && !equalSpecLater,
      `sans input rule "${r.selector}" must not override the serif name rule (spec ${rSpec} vs ${serifSpec})`
    );
  }
});
