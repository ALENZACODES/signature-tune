# How Kiro guided this build

This is an honest log of how Signature Tune was built with Kiro. It records what
each session produced, how the steering and the spec shaped the work, how the
hooks kept it on the rails, and the real test results.

## The shape of the workflow

The build followed a steering-first, spec-driven loop:

1. **Steering.** Six files under `.kiro/steering` set the ground rules before
   any code: `product.md` (what the product is), `tech.md` (static site, no
   framework, no backend, Node built-in test runner), `structure.md` (the file
   layout), `brand.md` (the look), `privacy.md` (local-only, text-only
   rendering, honest privacy language), and `copy.md` (the writing standards).
   These were always in context, so every session worked to the same rules.

2. **Spec.** The folder `.kiro/specs/signature-tune` holds four files:
   `requirements.md` (EARS acceptance criteria, R1 through R20),
   `design.md` (the cipher, the data model, the song form, and the numbered
   correctness properties P1 through P12), `tasks.md` (the checkbox task list by
   phase, each task tied to requirements), and `requirements-analysis.md`.

3. **Hooks.** Three hooks under `.kiro/hooks` ran automatically: two save hooks
   and one turn-end review. They are described below.

4. **Sessions.** The work ran as a series of Kiro CLI sessions. Most left a log
   under `evidence/development-log.md`; the foundation session and a short
   palette-rename session are reconstructed there from the commit history rather
   than written live. Each session ticked a task only after the checks for it
   passed.

## The Analyze Requirements note

The IDE's Analyze Requirements button was not used, because this build ran in
the Kiro CLI. The equivalent review was written by Kiro in the CLI and lives at
`.kiro/specs/signature-tune/requirements-analysis.md`. It walks the requirements
for ambiguity and conflict, numbers each finding, and gives each one a testable
form, which is the same job the IDE button does.

## The sessions

The sessions below are the recorded Kiro CLI sessions for Signature Tune, with
the identifiers and update times reported by the CLI. Times are UTC; Toronto is
UTC-5, so these fall on 4 December 2026 in local time.

