# Signature Tune design

## Overview

Signature Tune is a static, browser-based application with no backend. It combines five
mechanisms into one object: a reversible letter-to-note cipher, a browser music box, a
printable stationery card, a machine-readable scan code, and a web link that carries the
card data. This document describes the architecture, the cipher tables, the data model,
the link encoding, the scan-code capacity rules, defensive decoding, the audio engine,
the printed card, and the screens, and it lists the correctness properties P1 through P12
with the requirements each one validates.

## Architecture

The application ships exactly as authored. There is no build step. The browser loads
plain HTML, CSS, and native ES modules, and one vendored scan-code encoder.

```
index.html ─ loads styles/main.css and src/app.js (type="module")
                 │
                 ▼
             src/app.js  ── routes by URL fragment
             ┌──────────────┬───────────────┬──────────────┐
             ▼              ▼               ▼              ▼
   no/empty fragment   #v1.PAYLOAD    bad fragment    judges.html
     Make screen        Play screen   Damaged screen   (static page)
             │              │
             ▼              ▼
   cipher.js  codec.js  audio.js  player.js  card.js  tune-strip.js  samples.js
   (pure)     (pure)    (Web Audio)(reveal)  (SVG)    (SVG)          (built via codec)
                               │
                               ▼
                        vendor/ scan-code encoder
```

Module responsibilities:

- `cipher.js` (pure): maps each input code point to a note slot; decodes A to Z slots back
  to canonical uppercase. No DOM, audio, or network.
- `codec.js` (pure): validates card fields, packs a card into a `#v1.PAYLOAD` fragment,
  and unpacks a fragment defensively. No DOM.
- `audio.js`: owns the single `AudioContext`, synthesizes notes, schedules them on the
  audio clock, and exposes a cancellation handle.
- `player.js`: drives playback and the synchronized reveal from one timeline, using a
  generation identifier so a stopped session cannot keep revealing text.
- `card.js`: draws the printable SVG card and places the scan-code matrix with its quiet
  zone.
- `tune-strip.js`: draws the compact SVG melody strip.
- `samples.js`: builds the three sample cards by calling the real `codec.js` packer, so
  samples pass the same validation as any card.
- `app.js`: wires the screens and routes by fragment.

All asset references are relative so the app runs under a repository subpath.

## Musical cipher

### Pitches

Two octaves of the C major pentatonic scale, as MIDI note numbers:

```
index:  0   1   2   3   4   5   6   7   8   9
MIDI:  60  62  64  67  69  72  74  76  79  81
```

Frequency for a MIDI note n: `440 * 2 ** ((n - 69) / 12)`.

### Durations

Three fixed note lengths, as milliseconds:

```
index:  0     1     2
ms:    160   240   320
```

### Slots

There are exactly 30 slots, numbered 0 through 29. For a slot s:

- pitch index = `Math.floor(s / 3)` (0 through 9)
- duration index = `s % 3` (0 through 2)

So slot s maps to pitch `PITCHES[floor(s/3)]` and duration `DURATIONS[s % 3]`. Ten pitches
times three durations gives the full set of 30 distinct pitch-and-duration pairs.

### Direct slot assignments

```
A→0  B→1  C→2  D→3  E→4  F→5  G→6  H→7  I→8  J→9
K→10 L→11 M→12 N→13 O→14 P→15 Q→16 R→17 S→18 T→19
U→20 V→21 W→22 X→23 Y→24 Z→25
space→26   '.'→27   '!'→28   '?'→29
```

A through Z take slots 0 through 25. The four punctuation and space entries take 26
through 29.

### Encoding one code point

For each code point of the input string, in order:

1. Derive the locale-independent uppercase form of the code point (using
   `String.prototype.toUpperCase` on the single code point, which is locale independent in
   JavaScript).
2. If the uppercase form is a single character present in the direct map (A to Z, space,
   period, exclamation mark, question mark), use that slot.
3. Otherwise, compute a deterministic 32-bit hash of the UTF-8 bytes of the uppercase
   form, and take `hash >>> 0` modulo 30 as the slot.

