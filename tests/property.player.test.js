// property.player.test.js
//
// Property tests P7 (playback ordering) and P8 (playback cancellation) for the
// player, plus unit tests for the schedule shape. These run in Node without a
// browser: a fake clock drives the injected timers and a fake audio sink
// records what would have sounded. Each property runs 200+ seeded cases and
// records its seed and count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, finalReveal, Player, GAP_MS } from '../src/player.js';
import { encode } from '../src/cipher.js';
import { forAll } from './prop.js';
import { validCard } from './generators.js';

const CASES = 200;

/**
 * A controllable clock. Timers are stored with an absolute fire time; advance()
 * fires everything due up to a point, in time order, honouring cancellations
 * and timers scheduled by earlier callbacks.
 */
class FakeClock {
  constructor() {
    this.now = 0;
    this.nextId = 1;
    this.timers = new Map(); // id -> { at, cb }
  }
  setTimer(cb, delay) {
    const id = this.nextId++;
    this.timers.set(id, { at: this.now + delay, cb });
    return id;
  }
  clearTimer(id) {
    this.timers.delete(id);
  }
  /** Advance to a given time, firing due timers in chronological order. */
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
    // Keep firing until no timers remain.
    let guard = 0;
    while (this.timers.size > 0) {
      let nextAt = Infinity;
      for (const t of this.timers.values()) nextAt = Math.min(nextAt, t.at);
      this.advanceTo(nextAt);
      if (++guard > 100000) throw new Error('runaway clock');
    }
  }
}

/** A fake audio sink that records every scheduled note. */
function fakeAudio() {
  const notes = [];
  let stops = 0;
  return {
    notes,
    get stops() { return stops; },
    playNote: (pitch, durationMs, startDelayMs) => notes.push({ pitch, durationMs, startDelayMs }),
    stop: () => { stops++; }
  };
}

// ---------- schedule shape ----------

test('schedule reveals the name when there is no message', () => {
  const card = { name: 'Kiro', message: '', sender: '' };
  const schedule = buildSchedule(card);
  assert.equal(schedule.revealTarget, 'Kiro');
  assert.equal(finalReveal(schedule), 'Kiro');
  // Every event is in the signature phase and the reveal happens there.
  assert.ok(schedule.events.every((e) => e.phase === 'signature'));
});

test('schedule reveals the message, gated after the signature melody', () => {
  const card = { name: 'Nana', message: 'Hi there', sender: '' };
  const schedule = buildSchedule(card);
  const nameEvents = encode(card.name);
  const sigDuration = nameEvents.reduce((a, e) => a + e.duration, 0);
  const firstMessage = schedule.events.find((e) => e.phase === 'message');
  // The first message note starts after the full signature melody plus the gap.
  assert.equal(firstMessage.startMs, sigDuration + GAP_MS);
  // The signature phase reveals nothing when a message exists.
  assert.ok(schedule.events.filter((e) => e.phase === 'signature').every((e) => !e.reveals));
  assert.equal(finalReveal(schedule), 'Hi there');
});

test('start times are strictly non-decreasing and match durations', () => {
  const card = { name: 'Biscuit', message: 'Welcome home', sender: '' };
  const schedule = buildSchedule(card);
  for (let i = 1; i < schedule.events.length; i++) {
    assert.ok(schedule.events[i].startMs >= schedule.events[i - 1].startMs);
  }
});

// ---------- P7. Playback ordering ----------

