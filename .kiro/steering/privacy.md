---
inclusion: always
---

# Signature Tune privacy standards

## Core principle

The card carries its own song.

Personal greeting information belongs in the card link, not in an application database.

## Local processing

Perform melody generation, card validation, serialization, decoding, audio synthesis, and
scan-code generation locally in the browser.

Load application files and vendored dependencies from the same origin.

Do not introduce application-initiated network requests, external runtime services,
analytics, tracking pixels, remote fonts, or remote audio assets.

Initial loading of static application files is permitted.

## Data handling

A card contains only the name, optional message, and optional sender.

Store these fields in a versioned URL fragment.

Do not place greeting contents in URL query parameters or request bodies.

Do not store greeting contents in cookies, local storage, session storage, or application
databases.

Do not log personal greeting information to the console or external services.

Use fictional greeting data for tests and sample cards.

## Honest privacy language

URL-fragment encoding is not encryption.

Anyone possessing the card link can read its contents.

A recipient's browser may retain the link in its history.

The hosting service may receive ordinary page-access requests, but the URL fragment is
not part of the HTTP request.

Do not promise anonymity, confidentiality, or complete protection against every form of
data access.

Use the following disclosure where appropriate:

Your greeting is stored in the card link. Anyone with the link can open it. Do not include
sensitive information.

## Untrusted input

Treat every input field and every incoming fragment as untrusted.

Validate lengths, supported Unicode, data types, version markers, encoding, and scan-code
capacity.

Reject malformed or excessive payloads before further processing.

Render user-controlled content using textContent or equivalent safe text insertion.

Do not use user-controlled strings with innerHTML, outerHTML, document.write, executable
code, CSS rules, or dynamic navigation targets.

Use DOM methods for SVG text and geometry.

Only generate navigation links from trusted application destinations and validated card
data.

## Error handling

Malformed links must produce a controlled error screen.

Do not expose raw exceptions, stack traces, decoded payloads, or personal information in
error messages.

Allow the visitor to return to the card maker.

## Dependencies

Vendor the required scan-code encoder locally.

Preserve its original copyright and licence notices.

Do not add unnecessary runtime dependencies.

Use restrictive browser security policies where compatible with the static application.

Prevent application network connections and use a no-referrer policy.

## Privacy acceptance

Before marking a task complete, verify that greeting data is processed locally, remains
outside network requests, and is rendered as text only.

Test malformed links, markup-like input, excessive payloads, and invalid encoding.

Privacy is part of the product definition, not an optional enhancement.