| Session id | Title | Updated (UTC) |
|---|---|---|
| sess_5052101c-e9c3-4415-aee2-621cd4e2a014 | Signature Tune Foundation And Steering Docs | 2026-12-04T06:31:18Z |
| sess_66e605a3-4cdd-4cbb-a804-79451e96715b | Rename palette colours | 2026-12-04T06:34:56Z |
| sess_0c223a30-7422-42f3-bda0-68aa1e51dd07 | Build Signature Tune Core Engine | 2026-12-04T06:44:18Z |
| sess_fbfeb10a-a227-4380-b113-ad9ef4b6f102 | Hash Banned Names In Copy Checker | 2026-12-04T06:50:48Z |
| sess_f6efabab-b64c-42ca-9175-d3c9b274687e | Build Signature Tune: Make, Play, Card | 2026-12-04T07:00:13Z |
| sess_3f210916-93b6-4868-98c1-7a0760663774 | Verify Make, Play, Paper Card phases | 2026-12-04T07:15:49Z |
| sess_3c9aec0d-861c-47b4-9f00-a024b334defa | Visual Polish For Signature Tune Build | 2026-12-04T07:28:38Z |
| sess_2d72587a-f00c-443b-ba54-8e9679ce2d97 | Signature Tune Greeting Song Integration | 2026-12-04T07:47:28Z |
| sess_93bee43c-65e9-483c-b79c-8c78550183de | Audio Refinement Second Pass | 2026-12-04T07:59:05Z |
| sess_8b25d248-4531-46f0-bd26-aba715471a35 | Implement Versailles Look For Signature Tune | 2026-12-04T08:17:59Z |
| sess_09559312-8756-494c-9b40-f3ff49ebe874 | Document Signature Tune Build Deliverables | 2026-12-04T08:28:04Z |
| sess_f782e47c-cb97-499e-96da-1868ac5439d4 | Update KIRO.md Session Table | 2026-12-04T08:31:30Z |
| sess_82369eda-eaf9-4a70-90b2-2facde98b083 | Implement Cipher Decoder and Acceptance Criteria | 2026-12-04T09:01:41Z |
| sess_128b68e2-5dbc-4687-b727-216e9790bae0 | Signature Tune Spec With EARS Criteria (documents, evidence package, and a card layout fix) | 2026-12-04T09:20:36Z |
| sess_428c8822-d9cd-4d30-b306-c3575d2acc2d | Replace Convolve Reverb With Algorithmic Filter | 2026-12-04T10:53:33Z |
| sess_9c9906e1-3615-4c6f-b234-eb6f2ae5908b | Fix Judges Button Contrast And Accessibility | 2026-12-04T11:12:23Z |
| sess_a938e3d5-98ca-48d9-a8e4-87ca59262222 | Correct Signature Tune Documentation | 2026-12-04T11:26:50Z |
| sess_7e6b80f0-6149-469e-b2c0-5fadffc5b19c | Fix Printed Card Layout Collisions | 2026-12-04T11:32:09Z |
| sess_e5add6ac-8435-4f43-a1c0-ac17d2ceea6d | Make CI actually run the tests and keep the generators valid | 2026-12-04T12:44:02Z (session 14) |
| sess_04d3e446-b8e8-42c9-a2a7-934546b5fac5 | Fix interaction, print, layout, and playback defects from outside review | 2026-12-04T12:57:55Z (session 15) |
| sess_287f18b5-2b44-4d72-a35e-d31a8f7254bd | Match the sample audio and every public claim to the live build | 2026-12-04T13:09:22Z (session 16) |
| sess_62c957b7-7c10-4cd7-9ac3-050f752a3136 | Neutral authorship wording in steering and hooks, CI run link recorded | 2026-12-04T13:11:15Z (session 17) |
| sess_0ca714ae-c998-4629-ac24-32c30138d49b | Guard emoji names against the scan code at real font width | 2026-12-04T13:20:25Z (session 18) |
| sess_bf9b9c58-8e49-4cc6-80ef-142627612646 | Fit card text to the real measured font width, with form fixes | 2026-12-04T14:35:17Z (session 19) |
| sess_e5df0739-29d8-45ab-b743-601e4ad601a6 | Five interaction and layout fixes from outside review, first part, stopped early | 2026-12-04T14:45:30Z (session 20) |
| sess_0a6c64ce-5ac4-4dd3-938c-71f3fc775be3 | Five interaction and layout fixes from outside review, second part | 2026-12-04T14:52:18Z (session 20b) |
| sess_e2306e00-118b-40c1-bf8b-764e9cac7988 | Documentation and evidence pass: sessions, demo metrics, property write-up, counts | 2026-12-04T14:59:15Z (session 21) |
| sess_d01f3e45-be1e-4bea-85fa-c5bb1da4942f | Documentation follow-up: session ids filled in, copy-checker and property-testing wording made precise | 2026-12-04T15:03:03Z (session 21b) |
| sess_a10127e3-f6c7-4f61-abc2-f0e73d328e7c | Small fixes from an outside review of build 6335f86: measuring SVG reuse, reveal announcement, music-box pins, copy status, short emoji names | 2026-12-04T16:11:50Z (session 22) |
| sess_36ae2227-47f0-43b5-8f63-2e1e7108272f | Second review pass on build 8477ff5: seamless music-box pins, a copy-race guard, an honest name count, one tagline, and completed session records | 2026-12-04T16:46:47Z (session 23) |
| sess_00c1e5c2-0978-4c32-b249-68e213918965 | Final software pass: no native maxlength on the three fields so emoji and pasted text are not truncated, and a copy fallback that stays visible through Print and the full greeting | 2026-12-04T17:20:45Z (session 24) |

These later sessions (visual polish, two sound passes, the palace look, the
documentation, the cipher decoder, and the documents-and-evidence session)
continued the same loop; their work is also logged in
`evidence/development-log.md`. Session 9's identifier was read from
`kiro-cli chat --list-sessions` after it finished. The CLI session identifiers
for sessions 14 through 22, including the two parts of session 20, were read from
`kiro-cli chat --list-sessions` after each run and filled into the table above;
their times are the update times the CLI reported. Session 23's identifier was
added to the table after that session finished, the same way. Session 24's
identifier was added to the table after that session finished, the same way. What
each stage produced:

