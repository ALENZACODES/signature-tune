// audio.js
//
// The single AudioContext and song playback for Signature Tune. The whole song
// is synthesized in code (see instruments.js). Rendering is the expensive part,
// so it runs off the main thread in a module Web Worker (see render-worker.js)
// whenever one is available, and falls back to an inline render only when
// workers are unavailable or the worker fails. A rendered song is kept in a
// one-entry cache keyed on the melody content and the sample rate, so replaying
// the same card reuses the buffer instead of re-rendering.
//
// Audio only starts from an explicit user gesture, which the caller supplies by
// calling resume() inside the gesture handler. On supported browsers,
// navigator.audioSession.type is set to "playback" so a silenced iPhone still
// plays. The assignment is feature-detected and any failure is caught.

import { renderSong } from './instruments.js';

/**
 * Build a stable cache key for a song: the melody content (each melody event's
 * character and canonical slot, in order) plus the totals and the sample rate.
 * The song object is rebuilt on every play, so keying on the object itself
 * never hits; keying on content does. The melody content stands in for the
 * name, message, and sender for a card, and for the typed word in the cipher
 * demo.
 * @param {object} song from arrange.buildSong
 * @param {number} sampleRate
 * @returns {string}
 */
export function songCacheKey(song, sampleRate) {
  return `${sampleRate}#${songContentKey(song)}`;
}

/**
 * The sample-rate-independent content key for a song: the melody content plus
 * the total length. Used for the pre-tap render cache, which is filled before
 * an AudioContext (and therefore the final sample rate) exists.
 * @param {object} song
 * @returns {string}
 */
export function songContentKey(song) {
  const roles = new Set(['name', 'verse', 'sender']);
  let melody = '';
  for (const e of song.events) {
    if (roles.has(e.role) && e.char !== null && e.char !== undefined) {
      melody += e.role + ':' + e.slot + ':' + e.char + '|';
    }
  }
  return `${Math.round(song.totalMs)}#${melody}`;
}

