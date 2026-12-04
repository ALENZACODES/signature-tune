# Traceability

Each requirement area below links to the module that implements it, the test that proves
it, and the real Kiro session that built it. Session identifiers come from the recorded
session logs and the session list files. Where more than one session shaped a row, each is
listed. File paths are relative to the repository root.

| Requirement | Implementation | Proof | Kiro session |
|---|---|---|---|
| Cipher correctness (P1 to P3) | [src/cipher.js](../src/cipher.js) | [tests/property.cipher.test.js](../tests/property.cipher.test.js), [tests/cipher.test.js](../tests/cipher.test.js) | sess_0c223a30-7422-42f3-bda0-68aa1e51dd07 (Build Signature Tune Core Engine) |
| Card serialization (P4 to P6) | [src/codec.js](../src/codec.js) | [tests/property.codec.test.js](../tests/property.codec.test.js), [tests/codec.test.js](../tests/codec.test.js) | sess_0c223a30-7422-42f3-bda0-68aa1e51dd07 (Build Signature Tune Core Engine) |
| Playback correctness (P7 to P8) | [src/player.js](../src/player.js) | [tests/property.player.test.js](../tests/property.player.test.js) | sess_f6efabab-b64c-42ca-9175-d3c9b274687e (Build Signature Tune: Make, Play, Card), sess_3f210916-93b6-4868-98c1-7a0760663774 (Verify Make, Play, Paper Card phases) |
| Name independence (P9) | [src/cipher.js](../src/cipher.js), [src/arrange.js](../src/arrange.js) | [tests/property.cipher.test.js](../tests/property.cipher.test.js) | sess_0c223a30-7422-42f3-bda0-68aa1e51dd07 (Build Signature Tune Core Engine), sess_2d72587a-f00c-443b-ba54-8e9679ce2d97 (Signature Tune Greeting Song Integration) |
| Full greeting song (P10 to P11) | [src/arrange.js](../src/arrange.js) | [tests/property.song.test.js](../tests/property.song.test.js) | sess_2d72587a-f00c-443b-ba54-8e9679ce2d97 (Signature Tune Greeting Song Integration), sess_93bee43c-65e9-483c-b79c-8c78550183de (Audio Refinement Second Pass) |
| Canonical note decoding (P12) | [src/cipher.js](../src/cipher.js) (`decodeNotes`, `canonicalPairs`) | [tests/property.notes.test.js](../tests/property.notes.test.js) | sess_82369eda-eaf9-4a70-90b2-2facde98b083 (Implement Cipher Decoder and Acceptance Criteria) |
| Interaction fixes (session 8) | [src/app.js](../src/app.js), [src/make-helpers.js](../src/make-helpers.js) | [tests/lifecycle.test.js](../tests/lifecycle.test.js), [tests/make-helpers.test.js](../tests/make-helpers.test.js) | sess_82369eda-eaf9-4a70-90b2-2facde98b083 (Implement Cipher Decoder and Acceptance Criteria) |

The property seeds and case counts are printed on each test run and recorded in
[development-log.md](development-log.md). The full session history, with dates, is in
[../KIRO.md](../KIRO.md).
