// render-song.mjs
//
// Offline song renderer for Signature Tune. Development tooling only; it never
// becomes a browser runtime dependency. It imports the same arrange.js and
// instruments.js modules the browser uses, so the studio render and the
// in-browser render share one arrangement and one set of voices.
//
// It writes 44.1 kHz stereo 16-bit PCM WAV files. No network, no sample packs.
//
// Usage:
//   node scripts/render-song.mjs                 # render the samples to /tmp
//   node scripts/render-song.mjs --mp3 media/    # render the samples to MP3 in
//                                                # media/, plus media/durations.json
//   node scripts/render-song.mjs OUT NAME|MSG|FROM
//     e.g. node scripts/render-song.mjs /tmp/x.wav "Ada" "Hello" "Me"
//
// With no arguments it renders the first sample (the demo) to
// /tmp/signature-tune-demo.wav and all samples to /tmp/signature-tune-samples/.
//
// The --mp3 mode renders each sample to a temporary WAV in /tmp, converts it to
// a small MP3 with the system ffmpeg (libmp3lame -q:a 4, all metadata stripped
// with -map_metadata -1 and only an artist tag of "John Khan"), writes the three
// media/*.mp3 files and media/durations.json, and deletes the temporary WAVs.

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { buildSong } from '../src/arrange.js';
import { renderSong, RENDER_TAIL_SEC } from '../src/instruments.js';
import { validateCard } from '../src/codec.js';
import { SAMPLES } from '../src/samples.js';

const SAMPLE_RATE = 44100;

/**
 * Encode a stereo pair of Float32Array buffers as a 16-bit PCM WAV file.
 * @param {Float32Array} left
 * @param {Float32Array} right
 * @param {number} sampleRate
 * @returns {Buffer}
 */
function encodeWav(left, right, sampleRate) {
  const numFrames = Math.min(left.length, right.length);
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16);          // PCM fmt chunk size
  buffer.writeUInt16LE(1, 20);           // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bytesPerSample * 8, 34);
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  const toPcm = (x) => {
    const clamped = Math.max(-1, Math.min(1, x));
    return Math.round(clamped * 32767);
  };
  for (let i = 0; i < numFrames; i++) {
    buffer.writeInt16LE(toPcm(left[i]), offset); offset += 2;
    buffer.writeInt16LE(toPcm(right[i]), offset); offset += 2;
  }
  return buffer;
}

/**
 * Render a validated card to a WAV file and print a short peak report.
 * @param {{name:string,message:string,sender:string}} card
 * @param {string} outPath
 */
function renderCard(card, outPath) {
  const v = validateCard(card.name, card.message, card.sender);
  if (!v.ok) {
    console.error(`skip ${outPath}: ${v.reason}`);
    return;
  }
  const song = buildSong(v.card);
  const { left, right } = renderSong(song, { sampleRate: SAMPLE_RATE });
  const wav = encodeWav(left, right, SAMPLE_RATE);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, wav);

  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const peakDb = peak > 0 ? (20 * Math.log10(peak)).toFixed(2) : '-inf';
  const durSec = (left.length / SAMPLE_RATE).toFixed(2);
  console.log(`wrote ${outPath}  dur=${durSec}s  peak=${peakDb} dBFS`);
}

// The three sample MP3 file names, in sample order.
const MP3_NAMES = [
  '01-for-michael.mp3',
  '02-birthday-card.mp3',
  '03-thank-you-note.mp3'
];

const FFMPEG = '/usr/bin/ffmpeg';

/**
 * Render every sample to a small MP3 in outDir and write outDir/durations.json.
 * Each sample is rendered to a temporary WAV in the OS temp dir, converted with
 * ffmpeg, and the WAV is deleted. The durations manifest records the rendered
 * song duration of each file (song length plus the fixed release tail).
 * @param {string} outDir
 */
function renderMp3s(outDir) {
  const dir = resolve(outDir);
  mkdirSync(dir, { recursive: true });
  const samples = [];

  SAMPLES.forEach((s, i) => {
    const card = s.card;
    const v = validateCard(card.name, card.message, card.sender);
    if (!v.ok) {
      console.error(`skip ${MP3_NAMES[i]}: ${v.reason}`);
      return;
    }
    const song = buildSong(v.card);
    const { left, right } = renderSong(song, { sampleRate: SAMPLE_RATE });
    const wav = encodeWav(left, right, SAMPLE_RATE);
    const numFrames = Math.min(left.length, right.length);
    const durationSec = Number((numFrames / SAMPLE_RATE).toFixed(3));

    const tmpWav = join(tmpdir(), `signature-tune-${MP3_NAMES[i]}.wav`);
    writeFileSync(tmpWav, wav);

    const mp3Path = join(dir, MP3_NAMES[i]);
    const args = [
      '-y',
      '-i', tmpWav,
      '-map_metadata', '-1',          // strip all source metadata
      '-metadata', 'artist=John Khan', // set only the artist tag
      '-codec:a', 'libmp3lame',
      '-q:a', '4',                     // small VBR file
      '-bitexact',                     // no ffmpeg encoder stamp in the file
      mp3Path
    ];
    const res = spawnSync(FFMPEG, args, { stdio: 'inherit' });
    rmSync(tmpWav, { force: true });
    if (res.status !== 0) {
      console.error(`ffmpeg failed for ${MP3_NAMES[i]} (status ${res.status})`);
      process.exit(1);
    }

    console.log(`wrote ${mp3Path}  dur=${durationSec}s`);
    samples.push({ file: MP3_NAMES[i], title: s.title, durationSec });
  });

  const manifestPath = join(dir, 'durations.json');
  const manifest = {
    note: 'Rendered song duration in seconds (song length plus the release tail). Written by scripts/render-song.mjs.',
    tailSec: RENDER_TAIL_SEC,
    samples
  };
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`wrote ${manifestPath}`);
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--mp3') {
    const outDir = args[1] || 'media/';
    renderMp3s(outDir);
    return;
  }
  if (args.length >= 2) {
    const [outPath, name, message = '', sender = ''] = args;
    renderCard({ name, message, sender }, outPath);
    return;
  }
  // Default: render the demo and all samples.
  renderCard(SAMPLES[0].card, '/tmp/signature-tune-demo.wav');
  SAMPLES.forEach((s, i) => {
    const slug = s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    renderCard(s.card, `/tmp/signature-tune-samples/${String(i + 1).padStart(2, '0')}-${slug}.wav`);
  });
}

main();