### Foundation and steering

Wrote the steering files and the spec: the product and technology constraints,
the EARS requirements, the design with the cipher and data model, the task list,
and the requirements analysis. This set the contract for everything after it.

### Core engine and its tests

Built the pure modules and their property tests:

- `src/cipher.js`: the letter-to-note cipher. Ten pitches, three durations,
  thirty slots, a direct A to Z map, and a fixed deterministic fallback for
  other code points. One note event per code point. An A to Z inverse decoder
  that returns null for any non-letter slot, so messages are never reconstructed
  from fallback notes.
- `src/codec.js`: card validation, versioned packing into `#v1.PAYLOAD`, and
  defensive unpacking that never throws.
- `src/scan-code.js`: wraps the vendored encoder and draws the scan code as SVG
  with DOM methods only.
- `src/tune-strip.js`: the compact melody strip.
- The seeded generators and the property tests for the pure modules.

At the end of this stage the suite stood at 55 tests passing.

### Copy checker

`scripts/check-public-copy.mjs` is a read-only mechanical checker for the public
files. It flags em dashes and en dashes in prose, literal escaped line-break
sequences shown as visible copy, colours outside the approved Versailles palette,
author metadata that is not John Khan, and the trademarked scan-code name used
outside the README notice. It reports violations and exits non-zero; it never
rewrites files. The palette, punctuation, author-metadata, and trademark checks
run against the public files and report each match they find.

### Make, Play, and the paper card, then verification

Built and then verified the three screens in `index.html`, the styling in
`styles/main.css`, the SVG card in `src/card.js`, the audio engine, and the
player. The verification session drove a private headless browser on its own
user-data-dir and port to check layout at desktop, mobile, and 320px widths,
keyboard-only navigation, the print output (one landscape page, card only, no
message on the card), the silent-playback path, and safe handling of hostile
links (markup in a field renders as visible text, nothing executes). Tasks were
ticked only after each was confirmed. After this stage the suite stood at 65
tests passing, including the playback properties P7 and P8.

One honest note from this stage: the first print-to-PDF attempt attached to a
shared browser on the machine and the session ended with a non-zero code; the
application files were already complete, and a follow-up finished the
verification and the task ticks cleanly.

### Visual polish

Reworked the screens into a two-column maker with a live card preview, a
greeting-card Play screen, a calm damaged-card screen, and the "Five parts, one
song" diagram, all checked in screenshots.

### Two passes on the song and sound

Added R11 (play the greeting as a full-card song) with its acceptance criteria,
the song form in the design, and the properties P10 and P11. Built
`src/arrange.js` (the pure arranger) and `src/instruments.js` (pure synthesis,
no recorded samples), and rewrote the audio path to render the whole song once
and play it from a single buffer. A second pass retuned the voices and the
arrangement using objective measurements of the render (peak, clipping, clicks,
spectrum, and section dynamics). The melody events still carry the exact
fields (P10), and the A to Z cipher was never touched. After these passes the
suite stood at 69 tests passing.

The same two modules are imported by `scripts/render-song.mjs`, an offline Node
renderer, so the pre-rendered arrangements under `media/` use the same arranger
and the same voices as the browser.

### The palace look

Reworked the whole visual identity to a royal French invitation and a jewelled
music box. The steering (`brand.md`, and the palette line in `copy.md`) and the
copy checker's approved-colour set were rewritten first, so the rules and the
code stayed in step. Added the self-hosted Cormorant Garamond subsets under
`fonts/` (SIL Open Font Licence), authored the rococo frame, the wax seal, and
the music box as original SVG in `src/ornament.js`, and swapped the diagrams and
the card to the new palette. The five-part diagram now joins its parts with a
gilded thread and a small gold-and-burgundy knot. Every text and background pair
was checked against WCAG AA, and all motion is cancelled under reduced motion.

