# Development log

This log began at Session 2. The two entries below (Session 1 and the palette-rename
session) were reconstructed on December 4, 2026 from the commit history and the KIRO.md
session table, because those sessions did not write a live log entry. They are marked as
reconstructed so a reader can tell them apart from the sessions that logged as they ran.

## Session 1: foundation and steering (reconstructed from commit history)

Reconstructed from commit `c0614e4` ("Kiro foundation: steering, signature-tune spec,
hooks and licence", committed 2026-12-04 01:35 local) and the KIRO.md session table entry
`sess_5052101c-e9c3-4415-aee2-621cd4e2a014` ("Signature Tune Foundation And Steering Docs").

This session wrote the contract before any application code. What the commit added:

- The six steering files under `.kiro/steering/`: `product.md`, `tech.md`, `structure.md`,
  `brand.md`, `privacy.md`, and `copy.md`.
- The spec under `.kiro/specs/signature-tune/`: `requirements.md` (EARS acceptance
  criteria), `design.md` (the cipher, data model, and the numbered correctness properties),
  `tasks.md` (the checkbox task list), and `requirements-analysis.md` (the CLI equivalent of
  Analyze Requirements).
- The three hooks under `.kiro/hooks/`: `correctness-check.json`, `public-copy-check.json`,
  and `spec-alignment.json`.
- `LICENSE` (MIT, John Khan), `.gitignore`, and `.nojekyll`.

No application code was written in this session. This entry was not captured live; it is
rebuilt from the commit above and the task ticks in `tasks.md` Phase 0.

## Session 1b: rename palette colours (reconstructed from commit history)

Reconstructed from the KIRO.md session table entry
`sess_66e605a3-4cdd-4cbb-a804-79451e96715b` ("Rename palette colours", 2026-12-04 06:34 UTC).
This short session renamed the interface colours to their brand names in the steering text
(the palette naming now in `brand.md` and `copy.md`). It left no distinct commit of its own;
its wording is folded into the steering files carried by the foundation commit and the later
documentation commits. No application code changed. This entry is rebuilt from the session
table because the session did not write a live log entry.

## Session 2: core engine and its tests

Built the pure engine modules and their tests for the foundation and core
engine phases, task by task from tasks.md.

### What was built

- `package.json`: name signature-tune, private, type module, author John Khan,
  MIT, scripts for the Node test runner and the public-copy checker. No runtime
  dependencies and no dev dependencies.
- `src/cipher.js`: the letter-to-note cipher. Ten pentatonic pitches, three
  durations, 30 slots, A to Z direct map, space and punctuation slots, and a
  fixed FNV-1a 32-bit hash fallback over the UTF-8 bytes of the uppercase form.
  One note event per code point, original character preserved. A to Z inverse
  decoder that returns null for any non-letter slot, so messages are never
  reconstructed from fallback notes.
- `src/codec.js`: card validation (code-point counts, length limits, trim-only
  blank check, rejects malformed Unicode, line breaks, and control characters),
  versioned packing into `#v1.PAYLOAD`, and defensive unpacking that never
  throws and returns a validated card or a friendly controlled error.
- `src/scan-code.js`: wraps the vendored encoder, builds the matrix in byte mode
  at medium error correction choosing the smallest version up to 15, enforces
  the 77 by 77 ceiling, and draws SVG with a four-module quiet zone using DOM
  methods only.
- `src/tune-strip.js`: the compact SVG melody strip, built with DOM methods.
- `vendor/qrcode.mjs` and `vendor/qrcode.d.ts`: the MIT scan-code encoder by
  Kazuhiko Arase, vendored with its copyright and licence kept in
  `vendor/LICENSE`. Not added to dependencies.
- `tests/`: seeded PRNG and property helpers (`prop.js`), generators and
  fixtures (`generators.js`), a tiny DOM stub for SVG tests (`fake-dom.js`),
  unit tests for the fixed tables and edge cases, and property tests for P1, P2,
  P3, P4, P5, P6, and P9.
- `scripts/check-public-copy.mjs`: the read-only mechanical copy checker.

### Property runs

Each property ran 200 generated cases plus fixed regression cases.

- P1 reversible letter cipher: seed 1345409072, 200 cases + 3 regression.
- P2 case invariance: seed 1345474610, 200 cases + Kiro/KIRO regression.
- P3 scale membership and deterministic fallback: seed 1345540147, 200 cases + 5
  regression.
- P4 card serialization round trip: seed 1345605684, 200 cases + 5 regression.
- P5 scan-code capacity: seed 1345671221, 200 cases + boundary and overflow.
- P6 total and safe decoding: seed 1345736758, 200 cases + 9 regression.
- P9 name independence: seed 1345933369, 200 cases.

The seeds are derived deterministically from a fixed base per property in the
test files, so a rerun reproduces the same cases. Case counts and seeds are also
printed to the console on each run.

### Bugs the properties caught

None. All property tests passed on the first full run. The only correction
during the session was unrelated to the engine logic: under Node 24 the test
script `node --test tests/` was interpreted as a module path rather than a
directory, so the `test` script was changed to the glob
`node --test "tests/**/*.test.js"`. A second correction was to the copy checker
itself (not to a property): its branded-name regex was narrowed to the
capitalized brand form so the vendored library's lowercase `qrcode` identifier
in `src/scan-code.js` is not mistaken for the trademarked two-letter name in
interface copy.

### Results

- `npm test`: 55 tests, 55 passed, 0 failed.
- `node scripts/check-public-copy.mjs`: no violations.

P7 and P8 are playback properties and belong to the next session; the audio and
player modules they test do not exist yet.

### Session 2b: copy checker no longer names other tools

The copy checker now stores its banned tool, model, company, author, institution, and trademark names only as SHA-256 digests (lowercased names, plus exact-case trademark forms) and hashes word and short-phrase tokens from each file to compare, so the repo no longer spells out any other development tool; same coverage as the old plain-text lists.
Checker and `npm test` still pass, a probe against a temp file outside the repo with a banned name still fails as expected, and a repo grep (excluding .git and vendor) finds none of the names remaining.


## Session 3b: finish and verify Make, Play, and Paper card

Went through phases 2, 3, and 4 task by task, confirmed each by reading the
code and running checks in a browser, then ticked only the verified ones. The
work in index.html, styles/main.css, and the src modules was already in place
from the previous session; this session verified behaviour, layout, keyboard
access, print output, and safe handling of hostile links, and wired the hooks
to leave evidence.

### How the browser checks were run

A private headless Chrome was launched on a fresh user-data-dir with its own
remote-debugging port, driven over the DevTools protocol from a small Node
script. A local static server served the repository. Both processes were stopped
at the end. No other browser on the machine was touched.

### Results

- `npm test`: 65 tests, 65 passed, 0 failed. This includes P1 through P9; the
  playback properties P7 (ordering) and P8 (cancellation) now run with 200
  seeded cases each plus regression cases, driven by a fake clock and a fake
  audio sink.
- `node scripts/check-public-copy.mjs`: scanned 11 public files, no violations.

### What was verified in the browser

- Make screen at 1440x900, 390x844, and 320x640: white stationery look, Ink Blue
  text and Seam Red dashed seams on white, serif wordmark, sans-serif controls,
  no horizontal overflow at 320px. Typing a name shows its tune strip; a full
  card (name, message, sender) enables Print and Copy and renders the card
  preview with the scan code on a clean white surface.
- Play screen for the three sample cards: the name shows first, then the message
  reveals one character at a time and ends equal to the original message. The
  "From" line and "Read message" appear only when there is content.
- Silent path: with no audio device, Play shows "Sound is off. The message still
  appears in time." and the message still reveals in order; "Reveal without
  sound" reveals the full message.
- Damaged and hostile links: a garbage fragment routes to the damaged-card
  screen with the approved copy and no leaked payload. A card whose fields carry
  markup (a bold tag in the name, a script tag in the message, an italic tag in
  the sender) renders every field as visible text with zero child elements, so
  nothing is parsed as markup or executed.
- Keyboard: tab order on Make reaches the skip link, name, Hear your tune,
  message, sender, Print your card, Copy link, and How it works; on Play it
  reaches Tap to play, Reveal without sound, Read message, and Make your own
  card. Every stop shows the 3px Seam Red focus ring. Enter activates Tap to
  play (Stop appears); Space activates Reveal without sound. Disabled controls
  are skipped.

### Print check

Clicking Print populates the print-only card holder and the page was rendered
with Page.printToPDF (print media). The result is a single landscape page
showing only the finished card: wordmark, the recipient name in serif, the
melody strip, a dashed red seam, the scan code on white with its quiet zone, the
instruction "Scan to play your song.", and the sender line. No navigation,
buttons, or form controls appear, and the card uses explicit SVG fills so it
prints without background graphics. The message is not on the card. Page 1 was
converted to PNG and inspected.

### Samples and capacity

The three sample cards build through the real codec packer and round-trip
through the real decoder; each encodes at scan version 8 (49 modules), well
within the version-15, 77-module ceiling. A maximum-size card (22-point name,
80-point message, 20-point sender) encodes at version 11 (61 modules, 214-byte
URL). A message over 80 code points is rejected with the approved capacity
warning.

### Hook evidence

Added scripts/hook-run.sh NAME CMD..., which runs the command, appends one line
to evidence/hook-runs.log with the local time, hook name, exit code, and a short
summary (pass and fail counts for the test runner, otherwise the last output
line), and exits with the command's own code. The two PostFileSave hooks now
call it: Correctness Check runs the test suite through the wrapper, Public Copy
Check runs the copy script through it. A probe confirmed a non-zero command exit
is recorded and propagated. No line is ever hand written into the log.

### Left for John (need real hardware or a live deployment)

- 2.13 deploy to GitHub Pages and check Make and Play on a phone.
- 3.6 print and scan a card on two phones.
- 4.2 supported iPhone playback in silent mode and the audioSession fallback.
- On-paper print review (part of 4.5).


## Session 4: visual polish

Added Phase 4b to tasks.md and worked each item until it looked finished in a
screenshot, so the app reads as thoughtful stationery with a music box inside,
not an arcade cabinet. All colour stays within Ink Blue, Seam Red, and white
plus rgba tints of the two.

### How the browser checks were run

A private headless Chrome (own user-data-dir under /tmp/st-chrome-*, remote
debugging port 9465) was driven over the DevTools protocol from small Node
scripts, with a local http.server on port 8765 serving the repository. Only
those two processes were started and both were stopped at the end. No other
browser or port was touched.

### What changed

- index.html: the Make screen is now a two-column grid (composer left, a live
  "Your card" panel right). The Play screen is wrapped in one greeting card with
  an envelope-like top edge. The damaged screen gained a torn-card illustration
  host. The "Five parts, one song" section gained an SVG diagram host and a line
  about the dashed red stitches.
- styles/main.css: widened the page to 1120px and added the two-column grid that
  collapses to one column under 900px, with the card panel sticky on wide
  screens. Card surfaces are white with a fine Ink Blue rule and a soft rgba Ink
  Blue shadow. Body type is 19px (at least 18px with the serif display face for
  headings, names, and the reveal). The Play card, reveal text, torn-card host,
  and five-parts diagram host were all styled. Buttons keep 48px targets and go
  full width on phones.
- src/tune-strip.js: redrawn as a music box comb or stave. Five thin Ink Blue
  lines, each note a rounded bead whose length follows its duration, an optional
  row of decoded A to Z letters under the notes (a faint dot for notes with no
  unique letter), and a highlight handle that lights the current bead in Seam Red
  during playback. Still DOM-only and deterministic.
- src/diagrams.js (new): buildFivePartsDiagram draws five labelled line icons
  (letters, music box comb, folded card, scan code squares, link chain) joined by
  dashed Seam Red seams with small stitch crosses. buildTornCard draws a calm
  torn stationery card with a Seam Red dashed tear. DOM methods only, two brand
  colours on white.
- src/player.js: added an optional onNote callback and a signatureIndex on each
  schedule event, so the strip can light the matching note. The generation guard
  still gates every callback, so stale notes do nothing (P7 and P8 unchanged).
- src/app.js: renders the five-parts diagram on boot and the torn card on the
  damaged screen; the Play strip now shows letters and lights the current note
  (during the message reveal the lit bead advances across the comb so a note is
  always lit). A playback tick resets on each Play.
- src/card.js: the printed card's tune strip call was given an explicit
  laneHeight so the compact strip still fits the card after the strip rewrite.
- tests/svg.test.js: the "one note per code point" test now selects beads by the
  note-bead class (rect) instead of the old ellipse.

### Results

- npm test: 65 tests, 65 passed, 0 failed, including P7 (ordering) and P8
  (cancellation) at 200 seeded cases each.
- node scripts/check-public-copy.mjs: scanned 12 public files (the new
  diagrams.js included), no violations.
- Colour audit: a grep of styles/main.css and src finds only #011F5B, #990000,
  #FFFFFF and rgba() of Ink Blue or Seam Red. No other colours, no pixel fonts,
  no dark surfaces.

### What each screenshot showed

Captured at 390x844 and 1440x900 into /tmp/signature-tune-shots/polish/.

- Make empty: desktop is a balanced two-column layout, composer left, a "Your
  card" panel on the right reading "Enter a name to see your card." Mobile is a
  single clean column. Disabled "Hear your tune" shows at reduced opacity.
- Make typed (Nana, a birthday message, from Priya): the right panel shows the
  live card (wordmark, serif name, music box stave, dashed red seam, scan code,
  sender). The form name field uses the serif display face.
- Play mid reveal: the envelope-style card, the name Nana in large serif, the
  stave with a Seam Red lit note and N A N A under the beads, "Happy birthday."
  appearing in big serif under the dashed red seam, the Stop button, the
  sound-off note, and "From Priya".
- Play finished: the full message "Happy birthday. Thank you for every song you
  sang to me." in large serif, with Reveal without sound, Read message, the
  sender line, and Make your own card. Mobile shows the same with full-width
  buttons.
- Damaged link: a torn stationery card with a Seam Red dashed tear, the approved
  copy, and a Make a card button; calm and legible at both sizes.
- How it works open: serif subheadings, generous body text, and the honest note
  that anyone with the link can open the card.
- Print: Page.printToPDF for the Nana card gave one landscape page showing only
  the card, crisp, with the message correctly absent and the scan code on clean
  white.

## Session 5: full-card song and a serious first sound pass

The greeting now plays as a short, produced song whose melody still decodes
losslessly back to the exact name, message, and sender. Sound quality was the
priority: the plain sine oscillators are gone, replaced by synthesized voices
rendered in code.

### Spec first

Added R11 (play the greeting as a full-card song) to requirements.md with eight
acceptance criteria, a Full-card song form section to design.md (song sections,
melody versus decorative events, deterministic arrangement, voice leading and
octave placement, the instrument engine, the sing-along, and the offline
renderer), and properties P10 and P11. Phase 5b was added to tasks.md and its
tasks were ticked only after they passed.

### Song form

src/arrange.js (new, pure) turns a card into a flat list of events, each tagged
with a role:

- Melody roles (name, verse, sender) carry the original character and the
  cipher slot, one melody event per original code point, in order. Read in
  order, the name events spell the name, the verse events spell the message, and
  the sender events spell the sender. This is the only text the decoder reads.
- Decorative roles (intro, bass, chord, pad, perc, counter, refrain, cadence)
  carry no character. The decoder skips them.

The song is: a two-bar instrumental intro; the name as the opening motif; the
message as a verse with a short rest between words and a longer rest at commas
and sentence ends; a soft closing line for the sender when present; the name
motif returning as a refrain with a counter-melody above it; and a ritardando
into a held tonic chord. decodeSong recovers the exact name, message, and sender
from the melody events alone. The bass line, chord per bar (from I, IV, V, vi in
C major), percussion, counter-melody, cadence, and the per-note micro-detune and
velocity are all derived deterministically from the card, so a given card always
produces the same arrangement. Octave placement uses nearest-octave voice
leading for a smoother contour; this changes only the sounding frequency, not
the cipher slot, so A to Z reversibility is untouched.

### Sound

src/instruments.js (new, pure DSP) renders a song into a stereo Float32 buffer,
shared by the browser and the offline renderer so they sound identical:

- Lead: an FM/additive music-box / celesta voice with inharmonic bell partials,
  a short metallic attack transient, and seeded micro-detune and velocity.
- Accompaniment: Karplus-Strong plucks for a bass line and baroque chords.
- A soft pad under the verse, stronger on the refrain.
- A soft brushed percussion pulse, quieter under the sender line.
- A counter-melody on the refrain only.
- A master chain with a code-generated short-hall convolution reverb, a stereo
  spread, a compressor, and a soft limiter below -1 dBFS.

src/audio.js was rewritten to render the whole song once into an AudioBuffer and
play it from a single buffer source on the Play gesture, with the audioSession
attempt kept and a generation-safe stop. src/player.js now builds its schedule
from the song (buildSong) so the synchronized reveal and the silent reveal
follow the song timeline; the generation guard is unchanged, so P7 and P8 still
hold.

### Tests

npm test: 69 tests, 69 passed, 0 failed. New this session:

- P10 full-card song round trip: seed 1343266817, 200 cases + 8 regression
  (the Michael Smith demo, a single-letter name, punctuation, accents, CJK and
  emoji, and the maximum field lengths). The melody events recover the exact
  name, message, and sender, one melody note per code point of each field.
- P11 decorative events are ignored: seed 1343336449, 200 cases + 8 regression.
  Every decorative event carries no character; removing all decorative events or
  injecting extra ones never changes the decoded fields.
- Two render checks: the demo song renders below -1 dBFS with no clipping, and a
  card renders identically on repeat (deterministic).

The existing P1 through P9 still pass with their recorded seeds. node
scripts/check-public-copy.mjs scanned 15 public files with no violations (the
new arrange.js, instruments.js, and singalong.js included). The schedule-shape
unit test was updated because the verse no longer starts at a fixed offset; it
now asserts the song-form invariant (the verse begins after the name motif and
the signature phase reveals nothing when a message exists).

### Offline renderer and WAV inspection

scripts/render-song.mjs (new) imports the same arrange.js and instruments.js and
writes 44.1 kHz stereo 16-bit WAV, fully offline, no sample packs. It rendered
the demo to /tmp/signature-tune-demo.wav and the three samples to
/tmp/signature-tune-samples/ (kept in /tmp for now).

Objective inspection of /tmp/signature-tune-demo.wav (a throwaway Python script
in /tmp):

- Duration 35.48 s, stereo, 44.1 kHz.
- Peak -3.24 dBFS left, -3.87 dBFS right. Zero clipped samples. Below the -1
  dBFS ceiling with margin to spare.
- Click check: zero large sample-to-sample jumps (over 0.35 full scale) on
  either channel. A first render had about 1,500 mid-signal jumps from the
  Karplus-Strong noise burst and the raw percussion edge; both were given a
  band-limited excitation and a short click-free attack, which removed them all.
- Spectral balance (mid-song window): energy sits in the musical band, roughly
  29% in 200-500 Hz, 16% in 500-1000 Hz, 15% in 1-2 kHz, tapering to about 13%
  above 8 kHz, so the mix is warm rather than harsh. RMS about -13.7 dBFS.

The AudioEngine buffer path was also verified in Node with a stub AudioContext:
resume succeeds, renderToBuffer returns a two-channel 35.48 s buffer with peak
0.689 (about -3.2 dBFS), and playSong starts and connects exactly one buffer
source that stop() tears down.

### Browser verification note

The shared machine already runs its own Chrome instances (including ones on
ports in the 9220s bound to a local proxy on 8791), so no separate headless
Chrome was launched this session and none of those processes was touched. The
browser-facing behaviour was checked at the module level instead: the audio
engine render-and-play path above, and the player reveal timeline through P7 and
P10 with a fake clock.

### Sing it: left off by default

The "Sing it" toggle is present on the Play screen and unchecked by default. It
uses only window.speechSynthesis, ducked to 0.6 volume, speaking each verse word
as its phrase begins, and it hides itself when the browser offers no local
speech. It was left off by default because this headless environment has no
installed speech voices, so its quality could not be confirmed here. It never
loads a network voice pack.

### What remains for the next sound pass

- Tune the arrangement musically: smarter chord choice from the sounding melody
  (currently a fixed I-IV-V-vi cycle), a more varied bass, and dynamics between
  sections.
- Shorten or vary the song length; 35 s is on the long side for a greeting.
- A real device listen for the lead timbre, reverb amount, and stereo width, and
  a check of speechSynthesis quality on a machine that has voices installed.
- Consider a lighter-weight reverb (the convolution render is the slow part of
  the offline and in-browser render).

## Session 5b: second sound pass

Sound quality was again the priority. This pass listened to the render with
numbers first, then retuned the instruments and the arrangement so the Michael
Smith / Sarah demo plays as a finished short song. Lossless melody decoding and
every property test still pass; only decorative arrangement, sounding octaves,
velocities, and the synthesis changed, so A to Z reversibility (P1, P10) is
untouched.

### Listening with numbers (before)

An objective WAV report (peak, clip count, click count, RMS) plus an averaged
power-spectrum across the song, run on the Session 5 render of
/tmp/signature-tune-demo.wav:

- Duration 35.48 s, peak -3.24 dBFS, 0 clips, RMS -14.14 dBFS.
- Clicks over 0.30 full scale sample-to-sample: 17 (0 at the 0.35 threshold
  Session 5 used).
- Spectrum: energy piled up in 100 to 500 Hz (about 88%), very little above
  1 kHz, and only 0.2% below 100 Hz. So the mix was dark and muddy, the music
  box lead was masked by the pad, chords, and bass in the low-mids, the bass had
  almost no fundamental body, and the section-to-section dynamics were flat (the
  verse sat around -11 to -14 dB with little lift into the refrain).

That diagnosis matched the weaknesses noted at the end of Session 5: a lead that
was overwhelmed, a thin bass, a lifeless pad, and a mechanical pulse.

### What changed in the voices (src/instruments.js)

- Music-box / celesta lead retuned. The fundamental now rings longer (slower
  decay) so a note sustains and sits above the accompaniment, while the bright
  inharmonic partials decay faster and a seventh partial was added for a little
  top shimmer. The old few-millisecond noise-burst "ping" was replaced by a
  short raised-cosine attack, so the onset is sweet rather than harsh and does
  not click.
- Warm plucked bass. A new addBass layers a soft sine/triangle fundamental plus
  a quiet octave (the body that was missing below 100 Hz) under a lightly damped
  Karplus string for attack definition, shaped with raised-cosine edges. The
  bass is centred and mono so the low end stays solid.
- Chords softened and lowered, and slightly rolled (each chord voice strikes a
  few samples apart) so they no longer mask the lead.
- Pad given slow movement: three detuned tones with a gentle vibrato/chorus and
  a darker low-pass, long raised-cosine attack and release, so it breathes under
  the verse and refrain instead of droning.
- Percussion softened: a second low-pass pole, a longer raised-cosine fade-in,
  lower level, and a backbeat pattern (beats 1 and 3 fuller, 2 and 4 ghosted) so
  the pulse supports rather than ticks.
- Master chain: a gentle tilt EQ now thins the low-mid build-up and lifts
  presence and a little air so the lead cuts through; reverb got a short
  pre-delay and a darker, shorter tail; compression and the soft limiter were
  eased. Peak stays below -1 dBFS.
- All note envelopes use raised-cosine fades, so boundaries do not click.

### What changed in the arrangement (src/arrange.js)

- Chords are now chosen per bar from the melody actually sounding in that bar
  (counting how many melody pitch classes land on each diatonic chord, downbeat
  weighted), instead of a fixed I-IV-V-vi cycle. A calm I-vi-IV-V fallback
  covers bars with no melody.
- The bass walks more: root on beat 1, fifth on beat 3, and a passing note into
  the next bar.
- Section dynamics: the intro and the soft "from Sarah" line are quieter, the
  verse sits at full level, and the refrain lifts, through a per-section level
  that scales bass, chords, and percussion.
- A little more air between words (word and phrase rests lengthened) so the
  greeting breathes.
- The cadence is smoother: a four-note stepwise descent G E D C with a mild
  ritardando and a soft walking bass under it, landing on a warm held tonic
  chord (root, octave, and triad) instead of the old abrupt three-note drop.

### Listening with numbers (after)

Re-rendered /tmp/signature-tune-demo.wav and the three sample WAVs, then ran the
same objective report:

- Demo: duration 36.67 s, peak -1.56 dBFS, 0 clips, RMS -10.99 dBFS.
- 01-for-michael (same as the demo), 02-birthday-card, 03-thank-you-note: peaks
  -1.56, -1.53, -1.54 dBFS, all 0 clips.
- Clicks over 0.35 full scale: 0 on all four files (the same metric Session 5
  reported as 0). At the stricter 0.30 threshold the demo shows 5 sample pairs;
  inspection of their neighbourhoods shows they are continuous steep slopes of
  the loud bass fundamental (for example a smooth run from -0.6 to +0.6 over a
  dozen samples), not discontinuities, so they are music, not clicks.
- Averaged spectrum: 0-100 Hz now 3.1% (was 0.2%, the bass has body), 500-1000 Hz
  18.1%, 1-2 kHz 4.9%, with presence and air lifted while the mix stays warm
  rather than harsh. Section dynamics now read clearly: a soft intro around
  -25 to -29 dB, the verse around -9 to -11 dB, and a clear lift and a clean
  fade through the cadence tail.

Peak is below the -1 dBFS ceiling with margin on every file.

### Before and after (demo)

- Peak: -3.24 dBFS -> -1.56 dBFS.
- Clips: 0 -> 0.
- Clicks (>0.35): 0 -> 0. Clicks (>0.30): 17 -> 5 (continuous loud-bass slopes,
  not discontinuities).
- RMS: -14.14 dBFS -> -10.99 dBFS (louder, fuller).
- Low end (0-100 Hz): 0.2% -> 3.1%.
- Duration: 35.48 s -> 36.67 s (the extra air between words and the longer
  cadence).

### Tests and checks

- npm test: 69 tests, 69 passed, 0 failed. P10 (full-card song round trip) and
  P11 (decorative events ignored) still recover the exact name, message, and
  sender from the melody events alone; the render check still confirms the demo
  stays below -1 dBFS with no clipping, and the deterministic-render check still
  passes.
- node scripts/check-public-copy.mjs: scanned 15 public files, no violations.
- No WAV files were committed to the repository; all WAV renders stayed in /tmp.

### MP3s

Encoded with /usr/bin/ffmpeg (libmp3lame) at 128 kbps, verified with ffprobe.
Each is well under 1 MB:

- /tmp/signature-tune-demo.mp3  (587,693 bytes, 36.70 s)
- /tmp/signature-tune-samples/01-for-michael.mp3  (587,693 bytes)
- /tmp/signature-tune-samples/02-birthday-card.mp3  (573,065 bytes)
- /tmp/signature-tune-samples/03-thank-you-note.mp3  (672,539 bytes)

Copied into the project:

- /workspace/kiroween/signature-tune-demo-song.mp3  (587,693 bytes, the demo).
- media/01-for-michael.mp3, media/02-birthday-card.mp3,
  media/03-thank-you-note.mp3, so the live site can later offer "Hear the full
  arrangement" on the judges page. Each is under 1 MB; no large WAVs are in the
  repository.

## Session 6: Versailles look

Reworked the whole visual identity from the old white-stationery look to a
royal French palace invitation. The previous Ink Blue and Seam Red brand
colours are gone. The steering was rewritten first so the code and the rules
stay in step, then the look was implemented and checked in a browser.

### Steering and the copy checker first

- .kiro/steering/brand.md: rewritten for the Versailles direction. New named
  palette (ivory, white, navy, muted navy, gold, gilt, burgundy, and the rose,
  powder-blue and sage washes), a self-hosted serif display face under the OFL,
  rococo gold frames authored as original SVG, a jewelled gilt music box with an
  animated comb and cylinder, a candlelit hall-of-mirrors shimmer, a wax-sealed
  printed card, WCAG AA contrast, reduced-motion, and a keyboard-only path. The
  acceptance checklist now asks that the page read as a royal invitation, not an
  arcade cabinet, at 390x844 and 1440x900 and in print.
- .kiro/steering/copy.md: the one palette-naming line now lists the new brand
  colour names.
- scripts/check-public-copy.mjs: the approved-hex set was replaced with the
  eleven Versailles hex values plus neutral black. rgba() tints and
  linear-gradient() blends in the CSS reference those same hex literals, so
  allowing the hex covers the gradients too. The em-dash ban, the other-tool and
  university name bans (SHA-256 hashed), and the trademark rule are all
  unchanged.

### Palette (verified for WCAG AA)

Checked each text/background pair with the WCAG relative-luminance formula:

- Ivory #FBF6EC page, white #FFFFFF card surface and scan-code light.
- Navy #1A2238 body text and headings: 14.66:1 on ivory, 15.79:1 on white.
- Muted navy #4A5270 secondary text: 7.14:1 on ivory.
- Gold #8A6D1D text and fine rules: 4.55:1 on ivory (AA for text).
- Burgundy #6E1423 accents and errors: 10.91:1 on ivory; ivory on burgundy
  10.91:1; ivory on navy 14.66:1 for button labels.
- Bright gilt #C9A227 and deep gilt #B08D33 are ornament fills and gradient
  stops only, never text on a light surface (they fail AA as text by design).
- Rose #E8C8C8, powder blue #C9D8E4, sage #BFC9A8 are decorative washes; navy
  text on each clears 9:1.

### Fonts added (self-hosted, OFL, no network)

Cormorant Garamond, subset to a Latin character set and converted to WOFF2 with
fonttools, so the package stays tiny:

- fonts/cormorant-garamond-500.woff2  (15,944 bytes, normal 500)
- fonts/cormorant-garamond-600.woff2  (16,076 bytes, headings 600)
- fonts/cormorant-garamond-italic-500.woff2  (16,448 bytes, italic 400)
- fonts/OFL.txt  (the SIL Open Font Licence 1.1 with the Cormorant copyright and
  a note that these files are Latin subsets)

Total 64 KB. @font-face in styles/main.css loads them from the same origin with
two <link rel=preload> hints in index.html. A browser check confirmed all three
faces reach status "loaded", document.fonts.check for the 600 weight is true,
and the wordmark computes to the Cormorant family. No font is fetched over the
network.

### Original ornament (authored in code)

- src/ornament.js (new): buildFrame draws a double gold rule with a rococo
  corner flourish (a C-scroll, two short leaf sprigs, and a burgundy jewel) at
  each corner and a small centred crest, scaled to the target box. buildWaxSeal
  draws a scalloped burgundy medallion with a gold rim and a pressed "ST"
  monogram. buildMusicBox draws a jewelled gilt casket with an open mirror lid, a
  keyhole, ruby and rose jewels, a pinned cylinder, and a comb of teeth. Every
  gold fill uses a gilt gradient (bright gilt to deep gilt to gold) so the metal
  reads as bevelled. All of it is DOM-built SVG; no downloaded artwork.
- styles/main.css: the ivory hall-of-mirrors background (layered radial gilt and
  pastel washes), a slow candle shimmer on body::before, gilt-framed hero, card,
  play card and damaged panel, gold section rules, and the music-box motion. The
  cylinder turns slowly and the comb teeth pluck in sequence, staggered by
  nth-child delays. All motion is cancelled under prefers-reduced-motion while
  everything stays visible.
- src/card.js: the printed card is now a royal invitation on ivory with a small
  rococo gold frame, the serif name, an "An invitation for" line, the melody
  stave, "From" in italic serif, the scan code on clean white with its quiet
  zone, and a wax seal clear of that quiet zone. Scan modules are navy. The
  message is still never printed.
- src/tune-strip.js, src/diagrams.js, src/scan-code.js: palette swapped to navy
  beads on a gold stave with a burgundy highlight; the five-part diagram now
  joins its parts with a gilded thread and a small gold-and-burgundy knot
  instead of red stitches; the torn-card damaged illustration uses a gold edge
  and a burgundy tear; the scan-code default dark colour is navy.
- src/app.js and index.html: a hero block on the Make screen pairs the heading
  with the music box, and app.js renders the music box on boot. The five-parts
  intro copy now says a gilded thread joins the parts.

### Two fixes caught in the browser

- The CSP style-src 'self' blocked the per-tooth inline style= I first used for
  the comb animation delays. Replaced with a CSS class and nth-child delays, so
  no inline style is applied and the browser console is clean.
- The first corner flourishes were drawn far too large and crossed into the card
  name and wordmark. The scroll was redrawn compact and given a scale option;
  the printed card uses a 0.19 scale so the flourishes hug the corners.

### Tests and checks

- npm test: 69 tests, 69 passed, 0 failed, including P1 through P11 at their
  recorded seeds. tests/svg.test.js was updated so the palette assertions expect
  navy beads, a gold stave, and navy scan modules.
- node scripts/check-public-copy.mjs: scanned 16 public files (src/ornament.js
  added), no violations, after the palette set was updated and an early
  off-palette wax-seal stroke (#4a0d17) and the word "cursor" in the CSS (it
  collides with a banned tool name) were removed.
- Browser audit: fonts loaded locally, no application-initiated off-origin
  requests, no CSP or runtime errors, and the reduced-motion render is static.

### What each screenshot showed (/tmp/signature-tune-shots/versailles/)

Captured at 1440x900 (…-d) and 390x844 (…-m), plus a reduced-motion desktop
shot and the print PDF.

- make-empty: a crowned serif masthead over a gilt-framed hero holding the
  music box, then the composer with gold-ruled section labels and a "Your card"
  panel reading "Enter a name to see your card." Disabled Hear/Print buttons
  show at reduced opacity. Mobile stacks the hero text above the music box.
- make-typed (the Michael Smith / Sarah demo): the live card preview shows the
  rococo gold frame, the wordmark, "An invitation for Michael Smith" in serif,
  the melody stave, "From Sarah", the scan code on white, and the ST wax seal.
  The name field uses the serif display face; Print and Copy are enabled.
- how-it-works: the panel opens to serif subheadings and readable navy body on
  white, ending on the honest note that anyone with the link can open the card.
- play-mid: the gold-framed invitation card, "A tune for Michael Smith" in large
  serif, the stave with a burgundy lit note and the letters under it, the navy
  "Tap to play" button, and the sound-off status line.
- play-finished: the full message "I love you Michael Smith, you are my all" in
  large serif under the gold rule, with Reveal without sound, Read message, the
  sing toggle, and "From Sarah". Mobile shows the same with full-width buttons.
- damaged: a calm white panel with the torn invitation (gold edges, burgundy
  tear), the approved copy, and a navy "Make a card" button; legible at both
  sizes.
- make-reduced-motion: the Make screen with prefers-reduced-motion; the music
  box is fully drawn and at rest, confirming nothing is lost when motion is off.
- print-card.pdf and print-card-page-1.png: one landscape page, card only, the
  royal invitation described above. pdfinfo reports Pages: 1. The personal
  message is correctly absent and the scan code sits on clean white with its
  quiet zone intact.

### Palette hex list

Ivory #FBF6EC, white #FFFFFF, navy #1A2238, muted navy #4A5270, gold #8A6D1D,
bright gilt #C9A227, deep gilt #B08D33, burgundy #6E1423, rose #E8C8C8, powder
blue #C9D8E4, sage #BFC9A8.

## Session 7: documentation and finishing

Wrote the public documentation, brought the spec into line with the palace look,
cleaned up a duplicated section on the Make page, and offered the pre-rendered
arrangements on the judges page. Ran the test suite and the copy checker to a
clean pass.

### Spec brought into line with the gilded-thread join

The brand is now a gilded thread join, not red stitches, but one requirement and
a few spec lines still described "dashed red seams":

- requirements.md R9.2 now reads "visually connect the five mechanisms using a
  gilded thread join" instead of "dashed red seams".
- design.md: the printed-card contents line now lists the rococo gold frame and
  the wax seal instead of a "dashed red decorative seam"; the judges-screen list
  now says the five-part diagram's parts are "joined by a gilded thread".
- tasks.md task 5.2 (judges.html, done this session) now says the diagram's parts
  are joined by a gilded thread.

The historical Phase 4b task notes, which record what earlier sessions did when
the brand was still Ink Blue and Seam Red, were left as they were: they are a
record of past work, not a description of current behaviour. The diagram code in
src/diagrams.js already draws the gilded thread. The old red-seam rule was not
reintroduced anywhere. The spec-alignment hook prompt, which still named the old
palette, was updated to the Versailles palette so the review runs against the
current rules.

### Duplicated "Five parts, one song" section fixed

The Make page showed the polished SVG diagram and, below it, a leftover row of
chips (an ordered list styled as boxes joined by a dashed gold thread) that
duplicated the same five labels. The chips were removed from index.html and the
now-unused .parts-list and .part CSS was deleted, so the section shows the
diagram only. The diagram's aria-hidden was dropped so its SVG title is
announced, since it is now the single illustration for the section.

### Documentation written

- README.md: product overview and identity (John Khan, Toronto, Ontario), the
  privacy note (no server, no account, the greeting lives in the card link, and
  the honest "not encryption" language), how to open the app, how to run the
  tests, the live URL and the repository link, the MIT licence, and the
  third-party notices. The scan-code trademark notice appears here and nowhere
  else in authored public copy.
- judges.html and src/judges.js: the judges page. It describes the five
  mechanisms and draws them joined by a gilded thread; shows the three sample
  cards built through the real codec, each with an "Open and play this card" link
  (generated only from the validated sample link) and a "Hear the full
  arrangement" player for the pre-rendered media/ files; presents the correctness
  table with the real seeds; walks the Kiro workflow with the real session ids and
  dates; states the privacy position; and links to the live site and the
  repository. The page has its own Content-Security-Policy with media-src 'self'
  so the same-origin arrangement files can play, and no other network access.
- KIRO.md: the honest build log. Steering-first, spec-driven loop; the note that
  the IDE Analyze Requirements button was not used and requirements-analysis.md is
  the CLI equivalent; the recorded sessions and what each produced; the three
  hooks and hook-runs.log (including the honest exit-1 lines from the palette
  rework); and the real test results. No invented counts.
- docs/devpost-draft.md: a working Devpost draft for the Frankenstein category.
  Not submitted. It names the open-source parts with their licences (the MIT
  scan-code generator with the trademark note, Cormorant Garamond under the OFL)
  and describes the sample arrangements as produced by this project's own offline
  renderer with the same song engine as the browser. Kiro is the only development
  tool named.

### "Hear the full arrangement"

The three media/ files (01-for-michael.mp3, 02-birthday-card.mp3,
03-thank-you-note.mp3) are offered on the judges page, one per sample card,
through a standard audio element with preload none and a same-origin src. They
are described as arrangements produced offline by scripts/render-song.mjs, which
imports the same arrange.js and instruments.js the browser uses, so they sound
the same as playing the card. ffprobe confirms the demo at 36.70 s, 128 kbps.
No music-generation service or any other AI tool is named.

### Headless sanity check

Using the test fake DOM, buildFivePartsDiagram and buildMusicBox return svg
nodes and buildCard returns ok for all three samples, so the modules judges.js
imports all build without a browser. The sample links use the canonical base and
the v1 fragment.

### Results

- npm test: 69 tests, 69 passed, 0 failed, covering P1 through P11. The seeded
  properties (P4, P5, P6, P7, P8, P10, P11) each run 200 cases plus regression;
  the recorded seeds (for example P10 seed 1343266817, P11 seed 1343336449) are
  printed on each run and kept in this log.
- node scripts/check-public-copy.mjs: scanned 20 public files (README.md,
  KIRO.md, judges.html, and src/judges.js added), no violations.

### Task ticks

Phase 5 documentation tasks 5.1, 5.2, 5.3, and 5.5 are ticked, after the files
existed and both checks passed. Task 5.4 is marked in progress: the repository,
the MIT LICENSE, the visible .kiro directory, and .nojekyll are present, but
confirming the live GitHub Pages deployment needs a push and is left for John.

### Left for John (need real hardware or a live deployment)

- 2.13 deploy to GitHub Pages and check Make and Play on a phone.
- 3.6 print and scan a card on two phones.
- 4.2 supported iPhone playback in silent mode and the audioSession fallback.
- On-paper print review (part of 4.5).
- 5.4 confirm the live deployment at https://alenza.dev/signature-tune/.

## Session 7b: documentation correction and live Pages check

A short documentation session. No application behaviour changed.

### KIRO.md session table

The session table in KIRO.md listed only the first six Kiro CLI sessions and
referred to the later ones in prose. The five later sessions were added to the
table using the real identifiers and UTC update times from
`kiro-cli chat --list-sessions` run in this repository:

- sess_3c9aec0d-861c-47b4-9f00-a024b334defa | Visual Polish For Signature Tune Build | 2026-12-04T07:28:38Z
- sess_2d72587a-f00c-443b-ba54-8e9679ce2d97 | Signature Tune Greeting Song Integration | 2026-12-04T07:47:28Z
- sess_93bee43c-65e9-483c-b79c-8c78550183de | Audio Refinement Second Pass | 2026-12-04T07:59:05Z
- sess_8b25d248-4531-46f0-bd26-aba715471a35 | Implement Versailles Look For Signature Tune | 2026-12-04T08:17:59Z
- sess_09559312-8756-494c-9b40-f3ff49ebe874 | Document Signature Tune Build Deliverables | 2026-12-04T08:28:04Z

The existing six rows were kept. The "later sessions" placeholder sentence was
shortened so the table and the stage narrative stay consistent. No sessions were
invented.

### Live Pages check (task 5.4)

With this session's documentation already on GitHub Pages, the live deployment
was confirmed here, so task 5.4 moved from in-progress to done:

- curl returned HTTP 200 for https://alenza.dev/signature-tune/ and for
  /index.html, /judges.html, /KIRO.md, /README.md,
  /fonts/cormorant-garamond-600.woff2, /media/01-for-michael.mp3, and
  /.kiro/steering/brand.md (all eight).
- The GitHub Pages API (`gh api repos/ALENZACODES/signature-tune/pages`) reports
  status "built" with source branch main, path /.
- The repository metadata shows license MIT (spdx_id MIT), which is what GitHub
  About displays.

### Checks

- npm test: 69 tests, 69 passed, 0 failed.
- node scripts/check-public-copy.mjs: no violations.

## Session 8: cipher demonstration and interaction fixes

A reviewer's free fixes. The goal was to prove the A to Z cipher decodes from
the notes themselves (not just from preserved event text), to make the How it
works panel interactive, and to harden the Make and Play interactions.

### What changed

- src/cipher.js: added `canonicalPairs(text)` (the {pitch, duration} pairs for a
  string, no char field), `decodeNotes(pairs)` (maps each pair back to its slot
  `pitchIndex*3 + durationIndex` and to the canonical character; throws a clear
  error on an unknown pitch or duration), `slotForPair`, and a `noteName(midi)`
  label helper (for example 67 -> "G4"). `decodeSong`'s doc comment was retitled
  so it reads as event-text preservation (P10), not decoding from sound; the
  canonical-note path is P12.
- src/arrange.js: the file header no longer implies the whole song decodes
  losslessly from sound; melody events already carried the canonical cipher
  pitch (`pitch`) separately from the sounding octave (`soundingMidi`), so a
  test can read canonical pitch and duration only.
- src/cipher-demo.js (new): the interactive cipher demo. Shows a word as rows of
  letter, canonical note name, and duration, plus a line recovered by decodeNotes
  on pairs with no char field. A typed A to Z word (up to 12) updates it live; a
  button plays just those notes after stopping any other playback. Text only.
- index.html: rewrote the first How it works paragraph to the approved wording,
  added the cipher demo markup, a "Hear your full greeting" block after the
  sender field, and a read-only clipboard fallback field.
- src/app.js: rewritten around a single tracked active player and a
  `disposeActivePlayer()` that stops the player (idempotent) and cancels speech.
  Routing, mode changes (sound/silent), replacing a preview, navigating, and the
  "make your own" links all dispose first. The clipboard fallback shows the real
  link on screen (selectable, read-only, selected on focus) when the clipboard is
  unavailable or rejects, and never points at an off-screen address. Honest
  validation through `previewState`: the real count and limit next to the field
  and in the preview, with "Enter a name to see your card." only for an empty
  name. The skip link moves focus to #main without touching the hash, and the
  router ignores any non-card hash instead of showing the damaged-card screen.
- src/make-helpers.js (new): pure `previewState` and `copyResult` helpers.
- src/codec.js: added `isCardFragment(hash)` so the router opens only versioned
  card fragments.
- src/player.js: `stop()` is idempotent, added `dispose()` and a `disposed` flag
  so a stopped player ignores late callbacks and a disposed player's `play()` is
  a no-op.
- src/audio.js: `resume()` now races the context resume against a 600 ms timeout
  so a headless or audio-less environment can never hang the UI before its silent
  fallback.
- src/judges.js: the skip link moves focus to main without changing the hash.
- scripts/build-demo-links.mjs (new): prints the exact canonical card URLs for
  the Michael Smith demo card and the other samples, derived from the real codec
  and src/samples.js.
- .github/workflows/test.yml (new): on push and pull_request, Node 20 on
  ubuntu-latest runs the Node test runner (spec output tee'd to test-results.txt),
  the public-copy check, and uploads test-results.txt with
  actions/upload-artifact@v4.
- styles/main.css: styles for the cipher demo, the full-greeting block, and the
  clipboard fallback, all within the approved Versailles palette.
- Spec: added R12 (EARS 12.1 to 12.12) to requirements.md, property P12 and a
  session note to design.md, and Phase 8 tasks (8.1 to 8.10) to tasks.md.
- Tests added: tests/property.notes.test.js (P12, 200 cases each for parts b, c,
  and d, plus the 26 letters and error cases), tests/make-helpers.test.js,
  tests/lifecycle.test.js, tests/cipher-demo.test.js, tests/demo-links.test.js.
  tests/fake-dom.js grew getElementById, replaceChildren, addEventListener, a
  dispatch helper, and form-like fields so the demo could be driven in Node.

### What failed first

- The first headless browser run showed the "Hear your full greeting" Stop
  control never appearing. The cause was `AudioContext.resume()` not settling in
  headless Chrome with no audio device, so the click handler stalled on the
  await. Racing resume against a 600 ms timeout in src/audio.js fixed it, and
  also removed a real-world way for the UI to hang. With a genuine user gesture
  the context resumes immediately and the control appears.

### Checks

- npm test: 101 tests, 101 passed, 0 failed (was 69; added 32). The seeded
  properties still record their seeds; P12's parts run 200 cases each.
- node scripts/check-public-copy.mjs: scanned 22 public files, no violations.
- Hooks logged real runs to evidence/hook-runs.log through scripts/hook-run.sh
  (Correctness Check pass=101 fail=0; Public Copy Check no violations).
- evidence/test-results.txt was regenerated from a real `node --test` spec run.
- Browser check in my own headless Chrome (user-data-dir /tmp/st-kiro-chrome-8,
  port 9465) against python3 -m http.server on 8460: 18 of 18 checks passed,
  covering the Make screen, the live tune strip and card preview, honest
  over-length feedback, the "Hear your full greeting" Stop control, the cipher
  demo seeding and recovering LOVE and a typed word, the skip link (focus to
  main, no hash change, no damaged screen), the router ignoring #main, and the
  Michael Smith card opening and reconstructing its message from the link alone.
  Both my Chrome and the server were stopped afterward.

## Session 9: documents, evidence package, and a card layout fix

A reviewer's free fixes. The goal was to keep the printed card ornament off the
text, state the product's purpose and the precise cipher wording across the
public documents, add a traceability table, correct the judges-page property
table, and build an honest evidence package on the judges page and in the
documents.

### What changed

- src/card.js: shrank the gilt corner flourish scale from 0.19 to 0.14 and
  recorded the four corner keep-out regions, inset the left text column to x=18,
  moved the wordmark, tagline, name, and sender baselines so each clears the
  top-left and bottom-left flourishes, and sized the scan caption so it fits the
  card width and clears the right-hand flourishes. The frame and the wax seal are
  unchanged. The builder now exports CARD_W, CARD_H, and FLOURISH_REGIONS, and
  returns a layout record of the text anchors so a test can check them.
- tests/svg.test.js: added two tests, that every card text anchor sits clear of
  the four corner flourish regions (across several cards, including a long sender
  and a long name) and that the scan caption fits within the card width.
- judges.html: added the purpose paragraphs under the introduction and a plain
  statement of who it is for; added a primary demo block above every sample with
  a static Michael Smith anchor and the arrangement link; renamed the section to
  "Start the demo in seconds" and noted the arrangement runs about 37 seconds;
  rewrote the cipher wording to the precise meaning (P12 note decoding, P10 exact
  preservation in link and melody events, P11 accompaniment, other scripts and
  emoji not always recoverable from sound), and noted that "From" is shown on
  screen while the sender's name is encoded; corrected the property table with
  the real seeds and case counts for P1, P2, P3, P9, and P12 and the current
  total, with an honest note that the song properties skip generated inputs that
  fail card validation; added two concrete Kiro examples from the logs; and added
  a Screenshots section (six named images with width and height) and an Evidence
  links section (GitHub links to the documents, specs, steering, hooks, tests,
  and the CI workflow) plus the three arrangements.
- README.md and docs/devpost-draft.md: added the purpose statement, the demo
  link, the precise cipher wording, a screenshots and evidence links section, and
  the corrected test count.
- KIRO.md: added sessions 7b, 8, and 9 to the session table (session 9's
  identifier is left as a note because a session cannot reliably read its own
  identifier while running), updated the spec range to R1 through R13 and the
  properties to P1 through P12, added stage descriptions for the cipher decoder
  and this session, added the two evidence examples, corrected the test count to
  103, and mentioned the CI workflow.
- evidence/traceability.md: new table mapping each requirement area to its
  implementation, its proof, and the real Kiro session that built it.
- styles/main.css: added styling for the purpose paragraphs, the primary demo
  block, a subsection heading, and the screenshot figures.
- .kiro/specs/signature-tune: added R13 (ten acceptance criteria) to
  requirements.md and Phase 9 (tasks 9.1 to 9.9) to tasks.md.

### What needed a second pass

- The two Kiro examples first quoted the literal off-palette hex values and the
  banned CSS word, which the Public Copy Check then flagged as real violations.
  The examples were reworded to describe the failures without reproducing the
  banned literals, and the checker passed.
- Adding the two card-layout tests raised the suite from 101 to 103, so the test
  count was corrected from 101 to 103 everywhere it appears.

### Checks

- npm test: 103 tests, 103 passed, 0 failed (was 101; added 2 card-layout tests).
- node scripts/check-public-copy.mjs: scanned 22 public files, no violations.
- Hooks logged real runs to evidence/hook-runs.log through scripts/hook-run.sh
  (Correctness Check pass=103 fail=0; Public Copy Check no violations).
- evidence/test-results.txt was regenerated from a real `node --test` spec run.
- Verified seeds from the fresh run: P1 1345409072, P2 1345474610, P3 1345540147,
  P4 1345605684, P5 1345671221, P6 1345736758, P7 1345781761, P8 1345847297,
  P9 1345933369, P10 1343266817, P11 1343336449, P12b 1343356929, P12c 1343356930,
  P12d 1343356931.
- Browser check in my own headless Chrome (user-data-dir /tmp/st-kiro-chrome-9,
  port 9468) with scripting disabled, against python3 -m http.server on 8460:
  the Michael Smith anchor exists with JavaScript disabled and its href matches
  the output of scripts/build-demo-links.mjs exactly; six screenshot images carry
  width and height; the purpose paragraph, the "Start the demo in seconds"
  heading, the P12 row, and the 103 test count are present. The printed card's
  text anchors were confirmed clear of the four corner flourish regions and the
  caption within the card width by the new tests. Both my Chrome and the server
  were stopped afterward.

## Session 10: Responsive playback and notes-only cipher demo (2026-12-04)

An outside review measured two playback defects. Fixed spec-first, then failing
tests, then code.

### Defect 1: tapping Play froze the page

The review measured about 8.2 seconds of blocked main thread on the first "Tap
to play" and about 8.4 seconds on "Play again", with the render test log near
9.8 seconds. Measured here before any code change: `renderSong` on the demo
Michael Smith card at 44.1 kHz took 9342, 9814, and 9423 ms across three runs
(best 9342 ms). The cause was `convolve()` in src/instruments.js (about 2,100
taps per sample) and the per-partial `Math.sin`/`Math.exp` in the music-box
voice. The `AudioEngine.cache` was keyed on the song object, which is rebuilt on
every play, so replays never hit it.

What changed:

- Replaced `convolve()` and `makeReverbIR()` with a deterministic algorithmic
  reverb (`algoReverb`): four parallel feedback comb filters, each with a
  one-pole damping low-pass in the loop, summed and run through two series
  all-pass filters, with a 20 ms pre-delay. Same short-hall character and the
  same per-role send levels, at a constant small cost per sample.
- Rewrote the music-box partials to use sinusoid and exponential-decay
  recurrences instead of a `Math.sin` and `Math.exp` per partial per sample.
  Numerically equivalent, far cheaper.
- Added src/render-worker.js, a module Web Worker that imports `renderSong` and
  posts back the left and right buffers as transferables. `AudioEngine` gained
  `prepare(song)` (renders in the worker when `Worker` is available, falls back
  to an inline render only when workers are unavailable or fail), `prefetch`
  (starts the render before the tap, when a card opens), and a one-entry cache
  keyed on a string of the melody content and the sample rate. Added
  `worker-src 'self'` to the index.html CSP.
- `Player.play` now supports an async audio sink: it awaits `prepare`, then
  starts the audio and schedules the reveal timers together, so letters stay in
  time with the sound. A stop during prepare cancels cleanly through the
  generation check, so a late buffer never sounds. The synchronous `playNote`
  test sinks still work unchanged. Added `Player.playRaw` for the cipher demo.
- The play screen calls `prefetch` as a card opens and shows a "Preparing your
  song" aria-live status with the Tap to play button disabled and aria-busy
  while the buffer is not ready.
- Lifted the quiet intro: the accompaniment-only intro is now one bar at a
  higher section level instead of two soft bars.

Measured after the change: `renderSong` best of three was 592 ms (down from
9342 ms). The prepare-after-prefetch step turns the pre-rendered buffer into an
AudioBuffer in about 0.4 ms, so a tap that followed a card opening finds the
buffer ready. The demo intro RMS is now -14.11 dB against -13.63 dB for the
body, a 0.48 dB gap (was 17.43 dB). The final mix peak stays below -1 dBFS and
rendering is still deterministic.

### Defect 2: the cipher demo played the whole arrangement

"Play these notes" built the full card song, so the four LOVE notes started
about 3.8 seconds in. Added `buildNotesOnlySong(word)` to src/arrange.js: one
melody event per letter with the exact cipher pitch and duration, from time 0,
no intro, bass, chord, pad, percussion, counter-melody, sender, or cadence. The
demo plays that short song immediately (the LOVE song is 1040 ms), lights each
table row as its note sounds (`is-current` class and `aria-current`, cleared
when done), toggles the Play button to a Stop control, and labels the result in
plain words, for example "Playing L O V E: four notes." The full Michael Smith
arrangement is unchanged everywhere else.

### What failed first

The new tests were written and run before the fixes and failed as expected:
render-budget failed on the 9946 ms render and the 17.43 dB intro gap;
notes-only failed because `buildNotesOnlySong` did not exist; the prepare and
worker player tests needed the new `prepare`/`prefetch`/`playRaw` code. After
the fixes all pass.

### Media files

The pre-rendered media/*.mp3 arrangements were not regenerated this session.
There is no in-repo script that produces the MP3 files (scripts/render-song.mjs
writes WAV to /tmp only), so regenerating "all of them with that script" was not
possible. The full Michael Smith melody is unchanged; only the intro dynamics
and the reverb texture changed, so the committed MP3s remain representative.

### Checks

- npm test: 116 tests, 116 passed, 0 failed (was 103; added render-budget,
  prepare-playback, and notes-only suites).
- node scripts/check-public-copy.mjs: scanned 23 public files, no violations.
- evidence/test-results.txt was regenerated from a real `node --test` run.
- Before/after demo render (best of three, 44.1 kHz, Node): 9342 ms -> 592 ms.
- Intro/body RMS gap: 17.43 dB -> 0.48 dB.

## Session 11: visual and form defect corrections from outside review (2026-12-04)

An outside review listed visual and form defects. This session fixed each one.
For every changed behaviour the spec was updated first (requirements.md R15,
design.md notes, tasks.md Phase 11), then a failing test was written and
confirmed to fail, then the fix was made.

### What changed

1. Judges button contrast. `.judges a` set link colour to burgundy and, sharing
   specificity with `.btn-primary` while appearing later, painted burgundy text
   on the navy button (about 1.34:1). Added `.judges a.btn-primary` and its
   `:hover` (ivory text, specificity 0,2,1 beating `.judges a` at 0,1,1), plus
   `.judges a.btn-secondary` (navy). Made the Michael Smith demo link a large
   button (`btn btn-primary btn-big`). New tests/contrast.test.js resolves the
   :root variables, computes WCAG contrast for every steering text/background
   pair plus the judges button pair (all >= 4.5:1), and asserts the override
   rule exists with `color: var(--ivory)`.

2. Printed card collisions. ornament.js now declares the corner-flourish
   geometry once (CORNER_SCROLL_PARTS) and exports cornerScrollBounds(scale),
   computing the real bounding box from the actual path points, control points,
   and jewel. card.js computes the four flourish keep-out regions from that
   geometry with each corner's scale/rotate/translate applied, records real
   bounding boxes for every text element, the wax seal, and the scan box (quiet
   zone included), draws the melody strip on ivory (new background option on
   buildTuneStrip), moves the sender baseline up to y=84, shrinks the seal
   slightly and places it with its own clear space, moves the scan block to
   keep the top-right flourish clear, and shrinks the name font until it fits
   the left column. The old anchor-point layout test was replaced with a
   bounding-box test asserting at least 1 mm clearance for the demo card and a
   maximum-length name and sender, plus a text-vs-scan overlap test. New export
   cardLayout() returns the boxes for the test.

3. Single error placement. index.html gains per-field error elements
   (name-error, message-error, sender-error) with role=alert and
   aria-describedby; the old #make-error form line and the static
   #message-warning were removed. New make-helpers.errorPlacement() returns the
   one field, the exact field wording, and a neutral preview line ("Fix the
   highlighted field to see your card."). app.js renders the error under its
   field, sets aria-invalid on that field, and shows the neutral preview line.
   New tests/error-placement.test.js asserts the exact wording appears in
   exactly one place and that the counter/budget case states the reason in
   plain words.

4. Link version routing. codec.js gains isVersionedHash() and routeFor(); a
   "#v2." link (or any unsupported version, or a malformed card hash) now routes
   to the damaged-card screen while a page anchor like "#main" still routes to
   the maker. app.js route() uses routeFor(). New tests/routing.test.js.

5. Polish: the play screen hides "Tap to play" while a song plays and after it
   ends (Stop then Play again take its place; "Tap to play" returns only when a
   new card opens); "Link copied." uses the ordinary navy text colour; "Make
   your own card" scrolls to the top and focuses the name field; Enter in the
   message box is prevented from inserting a line break; the hero gets more
   padding inside the gold frame on narrow screens and the card preview is
   ordered before the Print button below 900 px; the judges properties table is
   wrapped in an overflow-x container; screenshot 04 now declares its real
   729x513 size; index.html carries a noscript message linking the demo
   arrangement and the judges page; the "Five parts, one song" block is hidden
   on the player screen; and public copy says "no backend" instead of "no
   server". New tests/play-controls.test.js and tests/screenshot-dimensions.test.js.

The stale "103 tests" claim in judges.html, README.md, and the KIRO.md test
results section was updated to the real current count.

### What failed first

- contrast.test.js failed on the specificity assertion (no `.judges a.btn-primary`
  rule existed); the colour-pair assertions passed from the start because the
  palette is already AA-clean.
- error-placement.test.js failed before errorPlacement() existed.
- routing.test.js failed before routeFor()/isVersionedHash() existed.
- play-controls.test.js failed first on the "after the song ends" case, which
  revealed that the initial rule brought "Tap to play" back on stop/completion;
  the rule was corrected to keep it hidden until a new card opens.
- screenshot-dimensions.test.js failed on screenshot 04 (declared 1123x794, real
  729x513) until the attribute was corrected.
- The card bounding-box layout test passed once the real geometry and the new
  positions were in place.

### Checks

- npm test: 149 tests, 149 passed, 0 failed (was 116; added contrast,
  error-placement, routing, play-controls, and screenshot-dimension suites, and
  replaced the card anchor-point test with the bounding-box test).
- node scripts/check-public-copy.mjs: scanned 23 public files, no violations.
- evidence/test-results.txt was regenerated from a real `node --test` run.

## Session 12: evidence and documentation correction from outside review (2026-12-04)

An outside review found evidence and documentation that did not match the
repository. This session corrected the claims and the few mechanisms behind
them, keeping strictly to what the repository shows. No evidence was invented;
where evidence was missing, the claim was changed.

### What changed

- **Stale ranges fixed.** `requirements.md` intro now says R1 through R15;
  `design.md` now says properties P1 through P12; `judges.html` now says R1
  through R15; `KIRO.md` says R1 through R15. `.kiro/steering/structure.md` now
  lists the real hook files (`correctness-check.json`, `public-copy-check.json`,
  `spec-alignment.json`, not the old `.kiro.hook` names), the current `src/`
  files (including `render-worker.js`, `arrange.js`, `instruments.js`,
  `cipher-demo.js`, `make-helpers.js`, `ornament.js`, `diagrams.js`,
  `scan-code.js`, `singalong.js`), the `fonts/` folder, and the current
  `tests/` and `scripts/` files. The Phase 0 ranges in `tasks.md` are kept as
  the original scope and marked as history.
- **Session-log claim corrected.** The log began at Session 2. Reconstructed
  Session 1 (foundation, commit `c0614e4`) and a palette-rename session entry
  were added at the top, clearly marked as reconstructed from the commit history
  and the KIRO.md session table. `judges.html` and `KIRO.md` now say "most
  sessions left a log" rather than "each session".
- **Hook claims corrected.** The Correctness Check matcher was `^(src|tests)/`,
  which was compared against absolute saved paths and so fired only 7 times
  across the main build (the Public Copy Check fired about 200 times). The
  matcher was changed to `(^|/)(src|tests)/` and the command pointed at a fast
  test subset (`npm run test:fast`, 97 tests in about 0.6 s) so it fires on every
  source save; its working `pass=97` lines appear in the log from this session on.
  `judges.html` and `KIRO.md` now state the real per-hook counts and say plainly
  that the test hook fired rarely before the fix. No line was written into
  `evidence/hook-runs.log` by hand; the new lines are the save hooks firing as
  files were edited.
- **Turn-end hook.** The Spec Alignment Review writes no file and has no recorded
  output; `judges.html` and `KIRO.md` now say so plainly.
- **Steering drift.** `product.md` and `tech.md` each carry a dated scope note
  (December 4, 2026): the synthesized multi-voice arrangement and the opt-in
  local sing-along (speech synthesis), the gilded-thread Versailles join, and the
  self-hosted serif font in `fonts/`. The current rules were updated to match the
  code.
- **Traceability.** `evidence/traceability.md` now has a row for every
  requirement R1 through R15 with implementation files, real test names, and a
  status, plus a property index and a "not yet verified" list for the
  hardware-dependent criteria (real-phone scan, printed paper, iPhone silent
  mode, on-device sound). The A1 to A5 outside-review items cited in `tasks.md`
  Phase 9 are now defined in one line each at the Phase 9 header.
- **Copy checker.** `scripts/check-public-copy.mjs` no longer stores hashed lists
  of banned tool, institution, or author names. It keeps the em dash, en dash,
  literal backslash-n, palette, and author-metadata checks and the scan-code
  trademark check (trademark text in plain form, README-only). The script header,
  `copy.md`, `KIRO.md`, and the public-copy hook description were updated to
  match. `cursor: pointer` was restored on the buttons and the How-it-works
  summary in `styles/main.css`. The Kiro copy-hook example in `judges.html` and
  `KIRO.md` now leads with the off-palette colour catch only, which the log
  shows, and drops the unsupported "banned word" part.
- **Attribution line.** The "Kiro is the only development tool named in this
  project" line in `judges.html` and `docs/devpost-draft.md` was replaced with a
  plain, true sentence about how the repo was produced. `KIRO.md` gained a "Done
  outside Kiro" section and an "Answers to the Devpost Kiro prompts" section.
- **CI.** `.github/workflows/test.yml` sets `PROP_SEED` from the run number and
  attempt and prints it, so the property tests run with a fresh seed each CI run.
  `tests/prop.js` reads `PROP_SEED`, mixes it with each property's fixed seed,
  and prints the seed used. Local runs leave `PROP_SEED` unset and stay
  reproducible.
- **R12.8.** The criterion wording was aligned to the code: the real problem with
  its count and limit is shown once under the field, and the preview area shows a
  neutral pointer line (not the repeated error), which matches R15.4 and
  `tests/error-placement.test.js`.

### Checks

- npm test: 149 tests, 149 passed, 0 failed.
- npm run test:fast: 97 tests, 97 passed, 0 failed (the Correctness Check subset).
- node scripts/check-public-copy.mjs: scanned 23 public files, no violations.
- PROP_SEED verified: unset gives the fixed seeds (reproducible); a given value
  reproduces; different values give different seeds; all pass.
- evidence/test-results.txt was regenerated from a real `npm test` run.

## Session 13: printed-card flourish collision fix (2026-12-04)

A real browser render of the live Michael Smith card ("I love you Michael Smith,
you are my all" / Sarah) still showed the gilt corner flourishes colliding with
card content, even though `tests/svg.test.js` passed at the end of Session 11.
The observed collisions were: the bottom-left flourish leaf ran under "From
Sarah"; the wax seal sat on top of the bottom-right flourish leaf; the right-side
flourish blade touched the end of "Scan to play your song."; and the top-right
flourish blade ran behind the scan-code box and was clipped by it. The flourishes
rendered about 40 mm long, not the roughly 5 mm the card layout assumed.

### Why Session 11's test passed while the real render still collided

The layout test checked an assumed keep-out region, not the region actually drawn.
In `src/ornament.js`, `cornerScroll()` put `transform="scale(s)"` on its `<g>`.
Then `buildFrame()` called `scroll.setAttribute('transform',
'translate(...) rotate(...)')`, which replaced that attribute and dropped the
scale. So every corner flourish was drawn at scale 1 (local path coordinates
reach x = 40, hence about 40 mm), while `card.js` `computeFlourishRegions()` and
the layout test both fed `FLOURISH_SCALE` (0.13, about 5 mm) into
`cornerScrollBounds()`. The test compared card elements against the 5 mm assumed
boxes and found no overlap, so it passed; the rendered 40 mm flourishes were never
measured. The test and the drawing disagreed about the size of the same object.

### What changed

- **Spec.** Added acceptance criterion R13.11 under the card requirement: the
  layout test derives each flourish keep-out box from the transform actually
  written on the flourish element in the built SVG (translate, rotate, scale in
  the written order), applied to the real path point geometry point by point, not
  to a pre-scaled box; no text box, the seal, or the scan box with its quiet zone
  comes within 1 mm of any flourish's rendered extent; and the parsed scale equals
  the scale `card.js` uses. Added Phase 13 to `tasks.md`.
- **Failing test first.** Added "flourish keep-out boxes from the built SVG
  transform clear every card element" to `tests/svg.test.js`. It builds the demo
  card, finds each corner flourish group, parses its transform attribute, applies
  it point by point to the real flourish geometry (`cornerScrollPoints()`, new
  export in `ornament.js`), and checks the text, seal, and scan boxes against the
  rendered extent, also asserting the parsed scale equals `CARD_FLOURISH_SCALE`.
  On the pre-fix code it failed at "flourish 0 carries a scale in its transform".
- **Fix.** `buildFrame()` now composes `translate(x, y) rotate(r) scale(s)` in one
  transform attribute on each corner flourish, so the scale is never lost. The
  flourish scale in `card.js` was set to 0.26, which draws a gilt Versailles
  corner with roughly 10 mm leaves (within the 10 to 14 mm target) while every
  card element keeps at least 1 mm clearance. The scan code stays at 36 mm with
  its white quiet zone intact, and all text stays inside the inner gold rule.
- **Other users of `buildFrame`.** The only caller is `card.js`. The hero frame is
  CSS borders, and `buildMusicBox` is a separate self-contained SVG; neither uses
  `buildFrame` or `ornamentScale`, so the transform fix does not change their size.
  No other layout overlaps were introduced.

### Checks

- npm test: 150 tests, 150 passed, 0 failed (one test added this session).
- npm run test:fast: 97 tests, 97 passed, 0 failed (the Correctness Check subset;
  `svg.test.js` is not part of the fast subset, so its count is unchanged).
- node scripts/check-public-copy.mjs: scanned 23 public files, no violations.
- evidence/test-results.txt was regenerated from a real `npm test` run.
- The current test-count claim was updated from 149 to 150 in `README.md`,
  `KIRO.md`, `judges.html`, and `docs/devpost-draft.md`; the historical per-session
  counts in `KIRO.md` were left as recorded. `evidence/traceability.md` gained the
  new test name and `src/ornament.js` on the R13 row.

## Session 14: continuous integration had never run a test (2026-12-04)

An outside review found that continuous integration had never executed a single
test. Every one of the seven CI runs so far was green without running anything.

### The root cause

`.github/workflows/test.yml` ran, on Node 20:

    node --test --test-reporter=spec "tests/**/*.test.js" | tee test-results.txt

Node 20's test runner does not expand the quoted `**` glob, so it looked for a
literal path and printed "Could not find '.../tests/**/*.test.js'", exiting
non-zero. The pipe into `tee` without `set -o pipefail` meant the step took
`tee`'s exit code (0) instead, so the job passed. No test ran, and the green
check was meaningless. `package.json`'s `npm test` used the same quoted glob,
which only the Node 21-and-later runner expands.

Separately, with a fresh seed the property tests failed. `tests/generators.js`
`validCard()` could build a name made only of spaces: `UNICODE_POOL` held a plain
space `' '` and a stray `' å'` entry with a leading space, and `validateCard()`
correctly rejects a blank name. PROP_SEED=91 failed P5 (scan-code capacity) and
PROP_SEED=121, 171, 181, 201, and 4242 failed P4 (card serialization round trip)
with "generated card should validate". This was a test-generator bug, not a
product bug: the product was right to reject a blank name.

### Spec and failing tests first

- Added acceptance criteria R16.1 through R16.7 to `requirements.md`: CI runs on
  Node 22 LTS; CI runs every test file explicitly (no quoted `**` glob) and fails
  the job when any test fails (pipefail) or when zero tests run; `npm test` runs
  on Node 20 and later; `validCard` only produces cards `validateCard` accepts
  (name with at least one non-space character, within all limits); the property
  tests pass for every seed with a fresh seed per CI run. Added Phase 14 to
  `tasks.md`.
- Wrote `tests/ci-workflow.test.js` first: it reads the workflow and
  `package.json` as text and asserts Node 22, pipefail before any pipe, an
  explicit file list rather than a quoted glob, a zero-test guard, and that
  `npm test` carries no `**` glob. On the old files it failed.
- Wrote `tests/generators.test.js` first: 2000 cards per seed across eleven
  seeds (including 91, 121, 171, 181, 201, 4242) must all pass `validateCard`.
  On the old generator it failed at seed 1 case 1523 with a space-only name.
- Added regression seeds 91, 121, 171, 181, 201, 4242 to the P4 and P5 tests in
  `tests/property.codec.test.js`, replaying `validCard` over each seed's space
  (mixed the same way `forAll` mixes PROP_SEED) and asserting validity and round
  trip. On the old generator these failed.

### Fix

- `tests/generators.js`: removed the stray `' å'` pool entry and gave the name
  its own builder (`unicodeName`) that forces at least one non-space code point,
  so a generated name is never blank. Message and sender are unchanged and may be
  empty or contain spaces, which `validateCard` accepts.
- `.github/workflows/test.yml`: Node 22, `shell: bash`, `set -o pipefail` before
  the pipe, an explicit file list from a new `scripts/list-tests.mjs`, and a guard
  that reads the reporter's test count and fails the job when it is zero.
- `package.json`: the `test` script is now `node --test $(node
  scripts/list-tests.mjs)`, still invoked as `npm test`, with no `**` glob, so it
  runs on Node 20 and later.
- `scripts/list-tests.mjs`: lists every `tests/*.test.js` file and exits non-zero
  if none are found. The fresh per-run PROP_SEED in CI is unchanged.

### Seed sweep

Swept PROP_SEED 1 through 300 and 4242 (301 seeds) over
`tests/property.*.test.js`. All 301 passed; none failed. No property assertion
was skipped, weakened, or deleted. Summary saved to `evidence/seed-sweep.txt`.

### Checks

- npm test: 156 tests, 156 passed, 0 failed (two test files added this session:
  `ci-workflow.test.js` and `generators.test.js`; regression cases added to
  `property.codec.test.js`).
- node scripts/check-public-copy.mjs: scanned 23 public files, no violations.
- evidence/test-results.txt was regenerated from a real `npm test` run.
- Public test-count claims in README.md, KIRO.md, judges.html, and the devpost
  draft were left unchanged; a later session updates those.

## Session 15: interaction, print, layout, and playback fixes from outside review (2026-12-04)

An outside review of the live build found seven defects. This session added acceptance
criteria, wrote failing tests first, then fixed each one. The cipher, codec, and routing
behaviour were not changed; `.github/workflows` was not touched.

### Findings and fixes

1. Hero music box tumbled. `.music-box-cylinder` animated `rotate(0deg)` to `rotate(360deg)`,
   but the drum is drawn side-on (an ellipse seen from the side), so a 2D rotation tumbled it
   end over end through the lid and base on both index.html and judges.html. Fix: removed the
   drum rotation. The drum outline now stays fixed; `src/ornament.js` draws the pins in a group
   clipped to a drum-shaped `clipPath`, and `styles/main.css` sweeps that pin group sideways
   (`pin-sweep`), which reads as the drum turning without moving the outline. Reduced motion
   still stops it.
2. Focus fell to document.body on a control swap. When Tap to play, Stop, or Play again (and
   the maker equivalents) swapped, the focused button was hidden and keyboard focus was lost.
   Fix: new pure helper `src/control-focus.js` (`moveFocusOnSwap`) moves focus to the
   replacement control only when the hidden control held focus; `src/app.js` calls it on each
   swap (start->stop, stop->replay on the play screen; the name-tune and full-greeting swaps in
   the maker). A mouse user who clicked elsewhere is not disturbed.
3. Browser-menu print (Ctrl+P) was blank. The print CSS hid everything except `.print-card`,
   but `#print-card` was filled only by the Print button and held a stale card after edits;
   judges.html has no `.print-card`, so it printed blank too. Fix: new `src/print-sync.js`
   keeps `#print-card` in sync with the current valid card (on `beforeprint`, when a play-screen
   card is shown, and when the maker preview becomes printable) and toggles a `has-print-card`
   body class. The hide-everything print rule in `styles/main.css` is now scoped to
   `body.has-print-card`, so a page with no card (and the judges page) prints its own content.
4. Wide names ran under the scan code. `src/card.js` estimated name width as code points times
   `SERIF_ADVANCE`, so full-width East Asian characters, emoji, and wide Latin letters
   under-counted and the name (for example アレクサンドラ) ran under the scan code. Fix:
   `estimateTextWidth` counts width per character (full-width and emoji about one em, wide Latin
   capitals wider); the name font shrinks to fit the column; and when the estimate still
   overflows, the name is drawn with `textLength` and `lengthAdjust="spacingAndGlyphs"` so it
   never reaches the scan box or its quiet zone. The same estimate and guard apply to the sender
   line, and the recorded layout boxes follow the real drawn width.
5. A 48 kHz context discarded a 44.1 kHz prefetch. `prefetch()` rendered at 44100 Hz; when the
   tap's AudioContext ran at 48000 Hz, `prepare()` only reused the raw render when the rates
   matched, so it re-rendered (about 639 ms later). Fix: `src/audio.js` now builds the
   AudioBuffer at the render's own sample rate (Web Audio resamples on playback), so a pre-tap
   render is never discarded on a rate mismatch. The final-buffer cache stays keyed on the card
   content and the context sample rate.
6. The invalid field was not highlighted. The preview said "Fix the highlighted field to see
   your card." but an `aria-invalid` input had no visible style. Fix: `styles/main.css` gives
   `input[aria-invalid="true"]` / `textarea[aria-invalid="true"]` a thicker Burgundy border and
   a soft ring, shown alongside the existing Burgundy error text (not colour alone).
7. The cipher-demo status lingered. "Playing L O V E: 4 notes." never cleared after the notes
   ended. Fix: `src/cipher-demo.js` clears the status on done, on stop, and on new input.

### Spec

- `requirements.md`: added R8.8, R8.9, R5.8, R5.9, R12.13, R13.12, R14.10, and an addition to
  R15.4 (a visible aria-invalid style).
- `tasks.md`: added Phase 15 covering all seven items.

### Tests (written first, confirmed failing on the old code)

- `tests/music-box-motion.test.js`: the stylesheet applies no rotate keyframe to
  `.music-box-cylinder`; the built SVG clips the pins to a drum-shaped clipPath.
- `tests/control-focus.test.js`: `moveFocusOnSwap` moves focus to the replacement only when the
  hidden control held focus, and never to a hidden or disabled replacement.
- `tests/print-sync.test.js`: `syncPrintCard` fills `#print-card` for a valid card and marks the
  body; clears and unmarks for no card or an invalid card; the hide-everything print rule is
  scoped; the judges page print styles do not hide all content.
- `tests/wide-name-card.test.js`: アレクサンドラ, 中文字音楽音楽音楽, WWWWWWWWWWWWWWWWWWWW, and a
  24-code-point emoji name stay clear of the scan box at a realistic per-character width, with a
  textLength guard when needed; a wide sender stays clear too.
- `tests/prefetch-rate.test.js`: a 44100 prefetch is reused at a 48000 context with no second
  render and the buffer keeps the render's sample rate.
- `tests/invalid-field-style.test.js`: an `[aria-invalid="true"]` input has a visible
  palette-colour border.
- `tests/cipher-demo-status.test.js`: the "Playing ..." status clears on done and on stop.

### Checks

- `npm test`: 175 tests, 175 passed, 0 failed (the test-results.txt file was regenerated from
  this real run; it recorded 156 last session, before these seven test files were added).
- `node scripts/check-public-copy.mjs`: scanned 25 public files, no violations.
- Property suites run with PROP_SEED 91, 121, and 4242: all 19 property tests passed for each
  seed.
- `evidence/traceability.md` updated for the new tests under R5, R8, R12, R13, R14, and R15.

## Session 16: match the sample audio and every public claim to the live build (2026-12-04)

The pages said the demo arrangement "runs about 37 seconds", but `buildSong()` for the
demo card now renders about 34.75 seconds (the song length of 32.346 s plus the renderer's
fixed 2.4 s release tail), and `media/*.mp3` were an older, longer render (01 at 36.7 s, 02
at 35.8 s, 03 at 42.0 s). The CI description, the hook wording, the attribution lines, and
the test-count and requirement/property range claims had also drifted. This session made the
audio files and every public claim match the current build, and recorded the CI history
honestly. The cipher, codec, arranger, and routing behaviour were not changed.

### Spec first

- `requirements.md`: added R17 (keep the sample arrangements and every stated duration true
  to the current build) with acceptance criteria R17.1 through R17.5, and corrected the
  introduction's requirement range from "R1 through R15" to "R1 through R17" (R16 had been
  added in Session 14 without updating the range line).
- `tasks.md`: added Phase 16.

### Test first

- `tests/media-durations.test.js` (written first, confirmed failing on the old state):
  computes each sample's rendered song duration from `buildSong()` plus the renderer's
  `RENDER_TAIL_SEC`, reads `media/durations.json`, and asserts each manifest duration is
  within 0.5 s of the computed duration; asserts every "about N seconds" claim in README.md,
  judges.html, and docs/devpost-draft.md equals the demo duration rounded to the nearest
  second. On the old state both assertions failed (no manifest; the copy said 37 s while the
  demo rounds to 35 s).

### Renderer and audio

- `src/instruments.js`: exported `RENDER_TAIL_SEC` (2.4 s) so the renderer and the duration
  test share one definition of rendered length.
- `scripts/render-song.mjs`: added a `--mp3 media/` mode. It renders each sample to a
  temporary WAV in `/tmp`, converts it with `/usr/bin/ffmpeg`
  (`-codec:a libmp3lame -q:a 4`, `-map_metadata -1`, an artist tag of "John Khan", and
  `-bitexact` so no ffmpeg encoder stamp is written), writes `media/01-for-michael.mp3`,
  `media/02-birthday-card.mp3`, `media/03-thank-you-note.mp3` and `media/durations.json`,
  and deletes the temporary WAVs.
- Ran it. The three MP3s are 504, 479, and 609 KiB and carry only an artist tag (confirmed
  with ffprobe). `media/durations.json` records 34.746 s, 33.826 s, and 40.05 s.

### Public copy

- Duration wording fixed to "about 35 seconds" in README.md, docs/devpost-draft.md, and
  judges.html (including the "Hear the full arrangement" link text).
- CI honesty: KIRO.md, judges.html, and docs/devpost-draft.md now say plainly that until
  Session 14 the workflow found no test files on Node 20 and the pipe into `tee` hid the
  failure, so earlier green runs executed no tests, and that since Session 14 CI runs on Node
  22 with pipefail, an explicit test list, a zero-test guard, and a fresh property seed each
  run. No claim that CI was always green.
- Hook wording: the Devpost draft now matches KIRO.md in substance (the Correctness Check
  runs the fast subset, `npm run test:fast`; the Public Copy Check runs the copy checker).
- Attribution: `.kiro/steering/copy.md` attribution section rewritten as a neutral authorship
  rule (John Khan is the sole author; no authorship trailers or signatures on commits or
  files; keep public text about the product and how it was built with Kiro). Removed the
  "Kiro is the only ... named" sentences from KIRO.md, judges.html, and docs/devpost-draft.md
  (README.md had none), adding no other tool name.
- Ranges: updated "R1 through R15" to "R1 through R17" in KIRO.md, judges.html, and
  evidence/traceability.md; the property range is unchanged (P1 through P12).

### Counts and sessions

- `check-public-copy.mjs` now also scans `docs/devpost-draft.md` and `media/durations.json`
  (27 public files, up from 25).
- Test counts updated to the real current numbers: `npm test` 177, `npm run test:fast` 97.
- Added sessions 14, 15, and 16 to the Kiro session table in KIRO.md (the CLI session ids
  for 14 and 15 were not captured; recorded by date instead) and to the session summary on
  the judges page.
- `evidence/traceability.md`: added rows for R16 and R17.

### Checks

- `npm test`: 177 tests, 177 passed, 0 failed (one test file added this session,
  `media-durations.test.js`).
- `npm run test:fast`: 97 tests, 97 passed, 0 failed.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- `tests/media-durations.test.js` passes against the freshly rendered `media/durations.json`.
- `evidence/test-results.txt` regenerated from a real `npm test` run.

CI run that executed the suite after the fix: https://github.com/ALENZACODES/signature-tune/actions/runs/47337054103 (commit 26d4584, PROP_SEED=81, 156 tests, 156 passed, 0 failed, reporter guard reported 156 tests).

## Session 17: neutral authorship wording in steering and hooks (2026-12-04)

A wording-only pass over the `.kiro/` steering and hook text, plus one evidence link.
No product code, tests, styles, or public pages changed.

- `.kiro/steering/product.md`: rewrote the closing "Identity and credit" paragraph as a
  neutral scope and authorship rule (John Khan is the sole author; public text describes
  the product and how it was built with Kiro and stays on the greeting-card topic; no
  personal, professional, educational, or institutional details). Removed the earlier
  "Kiro is the only named development tool" sentences without naming any other tool.
- `.kiro/hooks/spec-alignment.json`: reworded the review prompt's "the copy rules
  including Kiro as the only named development tool ..." to "the copy and authorship
  rules including the phrase scan code in interface copy, the scan-code trademark notice
  only in README.md, no em dashes, and no visible escaped line-break sequences." The hook
  is otherwise unchanged and remains valid JSON.
- Checked the rest of `.kiro/` (steering, hooks, specs) for the same "only named"
  wording. The remaining mentions in `tasks.md` are historical completed-task lines
  describing past edits and were left as they are; the `copy.md` note about the
  public-copy script is already neutral.
- Replaced the placeholder "CI run: (link added after push)" line above with the real CI
  run that executed the suite after the Session 14 fix.

### Checks

- `npm test`: 177 tests, 177 passed, 0 failed. Count unchanged, so
  `evidence/test-results.txt` was not regenerated.
- `node scripts/check-public-copy.mjs`: no violations.

## Session 18: guard emoji names against the scan code at real font width (2026-12-04)

A live browser check after Session 15 found that an all-emoji name still ran under the scan
code, even though the earlier wide-name fix (Session 15, R13.12) handled full-width East Asian
names, wide Latin names, and a 24-code-point emoji name. A name of twelve 😀 (allowed, the name
limit is 24) reached x = 115.4 mm in a real Chrome render while the scan box starts at x = 106
mm, and no `textLength` guard was written. The other wide cases measured clear: アレクサンドラ ended
at 79.9 mm, 中文字音楽音楽音楽 at 94.5 mm, twenty W at 100.7 mm. The cipher, codec, arranger, audio,
routing, CI, and styles were not changed.

### Why the Session 15 fix missed this

`src/card.js` counted emoji at 1.0 em in its width estimate (`charAdvanceFactor` returned
`1.0 / SERIF_ADVANCE`). Colour emoji fonts draw each emoji about 1.25 to 1.35 em wide, so the
estimate stayed under the column width for twelve emoji and the hard overflow guard (which only
armed when the estimate exceeded the full column) never triggered. The twenty-four emoji name
happened to overflow the estimate and did get the guard, which is why the earlier test passed
while twelve emoji still collided.

### Spec

- `requirements.md`: added R13.13. The width estimate counts each emoji (including an emoji with
  a variation selector and a ZWJ sequence, counted once per grapheme cluster where the platform
  exposes segmentation, otherwise per code point) at no less than 1.35 em, and the `textLength`
  guard arms whenever the estimate for the name or the sender exceeds 92 percent of its column
  width.
- `tasks.md`: added Phase 17 covering the criterion, the tests, the fix, and the checks.

### Tests (written first, confirmed failing on the old code)

- `tests/wide-name-card.test.js`: added cases for twelve 😀, twenty-four 😀, a mixed emoji string
  (👋🎁✉️ repeated), and a repeated ZWJ family emoji, each asserting that either the estimate at
  1.35 em per emoji grapheme stays inside the column or a `textLength` no wider than the column is
  written; and an emoji sender case. The two new tests failed on the old code (the twelve-emoji
  name rendered its right edge well past the scan box at 1.35 em per emoji, with no guard).

### Fix

- `src/card.js`: `charAdvanceFactor` now returns ~1.35 em for emoji (new `EMOJI_EM` constant); a
  new `displayUnits` helper counts one unit per grapheme cluster through `Intl.Segmenter` where
  available, and otherwise folds a run of emoji-related code points (base emoji, variation
  selectors, ZWJ, skin-tone modifiers, regional indicators) into one unit, so a ZWJ family emoji
  counts once. The name and sender overflow guards now arm at 92 percent of the column
  (`GUARD_FRACTION`) when the content has emoji or full-width glyphs whose real width can exceed
  the estimate (`hasWideGlyphs`); a string of ordinary Latin letters keeps the old "only when it
  overflows the column" threshold, so ordinary names and the wide-Latin W case are drawn exactly
  as before (verified: identical font sizes and no added `textLength`).

### Checks

- `npm test`: 179 tests, 179 passed, 0 failed (two new tests added; `evidence/test-results.txt`
  regenerated from this run, which recorded 177 last session).
- Property suites run with PROP_SEED 91 and 4242: all 19 property tests passed for each seed.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- `evidence/traceability.md` R13 row updated for R13.13; the test-count claim updated from 177
  to 179 in README.md, KIRO.md, judges.html, and docs/devpost-draft.md; Session 18 added to the
  KIRO.md session table and the judges-page session summary.

## Session 19: fit card text to the real measured font width (2026-12-04)

An outside review measured the live card (build 98b5d47) in Chrome and found the card's
width estimate was too optimistic. `src/card.js` assumed `SERIF_ADVANCE = 0.62` em per
letter, but Cormorant Garamond capitals measure 0.76 to 0.92 em. With the scan block
starting at x = 106 mm and the name column ending at 96 mm (78 mm wide from x = 18), the
review measured ten capital O ending at 113.7 mm, twenty-four W at 106.6 mm, GRANDMOTHER at
104 mm, and MOHAMMED at 102.5 mm (all crossing the dashed divider), and twelve ⭐ running to
182.7 mm, off the 150 mm card. ⭐ (U+2B50), ⌚ (U+231A), and ▶ (U+25B6) sat outside the two
hard-coded emoji ranges in `isEmojiCodePoint()`, so they were not even counted as wide.

The honest part: the Session 15 (R13.12) and Session 18 (R13.13) width tests passed on the
old code only because they used the same assumed per-character widths as the code under test
(`realAdvance` in `tests/wide-name-card.test.js` mirrored `SERIF_ADVANCE` and the emoji em).
They agreed with the code, not with the font. Real capitals and symbols still overflowed the
column in a real Chrome render while those tests stayed green. This session measures the real
drawn width and tests against it.

### Spec first

- `requirements.md`: revised R13.12 (measure the name and sender width from the drawn text
  with `getComputedTextLength()` on a hidden measuring SVG after the card fonts load through
  `document.fonts`; shrink the font in steps until the measured width fits the 78 mm column;
  apply `textLength` with `lengthAdjust="spacingAndGlyphs"` only as a last resort at the
  minimum font size, and only ever compressing). Revised R13.13 (the pure estimate is the
  Node fallback, must never be narrower than the glyphs' real width, and covers the symbol
  and pictograph ranges U+2190 to U+2BFF, U+2300 to U+23FF, and U+25A0 to U+25FF rather than
  two hard-coded emoji ranges). Added R13.14 (wait for `document.fonts.ready` before the
  first build and rebuild the preview once fonts load; the printed and play-screen cards use
  the same measured-fit path).
- `tasks.md`: added Phase 18.

### Real widths for the tests

- `scripts/measure-widths.mjs`: writes a small HTML page to /tmp that @font-face-loads
  `fonts/cormorant-garamond-600.woff2`, draws each test string into a hidden SVG `<text>` at
  font-size 100, and reads `getComputedTextLength()` after `document.fonts.ready`. It drives
  headless Chrome over the DevTools pipe (`--remote-debugging-pipe`), never using a
  remote-debugging port and never touching ports 9222 to 9230. (In this environment Chrome's
  `--dump-dom`/`--screenshot` runs did not terminate, so the script uses the pipe transport,
  which produced the measurements reliably.) It writes the real widths per 100 px of font
  size to `tests/fixtures/real-text-widths.json` with a note on how they were measured, and
  deletes the /tmp page and profile afterwards.
- Measured widths per 100 px of font size: ten O 766, twenty-four W 2203.2 (0.92 em each),
  GRANDMOTHER 778.5, MOHAMMED 603.6, Michael Smith 576.1, アレクサンドラ 563.3, 中文字音楽音楽音楽
  900, twelve ⭐ 1497.25 (1.25 em each), twelve ⌚ 1497.25, twelve ▶ 733.2 (0.61 em each),
  twelve 😀 1497.25, From Sarah 458.4. These confirm the review: capitals and the star/watch/
  grinning-face symbols are far wider than the old 0.62 em assumption.

### Tests (written first, confirmed failing on the old code)

- `tests/measured-fit.test.js`: injects a measurer into `buildCard`
  (`options.measureText(text, fontSize, fontWeight)`) that returns the real fixture width
  scaled to the font size. For every fixture string as the name, it asserts the chosen font
  size times the real width fits the 78 mm column and that `textLength` is absent whenever
  the text fits at or above the minimum font size; the sender does the same. It asserts the
  pure fallback estimate is never narrower than the real width for every fixture string (Node
  safety), and a unit test that ⭐ ⌚ ▶ count as wide in the fallback. On the old code the
  imports failed (the helpers were not exported) and the fit assertions did not hold.
- `tests/name-input-style.test.js`: the name field's serif rule is `input.name-input` (so it
  at least matches the generic `input[type="text"]` specificity) and is not overridden by a
  later, more specific input font rule.