/**
 * Owns one AudioContext and plays a rendered song buffer. Designed so that if
 * audio cannot be created, the caller can fall back to a silent reveal. Stop
 * and Replay bump a generation so a stale buffer source cannot keep sounding.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.available = true;
    this.source = null;
    this.gain = null;
    this.generation = 0;
    // A one-entry cache: cache key string -> AudioBuffer.
    this.cache = new Map();
    // A one-entry cache of raw render data (before an AudioContext exists), so
    // the heavy render can start as soon as a card opens, before the tap. It is
    // reused even when the tap's context opens at a different sample rate: the
    // buffer is created at the render's own rate and Web Audio resamples it.
    this.rawCache = new Map(); // key (no sample rate) -> {left, right, sampleRate}
    // In-flight pre-tap renders, keyed by content key -> Promise<{left,right,sampleRate}>.
    // When a tap arrives before a prefetch finishes, prepare() awaits the
    // in-flight render and reuses its result instead of posting a second render,
    // so only one worker render runs per song.
    this.inflight = new Map();
    // The module Worker that renders songs off the main thread, created lazily.
    this.worker = null;
    this.workerBroken = false;
    this.pending = new Map(); // request id -> { resolve, reject }
    this.nextRequestId = 1;
    // Overridable for tests: the Worker constructor to use.
    this._WorkerCtor = null;
  }

  /**
   * Create or resume the AudioContext. Must be called from a user gesture.
   * Attempts playback-mode audio for silenced iPhones. Returns whether audio
   * is available after the attempt.
   * @returns {Promise<boolean>}
   */
  async resume() {
    if (!this.available) return false;
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) {
          this.available = false;
          return false;
        }
        this.ctx = new Ctor();
      }
      try {
        if (typeof navigator !== 'undefined' && navigator.audioSession) {
          navigator.audioSession.type = 'playback';
        }
      } catch {
        // Assignment failed; ignore and keep playing in the default mode.
      }
      if (this.ctx.state === 'suspended') {
        // Guard against environments where resume() never settles (for
        // example a headless browser with no audio device): race it against a
        // short timeout so the UI can always proceed to its silent fallback.
        await Promise.race([
          this.ctx.resume(),
          new Promise((resolve) => setTimeout(resolve, 600))
        ]);
      }
      return this.ctx.state === 'running';
    } catch {
      this.available = false;
      return false;
    }
  }

  /** @returns {boolean} whether audio is currently usable */
  isAvailable() {
    return this.available && !!this.ctx;
  }

  /**
   * Kept for API compatibility; buffer playback does not need a per-session
   * clock baseline.
   */
  beginSession() {
    /* no-op */
  }

  /** The Worker constructor to use, if any (injectable for tests). */
  _getWorkerCtor() {
    if (this._WorkerCtor) return this._WorkerCtor;
    if (typeof Worker !== 'undefined') return Worker;
    return null;
  }

  /** Lazily create the render worker. Returns it, or null if unavailable. */
  _ensureWorker() {
    if (this.workerBroken) return null;
    if (this.worker) return this.worker;
    const Ctor = this._getWorkerCtor();
    if (!Ctor) return null;
    try {
      const worker = new Ctor(new URL('./render-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (ev) => this._onWorkerMessage(ev);
      worker.onerror = () => this._onWorkerError();
      this.worker = worker;
      return worker;
    } catch {
      this.workerBroken = true;
      return null;
    }
  }

  _onWorkerMessage(ev) {
    const data = ev && ev.data;
    if (!data || data.id == null) return;
    const entry = this.pending.get(data.id);
    if (!entry) return;
    this.pending.delete(data.id);
    if (data.error) {
      entry.reject(new Error(data.error));
      return;
    }
    entry.resolve(data);
  }

  _onWorkerError() {
    // The worker failed; reject everything pending and fall back to inline.
    this.workerBroken = true;
    for (const entry of this.pending.values()) {
      entry.reject(new Error('render worker error'));
    }
    this.pending.clear();
    this.worker = null;
  }

  /**
   * Build an AudioBuffer for the current context from left/right data.
   * @param {Float32Array} left
   * @param {Float32Array} right
   * @param {number} sampleRate
   * @returns {AudioBuffer}
   */
  _bufferFrom(left, right, sampleRate) {
    const buffer = this.ctx.createBuffer(2, left.length, sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    return buffer;
  }

  /**
   * Render a song to a stereo AudioBuffer inline (on the current thread). Keyed
   * cache: a hit returns without re-rendering.
   * @param {object} song from arrange.buildSong
   * @returns {AudioBuffer|null}
   */
  renderToBuffer(song) {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate || 44100;
    const key = songCacheKey(song, sampleRate);
    if (this.cache.has(key)) return this.cache.get(key);
    const { left, right } = renderSong(song, { sampleRate });
    const buffer = this._bufferFrom(left, right, sampleRate);
    this._store(key, buffer);
    return buffer;
  }

  /** Store a buffer, keeping a single cache entry. */
  _store(key, buffer) {
    this.cache.clear();
    this.cache.set(key, buffer);
  }

  /**
   * Prepare (render) a song into an AudioBuffer, off the main thread when a
   * Worker is available. Resolves with the buffer (or null if no context).
   * Uses the one-entry cache, so preparing the same card twice renders once.
   * On a worker failure it falls back to an inline render.
   * @param {object} song
   * @returns {Promise<AudioBuffer|null>}
   */
  async prepare(song) {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate || 44100;
    const key = songCacheKey(song, sampleRate);
    if (this.cache.has(key)) return this.cache.get(key);

    // Use a pre-tap render if one exists, even when its sample rate differs from
    // the context's. The AudioBuffer is created at the render's own sample rate
    // and Web Audio resamples it on playback, so a pre-tap render is never
    // discarded (and re-rendered) just because the tap's AudioContext opened at
    // a different rate (for example a 44100 prefetch with a 48000 context). The
    // final-buffer cache stays keyed on the context sample rate.
    const contentKey = songContentKey(song);
    const raw = this.rawCache.get(contentKey);
    if (raw) {
      const buffer = this._bufferFrom(raw.left, raw.right, raw.sampleRate);
      this._store(key, buffer);
      return buffer;
    }

    // A prefetch for this same song may still be rendering off the main thread.
    // Await it and reuse its raw result rather than posting a second render, so
    // an early tap never triggers a duplicate worker render (R14.11). The buffer
    // is built at the render's own sample rate (Web Audio resamples on playback).
    const pending = this.inflight.get(contentKey);
    if (pending) {
      try {
        const data = await pending;
        if (data) {
          const buffer = this._bufferFrom(data.left, data.right, data.sampleRate);
          this._store(key, buffer);
          return buffer;
        }
      } catch {
        // The prefetch failed; fall through to render here.
      }
    }

    const worker = this._ensureWorker();
    if (worker) {
      try {
        const data = await this._renderInWorker(worker, song, sampleRate);
        const left = new Float32Array(data.left);
        const right = new Float32Array(data.right);
        const buffer = this._bufferFrom(left, right, data.sampleRate || sampleRate);
        this._store(key, buffer);
        return buffer;
      } catch {
        // Worker failed: fall through to an inline render.
        this.workerBroken = true;
        this.worker = null;
      }
    }
    // Fallback: inline render (only when workers are unavailable or failed).
    return this.renderToBuffer(song);
  }

  /**
   * Start rendering a song before an AudioContext exists (before the tap), off
   * the main thread when a Worker is available. The result is kept in a
   * one-entry raw cache so prepare() can turn it into an AudioBuffer quickly
   * once the context is created from the Play gesture. Safe to call with no
   * context. Does nothing (and does not render inline) when no worker exists,
   * since an inline pre-tap render would block the main thread.
   * @param {object} song
   * @param {number} [sampleRate] the expected sample rate (default 44100)
   * @returns {Promise<void>}
   */
  async prefetch(song, sampleRate = 44100) {
    const contentKey = songContentKey(song);
    const existing = this.rawCache.get(contentKey);
    if (existing && existing.sampleRate === sampleRate) return;
    // If a prefetch for this song is already in flight, reuse it.
    if (this.inflight.has(contentKey)) { await this.inflight.get(contentKey); return; }
    const worker = this._ensureWorker();
    if (!worker) return; // never block the main thread for a pre-tap render
    // Register the in-flight render so an early tap (prepare) can await and
    // reuse its result instead of posting a second render (R14.11).
    const renderPromise = this._renderInWorker(worker, song, sampleRate).then((data) => {
      const left = new Float32Array(data.left);
      const right = new Float32Array(data.right);
      return { left, right, sampleRate: data.sampleRate || sampleRate };
    });
    this.inflight.set(contentKey, renderPromise);
    try {
      const result = await renderPromise;
      this.rawCache.clear();
      this.rawCache.set(contentKey, result);
    } catch {
      // Ignore: prepare() will render when the tap arrives.
    } finally {
      if (this.inflight.get(contentKey) === renderPromise) this.inflight.delete(contentKey);
    }
  }

  _renderInWorker(worker, song, sampleRate) {
    const id = this.nextRequestId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ id, song, sampleRate });
    });
  }

  /**
   * Play a whole song from a single buffer source. Any previous source is
   * stopped first and the generation bumped so stale sources are inert. If the
   * song was not prepared, it is rendered inline as a last resort.
   * @param {object} song
   */
  playSong(song) {
    if (!this.ctx) return;
    try {
      this.stop();
      const generation = ++this.generation;
      const buffer = this.renderToBuffer(song);
      if (!buffer) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const gain = this.ctx.createGain();
      gain.gain.value = 1;
      source.connect(gain);
      gain.connect(this.ctx.destination);
      source.onended = () => {
        if (generation !== this.generation) return;
        try { source.disconnect(); gain.disconnect(); } catch { /* done */ }
      };
      source.start();
      this.source = source;
      this.gain = gain;
    } catch {
      // A failure to start must not break the silent reveal path.
    }
  }

  /** Stop and disconnect the current buffer source immediately. */
  stop() {
    this.generation++;
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {
        // Already stopped.
      }
      this.source = null;
    }
    if (this.gain) {
      try { this.gain.disconnect(); } catch { /* done */ }
      this.gain = null;
    }
  }
}
