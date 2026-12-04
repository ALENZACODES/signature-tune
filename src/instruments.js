// instruments.js
//
// Pure, sample-accurate synthesis for Signature Tune. No DOM, no Web Audio, no
// network, no recorded samples. Every voice is generated from code so the
// browser and the offline Node renderer produce the same sound from the same
// arrangement.
//
// The public entry point is renderSong(song, { sampleRate }), which returns a
// stereo pair of Float32Array buffers. The master chain applies a light tilt EQ
// to lift the music-box lead and tame low-mid build-up, a synthesized short-hall
// reverb, a stereo spread, a compressor, and a soft limiter, and keeps the peak
// below -1 dBFS with no clipping.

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
 * Raised-cosine fade value in [0,1] for a sample index within a fade region.
 * Smooth start and end, so note boundaries never click.
 */
function cosFade(i, len) {
  if (len <= 0) return 1;
  const x = Math.min(1, Math.max(0, i / len));
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}

/**
 * Add a music-box / celesta voice into a mono buffer at a sample offset.
 *
 * Additive synthesis with a small set of inharmonic bell partials. The second
 * sound pass retunes the voice: the fundamental rings longer so a note sustains
 * and sits above the accompaniment, while the bright upper partials decay faster
 * (a struck-metal shimmer that settles into a clean tone). A very short
 * raised-cosine attack replaces the old noise-burst "ping", so there is no
 * click and the top is sweet rather than harsh.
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
  // (ratio, amplitude, decay-rate). A music box has a strong, fairly long
  // fundamental, a slightly sharp octave for the bell quality, and a few quiet
  // inharmonic partials that die quickly so the note opens bright and settles.
  const partials = [
    [1.0, 1.0, 1.1],    // fundamental, rings
    [2.0, 0.45, 1.8],   // octave body
    [3.01, 0.26, 2.8],  // slightly inharmonic
    [4.2, 0.17, 4.2],   // metallic shimmer
    [5.4, 0.11, 6.0],   // high sparkle
    [6.8, 0.06, 8.5],   // air
    [8.2, 0.03, 11.0]   // top shimmer
  ];
  // Let the fundamental ring out well past the written duration.
  const ringSec = Math.max(durSec + 0.9, 1.2);
  const total = Math.min(buf.length - startSample, Math.ceil(ringSec * sampleRate));
  if (total <= 0) return;
  const attackSamples = Math.max(8, Math.floor(0.006 * sampleRate)); // ~6 ms
  const releaseSamples = Math.min(total, Math.floor(0.03 * sampleRate));

  // Per-partial recurrences. A sinusoid sin(w*(i+1)) is generated from a
  // two-term recurrence, and the per-sample decay exp(-decay*t) by repeated
  // multiplication. This is numerically equivalent to evaluating the closed
  // form each sample but avoids a Math.sin and Math.exp per partial per sample,
  // which is the dominant render cost. Deterministic.
  const P = partials.length;
  const sinPrev = new Float64Array(P);  // sin(w * (i-1))
  const sinCur = new Float64Array(P);   // sin(w * i)
  const twoCos = new Float64Array(P);
  const amp = new Float64Array(P);
  const decayCur = new Float64Array(P); // exp(-decay * t_i)
  const decayStep = new Float64Array(P);
  const invSr = 1 / sampleRate;
  for (let p = 0; p < P; p++) {
    const w = TWO_PI * f * partials[p][0] * invSr;
    sinPrev[p] = Math.sin(-w); // sin(w * -1)
    sinCur[p] = 0;             // sin(w * 0)
    twoCos[p] = 2 * Math.cos(w);
    amp[p] = partials[p][1];
    decayCur[p] = 1;                               // exp(0)
    decayStep[p] = Math.exp(-partials[p][2] * invSr);
  }

  for (let i = 0; i < total; i++) {
    let s = 0;
    for (let p = 0; p < P; p++) {
      s += amp[p] * sinCur[p] * decayCur[p];
      // advance sinusoid: sin(w*(i+1)) = 2cos(w)*sin(w*i) - sin(w*(i-1))
      const next = twoCos[p] * sinCur[p] - sinPrev[p];
      sinPrev[p] = sinCur[p];
      sinCur[p] = next;
      decayCur[p] *= decayStep[p];
    }
    // Smooth attack in, smooth tail out; the body between is the partial decay.
    let env = 1;
    if (i < attackSamples) env = cosFade(i, attackSamples);
    else if (i > total - releaseSamples) env = cosFade(total - i, releaseSamples);
    buf[startSample + i] += gain * s * env;
  }
}

/**
 * Add a plucked note: a Karplus-Strong string blended with a short sine body.
 * Used for the chords. For the bass, addBass adds a dedicated sub layer.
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
  // Band-limited excitation: smooth the raw noise twice so there is no click.
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const white = rng() * 2 - 1;
    prev = 0.4 * white + 0.6 * prev;
    line[i] = prev;
  }
  let mean = 0;
  for (let i = 0; i < n; i++) mean += line[i];
  mean /= n;
  for (let i = 0; i < n; i++) line[i] -= mean;

  const total = Math.min(buf.length - startSample, Math.ceil((durSec + 0.4) * sampleRate));
  if (total <= 0) return;
  const blend = 0.5 - damping * 0.08;
  let idx = 0;
  const fadeIn = Math.min(96, Math.floor(total / 8));
  const fadeOut = Math.min(512, Math.floor(total / 4));
  for (let i = 0; i < total; i++) {
    const cur = line[idx];
    const nextIdx = (idx + 1) % n;
    const avg = blend * cur + (1 - blend) * line[nextIdx];
    line[idx] = avg * 0.996;
    const decayEnv = Math.exp(-2.4 * (i / sampleRate));
    let edge = 1;
    if (i < fadeIn) edge = cosFade(i, fadeIn);
    else if (i > total - fadeOut) edge = cosFade(total - i, fadeOut);
    buf[startSample + i] += gain * cur * decayEnv * edge;
    idx = nextIdx;
  }
}

/**
 * Add a warm plucked bass note: a short sine/triangle fundamental (the body
 * that was missing below 100 Hz) blended with a softly damped Karplus string
 * for definition, plus a touch of the octave so it reads on small speakers.
 */