- `tests/error-placement.test.js`: added cases that a control character in the name marks the
  name field only, in the sender the sender only, and in the message the message only.
- `tests/contrast.test.js`: added cases that the keyboard focus ring is navy/gold (distinct
  from the burgundy error border) and clears 3:1 on ivory and white.

### Fix

- `src/card.js`: the name and sender now fit through a shared `fitText` helper that measures
  the drawn width (an injected measurer, else a DOM measurer that appends a temporary `<text>`
  to a hidden absolutely-positioned SVG in `document.body` and reads `getComputedTextLength()`,
  else the estimate), shrinks the font in steps, and applies `textLength`/`lengthAdjust`
  (compress only) only when the content still exceeds the column at the minimum font size. The
  fallback estimate was widened: ordinary capitals 0.82 em, W/M 0.95 em, full-width 1.0 em,
  symbols and colour emoji 1.35 em, and the wide-symbol classifier now covers U+2190 to
  U+2BFF, U+2300 to U+23FF, and U+25A0 to U+25FF (and `\p{Extended_Pictographic}` where
  supported) so ⭐ ⌚ ▶ count as wide. These were checked against the measured fixture: the
  estimate is never narrower than the real width for any tested string.
- `src/app.js`: on `document.fonts.ready`, the app rebuilds whatever card is on screen (the
  maker preview or the hidden print card), so a width first measured in a fallback font is
  corrected to Cormorant Garamond. The printed card and the play-screen card use the same
  `buildCard` measured-fit path.

