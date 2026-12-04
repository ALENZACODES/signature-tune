// prefetch-inflight.test.js
//
// R14.11: when prefetch() is still rendering a song off the main thread and the
// visitor taps play for the same song before it finishes, prepare() must await
// the in-flight prefetch and reuse its result rather than posting a second
// worker render. Only one worker render per song.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine } from '../src/audio.js';
import { buildSong } from '../src/arrange.js';

const CARD = { name: 'Nana', message: 'Hello there friend', sender: '' };

/**
 * A fake module Worker that holds each render request until the test releases
 * it, so a prefetch can be observably "in flight" when prepare() is called. It
 * counts every postMessage so a second render is detectable.
 */
class ControllableWorker {
  constructor() {
    ControllableWorker.instances.push(this);
    this.onmessage = null;
    this.onerror = null;
    this.posted = [];
    this._pending = [];
  }
  postMessage(msg) {
    this.posted.push(msg);
    this._pending.push(msg);
  }
  // Deliver the oldest pending render with a tiny buffer.
  release() {
    const msg = this._pending.shift();
    if (!msg) return;
    const len = 8;
    const left = new Float32Array(len);
    const right = new Float32Array(len);
    if (this.onmessage) {
      this.onmessage({
        data: { id: msg.id, left: left.buffer, right: right.buffer, length: len, sampleRate: msg.sampleRate }
      });
    }
  }
  terminate() {}
}
ControllableWorker.instances = [];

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

test('prepare during an in-flight prefetch for the same song posts exactly one worker render', async () => {
  ControllableWorker.instances = [];
  const engine = new AudioEngine();
  engine._WorkerCtor = ControllableWorker;
  // Fail loudly if prepare falls back to an inline render.
  engine.renderToBuffer = () => { throw new Error('prepare rendered inline instead of reusing the prefetch'); };

  const song = buildSong(CARD);

  // Prefetch at 44100 (before any context). This posts one render and stays in
  // flight because the worker has not been released yet.
  const prefetchPromise = engine.prefetch(song, 44100);

  // The tap arrives before the prefetch finished: a context is created and
  // prepare() is called for the same song.
  engine.ctx = fakeCtx(44100);
  const preparePromise = engine.prepare(song);

  // Only one worker exists and it has exactly one render posted so far.
  assert.equal(ControllableWorker.instances.length, 1, 'one worker was created');
  const worker = ControllableWorker.instances[0];
  assert.equal(worker.posted.length, 1, 'exactly one render was posted (no second render from prepare)');

  // Release the single in-flight render; both prefetch and prepare resolve.
  worker.release();
  await prefetchPromise;
  const buffer = await preparePromise;

  assert.ok(buffer, 'prepare resolves with a buffer built from the prefetch render');
  assert.equal(worker.posted.length, 1, 'still exactly one worker render for the song');
});

test('prepare awaits the in-flight prefetch result at the renders own sample rate', async () => {
  ControllableWorker.instances = [];
  const engine = new AudioEngine();
  engine._WorkerCtor = ControllableWorker;
  engine.renderToBuffer = () => { throw new Error('should not render inline'); };

  const song = buildSong(CARD);
  const prefetchPromise = engine.prefetch(song, 44100);
  // The tap context opens at 48000, different from the 44100 prefetch.
  engine.ctx = fakeCtx(48000);
  const preparePromise = engine.prepare(song);

  const worker = ControllableWorker.instances[0];
  assert.equal(worker.posted.length, 1, 'one render posted');
  worker.release();
  await prefetchPromise;
  const buffer = await preparePromise;
  assert.equal(buffer.sampleRate, 44100, 'the buffer keeps the prefetch render sample rate');
});
