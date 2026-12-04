# Signature Tune tasks

Checkbox tasks grouped by phase. Each task lists the requirements it implements. Property
test tasks list the property and the requirements it validates. No application code is
written in the foundation phase; later sessions do the implementation.

## Phase 0: Foundation (this session)

The Phase 0 tasks below record the original scope as written in the foundation session:
requirements R1 to R10 and properties P1 to P9. The spec later grew to R1 through R15 and
P1 through P12 across the sessions in Phases 2 and up; those later ranges are the current
ones. The Phase 0 ranges are kept here as history, not as the current counts.

- [x] 0.1 Write the three foundation steering files: product.md, tech.md, structure.md.
  - _Requirements: R10_
- [x] 0.2 Write brand.md, privacy.md, copy.md with always inclusion.
  - _Requirements: R9, R10_
- [x] 0.3 Write requirements.md with EARS acceptance criteria for R1 to R10.
  - _Requirements: R1, R2, R3, R4, R5, R6, R7, R8, R9, R10_
- [x] 0.4 Review requirements for ambiguity, conflicts, and untestable criteria; record
  findings in requirements-analysis.md (Kiro CLI equivalent of Analyze Requirements).
  - _Requirements: R1, R2, R3, R4, R5, R6, R7, R8, R9, R10_
- [x] 0.5 Write design.md with the cipher tables, data model, link encoding, capacity
  rules, defensive decoding, audio, card, screens, and properties P1 to P9.
  - _Requirements: R1, R2, R3, R4, R5, R6, R7, R10_
- [x] 0.6 Write tasks.md (this file) with property test tasks for P1 to P9.
  - _Requirements: R1 to R10_
- [x] 0.7 Add the two Kiro hooks and the turn-end spec-alignment hook.
  - _Requirements: R9_
- [x] 0.8 Add LICENSE, .gitignore, .nojekyll.
  - _Requirements: R10_

## Phase 1: Core engine

- [x] 1.1 Implement the musical cipher in src/cipher.js: 30 slots from ten pitches and
  three durations, A to Z direct map, space and punctuation slots, deterministic UTF-8
  hash fallback, one note event per code point, original character preserved per event.
  - _Requirements: R1.1, R1.2, R1.4, R2.1, R2.2, R2.4, R2.5_
- [x] 1.2 Implement the A to Z inverse decoder in src/cipher.js and confirm it never
  reconstructs messages from fallback notes.
  - _Requirements: R2.3, R2.6_
- [x] 1.3 Implement card validation and Unicode handling in src/codec.js: code-point
  counts, length limits, nonblank name via trim-only check, reject malformed Unicode, line
  breaks, and control characters, preserve text exactly.
  - _Requirements: R3.1, R3.2, R3.3, R3.4, R3.5, R3.6_
- [x] 1.4 Implement versioned link packing in src/codec.js: compact JSON array, UTF-8,
  unpadded Base64 URL, #v1.PAYLOAD fragment, canonical URL assembly.
  - _Requirements: R4.1, R4.4, R4.6_
- [x] 1.5 Implement defensive unpacking in src/codec.js following the ordered decode steps,
  returning a validated card or a controlled error.
  - _Requirements: R4.2, R7.1, R7.2, R7.3, R7.5_
- [x] 1.6 Vendor the MIT scan-code encoder under vendor/ and keep its licence and copyright
  notice intact.
  - _Requirements: R5.1, R10.3_
- [x] 1.7 Implement capacity validation: 400-byte URL budget, byte mode, medium error
  correction, version-15 ceiling, 77 by 77 matrix limit; reject over-capacity cards and
  show the capacity warning.
  - _Requirements: R3.7, R3.8, R4.3, R5.1_
- [x] 1.8 Implement the SVG melody strip in src/tune-strip.js using DOM methods.
  - _Requirements: R1.6_
- [x] 1.9 Create the seeded property generators and fixtures under tests/ (seeded PRNG,
  A to Z builder, Unicode sample builder, card builder); record seed and case count.
  - _Requirements: R1, R2, R3, R4_
- [x] 1.10 Property test P1 (reversible letter cipher): decode of encoded A to Z slots
  equals the uppercase original, 100+ generated cases plus A, Z, and all 30 slots.
  - _Requirements: R2.2, R2.3_
  - _Property: P1_
- [x] 1.11 Property test P2 (case invariance): any case mix of an A to Z string yields an
  identical pitch and duration sequence, 100+ cases plus Kiro and KIRO.
  - _Requirements: R1.3, R2.3_
  - _Property: P2_
- [x] 1.12 Property test P3 (scale membership and deterministic fallback): every pitch in
  scale, every duration in set, repeated encoding identical, one event per code point, over
  accented text, other scripts, and emoji, 100+ cases.
  - _Requirements: R1.1, R1.2, R1.4, R2.1, R2.4_
  - _Property: P3_
- [x] 1.13 Property test P4 (card serialization round trip): unpack of pack returns the
  exact name, message, and sender, over spaces, punctuation, accents, combining marks,
  emoji, and right-to-left text, 100+ cases.
  - _Requirements: R3.5, R4.1, R4.2_
  - _Property: P4_
- [x] 1.14 Property test P5 (scan-code capacity): accepted printable cards have a URL at
  most 400 ASCII bytes, encode in byte mode at medium error correction, and a matrix at
  most 77 by 77; over-capacity cards are rejected, 100+ cases plus boundary and overflow.
  - _Requirements: R4.3, R5.1_
  - _Property: P5_
- [x] 1.15 Property test P6 (total and safe decoding): malformed fragments, unsupported
  versions, oversized inputs, invalid UTF-8, invalid JSON, wrong types, and markup-like
  payloads never throw, always return a validated card or controlled error, never execute
  or render recovered text as markup, 100+ cases.
  - _Requirements: R7.1, R7.2, R7.3, R7.5, R10.3_
  - _Property: P6_
- [x] 1.16 Property test P9 (name independence): two cards with the same name but different
  message or sender produce identical signature melodies, 100+ cases.
  - _Requirements: R1.1, R1.2, R6.3_
  - _Property: P9_
- [x] 1.17 Add the Correctness Check hook and run the full core test suite; record actual
  pass and fail counts.
  - _Requirements: R9.6_

## Phase 2: Make and Play

- [x] 2.1 Build the responsive page shell in index.html and styles/main.css: white
  stationery look, Ink Blue and Seam Red on white, dashed red seams, serif wordmark,
  sans-serif interface, 16px minimum body, usable at 320px, no arcade or pixel styling.
  - _Requirements: R8.1, R8.2, R8.3, R10.1, R10.2, R10.4_
- [x] 2.2 Implement name entry and melody preview in src/app.js with Play, Stop, Replay and
  the SVG melody strip; block play and print while blank or invalid.
  - _Requirements: R1.1, R1.5, R1.6, R1.7_
- [x] 2.3 Implement message and sender entry with live code-point counts and the capacity
  warning.
  - _Requirements: R3.2, R3.3, R3.6, R3.7, R3.8_
- [x] 2.4 Implement the audio engine in src/audio.js: single AudioContext created or
  resumed on the Play gesture, gentle gain envelope, iPhone audioSession attempt with safe
  fallback, scheduling on the audio clock.
  - _Requirements: R6.2, R6.3, R8.6, R8.7_
- [x] 2.5 Implement synchronized reveal and silent reveal in src/player.js, driven from one
  timeline with a monotonic clock for the silent path.
  - _Requirements: R6.4, R6.5, R8.5, R8.7_
- [x] 2.6 Implement playback cancellation via a generation identifier across Play, Stop,
  and Replay.
  - _Requirements: R6.7_
- [x] 2.7 Implement full-message reading and the sender display.
  - _Requirements: R6.6, R6.9_
- [x] 2.8 Implement received-card routing by fragment and the damaged-card screen with a
  route back to the card maker.
  - _Requirements: R6.1, R7.1, R7.4_
- [x] 2.9 Add the in-app plain "How it works" panel on the Make screen that explains, for
  ages 10 to 70 with no jargon, how a name becomes a tune and how the card carries the
  message, including the honest note that anyone with the link can open it.
  - _Requirements: R2.5, R9.5, R10.3_
- [x] 2.10 Respect reduced-motion preferences and provide visible focus indicators and
  descriptive labels on every control.
  - _Requirements: R8.2, R8.4_
- [x] 2.11 Property test P7 (playback ordering): the completed reveal equals the original
  message in original order and each code point maps to its scheduled note event, 100+
  cases.
  - _Requirements: R6.4, R6.5_
  - _Property: P7_
- [x] 2.12 Property test P8 (playback cancellation): across generated Play, Stop, Replay
  sequences, only the active session generates reveal events, 100+ cases plus Stop and
  immediate Replay.
  - _Requirements: R6.7_
  - _Property: P8_
- [ ] 2.13 Deploy to GitHub Pages and verify the live Make and Play screens on a phone.
  - _Requirements: R10.1, R10.2, R10.4_
  - _Note (session 3b): left for John. Needs a live GitHub Pages deployment and a real
    phone. Local Make and Play were verified in headless Chrome at 390x844 and 1440x900._

## Phase 3: Paper card

- [x] 3.1 Implement local scan-code matrix generation through the vendored encoder.
  - _Requirements: R5.1_
- [x] 3.2 Draw the finished card in src/card.js as SVG with explicit fills and strokes:
  wordmark, recipient name, melody strip, dashed red seam, scan code, scan instruction,
  optional sender; message stays off the card.
  - _Requirements: R5.2, R5.3, R5.4, R5.5_
- [x] 3.3 Implement print-only styling that shows the finished card at its intended size
  and hides navigation, buttons, and form controls, without needing background graphics.
  - _Requirements: R5.6, R5.7_
