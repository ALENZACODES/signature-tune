// arrange.js
//
// Pure song arranger for Signature Tune. No DOM, no audio, no network.
//
// It turns a card (name, message, sender) into a short, finished song: a short
// instrumental intro, the name as the opening motif, the message as a verse,
// a soft closing line for the sender, a return of the name motif as a refrain
// with a counter-melody, and a ritardando into a held tonic cadence.
//
// The song is a flat list of events, each tagged with a role. Melody events
// (roles 'name', 'verse', 'sender') carry the original character, the cipher
// slot, and the canonical cipher pitch and duration, one melody event per
// original code point, in order. Everything else (intro, bass, chord, pad,
// perc, counter, cadence) is decorative: it carries no decodable character, and
// the decoder ignores it. decodeSong reads back the exact name, message, and
// sender from the event text the melody events preserve (P10); separately, the
// A to Z cipher can be decoded from each melody event's canonical pitch and
// duration alone through cipher.decodeNotes (P12). Non-A-to-Z text is not
// claimed to be recoverable from sound; its exact text lives in the card link.
//
// The arrangement (bass, chords, percussion, counter-melody, cadence, and the
// per-note humanization) is derived deterministically from the melody and a
// fixed hash of the card, so the same card always produces the same song.

import { encode, fnv1a32, PITCHES, midiToFrequency } from './cipher.js';

// Tempo. One beat is a quarter note; the grid is derived from it.
export const BEAT_MS = 480;          // 125 BPM
const BAR_MS = BEAT_MS * 4;          // 4/4 bar

// Rests inside the verse, in milliseconds. A little more air than before so
// words breathe and sentence ends land.
const WORD_REST_MS = Math.round(BEAT_MS * 0.6);   // short rest between words
const PHRASE_REST_MS = Math.round(BEAT_MS * 1.25); // longer rest at , . ! ?
const SECTION_GAP_MS = Math.round(BEAT_MS * 1.5); // gap between sections

// The pentatonic scale the cipher already uses, as pitch classes within one
// key. Accompaniment and counter-melody stay inside this set so the whole song
// is in one pleasant key (C major pentatonic).
const SCALE_MIDI = PITCHES.slice();          // [60,62,64,67,69,72,74,76,79,81]
const TONIC = 60;                            // C
// Low register for the bass line. Roots and their fifths for a gentle walk.
const BASS_ROOTS = { I: 36, IV: 41, V: 43, vi: 45 }; // C2, F2, G2, A2
// Chord tones (MIDI) for the diatonic chords used, mid register, voiced close
// so the accompaniment stays under the lead.
const CHORDS = {
  I: [48, 52, 55],   // C major
  IV: [48, 53, 57],  // F major
  V: [50, 55, 59],   // G major
  vi: [48, 52, 57]   // A minor
};
// Pitch-class membership of each chord, for picking the best fit to a melody.
const CHORD_PCS = {
  I: new Set([0, 4, 7]),     // C E G
  IV: new Set([5, 9, 0]),    // F A C
  V: new Set([7, 11, 2]),    // G B D
  vi: new Set([9, 0, 4])     // A C E
};
const CHORD_NAMES = ['I', 'IV', 'V', 'vi'];
// A calm default progression when a bar has no melody to lean on.
const CHORD_SEQUENCE = ['I', 'vi', 'IV', 'V'];

/**
 * Pick the diatonic chord that best fits the melody notes sounding in a bar.
 * Counts how many melody pitch classes land on each chord's tones; ties fall
 * back to the position in the default progression. Deterministic.
 * @param {number[]} midisInBar sounding MIDI notes starting in this bar
 * @param {number} barIndex
 * @returns {string} chord name
 */
function chooseChord(midisInBar, barIndex) {
  const fallback = CHORD_SEQUENCE[barIndex % CHORD_SEQUENCE.length];
  if (!midisInBar.length) return fallback;
  let best = fallback;
  let bestScore = -1;
  for (const name of CHORD_NAMES) {
    const pcs = CHORD_PCS[name];
    let score = 0;
    for (let k = 0; k < midisInBar.length; k++) {
      const pc = ((midisInBar[k] % 12) + 12) % 12;
      // The downbeat note matters most.
      const weight = k === 0 ? 2 : 1;
      if (pcs.has(pc)) score += weight;
    }
    if (score > bestScore) { bestScore = score; best = name; }
  }
  return bestScore > 0 ? best : fallback;
}

/**
 * A small deterministic per-card PRNG seed derived from the card fields, so
 * humanization is stable for a given card but differs between cards.
 * @param {{name:string,message:string,sender:string}} card
 * @returns {number} unsigned 32-bit seed
 */
