// instruments.js
//
// Pure, sample-accurate synthesis for Signature Tune. No DOM, no Web Audio, no
// network, no recorded samples. Every voice is generated from code so the
// browser and the offline Node renderer produce the same sound from the same
// arrangement.
//
// The public entry point is renderSong(song, { sampleRate }), which returns a
// stereo pair of Float32Array buffers. The master chain applies a synthesized
// convolution reverb, a stereo spread, a compressor, and a limiter, and keeps
// the peak below -1 dBFS with no clipping.

const TWO_PI = Math.PI * 2;

/** Convert a MIDI note number to frequency in hertz. */
function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Deterministic small PRNG (mulberry32) for reverb/percussion noise. */
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Add a music-box / celesta voice into a mono buffer at a sample offset.
 * FM/additive synthesis with inharmonic bell partials, a short metallic attack
 * transient, and a fast-decaying envelope. gain scales the whole voice.
 *
 * @param {Float32Array} buf mono output buffer
 * @param {number} startSample start index
 * @param {number} freq fundamental frequency (Hz)
 * @param {number} durSec note length in seconds
 * @param {number} sampleRate
 * @param {number} gain peak gain
 * @param {number} detuneCents micro-detune
 */
function addMusicBox(buf, startSample, freq, durSec, sampleRate, gain, detuneCents = 0) {
  const f = freq * 2 ** (detuneCents / 1200);
  // Inharmonic bell partials (ratio, relative amplitude). Music-box/celesta
  // character: strong fundamental, a bright inharmonic shimmer, quick decay.
  const partials = [
    [1.0, 1.0, 1.9],    // fundamental, slowest decay
    [2.01, 0.55, 3.2],  // slightly sharp octave
    [3.01, 0.32, 4.5],  // inharmonic
    [4.17, 0.18, 6.0],  // metallic
    [5.43, 0.10, 8.0],  // high shimmer
    [6.79, 0.06, 10.0]
  ];
  const total = Math.min(buf.length - startSample, Math.ceil((durSec + 0.6) * sampleRate));
  if (total <= 0) return;
  // Short attack transient (a few ms of filtered noise burst for the "ping").
  const attackSec = 0.004;
  const attackSamples = Math.floor(attackSec * sampleRate);
  for (let i = 0; i < total; i++) {
    const tSec = i / sampleRate;
    let s = 0;
    for (const [ratio, amp, decay] of partials) {
      s += amp * Math.sin(TWO_PI * f * ratio * tSec) * Math.exp(-decay * tSec);
    }
    // Attack transient: a quick bright click that fades in a few ms.
    if (i < attackSamples) {
      const env = 1 - i / attackSamples;
      s += 0.25 * env * Math.sin(TWO_PI * f * 7.1 * tSec);
    }
    // Overall amplitude envelope (quick rise, natural decay).
    const ampEnv = i < attackSamples
      ? i / attackSamples
      : Math.exp(-2.4 * (tSec - attackSec));
    buf[startSample + i] += gain * s * ampEnv;
  }
}

/**
 * Add a Karplus-Strong plucked-string note into a mono buffer. Used for the
 * bass line and the baroque chords (harpsichord-ish).
 *
 * @param {Float32Array} buf
 * @param {number} startSample
 * @param {number} freq
 * @param {number} durSec
 * @param {number} sampleRate
 * @param {number} gain
 * @param {number} seed deterministic noise seed
 * @param {number} damping 0..1 brightness (lower = brighter)
 */
function addPluck(buf, startSample, freq, durSec, sampleRate, gain, seed, damping = 0.5) {
  const n = Math.max(2, Math.round(sampleRate / freq));
  const rng = makeRng(seed);
  const line = new Float32Array(n);
  // Seed the delay line with a band-limited burst: smooth the raw noise once so
  // the initial excitation has no sample-to-sample clicks.
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const white = rng() * 2 - 1;
    prev = 0.5 * white + 0.5 * prev;
    line[i] = prev;
  }
  // Remove any DC so the pluck starts and ends near zero.
  let mean = 0;
  for (let i = 0; i < n; i++) mean += line[i];
  mean /= n;
  for (let i = 0; i < n; i++) line[i] -= mean;

  const total = Math.min(buf.length - startSample, Math.ceil((durSec + 0.3) * sampleRate));
  if (total <= 0) return;
  const blend = 0.5 - damping * 0.1; // ~0.45..0.5
  let idx = 0;
  const fadeIn = Math.min(64, Math.floor(total / 8)); // short click-free attack
  const fadeOut = Math.min(256, Math.floor(total / 6));
  for (let i = 0; i < total; i++) {
    const cur = line[idx];
    const nextIdx = (idx + 1) % n;
    const avg = blend * cur + (1 - blend) * line[nextIdx];
    line[idx] = avg * 0.996;
    const decayEnv = Math.exp(-2.0 * (i / sampleRate));
    let edge = 1;
    if (i < fadeIn) edge = i / fadeIn;
    else if (i > total - fadeOut) edge = Math.max(0, (total - i) / fadeOut);
    buf[startSample + i] += gain * cur * decayEnv * edge;
    idx = nextIdx;
  }
}