- [x] 3.4 Implement src/samples.js and add three sample cards built through the real codec
  packer: Nana, Alex, and Kiro.
  - _Requirements: R9.3_
  - _Note (session 3b): three fictional sample cards are built through the real packer and
    pass the sample tests. The recipient names are Nana, Mr Okafor, and Biscuit, with
    senders Priya, Alex, and The Lees; "Alex" appears as a sender. All three round-trip and
    fit the scan-code budget (version 8, 49 modules)._
- [x] 3.5 Verify a maximum-capacity card renders and is rejected correctly past the limit.
  - _Requirements: R3.7, R4.3, R5.1_
  - _Note (session 3b): a 22-point name, 80-point message, and 20-point sender encodes at
    version 11 (61 modules, 214-byte URL). A message over 80 code points is rejected with
    the approved capacity warning._
- [ ] 3.6 Print and scan a card on two phones where available.
  - _Requirements: R5.1, R5.5_
  - _Note (session 3b): left for John. Needs printed paper and two phones. The card prints
    as a single landscape page showing only the card (verified with Page.printToPDF), and
    each sample scan code round-trips through the real decoder in software._

## Phase 4: Final verification

- [x] 4.1 Test keyboard navigation and visible focus across all screens.
  - _Requirements: R8.1, R8.2_
  - _Note (session 3b): tab order on Make reaches skip link, name, Hear your tune, message,
    sender, Print your card, Copy link, and How it works; on Play it reaches Tap to play,
    Reveal without sound, Read message, and Make your own card. Every stop shows the 3px
    Seam Red focus ring. Enter and Space activate buttons. Disabled controls are skipped._
- [ ] 4.2 Test supported iPhone playback in silent mode and the safe audioSession fallback.
  - _Requirements: R8.6, R8.7_
  - _Note (session 3b): left for John. Needs a real iPhone in silent mode. The code
    feature-detects navigator.audioSession and sets "playback" inside a try/catch, with a
    silent-reveal fallback when audio is unavailable._
- [x] 4.3 Test silent reveal with audio unavailable.
  - _Requirements: R8.5, R8.7_
  - _Note (session 3b): in headless Chrome with no audio device, Play shows "Sound is off.
    The message still appears in time." and the full message still reveals in order; the
    "Reveal without sound" button also reveals the complete message._
- [x] 4.4 Test malicious and damaged links end to end against the damaged-card screen.
  - _Requirements: R7.1, R7.2, R7.3, R7.5_
  - _Note (session 3b): a garbage fragment routes to the damaged-card screen with the
    approved copy and no leaked payload. A card whose fields contain markup
    (<b>Tom</b>, <script>alert(1)</script>, <i>Sam</i>) renders every field as visible
    text with zero child elements, so nothing executes. Covered further by property P6._
- [x] 4.5 Review mobile and print layouts at 320px and on paper.
  - _Requirements: R8.3, R5.6, R5.7_
  - _Note (session 3b): mobile layout reviewed at 390x844 (buttons full width, card and
    chips wrap cleanly, no overflow); the CSS keeps a single-column layout down to 320px.
    Print produces one landscape page showing only the card. On-paper review is left for
    John._
- [x] 4.6 Write scripts/check-public-copy.mjs: mechanical checks for approved palette,
  project identity, Kiro-only attribution, approved vocabulary and "scan code" usage, no
  em dashes, no visible escaped line-break sequences, honest privacy language, and the
  trademark notice appearing only in README.md.
  - _Requirements: R9.5, R9.6_
- [x] 4.7 Add the Public Copy Check hook and run the complete test suite; record actual
  results.
  - _Requirements: R9.6_

## Phase 4b: Visual polish (session 4)

Visual polish so the app reads as a finished, delightful product for ages 10 to 70.
Each task was confirmed in a headless-Chrome screenshot before it was ticked. Screenshots
are in /tmp/signature-tune-shots/polish/ at 390x844 and 1440x900.

- [x] 4b.1 Desktop two-column Make layout: composer on the left, the live card on the
  right that updates as you type, collapsing to one column on phones, using the wide
  space well instead of a narrow strip.
  - _Requirements: R8.1, R8.3_
  - _Checked in make-empty-desktop.png and make-typed-desktop.png: at 1440x900 the page
    is a centred two-column grid (composer left, sticky "Your card" panel right that
    updates live). make-empty-mobile.png / make-typed-mobile.png show one column._
- [x] 4b.2 Stationery feel: white card surfaces with a fine Ink Blue rule and a soft
  shadow using rgba of Ink Blue, a system serif display face for headings and names,
  generous line height, body type at least 18px on phones, 48px touch targets.
  - _Requirements: R8.1, R8.2, R8.3, R10.1_
  - _Checked: the card preview and Play card carry a 1px Ink Blue edge plus an rgba Ink
    Blue shadow; serif headings and names; body is 19px desktop and keeps serif/sans
    system stacks; buttons stay min-height 48px and go full width on phones._
- [x] 4b.3 Music box tune strip: five thin Ink Blue lines like a comb or stave, notes as
  rounded beads whose length shows duration, the current note lit in Seam Red during
  playback, the revealed letter shown under its note, still SVG and deterministic.
  - _Requirements: R1.6, R6.4_
  - _Checked in play-mid-desktop.png: five lines, duration-scaled beads, one bead lit in
    Seam Red, and N A N A under the notes. Still built with DOM methods; unit test counts
    one bead per code point._
- [x] 4b.4 Frankenstein stitches: a "Five parts, one song" SVG diagram with simple line
  icons (letters, music box comb, folded card, scan code squares, link chain) joined by
  dashed Seam Red seams so it reads as one creature stitched from five parts.
  - _Requirements: R9.2, R10.4_
  - _Checked in damaged-desktop.png (diagram is below the fold on every screen): five
    labelled line icons joined by dashed Seam Red seams with small stitch crosses._
- [x] 4b.5 Play screen: a full-width "Tap to play" greeting card like opening an envelope,
  the name large, the message appearing letter by letter under the stave in big type,
  then the sender line, then Play again and Make your own card.
  - _Requirements: R6.1, R6.4, R6.6, R6.9_
  - _Checked in play-mid-*.png and play-finished-*.png: the Play card has an Ink Blue top
    edge, the name in large serif, the message revealing in big serif under the dashed red
    seam, "From Priya", and a "Make your own card" button._
- [x] 4b.6 Damaged-link screen: friendly and calm, a torn-card SVG with a Seam Red dashed
  tear, plain words, and a button to make a new card.
  - _Requirements: R7.1, R7.4_
  - _Checked in damaged-desktop.png / damaged-mobile.png: a torn stationery card with a
    Seam Red dashed tear, the approved copy, and a "Make a card" button._
- [x] 4b.7 Printed card: re-check the PDF print; one page, card only, crisp.
  - _Requirements: R5.6, R5.7_
  - _Checked: Page.printToPDF (print media) for the Nana card produced one landscape page
    showing only the card (wordmark, serif name, music box stave, dashed red seams, scan
    code on clean white, instruction, sender), converted to print-card-1.png. The message
    is not on the card._
- [x] 4b.8 No arcade look: nothing dark, no pixel fonts, no neon; only Ink Blue, Seam Red,
  white, and rgba tints of the two colours.
  - _Requirements: R10.1, R10.2_
  - _Checked: a grep of styles/main.css and src finds only #011F5B, #990000, #FFFFFF and
    rgba() of Ink Blue (1,31,91) or Seam Red (153,0,0). System serif/sans only, white
    backgrounds throughout._
- [x] 4b.9 Re-take and review the six screenshots at both sizes.
  - _Requirements: R8.1, R8.3_
  - _Done: Make empty, Make typed, Play mid reveal, Play finished, damaged link, and How it
    works open, each at 390x844 and 1440x900, in /tmp/signature-tune-shots/polish/._
- [x] 4b.10 npm test and the public-copy check pass; session 4 appended to the log.
  - _Requirements: R9.6_
  - _Done: 65 tests pass (includes P7 and P8); check-public-copy scans 12 files with no
    violations._

## Phase 5b: Full-card song and serious sound (session 5)

The greeting plays as a short, produced song whose melody still decodes losslessly. Each
task is ticked only after it passes.

- [x] 5b.1 Update the spec: add R11 (full-card song form, decorative accompaniment,
  lossless melody, local synthesis) and matching design (song sections, melody vs
  decorative events, voice leading, instrument engine) and properties P10 and P11.
  - _Requirements: R11_
- [x] 5b.2 Implement src/arrange.js (pure): buildSong(card) produces intro, name motif,
  verse with word and punctuation rests, sender line, refrain with counter-melody, and a
  ritardando cadence, tagging each event with a role; melody events carry the exact
  characters and slots, decorative events carry none. Add decodeSong that recovers name,
  message, and sender from the melody events alone.
  - _Requirements: R11.1, R11.2, R11.3, R11.4, R11.5_
- [x] 5b.3 Implement src/instruments.js (pure DSP): music-box/celesta FM lead with
  inharmonic partials and seeded humanization, Karplus-Strong pluck for bass and chords,
  pad, soft percussion, code-generated convolution reverb, stereo spread, master
  compressor and limiter; renderSong renders a card's song to a stereo Float32 buffer with
  peak below -1 dBFS and no clipping.
  - _Requirements: R11.6_
- [x] 5b.4 Rewire src/player.js buildSchedule onto buildSong so the reveal and silent
  reveal follow the song timeline, revealing each message code point with its melody note;
  keep the generation guard (P7, P8 unchanged).
  - _Requirements: R11.1, R11.7_
- [x] 5b.5 Rewrite src/audio.js to render the song once through renderSong into an
  AudioBuffer and play it from one buffer source on the Play gesture, with a safe
  audioSession attempt and generation-safe stop.
  - _Requirements: R11.6, R6.2, R6.7, R8.6, R8.7_
- [x] 5b.6 Add the Michael Smith / Sarah demo card as the first sample in src/samples.js.
  - _Requirements: R9.3_
