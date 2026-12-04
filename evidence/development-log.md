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