### Documentation

Wrote `README.md`, `judges.html`, and this file; brought the spec into line with
the gilded-thread join (requirement R9.2 and the matching design and task copy);
removed a leftover row of chips from the "Five parts, one song" section so the
polished diagram is the single illustration; and added "Hear the full
arrangement" for the pre-rendered samples on the judges page.

### The cipher decoder and interaction fixes

Added a pure `decodeNotes` path that reads A to Z text back from the canonical
note pitch and duration alone, with no stored characters, proving the A to Z
cipher is readable from the notes and not only preserved as event text. Added the
interactive cipher demo in the How it works panel (the word LOVE and any short
word the visitor types, shown as notes and read back from the notes), a clipboard
fallback that shows the real link when copying fails, a playback lifecycle that
stops and invalidates a player so its timers cannot fire later, a skip-link and
router guard, a "Hear your full greeting" control on the Make screen, and honest
validation feedback with real counts. The property P12 was added with 200 seeded
cases, and the interface and source no longer claim the whole song decodes
losslessly from sound.

### Documents, the evidence package, and a card layout fix

Fixed the printed card so the gold corner flourishes stay clear of every text
element and of the scan code quiet zone, with a test that checks the text anchors
sit in a safe box and the caption fits the card width. Stated the product's
purpose, who it is for, and the precise cipher wording across the judges page, the
README, this file, and the devpost draft. Corrected the judges-page property table
with the real seeds and case counts for every seeded property (including P1, P2,
P3, P9, and P12) and the current total from a fresh run, and stated that the song
properties skip generated inputs that fail card validation. Added
`evidence/traceability.md`, two concrete Kiro examples drawn from the logs, and an
evidence package on the judges page (a primary demo card, screenshots, evidence
links, and the pre-rendered arrangements).

### Two examples from the evidence

Two moments from the recorded logs show how the rules and the measurements kept
the build honest:

- **The copy hook caught off-palette colour and recorded the fix.** During the
  palace rework, the Public Copy Check save hook failed. `evidence/hook-runs.log`
  shows a run of `exit=1` lines from 03:02 to 03:07 quoting the offending source,
  including a non-palette hex used for the wax-seal shading and two colour
  defaults left over from the previous palette. The session log records the fix:
  the wax-seal shading moved to an approved burgundy with reduced opacity and the
  offending declarations were removed. The hook log line at 03:07:57 shows the
  checker passing with no violations.
- **The sound improved across two measured passes.** The first song pass measured
  the rendered demo at a peak of -3.24 dBFS with 0 clipped samples, and an earlier
  render had about 1,500 large sample-to-sample jumps that were removed by
  band-limiting the excitation and adding short click-free attacks. The second pass
  retuned the voices and the arrangement and measured the demo again: peak -1.56
  dBFS (below -1), 0 clips, RMS from -14.14 to -10.99 dBFS, and the duration from
  35.48 to 36.67 seconds. Both measurements are recorded in the session logs under
  `evidence/`. The current arrangement renders at 34.75 seconds with a peak of -2.55
  dBFS, an RMS of -13.65 dBFS, and 0 clipped samples
  (`evidence/demo-render-metrics.txt`, from `scripts/measure-render.mjs`); the 36.67
  seconds above is the length at that earlier pass.

## What property-based testing caught

Property-based testing found inputs the hand-written unit tests never tried. In
Session 14 the property suites were run with a fresh seed instead of the fixed
one, and that fresh seed made `tests/generators.js` `validCard()` build a name of
spaces only (its `UNICODE_POOL` held a plain space and a stray entry with a
leading space). `validateCard()` correctly rejects a blank name, so the generated
"valid" card did not validate: `PROP_SEED=91` failed P5 (scan-code capacity) and
`PROP_SEED=121, 171, 181, 201, and 4242` failed P4 (card serialization round trip)
with "generated card should validate". This was a test-generator bug, not a
product bug. The product was right to reject a blank name; the generator had
wandered outside the valid domain it was supposed to sample. The fix gave the
name its own builder that forces at least one non-space code point, and the six
failing seeds were added as regression cases. A unit test, which asserts one
fixed example, would not have surfaced this, because the problem only appeared
when the generator was free to pick inputs the author had not thought of.