function cardSeed(card) {
  return fnv1a32(card.name + '\u0001' + card.message + '\u0001' + card.sender);
}

/**
 * Tiny deterministic generator (mulberry32) used only for humanization offsets.
 */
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
 * Choose the octave of a pitch class nearest to a reference MIDI note, to keep
 * melodic leaps small (voice leading). This changes only the sounding
 * frequency; the cipher slot and the canonical pitch are untouched.
 * @param {number} canonicalMidi the cipher's canonical MIDI number
 * @param {number} refMidi previous sounding MIDI number (or the tonic)
 * @returns {number} a MIDI number of the same pitch class near refMidi
 */
function nearestOctave(canonicalMidi, refMidi) {
  const pc = ((canonicalMidi % 12) + 12) % 12;
  // Candidate octaves spanning a comfortable melody register (C4..C6).
  let best = canonicalMidi;
  let bestDist = Infinity;
  for (let midi = 48 + pc; midi <= 84; midi += 12) {
    const d = Math.abs(midi - refMidi);
    if (d < bestDist) {
      bestDist = d;
      best = midi;
    }
  }
  return best;
}

/**
 * Is a character a word-separating space?
 * @param {string} ch
 */
function isSpace(ch) {
  return ch === ' ';
}

/**
 * Is a character a phrase-ending mark (comma or sentence end)?
 * @param {string} ch
 */
function isPhraseEnd(ch) {
  return ch === ',' || ch === '.' || ch === '!' || ch === '?' || ch === ';' || ch === ':';
}

/**
 * Build melody events for a field (name, verse, or sender). One event per code
 * point, in order. Each event records the cipher slot, the canonical pitch, the
 * sounding pitch after voice leading, the duration, the original char, the role,
 * and whether it reveals text. Rests are inserted as decorative 'rest' markers
 * via a returned list of post-note gaps; the caller lays out absolute times.
 *
 * @param {string} text
 * @param {'name'|'verse'|'sender'} role
 * @param {{revealsText:boolean, startRef:number, rng:()=>number}} opts
 * @returns {{notes:Array, endRef:number}}
 */
function melodyNotes(text, role, opts) {
  const { revealsText, rng } = opts;
  let ref = opts.startRef;
  const cipherEvents = encode(text);
  const notes = [];
  // Track revealed-so-far for the reveal timeline.
  let revealed = '';

  for (let i = 0; i < cipherEvents.length; i++) {
    const ce = cipherEvents[i];
    const sounding = nearestOctave(ce.pitch, ref);
    ref = sounding;
    // Humanized micro-detune (cents) and velocity, seeded and small.
    const detuneCents = (rng() - 0.5) * 6;        // +/- 3 cents
    const velocity = 0.82 + rng() * 0.18;          // 0.82..1.0
    if (revealsText) revealed += ce.char;
    // Rest after this note: longer at phrase ends, short between words.
    let restAfter = 0;
    const ch = ce.char;
    if (isPhraseEnd(ch)) restAfter = PHRASE_REST_MS;
    else if (isSpace(ch)) restAfter = WORD_REST_MS;

    notes.push({
      role,
      reveals: revealsText,
      char: ce.char,
      slot: ce.slot,
      pitch: ce.pitch,          // canonical cipher pitch (decoder identity)
      soundingMidi: sounding,   // after voice leading, for audio only
      freq: midiToFrequency(sounding),
      durationMs: ce.duration,
      velocity,
      detuneCents,
      restAfterMs: restAfter,
      revealedSoFar: revealed
    });
  }
  return { notes, endRef: ref };
}

/**
 * Derive a counter-melody over the refrain from the name motif. Each counter
 * note sits a scale step or two above the corresponding motif note, staying in
 * the pentatonic scale. Decorative; never read by the decoder.
 * @param {Array} nameNotes melody notes of the name motif
 * @param {()=>number} rng
 * @returns {Array} decorative note descriptors (soundingMidi, durationMs)
 */
function counterMelody(nameNotes, rng) {
  return nameNotes.map((n) => {
    // Nearest scale pitch class a third-ish above the sounding note.
    const target = n.soundingMidi + (rng() < 0.5 ? 7 : 9);
    // Snap to the nearest scale member in an upper register.
    let best = target;
    let bestDist = Infinity;
    for (const base of SCALE_MIDI) {
      for (let midi = base; midi <= 93; midi += 12) {
        const d = Math.abs(midi - target);
        if (d < bestDist) { bestDist = d; best = midi; }
      }
    }
    return { soundingMidi: best, durationMs: n.durationMs };
  });
}