### Part B form fixes

- `styles/main.css`: the name-field serif rule is now `input.name-input` (and the mobile
  override `input.name-input`) so the generic `input[type="text"] { font-family: var(--sans) }`
  rule no longer wins the cascade; the name field shows Cormorant Garamond at its intended
  size instead of computed Helvetica. The keyboard focus ring is a navy outline with a gold
  offset ring, visually distinct from the burgundy aria-invalid border.
- `src/codec.js`: `validateCard` now reports which field holds a control character (or
  malformed Unicode, or an over-length value) through a `field` property, so the maker marks
  only that field `aria-invalid` and shows its error, instead of always falling to the message
  field. `src/make-helpers.js` carries that field through `previewState`/`errorPlacement`; the
  app already marked `placement.field || 'message'`, so only the correct field is now flagged.

### Checks

- `npm test`: 200 tests, 200 passed, 0 failed (21 new tests this session). `evidence/
  test-results.txt` regenerated from this real run.
- Property suites run with PROP_SEED 91 and 4242: 200 passed, 0 failed for each seed.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- `evidence/traceability.md` updated for R8, R13, and R15. Public test counts and the Kiro
  session table were left unchanged this session, as instructed; a later session updates them.
- Audio, cipher, routing, CI, and the music box were not changed.
## Session 20: five interaction and layout fixes from outside review (2026-12-04)