This cuts both ways, and the card-width tests are the honest counter-example.
The width tests in Session 15 (R13.12) and Session 18 (R13.13) passed while real
capitals still overflowed the card column in a real Chrome render, because the
tests computed their "real" per-character widths from the same assumed numbers
the code under test used (`realAdvance` in `tests/wide-name-card.test.js`
mirrored `SERIF_ADVANCE` and the emoji em). The test agreed with the code, not
with the font, so a shared wrong assumption passed on both sides. Session 19
switched those tests to real measured widths from Cormorant Garamond
(`tests/fixtures/real-text-widths.json`, measured in headless Chrome), where
capitals run 0.76 to 0.92 em rather than the assumed 0.62 em, and the fit is now
checked against the font instead of against the code's own guess.

## The hooks

Three hooks under `.kiro/hooks` were configured during the build. They are
read-only: they report, and never rewrite files.

- **Correctness Check** (`PostFileSave` on `src/` or `tests/`): runs the pure
  correctness test subset (`npm run test:fast`) and records the pass and fail
  counts.
- **Public Copy Check** (`PostFileSave` on public files): runs
  `scripts/check-public-copy.mjs` and records the result.
- **Spec Alignment Review** (`Stop`, turn end): asks Kiro to compare the turn's
  changes against the requirements and the steering and report any mismatch.

Both save hooks call `scripts/hook-run.sh`, which runs the command, appends one
line to `evidence/hook-runs.log` with the local time, the hook name, the exit
code, and a short summary, and then exits with the command's own code. No line
is ever written into that log by hand.

What the log actually shows, honestly:

- **Public Copy Check: about 200 lines across the main build**, from 02:12:29 to
  06:07:22 (204 before this correction session began). Most are exit 0 with the
  scanned-file count, which grew from 11 to 23 as modules and documents were
  added. A short run of 27 exit-1 lines sits between them; the real ones at 03:02
  to 03:07 are the off-palette colour catch during the palette rework (see
  below), and the later exit-1 lines at 04:11 and after are the checker reading
  its own description of that catch while this write-up was being edited.
- **Correctness Check: 7 lines across the main build**, from 02:12:29 to
  04:19:15, recording 65 up to 103 passing and 0 failing. It fired far less often
  than the copy hook, and not at all while `src/` was being rewritten in the
  later sessions. The cause was a matcher bug: the trigger was anchored as
  `^(src|tests)/`, which was compared against the absolute saved path and so
  rarely matched. The matcher was changed to `(^|/)(src|tests)/` and the command
  pointed at the fast test subset, and from that fix on the hook fires on every
  source save; its later `pass=97` lines in the log are those working runs. The
  7 counts from the main build are the real ones at the times those runs fired;
  they are not a claim that the test hook ran on every change.

The turn-end **Spec Alignment Review** runs an agent review and writes no file,
so it has no recorded output in the hook log, and no session log under
`evidence/` reproduces one of its reviews. It is configured and visible in
`.kiro/hooks/spec-alignment.json`; its effect shows up in the work, not in a
log line.

## Test results

From a fresh run of `npm test`:

- 243 tests, 243 passing, 0 failing.
- The suite covers the correctness properties P1 through P12. The serialization,
  capacity, decoding, playback, full-song, and note-decoding properties (P4, P5,
  P6, P7, P8, P10, P11, P12) each run 200 seeded cases plus fixed regression
  cases. The seeds are recorded in `evidence/development-log.md` and printed on
  each run, so a run reproduces exactly. The song properties (P10, P11, and the
  full-song part of P12) skip any generated input that fails card validation, so
  their generated-case counts are not all assertions on valid cards.
- `node scripts/check-public-copy.mjs` scans the public files and reports no
  violations.