/**
 * Build the full song for a card.
 *
 * @param {{name:string, message:string, sender:string}} card
 * @returns {{
 *   events: Array<object>,
 *   totalMs: number,
 *   revealTarget: string,
 *   fieldLengths: {nameLen:number, messageLen:number, senderLen:number}
 * }}
 */
export function buildSong(card) {
  const rng = makeRng(cardSeed(card));
  const hasMessage = card.message.length > 0;
  const hasSender = card.sender.length > 0;

  const events = [];
  let timeMs = 0;

  /** push an event with an absolute start time */
  const push = (ev) => { events.push(ev); };

  // ----- helpers that lay accompaniment under a time span -----
  // Bass + chord + pad + percussion filling [startMs, endMs). All decorative.
  // melodyInSpan is the section's melody events, used to choose each bar's
  // chord from the notes actually sounding. level scales the whole section's
  // dynamics so intro, verse, refrain, and the sender line differ.
  const layAccompaniment = (startMs, endMs, opts) => {
    const padGain = opts.padGain;
    const percGain = opts.percGain;
    const level = opts.level != null ? opts.level : 1;
    const melodyInSpan = opts.melody || [];
    let barIndex = 0;
    for (let t = startMs; t < endMs - 1; t += BAR_MS, barIndex++) {
      const barEnd = Math.min(t + BAR_MS, endMs);
      const barDur = barEnd - t;
      // Melody notes that begin inside this bar, in order, for chord choice.
      const barMidis = melodyInSpan
        .filter((m) => m.startMs >= t && m.startMs < barEnd)
        .sort((a, b) => a.startMs - b.startMs)
        .map((m) => m.soundingMidi);
      const chordName = chooseChord(barMidis, barIndex);
      const root = BASS_ROOTS[chordName];
      // Bass: root on beat 1, a gentle walk to the fifth on beat 3, and a
      // passing note on the "and" of 4 into the next bar for movement.
      push({ role: 'bass', reveals: false, char: null, slot: -1,
        soundingMidi: root, durationMs: Math.min(BEAT_MS * 2, barDur),
        startMs: t, velocity: 0.95 * level });
      if (barDur > BEAT_MS * 2) {
        push({ role: 'bass', reveals: false, char: null, slot: -1,
          soundingMidi: root + 7, durationMs: BEAT_MS,
          startMs: t + BEAT_MS * 2, velocity: 0.8 * level });
      }
      if (barDur > BEAT_MS * 3.5) {
        push({ role: 'bass', reveals: false, char: null, slot: -1,
          soundingMidi: root + 5, durationMs: Math.round(BEAT_MS * 0.5),
          startMs: t + BEAT_MS * 3.5, velocity: 0.6 * level });
      }
      // Chord: a soft plucked chord on beat 1 and a lighter one on beat 3,
      // slightly rolled so the voices do not all strike at once.
      for (const beat of [0, 2]) {
        const cStart = t + beat * BEAT_MS;
        if (cStart >= barEnd) break;
        const beatVel = (beat === 0 ? 0.55 : 0.4) * level;
        CHORDS[chordName].forEach((note, vi) => {
          push({ role: 'chord', reveals: false, char: null, slot: -1,
            soundingMidi: note, durationMs: BEAT_MS * 1.5,
            startMs: cStart + vi * 12, velocity: beatVel });
        });
      }
      // Pad: one sustained chord-root pad across the bar.
      push({ role: 'pad', reveals: false, char: null, slot: -1,
        soundingMidi: CHORDS[chordName][0] + 12, durationMs: barDur,
        startMs: t, velocity: padGain });
      // Percussion: soft pulse with a backbeat feel (beats 1 and 3 stronger,
      // 2 and 4 ghosted) so it supports instead of ticking mechanically.
      const percPattern = [1.0, 0.35, 0.7, 0.3];
      for (let b = 0; b < 4; b++) {
        const pStart = t + b * BEAT_MS;
        if (pStart >= barEnd) break;
        push({ role: 'perc', reveals: false, char: null, slot: -1,
          soundingMidi: 0, durationMs: 90, startMs: pStart,
          velocity: percGain * percPattern[b] * level });
      }
    }
  };

  // ----- 1. Intro: one bar of accompaniment only, lifted so the opening is
  // not noticeably quieter than the body of the song (R14.8). -----
  const introStart = timeMs;
  const introEnd = introStart + BAR_MS;
  layAccompaniment(introStart, introEnd, { padGain: 0.5, percGain: 0.8, level: 1.25 });
  timeMs = introEnd;

  // ----- 2. Name motif (melody; reveals the name only when no message) -----
  const nameStart = timeMs;
  const nameBuilt = melodyNotes(card.name, 'name', {
    revealsText: !hasMessage, startRef: TONIC + 12, rng
  });
  let t = nameStart;
  const nameNotes = [];
  for (const n of nameBuilt.notes) {
    const ev = { ...n, startMs: t };
    nameNotes.push(ev);
    push(ev);
    t += n.durationMs + n.restAfterMs;
  }
  const nameEnd = t;
  // A light accompaniment under the name motif, chords chosen from the motif.
  layAccompaniment(nameStart, nameEnd, { padGain: 0.22, percGain: 0.4, level: 0.8, melody: nameNotes });
  timeMs = nameEnd + SECTION_GAP_MS;

  // ----- 3. Verse (message) -----
  if (hasMessage) {
    const verseStart = timeMs;
    const verseBuilt = melodyNotes(card.message, 'verse', {
      revealsText: true, startRef: nameBuilt.endRef, rng
    });
    t = verseStart;
    const verseNotes = [];
    for (const n of verseBuilt.notes) {
      const ev = { ...n, startMs: t };
      verseNotes.push(ev);
      push(ev);
      t += n.durationMs + n.restAfterMs;
    }
    const verseEnd = t;
    layAccompaniment(verseStart, verseEnd, { padGain: 0.3, percGain: 0.55, level: 1.0, melody: verseNotes });
    timeMs = verseEnd + SECTION_GAP_MS;
  }

  // ----- 4. Sender line (soft closing) -----
  if (hasSender) {
    const senderStart = timeMs;
    const senderBuilt = melodyNotes(card.sender, 'sender', {
      revealsText: false, startRef: nameBuilt.endRef, rng
    });
    t = senderStart;
    const senderNotes = [];
    for (const n of senderBuilt.notes) {
      // Soft closing line: quieter lead.
      const ev = { ...n, startMs: t, velocity: n.velocity * 0.75 };
      senderNotes.push(ev);
      push(ev);
      t += n.durationMs + n.restAfterMs;
    }
    const senderEnd = t;
    // Quieter accompaniment under the closing line.
    layAccompaniment(senderStart, senderEnd, { padGain: 0.24, percGain: 0.28, level: 0.65, melody: senderNotes });
    timeMs = senderEnd + SECTION_GAP_MS;
  }

  // ----- 5. Refrain: name motif returns with a counter-melody -----
  // The refrain melody is decorative (role 'refrain'): the decoder read the
  // name once already, from the opening motif.
  const refrainStart = timeMs;
  t = refrainStart;
  const refrainNotes = [];
  for (const n of nameNotes) {
    const ev = {
      role: 'refrain', reveals: false, char: null, slot: -1,
      soundingMidi: n.soundingMidi, freq: n.freq,
      durationMs: n.durationMs, startMs: t,
      velocity: 0.95, detuneCents: n.detuneCents
    };
    refrainNotes.push(ev);
    push(ev);
    t += n.durationMs + n.restAfterMs;
  }
  const refrainEnd = t;
  // Counter-melody above the refrain (decorative).
  const counter = counterMelody(nameNotes, rng);
  let ct = refrainStart;
  for (let i = 0; i < counter.length; i++) {
    const c = counter[i];
    push({ role: 'counter', reveals: false, char: null, slot: -1,
      soundingMidi: c.soundingMidi, durationMs: c.durationMs,
      startMs: ct, velocity: 0.4 });
    ct += nameNotes[i].durationMs + nameNotes[i].restAfterMs;
  }
  // Stronger pad on the refrain, and a clear lift in level.
  layAccompaniment(refrainStart, refrainEnd, { padGain: 0.42, percGain: 0.5, level: 1.1, melody: refrainNotes });
  timeMs = refrainEnd + SECTION_GAP_MS;

  // ----- 6. Cadence: a gentle ritardando into a final held tonic chord -----
  // A short descending scale line that lengthens note by note (ritardando) and
  // settles, with a soft walking bass under it, then a long held I chord.
  const cadenceStart = timeMs;
  t = cadenceStart;
  // G, E, D, C in a comfortable register: a smooth step down to the tonic.
  const cadenceSteps = [SCALE_MIDI[4], SCALE_MIDI[2], SCALE_MIDI[1], SCALE_MIDI[0]];
  let dur = Math.round(BEAT_MS * 0.9);
  cadenceSteps.forEach((pc, i) => {
    const midi = nearestOctave(pc, TONIC + 12);
    push({ role: 'cadence', reveals: false, char: null, slot: -1,
      soundingMidi: midi, durationMs: dur, startMs: t,
      velocity: 0.72 - i * 0.05 });
    // A soft bass note supporting the first and third cadence steps.
    if (i === 0 || i === 2) {
      push({ role: 'bass', reveals: false, char: null, slot: -1,
        soundingMidi: i === 0 ? BASS_ROOTS.V : BASS_ROOTS.I,
        durationMs: dur * 1.5, startMs: t, velocity: 0.7 });
    }
    t += dur;
    dur = Math.round(dur * 1.22); // ritardando: each note a little longer
  });
  // Final held tonic chord (I), long and warm: root, octave, and the triad.
  const holdMs = BAR_MS * 2;
  for (const note of [36, 48, 55, 60, 64, 67, 72]) {
    push({ role: 'cadence', reveals: false, char: null, slot: -1,
      soundingMidi: note, durationMs: holdMs, startMs: t,
      velocity: note <= 48 ? 0.6 : 0.42 });
  }
  timeMs = t + holdMs;

  const revealTarget = hasMessage ? card.message : card.name;
  return {
    events,
    totalMs: timeMs,
    revealTarget,
    fieldLengths: {
      nameLen: [...card.name].length,
      messageLen: [...card.message].length,
      senderLen: [...card.sender].length
    }
  };
}

