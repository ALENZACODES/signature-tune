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

Live site: https://alenza.dev/signature-tune/

Repository: https://github.com/ALENZACODES/signature-tune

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

As of this writing `npm test` reports 69 tests passing. The suite includes the
correctness properties P1 through P11; the serialization, capacity, decoding,
playback, and full-song properties each run 200 seeded cases plus fixed
regression cases, and each run prints its seed and case count so a run can be
reproduced.

## Privacy

A card holds only a name, an optional message, and an optional sender. Those
fields are packed into the card link and nowhere else. All work happens in your
browser: making the melody, building the card, drawing the scan code, decoding a
link, and playing the sound. There is no server, no account, and no message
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
