// prepare-playback.test.js
//
// R14 responsive playback, the control side.
//
//  - Player.play with an async prepare does not schedule reveals until prepare
//    resolves (letters stay in time with the sound, which only starts once the
//    buffer is ready).
//  - stop() during prepare prevents the audio start and any reveal (the late
//    buffer is inert through the generation check).
//  - a second play of the same card hits the cache, so the engine renders once.
//  - the AudioEngine main-thread path uses a Worker when one exists and never
//    renders the song inline in that case.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../src/player.js';
import { AudioEngine, songCacheKey } from '../src/audio.js';
import { buildSong } from '../src/arrange.js';

/**
 * A controllable clock. setTimer records an absolute fire time; runAll fires
 * everything in time order.
 */
class FakeClock {
  constructor() {
    this.now = 0;
    this.nextId = 1;
    this.timers = new Map();
  }
  setTimer(cb, delay) {
    const id = this.nextId++;
    this.timers.set(id, { at: this.now + delay, cb });
    return id;
  }
  clearTimer(id) { this.timers.delete(id); }
  runAll() {
    let guard = 0;
    while (this.timers.size > 0) {
      let nextId = null;
      let nextAt = Infinity;
      for (const [id, t] of this.timers) {
        if (t.at < nextAt) { nextAt = t.at; nextId = id; }
      }
      const { cb } = this.timers.get(nextId);
      this.timers.delete(nextId);
      this.now = nextAt;
      cb();
      if (++guard > 1000000) throw new Error('runaway clock');
    }
  }
}

/**
 * A fake async audio sink. prepare() returns a promise the test resolves by
 * hand, so we can observe the player's behaviour before and after the buffer is
 * ready. playSong records that audio started.
 */
function fakeAsyncAudio() {
  let resolvePrepare;
  const state = {
    prepareCalls: 0,
    started: 0,
    stops: 0,
    prepare(_song) {
      state.prepareCalls++;
      return new Promise((res) => { resolvePrepare = res; });
    },
    playSong(_song) { state.started++; },
    stop() { state.stops++; },
    resolve() { resolvePrepare && resolvePrepare(); }
  };
  return state;
}

const CARD = { name: 'Nana', message: 'Hello there friend', sender: '' };

test('play with async prepare does not reveal until prepare resolves', async () => {
  const clock = new FakeClock();
  const audio = fakeAsyncAudio();
  const reveals = [];
  const player = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id),
    audio,
    onReveal: (r) => reveals.push(r)
  });

  const p = player.play(CARD);
  // Before prepare resolves, running the clock reveals nothing: no timers are
  // scheduled yet because the audio buffer is not ready.
  clock.runAll();
  assert.equal(reveals.length, 0, 'no reveal before prepare resolves');
  assert.equal(audio.started, 0, 'audio has not started before prepare resolves');

  // Resolve the buffer; now the timers are scheduled and the audio starts.
  audio.resolve();
  await p;
  assert.equal(audio.started, 1, 'audio starts once the buffer is ready');
  clock.runAll();
  assert.equal(reveals[reveals.length - 1], 'Hello there friend');
});

test('stop during prepare prevents audio start and any reveal', async () => {
  const clock = new FakeClock();
  const audio = fakeAsyncAudio();
  const reveals = [];
  const player = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id),
    audio,
    onReveal: (r) => reveals.push(r)
  });

  const p = player.play(CARD);
  // Stop while the buffer is still preparing.
  player.stop();
  // The late buffer arrives.
  audio.resolve();
  await p;
  clock.runAll();
  assert.equal(audio.started, 0, 'a buffer that arrives after stop never sounds');
  assert.equal(reveals.length, 0, 'no reveal after a stop during prepare');
  assert.equal(player.isPlaying(), false);
});

test('a second play of the same card reuses the cached buffer (render once)', () => {
  // A fake AudioContext-like object good enough for renderToBuffer/prepare.
  let renders = 0;
  const fakeEngine = new AudioEngine();
  fakeEngine.ctx = {
    sampleRate: 22050,
    state: 'running',
    createBuffer(ch, len, sr) {
      const data = [new Float32Array(len), new Float32Array(len)];
      return { copyToChannel(arr, i) { data[i].set(arr); }, _data: data, sampleRate: sr };
    }
  };
  // Wrap renderToBuffer to count real renders (cache hits do not render).
  const origRender = fakeEngine.renderToBuffer.bind(fakeEngine);
  fakeEngine.renderToBuffer = (song) => {
    const key = songCacheKey(song, fakeEngine.ctx.sampleRate);
    const hit = fakeEngine.cache.has(key);
    const buf = origRender(song);
    if (!hit) renders++;
    return buf;
  };

  // Build a real song so the cache key is derived from its fields.
  const song1 = buildSong(CARD);
  const song2 = buildSong(CARD); // rebuilt object, same fields
  fakeEngine.renderToBuffer(song1);
  fakeEngine.renderToBuffer(song2);
  assert.equal(renders, 1, 'the same card renders once and the replay hits the cache');
  assert.equal(fakeEngine.cache.size, 1, 'the cache keeps a single entry');
});

test('the AudioEngine prepare path uses a Worker when one exists and never renders inline', async () => {
  // Capture whether renderSong is invoked on this (main) thread.
  let inlineRenders = 0;

  // A fake module Worker. It does not actually run render-worker.js; it just
  // posts back a tiny buffer when it receives a render request, proving the
  // engine delegated to the worker instead of rendering inline.
  class FakeWorker {
    constructor(url, opts) {
      FakeWorker.created.push({ url: String(url), opts });
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage(msg, _transfer) {
      const len = 8;
      const left = new Float32Array(len);
      const right = new Float32Array(len);
      // Deliver asynchronously like a real worker.
      queueMicrotask(() => {
        if (this.onmessage) {
          this.onmessage({
            data: { id: msg.id, left: left.buffer, right: right.buffer, length: len, sampleRate: msg.sampleRate }
          });
        }
      });
    }
    terminate() {}
  }
  FakeWorker.created = [];

  const engine = new AudioEngine();
  // A fake context with a sample rate and a createBuffer.
  engine.ctx = {
    sampleRate: 44100,
    state: 'running',
    createBuffer(ch, len, sr) {
      const data = [new Float32Array(len), new Float32Array(len)];
      return { copyToChannel(arr, i) { data[i].set(arr); }, _data: data, sampleRate: sr };
    }
  };
  // Inject the fake Worker and watch for any inline render.
  engine._WorkerCtor = FakeWorker;
  const origRenderToBuffer = engine.renderToBuffer.bind(engine);
  engine.renderToBuffer = (song) => { inlineRenders++; return origRenderToBuffer(song); };

  const song = buildSong(CARD);
  const buffer = await engine.prepare(song);

  assert.ok(FakeWorker.created.length >= 1, 'the engine created a module Worker');
  const first = FakeWorker.created[0];
  assert.equal(first.opts && first.opts.type, 'module', 'the worker is a module worker');
  assert.equal(inlineRenders, 0, 'the song is never rendered inline when a worker exists');
  assert.ok(buffer, 'prepare resolves with an AudioBuffer from the worker');
});
