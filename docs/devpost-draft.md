# Signature Tune: Devpost draft

A draft for the Kiroween 2026 submission, Frankenstein category. This is working
copy, not a submission. Nothing here is submitted automatically.

Live site: https://alenza.dev/signature-tune/
Repository: https://github.com/ALENZACODES/signature-tune

## Tagline

Every name has a tune. Paper that carries its own song.

## Elevator pitch (short)

Signature Tune turns an ordinary piece of paper into a musical greeting. Type a
name and hear its melody. Add a message, print a card, and the card carries a
scan code. The recipient scans it, taps Play, and the message appears one
character at a time, each with its own note. The whole greeting travels inside
the card link, so there is no account and no message database.

## Why it matters

Ordinary greetings are easy to send and easy to forget. Signature Tune turns your
own words into a musical keepsake. A birthday wish, a thank you, or a simple I
love you becomes a personal melody that someone can hold, scan, hear, and keep.
No musical experience, no account, and no installation. Just your words, a piece
of paper, and a song made from the greeting itself. It is for anyone sending a
card to family, a partner, a friend, or a teacher.

## Try the demo

Open the primary demo card for Michael, from Sarah, and tap Play. The message
appears in time with the melody. The full arrangement runs about 35 seconds.

- Demo card: https://alenza.dev/signature-tune/#v1.WyJNaWNoYWVsIFNtaXRoIiwiSSBsb3ZlIHlvdSBNaWNoYWVsIFNtaXRoLCB5b3UgYXJlIG15IGFsbCIsIlNhcmFoIl0
- Arrangement: `media/01-for-michael.mp3`

Screenshots are under `evidence/screenshots/` (the desktop maker, the mobile
player, a message mid-reveal, the print preview, the How it works panel, and the
five-part diagram). The build evidence is in `KIRO.md`,
`evidence/traceability.md`, `evidence/development-log.md`,
`evidence/hook-runs.log`, `evidence/test-results.txt`, and the CI workflow at
`.github/workflows/test.yml`.

## Inspiration

Every name already has a rhythm when you say it. We wanted to turn that into
something you could hold: a card that looks like a royal invitation and plays its
own short song when someone opens it. The fun part was never just turning a name
into notes; it was giving that melody a physical form that another person can
pick up, scan, and play.

## What it does

- A sender types a name and hears the melody that belongs to it.
- They add an optional message and a sender line.
- They print a card: a gold-framed invitation with a wax seal and a scan code.
- The recipient scans the card, the player opens in the browser, and they tap
  Play.
- They hear the signature melody, and then the message appears one character at
  a time, each character landing with its own note.
- There is no account, no installation, and no message database. The greeting
  lives in the card link.

## The Frankenstein idea

Signature Tune joins five small machines into one working object:

1. A reversible letter-to-note cipher.
2. A browser-based music box.
3. A printable stationery card.
4. A machine-readable scan code.
5. A web link that carries the card data.

Turning a name into a melody is not claimed as a new invention on its own. The
invention is the combination: five familiar parts sewn into one piece of paper
that plays its own song. On the judges page the five parts are shown joined by a
gilded thread, which is the Frankenstein join in the palace look.

Every letter maps deterministically to a note. The canonical A to Z cipher is
reversible: `decodeNotes` recovers A to Z text from the canonical pitch and
duration alone, with no stored characters (property P12). The complete greeting
is always preserved exactly in the card link and in the song's melody-event
representation (property P10). Other writing systems and emoji still produce
deterministic notes, but their original characters cannot always be recovered
from sound alone. The accompaniment adds richness without changing the encoded
greeting (property P11). The card and the player show the word "From" before the
sender, while it is the sender's name that is encoded. You can try the cipher in
the How it works panel on the card maker.

## How we built it

- A static website, no backend and no build step. Plain HTML, plain CSS, and
  native ES modules. SVG for the card, the melody strip, and the diagrams. The
  Web Audio API for sound.
- The letter-to-note cipher and the card codec are pure modules with no DOM, no
  audio, and no network, so they carry the correctness properties and are the
  main target of the property tests.
- The song is synthesized from code. A pure arranger turns a card into a short
  song (an intro, the name as a motif, the message as a verse, a soft sender
  line, a refrain, and a cadence), and a pure synthesis module renders it. Only
  the melody carries the words; the chords and the gentle beat are accompaniment.
- The same arranger and voices are used by an offline Node renderer, so the
  pre-rendered sample arrangements sound exactly like playing the card in the
  browser. There are no recorded samples and no sample packs.
