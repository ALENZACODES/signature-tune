// audio.js
//
// The single AudioContext and all note scheduling for Signature Tune. Sound is
// created with short oscillators and a gentle gain envelope. No external sound
// files, no network. Audio only starts from an explicit user gesture, which the
// caller supplies by calling resume() inside the gesture handler.
//
// On supported browsers, navigator.audioSession.type is set to "playback" so a
// silenced iPhone still plays. The assignment is feature-detected and any
// failure is caught, so playback keeps working either way.

import { midiToFrequency } from './cipher.js';

/**
 * Owns one AudioContext and synthesizes scheduled notes. Designed so that if
 * audio cannot be created, the caller can fall back to a silent reveal.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.available = true;
    this.activeNodes = new Set();
    // Baseline on the audio clock for the current playback session, so note
    // start delays (in ms from the Play gesture) land on the audio timeline.
    this.sessionStart = 0;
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
      // Feature-detect navigator.audioSession and attempt "playback".
      try {
        if (typeof navigator !== 'undefined' && navigator.audioSession) {
          navigator.audioSession.type = 'playback';
        }
      } catch {
        // Assignment failed; ignore and keep playing in the default mode.
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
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
   * Mark the start of a playback session on the audio clock. Call once at the
   * beginning of a Play before issuing notes.
   */
  beginSession() {
    if (this.ctx) {
      this.sessionStart = this.ctx.currentTime;
    }
  }

  /**
   * Schedule one note on the audio clock.
   * @param {number} pitch MIDI note number
   * @param {number} durationMs note length in milliseconds
   * @param {number} startDelayMs delay from the session start, in milliseconds
   */
  playNote(pitch, durationMs, startDelayMs) {
    if (!this.ctx) return;
    try {
      const start = this.sessionStart + startDelayMs / 1000;
      const dur = durationMs / 1000;
      const freq = midiToFrequency(pitch);

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const gain = this.ctx.createGain();
      // Gentle envelope: quick attack, smooth release. Modest peak so the
      // music box stays soft.
      const peak = 0.18;
      const attack = 0.012;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(start + dur + 0.02);

      this.activeNodes.add(osc);
      osc.onended = () => {
        this.activeNodes.delete(osc);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Already disconnected.
        }
      };
    } catch {
      // A single note failing must not break playback.
    }
  }

  /** Stop and disconnect every active note immediately. */
  stop() {
    for (const osc of this.activeNodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped.
      }
    }
    this.activeNodes.clear();
  }
}
