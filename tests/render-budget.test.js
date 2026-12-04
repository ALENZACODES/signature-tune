// render-budget.test.js
//
// R14 responsive playback, the render side. The demo Michael Smith card must
// render fast, deterministically, stay below -1 dBFS, and the quiet intro must
// sit within about 10 dB of the body of the song. These are measured on the
// real renderSong, the same function the browser and the worker call.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSong } from '../src/arrange.js';
import { renderSong } from '../src/instruments.js';
import { validateCard } from '../src/codec.js';

const CEIL = Math.pow(10, -1 / 20); // -1 dBFS ~= 0.891

function demoSong() {
  const v = validateCard('Michael Smith', 'I love you Michael Smith, you are my all', 'Sarah');
  assert.ok(v.ok);
  return buildSong(v.card);
}

function peak(...bufs) {
  let p = 0;
  for (const buf of bufs) {
    for (let i = 0; i < buf.length; i++) {
      const a = Math.abs(buf[i]);
      if (a > p) p = a;
    }
  }
  return p;
}

function rmsDb(buf, a, b) {
  let s = 0;
  let n = 0;
  for (let i = a; i < b && i < buf.length; i++) { s += buf[i] * buf[i]; n++; }
  const r = Math.sqrt(s / Math.max(1, n));
  return 20 * Math.log10(r + 1e-12);
}

test('renderSong for the demo card at 44.1 kHz completes well under 1500 ms', () => {
  const song = demoSong();
  // Warm up once so the measurement is steady state, then take the best of three.
  renderSong(song, { sampleRate: 44100 });
  let best = Infinity;
  for (let i = 0; i < 3; i++) {
    const t = process.hrtime.bigint();
    renderSong(song, { sampleRate: 44100 });
    const ms = Number(process.hrtime.bigint() - t) / 1e6;
    if (ms < best) best = ms;
  }
  console.log(`render-budget: demo render best of 3 = ${best.toFixed(1)} ms`);
  assert.ok(best < 1500, `renderSong took ${best.toFixed(1)} ms, must be < 1500 ms`);
});

test('rendering the demo card is deterministic (two renders are identical)', () => {
  const song = demoSong();
  const a = renderSong(song, { sampleRate: 44100 });
  const b = renderSong(song, { sampleRate: 44100 });
  assert.equal(a.left.length, b.left.length);
  assert.equal(a.right.length, b.right.length);
  for (let i = 0; i < a.left.length; i++) {
    assert.equal(a.left[i], b.left[i]);
    assert.equal(a.right[i], b.right[i]);
  }
});

test('the demo render peak stays below -1 dBFS and never clips', () => {
  const song = demoSong();
  const { left, right } = renderSong(song, { sampleRate: 44100 });
  const p = peak(left, right);
  assert.ok(p <= CEIL, `peak ${p} must be <= ${CEIL} (-1 dBFS)`);
  for (const ch of [left, right]) {
    for (let i = 0; i < ch.length; i++) {
      assert.ok(ch[i] > -1 && ch[i] < 1, 'no sample may clip');
    }
  }
});

test('the quiet intro is within about 10 dB of the body average', () => {
  const song = demoSong();
  const { left, right, sampleRate } = renderSong(song, { sampleRate: 44100 });
  const mono = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) mono[i] = (left[i] + right[i]) / 2;
  const introEnd = Math.floor(3.8 * sampleRate);
  const introDb = rmsDb(mono, 0, introEnd);
  const bodyDb = rmsDb(mono, introEnd, mono.length);
  const gap = Math.abs(bodyDb - introDb);
  console.log(`render-budget: intro ${introDb.toFixed(2)} dB, body ${bodyDb.toFixed(2)} dB, gap ${gap.toFixed(2)} dB`);
  assert.ok(gap <= 10, `intro/body RMS gap ${gap.toFixed(2)} dB must be <= 10 dB`);
});