function addBass(buf, startSample, freq, durSec, sampleRate, gain, seed) {
  const total = Math.min(buf.length - startSample, Math.ceil((durSec + 0.5) * sampleRate));
  if (total <= 0) return;
  // Sub body.
  const attack = Math.max(8, Math.floor(0.008 * sampleRate));
  const release = Math.min(total, Math.floor(0.12 * sampleRate));
  for (let i = 0; i < total; i++) {
    const tSec = i / sampleRate;
    // Fundamental plus a quiet octave for presence on small speakers.
    let s = Math.sin(TWO_PI * freq * tSec);
    s += 0.28 * Math.sin(TWO_PI * freq * 2 * tSec);
    // Light second-order softening (keeps it round, not buzzy).
    s = Math.tanh(s * 1.1) * 0.85;
    const bodyEnv = Math.exp(-1.8 * tSec);
    let edge = 1;
    if (i < attack) edge = cosFade(i, attack);
    else if (i > total - release) edge = cosFade(total - i, release);
    buf[startSample + i] += gain * 0.9 * s * bodyEnv * edge;
  }
  // A quiet string layer for attack definition.
  addPluck(buf, startSample, freq * 2, durSec * 0.6, sampleRate, gain * 0.18, seed, 0.35);
}

/**
 * Add a soft pad voice: three detuned tones through a gentle low-pass with a
 * slow chorus/vibrato so it breathes instead of sitting as a flat drone, and a
 * long raised-cosine attack and release.
 */
function addPad(buf, startSample, freq, durSec, sampleRate, gain, seed = 1) {
  const total = Math.min(buf.length - startSample, Math.ceil((durSec + 0.5) * sampleRate));
  if (total <= 0) return;
  const attack = Math.floor(0.4 * sampleRate);
  const release = Math.floor(0.5 * sampleRate);
  const sustainEnd = total - release;
  const rng = makeRng(seed);
  const vibRate = 4.5 + rng() * 1.5;   // slow movement, Hz
  const vibDepth = 0.004;              // +/-0.4% pitch, gentle
  const vibPhase = rng() * TWO_PI;
  let lp = 0;
  const lpCoef = 0.05; // darker pad so it stays under the lead
  for (let i = 0; i < total; i++) {
    const tSec = i / sampleRate;
    const vib = 1 + vibDepth * Math.sin(TWO_PI * vibRate * tSec + vibPhase);
    let s = 0;
    s += Math.sin(TWO_PI * freq * vib * tSec);
    s += 0.6 * Math.sin(TWO_PI * freq * 1.004 * vib * tSec);
    s += 0.3 * Math.sin(TWO_PI * freq * 2.0 * tSec);
    s *= 0.45;
    lp += lpCoef * (s - lp);
    let env;
    if (i < attack) env = cosFade(i, attack);
    else if (i > sustainEnd) env = cosFade(total - i, release);
    else env = 1;
    buf[startSample + i] += gain * lp * env;
  }
}

/**
 * Add a soft brushed percussion tick (band-passed noise burst, short). Second
 * pass: softer and shorter, so the pulse supports rather than masks the lead.
 */