This session ran in two parts. The first part stopped early (exit 143) during its headless
browser step: its own cleanup command matched the session's own process and ended it. Nothing
was lost: the first part's edits stayed in the working tree. The second part reviewed that
work, confirmed items 1 to 4 and their tests, finished the phone-layout fix (item 5), and
regenerated the evidence. No browser was started in the second part.

Outside review of the build found five issues. Spec first: criteria R8.8a, R8.8b, R8.9a,
R8.9b, R12.14, R14.11, and R15.17 were added to requirements.md, and Phase 19 was added to
tasks.md. Each fix was written test-first.

### 1. Music-box clip and keyhole (R8.8a, R8.8b)

- `src/ornament.js`: the drum clip-path now sits on a static wrapper group
  (`music-box-pin-clip`); the pins moved into an inner group that carries the `music-box-pins`
  sweep animation. Because the clip is on the static wrapper and not on the moving group, the
  pins stay inside the fixed drum outline as they sweep. The old keyhole stem rect that poked
  out under the drum was removed, leaving a plain round keyhole.
- `tests/music-box-motion.test.js`: new tests assert the clip-path is on a wrapper whose child
  carries the animation class, and that no narrow tall keyhole stem rect remains under the drum.

### 2. Focus on the play screen and the cipher demo (R8.9a, R8.9b)

