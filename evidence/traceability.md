# Traceability

Each row below links a requirement (R1 through R15) to the modules that implement it, the
test files that prove it, and its current status. Test names in parentheses are real tests
that assert the behaviour. File paths are relative to the repository root. Criteria that
need real hardware, paper, or a live deployment are marked "not yet verified": they cannot
be confirmed in this environment and are left for a person.

The property seeds and case counts are printed on each test run and recorded in
[development-log.md](development-log.md). The full session history, with dates and session
identifiers, is in [../KIRO.md](../KIRO.md).

| Requirement | Implementation | Test files (real tests) | Status |
|---|---|---|---|
| R1. Create a signature melody | [src/cipher.js](../src/cipher.js) | [tests/cipher.test.js](../tests/cipher.test.js), [tests/property.cipher.test.js](../tests/property.cipher.test.js) (P1, P2, P3, P9) | Verified by tests. |
| R2. Encode letters into musical notes | [src/cipher.js](../src/cipher.js) | [tests/property.cipher.test.js](../tests/property.cipher.test.js) (P1 reversible letter cipher, P3 scale membership and deterministic fallback) | Verified by tests. |
| R3. Compose a greeting | [src/codec.js](../src/codec.js), [src/make-helpers.js](../src/make-helpers.js) | [tests/codec.test.js](../tests/codec.test.js), [tests/make-helpers.test.js](../tests/make-helpers.test.js) (empty-name prompt, over-long field reporting) | Verified by tests. |
| R4. Create a self-contained card link | [src/codec.js](../src/codec.js) | [tests/codec.test.js](../tests/codec.test.js), [tests/property.codec.test.js](../tests/property.codec.test.js) (P4 serialization round trip) | Verified by tests. |
| R5. Print a musical card | [src/card.js](../src/card.js), [src/scan-code.js](../src/scan-code.js), [src/ornament.js](../src/ornament.js), [styles/main.css](../styles/main.css) | [tests/svg.test.js](../tests/svg.test.js) (scan code svg has a quiet zone and dark blue modules; card elements keep 1 mm clearance from every corner flourish; card caption fits inside the card width), [tests/property.codec.test.js](../tests/property.codec.test.js) (P5 scan-code capacity) | SVG geometry and capacity verified by tests. Printing on paper and the browser background-graphics setting (5.6, 5.7) are not yet verified. |
| R6. Play a received card | [src/player.js](../src/player.js), [src/audio.js](../src/audio.js), [src/arrange.js](../src/arrange.js) | [tests/property.player.test.js](../tests/property.player.test.js) (P7 playback ordering, P8 playback cancellation), [tests/lifecycle.test.js](../tests/lifecycle.test.js), [tests/play-controls.test.js](../tests/play-controls.test.js) | Ordering, cancellation, and control states verified by tests. Audible playback on a real device is not yet verified. |
| R7. Handle invalid or damaged links | [src/codec.js](../src/codec.js), [src/app.js](../src/app.js) | [tests/property.codec.test.js](../tests/property.codec.test.js) (P6 total and safe decoding), [tests/routing.test.js](../tests/routing.test.js) (unsupported version and malformed hash route to the damaged-card screen) | Verified by tests. |
| R8. Support mobile and accessible interaction | [src/app.js](../src/app.js), [src/player.js](../src/player.js), [styles/main.css](../styles/main.css) | [tests/contrast.test.js](../tests/contrast.test.js), [tests/lifecycle.test.js](../tests/lifecycle.test.js) (silent reveal, speech cancel), [tests/svg.test.js](../tests/svg.test.js) (palette fills) | Keyboard path, reduced-motion handling, and the silent path are built and partly covered by tests. On-phone touch use, the 320-pixel layout, and the iPhone `navigator.audioSession` path (8.3, 8.6) are not yet verified. |
| R9. Demonstrate the stitched architecture | [judges.html](../judges.html), [src/diagrams.js](../src/diagrams.js), [src/samples.js](../src/samples.js), [KIRO.md](../KIRO.md) | [tests/samples.test.js](../tests/samples.test.js) (three samples decode back to their fields; each uses the canonical base and v1 fragment), [tests/demo-links.test.js](../tests/demo-links.test.js) | Samples, the diagram, and the Kiro write-up verified by tests and by this document. |
| R10. Maintain privacy and deployment independence | [src/codec.js](../src/codec.js), [index.html](../index.html), [judges.html](../judges.html), relative asset paths throughout | [tests/samples.test.js](../tests/samples.test.js) (canonical base and relative v1 fragment), [tests/routing.test.js](../tests/routing.test.js) | Static, same-origin, relative-path design verified by tests and by inspection. The live GitHub Pages deployment (10.1 in production) is not yet verified here. |
| R11. Play the greeting as a full-card song | [src/arrange.js](../src/arrange.js), [src/instruments.js](../src/instruments.js) | [tests/property.song.test.js](../tests/property.song.test.js) (P10 full-card song round trip, P11 decorative events are ignored), [tests/instruments.test.js](../tests/instruments.test.js), [tests/render-budget.test.js](../tests/render-budget.test.js) | Verified by tests. |
| R12. Demonstrate and read back the cipher from the notes | [src/cipher.js](../src/cipher.js) (`decodeNotes`, `canonicalPairs`), [src/cipher-demo.js](../src/cipher-demo.js), [src/make-helpers.js](../src/make-helpers.js), [src/app.js](../src/app.js) | [tests/property.notes.test.js](../tests/property.notes.test.js) (P12 canonical note decoding), [tests/notes-only.test.js](../tests/notes-only.test.js), [tests/cipher-demo.test.js](../tests/cipher-demo.test.js), [tests/error-placement.test.js](../tests/error-placement.test.js) (errors placed under the field; the preview line is neutral) | Verified by tests. |
| R13. Keep the card legible and present an honest evidence package | [src/card.js](../src/card.js), [src/ornament.js](../src/ornament.js), [judges.html](../judges.html), [README.md](../README.md), [KIRO.md](../KIRO.md), [docs/devpost-draft.md](../docs/devpost-draft.md) | [tests/svg.test.js](../tests/svg.test.js) (1 mm flourish clearance; flourish keep-out boxes from the built SVG transform clear every card element; caption fits the card width), [tests/screenshot-dimensions.test.js](../tests/screenshot-dimensions.test.js) (every local PNG declares its real dimensions), [tests/demo-links.test.js](../tests/demo-links.test.js) (the Michael Smith link decodes back to its fields) | Card geometry (including the rendered-transform flourish check, R13.11), screenshot dimensions, and the demo link verified by tests; the documentation claims are verified by this correction pass. |
| R14. Responsive playback | [src/render-worker.js](../src/render-worker.js), [src/audio.js](../src/audio.js), [src/instruments.js](../src/instruments.js) | [tests/render-budget.test.js](../tests/render-budget.test.js) (renderSong under 1500 ms; deterministic; peak below -1 dBFS; quiet intro within ~10 dB of the body), [tests/prepare-playback.test.js](../tests/prepare-playback.test.js) (prepare, cache reuse, stop-during-prepare, Worker path) | Render budget, determinism, caching, and the preparing path verified by tests. On-device smoothness is not yet verified. |
| R15. Correct visual and form defects from outside review | [styles/main.css](../styles/main.css), [src/card.js](../src/card.js), [src/make-helpers.js](../src/make-helpers.js), [src/app.js](../src/app.js), [judges.html](../judges.html) | [tests/contrast.test.js](../tests/contrast.test.js) (judges button is ivory on navy; override specificity), [tests/error-placement.test.js](../tests/error-placement.test.js) (one error under its field; neutral preview line), [tests/svg.test.js](../tests/svg.test.js) (1 mm flourish clearance), [tests/routing.test.js](../tests/routing.test.js) (unsupported version routes to damaged card), [tests/play-controls.test.js](../tests/play-controls.test.js) (Tap-to-play hidden while playing; Play again after the end) | Verified by tests. |