Produce exactly one note event per original code point. A note event records the slot, the
resolved pitch, the resolved duration, and the original character (the original code
point, not its uppercase form) for the visual reveal.

The hash is a small deterministic 32-bit function (for example an FNV-1a variant) defined
in `cipher.js`. The exact function is fixed and covered by tests so results never drift.

### Decoding (A to Z only)

Decoding is defined only for slots 0 through 25: slot s decodes to the uppercase letter at
position s of the alphabet. This inverse is exact for any A to Z sequence. Slots 26 through
29 and fallback-hashed slots are not uniquely invertible, and the system never reconstructs
a received message from notes. The received message always comes from the card link text.

### Guarantees and limits

- Exact reversibility and full case invariance apply to A to Z in canonical uppercase
  form.
- Common single-character case variants produce equivalent notes when their uppercase keys
  match.
- Full Unicode case transformations that expand one character into several are outside the
  case-equivalence guarantee.
- The stored greeting text is never normalized, transliterated, or trimmed for encoding.

## Card data model

A card is three strings in a fixed order: `name`, `message`, `sender`.

- `name` is required: 1 to 24 Unicode code points after confirming it is nonblank.
- `message` is optional: 0 to 80 Unicode code points.
- `sender` is optional: 0 to 24 Unicode code points.

Rules:

- Count Unicode code points, not UTF-16 code units (iterate with the string iterator or
  spread, and count).
- Reject malformed Unicode (unpaired surrogates), line breaks, and unsupported control
  characters.
- A name is blank if it is empty or only whitespace after trimming. Trimming is used only
  for this blank check; stored text is never trimmed.
- Preserve all accepted text exactly, including spaces and punctuation.

Validation returns either a validated card object or a controlled error with a friendly,
non-technical reason.

## Link encoding

### Pack

1. Build the compact JSON array `[name, message, sender]` with no extra whitespace.
2. Encode that string to UTF-8 bytes.
3. Base64 URL encode the bytes without padding (characters `A-Z a-z 0-9 - _`, no `=`).
4. Prefix with the version marker to form the fragment: `#v1.` followed by the Base64 URL
   payload.
5. The complete canonical link is `https://alenza.dev/signature-tune/` followed by the
   fragment.

The version marker `v1` identifies the decoding contract. The fragment carries all
greeting data. It is not encryption and must never be called encryption.

### Unpack

Given a fragment, the decoder reverses the steps but validates at every stage (see
Defensive decoding).

### Domain independence

The decoding contract depends only on the `v1` marker and the payload, not on the host.
A card printed against `alenza.dev` keeps working if the hosting domain changes, because
the fragment is self-contained and version one stays stable. The initial deployment base
is kept reachable so previously printed cards continue to open.

## Scan-code capacity

- The complete canonical URL is limited to 400 ASCII bytes.
- Encoder settings: byte mode, medium error correction, smallest version that fits, up to
  version 15.
- Version 15 at medium error correction holds 412 bytes in byte mode, so the 400-byte
  ceiling leaves a small margin.
- The largest allowed matrix is 77 by 77 modules before the quiet zone (version 15).
- A card is printable only if: text validation passes, the encoded URL fits the 400-byte
  budget, and the encoder produces a matrix within the version-15 limit.
- Long Unicode messages may reach the byte budget before the visible character limit. When
  that happens, show the capacity warning instead of truncating.
- Quiet zone: at least four white modules on each side, printed around a scan-code area
  roughly 60 mm wide, with dark blue modules on solid white and nothing inside the quiet
  zone.

## Defensive decoding

Before accepting any fragment, in order:

1. Require the exact supported version prefix `v1.`.
2. Reject a fragment that is too long (bounded by the 400-byte URL budget).
3. Require valid unpadded Base64 URL characters and valid encoding.
4. Decode UTF-8 strictly; reject invalid byte sequences.
5. Parse JSON inside a try/catch boundary.
6. Require the parsed value to be an array of exactly three strings.
7. Reapply the card validation rules (lengths, nonblank name, allowed characters).
8. Verify canonical re-encoding and scan-code capacity.