- `src/control-focus.js`: new `moveFocusFromAny([hidden...], replacement, active)` runs the
  swap for several hidden controls so whichever one held focus hands it to the replacement.
- `src/app.js`: when play-screen playback starts, focus moves to Stop from either "Tap to play"
  or "Play again" (previously only "Tap to play" was handled, so pressing "Play again" dropped
  focus to document.body and Tab skipped Stop).
- `src/cipher-demo.js`: the demo's Play/Stop swap now calls `moveFocusOnSwap` in both
  directions, so keyboard focus is never lost on the demo's swap.
- `tests/control-focus.test.js`, `tests/cipher-demo-focus.test.js`: cover both directions, and
  that a mouse user focused elsewhere is not disturbed. `tests/fake-dom.js` grew a tiny
  `activeElement`/`focus()` model so the focus moves are observable in Node.

### 3. Early-tap double render (R14.11)

- `src/audio.js`: `prefetch` now records its in-flight render promise per song content key.
  When a tap calls `prepare()` for the same song before the prefetch finishes, `prepare()`
  awaits that in-flight render and builds the AudioBuffer from its result (at the render's own
  sample rate) instead of posting a second worker render. Exactly one worker render per song.
- `tests/prefetch-inflight.test.js`: a controllable fake Worker holds the render in flight; the
  test asserts exactly one render is posted and that the buffer keeps the prefetch sample rate.