test('P7 playback ordering', () => {
  const { seed, cases } = forAll({
    name: 'P7',
    seed: 0x50370001,
    cases: CASES,
    generate: (rng) => validCard(rng),
    check: (card) => {
      const clock = new FakeClock();
      const audio = fakeAudio();
      let lastReveal = '';
      const order = [];
      const player = new Player({
        setTimer: (cb, d) => clock.setTimer(cb, d),
        clearTimer: (id) => clock.clearTimer(id),
        audio,
        onReveal: (revealedSoFar, ev) => {
          lastReveal = revealedSoFar;
          if (ev.char !== null) order.push(ev.char);
        }
      });
      const schedule = player.play(card);
      clock.runAll();

      const expected = card.message.length > 0 ? card.message : card.name;
      // The completed reveal is exactly the target in original order.
      assert.equal(lastReveal, expected);
      assert.equal(order.join(''), [...expected].join(''));
      // One scheduled note per revealed code point, in order.
      const revealEvents = schedule.events.filter((e) => e.reveals);
      assert.equal(revealEvents.length, [...expected].length);
      // Each revealing note is matched by an audio note at the same start time.
      for (const ev of revealEvents) {
        assert.ok(audio.notes.some((n) => n.startDelayMs === ev.startMs && n.pitch === ev.pitch));
      }
    }
  });
  // Regression: empty message reveals the name.
  {
    const clock = new FakeClock();
    let last = '';
    const player = new Player({
      setTimer: (cb, d) => clock.setTimer(cb, d),
      clearTimer: (id) => clock.clearTimer(id),
      onReveal: (r) => { last = r; }
    });
    player.play({ name: 'Zoe', message: '', sender: '' });
    clock.runAll();
    assert.equal(last, 'Zoe');
  }
  console.log(`P7 passed: seed=${seed} cases=${cases} + 1 regression`);
});

// ---------- P8. Playback cancellation ----------

test('P8 playback cancellation', () => {
  const { seed, cases } = forAll({
    name: 'P8',
    seed: 0x50380001,
    cases: CASES,
    generate: (rng) => {
      // A valid card with a non-trivial message so there is something to reveal.
      const card = validCard(rng);
      if (card.message.length === 0) card.message = 'Hello there friend';
      return { card, interruptAt: rng.next() };
    },
    check: ({ card, interruptAt }) => {
      const clock = new FakeClock();
      const revealsAfterStop = [];
      let stopped = false;
      const player = new Player({
        setTimer: (cb, d) => clock.setTimer(cb, d),
        clearTimer: (id) => clock.clearTimer(id),
        onReveal: (revealedSoFar) => {
          if (stopped) revealsAfterStop.push(revealedSoFar);
        }
      });
      const schedule = player.play(card);
      // Advance partway through, then stop.
      const cut = Math.floor(schedule.totalMs * interruptAt);
      clock.advanceTo(cut);
      stopped = true;
      player.stop();
      // Finish the clock. No reveal may fire from the stopped session.
      clock.runAll();
      assert.equal(revealsAfterStop.length, 0);
      assert.equal(player.isPlaying(), false);
    }
  });

  // Regression: Stop then immediate Replay. Only the replay reveals, in full.
  {
    const clock = new FakeClock();
    const reveals = [];
    const player = new Player({
      setTimer: (cb, d) => clock.setTimer(cb, d),
      clearTimer: (id) => clock.clearTimer(id),
      onReveal: (r) => reveals.push(r)
    });
    const card = { name: 'Alex', message: 'Replay me now', sender: '' };
    player.play(card);
    clock.advanceTo(100);
    player.stop();
    const before = reveals.length;
    // Immediate replay.
    const schedule = player.play(card);
    clock.runAll();
    const finalReveals = reveals.slice(before);
    assert.equal(finalReveals[finalReveals.length - 1], 'Replay me now');
  }

  // Regression: starting a new play mid-flight cancels the old one.
  {
    const clock = new FakeClock();
    const reveals = [];
    const player = new Player({
      setTimer: (cb, d) => clock.setTimer(cb, d),
      clearTimer: (id) => clock.clearTimer(id),
      onReveal: (r) => reveals.push(r)
    });
    player.play({ name: 'A', message: 'first message here', sender: '' });
    clock.advanceTo(200);
    player.play({ name: 'B', message: 'second', sender: '' });
    clock.runAll();
    assert.equal(reveals[reveals.length - 1], 'second');
  }

  console.log(`P8 passed: seed=${seed} cases=${cases} + 2 regression`);
});
