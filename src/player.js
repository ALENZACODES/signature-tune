// player.js
//
// Orchestrates playback and the synchronized reveal from one timeline. The
// schedule is built purely so it can be tested in Node without a browser.
// A generation identifier cancels a stopped session: once a new Play, Stop, or
// Replay happens, callbacks from the old generation do nothing (P7 and P8).
//
// The card now plays as a full song (see arrange.js): a short intro, the name
// as the opening motif, the message as a verse, a soft closing line for the
// sender, the name motif as a refrain with a counter-melody, and a ritardando
// into a held tonic cadence. The reveal timeline is derived from the melody
// events of that song: each message code point is revealed in time with its own
// melody note. Decorative events (intro, bass, chords, pad, percussion, refrain
// repeat, counter-melody, cadence) are never revealed.
//
// The audio engine is injected, so this module stays testable with a fake clock
// and a fake audio sink. In the browser the whole song is rendered once into an
// audio buffer; in tests the injected sink receives per-melody-note calls so the
// ordering and cancellation properties can be checked without a browser.

import { buildSong } from './arrange.js';

// A small gap after the signature melody before the message reveal begins. Kept
// for compatibility; the song already spaces sections, so this is 0 here.
export const GAP_MS = 0;

/**
 * Build the playback schedule for a card from its full song. Returns the melody
 * events in time order with the fields the reveal and the tune strip need, plus
 * the song itself so the audio engine can render the complete arrangement.
 *
 * Schedule events carry:
 *   startMs, durationMs, pitch (canonical cipher pitch), phase
 *   ('signature' for the name motif, 'message' for the verse, 'sender' for the
 *   closing line), reveals, char, revealedSoFar, signatureIndex.
 *
 * Only melody events appear here; decorative events drive audio only.
 *
 * @param {{name: string, message: string, sender: string}} card
 * @returns {{
 *   events: Array<object>,
 *   totalMs: number,
 *   revealTarget: string,
 *   song: ReturnType<typeof buildSong>
 * }}
 */
