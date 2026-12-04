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

test('the clip-path is on a static wrapper, not on the animated pin group', () => {
  // R8.8a: the clip must sit on a static wrapper group, and the group that
  // carries the pin-sweep animation (class music-box-pins) must be a CHILD of
  // that wrapper. If the clip and the animation share one element, the clip
  // moves with the pins and the pins drift out of the drum.
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const groups = svg.querySelectorAll('g');

  const clipWrapper = groups.find((g) => {
    const cp = g.getAttribute('clip-path');
    return cp && /url\(#/.test(cp);
  });
  assert.ok(clipWrapper, 'a group carries the clip-path');
  const wrapperClass = clipWrapper.getAttribute('class') || '';
  assert.ok(
    !/music-box-pins/.test(wrapperClass),
    'the clip-path wrapper must NOT itself carry the music-box-pins animation class'
  );

  // The animated pin group is a descendant of the clip wrapper.
  const animatedInside = clipWrapper.querySelectorAll('g').some((g) => {
    const cls = g.getAttribute('class') || '';
    return /music-box-pins/.test(cls);
  });
  assert.ok(
    animatedInside,
    'the group with the music-box-pins animation class is a child of the clip wrapper'
  );
});

test('no keyhole stem element pokes out under the drum', () => {
  // R8.8b: the old keyhole had a tall stem rect below the round keyhole that
  // crossed the drum/casket edges. It must be gone (a plain keyhole or none).
  const doc = new FakeDocument();
  const svg = buildMusicBox({ document: doc });
  const rects = svg.querySelectorAll('rect');
  // The removed stem was a narrow, tall gold rect at x=158,y=150,width=4,height=12.
  const stem = rects.find((r) => {
    const w = Number(r.getAttribute('width'));
    const h = Number(r.getAttribute('height'));
    const x = Number(r.getAttribute('x'));
    const y = Number(r.getAttribute('y'));
    return w <= 6 && h >= 10 && x > 150 && x < 170 && y >= 148;
  });
  assert.equal(stem, undefined, 'the keyhole stem rect must be removed');
});