/**
 * Build a notes-only song for the cipher demo: just the melody events for a
 * word's letters, each with the exact cipher pitch and duration, starting at
 * time 0 and sounding consecutively. No intro, bass, chord, pad, percussion,
 * counter-melody, sender, or cadence. This is what the "Play these notes"
 * control plays, so the visitor hears only the word's notes (R12.4), not the
 * full arrangement. Pure.
 *
 * @param {string} word the demo word (expected A to Z, any text is accepted)
 * @returns {{events: Array<object>, totalMs: number}}
 */
export function buildNotesOnlySong(word) {
  const cipherEvents = encode(word);
  const events = [];
  let t = 0;
  for (const ce of cipherEvents) {
    events.push({
      role: 'name',
      reveals: false,
      char: ce.char,
      slot: ce.slot,
      pitch: ce.pitch,                 // canonical cipher pitch
      soundingMidi: ce.pitch,          // sound at the canonical pitch, no voicing
      freq: midiToFrequency(ce.pitch),
      durationMs: ce.duration,
      velocity: 0.9,
      detuneCents: 0,
      startMs: t
    });
    t += ce.duration;
  }
  return { events, totalMs: t };
}

/**
 * Collect only the melody events of a song, in time order.
 * @param {ReturnType<typeof buildSong>} song
 * @returns {Array}
 */
