// prefetch-rate.test.js
//
// R14.10: prefetch() may render before the tap at 44100 Hz. If the AudioContext
// created on the tap runs at 48000 Hz, prepare() must still reuse the pre-tap
// raw render by building the AudioBuffer at the render's own sample rate (Web
// Audio resamples on playback), instead of discarding it and rendering a second
// time. The final-buffer cache key stays keyed on the context sample rate.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine, songContentKey, songCacheKey } from '../src/audio.js';
import { buildSong } from '../src/arrange.js';

const CARD = { name: 'Nana', message: 'Hello there friend', sender: '' };

function fakeCtx(sampleRate) {
  return {
    sampleRate,
    state: 'running',
    createBuffer(ch, len, sr) {
      const data = [new Float32Array(len), new Float32Array(len)];
      return { copyToChannel(arr, i) { data[i].set(arr); }, _data: data, length: len, sampleRate: sr };
    }
  };
}

test('prepare reuses a 44100 prefetch when the context is 48000 (no second render)', async () => {
  const engine = new AudioEngine();
  const song = buildSong(CARD);

  // Simulate a completed pre-tap render at 44100, as prefetch would store it.
  const len = 32;
  const left = new Float32Array(len).fill(0.1);
  const right = new Float32Array(len).fill(-0.1);
  engine.rawCache.set(songContentKey(song), { left, right, sampleRate: 44100 });

  // The tap creates a 48000 Hz context.
  engine.ctx = fakeCtx(48000);

  // Fail loudly if prepare renders again: no worker, and inline render throws.
  engine._WorkerCtor = null;
  engine.renderToBuffer = () => { throw new Error('prepare re-rendered instead of reusing the prefetch'); };

  const buffer = await engine.prepare(song);
  assert.ok(buffer, 'prepare returns a buffer');
  assert.equal(buffer.sampleRate, 44100, 'the buffer keeps the render sample rate (Web Audio resamples on playback)');
  assert.equal(buffer.length, len, 'the prefetched samples are used as-is');

  // The final-buffer cache key uses the context sample rate (48000).
  const key = songCacheKey(song, 48000);
  assert.ok(engine.cache.has(key), 'the final cache entry is keyed on the context sample rate');
});

test('a second prepare at the same context rate hits the final cache (still one render)', async () => {
  const engine = new AudioEngine();
  const song = buildSong(CARD);
  const len = 16;
  engine.rawCache.set(songContentKey(song), {
    left: new Float32Array(len), right: new Float32Array(len), sampleRate: 44100
  });
  engine.ctx = fakeCtx(48000);
  engine._WorkerCtor = null;
  let renders = 0;
  const orig = engine.renderToBuffer.bind(engine);
  engine.renderToBuffer = (s) => { renders++; return orig(s); };

  const a = await engine.prepare(song);
  const b = await engine.prepare(song);
  assert.equal(a, b, 'the second prepare returns the cached buffer');
  assert.equal(renders, 0, 'neither prepare rendered inline (the prefetch was reused)');
});