- A GitHub Actions workflow at `.github/workflows/test.yml` runs `npm test` and
  the public-copy check and saves the test output as an artifact. Its history is
  not a clean green line: until Session 14 the workflow ran on Node 20 and passed
  a quoted `tests/**/*.test.js` glob that the Node 20 test runner did not expand,
  so it found no test files and exited non-zero, and the output was piped into
  `tee` without `set -o pipefail`, which hid the failure. Those earlier green runs
  executed no tests. Since Session 14 the workflow runs on Node 22 with
  `set -o pipefail`, an explicit list of test files, and a guard that fails the
  job when the reporter counts zero tests, with a fresh property seed each run.

No counts here are invented. They come from the test runner and from the
evidence under `evidence/`.

## What is left for a person

A few acceptance criteria need real hardware or a live deployment and cannot be
confirmed in this environment. They are recorded as unticked tasks for John:

- Deploy to GitHub Pages and check the maker and player on a phone.
- Print a card and scan it with two phones.
- Confirm playback on a supported iPhone in silent mode, and the
  `navigator.audioSession` fallback.
- Review a card printed on paper.

## Done outside Kiro

Most of the project was written inside recorded Kiro CLI sessions: the
application code, the spec, the steering, the hooks, and the tests. A few things
were done outside Kiro, and this is the honest list:

- **Screenshots.** The images under `evidence/screenshots/` were captured from
  the running application (a private headless browser). Capturing and saving the
  image files is not itself a Kiro action. After the printed-card layout fix,
  shots 01 to 04 were taken again so the judges page shows the current card and
  player. Shot 01 is a normal viewport capture, not a stitched full-page one.
- **Git commits and pushes.** Committing the work and pushing it to the GitHub
  remote were run outside the agent.
- **A few small wording edits.** Minor copy tidying in the public text was made
  by hand between sessions.
- **The live deployment.** Enabling and checking GitHub Pages at the canonical
  URL happened outside Kiro.

The later phases (responsive playback, the visual and form defect fixes, the
evidence correction pass, and the printed-card transform fix) respond to written
outside-review notes. Those notes came from a review done outside Kiro; the
changes they asked for were made in Kiro sessions.

## Answers to the Devpost Kiro prompts

Plain answers to each prompt, with "not used" stated where it is true.

- **Kiro surfaces used.** The Kiro CLI only. The IDE was not used; the IDE's
  Analyze Requirements button was replaced by a written review,
  `.kiro/specs/signature-tune/requirements-analysis.md`.
- **Custom agents.** Not used. The build ran with the default agent.
- **Hooks.** Three, under `.kiro/hooks`: Public Copy Check (about 200 runs across
  the main build), Correctness Check (7 runs across the main build; its matcher
  was anchored wrong for most of the build and has been fixed, so it now fires on
  every source save), and the turn-end Spec Alignment Review (an agent review
  with no log output). The real counts and the matcher fix are described in "The
  hooks" above.
- **Spec-driven versus vibe coding.** This repo is spec-driven. The requirements,
  the design with its numbered properties, and the task list were written before
  the code, and each task was ticked only after its checks passed. The visual
  polish and the sound passes were the closest to vibe coding: the look and the
  arrangement were shaped interactively, but even those were anchored by the
  brand steering and by objective render measurements.
- **Steering.** Six files under `.kiro/steering`: `product.md`, `tech.md`,
  `structure.md`, `brand.md`, `privacy.md`, and `copy.md`. They were always in
  context, so every session worked to the same rules.
- **MCP.** Not used. No MCP servers were configured for this build.
- **Property-based testing.** The pure modules carry numbered correctness
  properties (P1 through P12) implemented as property tests with a small seeded
  generator (`tests/prop.js`). Each property runs 200 generated cases plus fixed
  regression cases and prints its seed and case count, so a run reproduces
  exactly. The seeds are fixed hex constants in the test files (for example P1
  uses `0x50315030`, which prints as `seed=1345409072`); CI can override them
  with `PROP_SEED` so a run uses a fresh seed, which is printed in the CI log.
- **Powers.** Not used.

No counts here are invented; they come from the test runner, the hook log, and
the evidence under `evidence/`.
