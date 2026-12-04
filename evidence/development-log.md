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


