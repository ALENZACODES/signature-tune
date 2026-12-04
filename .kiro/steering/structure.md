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
      requirements.md         EARS acceptance criteria for R1 to R10.
      design.md               Architecture, cipher, data model, properties P1 to P9.
      tasks.md                Checkbox tasks by phase, each tied to requirements.
      requirements-analysis.md  Ambiguity and conflict review, Kiro CLI equivalent.
  hooks/
    correctness-check.kiro.hook   Runs the test suite on source or test save.
    public-copy-check.kiro.hook   Runs the copy check on public file save.
    spec-alignment.kiro.hook      Turn-end review against spec and steering.
index.html               Make screen, player, and damaged-card screen.
judges.html              Judges page with the five-part diagram and sample cards.
styles/
  main.css               All screen and print styling.
src/
  app.js                 Entry point and screen routing.
  cipher.js              Letter-to-note cipher and the A to Z inverse decoder.
  codec.js               Card validation, versioned link packing, defensive unpacking.
  audio.js               Single AudioContext, note scheduling, cancellation.
  player.js              Playback, synchronized reveal, silent reveal.
  card.js                SVG printed card and scan-code placement.
  tune-strip.js          Compact SVG melody strip.
  samples.js             Three sample cards, produced through the real encoder.
vendor/
  (vendored MIT scan-code encoder with its licence notice)
tests/
  (Node built-in test runner suites and seeded property generators)
scripts/
  check-public-copy.mjs  Mechanical public-copy verification.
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
- `card.js` and `tune-strip.js` build SVG with DOM methods only.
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