- [x] 5b.7 Property test P10 (full-card song round trip): 200 seeded cases plus boundary
  cases; the melody events of the song recover the exact name, message, and sender.
  - _Requirements: R11.1, R11.2, R11.7_
  - _Property: P10_
- [x] 5b.8 Property test P11 (decorative events ignored): 200 seeded cases; decorative
  events carry no character and adding or removing them never changes the decode.
  - _Requirements: R11.3, R11.4_
  - _Property: P11_
- [x] 5b.9 Add scripts/render-song.mjs: offline Node renderer sharing arrange.js and
  instruments.js, writing 44.1 kHz stereo WAV. Render the demo to
  /tmp/signature-tune-demo.wav and the other samples to /tmp/signature-tune-samples/.
  - _Requirements: R11.6_
- [x] 5b.10 Add the "Sing it" toggle (off by default) using local speechSynthesis only;
  if it cannot sound decent in a headless check, leave it off and record that.
  - _Requirements: R11.8_
  - _Note (session 5): the toggle is present and unchecked by default. It uses only
    window.speechSynthesis, ducked to 0.6 volume, and hides itself when the browser offers
    no local speech. It was left off by default: a headless check has no installed speech
    voices, so its quality could not be confirmed here._
- [x] 5b.11 Update the How it works panel for the song form (name is the opening tune,
  message is the verse, sender is a soft closing line, name returns at the end; letters are
  the melody, other instruments are accompaniment).
  - _Requirements: R9.5_
- [x] 5b.12 Light-touch visual playback: highlight the current word on the music-box strip
  as the song plays.
  - _Requirements: R6.4_
- [x] 5b.13 Run npm test and the public-copy check; inspect the demo WAV (duration, peak
  dBFS, clipping, click count, spectral note); append a Session 5 section to the log.
  - _Requirements: R9.6, R11.6_
  - _Note (session 5): 69 tests pass (adds P10, P11, and two render checks); copy check
    scans 15 public files with no violations. The demo WAV is 35.48 s stereo 44.1 kHz,
    peak -3.24 dBFS, zero clipped samples, zero large sample-to-sample jumps after fixing
    the pluck and percussion attacks._

## Phase 5: Documentation and submission preparation

- [x] 5.1 Write README.md: overview, project identity, privacy note, actual test results,
  and the scan-code trademark notice (only here among authored public copy).
  - _Requirements: R9.4, R9.6, R10.3_
  - _Session 7: README.md written. Overview, John Khan / Toronto, Ontario, privacy note,
    how to open the app and run the tests, the live URL and repository link, and the
    scan-code trademark notice (the only place it appears). Copy checker passes._
- [x] 5.2 Build judges.html: product explanation, the five-part diagram with its parts
  joined by a gilded thread, three working sample cards, the repository link, and the
  project credit.
  - _Requirements: R9.1, R9.2, R9.3, R9.4_
  - _Session 7: judges.html and src/judges.js written. The five mechanisms described and
    drawn joined by a gilded thread; three sample cards built through the real codec, each
    with an "Open and play this card" link and a "Hear the full arrangement" player for the
    pre-rendered media/ files; the correctness table with real seeds; the Kiro workflow with
    real session ids and dates; privacy; and the repository and live links._
- [x] 5.3 Write KIRO.md: how requirements, design, correctness properties, steering, and
  hooks guided the build, reporting only actual results.
  - _Requirements: R9.5, R9.6_
  - _Session 7: KIRO.md written. Steering-first, spec-driven loop; the real recorded
    sessions and what each produced; the Analyze Requirements note (not used in the CLI;
    requirements-analysis.md is the equivalent); the three hooks and hook-runs.log; and the
    real test results (69 passing). No invented counts._
- [x] 5.4 Verify the repository, deployment, licence, and visible .kiro directory.
  - _Requirements: R10.1, R10.4_
  - _Session 7: repository present with git remote ALENZACODES/signature-tune, LICENSE (MIT,
    John Khan) present, .kiro directory visible and not git-ignored, .nojekyll present.
    Left for John: confirm the live GitHub Pages deployment at the canonical URL after push._
  - _Session 7b: live deployment confirmed. curl returned HTTP 200 for
    https://alenza.dev/signature-tune/ and for /index.html, /judges.html, /KIRO.md,
    /README.md, /fonts/cormorant-garamond-600.woff2, /media/01-for-michael.mp3, and
    /.kiro/steering/brand.md. The GitHub Pages API reports status "built" and the repository
    metadata shows the MIT licence in GitHub About._
- [x] 5.5 Run the complete test suite and record the actual seed, case counts, and pass or
  fail results for P1 through P12.
  - _Requirements: R9.6_
  - _Session 7: npm test reports 69 tests passing, 0 failing, covering P1 through P11. The
    seeded properties (P4, P5, P6, P7, P8, P10, P11) each run 200 cases plus regression; the
    recorded seeds are in evidence/development-log.md and printed on each run._

## Phase 8: Cipher demonstration and interaction fixes (session 8)

A reviewer's free fixes: prove the cipher decodes from the notes, make the How it works
panel interactive, and harden the Make and Play interactions. Each task is ticked only
after its check passes.

- [x] 8.1 Add cipher.decodeNotes(pairs) and cipher.canonicalPairs(text) (no char field):
  map canonical {pitch, duration} back to slots and canonical text; throw on an unknown
  pitch or duration. Keep decodeSong as event-text preservation and rename its doc comment
  accordingly. Add tests/property.notes.test.js (P12, 200 cases): letters round-trip,
  random canonical strings round-trip, full-song melody canonical pitch and duration decode
  to the greeting, lowercase decodes to uppercase.
  - _Requirements: R12.1, R12.2, R12.3_
  - _Property: P12_
- [x] 8.2 Add the interactive cipher demo (src/cipher-demo.js) in the How it works panel:
  LOVE as rows of letter, canonical note name, duration, and a recovered line from
  decodeNotes on pairs with no char field; a typed A to Z word (up to 12) updates it; a
  button plays just those notes after stopping other playback. Text-only rendering. Update
  the How it works copy to the approved wording and remove any claim that the whole song
  decodes losslessly from sound.
  - _Requirements: R12.4, R12.5, R12.6, R2.5, R2.6_
- [x] 8.3 Clipboard fallback in src/app.js: when the clipboard is missing or writeText
  rejects, show the real link in a visible, selectable, read-only input labelled "Copy this
  link" and select on focus; never point at an off-screen address. Unit-test the decision
  helper (copyResult).
  - _Requirements: R12.7_
- [x] 8.4 Playback lifecycle in src/app.js and src/player.js: stop and invalidate the
  active player before replacing it, before a mode change, and before any navigation, and
  cancel pending speech. Player.stop is idempotent; a stopped player ignores late callbacks
  (generation counter plus a disposed flag). Tests with fake timers: rapid Play/Stop/Replay
  x20, silent after sound, navigation disposes and no reveal fires after, speech cancel on
  stop and navigation.
  - _Requirements: R12.10, R6.7_
