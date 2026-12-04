// measure-render.mjs
//
// Development tooling only; it never becomes a browser runtime dependency. It
// renders the primary demo card with the current arranger and voices (the same
// arrange.js and instruments.js modules the browser uses) and prints objective
// metrics of the render: duration in seconds, peak dBFS, RMS dBFS, and the
// clipped-sample count. No network, no sample packs.
//
// Usage:
//   node scripts/measure-render.mjs
//
// It renders SAMPLES[0] (the demo card: for Michael, from Sarah).

import { buildSong } from '../src/arrange.js';
import { renderSong } from '../src/instruments.js';
import { validateCard } from '../src/codec.js';
import { SAMPLES } from '../src/samples.js';

const SAMPLE_RATE = 44100;

function main() {
  const card = SAMPLES[0].card;
  const v = validateCard(card.name, card.message, card.sender);
  if (!v.ok) {
    console.error(`demo card did not validate: ${v.reason}`);
    process.exit(1);
  }

  const song = buildSong(v.card);
  const { left, right } = renderSong(song, { sampleRate: SAMPLE_RATE });
  const numFrames = Math.min(left.length, right.length);

  let peak = 0;
  let sumSquares = 0;
  let clipped = 0;
  for (let i = 0; i < numFrames; i++) {
    const l = left[i];
    const r = right[i];
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    sumSquares += l * l + r * r;
    if (Math.abs(l) >= 1 || Math.abs(r) >= 1) clipped++;
  }

  const durationSec = numFrames / SAMPLE_RATE;
  const rms = Math.sqrt(sumSquares / (numFrames * 2));
  const peakDb = peak > 0 ? 20 * Math.log10(peak) : -Infinity;
  const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -Infinity;

  const fmt = (x) => (Number.isFinite(x) ? x.toFixed(2) : '-inf');

  console.log('Signature Tune demo render metrics');
  console.log(`Card: ${card.name} (from ${card.sender})`);
  console.log(`Sample rate: ${SAMPLE_RATE} Hz`);
  console.log(`Duration: ${durationSec.toFixed(2)} s`);
  console.log(`Peak: ${fmt(peakDb)} dBFS`);
  console.log(`RMS: ${fmt(rmsDb)} dBFS`);
  console.log(`Clipped samples: ${clipped}`);
}

main();