/**
 * Add a soft pad voice (two slightly detuned saw-ish tones through a gentle
 * low-pass, long attack and release).
 */
function addPad(buf, startSample, freq, durSec, sampleRate, gain) {
  const total = Math.min(buf.length - startSample, Math.ceil((durSec + 0.4) * sampleRate));
  if (total <= 0) return;
  const attack = 0.25 * sampleRate;
  const release = 0.35 * sampleRate;
  const sustain = total - release;
  let lp = 0;
  const lpCoef = 0.08; // low-pass for a soft pad
  for (let i = 0; i < total; i++) {
    const tSec = i / sampleRate;
    // Two detuned tones, summed, softened with a few harmonics.
    let s = 0;
    s += Math.sin(TWO_PI * freq * tSec);
    s += 0.7 * Math.sin(TWO_PI * freq * 1.003 * tSec);
    s += 0.4 * Math.sin(TWO_PI * freq * 2.0 * tSec);
    s *= 0.5;
    lp += lpCoef * (s - lp);
    let env;
    if (i < attack) env = i / attack;
    else if (i > sustain) env = Math.max(0, (total - i) / release);
    else env = 1;
    buf[startSample + i] += gain * lp * env;
  }
}

/**
 * Add a soft brushed percussion tick (filtered noise burst, short).
 */
function addPerc(buf, startSample, durSec, sampleRate, gain, seed) {
  const total = Math.min(buf.length - startSample, Math.ceil(durSec * sampleRate));
  if (total <= 0) return;
  const rng = makeRng(seed);
  let hp = 0;
  let prev = 0;
  let lp = 0;
  const fadeIn = Math.min(48, Math.floor(total / 6));
  for (let i = 0; i < total; i++) {
    const white = rng() * 2 - 1;
    // Band-pass: high-pass for a brushed character, then a light low-pass to
    // tame the sharpest edges so it reads as a shaker, not a spike.
    hp = 0.85 * (hp + white - prev);
    prev = white;
    lp += 0.4 * (hp - lp);
    const env = Math.exp(-28 * (i / sampleRate));
    const edge = i < fadeIn ? i / fadeIn : 1;
    buf[startSample + i] += gain * lp * env * edge;
  }
}

/**
 * Generate a short-hall convolution impulse response (mono) from decaying,
 * low-passed noise. Deterministic.
 */
function makeReverbIR(sampleRate, seconds = 1.6, seed = 0x5eed) {
  const len = Math.floor(seconds * sampleRate);
  const ir = new Float32Array(len);
  const rng = makeRng(seed);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const white = rng() * 2 - 1;
    lp += 0.2 * (white - lp); // low-pass: a darker, smoother tail
    const decay = Math.pow(1 - i / len, 2.5);
    ir[i] = lp * decay;
  }
  // Normalise IR energy so reverb level is predictable.
  let sum = 0;
  for (let i = 0; i < len; i++) sum += ir[i] * ir[i];
  const norm = sum > 0 ? 1 / Math.sqrt(sum) : 1;
  for (let i = 0; i < len; i++) ir[i] *= norm;
  return ir;
}

/**
 * Convolve a mono signal with an impulse response. O(n*m); the IR is short so
 * this stays tractable for a ~20 s song at 44.1 kHz with a block approach.
 * Returns a new buffer of length input.length + ir.length - 1 truncated to
 * input.length.
 */
function convolve(input, ir) {
  const out = new Float32Array(input.length);
  const irLen = ir.length;
  // Downsample the IR taps actually used: only keep meaningful taps to keep
  // the cost bounded. We stride the IR so convolution is ~ input.length * taps.
  const stride = Math.max(1, Math.floor(irLen / 2048));
  const taps = [];
  for (let k = 0; k < irLen; k += stride) {
    if (ir[k] !== 0) taps.push([k, ir[k] * stride]);
  }
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    if (x === 0) continue;
    for (let t = 0; t < taps.length; t++) {
      const j = i + taps[t][0];
      if (j >= out.length) break;
      out[j] += x * taps[t][1];
    }
  }
  return out;
}

/** Simple soft-knee compressor over a mono buffer, in place. */
function compress(buf, threshold, ratio) {
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    const a = Math.abs(x);
    if (a > threshold) {
      const over = a - threshold;
      const compressed = threshold + over / ratio;
      buf[i] = Math.sign(x) * compressed;
    }
  }
}