export function buildSchedule(card) {
  const song = buildSong(card);
  const roles = new Set(['name', 'verse', 'sender']);

  const melody = song.events
    .filter((e) => roles.has(e.role) && e.char !== null)
    .slice()
    .sort((a, b) => a.startMs - b.startMs);

  const hasMessage = card.message.length > 0;

  // Rebuild revealedSoFar for the reveal target (the message, or the name when
  // there is no message), in melody order.
  let revealed = '';
  let signatureIndex = 0;
  const events = melody.map((e) => {
    const phase = e.role === 'name' ? 'signature'
      : e.role === 'verse' ? 'message'
      : 'sender';
    const reveals = hasMessage ? e.role === 'verse' : e.role === 'name';
    if (reveals) revealed += e.char;
    const sigIdx = e.role === 'name' ? signatureIndex++ : -1;
    return {
      startMs: e.startMs,
      durationMs: e.durationMs,
      pitch: e.pitch,
      soundingMidi: e.soundingMidi,
      phase,
      role: e.role,
      signatureIndex: sigIdx,
      reveals,
      char: reveals ? e.char : null,
      revealedSoFar: reveals ? revealed : revealed
    };
  });

  const revealTarget = hasMessage ? card.message : card.name;
  return { events, totalMs: song.totalMs, revealTarget, song };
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
   * @param {{playSong?: (song: object) => void, playNote?: (pitch: number, durationMs: number, startDelayMs: number) => void, stop?: () => void}} [deps.audio] optional audio sink
   * @param {(revealedSoFar: string, event: object) => void} [deps.onReveal] called when a char is revealed
   * @param {() => void} [deps.onDone] called when playback completes
   * @param {(active: boolean) => void} [deps.onStateChange] called when playing state changes
   */
  constructor({ setTimer, clearTimer, audio = null, onReveal = null, onDone = null, onStateChange = null, onNote = null, onPreparing = null }) {
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.audio = audio;
    this.onReveal = onReveal;
    this.onDone = onDone;
    this.onStateChange = onStateChange;
    this.onNote = onNote;
    this.onPreparing = onPreparing;
    this.generation = 0;
    this.timers = [];
    this.playing = false;
    // Once disposed, the player stays inert: play() is a no-op and no timer
    // callback can ever fire, so a stopped player cannot keep revealing text.
    this.disposed = false;
  }

  /** @returns {boolean} whether a session is currently active */
  isPlaying() {
    return this.playing;
  }

  /**
   * Start playing a card. Any previous session is cancelled first. A disposed
   * player does nothing.
   *
   * When the injected audio sink exposes an async prepare(song) (the browser
   * engine, which renders the song off the main thread), the player awaits the
   * buffer before starting the audio and scheduling the reveal timers, so the
   * letters stay in time with the sound and nothing reveals before the song is
   * ready. If the session is stopped while preparing, the generation check makes
   * the late buffer inert: audio never starts and no reveal fires. Test sinks
   * that only implement playNote keep working synchronously, and the reveal
   * timers are scheduled immediately for them.
   *
   * @param {{name: string, message: string, sender: string}} card
   * @returns {ReturnType<typeof buildSchedule>} the schedule that will play
   */
  play(card) {
    if (this.disposed) {
      return buildSchedule(card);
    }
    this.cancel();
    const generation = ++this.generation;
    this.playing = true;
    if (this.onStateChange) this.onStateChange(true);

    const schedule = buildSchedule(card);

    const usesAsyncPrepare =
      this.audio && typeof this.audio.prepare === 'function' &&
      typeof this.audio.playSong === 'function';

    if (usesAsyncPrepare) {
      // Prepare the buffer (rendered off the main thread) before starting both
      // the audio and the reveal timers, so they begin together. A stop during
      // prepare bumps the generation, so the resolved buffer is ignored.
      if (this.onPreparing) this.onPreparing(true);
      Promise.resolve(this.audio.prepare(schedule.song)).then(
        () => {
          if (generation !== this.generation) return; // stopped while preparing
          if (this.onPreparing) this.onPreparing(false);
          this.audio.playSong(schedule.song);
          this._scheduleReveal(schedule, generation);
        },
        () => {
          if (generation !== this.generation) return;
          if (this.onPreparing) this.onPreparing(false);
          // Prepare failed: still run the reveal so letters appear in time.
          this._scheduleReveal(schedule, generation);
        }
      );
      return schedule;
    }

    // Synchronous path: per-note test sinks, or no audio at all.
    if (this.audio && typeof this.audio.playSong === 'function') {
      this.audio.playSong(schedule.song);
    } else if (this.audio && typeof this.audio.playNote === 'function') {
      for (const ev of schedule.events) {
        this.audio.playNote(ev.pitch, ev.durationMs, ev.startMs);
      }
    }
    this._scheduleReveal(schedule, generation);
    return schedule;
  }

  /**
   * Schedule the reveal, per-note, and completion timers for a schedule under a
   * given generation. Timers whose generation is stale do nothing.
   * @param {ReturnType<typeof buildSchedule>} schedule
   * @param {number} generation
   */
  _scheduleReveal(schedule, generation) {
    for (const ev of schedule.events) {
      if (ev.reveals) {
        const id = this.setTimer(() => {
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
  }

  /**
   * Play a prebuilt song object directly (not a card schedule), awaiting the
   * async audio prepare when present. Schedules an onNote callback for each of
   * the song's events in time, and an onDone at the end. Used by the cipher
   * demo to play a notes-only song and light each row as its note sounds. The
   * generation guard makes a stop during prepare cancel cleanly.
   * @param {{events: Array<object>, totalMs: number}} song
   * @param {{onNote?: (ev: object) => void, onDone?: () => void}} [hooks]
   */
  playRaw(song, hooks = {}) {
    if (this.disposed) return;
    this.cancel();
    const generation = ++this.generation;
    this.playing = true;
    if (this.onStateChange) this.onStateChange(true);

    const schedule = () => {
      if (generation !== this.generation) return;
      for (const ev of song.events) {
        const id = this.setTimer(() => {
          if (generation !== this.generation) return;
          if (hooks.onNote) hooks.onNote(ev);
        }, ev.startMs);
        this.timers.push(id);
      }
      const doneId = this.setTimer(() => {
        if (generation !== this.generation) return;
        this.playing = false;
        if (this.onStateChange) this.onStateChange(false);
        if (hooks.onDone) hooks.onDone();
      }, song.totalMs);
      this.timers.push(doneId);
    };

    if (this.audio && typeof this.audio.prepare === 'function' &&
        typeof this.audio.playSong === 'function') {
      Promise.resolve(this.audio.prepare(song)).then(
        () => {
          if (generation !== this.generation) return;
          this.audio.playSong(song);
          schedule();
        },
        () => { if (generation === this.generation) schedule(); }
      );
    } else {
      if (this.audio && typeof this.audio.playSong === 'function') {
        this.audio.playSong(song);
      }
      schedule();
    }
  }

  /**
   * Stop the current session. Bumps the generation so pending callbacks and
   * audio from the old session are inert, and clears pending timers. Idempotent:
   * calling it again on an already-stopped player is safe and does nothing
   * observable beyond another (harmless) generation bump.
   */
  stop() {
    this.cancel();
    this.playing = false;
    if (this.onStateChange) this.onStateChange(false);
  }

  /**
   * Permanently dispose the player: stop it and mark it inert so a later play()
   * is a no-op and no stale callback can ever reveal text again.
   */
  dispose() {
    this.stop();
    this.disposed = true;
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
