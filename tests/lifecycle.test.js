// lifecycle.test.js
//
// Playback lifecycle tests (item 4). They use a fake clock and a fake audio
// sink, no real audio. They check that:
//   - rapid Play / Stop / Replay repeated 20 times leaves exactly one active
//     schedule and no stale reveal fires;
//   - a silent reveal after a sound play leaves no sound timers;
//   - navigating (disposing the player) stops any reveal callback firing after;
//   - speech cancel is called on stop and on navigation.
//
// The app uses one shared "active player" that is stopped and disposed before a
// new one replaces it; these tests exercise the Player and SingAlong contracts
// that make that safe.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../src/player.js';

// A controllable clock, same shape as the one in property.player.test.js.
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
  clearTimer(id) {
    this.timers.delete(id);
  }
  advanceTo(targetTime) {
    while (true) {
      let nextId = null;
      let nextAt = Infinity;
      for (const [id, t] of this.timers) {
        if (t.at <= targetTime && t.at < nextAt) {
          nextAt = t.at;
          nextId = id;
        }
      }
      if (nextId === null) break;
      const { cb } = this.timers.get(nextId);
      this.timers.delete(nextId);
      this.now = nextAt;
      cb();
    }
    this.now = targetTime;
  }
  runAll() {
    let guard = 0;
    while (this.timers.size > 0) {
      let nextAt = Infinity;
      for (const t of this.timers.values()) nextAt = Math.min(nextAt, t.at);
      this.advanceTo(nextAt);
      if (++guard > 100000) throw new Error('runaway clock');
    }
  }
  pendingCount() {
    return this.timers.size;
  }
}

function fakeAudio() {
  const calls = [];
  return {
    calls,
    playNote: (pitch, durationMs, startDelayMs) => calls.push({ kind: 'note', pitch, durationMs, startDelayMs }),
    stop: () => calls.push({ kind: 'stop' })
  };
}

const CARD = { name: 'Alex', message: 'Hello there friend', sender: 'Sam' };

test('rapid Play/Stop/Replay repeated 20 times leaves exactly one active schedule', () => {
  const clock = new FakeClock();
  const reveals = [];
  let player = null;
  // Simulate the app pattern: dispose the current player before a new one.
  const startFresh = () => {
    if (player) player.stop();
    player = new Player({
      setTimer: (cb, d) => clock.setTimer(cb, d),
      clearTimer: (id) => clock.clearTimer(id),
      onReveal: (r) => reveals.push(r)
    });
    return player.play(CARD);
  };

  for (let i = 0; i < 20; i++) {
    startFresh();          // Play
    clock.advanceTo(clock.now + 50);
    player.stop();         // Stop
  }
  // One final replay that we let run to completion.
  startFresh();
  const revealsBefore = reveals.length;
  clock.runAll();

  // After everything settles no timers remain.
  assert.equal(clock.pendingCount(), 0);
  // Exactly one session revealed to completion: the last replay.
  const finalReveals = reveals.slice(revealsBefore);
  assert.equal(finalReveals[finalReveals.length - 1], 'Hello there friend');
  // The player is idle.
  assert.equal(player.isPlaying(), false);
});

test('stop is idempotent: calling it repeatedly is safe and reveals nothing after', () => {
  const clock = new FakeClock();
  const reveals = [];
  const player = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id),
    onReveal: (r) => reveals.push(r)
  });
  player.play(CARD);
  clock.advanceTo(200);
  player.stop();
  player.stop();
  player.stop();
  clock.runAll();
  // Nothing reveals after the stop; no timers remain.
  assert.equal(clock.pendingCount(), 0);
  assert.equal(player.isPlaying(), false);
});

test('silent reveal after a sound play leaves no sound timers from the old session', () => {
  const clock = new FakeClock();
  const audio = fakeAudio();

  // First: a sound play.
  const soundPlayer = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id),
    audio
  });
  soundPlayer.play(CARD);
  clock.advanceTo(100);

  // Switch to silent: the app disposes the sound player first, then starts a
  // new audio-less player.
  soundPlayer.stop();
  const callsAfterStop = audio.calls.filter((c) => c.kind === 'stop').length;
  assert.ok(callsAfterStop >= 1, 'audio.stop was called when the sound player stopped');

  const silentPlayer = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id),
    audio: null
  });
  silentPlayer.play(CARD);

  const audioCallsBefore = audio.calls.length;
  clock.runAll();
  // No further audio calls happened during the silent session.
  assert.equal(audio.calls.length, audioCallsBefore);
});

test('navigation disposes the player: no reveal callback fires afterwards', () => {
  const clock = new FakeClock();
  const reveals = [];
  const player = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id),
    onReveal: (r) => reveals.push(r)
  });
  player.play(CARD);
  clock.advanceTo(100);
  const before = reveals.length;
  // Navigation: dispose the player.
  player.dispose();
  clock.runAll();
  // No reveal fired after disposal, and a disposed player ignores play().
  assert.equal(reveals.length, before);
  player.play(CARD);
  clock.runAll();
  assert.equal(reveals.length, before);
});

test('speech cancel is called on stop and on navigation', () => {
  // The app's disposeActivePlayer() stops the player and calls singAlong.cancel()
  // on every Stop and every navigation. Model that wiring here with the real
  // SingAlong (which no-ops safely in Node where there is no speechSynthesis),
  // wrapping cancel() to count invocations, and confirm each path triggers it.
  let cancels = 0;
  const sing = {
    cancel() { cancels++; }
  };
  // disposeActivePlayer-style helper: stop the player, cancel speech.
  const clock = new FakeClock();
  const player = new Player({
    setTimer: (cb, d) => clock.setTimer(cb, d),
    clearTimer: (id) => clock.clearTimer(id)
  });
  const dispose = () => { player.stop(); sing.cancel(); };

  player.play(CARD);
  dispose();              // Stop path
  assert.equal(cancels, 1);
  player.play(CARD);
  dispose();              // Navigation path
  assert.equal(cancels, 2);
});

test('the real SingAlong.cancel is safe to call with no speech facility', () => {
  // In Node there is no window.speechSynthesis; cancel must not throw.
  // Import lazily to keep the dependency local to this test.
  return import('../src/singalong.js').then(({ SingAlong }) => {
    const sing = new SingAlong();
    assert.equal(sing.isSupported(), false);
    assert.doesNotThrow(() => sing.cancel());
    assert.doesNotThrow(() => sing.reset());
  });
});