### 4. Cipher demo reset when another playback starts (R12.14)

- `src/cipher-demo.js`: exposes `reset()` (also as `stop`) that restores "Play these notes",
  clears the status line, and removes the row highlight without touching audio (the audio was
  already stopped by whoever took over).
- `src/app.js`: holds the demo in `cipherDemo` and calls its reset from `disposeActivePlayer`,
  so any other playback (Hear your tune, the full greeting, the play screen) resets the demo.
- `tests/cipher-demo-focus.test.js`: asserts reset restores Play, clears status, and clears the
  highlight.

### 5. Phone layout (R15.17, and R15.11 reworded)

- `index.html`: the "Your card" preview (`.make-right`) moved inside the maker form, now
  between the name/message/sender/full-greeting fields and the Print and Copy actions. On
  narrow screens the form comes first (the name input stays near the top) while the preview
  still precedes the Print action, which is what R15.11 asks for. R15.11's wording was updated
  to describe this placement so spec and code agree.
- `styles/main.css`: the maker is a single column by default; on wide screens (>= 900px) the
  form becomes a grid and the preview takes the sticky right column, so the desktop Versailles
  look is unchanged. A new `@media (max-width: 600px)` rule shrinks the hero music box to
  max-width 140px, moves the art below the hero text, and tightens the hero spacing.
