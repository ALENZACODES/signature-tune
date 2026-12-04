---
inclusion: always
---

# Signature Tune product

## What it is

Signature Tune turns an ordinary piece of paper into a musical greeting.

Tagline: Every name has a tune.

Short explanation: Paper that carries its own song.

A sender types a name, hears the melody that belongs to that name, adds an optional
personal message and sender line, and prints a card. The printed card carries a scan
code. The recipient scans the card, the player opens in their browser, and they tap
Play. They hear the signature melody, and then the message appears one character at a
time, each character landing with its own note.

The greeting travels inside the card link. There is no account, no installation, and no
message database.

## Who it is for

Anyone who wants to send a warm, personal greeting. The experience should make sense to
a person between the ages of 10 and 70 with no technical background. A sender makes a
card. A recipient opens and plays a card. A judge reviews how the parts fit together.

## The Frankenstein idea

Signature Tune combines five distinct mechanisms into one object:

1. A reversible letter-to-note cipher.
2. A browser-based music box.
3. A printable stationery card.
4. A machine-readable scan code.
5. A web link that carries the card data.

The combination is the invention. Turning a name into a melody is not claimed as new on
its own. The interesting part is giving that melody a physical form that someone else
can open and play. The five parts are shown as separate pieces joined by a gilded thread
(see the scope note below; this replaced the earlier dashed red stitching).

## What success looks like

A sender creates a greeting, prints a card, and a recipient uses a phone to scan the
card and play it. The message is reconstructed from the link alone. The core correctness
properties pass. The deployment, repository, licence, documentation, and judges page are
reachable without signing in.

The winning moment: a judge watches an ordinary printed card become a musical greeting
within the first twenty seconds.

## Priorities

Protect these above every optional feature:

1. The printed card.
2. The scan-to-play experience.
3. Safe decoding of card links.
4. The core correctness tests.
5. The demonstration.

## Out of scope

No accounts, cloud storage, payments, custom audio uploads, social feeds, native mobile
app, an in-app scan camera, or a custom domain migration before submission.

## Scope note (December 4, 2026)

The build grew past two items this file first listed as out of scope, and the Frankenstein
join changed look. The current rules:

- The song is now a synthesized multi-voice arrangement: a music-box lead over a soft
  accompaniment (several synthesized voices), rendered in the browser from code in
  `src/instruments.js` and `src/arrange.js`. Only the melody carries the encoded words; the
  accompaniment adds richness without changing the greeting. There are still no recorded
  samples, no sample packs, and no third-party audio library.
- An optional "Sing it" feature (`src/singalong.js`) can speak the greeting words in rhythm
  using the browser's own local `speechSynthesis`. It is off by default, local-only, and
  makes no network request; it does nothing when speech is unavailable. This is a limited,
  opt-in use of speech synthesis, not the general text-to-speech this file first ruled out.
- The Frankenstein join is drawn as a gilded thread with a small gold-and-burgundy knot, to
  match the royal French invitation and music-box look in `brand.md`, replacing the earlier
  dashed red stitching. The meaning is the same: five separate parts sewn into one object.

## Identity and credit

Author: John Khan. Location: Toronto, Ontario. Event: Kiroween 2026. Category:
Frankenstein. Licence: MIT.

Kiro is the only named development tool in any public material. No other development
assistant, model, company, or tool is named anywhere. No university, institution, or
academic reference appears anywhere. The product has no connection to finance or mortgage
topics.
