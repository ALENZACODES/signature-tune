# Signature Tune

Every name has a tune.

Paper that carries its own song.

Signature Tune turns an ordinary piece of paper into a musical greeting. You
type a name and hear the melody that belongs to that name. You add an optional
message and a sender line, then print a card. The printed card carries a scan
code. The recipient scans the card, the player opens in their browser, and they
tap Play. They hear the signature melody, and then the message appears one
character at a time, each character landing with its own note.

The greeting travels inside the card link. There is no account, no installation,
and no message database.

Ordinary greetings are easy to send and easy to forget. Signature Tune turns
your own words into a musical keepsake. A birthday wish, a thank you, or a simple
I love you becomes a personal melody that someone can hold, scan, hear, and keep.
No musical experience, no account, and no installation. Just your words, a piece
of paper, and a song made from the greeting itself.

It is for anyone sending a card to family, a partner, a friend, or a teacher. Use
it for a birthday, a thank you, a note to someone far away, or any small message
you would rather hand over than text.

Live site: https://alenza.dev/signature-tune/

Repository: https://github.com/ALENZACODES/signature-tune

Demo video: https://youtu.be/3qa7F3RAZX4

## Try the demo

Open the [primary demo card for Michael, from Sarah](https://alenza.dev/signature-tune/?v=1a87b24#v1.WyJNaWNoYWVsIFNtaXRoIiwiSSBsb3ZlIHlvdSBNaWNoYWVsIFNtaXRoLCB5b3UgYXJlIG15IGFsbCIsIlNhcmFoIl0) and press Tap to play. The message
appears one character at a time in time with the melody. The full arrangement
runs about 35 seconds.

- Demo card: https://alenza.dev/signature-tune/#v1.WyJNaWNoYWVsIFNtaXRoIiwiSSBsb3ZlIHlvdSBNaWNoYWVsIFNtaXRoLCB5b3UgYXJlIG15IGFsbCIsIlNhcmFoIl0
- Arrangement: [`media/01-for-michael.mp3`](media/01-for-michael.mp3)

## What makes it a Frankenstein

Signature Tune joins five small machines into one working object:

1. A reversible letter-to-note cipher.
2. A browser-based music box.
3. A printable stationery card.
4. A machine-readable scan code.
5. A web link that carries the card data.

Turning a name into a melody is not claimed as a new invention on its own. The
interesting part is giving that melody a physical form that someone else can
open and play. The five parts are shown joined by a gilded thread, so the whole
reads as one object sewn together from separate pieces.

Every letter maps deterministically to a note. The canonical A to Z cipher is
reversible: `decodeNotes` recovers A to Z text from the canonical pitch and
duration alone, with no stored characters (property P12). The complete greeting
is always preserved exactly in the card link and in the song's melody-event
representation (property P10). Other writing systems and emoji still produce
deterministic notes, but their original characters cannot always be recovered
from sound alone. The accompaniment (the chords and the gentle beat) adds
richness without changing the encoded greeting (property P11). The card and the
player show the word "From" before the sender, while it is the sender's name
that is encoded. You can try the cipher in the How it works panel on the card
maker, which shows the word LOVE and any short word you type as notes and reads
them back from the notes.

## How to open the app

The application is a static website. Everything the browser loads is already in
the repository, so no build step is needed.

Serve the repository root over any static file server and open it in a browser.
For example:

```
cd signature-tune
python3 -m http.server 8000
# then open http://localhost:8000/
```

A plain file server is enough because there is no backend. Opening `index.html`
through a static server (rather than the `file:` protocol) lets the browser load
the ES modules and the self-hosted font.

- `index.html` is the card maker, the player, and the damaged-card screen.
- `judges.html` is the judges page: the five joined parts, three working sample
  cards, the correctness results, and how the build was guided.

## How to run the tests

The tests use the Node.js built-in test runner. There are no third-party test
dependencies.

```
npm test                          # run the full Node test suite
node scripts/check-public-copy.mjs  # run the public-copy checks
```

As of this writing `npm test` reports 243 tests passing. The suite includes the
correctness properties P1 through P12; the serialization, capacity, decoding,
playback, full-song, and note-decoding properties each run 200 seeded cases plus
fixed regression cases, and each run prints its seed and case count so a run can
be reproduced. The song properties (P10, P11, and the full-song part of P12) skip
any generated input that fails card validation, so their generated-case counts
are not all assertions on valid cards.

## Evidence and screenshots

Screenshots of the application (self-hosted under `evidence/screenshots/`):

- [`01-desktop-maker-completed.png`](evidence/screenshots/01-desktop-maker-completed.png): the card maker on desktop with a completed card.
- [`02-mobile-recipient-player.png`](evidence/screenshots/02-mobile-recipient-player.png): the player on a mobile screen.
- [`03-message-partially-revealed.png`](evidence/screenshots/03-message-partially-revealed.png): a message partway through its reveal.
- [`04-print-preview-card.png`](evidence/screenshots/04-print-preview-card.png): the print preview, one landscape card.
- [`05-how-it-works-expanded.png`](evidence/screenshots/05-how-it-works-expanded.png): the How it works panel with the interactive cipher demo.
- [`06-five-part-diagram.png`](evidence/screenshots/06-five-part-diagram.png): the five parts joined by a gilded thread.

Build evidence:

- [`KIRO.md`](KIRO.md): how the build was guided.
- [`evidence/traceability.md`](evidence/traceability.md): requirement to implementation to proof to session.
- [`evidence/development-log.md`](evidence/development-log.md): the session-by-session log.
- [`evidence/hook-runs.log`](evidence/hook-runs.log): 551 recorded runs from the two save hooks (391 Public Copy Check, 160 Correctness Check); the turn-end agent review writes no log.
- [`evidence/test-results.txt`](evidence/test-results.txt): the saved test output.
- [`.github/workflows/test.yml`](.github/workflows/test.yml): the CI workflow.

## Privacy

A card holds only a name, an optional message, and an optional sender. Those
fields are packed into the card link and nowhere else. All work happens in your
browser: making the melody, building the card, drawing the scan code, decoding a
link, and playing the sound. There is no backend, no account, and no message
database. The app makes no network requests of its own at runtime; it only loads
its own files from the same origin.

One honest note, which the app also shows on screen:

> Your greeting is stored in the card link. Anyone with the link can open it. Do
> not include sensitive information.

The card link holds its data in the part of the URL after the `#`, which is not
sent to a web server as part of an ordinary page request. That is not the same
as encryption: the link is readable by anyone who has it, and a recipient's
browser may keep the link in its history.

## Project layout

- `index.html`, `judges.html` are the pages.
- `styles/` holds all screen and print styling.
- `src/` holds the application modules (the cipher, the codec, the audio engine,
  the player, the SVG card and diagrams, and the arranger and instruments).
- `fonts/` holds the self-hosted serif display face as small WOFF2 subsets, with
  its licence beside them.
- `vendor/` holds the one vendored runtime library, with its licence intact.
- `tests/` holds the Node test suites and seeded generators.
- `scripts/` holds the offline song renderer and the public-copy checker.
- `media/` holds a few pre-rendered sample arrangements for the judges page.
- `.kiro/` holds the steering, the spec, and the hooks that guided the build.

## Third-party notices

### Scan-code library

Signature Tune vendors a scan-code generator under `vendor/`, with its original
copyright and licence kept intact in `vendor/LICENSE`:

> QR Code Generator for JavaScript
>
> Copyright (c) 2009 Kazuhiko Arase
>
> Licensed under the MIT licence.
>
> The word "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

### Display font

The serif display face is Cormorant Garamond, used under the SIL Open Font
Licence 1.1. The licence text and the font copyright are kept in `fonts/OFL.txt`
beside the WOFF2 subset files. The font is self-hosted and never loaded over the
network.

### Audio and the sample arrangements

All sound is synthesized from code in `src/instruments.js`. There are no
recorded samples, no sample packs, and no third-party audio library. The sample
arrangements under `media/` were produced offline by this project's own renderer
(`scripts/render-song.mjs`), which uses the same arranger and the same
synthesized voices as the browser, so the files sound the same as playing the
card in the browser.

## Author and licence

John Khan. Toronto, Ontario.

Built with Kiro.

Licensed under the MIT Licence. See `LICENSE`.
