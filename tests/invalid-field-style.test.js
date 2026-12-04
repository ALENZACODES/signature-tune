// invalid-field-style.test.js
//
// R15.4 addition: an input marked aria-invalid="true" must have a visible style
// (a clear palette-colour border at AA contrast), so the "highlighted field"
// the preview refers to is actually highlighted. This checks the stylesheet
// defines a rule for [aria-invalid="true"] that sets a border, and that the
// border colour is one of the approved palette colours.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

// Approved palette (brand.md), lowercased.
const PALETTE = [
  '#fbf6ec', '#ffffff', '#1a2238', '#4a5270', '#8a6d1d', '#c9a227',
  '#b08d33', '#6e1423', '#e8c8c8', '#c9d8e4', '#bfc9a8'
];

function ruleFor(selectorNeedle) {
  const re = new RegExp('([^{}]*' + selectorNeedle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^{}]*)\\{([^}]*)\\}', 'g');
  const out = [];
  let m;
  while ((m = re.exec(css)) !== null) out.push({ selector: m[1].trim(), body: m[2] });
  return out;
}

test('an [aria-invalid="true"] input has a visible border style', () => {
  const rules = ruleFor('[aria-invalid="true"]');
  assert.ok(rules.length >= 1, 'a rule targets [aria-invalid="true"]');
  const withBorder = rules.filter((r) => /border/.test(r.body));
  assert.ok(withBorder.length >= 1, 'the invalid style sets a border');

  // The border colour must be a palette colour (or reference a palette var).
  const colours = [];
  for (const r of withBorder) {
    const hexes = r.body.match(/#[0-9a-fA-F]{3,6}/g) || [];
    for (const h of hexes) colours.push(h.toLowerCase());
  }
  // If a var() is used, the var name should map to a palette colour; accept
  // --burgundy / --navy / --gold style names.
  const usesVar = withBorder.some((r) => /var\(--(burgundy|navy|gold)\b/.test(r.body));
  if (colours.length > 0) {
    assert.ok(
      colours.every((c) => PALETTE.includes(c) || PALETTE.includes(c.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'))),
      `invalid border colours must be palette colours, got ${colours.join(', ')}`
    );
  } else {
    assert.ok(usesVar, 'invalid border colour comes from a palette variable');
  }
});
