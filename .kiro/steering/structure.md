---
inclusion: always
---

# Signature Tune repository structure

## Layout

```
.kiro/
  steering/
    product.md          Foundation: what the product is.
    tech.md             Foundation: stack and constraints.
    structure.md        Foundation: this file.
    brand.md            Visual identity (always included).
    privacy.md          Privacy and safety rules (always included).
    copy.md             Public writing standards (always included).
  specs/
    signature-tune/
      requirements.md         EARS acceptance criteria for R1 through R20.
      design.md               Architecture, cipher, data model, properties P1 through P12.
      tasks.md                Checkbox tasks by phase, each tied to requirements.
      requirements-analysis.md  Ambiguity and conflict review, Kiro CLI equivalent.
  hooks/
    correctness-check.json    Runs the test suite on source or test save.
    public-copy-check.json    Runs the copy check on public file save.
    spec-alignment.json       Turn-end review against spec and steering.
index.html               Make screen, player, and damaged-card screen.
judges.html              Judges page with the five-part diagram and sample cards.
styles/
  main.css               All screen and print styling.
src/
  app.js                 Entry point and screen routing.
  cipher.js              Letter-to-note cipher and the A to Z inverse decoder.
  cipher-demo.js         Pure helper for the interactive How-it-works cipher demo.
  codec.js               Card validation, versioned link packing, defensive unpacking.
  audio.js               Single AudioContext, note scheduling, cancellation.
  arrange.js             Pure arranger: turns a card into the full-card song form.
  instruments.js         Pure synthesis of the music-box and accompaniment voices.
  player.js              Playback, synchronized reveal, silent reveal.
  render-worker.js       Off-main-thread song render used by responsive playback.
  card.js                SVG printed card and scan-code placement.
  scan-code.js           Wraps the vendored encoder and draws the scan code as SVG.
  tune-strip.js          Compact SVG melody strip.
  diagrams.js            SVG for the five-part judges diagram.
  ornament.js            Original SVG rococo frame, wax seal, and music box.
  make-helpers.js        Pure preview, error-placement, and copy helpers for Make.
  singalong.js           Optional sing-along helper (off by default).
  samples.js             Three sample cards, produced through the real encoder.
  judges.js              Entry point for the judges page.
vendor/
  (vendored MIT scan-code encoder with its licence notice)
fonts/
  (self-hosted Cormorant Garamond WOFF2 subsets with the OFL text)
tests/
  Node built-in test runner suites and seeded property generators, including:
  cipher.test.js, codec.test.js, cipher-demo.test.js, contrast.test.js,
  demo-links.test.js, error-placement.test.js, instruments.test.js,
  lifecycle.test.js, make-helpers.test.js, notes-only.test.js,
  play-controls.test.js, prepare-playback.test.js, render-budget.test.js,
  routing.test.js, samples.test.js, screenshot-dimensions.test.js, svg.test.js,
  the property suites property.cipher/codec/notes/player/song.test.js, and the
  shared helpers prop.js, generators.js, and fake-dom.js.
scripts/
  check-public-copy.mjs  Mechanical public-copy verification.
  hook-run.sh            Runs a hook command and logs one line to evidence/hook-runs.log.
  render-song.mjs        Offline Node song renderer for the sample arrangements.
  build-demo-links.mjs   Builds the judges-page demo links through the real codec.
package.json             Scripts and metadata. No runtime dependencies.
README.md                Project overview and the scan-code trademark notice.
KIRO.md                  How the Kiro workflow guided this build.
LICENSE                  MIT, Copyright (c) 2026 John Khan.
.gitignore               node_modules and OS junk only. Never ignores .kiro.
.nojekyll                Empty. Tells GitHub Pages to serve files as authored.
```

## Module boundaries

- `cipher.js` is pure: no DOM, no audio, no network. It maps code points to note slots
  and decodes A to Z note slots back to canonical uppercase letters.
- `codec.js` is pure: validation, packing, and defensive unpacking of card data. It
  depends on nothing in the DOM.
- `audio.js` owns the single `AudioContext` and all scheduling.
- `player.js` orchestrates audio and the synchronized reveal, using a generation
  identifier for cancellation.
- `card.js`, `tune-strip.js`, `scan-code.js`, `ornament.js`, and `diagrams.js` build SVG
  with DOM methods only.
- `app.js` wires screens together and routes by URL fragment.

Pure modules (`cipher.js`, `codec.js`) carry the correctness properties and are the main
target of the property tests.

## Naming and conventions

- One concept, one module. Keep files small and focused.
- Use relative asset paths everywhere so the app runs under a repository subpath.
- Keep test files under `tests/` named after the module or property they cover.
- Keep seeded generators and fixtures under `tests/` so runs are reproducible.
- Place anything third-party only under `vendor/`, with its licence kept intact.

## What lives where

- Interface copy follows `copy.md`. The phrase "scan code" is used in all interface text.
- The scan-code trademark notice appears only in `README.md`.
- Correctness properties live in `design.md` and are implemented as tests under `tests/`.