## Property index

The numbered correctness properties and the modules they guard:

| Property | What it checks | Implementation | Test |
|---|---|---|---|
| P1 to P3 | Cipher reversibility, case invariance, scale membership and deterministic fallback | [src/cipher.js](../src/cipher.js) | [tests/property.cipher.test.js](../tests/property.cipher.test.js) |
| P4 to P6 | Card serialization round trip, scan-code capacity, total and safe decoding | [src/codec.js](../src/codec.js) | [tests/property.codec.test.js](../tests/property.codec.test.js) |
| P7, P8 | Playback ordering and cancellation | [src/player.js](../src/player.js) | [tests/property.player.test.js](../tests/property.player.test.js) |
| P9 | Name independence from message and sender | [src/cipher.js](../src/cipher.js), [src/arrange.js](../src/arrange.js) | [tests/property.cipher.test.js](../tests/property.cipher.test.js) |
| P10, P11 | Full-card song round trip; decorative events ignored | [src/arrange.js](../src/arrange.js) | [tests/property.song.test.js](../tests/property.song.test.js) |
| P12 | Canonical note pitch and duration decode back to A to Z text | [src/cipher.js](../src/cipher.js) (`decodeNotes`, `canonicalPairs`) | [tests/property.notes.test.js](../tests/property.notes.test.js) |

## Not yet verified (needs a person)

These acceptance criteria need real hardware, paper, or a live deployment, and are left for
John:

- Print a card on paper and confirm it is legible without background graphics (5.6, 5.7).
- Scan a printed card with two phones and open the player (R6 on a real device).
- Use the maker and player on a phone, including the 320-pixel layout (8.3).
- Confirm playback on a supported iPhone in silent mode, including the
  `navigator.audioSession` fallback (8.6).
- Confirm the live GitHub Pages deployment at the canonical URL (R10 in production).