The decoder returns either a validated card or a controlled error result. Recovered
strings are never evaluated as code, inserted as HTML or SVG markup, used as CSS, or used
as navigation targets.

## Audio engine

- One shared `AudioContext`, created or resumed only from an explicit Play gesture.
- Before playback on supported browsers, feature-detect `navigator.audioSession` and
  attempt `navigator.audioSession.type = "playback"`, catching any failure.
- Each note is a short oscillator with a gentle gain envelope (quick attack, smooth
  release) at the note's frequency and duration.
- Notes are scheduled on the audio context clock. The reveal timeline is derived from the
  same scheduled start times.
- A playback generation counter increments on every Play, Stop, and Replay. Scheduled
  callbacks check the generation before revealing; a stale generation does nothing.
- Silent playback uses a monotonic visual clock (for example `performance.now`) following
  the same per-note durations, so the reveal works with no audio.
- No external sound files or recorded music.

## Printed card

- SVG, roughly 150 mm by 100 mm, landscape.
- Contents: the Signature Tune wordmark, the recipient name, a compact melody strip, a
  rococo gold frame and a wax seal, the scan code, the instruction "Scan to play your song.",
  and an optional sender line.
- Explicit SVG fills and strokes, never CSS backgrounds, so it prints without
  background-graphics settings.
- The personal message is not drawn on the card; it is revealed only during playback.
- Text fits with bounded wrapping or font sizing.
- Print CSS shows only the finished card at its intended dimensions and hides navigation,
  buttons, and form controls.

## Full-card song form (R11)

The player no longer plays the bare note sequence. It arranges each card into a short,
finished song, while the melody notes that carry letters still decode losslessly.

### Song sections, in order

1. **Intro.** One or two bars of accompaniment only (bass and chord), no melody. Purely
   decorative.
2. **Name motif.** The name, encoded note by note, as the opening theme. These are melody
   events carrying the name's characters.
3. **Verse.** The message, encoded note by note. Each word is a melodic phrase. A short
   rest sits between words; a longer rest follows a comma or a sentence end (`.`, `!`,
   `?`). The verse notes carry the message's characters, one melody event per code point,
   in order, including the space and punctuation code points.
4. **Sender line.** When a sender is present, a soft closing line encodes the sender's
   characters as melody events. When there is no sender, this section is empty.
5. **Refrain.** The name motif returns, with a deterministic counter-melody above it. The
   refrain repeat and the counter-melody are decorative; the decoder reads the name only
   once, from the opening motif.
6. **Cadence.** A ritardando (the last few notes lengthen) into a final held tonic chord.
   Decorative.

Under the verse, refrain, and sender line run decorative accompaniment voices: a bass
line, a chord per bar, a pad (stronger on the refrain), and a soft percussion pulse
(quieter under the sender line).

### Melody events versus decorative events

Every scheduled event carries a `role`:

- Melody roles: `name`, `verse`, `sender`. These carry a `char` (the original code point)
  and a cipher `slot`. Read in order, the `name` events spell the name, the `verse` events
  spell the message, and the `sender` events spell the sender. This is the only text the
  decoder ever reads.
- Decorative roles: `intro`, `bass`, `chord`, `pad`, `perc`, `counter`, `cadence`,
  `refrain`. These never carry a decodable `char`. The decoder skips them.

So the song round-trips: `decodeSong(events, {nameLen, messageLen, senderLen})` collects
the `char` of the melody events in order and splits them by the three field lengths to
recover the exact name, message, and sender. Because only melody events carry characters,
the intro, accompaniment, refrain repeat, counter-melody, pad, bass, percussion, and
cadence can be any decorative pitches without affecting reversibility.

### Deterministic arrangement

The bass line, chord per bar, percussion pattern, counter-melody, and cadence are all
derived from the melody with fixed rules and the fixed FNV-1a hash of the card fields, so
the same card always produces the same arrangement. No randomness that varies between
runs. The only per-note humanization (micro-detune and small velocity variation) is
derived from a seed computed from the card, so a given card sounds identical every time,
yet notes are not mechanically identical to each other.

