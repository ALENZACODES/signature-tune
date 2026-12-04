// audio.js
//
// The single AudioContext and song playback for Signature Tune. The whole song
// is synthesized in code (see instruments.js) and rendered once into a stereo
// AudioBuffer, then played from a single buffer source. No external sound
// files, no network. Audio only starts from an explicit user gesture, which the
// caller supplies by calling resume() inside the gesture handler.
//
// On supported browsers, navigator.audioSession.type is set to "playback" so a
// silenced iPhone still plays. The assignment is feature-detected and any
// failure is caught, so playback keeps working either way.

import { renderSong } from './instruments.js';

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
    // A small cache so replaying the same song does not re-render it.
    this.cache = new Map(); // song object -> AudioBuffer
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

  /**
   * Render a song to a stereo AudioBuffer for this context's sample rate.
   * @param {object} song from arrange.buildSong
   * @returns {AudioBuffer|null}
   */
  renderToBuffer(song) {
    if (!this.ctx) return null;
    if (this.cache.has(song)) return this.cache.get(song);
    const sampleRate = this.ctx.sampleRate || 44100;
    const { left, right } = renderSong(song, { sampleRate });
    const buffer = this.ctx.createBuffer(2, left.length, sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    this.cache.set(song, buffer);
    return buffer;
  }

  /**
   * Play a whole song from a single buffer source. Any previous source is
   * stopped first and the generation bumped so stale sources are inert.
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
