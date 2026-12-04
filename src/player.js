// player.js
//
// Orchestrates playback and the synchronized reveal from one timeline. The
// schedule is built purely so it can be tested in Node without a browser.
// A generation identifier cancels a stopped session: once a new Play, Stop, or
// Replay happens, callbacks from the old generation do nothing (P7 and P8).
//
// The audio engine is injected, so this module stays testable with a fake
// clock and a fake audio sink.

import { encode } from './cipher.js';

// A small gap after the signature melody before the message reveal begins.
export const GAP_MS = 300;

/**
 * Build the full playback schedule for a card.
 *
 * The signature melody is the encoding of the name. When a message exists, the
 * reveal phase uses the encoding of the message, one revealed code point per
 * note event, in order. When the message is empty, the name itself is revealed
 * during the signature melody (R6.5).
 *
 * Every entry carries an absolute start time in milliseconds from the Play
 * gesture, the note (pitch and duration), the phase, and, when it reveals text,
 * the code point to reveal and the running revealed-so-far string.
 *
 * @param {{name: string, message: string, sender: string}} card
 * @returns {{
 *   events: Array<{
 *     startMs: number,
 *     durationMs: number,
 *     pitch: number,
 *     phase: 'signature' | 'message',
 *     reveals: boolean,
 *     char: string | null,
 *     revealedSoFar: string
 *   }>,
 *   totalMs: number,
 *   revealTarget: string
 * }}
 */
export function buildSchedule(card) {
  const nameEvents = encode(card.name);
  const hasMessage = card.message.length > 0;
  const messageEvents = hasMessage ? encode(card.message) : [];

  const events = [];
  let timeMs = 0;

  // Phase 1: signature melody (the name's tune).
  // If there is no message, the name is revealed here, one char per note.
  let revealed = '';
  for (let i = 0; i < nameEvents.length; i++) {
    const ev = nameEvents[i];
    const revealsHere = !hasMessage;
    if (revealsHere) revealed += ev.char;
    events.push({
      startMs: timeMs,
      durationMs: ev.duration,
      pitch: ev.pitch,
      phase: 'signature',
      signatureIndex: i,
      reveals: revealsHere,
      char: revealsHere ? ev.char : null,
      revealedSoFar: revealed
    });
    timeMs += ev.duration;
  }

  // Phase 2: message reveal, one char per note, in order.
  if (hasMessage) {
    timeMs += GAP_MS;
    revealed = '';
    for (const ev of messageEvents) {
      revealed += ev.char;
      events.push({
        startMs: timeMs,
        durationMs: ev.duration,
        pitch: ev.pitch,
        phase: 'message',
        signatureIndex: -1,
        reveals: true,
        char: ev.char,
        revealedSoFar: revealed
      });
      timeMs += ev.duration;
    }
  }

  const revealTarget = hasMessage ? card.message : card.name;
  return { events, totalMs: timeMs, revealTarget };
}

/**
 * The reveal string that results from replaying a schedule to completion, in
 * order. Equals the original reveal target (P7).
 * @param {ReturnType<typeof buildSchedule>} schedule
 * @returns {string}
 */
export function finalReveal(schedule) {
  let out = '';
  for (const ev of schedule.events) {
    if (ev.reveals && ev.char !== null) out += ev.char;
  }
  return out;
}

/**
 * A Player drives a schedule over time. It is deliberately decoupled from the
 * browser: a timer and an audio sink are injected, so the same logic runs in a
 * test with a controllable clock. Only the active generation can reveal text;
 * Stop and a fresh Play both bump the generation, so stale callbacks are inert
 * (P8).
 */
export class Player {
  /**
   * @param {object} deps
   * @param {(cb: () => void, delayMs: number) => number} deps.setTimer schedule a callback
   * @param {(id: number) => void} deps.clearTimer cancel a scheduled callback
   * @param {{playNote?: (pitch: number, durationMs: number, startDelayMs: number) => void, stop?: () => void}} [deps.audio] optional audio sink
   * @param {(revealedSoFar: string, event: object) => void} [deps.onReveal] called when a char is revealed
   * @param {() => void} [deps.onDone] called when playback completes
   * @param {(active: boolean) => void} [deps.onStateChange] called when playing state changes
   */
  constructor({ setTimer, clearTimer, audio = null, onReveal = null, onDone = null, onStateChange = null, onNote = null }) {
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.audio = audio;
    this.onReveal = onReveal;
    this.onDone = onDone;
    this.onStateChange = onStateChange;
    this.onNote = onNote;
    this.generation = 0;
    this.timers = [];
    this.playing = false;
  }

  /** @returns {boolean} whether a session is currently active */
  isPlaying() {
    return this.playing;
  }

  /**
   * Start playing a card. Any previous session is cancelled first.
   * @param {{name: string, message: string, sender: string}} card
   * @returns {ReturnType<typeof buildSchedule>} the schedule that will play
   */
  play(card) {
    this.cancel();
    const generation = ++this.generation;
    this.playing = true;
    if (this.onStateChange) this.onStateChange(true);

    const schedule = buildSchedule(card);

    for (const ev of schedule.events) {
      if (this.audio && typeof this.audio.playNote === 'function') {
        // Audio scheduling is relative to "now"; the sink places it on its
        // own clock. A stale generation must not sound, so this is only
        // issued for the active generation at call time.
        this.audio.playNote(ev.pitch, ev.durationMs, ev.startMs);
      }
      if (ev.reveals) {
        const id = this.setTimer(() => {
          // Guard: only the active generation may reveal.
          if (generation !== this.generation) return;
          if (this.onReveal) this.onReveal(ev.revealedSoFar, ev);
        }, ev.startMs);
        this.timers.push(id);
      }
      if (this.onNote) {
        const noteId = this.setTimer(() => {
          if (generation !== this.generation) return;
          this.onNote(ev);
        }, ev.startMs);
        this.timers.push(noteId);
      }
    }

    // Completion callback.
    const doneId = this.setTimer(() => {
      if (generation !== this.generation) return;
      this.playing = false;
      if (this.onStateChange) this.onStateChange(false);
      if (this.onDone) this.onDone();
    }, schedule.totalMs);
    this.timers.push(doneId);

    return schedule;
  }

  /**
   * Stop the current session. Bumps the generation so pending callbacks and
   * audio from the old session are inert, and clears pending timers.
   */
  stop() {
    this.cancel();
    this.playing = false;
    if (this.onStateChange) this.onStateChange(false);
  }

  /**
   * Internal: cancel pending timers and audio, and invalidate the generation.
   */
  cancel() {
    this.generation++;
    for (const id of this.timers) {
      this.clearTimer(id);
    }
    this.timers = [];
    if (this.audio && typeof this.audio.stop === 'function') {
      this.audio.stop();
    }
  }
}