function addPerc(buf, startSample, durSec, sampleRate, gain, seed) {
  const total = Math.min(buf.length - startSample, Math.ceil(durSec * sampleRate));
  if (total <= 0) return;
  const rng = makeRng(seed);
  let hp = 0;
  let prev = 0;
  let lp = 0;
  let lp2 = 0;
  const fadeIn = Math.min(96, Math.floor(total / 3));
  for (let i = 0; i < total; i++) {
    const white = rng() * 2 - 1;
    // Band-pass: high-pass for a brushed character, then two low-pass poles to
    // tame the sharpest edges so it reads as a soft shaker, not a spike.
    hp = 0.8 * (hp + white - prev);
    prev = white;
    lp += 0.3 * (hp - lp);
    lp2 += 0.3 * (lp - lp2);
    const env = Math.exp(-34 * (i / sampleRate));
    const edge = i < fadeIn ? cosFade(i, fadeIn) : 1;
    buf[startSample + i] += gain * lp2 * env * edge;
  }
}

/**
 * Deterministic algorithmic reverb (Schroeder/Freeverb style): four parallel
 * feedback comb filters, each with a one-pole damping low-pass inside the
 * feedback loop, summed and run through two series all-pass filters, with a
 * short pre-delay. It keeps a short-hall character at a small constant cost per
 * sample (no thousands of convolution taps) and is deterministic: the same
 * input always yields the same output. Mono in, mono out.
 *
 * @param {Float32Array} input mono reverb send
 * @param {number} sampleRate
 * @returns {Float32Array} mono wet signal, same length as input
 */
function algoReverb(input, sampleRate) {
  const n = input.length;
  const out = new Float32Array(n);

  // Comb filter delay lines (seconds), tuned for a short, warm hall. Feedback
  // and damping give a tail of roughly 1 to 1.4 s that settles smoothly.
  const combDelays = [0.0297, 0.0371, 0.0411, 0.0437];
  const feedback = 0.78;   // tail length
  const damping = 0.28;    // one-pole low-pass in the loop (darker tail)
  const preDelay = Math.floor(0.02 * sampleRate);

  const combs = combDelays.map((d) => ({
    buf: new Float32Array(Math.max(1, Math.floor(d * sampleRate))),
    idx: 0,
    lp: 0
  }));

  // Pre-delayed input, so the lead speaks before the tail arrives.
  const pre = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const src = i - preDelay;
    pre[i] = src >= 0 ? input[src] : 0;
  }

  // Parallel combs summed.
  for (let i = 0; i < n; i++) {
    let acc = 0;
    const x = pre[i];
    for (let c = 0; c < combs.length; c++) {
      const comb = combs[c];
      const y = comb.buf[comb.idx];
      acc += y;
      // One-pole damping low-pass inside the feedback loop.
      comb.lp = y * (1 - damping) + comb.lp * damping;
      comb.buf[comb.idx] = x + comb.lp * feedback;
      comb.idx = comb.idx + 1 >= comb.buf.length ? 0 : comb.idx + 1;
    }
    out[i] = acc * 0.25;
  }

  // Two series all-pass filters to diffuse the comb output into a smooth tail.
  const allpassDelays = [0.005, 0.0017];
  const apGain = 0.7;
  for (let a = 0; a < allpassDelays.length; a++) {
    const len = Math.max(1, Math.floor(allpassDelays[a] * sampleRate));
    const buf = new Float32Array(len);
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const bufOut = buf[idx];
      const x = out[i];
      const y = -x * apGain + bufOut;
      buf[idx] = x + bufOut * apGain;
      out[i] = y;
      idx = idx + 1 >= len ? 0 : idx + 1;
    }
  }

  // Normalise to a send level comparable to the old convolution reverb, so the
  // existing wet mix levels and the master chain keep the peak below -1 dBFS.
  for (let i = 0; i < n; i++) out[i] *= 0.9;
  return out;
}

/**
 * Gentle tilt EQ in place: thin the low-mid build-up, lift presence so the
 * music-box lead cuts through, and add a little air on top for sparkle. Three
 * one-pole filters isolate the low, presence, and air regions.
 */
function tiltEq(buf, sampleRate) {
  let lpLow = 0;    // ~220 Hz
  let lpPres = 0;   // ~2 kHz
  let lpAir = 0;    // ~5 kHz
  const cLow = 1 - Math.exp(-TWO_PI * 220 / sampleRate);
  const cPres = 1 - Math.exp(-TWO_PI * 2000 / sampleRate);
  const cAir = 1 - Math.exp(-TWO_PI * 5000 / sampleRate);
  const lowMidCut = 0.16;   // thin the mud a touch
  const presence = 0.28;    // lift the upper mids (sweet, not harsh)
  const air = 0.28;         // a little sparkle above ~5 kHz, kept gentle
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    lpLow += cLow * (x - lpLow);
    lpPres += cPres * (x - lpPres);
    lpAir += cAir * (x - lpAir);
    const pres = x - lpPres;   // energy above ~2 kHz
    const airBand = x - lpAir; // energy above ~5 kHz
    buf[i] = x - lowMidCut * lpLow + presence * pres + air * airBand;
  }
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
    let x = Math.tanh(buf[i] * 1.05);
    if (x > ceiling) x = ceiling;
    else if (x < -ceiling) x = -ceiling;
    buf[i] = x;
  }
}