### Voice leading and octave placement

The 30-slot cipher is unchanged: `slot = floor(pitchIndex)` and duration are exactly as in
the cipher tables, and the A to Z inverse still maps slot `s` (0..25) to its letter. For a
pleasant melodic contour the player may place a melody note in a nearer octave of the same
pitch class before sounding it, choosing the octave that minimises the leap from the
previous melody note. This octave choice changes only the sounding frequency; it does
**not** change the slot, so decoding is unaffected. The cipher's `pitch` (the canonical
MIDI number) remains the identity used by the decoder and the tune strip. The scale is the
C major pentatonic already used by the cipher, so all melody and accompaniment pitches stay
in one key.

### Audio engine (R11.6)

All synthesis is sample-accurate and generated in code; there are no recorded samples and
no network. The synthesis math lives in `src/instruments.js` as pure functions that render
into stereo `Float32Array` buffers at a given sample rate, so the browser and the offline
Node renderer share the exact same arrangement and voices.

- **Lead (music box / celesta):** FM/additive synthesis with inharmonic bell partials, a
  short metallic attack transient, per-note micro-detune and velocity humanization (seeded
  from the card). This is the Versailles music-box character and stays the lead.
- **Accompaniment (plucked string / harpsichord):** Karplus-Strong pluck for a bass line
  and baroque or hymn-like chords, chosen per bar from I, IV, V, vi in the key to fit the
  sounding melody notes.
- **Pad:** a soft layered pad under the verse, slightly stronger on the refrain.
- **Percussion:** a soft synthesized brushed tick or shaker, steady tempo, quieter under
  the sender line.
- **Counter-melody:** on the refrain only, derived deterministically, never read by the
  decoder.
- **Master chain:** a code-generated convolution reverb (a small hall impulse response
  synthesized from decaying filtered noise), a stereo spread, a master compressor and a
  limiter. Peak stays below minus one decibel full scale and nothing clips.

The browser renders the whole song once into an `AudioBuffer` through these shared
functions and plays it from a single buffer source started on the Play gesture. Stop and
Replay bump the playback generation, so a stale buffer source is disconnected and cannot
sound. The silent reveal path uses the same timeline with a monotonic clock and schedules
no audio.

### Sing-along (R11.8)

An optional "Sing it" toggle, off by default. When enabled it uses the browser
`speechSynthesis` API to speak words in rhythm with the melody, ducked under the music. It
never loads a network voice pack. If it cannot be made to sound decent in a headless check,
it stays off by default, which is recorded in the development log.

### Offline renderer

`scripts/render-song.mjs` is a Node script that imports the same `arrange.js` and
`instruments.js` modules and writes 44.1 kHz stereo WAV files. It runs offline with no
network and no large sample packs. It is development tooling only and never becomes a
browser runtime dependency.

## Responsive playback (R14)

The first sound pass synthesized the song with a convolution reverb (about 2,100 taps per
sample), so a single `renderSong` of the demo card took roughly 9 to 10 seconds in Node
and blocked the main thread for about 8 seconds on the first tap in the browser. The
`AudioEngine` cache was keyed on the song object, which is rebuilt on every play, so a
replay never hit the cache and froze again. The quiet accompaniment-only intro averaged
about 17 dB below the body of the song. R14 addresses all three.

### Algorithmic reverb

`makeReverbIR` and `convolve` are replaced with a cheap deterministic algorithmic reverb
(`algoReverb`) in the Schroeder/Freeverb style: four parallel feedback comb filters, each
with a one-pole damping low-pass inside the feedback loop, summed and passed through two
series all-pass filters, with a short pre-delay. It keeps a similar short-hall character
and the same per-role send levels, costs a small constant number of operations per sample
instead of thousands of taps, and is deterministic (the same input gives an identical
output). The master chain is unchanged, so the peak stays below minus one decibel full
scale.

### Off-thread rendering

