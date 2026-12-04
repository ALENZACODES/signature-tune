# Signature Tune design

## Overview

Signature Tune is a static, browser-based application with no backend. It combines five
mechanisms into one object: a reversible letter-to-note cipher, a browser music box, a
printable stationery card, a machine-readable scan code, and a web link that carries the
card data. This document describes the architecture, the cipher tables, the data model,
the link encoding, the scan-code capacity rules, defensive decoding, the audio engine,
the printed card, and the screens, and it lists the correctness properties P1 through P9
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
  dashed red decorative seam, the scan code, the instruction "Scan to play your song.",
  and an optional sender line.
- Explicit SVG fills and strokes, never CSS backgrounds, so it prints without
  background-graphics settings.
- The personal message is not drawn on the card; it is revealed only during playback.
- Text fits with bounded wrapping or font sizing.
- Print CSS shows only the finished card at its intended dimensions and hides navigation,
  buttons, and form controls.

## Screens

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
- The five-part stitched architecture diagram with dashed red seams.
- Three sample cards built through the real encoder.
- Kiro workflow evidence.
- Repository link.
- Project credit.

### How it works panel

A plain-language panel on the Make screen, readable by anyone from about age 10 to 70,
with no jargon. It explains, in short sentences:

- How a name becomes a tune: each letter is given its own note, built from ten pitches and
  three note lengths, so the same name always makes the same little melody.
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
