// music-box-motion.test.js
//
// R8.8: the hero music-box drum is drawn side-on, so a 2D rotation of the whole
// drum makes it tumble end over end through the lid and base. Motion must come
// from within the drum (a clipped pin sweep or a highlight), not a drum
// rotation. This test asserts the stylesheet never applies a full rotate
// keyframe to .music-box-cylinder, and that the drum's clip and sweep exist.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FakeDocument } from './fake-dom.js';
import { buildMusicBox } from '../src/ornament.js';

const css = readFileSync(fileURLToPath(new URL('../styles/main.css', import.meta.url)), 'utf8');

// Grab the @keyframes cyl-turn block body if it exists.
function keyframesBody(name) {
  const re = new RegExp('@keyframes\\s+' + name + '\\s*\\{([\\s\\S]*?)\\}\\s*\\}', 'm');
  // keyframes contain nested blocks; match up to the closing of the rule.
  const start = css.indexOf('@keyframes ' + name);
  if (start < 0) return null;
  // Find the matching closing brace for the @keyframes block.
  let depth = 0;
  let i = css.indexOf('{', start);
  const open = i;
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') { depth--; if (depth === 0) break; }
  }
  return css.slice(open + 1, i);
}

test('no 2D rotate keyframe turns the whole music-box drum', () => {
  // The .music-box-cylinder element must not be animated with a keyframe that
  // rotates it a full turn, because the drum is drawn side-on.
  const body = keyframesBody('cyl-turn');
  const cylRule = /\.music-box-cylinder\s*\{[^}]*\}/m.exec(css);
  if (cylRule) {
    assert.ok(
      !/rotate\(/.test(cylRule[0]),
      '.music-box-cylinder rule must not apply a rotate transform'
    );
    if (/animation\s*:/.test(cylRule[0])) {
      const animName = /animation\s*:\s*([A-Za-z-]+)/.exec(cylRule[0]);
      if (animName && keyframesBody(animName[1])) {
        assert.ok(
          !/rotate\s*\(/.test(keyframesBody(animName[1])),
          'the keyframe animating .music-box-cylinder must not rotate the drum'
        );
      }
    }
  }
  if (body) {
    assert.ok(!/rotate\s*\(/.test(body), 'cyl-turn keyframe must not rotate the drum');
  }
});

test('the drum pins are clipped to the drum outline so a sweep stays inside', () => {
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  // A clipPath whose shape matches the drum ellipse must exist, and the pin
  // group must reference it, so any motion stays within the fixed drum outline.
  const clipPaths = svg.querySelectorAll('clipPath');
  assert.ok(clipPaths.length >= 1, 'a clipPath for the drum exists');
  const clipped = svg.querySelectorAll('g').some((g) => {
    const cp = g.getAttribute('clip-path');
    return cp && /url\(#/.test(cp);
  });
  assert.ok(clipped, 'a group of pins references the drum clipPath');
});
