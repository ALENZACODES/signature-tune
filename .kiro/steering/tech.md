---
inclusion: always
---

# Signature Tune technology

## Stack

Build the whole thing as a static, browser-based application with no backend.

- Plain HTML.
- Plain CSS in `styles/`.
- JavaScript as native ES modules in `src/`. No bundler output.
- SVG for the melody strip, the printed card, and the judges diagram.
- The Web Audio API for sound.

Do not add an application framework, a UI library, a backend, an authentication system,
or a production build step. The repository contents are what ships. Everything the
browser loads is already in the repository.

## No runtime dependencies

The browser runtime has no third-party dependencies with one exception: a single
vendored, MIT-licensed scan-code encoder placed under `vendor/`. Its original copyright
and licence notice are kept with it.

Do not introduce remote fonts, remote audio, external runtime libraries, analytics, or
tracking. All application assets load from the same origin. The display face is a
self-hosted serif (see the scope note below); interface controls use locally available
system fonts.

## Scope note (December 4, 2026)

This file first said "use locally available system fonts only". That changed during the
palace rework. The display face for the wordmark, headings, large names, the tagline, and
the reveal is now Cormorant Garamond, licensed under the SIL Open Font Licence and vendored
under `fonts/` as small WOFF2 subsets with the OFL text kept beside them. It is self-hosted
and loaded from the same origin; no font is ever loaded over the network. Interface controls
(form fields, counts, instructions) still use locally available system sans-serif fonts, so
the "same origin, no remote fonts" rule above holds in full.

## No build step

There is no transpile, bundle, or minify stage. Files are authored in the form the
browser and the test runner consume directly. Asset references are relative to the page
location so the application works under a repository subpath.

## Testing

Use the Node.js built-in test runner (`node --test`) with the built-in `assert` module.
Tests live in `tests/`. No external test framework.

Property tests use seeded, deterministic generators written in this repository under
`tests/` (for example a small seeded pseudo-random generator and Unicode sample
builders). Record the seed and the number of generated cases so a run is reproducible.
Run at least 100 generated cases per core property.

Development tooling (the test runner, the property generators, scripts) must never become
a browser runtime dependency. `package.json` exists for scripts and metadata only; it
declares no runtime dependencies, and ideally no dependencies at all.

## Scripts

- `npm test` runs the Node test suite.
- `node scripts/check-public-copy.mjs` runs the mechanical public-copy checks.

Scripts are plain `.mjs` ES modules using Node built-ins only.

## Browser behaviour

- Create or resume a single `AudioContext` from an explicit Play gesture.
- Feature-detect `navigator.audioSession` before assigning `"playback"`, and handle
  assignment failure safely.
- Schedule notes on the audio context clock. Derive the visual reveal from the same
  timeline, with a monotonic clock for silent playback.
- Use a playback generation identifier so a stopped session cannot keep revealing text.
- Render all user-controlled content with `textContent` or DOM node creation. Never use
  `innerHTML`, `outerHTML`, `document.write`, dynamic code evaluation, user-controlled
  CSS, or user-controlled navigation targets.
- Build SVG text and geometry with DOM methods.

## Encoding specifics

- Card link fragment format: `#v1.PAYLOAD` where PAYLOAD is unpadded Base64 URL encoding
  of UTF-8 bytes of a compact JSON array `[name, message, sender]`.
- Count Unicode code points, not UTF-16 code units.
- Canonical deployment base: `https://alenza.dev/signature-tune/`.
- Keep the version-one decoding contract stable even when the hosting domain changes.

## Compatibility and security

- Use a no-referrer policy and restrictive browser security settings where compatible
  with a static host.
- Prevent application-initiated network connections at runtime.

## Deployment

GitHub Pages from the repository root. A `.nojekyll` file is present so files are served
as authored. The intended live URL is `https://alenza.dev/signature-tune/`.