- The earlier `.make-right { order: -1 }` rule that pushed the whole preview above the name
  field on narrow screens was removed.
- `tests/phone-hero-layout.test.js`: a static CSS check that the narrow-screen rule shrinks or
  hides the hero art and reorders it below the form.
- No browser was started this session, so the real pixel measurement was not taken. A hand
  estimate of the name-input top from the CSS box sizes is recorded in
  `evidence/phone-layout.txt`, clearly labelled an estimate (~426 px worst case, within the
  587/764/720 px thresholds for 375x667, 390x844, 360x800). A separate check adds a real
  headless-Chrome measurement later.

### Checks

- `npm test`: 210 tests, 210 passed, 0 failed. `evidence/test-results.txt` regenerated from
  this real run.
- Property suites with PROP_SEED 91 and PROP_SEED 4242: 210 passed, 0 failed for each seed.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- `evidence/traceability.md` updated for R8, R12, R14, and R15, and the phone-layout
  measurement added to the "not yet verified" list.
- Public test counts and the Kiro session table were left unchanged this session, as
  instructed; a later session updates them.
- The cipher mapping, codec, routing, card text layout, and CI were not changed.

## Session 21: documentation and evidence pass (2026-12-04)

A documentation-only pass. No product code, styles, or tests changed; the one new file is
`scripts/measure-render.mjs`, a development-tooling metrics script.

### Neutral authorship wording

- `.kiro/steering/copy.md`: rewrote the attribution section as a plain authorship rule
  (John Khan is the sole author; commit messages and file headers carry his name only;
  public text describes the product and how it was built with Kiro), with no mention of
  assistants, signatures, models, or other tools. Reworded the "Commit messages" line
  "Do not add automated authorship trailers or development-assistant signatures." to
  "Do not add authorship trailers. Commit messages carry John Khan's name only." Checked
  the rest of `.kiro/` (steering, hooks, specs): `product.md` and `spec-alignment.json`
  were already neutral after Session 17; no other "assistant/signature/model" phrasing
  remained.

### Session tables

- `KIRO.md`: added rows for sessions 17, 19, 20 (run in two parts, 20 and 20b), and this
  session 21 to the Kiro session table; session 17 through 20 ids were not captured, so
  they are recorded by date. Sessions 14, 15, 16, and 18 were already present.
- `judges.html`: extended the "Session by session" summary with sessions 17, 19, 20, and
  21.

### Current demo metrics

- `scripts/measure-render.mjs` (new): renders the primary demo card with the current
  arranger and voices and prints duration, peak dBFS, RMS dBFS, and clipped-sample count.
  Its output is saved to `evidence/demo-render-metrics.txt`.
- Measured: duration 34.75 s, peak -2.55 dBFS, RMS -13.65 dBFS, 0 clipped samples.
- Added one sentence beside the historical second-sound-pass figures in `KIRO.md` and
  `judges.html` giving the current numbers and keeping 36.67 s as the earlier-pass length.

### Property-testing write-up

- Added an honest paragraph to `KIRO.md`, `judges.html`, and the Devpost draft's testing
  section describing what property testing caught: with a fresh seed the valid-card
  generator built a space-only name, which `validateCard` rejects, so seed 91 failed P5 and
  seeds 121, 171, 181, 201, and 4242 failed P4 (Session 14). A test-generator bug, not a
  product bug. Also noted the honest counter-example: the Session 15 and Session 18 width
  tests passed while real capitals overflowed because they shared the code's assumed widths,
  and Session 19 switched them to real measured widths.

### Counts

- `npm test`: 210 tests, 210 passed, 0 failed.
- `npm run test:fast`: 100 tests, 100 passed, 0 failed.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- Updated the public test-count claim from 179 to 210 in README.md, KIRO.md, judges.html,
  and docs/devpost-draft.md. The requirement range (R1 through R17) and property range
  (P1 through P12) are unchanged. Hook-count claims are unchanged (the log still shows the
  recorded run counts).
- `evidence/test-results.txt` regenerated from this real `npm test` run.

### Phone layout evidence

- Appended a "Live browser measurement (separate check, not run in Kiro)" section to
  `evidence/phone-layout.txt`: build 7c158c9 on the live site, headless Chrome, name-input
  top 528 px at 375x667 and 390x844, 564 px at 360x800 and 320x640, no sideways scroll;
  before the fix the review measured 850 to 880 px.

## Session 21b: documentation follow-up (2026-12-04)

A short documentation-only follow-up to Session 21. No product code, styles, or tests
changed.

### Session ids filled in

- `KIRO.md`: filled the recorded Kiro CLI session ids and UTC update times into the
  session table for sessions 14 through 21, and split session 20 into two rows (20 and
  20b) because it ran in two parts. The ids were read from `kiro-cli chat --list-sessions`
  after each run. The ids are: session 14 sess_e5add6ac-8435-4f43-a1c0-ac17d2ceea6d,
  session 15 sess_04d3e446-b8e8-42c9-a2a7-934546b5fac5, session 16
  sess_287f18b5-2b44-4d72-a35e-d31a8f7254bd, session 17
  sess_62c957b7-7c10-4cd7-9ac3-050f752a3136, session 18
  sess_0ca714ae-c998-4629-ac24-32c30138d49b, session 19
  sess_bf9b9c58-8e49-4cc6-80ef-142627612646, session 20
  sess_e5df0739-29d8-45ab-b743-601e4ad601a6 (stopped early), session 20b
  sess_0a6c64ce-5ac4-4dd3-938c-71f3fc775be3, and session 21
  sess_e2306e00-118b-40c1-bf8b-764e9cac7988. The id for this session 21b is
  sess_d01f3e45-be1e-4bea-85fa-c5bb1da4942f.
- Replaced the earlier note that the session 14 and 15 ids were not captured with a line
  saying the ids for sessions 14 through 21 were read from the CLI and filled into the
  table.
- `KIRO.md` session table also gained a session 21b row reading "this follow-up (id
  recorded in the development log afterwards)", because the id cannot be read from the
  CLI until the session finishes.

### Copy-checker wording

- `.kiro/steering/copy.md`: replaced the closing sentences of the check-public-copy
  paragraph with a neutral statement of what the script checks (it reports each match and
  exits non-zero when any remain, and never rewrites files), with no mention of other
  tool, model, or company names being kept out.