`src/render-worker.js` is a module Web Worker that imports `renderSong`, renders a song to
left and right `Float32Array` buffers, and posts them back as transferables. `AudioEngine`
gains an async `prepare(song)` that renders in the worker when `Worker` is available
(`new Worker(new URL('./render-worker.js', import.meta.url), { type: 'module' })`) and
falls back to an inline render only when workers are unavailable or the worker fails. The
page CSP adds `worker-src 'self'` so the module worker loads. On the main thread song
rendering never runs inline when a worker is available, so the thread is never blocked by
rendering for more than about 200 ms.

### Buffer cache

The cache is keyed on a string built from the card fields (name, message, sender) and the
sample rate, not on the song object, so a replay of the same card reuses the buffer. The
cache keeps a single entry: preparing a different card replaces it.

### Prepare on open and prepare-on-tap status

When a card opens on the play screen the app calls `prepare(song)` immediately, before the
tap, so the buffer is usually ready when the visitor taps play. If the buffer is not yet
ready after a tap, the play control is disabled and marked busy and a "Preparing your song"
status is announced through an aria-live polite region; when the buffer resolves, the audio
and the reveal timers start together so the letters stay in time with the sound. If
playback is stopped while preparing, the generation check makes the late buffer inert so it
never sounds. `Player.play` supports an async audio sink: when the injected audio exposes
`prepare`, the player awaits it, then schedules the reveal timers from a common start, while
the synchronous test sinks that only implement `playNote` keep working unchanged.

### Intro level

The accompaniment-only intro is lifted (a higher section level, and the intro itself is one
bar rather than two) so the first 3.8 seconds sit within about 10 dB of the body average.
The arrangement is otherwise unchanged.



Make screen (`index.html`, no fragment):

- Enter a name.
- Hear the signature (Play, Stop, Replay) with the SVG melody strip.
- Add a message and a sender.
- Preview the finished card.
- Print the card.
- A plain "How it works" panel (see below).

Play screen (`index.html` with `#v1.PAYLOAD`):

- Recipient name.
- Play and Stop controls.
- Melody strip.
- Progressive message reveal.
- Read message and Reveal without sound controls.
- Make your own card link.

Damaged-card screen (`index.html` with an invalid fragment):

- Heading: This card could not be opened.
- Explanation: Try scanning it again or ask the sender for a new card.
- A route back to the card maker.

Judges screen (`judges.html`):

- Product explanation.
- The five-part architecture diagram, its parts joined by a gilded thread.
- Three sample cards built through the real encoder.
- Kiro workflow evidence.
- Repository link.
- Project credit.

### How it works panel

A plain-language panel on the Make screen, readable by anyone from about age 10 to 70,
with no jargon. It explains, in short sentences:

- How a name becomes a tune: each letter is given its own note, built from ten pitches and
  three note lengths, so the same name always makes the same little melody.
- How the card plays as a song: the name is the opening tune, the message becomes the
  verse, the sender becomes a soft closing line, and the name comes back at the end. The
  letters are the melody; the other instruments are accompaniment that fills out the song.
- How the card carries the message: the greeting is packed into the card link itself and
  turned into a scan code on the paper, so when someone scans the card their phone opens
  the player and plays the song. There is no message database; the card carries its own
  song.
- An honest note: the link is not a secret code. Anyone with the link can open it, so it
  is best not to include sensitive information.

All copy follows `copy.md` and uses the phrase "scan code".

## Correctness properties

These properties are implemented as mandatory tests under `tests/`, not optional
follow-up work. Each property runs at least 100 seeded generated cases plus fixed
regression cases. Each run records its seed, case count, and actual result.

### P1. Reversible letter cipher

For every string made only of A to Z characters in either case, decoding its encoded
musical slots returns the uppercase original string.
Validates **R2** (2.2, 2.3).

### P2. Case invariance

For every A to Z string, any mix of uppercase and lowercase letters produces an identical
sequence of pitch and duration pairs.
Validates **R1** (1.3) and **R2** (2.3).

### P3. Scale membership and deterministic fallback

For every well-formed Unicode input, including accented text, other scripts, and emoji:
every encoded pitch is one of the ten defined pitches; every duration is one of the three
defined durations; repeated encoding is identical; and the number of note events equals
the number of original Unicode code points.
Validates **R1** (1.1, 1.2, 1.4) and **R2** (2.1, 2.4).

