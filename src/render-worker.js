// render-worker.js
//
// A module Web Worker that renders a song off the main thread, so a tap never
// freezes the page while the song is synthesized. It imports the same
// renderSong the browser and the offline Node renderer use, renders to left and
// right Float32Array buffers, and posts them back as transferables (their
// underlying ArrayBuffers), so the main thread receives them without a copy.
//
// The message in is { id, song, sampleRate }. The message out is
// { id, left, right, length, sampleRate } where left and right are
// transferable ArrayBuffers. On a render failure it posts { id, error }.

import { renderSong } from './instruments.js';

self.onmessage = (ev) => {
  const { id, song, sampleRate } = ev.data || {};
  try {
    const { left, right } = renderSong(song, { sampleRate });
    // Post the underlying ArrayBuffers as transferables.
    self.postMessage(
      { id, left: left.buffer, right: right.buffer, length: left.length, sampleRate },
      [left.buffer, right.buffer]
    );
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