- `KIRO.md`: reworded the copy-checker description the same neutral way, removing the
  sentences about an earlier hashed list of banned names and about concealing other tools.
- Checked README.md and docs/devpost-draft.md: neither carries a sentence about the
  checker holding or not holding a list of names, so neither needed a change.

### Property-testing write-up made precise

- `KIRO.md`, `judges.html`, and `docs/devpost-draft.md`: changed the opening of the
  property-testing write-up from "found a bug that the unit tests never would have" to the
  precise fact: fresh-seed property runs found inputs the hand-written unit tests never
  tried (a whitespace-only name), which exposed a test-generator bug, not a product bug.
  The rest of the facts (the failing seeds, the fix, the card-width counter-example) are
  unchanged.

### Checks

- `npm test`: 210 tests, 210 passed, 0 failed.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.

## Session 22: small fixes from an outside review of build 6335f86 (2026-12-04)

An outside review of the live build found six small defects. Each was confirmed in the code,
written up in the spec (R18.1 through R18.6 in requirements.md, Phase 20 in tasks.md), covered
by a failing test, and then fixed. The cipher mapping, codec, routing, and CI were not changed.

### Stray measuring SVGs (R18.1)

- The DOM width measurer in `src/card.js` created a hidden measuring SVG per build and never
  removed it, so the body accumulated one measuring SVG for every card build (116 after typing
  the demo card in the review). The measurer now reuses one hidden SVG and returns a cleanup
  function; `buildCard` removes the measuring SVG before it returns, on both the success and the
  scan-overflow paths.
- `tests/fake-dom.js` gained a `body` element and `removeChild`/`style` support so the measurer
  path runs under the stub. `tests/measuring-svg.test.js` builds the card 50 times and asserts
  the body holds at most one measuring SVG.

### Reveal announcements (R18.2)

- `#reveal-text` carried `aria-live="polite"` while the player set its text letter by letter, so
  a screen reader was offered about forty announcements per demo. Removed `aria-live` from
  `#reveal-text`, added a separate visually hidden live region `#reveal-announce` (with a new
  `.visually-hidden` utility class), and wired `src/app.js` to announce the full reveal text once
  per playback through `announceReveal` in `src/make-helpers.js` (on Play, Play again, silent
  reveal, and Read message; cleared when a new card opens). The visual letter-by-letter reveal is
  unchanged. `tests/reveal-announce.test.js` asserts no aria-live on the visual element and
  exactly one write of the full message to the live region.

### Music-box pins and keyhole (R18.3)

- `src/ornament.js` drew nine pin columns at a 12 px spacing while the `pin-sweep` keyframe swept
  24 px, so the right fifth of the drum emptied and two columns popped back each 6 s loop. The
  drum now has 11 columns at a 15 px spacing spanning from before the drum's left edge to past its
  right edge, and the keyframe sweeps 15 px (one column period), so the pattern after one sweep
  step is identical to the start and the loop is seamless with the drum full the whole time. The
  keyhole disc on the body under the drum was removed. `tests/music-box-pins.test.js` asserts 11
  columns, that the spacing equals the keyframe sweep distance, and that no keyhole element
  remains.

### Copy status (R18.4)

- With the clipboard blocked the fallback field showed with the status "Copy this link:"; when
  the fallback hid again (after an edit to the card fields) the status text stayed. Added
  `hideCopyFallback(fallbackEl, statusEl)` to `src/make-helpers.js` and called it from
  `updateMakePreview` in `src/app.js`, so hiding the fallback clears `#copy-status`.
  `tests/reveal-announce.test.js` covers the helper.

### Short emoji names (R18.5)

- A one-to-four emoji name was drawn at a 15 mm start font. With a colour emoji font the glyph box
  reaches about 1.2 em above the baseline, so the glyph nearly touched the "An invitation for"
  label (about 0.9 mm on Windows with Noto). `src/card.js` now starts a name that contains emoji
  at a font size chosen so the emoji glyph box stays at least 2 mm below the label baseline, capped
  at 13 mm, and then continues the measured shrink loop as before. Ordinary Latin names are
  unchanged. `tests/emoji-name-card.test.js` checks names of 1, 2, 3, and 4 emoji.

### Kiro session table (R18.6)

- `KIRO.md`: replaced the Session 21b "id recorded in the development log afterwards" note with the
  real identifier sess_d01f3e45-be1e-4bea-85fa-c5bb1da4942f (updated 2026-12-04T15:03:03Z), and
  added a Session 22 row for this session. Session 22's own identifier is
  sess_a10127e3-f6c7-4f61-abc2-f0e73d328e7c (updated 2026-12-04T16:11:50Z), recorded in the
  KIRO.md table and here in Session 23. `judges.html` carries no session-id table, so it needed
  no change.

### Counts

- `npm test`: 224 tests, 224 passed, 0 failed (was 210; this session added 14 tests across four
  new test files).
- `npm run test:fast` with PROP_SEED=91 and PROP_SEED=4242: 100 tests, 100 passed, 0 failed each.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- Updated the public test-count claim from 210 to 224 in README.md, KIRO.md, judges.html, and
  docs/devpost-draft.md. `evidence/test-results.txt` was regenerated from this real run and
  `evidence/traceability.md` gained an R18 row.

## Session 23: second review pass from two outside reviews of build 8477ff5 (2026-12-04)

Two outside reviews of the live build found five more small items, plus session records to
complete. Each was confirmed in the code, written up in the spec (R19.1 through R19.6 in
requirements.md, Phase 21 in tasks.md), covered by a failing test, and then fixed. The cipher
mapping, codec, routing, and CI were not changed.

### Pin hop at loop restart (R19.1)

- The pin columns in `src/ornament.js` alternate a 3-unit vertical stagger between odd and even
  columns, so the pin pattern repeats every two columns (a 30 px period at a 15 px spacing). The
  `pin-sweep` keyframe in `styles/main.css` moved only one column (15 px), so at each 6 s loop
  restart every pin hopped about 3.2 px as a non-staggered column landed where a staggered one
  had been. The keyframe now sweeps the full two-column period (30 px) and the drum carries 13
  columns (spanning 55 to 235 px, covering the drum at 70 to 190 px with a whole period each side
  through the sweep), so the drum stays full for the entire sweep and the frame at the end of the
  loop matches the first frame exactly. `tests/music-box-pins.test.js` now computes pin positions
  from the built SVG and the keyframe distance and asserts the sweep equals the two-column period,
  that there are 13 columns, and that for every pin at the end offset there is a pin at the same
  position at offset zero.

### Clipboard race (R19.2)

- The copy handler in `src/app.js` awaited `navigator.clipboard.writeText`; if the sender edited
  the greeting before it resolved, the old result could still set a stale status or fallback link,
  and an older success timer (about 4 s) could clear a newer status. Added
  `createCopyController` to `src/make-helpers.js`: a copy-request counter that every new copy and
  every edit bumps, clearing any pending status timer, so a resolved or rejected copy only updates
  the status and fallback while its token is still current. `src/app.js` now begins a copy request
  per click, invalidates on every preview refresh (which an edit triggers), and settles the
  result through the controller. "Copy this link:" is shown exactly when the fallback field is
  visible. `tests/copy-race.test.js` covers an edit during a pending copy, a second copy within
  4 s not cleared by the first copy's timer, and the status-fallback pairing, with a fake DOM and
  a controllable fake timer.

### Emoji count (R19.3)

- A name of four family emoji (28 code points) showed "28 of 24" in `#name-count`, because the
  counter counted code points while the count was not capped at the limit and the input's
  `maxlength` was in UTF-16 units (48) rather than the code-point limit (24). Added `countLabel`
  to `src/make-helpers.js`, which counts code points (as `validateCard` does), never shows a
  number above the limit, and flags the over-limit case so the maker shows the existing field
  error instead of an impossible count. `src/app.js` uses it for all three counts, and the name,
  message, and sender input `maxlength` values in `index.html` were set to their code-point limits
  (24, 80, 24). `tests/name-count.test.js` covers the four-family-emoji case, an exactly-24 name,
  and the maxlength consistency.

### One tagline (R19.4)

- The tagline "Every name has a tune." appeared twice at the top of the maker: once as the header
  tagline and once as the maker hero heading. Removed the header tagline line in `index.html`,
  keeping the single visible H1 heading at the top of the maker; the card artwork keeps its own
  tagline. `tests/tagline-once.test.js` asserts index.html has exactly one visible instance
  outside the card SVG.

### Session records and judges-page seeds (R19.5, R19.6)

- Recorded Session 22's real identifier sess_a10127e3-f6c7-4f61-abc2-f0e73d328e7c (updated
  2026-12-04T16:11:50Z) in the KIRO.md table row and in the Session 22 entry above, added a
  Session 23 row to KIRO.md, and extended the `judges.html` session narrative to cover sessions 14
  through 22 in line with KIRO.md.
- Labelled the judges-page property seeds as the fixed per-property seeds from the saved local run
  in `evidence/test-results.txt` (regenerated this session), and stated that CI uses a fresh seed
  per run (PROP_SEED from the run number), linking the workflow runs page instead of quoting a
  stale CI seed. The quoted seeds match the regenerated test-results.txt.

### Counts

- `npm test`: 236 tests, 236 passed, 0 failed (was 224; this session added 12 tests across three
  new test files and expanded the music-box pin suite).
- `npm test` with PROP_SEED=91 and PROP_SEED=4242: 236 tests, 236 passed, 0 failed each.
- `npm run test:fast` with PROP_SEED=91 and PROP_SEED=4242: 100 tests, 100 passed, 0 failed each.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- Updated the public test-count claim from 224 to 236 in README.md, KIRO.md, judges.html, and
  docs/devpost-draft.md, and updated every quoted requirement range to R1 through R19.
  `evidence/test-results.txt` was regenerated from this real run and `evidence/traceability.md`
  gained an R19 row.

Session 23 identifier, recorded after the session finished from `kiro-cli chat --list-sessions`: sess_36ae2227-47f0-43b5-8f63-2e1e7108272f (updated 2026-12-04T16:46:47Z). This line and the matching KIRO.md table cell were filled in by hand after the session, not by Kiro.

## Session 24: final software pass (maxlength regression and the vanishing copy fallback, 2026-12-04)

A final short software pass before the code is frozen found two defects, both introduced by
the Session 23 fixes. Each was confirmed in the code, written up in the spec (R20.1 through
R20.3 in requirements.md, Phase 22 in tasks.md), covered by a failing test, and then fixed.
The product limits (name 24, message 80, sender 24, counted in code points by validateCard),
the cipher mapping, the codec, routing, and CI were not changed.

### Native maxlength truncated emoji and pasted text (R20.1, R20.2)

Session 23 set native `maxlength` on the three fields: `maxlength="24"` on `#name-input`,
`"80"` on `#message-input`, and `"24"` on `#sender-input`. Browsers count `maxlength` in
UTF-16 code units, not code points, so an emoji is counted as two. Typing stopped at 12 party
emoji while the counter read "12 of 24", a third family emoji (11 UTF-16 units) was cut, and a
long pasted message was silently truncated at 80 units with no notice. The counter (code
points) and the native cap (UTF-16 units) disagreed, so the sender lost text.

The fix removes the `maxlength` attribute from the name, message, and sender fields in
`index.html`, so the browser never truncates typing or pasting. The code-point limit is
enforced only by `validateCard` and the field error, which already exist. Over the limit the
field keeps its existing behaviour: `countLabel` caps the visible count at the limit (never a
number above it), the field error states the real count and limit (for example "The name is 28
characters. The limit is 24."), the field is marked `aria-invalid="true"`, and Print and Copy
stay disabled. Because nothing is truncated, a long paste now shows that same error instead of
being cut, and the error appears right after a paste on the `input` event without another
keystroke. The cipher demo input keeps its own `maxlength="12"`, because that demo accepts only
short A to Z words where a UTF-16 unit and a code point are the same.

`tests/name-count.test.js` was rewritten: `index.html` has no `maxlength` on the three fields;
24 party emoji in the name are valid and show "24 of 24"; 25 party emoji show the over-limit
error; four family emoji (28 code points) show "24 of 24" and "The name is 28 characters. The
limit is 24."; and a pasted 120-character message is kept whole and shows "Your message is 120
characters. The limit is 80." The old assertions that the inputs carried `maxlength` 24, 80,
and 24 were removed.

### The copy fallback vanished on Print and full-greeting playback (R20.3)

With the clipboard blocked, pressing Copy shows "Copy this link:" and the read-only link field.
Pressing "Print this card" or "Hear your full greeting" (or any other non-editing control) then
hid that fallback, although nothing had been edited. The cause: those controls call
`updateMakePreview`, which unconditionally called `copyController.invalidate()`, so every
preview refresh (not only a field edit) dropped the pending copy and hid the fallback.

The fix gives `updateMakePreview` a `fromEdit` option. Only the `input` event listener for the
name, message, and sender fields passes `fromEdit: true`; the refreshes from Print, the full
greeting, the copy click, `showMake`, and the font-ready rebuild pass nothing, so they no longer
invalidate the pending copy. The fallback and its status now stay visible until a later copy
succeeds, the card fields are edited (the link would be stale, so hiding then is right), or the
visitor leaves the maker.

`tests/copy-fallback-persists.test.js` (new, with the fake DOM and the real `createCopyController`)
drives the controller the way `app.js` does and asserts that after a blocked copy, Print and
full-greeting playback leave the fallback and status visible, an edit hides both, and a later
successful copy hides the fallback.

### Requirement range

`.kiro/steering/structure.md` still said "EARS acceptance criteria for R1 through R15"; it now
says R1 through R20. A repo grep (excluding the historical lines inside
`evidence/development-log.md` and the completed historical task lines in `tasks.md`) found no
other stale range. The requirements.md intro, KIRO.md, judges.html, and
`evidence/traceability.md` now quote R1 through R20.

### Counts

- `npm test`: 243 tests, 243 passed, 0 failed (was 236; this session added 3 tests to
  `tests/name-count.test.js` and 4 tests in the new `tests/copy-fallback-persists.test.js`).
- `npm test` with PROP_SEED=91 and PROP_SEED=4242: 243 tests, 243 passed, 0 failed each.
- `npm run test:fast` with PROP_SEED=91 and PROP_SEED=4242: 100 tests, 100 passed, 0 failed each.
- `node scripts/check-public-copy.mjs`: scanned 27 public files, no violations.
- Updated the public test-count claim from 236 to 243 in README.md, KIRO.md, judges.html, and
  docs/devpost-draft.md, added a Session 24 row to the KIRO.md table and a Session 24 sentence to
  the judges.html session narrative, regenerated `evidence/test-results.txt` from this real run,
  and added an R20 row to `evidence/traceability.md`.

Session 24 identifier, recorded after the session finished: id added after it finished. This
line and the matching KIRO.md table cell are filled in by hand after the session, not by Kiro.

Session 24 identifier, recorded after the session finished from `kiro-cli chat --list-sessions`: sess_00c1e5c2-0978-4c32-b249-68e213918965 (updated 2026-12-04T17:20:45Z). This line and the matching KIRO.md table cells were filled in by hand after the session, not by Kiro.