- [x] 8.5 Skip link: activating it moves focus to main (tabindex -1, preventDefault, focus)
  without changing the hash; the router ignores any non-card hash (for example #main)
  instead of the damaged-card screen. Test the router guard (isCardFragment).
  - _Requirements: R12.11, R7.1_
- [x] 8.6 "Hear your full greeting" on the Make screen: a second labelled button that plays
  the whole card song through the same buildSong and Player path as the recipient, with a
  Stop control, obeying the lifecycle rules.
  - _Requirements: R12.9, R11.1, R11.7_
- [x] 8.7 Honest validation feedback: previewState reports the real problem with real counts
  and limits next to the field and in the preview area, and shows "Enter a name to see your
  card." only when the name is empty. Unit-test previewState.
  - _Requirements: R12.8, R3.7, R3.8_
- [x] 8.8 Add scripts/build-demo-links.mjs that prints the exact card URLs (Michael Smith
  and the other samples) from the real codec and samples. Test that the Michael Smith link
  decodes through codec.js back to exactly those fields.
  - _Requirements: R12.12, R9.3_
- [x] 8.9 Add .github/workflows/test.yml (ubuntu-latest, Node 20): npm test saved to
  test-results.txt, the public-copy check, and upload-artifact@v4. Write the real npm test
  output to evidence/test-results.txt by running it.
  - _Requirements: R9.6_
- [x] 8.10 Run npm test and the public-copy check until both pass; verify the Make screen,
  the full greeting, the cipher demo, the skip link, and the Michael Smith card in headless
  Chrome; append a Session 8 entry to the development log.
  - _Requirements: R9.6_

## Phase 9: Card layout fix, documents, and the evidence package (session 9)

A reviewer's free fixes: keep the card ornament off the text, state the purpose and the
precise cipher wording everywhere, and build an honest evidence package on the judges page
and in the documents. Each task is ticked only after its check passes.

The outside-review items cited below as A1 to A5 are that reviewer's notes:

- A1: outside review item: state the product's purpose and who it is for in plain words,
  with no claims about tested reactions or ages.
- A2: outside review item: make the evidence honest and traceable (a traceability table,
  a property table with real seeds and counts, and real examples drawn only from the logs).
- A3: outside review item: replace any lossless or sound-decodable whole-song claim with
  the precise cipher wording (P12 note decoding, P10 exact preservation, P11 accompaniment).
- A4: outside review item: keep the printed card legible, with the gold flourishes clear of
  the text and the scan-code quiet zone.
- A5: outside review item: build the judges-page evidence package (a primary demo, sample
  cards, screenshots, arrangement links, and links to the documents, spec, and CI).

- [x] 9.1 Fix the printed card layout in src/card.js so the gold corner flourishes stay
  clear of every text element (wordmark, tagline, name, sender line, scan instruction) and
  of the scan code quiet zone, keeping the gilded frame and wax seal. Export the card
  geometry and a layout record, and add tests in tests/svg.test.js that the text anchor
  positions sit inside a safe box clear of the corner flourish regions and that the caption
  fits within the card width.
  - _Requirements: R13.1, R13.2, R5.2, R5.5_
- [x] 9.2 Add the purpose statement directly under the introduction on judges.html and near
  the top of README.md and docs/devpost-draft.md: words into a musical keepsake, who it is
  for, and what it is useful for, with no claims about tested reactions or ages. Keep the
  tagline "Every name has a tune."
  - _Requirements: R13.3, A1_
- [x] 9.3 Replace any claim of lossless or sound-decodable whole song in judges.html,
  README.md, KIRO.md, and docs/devpost-draft.md with the precise cipher wording (P12 note
  decoding, P10 exact preservation in link and melody events, P11 accompaniment, other
  scripts and emoji not always recoverable from sound). Note that "From" is shown on screen
  while the sender's name is encoded, and mention the interactive demo in How it works.
  - _Requirements: R13.4, A3_
- [x] 9.4 Create evidence/traceability.md with one concise table (Requirement,
  Implementation, Proof, Kiro session), rows for cipher correctness, card serialization,
  playback correctness, name independence, full greeting song, canonical note decoding, and
  the session 8 interaction fixes, using the real session identifiers and relative links.
  - _Requirements: R13.5, A2_
- [x] 9.5 Correct the judges.html property table: add real seeds and 200-case counts for
  P1, P2, P3, and P9; add the P12 row with its real seed; state that some song-property
  cases skip generated inputs that fail card validation; and update the total test count
  from a fresh run everywhere it appears (judges.html, README.md, KIRO.md, devpost draft).
  - _Requirements: R13.6, A2_
- [x] 9.6 Highlight two real Kiro examples on judges.html and in KIRO.md: the public-copy
  hook failures during the palette rework and their fix, and the before-and-after audio
  refinement across the two sound passes, quoting only what the logs show.
  - _Requirements: R13.7, A2_
- [x] 9.7 Build the evidence package on judges.html: a primary demo block with a static
  Michael Smith anchor (exact script URL) and an arrangement link above every sample; rename
  "Try it in twenty seconds" to "Start the demo in seconds" and state the arrangement is
  about 37 seconds; a Screenshots section with the six named images (width and height set);
  an Evidence links section with GitHub links to the documents, specs, steering, hooks,
  tests, and the CI workflow; and links to the three arrangements, keeping the CSP working.
  Add matching short sections to README.md and docs/devpost-draft.md. No video link.
  - _Requirements: R13.8, R13.10, A5_
- [x] 9.8 Add sessions 8 and 9 to the KIRO.md session table with their real identifiers (or
  a clear note if session 9's identifier cannot be read), and mention the CI workflow.
  - _Requirements: R13.9_
- [x] 9.9 Run npm test and the public-copy check through the hook wrapper until both pass,
  regenerate evidence/test-results.txt from a fresh npm test run, serve the repo and verify
  in headless Chrome with scripting disabled that the Michael Smith anchor exists and its
  link matches the script output and that no card flourish crosses text, then append a
  Session 9 entry to the development log.
  - _Requirements: R13.1, R13.8, R9.6_

## Phase 10: Responsive playback and notes-only cipher demo (session 10)

A reviewer's measured playback defects: the first tap froze the page for about 8 seconds
while the song rendered on the main thread, a replay froze again because the cache missed,
the demo intro was far too quiet, and the cipher demo's "Play these notes" control played
the whole 16-second arrangement instead of just the word's notes. Each task is ticked only
after its check passes.

- [x] 10.1 Update the spec: add R14 (responsive playback) with EARS criteria and the
  render-budget, worker, cache, prepare-on-open, preparing-status, stop-while-preparing,
  and intro-level numbers; add the matching design notes; add this Phase 10. Add the design
  note for the notes-only cipher demo under P12.
  - _Requirements: R14, R12.4_
- [x] 10.2 Replace `convolve()` and `makeReverbIR()` in src/instruments.js with a cheap
  deterministic algorithmic reverb (four parallel feedback comb filters with one-pole
  damping, two series all-pass filters, a short pre-delay), keeping a similar short-hall
  character, the same send levels, determinism, and the peak below minus one decibel full
  scale. Lift the quiet intro so the first 3.8 seconds sit within about 10 dB of the body.
  - _Requirements: R14.1, R14.3, R14.8, R11.6_
- [x] 10.3 Add src/render-worker.js (module Web Worker) that imports renderSong and posts
  back the left and right buffers as transferables. Give AudioEngine an async prepare(song)
  that renders in the worker when Worker is available and falls back to an inline render
  only when workers are unavailable or fail; key the cache on the card fields and sample
  rate with one entry. Add worker-src 'self' to the index.html CSP.
  - _Requirements: R14.1, R14.4, R14.9_
- [x] 10.4 Make Player.play support an async audio sink (await prepare, then schedule
  timers) while keeping the synchronous playNote test sinks working. Start preparing the
  song as the play screen opens, show the "Preparing your song" aria-live status with the
  tap control busy while the buffer is not ready, and start audio and reveal together.
  Stop while preparing cancels cleanly through the generation check.
  - _Requirements: R14.5, R14.6, R14.7_
- [x] 10.5 Add buildNotesOnlySong(word) to src/arrange.js (melody-only, one event per
  letter, exact cipher pitch and duration, start at 0, no decorative parts). Play it from
  the cipher demo's "Play these notes" control, light each row as its note sounds with a
  class and aria-current cleared when done, and provide a Stop control. Label the result in
  plain words.
  - _Requirements: R12.4, R12.5_
- [x] 10.6 Tests first: tests/render-budget.test.js (render under 1500 ms, deterministic,
  peak below minus one decibel full scale, intro within 10 dB of body); the async-prepare
  player test (no reveals until prepare resolves, stop during prepare prevents audio and
  reveals, second play of the same card hits the cache); the worker-path audio test (uses
  the injected Worker, never renders inline); and the notes-only cipher-demo tests (exactly
  4 events for LOVE, first start 0, pitches and durations equal the cipher encoding, total
  under 3 s, only the melody role; row highlighting wired through the fake DOM).
  - _Requirements: R14.1, R14.2, R14.3, R14.4, R14.6, R14.7, R14.8, R12.4_
- [x] 10.7 Run npm test and the public-copy check until both pass, regenerate
  evidence/test-results.txt from a fresh run, record the before-and-after render time in
  the development log, and append a Session 10 entry.
  - _Requirements: R9.6, R14.2_

## Phase 11: Visual and form defect corrections (outside review)

- [x] 11.1 Fix the judges button contrast. Add `.judges a.btn-primary` (ivory text) and
  `.judges a.btn-primary:hover` (ivory on burgundy) so button links outrank `.judges a`.
  Make the Michael Smith primary demo link a large button (`btn btn-primary btn-big`). Add
  tests/contrast.test.js parsing styles/main.css, resolving custom properties, computing
  WCAG contrast for every steering text/background pair plus the judges button pair
  (>= 4.5:1), and asserting a rule at least as specific as `.judges a` sets the button text
  to var(--ivory). Fix any other resolvable failing pair.
  - _Requirements: R15.1, R15.2, R8.1_
- [x] 11.2 Fix the printed-card collisions in src/card.js and src/ornament.js: move the
  sender line clear of the bottom-left flourish, give the seal clear space, keep the
  top-right flourish clear of the scan box and its quiet zone, and draw the strip on ivory.
  Export real flourish bounds and a cardLayout helper. Replace the anchor-point layout test
  with a bounding-box test (demo card and maximum-length name and sender) asserting 1 mm
  clearance.
  - _Requirements: R15.3, R13.1_
- [x] 11.3 Show the oversized-message and other field errors once: add per-field error
  elements with ids and aria-describedby, mark the field aria-invalid, keep a single
  role=alert, and show a neutral preview line. Add errorPlacement() to make-helpers.js with
  tests asserting the problem text appears in exactly one place.
  - _Requirements: R15.4, R2.6, R3.5_
- [x] 11.4 Route any hash beginning with an unsupported version marker, and any malformed
  card hash, to the damaged-card screen. Add isVersionedHash() to codec.js and a test.
  - _Requirements: R15.5, R7.1_
- [x] 11.5 Polish: hide "Tap to play" while playing and after it ends; use the ordinary
  text colour for "Link copied."; focus the name field after "Make your own card"; prevent
  Enter inserting a line break in the message box; keep the counter and limit in agreement;
  pad the hero inside the frame and order the card preview before Print on narrow screens;
  wrap the judges table in an overflow-x container; set image dimensions to the real files;
  add a noscript message; hide the five-parts block on the player screen; replace "no
  server" with "no backend".
  - _Requirements: R15.6, R15.7, R15.8, R15.9, R15.10, R15.11, R15.12, R15.13, R15.14,
    R15.15, R15.16_
- [x] 11.6 Run npm test and the public-copy check until both pass, regenerate
  evidence/test-results.txt from a fresh run, and append a Session 11 entry to the
  development log with real counts.
  - _Requirements: R9.6_

## Phase 12: Evidence and documentation correction from outside review (session 12)

An outside review found evidence and documentation that did not match the repository. This
phase corrects the claims to what the repository shows, and fixes the few mechanisms behind
them. No evidence is invented; where evidence was missing, the claim is changed. Each task
is ticked only after its check passes.

- [x] 12.1 Fix every stale range so it matches the current spec and tests: requirements.md
  intro to R1 through R15, design.md to P1 through P12, judges.html to R1 through R15,
  KIRO.md to R1 through R15; mark the Phase 0 ranges in tasks.md as original scope. Rewrite
  structure.md to list the real hook JSON files and the real src/, tests/, scripts/, and
  fonts/ entries. Grep the repo for the stale patterns and fix each current one.
  - _Requirements: R13.6, R9.6, A2_
- [x] 12.2 Correct the "each session left a log" claim. Add reconstructed Session 1 and
  palette-rename entries to development-log.md, clearly labelled as rebuilt from the commit
  history and the KIRO.md table, and change judges.html and KIRO.md to "most sessions".
  - _Requirements: R13.9, R9.6, A2_
- [x] 12.3 Fix the Correctness Check hook matcher to (^|/)(src|tests)/ and point it at the
  fast test subset (npm run test:fast) through scripts/hook-run.sh. Rewrite the hook claims
  in judges.html and KIRO.md to the real per-hook counts, saying plainly that the test hook
  fired rarely before the fix. Do not hand-write any hook-runs.log line.
  - _Requirements: R13.7, R9.5, A2_
- [x] 12.4 Describe the turn-end Spec Alignment Review honestly wherever it appears: it has
  no recorded output in the hook log and no session log reproduces one of its reviews.
  - _Requirements: R9.5, A2_
- [x] 12.5 Add a dated scope note (December 4, 2026) to product.md and tech.md: the
  synthesized multi-voice arrangement, the opt-in local sing-along (speech synthesis), the
  gilded-thread Versailles join, and the self-hosted serif font in fonts/. Update the
  current rules to match the code.
  - _Requirements: R11, R14, A3_
- [x] 12.6 Give evidence/traceability.md a row for every requirement R1 through R15 with
  implementation files, real test names, and status, marking hardware-dependent criteria as
  not yet verified. Define the A1 to A5 outside-review items in one line each in tasks.md.
  - _Requirements: R13.5, A2_
- [x] 12.7 Remove the hashed tool, institution, and author name lists from
  scripts/check-public-copy.mjs, keeping the em dash, en dash, backslash-n, palette, and
  author-metadata checks and the trademark check in plain form (README-only). Update the
  script header, copy.md, KIRO.md, and the public-copy hook description. Restore
  cursor: pointer on clickable controls in styles/main.css. Rewrite the copy-hook example in
  judges.html and KIRO.md to lead with the off-palette colour catch and drop the banned-word
  part.
  - _Requirements: R13.7, R10, A2_
- [x] 12.8 Replace the "Kiro is the only development tool named in this project" line in
  judges.html and docs/devpost-draft.md with a true sentence about how the repo was
  produced. Add a "Done outside Kiro" section and a Devpost Kiro-prompt section to KIRO.md.
  - _Requirements: R9.5, R13.9, A2_
- [x] 12.9 Make the CI property tests run with a fresh seed each run: set PROP_SEED from the
  run number in .github/workflows/test.yml and print it; have tests/prop.js read PROP_SEED,
  mix it with each fixed seed, and print the seed used. Keep local runs reproducible.
  - _Requirements: R9.6_
- [x] 12.10 Confirm R12.8 matches the code (one error under the field, neutral preview
  line); align the criterion wording to the code and R15.4.
  - _Requirements: R12.8, R15.4_
- [x] 12.11 Run npm test and the public-copy check, update the test count everywhere it
  appears to the real number, regenerate evidence/test-results.txt from a real run, and
  append a Session 12 entry to the development log.
  - _Requirements: R9.6_

## Phase 13: Correct the printed-card flourish collision (session 13)

A real browser render of the live Michael Smith card still showed the corner flourishes
colliding with "From Sarah", the wax seal, the scan caption, and the scan code, even though
tests/svg.test.js passed in session 11. Root cause: in src/ornament.js, cornerScroll() set
transform="scale(s)" on its group, and buildFrame() then overwrote that attribute with
translate() rotate(), dropping the scale. The flourishes rendered at scale 1 (about 40 mm)
while card.js computeFlourishRegions() and the layout test assumed FLOURISH_SCALE (about
5 mm). The test checked the assumed regions, not the rendered transform.

- [x] 13.1 Add acceptance criterion R13.11: the layout test derives each flourish keep-out
  box from the transform actually written on the flourish element in the built SVG (translate,
  rotate, scale in the order written), applied to the real path point geometry point by point;
  no text box, the seal, or the scan box (with quiet zone) comes within 1 mm of any flourish's
  rendered extent, and the parsed scale equals the scale card.js uses.
  - _Requirements: R13.11, R15.3, R13.1_
- [x] 13.2 Write a failing test first in tests/svg.test.js: build the demo card SVG, find each
  corner flourish group, parse its transform attribute, apply it point by point to the flourish
  path geometry, and compare against the text, seal, and scan boxes from the layout; assert the
  parsed scale equals the card scale. Confirm it fails on the current code.
  - _Requirements: R13.11_
- [x] 13.3 Fix src/ornament.js to compose translate rotate scale in one transform attribute (or
  nest a scale group), pick a flourish scale that still reads as a gilt Versailles corner (about
  10 to 14 mm leaves) while passing the clearance test, and move the sender line, the seal, and
  the caption as needed so every element keeps at least 1 mm clearance. Keep the scan code at or
  above 36 mm with its quiet zone intact and all text inside the inner gold rule.
  - _Requirements: R13.11, R15.3, R13.1, R5.5_
- [x] 13.4 Check every other user of buildFrame and ornamentScale (judges page, how-it-works,
  hero frame) since the transform fix changes their rendered size; confirm nothing else now
  overlaps and extend tests where those have layout constraints.
  - _Requirements: R15.3_
- [x] 13.5 Run npm test and the public-copy check, paste the real counts, update the test count
  wherever it is a current claim, regenerate evidence/test-results.txt from a real run, and
  append a dated Session 13 entry to the development log explaining why session 11's test passed
  while the real render still collided.
  - _Requirements: R9.6, R13.6_

## Phase 14: Make CI actually run the tests and keep the generators valid (session 14)

An outside review found that CI had never run a single test. `.github/workflows/test.yml`
ran `node --test ... "tests/**/*.test.js" | tee test-results.txt` on Node 20. Node 20's test
runner does not expand the quoted `**` glob, so it printed "Could not find .../tests/**/*.test.js"
and exited non-zero, but the pipe into `tee` without `pipefail` made the step exit 0. All seven
CI runs so far were green without running any test. `package.json`'s `npm test` used the same
quoted glob, which only works on Node 21 and later. Separately, with fresh seeds the property
tests fail: tests/generators.js validCard() can build a name made only of spaces (UNICODE_POOL
contains ' ' and a stray ' å'), and validateCard() correctly rejects a blank name. This is a
test-generator bug, not a product bug.

- [x] 14.1 Add acceptance criteria R16.1 through R16.7: CI runs on Node 22 LTS; CI runs every
  test file explicitly and fails the job when any test fails or when zero tests are found;
  `npm test` runs on Node 20 and later without a quoted `**` glob; validCard produces only cards
  validateCard accepts (name with at least one non-space character, within all length and
  character limits); the property tests pass for any seed with a fresh seed per CI run. Add this
  Phase 14 to tasks.md.
  - _Requirements: R16.1, R16.2, R16.3, R16.4, R16.5, R16.6, R16.7_
- [x] 14.2 Write failing tests first. tests/ci-workflow.test.js reads .github/workflows/test.yml
  and asserts node-version is "22", the test step sets pipefail before any pipe, the test command
  lists files explicitly (not a quoted glob), and the step guards against zero tests; it also
  asserts package.json's `test` script does not depend on a quoted `**` glob. A generator test
  runs validCard over 2000 cards across several seeds and asserts validateCard(...).ok, and adds
  regression seeds 91, 121, 171, 181, 201, 4242. Confirm both fail on current code.
  - _Requirements: R16.1, R16.2, R16.3, R16.4, R16.5, R16.6_
- [x] 14.3 Fix tests/generators.js (remove the stray ' å' entry, guarantee a non-space character
  in the name, keep message and sender valid); update .github/workflows/test.yml to Node 22,
  `set -o pipefail`, an explicit file list, and a zero-test guard; update the package.json `test`
  script the same way while keeping it `npm test`. Keep the fresh PROP_SEED per run.
  - _Requirements: R16.1, R16.2, R16.3, R16.4, R16.5, R16.6, R16.7_
- [x] 14.4 Sweep PROP_SEED 1 through 300 and 4242 over the property test files, recording pass or
  fail per seed. Every seed must pass; fix any real cause without weakening assertions. Save the
  summary to evidence/seed-sweep.txt.
  - _Requirements: R16.7_
- [x] 14.5 Run `npm test` and the public-copy check, regenerate evidence/test-results.txt from a
  real run, and append a dated Session 14 entry to the development log stating plainly that CI had
  never executed a test before this session, what changed, and the seed-sweep result. Do not update
  public test counts yet.
  - _Requirements: R9.6, R16.1, R16.2, R16.3, R16.4_

## Phase 15: Fix interaction, print, layout, and playback defects from an outside review (session 15)

An outside review of the live build found seven defects. (1) The hero music-box drum is
drawn side-on but `.music-box-cylinder` animates a 2D `rotate(0deg)` to `rotate(360deg)`, so
the drum tumbles end over end through the lid and base in the first viewport of index.html
and judges.html. (2) When Tap to play, Stop, or Play again swap, the focused button is hidden
and keyboard focus falls to document.body. (3) Printing from the browser menu (Ctrl+P) is
blank: the print CSS hides everything except `.print-card`, but `#print-card` is filled only
by the Print button and holds a stale card after edits; judges.html has no `.print-card` at
all, so it prints blank too. (4) `src/card.js` estimates name width as code points times
`SERIF_ADVANCE`, so full-width or wide characters run under the scan code and get clipped.
(5) `AudioEngine.prefetch()` renders at 44100 Hz; when the tap's AudioContext runs at 48000
Hz, `prepare()` discards the prefetch and re-renders, adding about 639 ms. (6) The maker
preview says "Fix the highlighted field to see your card." but an invalid input has no
visible highlight. (7) The cipher demo status "Playing L O V E: 4 notes." never clears after
the notes end.

- [x] 15.1 Add acceptance criteria R8.8 (music-box drum: no 2D rotation of the outline,
  motion from within the drum, still under reduced motion, on both pages), R8.9 (focus moves
  to the replacement control on each swap, only when focus was on the hidden control), R5.8
  (index.html keeps `#print-card` in sync and prints the page when no valid card exists; the
  hide-everything rule applies only while a card is present), R5.9 (judges page prints its own
  content), R13.12 (per-character width estimate and a textLength guard for the name and
  sender), R14.10 (reuse a pre-tap render at its own sample rate), R15.4 addition (a visible
  aria-invalid style), and R12.13 (clear the cipher-demo status when playback ends or stops).
  Add this Phase 15 to tasks.md.
  - _Requirements: R5.8, R5.9, R8.8, R8.9, R12.13, R13.12, R14.10, R15.4_
- [x] 15.2 Write failing tests first. Assert: `styles/main.css` has no `rotate` keyframe on
  `.music-box-cylinder` (motion comes from a clipped pin sweep or highlight, not a drum
  rotation); a focus-swap helper moves focus to the replacement control after each swap and
  only when the hidden control held focus; a beforeprint helper fills `#print-card` with the
  current card and the print rule is scoped by a body/`:has()` class so a page with no card
  still prints; the judges page print styles do not hide all content; wide names in `card.js`
  (アレクサンドラ, 中文字音楽音楽音楽, WWWWWWWWWWWWWWWWWWWW, and a 24-char emoji name) stay
  clear of the scan box using a realistic per-character width; `prepare()` reuses a 44100
  prefetch when the context is 48000 with no second render; the aria-invalid style exists in
  the stylesheet; the cipher-demo status clears on done and on stop. Confirm each fails on
  current code.
  - _Requirements: R5.8, R5.9, R8.8, R8.9, R12.13, R13.12, R14.10, R15.4_
- [x] 15.3 Fix the music-box animation in `styles/main.css` and `src/ornament.js`: remove the
  drum rotation; keep the drum outline fixed and suggest turning by sweeping the pin rows
  inside a clipPath that matches the drum, or a subtle highlight; keep reduced motion still.
  - _Requirements: R8.8_
- [x] 15.4 Add a pure focus-swap helper and wire it in `app.js` so focus follows the active
  control across the play-start/stop/replay and make-play/stop/replay and full-play/stop
  swaps, only when focus was on the control being hidden.
  - _Requirements: R8.9_
- [x] 15.5 Keep `#print-card` in sync on index.html (on beforeprint, on showing a play-screen
  card, and when the maker preview becomes printable), scope the hide-everything print rule to
  a body class or `:has()` so a page with no card prints its content, and give judges.html
  readable print styles.
  - _Requirements: R5.8, R5.9_
- [x] 15.6 Estimate card text width per character in `src/card.js` (full-width East Asian,
  emoji, and wide Latin letters count wider), shrink the name font to fit, and set textLength
  with lengthAdjust="spacingAndGlyphs" as a hard guard when the estimate still overflows; apply
  the same to the sender line. Keep the layout box in step with the real estimate.
  - _Requirements: R13.12_
- [x] 15.7 Reuse the prefetched raw render at its own sample rate in `AudioEngine.prepare()`
  by building the AudioBuffer with the render's sampleRate, so a pre-tap render is never
  discarded on a rate mismatch, keeping the final-buffer cache key correct.
  - _Requirements: R14.10_
- [x] 15.8 Add a visible `[aria-invalid="true"]` input style to `styles/main.css` (a clear
  palette-colour border at AA contrast, shown with the existing error text), and clear the
  cipher-demo status in `src/cipher-demo.js` when playback ends or is stopped.
  - _Requirements: R15.4, R12.13_
- [x] 15.9 Run `npm test` and `node scripts/check-public-copy.mjs`; run the property suites
  with PROP_SEED 91, 121, and 4242; regenerate evidence/test-results.txt from a real run;
  update evidence/traceability.md for the new tests; append a dated Session 15 entry to
  evidence/development-log.md.
  - _Requirements: R9.6_

## Phase 16: Make the sample audio and every public claim match the live build (session 16)

The pages say the demo arrangement "runs about 37 seconds", but `buildSong()` for the demo
card now renders about 34.75 seconds (song length plus the renderer's fixed release tail),
and the `media/*.mp3` files are an older, longer render. CI, the hook wording, the attribution
lines, and the test-count and requirement/property range claims also drifted from the live
build. This phase makes the audio files and every public claim match the current build, and
records the CI history honestly.

- [x] 16.1 Add acceptance criteria R17.1 through R17.5: the sample MP3s are rendered from the
  current arranger and voices through the offline renderer; a `media/durations.json` manifest
  records each sample's rendered duration; each MP3 stays within 0.5 s of the current
  arrangement; every "about N seconds" claim matches the demo arrangement rounded to the
  nearest second; the MP3s carry no metadata beyond, at most, an artist tag of "John Khan" and
  stay small. Add this Phase 16 to tasks.md.
  - _Requirements: R17.1, R17.2, R17.3, R17.4, R17.5_
- [x] 16.2 Write a test first (`tests/media-durations.test.js`): compute each sample's rendered
  song duration from `buildSong()` plus the renderer's release tail, read `media/durations.json`,
  and assert each manifest duration is within 0.5 s of the computed duration; assert every
  "about N seconds" claim in README.md, judges.html, and docs/devpost-draft.md matches the demo
  duration rounded to the nearest second.
  - _Requirements: R17.2, R17.3, R17.4_
- [x] 16.3 Extend `scripts/render-song.mjs` with a `--mp3 media/` mode: render each sample to a
  temporary WAV in /tmp, convert it with the installed ffmpeg (`-codec:a libmp3lame -q:a 4`,
  `-map_metadata -1`, and an artist tag of "John Khan"), write `media/01-for-michael.mp3`,
  `media/02-birthday-card.mp3`, `media/03-thank-you-note.mp3` and `media/durations.json`, and
  delete the temporary WAVs. Run it.
  - _Requirements: R17.1, R17.2, R17.5_
- [x] 16.4 Fix the duration wording to the real rounded value everywhere it is a current claim
  (README.md, judges.html including the link text, docs/devpost-draft.md). Make CI honesty,
  hook wording, and the attribution lines match the live build across KIRO.md, judges.html,
  README.md, and docs/devpost-draft.md; rewrite the steering attribution section as a neutral
  authorship rule. Add docs/devpost-draft.md and media/durations.json to the public-copy
  checker's scan set.
  - _Requirements: R17.4_
- [x] 16.5 Run `npm test`, `npm run test:fast`, and `node scripts/check-public-copy.mjs`; update
  the test-count, hook-count, requirement-range, and property-range claims to the real numbers in
  README.md, KIRO.md, judges.html, docs/devpost-draft.md, and evidence/traceability.md; add
  sessions 14, 15, and 16 to the Kiro session table; cover R16 and R17 in traceability;
  regenerate evidence/test-results.txt from a real run; append a dated Session 16 entry to
  evidence/development-log.md.
  - _Requirements: R9.6, R17.1, R17.2, R17.3, R17.4, R17.5_

## Phase 17: Guard emoji names against the scan code at real font width (session 18)

A live browser check after Session 15 found that a name of twelve 😀 emoji (allowed, the
name limit is 24) still ran under the scan code in a real Chrome render: the name's right
edge reached x = 115.4 mm while the scan box starts at x = 106 mm, and no `textLength` guard
was written. Colour emoji fonts draw each emoji about 1.25 to 1.35 em wide, but `src/card.js`
counted emoji at 1.0 em, so the estimate stayed under the column width and the hard guard
never triggered. Other wide cases measured clear (アレクサンドラ at 79.9 mm, 中文字音楽音楽音楽 at
94.5 mm, twenty W at 100.7 mm). This phase makes the width estimate count emoji at no less
than 1.35 em and arms the `textLength` guard at 92 percent of the column width, so real font
differences cannot push the name or the sender into the scan box or its quiet zone. Audio,
cipher, codec, routing, CI, and styles are not changed.

- [x] 17.1 Add acceptance criterion R13.13: the width estimate counts each emoji (including an
  emoji with a variation selector and a ZWJ sequence, counted once per grapheme cluster where
  the platform exposes segmentation and otherwise per code point) at no less than 1.35 em, and
  the `textLength` guard applies whenever the estimate for the name or the sender exceeds 92
  percent of its column width. Add this Phase 17 to tasks.md.
  - _Requirements: R13.13_
- [x] 17.2 Write failing tests first in `tests/wide-name-card.test.js`: twelve 😀, twenty-four
  😀, a mixed emoji string (👋🎁✉️ repeated), and a repeated ZWJ family emoji; for each, assert
  that either the estimated width at the chosen font size times 1.35 per emoji stays inside the
  column, or a `textLength` no wider than the column is written. Confirm they fail on the old
  code.
  - _Requirements: R13.13_
- [x] 17.3 Fix `src/card.js`: count emoji (grapheme clusters where possible) at no less than
  1.35 em in the width estimate, and arm the `textLength`/`lengthAdjust="spacingAndGlyphs"`
  guard for the name and the sender whenever the estimate exceeds 92 percent of the column.
  Keep ordinary names unchanged in look.
  - _Requirements: R13.13_
- [x] 17.4 Run `npm test` (and PROP_SEED 91 and 4242) and `node scripts/check-public-copy.mjs`;
  update the test-count claims to the real numbers in README.md, KIRO.md, judges.html,
  docs/devpost-draft.md, and evidence/traceability.md; add Session 18 to the Kiro session
  tables in KIRO.md and judges.html with one honest line; update requirement ranges if they
  changed; regenerate evidence/test-results.txt from a real run; append a dated Session 18
  entry to evidence/development-log.md.
  - _Requirements: R9.6, R13.13_

## Phase 18: Fit card text to the real measured font width (session 19)

An outside review measured the live card in Chrome and found that the card width estimate was
too optimistic: `src/card.js` assumed `SERIF_ADVANCE = 0.62` em per letter, but Cormorant
Garamond capitals measure 0.76 to 0.92 em. Ten capital O ended at 113.7 mm, twenty-four W at
106.6 mm, GRANDMOTHER at 104 mm, and MOHAMMED at 102.5 mm (crossing the dashed divider), while
twelve ⭐ ran to 182.7 mm, off the 150 mm card. ⭐ (U+2B50), ⌚ (U+231A), and ▶ (U+25B6) sit
outside the two hard-coded emoji ranges in `isEmojiCodePoint()`. The Session 15 and 18 width
tests passed only because they used the same assumed widths as the code. This phase measures
the drawn width in the browser (`getComputedTextLength()` on a hidden measuring SVG after the
card fonts load), shrinks the font to fit the 78 mm name column, and uses `textLength` only as
a last resort; the pure estimate remains as a conservative Node fallback. Audio, cipher, codec,
routing, CI, and the music box are not changed.

- [x] 18.1 Spec first: revise R13.12 and R13.13 and add R13.14 in requirements.md. R13.12: the
  name and sender widths are measured from the drawn text (`getComputedTextLength()` on a text
  element attached to a hidden measuring SVG, after the card fonts load through `document.fonts`
  when available); the font shrinks in steps until the measured width fits the 78 mm column;
  `textLength` with `lengthAdjust="spacingAndGlyphs"` applies only as a last resort at the
  minimum font size and only ever compresses. R13.13: the pure estimate is the fallback when no
  measuring is available, must be conservative for wide capitals and symbol emoji, and covers the
  symbol/pictograph ranges rather than two hard-coded emoji ranges. R13.14: the app waits for
  `document.fonts.ready` (or loads the card font) before the first build and rebuilds the preview
  once fonts load; the printed and play-screen cards use the same path.
  - _Requirements: R13.12, R13.13, R13.14_
- [x] 18.2 Write `scripts/measure-widths.mjs`: write a small HTML page into /tmp that @font-face
  loads `fonts/cormorant-garamond-600.woff2` and measures `getComputedTextLength()` at font-size
  100 for each test string (OOOOOOOOOO, 24 W, GRANDMOTHER, MOHAMMED, Michael Smith, アレクサンドラ,
  中文字音楽音楽音楽, twelve ⭐, twelve ⌚, twelve ▶, twelve 😀, and a sender "From Sarah"), drive
  headless Chrome without any remote-debugging port (never touch ports 9222 to 9230), parse the
  result, and save the real widths per 100 px of font size to tests/fixtures/real-text-widths.json
  with a note on how they were measured. Delete the /tmp profile and page afterwards.
  - _Requirements: R13.12, R13.13_
- [x] 18.3 Write failing tests first using the real widths: inject a measurer into `buildCard`
  (`options.measureText(text, fontSize, fontWeight)`, which card.js uses when present, falling
  back to the DOM measurer and then the estimate). In tests the measurer returns fixture width
  times fontSize/100. Assert, for every fixture string as the name, that the chosen font size
  times its real width fits 78 mm and that `textLength` is absent whenever the text fits at or
  above the minimum size; the sender does the same within its column. Add a test that the pure
  fallback estimate is never narrower than the real width for every fixture string, and a unit
  test that ⭐ ⌚ ▶ count as wide in the fallback. Confirm they fail on the old code.
  - _Requirements: R13.12, R13.13_
- [x] 18.4 Fix `src/card.js`: implement the measured fit with a DOM measurer (append a temporary
  text node to a hidden, absolutely positioned SVG in document.body, read
  `getComputedTextLength()`, remove it), the shrink loop, the compress-only `textLength` last
  resort, and a wider conservative fallback (widen capitals and cover the symbol and pictograph
  ranges, or use `\p{Extended_Pictographic}` where supported). Wait for `document.fonts.ready`
  (or load the card font) before the first build and rebuild the preview once fonts load. The
  printed card and the play-screen card use the same path.
  - _Requirements: R13.12, R13.13, R13.14_
- [x] 18.5 Part B form fixes: use `input.name-input` (or fix the cascade) so the name field shows
  Cormorant Garamond at its intended size, with a test asserting the rule exists with the serif
  family and is not overridden by a later more specific input rule. Make `validateCard()` report
  which field holds a control character (a `field` property) and mark only that field with
  aria-invalid and its error, with a test that a control character in the name marks the name
  only and in the sender marks the sender only. Make the keyboard focus ring visually distinct
  from the error highlight (gilt/navy double outline for `:focus-visible`, burgundy border for the
  error) at 3:1 or better against the background, extending the contrast test.
  - _Requirements: R13.12, R15.4, R8.2_
- [x] 18.6 Run `npm test` (and PROP_SEED 91 and 4242) and `node scripts/check-public-copy.mjs`;
  all must pass. Regenerate evidence/test-results.txt from a real run, update
  evidence/traceability.md, and append a dated Session 19 entry to evidence/development-log.md
  that states plainly that the Session 15 and 18 width tests used assumed widths and passed while
  real capitals and symbols still overflowed. Do not update public test counts or the Kiro table
  yet.
  - _Requirements: R9.6, R13.12, R13.13, R13.14_

## Phase 19: Five interaction and layout fixes from outside review of build 98b5d47 (session 20)

- [x] 19.1 Spec first: add acceptance criteria for all five findings to `requirements.md` under
  the right requirements (R8.8a and R8.8b for the music-box clip and keyhole stem, R8.9a and
  R8.9b for the play-screen replay swap and the cipher-demo focus swap, R14.11 for the
  in-flight prefetch dedupe, R12.14 for the cipher-demo reset, R15.17 for the phone layout),
  and this Phase 19 to `tasks.md`.
  - _Requirements: R8.8, R8.9, R12.13, R14.5, R15.17_
- [x] 19.2 Music-box clip and keyhole (write failing tests first, confirm they fail): in
  `tests/music-box-motion.test.js`, assert the drum clip-path is on a static wrapper group
  whose child carries the `music-box-pins` animation class (the clip element is not the same
  element that is animated), and assert no keyhole stem element remains under the drum. Fix
  `src/ornament.js`: put `clip-path` on a static wrapper group and move the pins into an inner
  group that carries the `music-box-pins` class; remove the keyhole stem rect so nothing
  crosses the drum or casket edges. Reduced motion stays still.
  - _Requirements: R8.8, R8.8a, R8.8b_
- [x] 19.3 Focus on the play screen and the cipher demo (write failing tests first): extend the
  focus tests so replay -> Stop moves focus on the play screen, and the cipher demo's
  "Play these notes" <-> Stop swap moves focus both ways through `moveFocusOnSwap`. Fix
  `src/app.js` so the play-screen `onStateChange(active)` handles replay -> Stop (and any other
  swap that hides the focused control), and `src/cipher-demo.js` calls `moveFocusOnSwap` on
  both the play->stop and stop->play swaps.
  - _Requirements: R8.9, R8.9a, R8.9b_
- [x] 19.4 Early-tap double render (write failing test first): assert that when a prefetch is
  in flight for a song and prepare() is called for the same song, exactly one worker render is
  posted and prepare() resolves with that render's buffer. Fix `src/audio.js`: track the
  in-flight prefetch promise per content key; prepare() awaits an in-flight prefetch for the
  same song and reuses its raw result (at the render's own sample rate) instead of posting a
  second worker render.
  - _Requirements: R14.5, R14.10, R14.11_
- [x] 19.5 Cipher demo reset when another playback starts (write failing test first): assert
  the cipher demo resets its Play button, clears its status, and removes its row highlight when
  another playback takes over or its audio is stopped by someone else. Fix `src/cipher-demo.js`
  to expose a `reset()`/`stop()` and wire it in `src/app.js` so it runs whenever another
  playback starts (for example through the active-player mechanism or an event).
  - _Requirements: R12.13, R12.14_
- [x] 19.6 Phone layout (write failing CSS test first): assert the narrow-screen rule
  (max-width about 600px) shrinks or hides the hero art and moves it below the form. Fix
  `styles/main.css` (and `index.html` only if needed) so the top of the name input is within
  the first screen (top < viewport height minus 80px) at 375x667, 390x844, and 360x800, with
  nothing overlapping and no sideways scroll at 320px, keeping the desktop Versailles look
  unchanged. This session did not start a browser: the CSS test passes and a hand estimate of
  the name-input top is recorded in `evidence/phone-layout.txt`, clearly labelled as an
  estimate, for a real headless-Chrome measurement to confirm later.
  - _Requirements: R15.17, R8.3_
- [x] 19.7 Run `npm test` (and PROP_SEED 91 and 4242) and `node scripts/check-public-copy.mjs`;
  all must pass. Regenerate `evidence/test-results.txt` from a real run, update
  `evidence/traceability.md`, and append a dated Session 20 entry to
  `evidence/development-log.md`. Do not update public test counts or the Kiro table yet.
  - _Requirements: R9.6_

## Phase 20: Small fixes from an outside review of build 6335f86 (session 22)

An outside review of the live build 6335f86 found six small defects. (1) The DOM text measurer
in `src/card.js` leaves an empty hidden measuring SVG in `document.body` after every card build
(116 after typing the demo card). (2) `#reveal-text` has `aria-live="polite"` and the reveal
adds the message letter by letter, so a screen reader is offered about forty announcements.
(3) `src/ornament.js` draws nine pin columns, so the right fifth of the drum empties and two
columns pop back every 6 s of the pin-sweep loop, and a keyhole disc still shows under the
drum. (4) With the clipboard blocked the fallback field shows the status "Copy this link:";
when the fallback hides again the status text stays. (5) A one-to-four emoji name is drawn at
15 mm, leaving about 0.9 mm to the label and overlapping it with the Noto emoji font. (6) The
KIRO.md Session 21b row says its identifier was recorded afterwards. Each task is ticked only
after its check passes. The cipher mapping, codec, routing, and CI are not changed.

- [x] 20.1 Spec first: add acceptance criteria R18.1 through R18.6 to `requirements.md` and this
  Phase 20 to `tasks.md`.
  - _Requirements: R18.1, R18.2, R18.3, R18.4, R18.5, R18.6_
- [x] 20.2 Stray measuring SVGs (failing test first): in `tests/fake-dom.js`-backed tests build
  the card 50 times and assert at most one measuring SVG remains in `document.body`. Fix
  `src/card.js` so the DOM measurer creates one hidden measuring SVG and reuses it, and removes
  it after the build so the body holds at most one.
  - _Requirements: R18.1_
- [x] 20.3 Reveal announcements (failing test first): assert the visual `#reveal-text` element
  has no `aria-live` and that a separate visually hidden live region receives the full message
  exactly once per playback. Remove `aria-live` from `#reveal-text` in `index.html`, add a
  visually hidden live region, and wire `src/app.js` to announce the full reveal text once per
  playback through a pure helper in `src/make-helpers.js`. The visual reveal does not change.
  - _Requirements: R18.2_
- [x] 20.4 Music-box pins and keyhole (failing test first): assert 11 pin columns, that the
  sweep distance in `styles/main.css` equals one column period, and that no keyhole element
  remains. Fix `src/ornament.js` to draw 11 columns at 12 px spacing and remove the keyhole
  disc; set the `pin-sweep` keyframe distance to 12 px so the loop is seamless with the drum
  full.
  - _Requirements: R18.3_
- [x] 20.5 Copy status (failing test with fake-dom first): assert hiding the fallback clears
  `#copy-status`. Add `hideCopyFallback(fallbackEl, statusEl)` to `src/make-helpers.js` and call
  it in `src/app.js` wherever the fallback hides (on preview change and after a successful copy).
  - _Requirements: R18.4_
- [x] 20.6 Short emoji names (failing test first): for names of 1, 2, 3, and 4 emoji assert the
  chosen font size is at most 13 and the emoji glyph box (1.2 em above the baseline) stays at
  least 2 mm below the label baseline. Fix `src/card.js` to start emoji names at a font size that
  guarantees the clearance, capped at 13 mm, then continue the measured shrink loop.
  - _Requirements: R18.5_
- [x] 20.7 KIRO session table: replace the Session 21b "id recorded afterwards" note with the
  real identifier sess_d01f3e45-be1e-4bea-85fa-c5bb1da4942f (updated 2026-12-04T15:03:03Z) in
  `KIRO.md` and in `judges.html` if it has the same row, and add a Session 22 row for this
  session.
  - _Requirements: R18.6_
- [x] 20.8 Run `npm test` (and PROP_SEED 91 and 4242 for `npm run test:fast`) and
  `node scripts/check-public-copy.mjs`; all must pass. Update every current "210" test-count
  claim to the real new count, regenerate `evidence/test-results.txt` from a real run, update
  `evidence/traceability.md`, and append a dated Session 22 entry to
  `evidence/development-log.md`.
  - _Requirements: R9.6_

## Phase 21: a second review pass (two outside reviews of build 8477ff5)

Two outside reviews of the live build 8477ff5 found five more small defects, plus session
records to complete. (1) The pin columns in `src/ornament.js` alternate a 3-unit vertical
stagger, so the pattern repeats every two columns (30 px), but the pin-sweep keyframe moves only
one column (15 px), so every pin hops about 3.2 px at each loop restart. (2) The copy handler in
`src/app.js` awaits `navigator.clipboard.writeText`; a stale result can set a stale status or
fallback and an older 4 s timer can clear a newer status. (3) A name of four family emoji shows
"28 of 24" because the counter counts code points while the input's maxlength is in UTF-16
units and the count is not capped at the limit. (4) The tagline "Every name has a tune." appears
twice at the top of the maker. (5) The Session 22 id was never recorded, the judges session
narrative stops before the review sessions, and the public range and seed labels are stale. Each
task is ticked only after its check passes. The cipher mapping, codec, routing, and CI are not
changed.

- [x] 21.1 Spec first: add acceptance criteria R19.1 through R19.6 to `requirements.md` and this
  Phase 21 to `tasks.md`.
  - _Requirements: R19.1, R19.2, R19.3, R19.4, R19.5, R19.6_
- [x] 21.2 Pin hop at loop restart (failing test first): from the built SVG and the keyframe
  distance, assert the sweep distance equals the full two-column pattern period, that there are
  13 columns, and that for every pin at the end offset there is a pin at the same position at
  offset zero. Fix `src/ornament.js` to draw 13 columns and set the `pin-sweep` keyframe to the
  two-column period (30 px) so the drum stays full and the loop boundary matches frame for frame.
  - _Requirements: R19.1_
- [x] 21.3 Clipboard race (failing test with fake-dom first): assert an edit during a pending
  copy leaves no stale status or fallback, and a second copy within 4 s is not cleared by the
  first copy's timer. Add a copy-request state helper to `src/make-helpers.js` and wire
  `src/app.js` to a copy-request counter that every new copy and every edit bumps, clearing any
  pending status timer, so only the current request updates the status and fallback.
  - _Requirements: R19.2_
- [x] 21.4 Emoji count (failing test first): assert the four-family-emoji name and an exactly-24
  name show a count that counts code points, never exceeds the limit, and shows the field error
  when over the limit. Fix the count helper and make the input maxlength consistent with the
  code-point limit `validateCard` enforces.
  - _Requirements: R19.3_
- [x] 21.5 One tagline (failing test first): assert `index.html` has exactly one visible instance
  of "Every name has a tune." outside the card SVG. Remove the duplicate at the top of the maker,
  keeping a single visible instance and the card artwork's own tagline.
  - _Requirements: R19.4_
- [x] 21.6 Session records: put the real Session 22 id sess_a10127e3-f6c7-4f61-abc2-f0e73d328e7c
  (updated 2026-12-04T16:11:50Z) in the `KIRO.md` table row and the Session 22 development-log
  entry, extend the `judges.html` session narrative through sessions 14 to 22, and add a Session
  23 row to `KIRO.md`.
  - _Requirements: R19.5_
- [x] 21.7 Judges-page seeds and ranges: label the quoted seeds as seeds from the saved local run
  in `evidence/test-results.txt`, say CI uses a fresh seed per run and link the workflow runs
  page, and update every quoted range to R1 through R19 across the docs.
  - _Requirements: R19.6_
- [x] 21.8 Run `npm test` (PROP_SEED 91 and 4242 for `npm run test:fast`) and
  `node scripts/check-public-copy.mjs`; all must pass. Update every current "224" test-count
  claim to the real new count, regenerate `evidence/test-results.txt` from a real run, update
  `evidence/traceability.md`, and append a dated Session 23 entry to
  `evidence/development-log.md`.
  - _Requirements: R9.6_

## Phase 22: final software pass (maxlength regression and the vanishing copy fallback)

A final short software pass before the code is frozen found two defects introduced by the
Phase 21 fixes. (1) R19.3 set native `maxlength` on the name, message, and sender inputs
(24, 80, 24). Browsers count `maxlength` in UTF-16 code units, so an emoji name is truncated
below the real code-point limit (typing stops at 12 party emoji while the counter reads
"12 of 24", a third family emoji is cut), and a long pasted message is silently truncated at
80 units with no notice. `tests/name-count.test.js` wrongly asserts those maxlength values.
(2) The clipboard fallback that appears when a copy is blocked is hidden by Print and the
full-greeting playback, because those controls call `updateMakePreview`, which invalidates the
copy even though nothing was edited. The product limits (name 24, message 80, sender 24,
counted in code points) are unchanged. The cipher mapping, codec, routing, and CI are not
changed. Each task is ticked only after its check passes.

- [x] 22.1 Spec first: add acceptance criteria R20.1 through R20.3 to `requirements.md`, update
  the requirement range to R1 through R20, and add this Phase 22 to `tasks.md`.
  - _Requirements: R20.1, R20.2, R20.3_
- [x] 22.2 maxlength regression (failing test first): replace the wrong maxlength assertions in
  `tests/name-count.test.js` with code-point assertions: `index.html` has no `maxlength` on the
  name, message, or sender field; 24 party emoji in the name are valid and show "24 of 24"; 25
  party emoji show the over-limit error; four family emoji show "24 of 24" and
  "The name is 28 characters. The limit is 24."; a pasted 120-character message is kept whole and
  shows "Your message is 120 characters. The limit is 80." Remove the three `maxlength`
  attributes from `index.html` (the cipher demo input keeps its own maxlength), so the browser
  never truncates typing or pasting and the code-point validator alone enforces the limits. The
  over-limit field keeps its existing behaviour (count capped, field error, aria-invalid, Print
  and Copy disabled), and the error appears right after a paste on the input event.
  - _Requirements: R20.1, R20.2_
- [x] 22.3 Vanishing copy fallback (failing test with fake-dom first): assert that after a
  blocked copy, pressing Print and playing the full greeting leave the fallback and status
  visible, an edit to a field hides both, and a successful copy hides the fallback. Fix
  `src/app.js` so `updateMakePreview` invalidates the pending copy only when it is called from an
  actual field edit, not from Print, the full greeting, or any other non-editing control.
  - _Requirements: R20.3_
- [x] 22.4 Run `npm test` (PROP_SEED 91 and 4242), `npm run test:fast` (PROP_SEED 91 and 4242),
  and `node scripts/check-public-copy.mjs`; all must pass. Update every current "236" test-count
  claim and the requirement range to R1 through R20 across the docs, add a Session 24 row to
  `KIRO.md` and a Session 24 sentence to the `judges.html` narrative, regenerate
  `evidence/test-results.txt` from a real run, update `evidence/traceability.md`, and append a
  dated Session 24 entry to `evidence/development-log.md`.
  - _Requirements: R9.6_