### P4. Card serialization round trip

For every accepted card, unpacking its packed fragment returns exactly the original name,
message, and sender. Includes spaces, punctuation, accented characters, combining marks,
emoji, and right-to-left text.
Validates **R3** (3.5) and **R4** (4.1, 4.2).

### P5. Scan-code capacity

For every accepted printable card: the complete canonical URL is at most 400 ASCII bytes;
the scan-code encoder succeeds in byte mode at medium error correction; and the matrix is
at most 77 by 77 modules before the quiet zone. Cards that fail are rejected before
printing.
Validates **R4** (4.3) and **R5** (5.1).

### P6. Total and safe decoding

For arbitrary malformed fragments, unsupported versions, oversized inputs, invalid UTF-8,
invalid JSON, wrong data types, and markup-like payloads: decoding never throws an uncaught
exception; the result is either a validated card or a controlled error; no recovered text
is executed or interpreted as markup; and no external navigation or request is triggered by
recovered text.
Validates **R7** (7.1, 7.2, 7.3, 7.5) and **R10** (10.3, 10.5).

### P7. Playback ordering

For every accepted message, the completed reveal is exactly the original message in its
original character order, and each revealed code point corresponds to its scheduled note
event.
Validates **R6** (6.4, 6.5).

### P8. Playback cancellation

For every tested sequence of Play, Stop, and Replay actions, only the active playback
session can generate new reveal events.
Validates **R6** (6.7).

### P9. Name independence

For any two valid cards with the same name but different messages or senders, their
signature melodies are identical.
Validates **R1** (1.1, 1.2) and **R6** (6.3).

### P10. Full-card song round trip

For every accepted card, arranging it into the full song and then reading only the melody
events (the name motif, the verse, and the sender line) recovers the exact name, message,
and sender, in order, including spaces, punctuation, accented characters, emoji fallbacks,
and the length-limit boundaries. One melody note event per original code point of each
field.
Validates **R11** (11.1, 11.2, 11.7).

### P11. Decorative events are ignored

For every accepted card, the decorative events (intro, bass, chord, pad, percussion,
counter-melody, refrain repeat, cadence) carry no decodable character, and removing them or
adding more of them does not change the decoded name, message, or sender. The melody is
lossless regardless of the accompaniment.
Validates **R11** (11.3, 11.4).

### P12. Canonical note decoding

For every A to Z string (and the space, period, exclamation mark, and question mark slots),
building the canonical `{pitch, duration}` pairs with no character field and decoding them
through `decodeNotes` recovers the canonical text exactly. For every generated A to Z
greeting, taking only the canonical pitch and duration of the melody events of its song,
stripping the character and every other field, and decoding them recovers the uppercase
name, message, and sender in order. Lowercase letters decode to their uppercase form. An
unknown pitch or duration throws a clear error.
Validates **R12** (12.1, 12.2, 12.3).

Note (session 8): the canonical decoder proves the A to Z cipher is readable from the notes
alone, not only preserved as event text. `decodeSong` remains event-text preservation (P10,
any Unicode); `decodeNotes` is the from-the-notes path (P12, A to Z). The How it works copy
and the source no longer claim the whole song decodes losslessly from sound: the A to Z
cipher reads back from the notes, while other writing systems keep their exact text in the
card link only.

Note (session 10): the "Play these notes" control in the cipher demo plays a notes-only
song, not the full arrangement. `arrange.js` exports `buildNotesOnlySong(word)`, which
produces one melody event per letter of the word, each with the exact cipher pitch and
duration, starting at time 0 with no intro, bass, chord, pad, percussion, counter-melody,
sender, or cadence. The demo plays that short song immediately and lights each table row as
its note sounds (a highlight class and `aria-current`, cleared when the note is done),
satisfying R12.4. The full Michael Smith arrangement is unchanged everywhere else.

## Testing strategy

