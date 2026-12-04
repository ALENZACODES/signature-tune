# Development log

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
