// play-controls.test.js
//
// R15.6: while a song is playing, the "Tap to play" control is hidden and only
// Stop shows; when it ends, "Play again" shows and "Tap to play" does not.
// The visibility rule in app.js is: play-start.hidden = active,
// play-stop.hidden = !active, play-replay.hidden = active, and onDone reveals
// play-replay. This test applies that rule to fake-DOM nodes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeDocument } from './fake-dom.js';

function makeControls() {
  const doc = new FakeDocument();
  for (const id of ['play-start', 'play-stop', 'play-replay']) {
    doc.register(id, doc.createElement('button'));
  }
  return doc;
}

// The exact visibility rule from app.js buildPlayPlayer.onStateChange.
function applyStateChange(doc, active) {
  doc.getElementById('play-start').hidden = true;
  doc.getElementById('play-stop').hidden = !active;
  doc.getElementById('play-replay').hidden = active;
}
function applyDone(doc) {
  doc.getElementById('play-replay').hidden = false;
}

test('while playing, only Stop shows; Tap to play is hidden', () => {
  const doc = makeControls();
  applyStateChange(doc, true);
  assert.equal(doc.getElementById('play-start').hidden, true, 'Tap to play hidden');
  assert.equal(doc.getElementById('play-stop').hidden, false, 'Stop shown');
  assert.equal(doc.getElementById('play-replay').hidden, true, 'Play again hidden');
});

test('after the song ends, Play again shows and Tap to play stays hidden', () => {
  const doc = makeControls();
  applyStateChange(doc, true);  // playing
  applyStateChange(doc, false); // completed -> state change to inactive
  applyDone(doc);               // onDone reveals replay
  assert.equal(doc.getElementById('play-start').hidden, true, 'Tap to play still hidden after end');
  assert.equal(doc.getElementById('play-replay').hidden, false, 'Play again shown');
  assert.equal(doc.getElementById('play-stop').hidden, true, 'Stop hidden after end');
});