- Node.js built-in test runner with the built-in assert module. No external framework.
- Seeded property generators written in `tests/`. At least 100 generated cases per core
  property. Record the seed and case count.
- Fixed regression cases: A and Z; every one of the 30 slots; Kiro and KIRO; repeated
  names; accented characters; Arabic, Chinese, and other scripts; emoji and combining
  marks; quotes and markup-like text; empty optional fields; maximum field lengths;
  capacity boundary and overflow; invalid fragments and unsupported versions; Stop and
  immediate Replay.
- Browser integration checks for safe text rendering.
- Manual testing for real audio, print layout, keyboard operation, mobile scanning,
  silent-mode playback, reduced motion, and the live deployment. A matrix passing its
  capacity test does not replace physically scanning a printed card.

## Visual and form defect corrections (R15)

These notes record the design decisions behind the R15 corrections from the outside review.

### Judges button contrast (R15.1, R15.2)

The `.judges a` rule set link colour to burgundy, and because it shares specificity with
`.btn-primary` but appears later, it won the cascade and painted burgundy text on the navy
button (about 1.34 to 1). The fix adds a `.judges a.btn-primary` rule (specificity 0,2,1,
higher than `.judges a` at 0,1,1) that restores ivory text, and a `.judges a.btn-primary:hover`
rule keeping ivory on burgundy. The Michael Smith primary demo link uses the large button
style (`btn btn-primary btn-big`). `tests/contrast.test.js` parses the stylesheet, resolves
the custom properties, computes the WCAG contrast ratio for every steering text/background
pair and for the judges button pair, asserts at least 4.5 to 1, and asserts a rule at least
as specific as `.judges a` sets the button text to the ivory variable.

### Printed card layout (R15.3)

`ornament.js` exports `cornerScrollBounds(scale)`, the bounding box of one corner flourish
in its local unit space at a given scale, computed from the actual path point lists and the
jewel circle. `card.js` uses these bounds, with each corner's translate and rotate applied,
to place the real keep-out regions, and exports `cardLayout(card, {document})` returning the
text bounding boxes (estimated from character count times a conservative per-character
advance and the font size, honouring text-anchor), the seal box, the scan box including its
quiet zone, and the flourish extents. The sender line sits higher and the bottom corner
flourishes are smaller so text and seal keep at least 1 mm clearance. The melody strip host
in the card is drawn on ivory. `tests/svg.test.js` compares these real bounding boxes for
the demo card and a maximum-length name and sender.

### Single error placement (R15.4)

`make-helpers.js` gains `errorPlacement(fields)`, a pure helper returning where the one
error goes: the field key ('name' | 'message' | 'sender' | null for a general problem), the
exact field wording, and the neutral preview line ("Fix the highlighted field to see your
card."). `app.js` renders the field wording in exactly one per-field alert element, sets
aria-invalid on that field, and shows the neutral preview line. Only the per-field alert
carries role=alert.

### Link version routing (R15.5)

`codec.js` gains `isVersionedHash(hash)`: true when the hash, after an optional leading '#',
matches `v<digits>.` for any version. `app.js` routes a hash to the damaged-card screen when
`unpackFragment` fails and the hash either is a supported card fragment or is a versioned
hash of any version. A `#v2.` link therefore reaches the damaged-card screen.

### Counter and budget agreement (R15.10)

The code-point counter and the `MESSAGE_MAX` limit agree, but a message within the
code-point limit can still exceed the URL byte budget (multi-byte characters). The budget
message now states the real reason in plain words rather than contradicting the counter.

### Player controls, polish, and copy (R15.6 to R15.16)

The play screen hides the "Tap to play" control while a song is active and after it ends
(Stop then Play again take its place). The copy confirmation uses the ordinary text colour.
"Make your own card" routes to the maker and focuses the name field. Enter in the message
box is prevented from inserting a line break. Narrow screens pad the hero inside the frame
and order the card preview before the print action. The judges table is wrapped in a
horizontally scrolling container. Image dimensions match the real files. index.html carries
a noscript message linking the demo arrangement and the judges page. The "Five parts, one
song" block is hidden on the player screen. Public copy says "no backend".