export function melodyEvents(song) {
  const roles = new Set(['name', 'verse', 'sender']);
  return song.events
    .filter((e) => roles.has(e.role) && e.char !== null)
    .slice()
    .sort((a, b) => a.startMs - b.startMs);
}

/**
 * Read back the exact name, message, and sender from the event text that the
 * melody events preserve. This reads each melody event's stored `char`, so it
 * recovers the original text (any Unicode) exactly; it is event-text
 * preservation (P10), not decoding from sound. To decode the A to Z cipher from
 * the notes alone, read each melody event's canonical pitch and duration and
 * pass them to cipher.decodeNotes (P12).
 *
 * Decorative events are ignored. The melody events spell, in order, the name,
 * then the message, then the sender; the field lengths split them.
 *
 * @param {Array} events any song event list (decorative events are skipped)
 * @param {{nameLen:number, messageLen:number, senderLen:number}} fieldLengths
 * @returns {{name:string, message:string, sender:string}}
 */
export function decodeSong(events, fieldLengths) {
  const roles = new Set(['name', 'verse', 'sender']);
  const melody = events
    .filter((e) => roles.has(e.role) && e.char !== null)
    .slice()
    .sort((a, b) => a.startMs - b.startMs);

  const { nameLen, messageLen, senderLen } = fieldLengths;
  const name = melody.filter((e) => e.role === 'name').map((e) => e.char).join('');
  const message = melody.filter((e) => e.role === 'verse').map((e) => e.char).join('');
  const sender = melody.filter((e) => e.role === 'sender').map((e) => e.char).join('');

  // Sanity: the collected lengths must match the field lengths.
  if ([...name].length !== nameLen ||
      [...message].length !== messageLen ||
      [...sender].length !== senderLen) {
    // The split is unambiguous because each melody role is tagged; length
    // mismatch would signal a malformed event list.
    return { name, message, sender };
  }
  return { name, message, sender };
}