/**
 * Fixed release and reverb tail added after a song's last event when rendering
 * to a buffer. The rendered duration of a song is `song.totalMs / 1000` plus
 * this tail. Exported so the offline renderer and the duration tests agree with
 * the default used here.
 * @type {number}
 */
export const RENDER_TAIL_SEC = 2.4;

/**
 * Render a song (from arrange.buildSong) to a stereo pair of Float32Array
 * buffers. All voices are synthesized; the master chain adds a tilt EQ, reverb,
 * stereo spread, compression, and limiting, with the peak kept below -1 dBFS.
 *
 * @param {{events:Array, totalMs:number}} song
 * @param {{sampleRate?:number, tailSec?:number}} [opts]
 * @returns {{left:Float32Array, right:Float32Array, sampleRate:number}}
 */
export function renderSong(song, opts = {}) {
  const sampleRate = opts.sampleRate || 44100;
  const tailSec = opts.tailSec != null ? opts.tailSec : RENDER_TAIL_SEC; // reverb + release tail
  const totalSec = song.totalMs / 1000 + tailSec;
  const length = Math.ceil(totalSec * sampleRate);

  // Dry stems, kept separate so we can pan and set reverb sends per role.
  const lead = new Float32Array(length);
  const bass = new Float32Array(length);
  const chord = new Float32Array(length);
  const pad = new Float32Array(length);
  const perc = new Float32Array(length);
  const counter = new Float32Array(length);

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
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.56 * vel, ev.detuneCents || 0);
        break;
      case 'sender':
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.44 * vel, ev.detuneCents || 0);
        break;
      case 'refrain':
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.5 * vel, ev.detuneCents || 0);
        break;
      case 'counter':
        addMusicBox(counter, startSample, freq, durSec, sampleRate, 0.22 * vel, 0);
        break;
      case 'cadence':
        addMusicBox(lead, startSample, freq, durSec, sampleRate, 0.42 * vel, 0);
        addPad(pad, startSample, freq, durSec, sampleRate, 0.1 * vel, nextSeed());
        break;
      case 'bass':
        addBass(bass, startSample, freq, durSec, sampleRate, 0.44 * vel, nextSeed());
        break;
      case 'chord':
        addPluck(chord, startSample, freq, durSec, sampleRate, 0.16 * vel, nextSeed(), 0.7);
        break;
      case 'pad':
        addPad(pad, startSample, freq, durSec, sampleRate, 0.15 * vel, nextSeed());
        break;
      case 'perc':
        addPerc(perc, startSample, durSec, sampleRate, 0.1 * vel, nextSeed());
        break;
      default:
        break;
    }
  }

  // Reverb send: a short hall on the lead, counter, and pad (less on chords,
  // none on bass or perc so the low end and pulse stay tight).
  const reverbInput = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    reverbInput[i] = lead[i] * 0.3 + counter[i] * 0.28 + pad[i] * 0.2 + chord[i] * 0.08;
  }
  const wet = algoReverb(reverbInput, sampleRate);

  // Stereo spread. Lead slightly left of centre, counter and chords right, bass
  // centred and mono (low end stays solid), pad wide, perc gently left.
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
  panInto(lead, -0.12, 1, 1);
  panInto(counter, 0.38, 1, 1);
  panInto(chord, 0.22, 1, 1);
  panInto(bass, 0, 1, 1);       // centred
  panInto(pad, 0, 1.06, 1.06);  // wide
  panInto(perc, -0.2, 1, 1);
  for (let i = 0; i < length; i++) {
    left[i] += wet[i] * 0.55;
    right[i] += wet[i] * 0.5;
  }

  // Master bus: tilt EQ to lift the lead and thin the low-mids, gentle
  // compression, soft limiter below -1 dBFS.
  const ceiling = Math.pow(10, -1 / 20); // -1 dBFS ~= 0.891
  for (const ch of [left, right]) {
    tiltEq(ch, sampleRate);
    for (let i = 0; i < ch.length; i++) ch[i] *= 0.82; // headroom trim
    compress(ch, 0.55, 2.5);
    limit(ch, ceiling);
  }

  return { left, right, sampleRate };
}

export { midiToFreq };