- The whole thing was built with Kiro, steering first and spec driven, with two
  save hooks (one running the fast correctness test subset, `npm run test:fast`,
  on a source or test save, and one running the public-copy checker on a
  public-file save), and a turn-end hook reviewing each change against the spec
  and the steering.

## Open-source parts and their licences

- Scan-code generator: an MIT-licensed JavaScript scan-code generator by
  Kazuhiko Arase, vendored under `vendor/` with its copyright and licence intact.
  Its trademark attribution is kept in the README.
- Display font: Cormorant Garamond, used under the SIL Open Font Licence 1.1,
  self-hosted as small WOFF2 subsets with the licence kept beside them. No font
  is loaded over the network.
- All audio is synthesized from code; there is no third-party audio library and
  no recorded sample.

## Privacy

A card holds only a name, an optional message, and an optional sender. Everything
happens in the browser. The app makes no network requests of its own at runtime
and loads only its own files. The greeting is stored in the card link, after the
"#", which an ordinary page request does not send to a web server. That is not
encryption: anyone with the link can open it, so the app tells senders not to
include sensitive information.

## Challenges we ran into

- Keeping the A to Z cipher reversible from the notes alone while still letting other
  writing systems and emoji produce a melody. The original text is always kept
  safe in the card link, so nothing is lost even when the notes alone cannot be
  read back.
- Making the song sound finished without recorded samples. Two sound passes used
  objective measurements of the render (peak level, clipping, clicks, spectrum,
  and section dynamics) to retune the synthesized voices and the arrangement.
- Fitting a full greeting into a scan code with room to spare, and rejecting
  anything too long with a friendly message before a card is ever drawn.

## Accomplishments we are proud of

- A piece of paper that plays its own song, start to finish, with no server.
- Measurable correctness: numbered properties with seeded, reproducible tests.
- A warm, uncluttered look that reads as a royal invitation and a music box, not
  an arcade cabinet.

## What we learned

Writing the correctness properties before the code made the hard parts
(reversibility, safe decoding of untrusted links, and the gate on scan-code
capacity) concrete and testable, and kept later changes honest.

## What's next

- A phone-and-paper pass: deploy, print a card, and scan it on two phones.
- Confirm playback on a supported iPhone in silent mode.

## Measurable correctness

A fresh run of `npm test` reports 224 tests passing, 0 failing. The suite covers
the correctness properties P1 through P12; the serialization, capacity,
decoding, playback, full-song, and note-decoding properties each run 200 seeded
cases plus fixed regression cases, and each prints its seed so a run reproduces
exactly. The song properties (P10, P11, and the full-song part of P12) skip any
generated input that fails card validation, so their generated-case counts are
not all assertions on valid cards. The public-copy checker reports no violations.
These are the real numbers, not estimates.

Fresh-seed property runs found inputs the hand-written unit tests never tried.
Running the property suites with a fresh seed (Session 14) made the valid-card
generator build a name of spaces only, an input the fixed unit cases never used,
which the validator correctly rejects: seed 91 failed P5
and seeds 121, 171, 181, 201, and 4242 failed P4 with "generated card should
validate". That was a test-generator bug, not a product bug, and the fix forced
the generated name to hold at least one non-space code point. The honest
counter-example is the card-width tests: the Session 15 and Session 18 width
tests passed while real capitals still overflowed the card column, because they
used the same assumed per-character widths as the code under test. Session 19
switched them to real measured Cormorant Garamond widths so the fit is checked
against the font, not against the code's own guess.

The continuous-integration history is not a clean green line. Until Session 14
the workflow ran on Node 20 and passed a quoted `tests/**/*.test.js` glob that the
Node 20 test runner did not expand, so it found no test files, and the output was
piped into `tee` without `set -o pipefail`, which hid the failure. Those earlier
green runs executed no tests. Since Session 14 the workflow runs on Node 22 with
`set -o pipefail`, an explicit list of test files, and a guard that fails the job
when the reporter counts zero tests, with a fresh property seed each run.

## Built with

Kiro, a static browser app, the Web Audio API, SVG, and the Node built-in test
runner. The application code, the spec, the steering, the hooks, and the tests
were written in recorded Kiro CLI sessions. Screenshots, the git commits and
pushes, and a few small wording edits noted in `KIRO.md` were done outside Kiro,
and the later phases respond to written outside-review notes.

## Credit

John Khan. Toronto, Ontario. Built with Kiro.