/** Soft limiter (tanh) and hard ceiling, in place. Keeps peak below ceiling. */
function limit(buf, ceiling) {
  for (let i = 0; i < buf.length; i++) {
    // tanh soft clip then enforce ceiling.
    let x = Math.tanh(buf[i] * 1.1);
    if (x > ceiling) x = ceiling;
    else if (x < -ceiling) x = -ceiling;
    buf[i] = x;
  }
}

/**
 * Render a song (from arrange.buildSong) to a stereo pair of Float32Array
 * buffers. All voices are synthesized; the master chain adds reverb, stereo
 * spread, compression, and limiting, with the peak kept below -1 dBFS.
 *
 * @param {{events:Array, totalMs:number}} song
 * @param {{sampleRate?:number, tailSec?:number}} [opts]
 * @returns {{left:Float32Array, right:Float32Array, sampleRate:number}}
 */
export function renderSong(song, opts = {}) {
  const sampleRate = opts.sampleRate || 44100;
  const tailSec = opts.tailSec != null ? opts.tailSec : 2.2; // reverb + release tail
  const totalSec = song.totalMs / 1000 + tailSec;
  const length = Math.ceil(totalSec * sampleRate);

  // Dry stems, kept separate so we can pan and set reverb sends per role.
  const lead = new Float32Array(length);   // music box lead (melody + refrain + cadence highs)
  const pluck = new Float32Array(length);  // bass + chords (harpsichord)
  const pad = new Float32Array(length);
  const perc = new Float32Array(length);
  const counter = new Float32Array(length); // refrain counter-melody

  let seedCounter = 0x1234;
  const nextSeed = () => (seedCounter = (seedCounter * 1664525 + 1013904223) >>> 0);

  for (const ev of song.events) {
    const startSample = Math.floor((ev.startMs / 1000) * sampleRate);
    if (startSample >= length) continue;
    const durSec = (ev.durationMs || 0) / 1000;
    const vel = ev.velocity != null ? ev.velocity : 0.8;
    const freq = ev.freq != null ? ev.freq : midiToFreq(ev.soundingMidi);

    switch (ev.role) {
      case 'name':
      case 'verse':
      case 'sender':
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.5 * vel, ev.detuneCents || 0);
        break;
      case 'refrain':
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.45 * vel, ev.detuneCents || 0);
        break;
      case 'counter':
        addMusicBox(counter, startSample, freq, durSec, sampleRate, 0.28 * vel, 0);
        break;
      case 'cadence':
        // Cadence uses both a soft lead and a pad-like body.
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.4 * vel, 0);
        addPad(pad, startSample, freq, durSec, sampleRate, 0.12 * vel);
        break;
      case 'bass':
        addPluck(pluck, startSample, freq, durSec, sampleRate, 0.55 * vel, nextSeed(), 0.3);
        break;
      case 'chord':
        addPluck(pluck, startSample, freq, durSec, sampleRate, 0.22 * vel, nextSeed(), 0.6);
        break;
      case 'pad':
        addPad(pad, startSample, freq, durSec, sampleRate, 0.18 * vel);
        break;
      case 'perc':
        addPerc(perc, startSample, durSec, sampleRate, 0.14 * vel, nextSeed());
        break;
      default:
        break;
    }
  }

  // Reverb send: a short hall on the lead, counter, and pad (not the dry perc).
  const ir = makeReverbIR(sampleRate, 1.6);
  const reverbInput = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    reverbInput[i] = lead[i] * 0.35 + counter[i] * 0.3 + pad[i] * 0.25 + pluck[i] * 0.12;
  }
  const wet = convolve(reverbInput, ir);

  // Stereo spread: lead slightly left-of-centre moving to centre, counter and
  // chords to the right, bass centred, pad wide. Constant per-role pan.
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const panInto = (src, pan, lw, rw) => {
    const l = Math.cos((pan + 1) * Math.PI / 4);
    const r = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < length; i++) {
      left[i] += src[i] * l * lw;
      right[i] += src[i] * r * rw;
    }
  };
  panInto(lead, -0.15, 1, 1);
  panInto(counter, 0.4, 1, 1);
  panInto(pluck, 0.1, 1, 1);
  panInto(pad, 0, 1.05, 1.05);
  panInto(perc, -0.25, 1, 1);
  // Reverb wet, spread wide.
  for (let i = 0; i < length; i++) {
    left[i] += wet[i] * 0.9 * 0.6;
    right[i] += wet[i] * 0.9 * 0.55;
  }

  // Master bus: gentle gain trim, compression, limiter below -1 dBFS.
  const ceiling = Math.pow(10, -1 / 20); // -1 dBFS ~= 0.891
  for (const ch of [left, right]) {
    for (let i = 0; i < ch.length; i++) ch[i] *= 0.8; // headroom trim
    compress(ch, 0.5, 3);
    limit(ch, ceiling);
  }

  return { left, right, sampleRate };
}

export { midiToFreq };
