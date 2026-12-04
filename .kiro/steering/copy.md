---
inclusion: always
---

# Signature Tune writing standards

## Approved identity

Product: Signature Tune

Tagline: Every name has a tune.

Core explanation: Paper that carries its own song.

Author: John Khan

Location: Toronto, Ontario

Development credit: Built with Kiro.

## Writing style

Use plain, natural human writing.

Prefer short sentences and familiar words.

Explain what the visitor can do before explaining how it works.

Use periods, commas, colons, and ordinary hyphens where appropriate.

Do not use em dashes.

Do not display escaped line-break sequences as visible text.

Avoid exaggerated claims, marketing jargon, and unnecessary technical terminology.

## Approved vocabulary

Use name, tune, melody, message, greeting, card, scan code, play, print, and sender.

Use scan code throughout the application, documentation, judges page, and submission.

Keep the scan-code trademark attribution in the README only.

Refer to the interface colours only by their brand names: Ivory, White, Navy, Muted
navy, Gold, Gilt, Burgundy, Rose, Powder blue, and Sage.

Preserve mandatory third-party legal notices separately from project authorship.

## Attribution

John Khan is the sole project author.

Use Toronto, Ontario as the project location.

Kiro is the only named development assistant or model in public project material.

Do not introduce additional development-assistant names, assistant signatures, or model
identifiers into public content, generated documentation, or commit messages.

Do not add unrelated personal, professional, educational, institutional, or credential
information.

Do not add institutional branding.

## Product positioning

The invention is a piece of paper that carries the information needed to play its own
song.

Do not claim that name-to-melody conversion is a new invention.

Explain that five mechanisms have been combined:

- Letter cipher.
- Music box.
- Paper card.
- Scan code.
- Link storage.

## Approved interface copy

Heading: Every name has a tune.

Introduction: Type a name and hear its melody. Add a message and turn it into a card.

Name label: Who is this for?

Message label: What would you like to say?

Sender label: From

Preview button: Hear your tune

Print button: Print your card

Player button: Play your song

Stop button: Stop

Replay button: Play again

Silent reveal button: Reveal without sound

Full message button: Read message

Capacity warning: This message is a little too long for the card. Try shortening it.

Damaged card heading: This card could not be opened.

Damaged card explanation: Try scanning it again or ask the sender for a new card.

Printed instruction: Scan to play your song.

Closing credit: John Khan. Toronto, Ontario. Built with Kiro.

## Technical honesty

Describe exact reversibility only for the A to Z musical cipher.

Explain that other writing systems can produce melodies while their original text is
preserved in the card link.

Do not describe the link as encrypted.

Do not claim tests have passed until they have actually run.

Do not invent test counts, compatibility results, or completed submission milestones.

## Commit messages

Use concise descriptions of completed changes.

Approved examples:

- Define Signature Tune requirements in Kiro
- Add steering and correctness properties
- Implement the musical cipher
- Add card link round-trip tests
- Build the musical greeting player
- Add printable SVG cards
- Verify mobile playback
- Document the Kiro workflow
- Prepare submission release

Do not add automated authorship trailers or development-assistant signatures.

## Final review

Review all public text, page metadata, image descriptions, error messages,
documentation, sample data, and commit messages against this file before publication.

A mechanical helper, `scripts/check-public-copy.mjs`, supports this review. It checks the
public files for em dashes and en dashes in prose, literal escaped line-break sequences,
colours outside the approved palette, author metadata that is not John Khan, and the
scan-code trademark used outside the README notice. It does not carry a hidden list of
other tool, model, or company names; keeping those out of public copy is a judgement made
during this review, not something the script conceals.
