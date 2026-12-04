# Signature Tune requirements

## Introduction

Signature Tune turns an ordinary piece of paper into a musical greeting. A sender enters
a name, hears the melody that belongs to it, adds an optional message and sender line, and
prints a card. The card carries a scan code. The recipient scans the card, opens the
player in a browser, and taps Play. They hear the signature melody, and then the message
appears one character at a time, each character landing with its own note.

The greeting travels inside the card link. There is no account, no installation, and no
message database.

This document states acceptance criteria in EARS form (Easy Approach to Requirements
Syntax). Criteria use WHEN for event-driven behaviour, WHILE for state-driven behaviour,
IF for conditional behaviour, and THE SYSTEM SHALL for the required response. Each
requirement is numbered R1 through R20, and each acceptance criterion is numbered within
its requirement (for example 1.1).

The deployment base used for card links is `https://alenza.dev/signature-tune/`, and the
canonical card link form is `https://alenza.dev/signature-tune/#v1.PAYLOAD`.

## Requirements

### R1. Create a signature melody

**User story:** As a sender, I want to enter a name and hear its melody, so that I can
create a personal musical greeting.

Acceptance criteria:

1.1. WHEN a nonblank valid name is entered, THE SYSTEM SHALL generate a deterministic
sequence of note events, one event per Unicode code point of the name.

1.2. WHEN the same name is entered again, THE SYSTEM SHALL generate a byte-for-byte
identical sequence of note events.

1.3. WHEN the case of an A to Z letter in the name changes, THE SYSTEM SHALL produce the
same pitch and duration for that letter.

1.4. WHEN the name contains accented letters, characters from other writing systems, or
emoji, THE SYSTEM SHALL generate valid note events for every code point without altering
or losing the original displayed text.

1.5. THE SYSTEM SHALL provide a Play control, a Stop control, and a Replay control for the
melody.

1.6. THE SYSTEM SHALL show an SVG representation of the melody.

1.7. WHILE a name is blank or invalid, THE SYSTEM SHALL NOT present it as a playable or
printable melody.

### R2. Encode letters into musical notes

**User story:** As a curious recipient, I want to understand how letters become notes, so
that the melody feels meaningful rather than random.

Acceptance criteria:

2.1. THE SYSTEM SHALL define exactly 30 musical slots built from ten pitches and three
note lengths.

2.2. THE SYSTEM SHALL assign a unique slot to each letter from A to Z.

2.3. WHEN a sequence made only of A to Z letters is encoded into slots and then decoded,
THE SYSTEM SHALL recover the uppercase canonical form of that sequence exactly.

2.4. THE SYSTEM SHALL map every other supported Unicode code point deterministically into
the same set of 30 slots.

2.5. THE SYSTEM SHALL preserve the original text separately from its musical encoding.

2.6. THE SYSTEM SHALL NOT claim that non-Latin text can be uniquely recovered from notes
alone, and SHALL reconstruct a received message only from the card link, never from
fallback notes.

### R3. Compose a greeting

**User story:** As a sender, I want to add a personal message and identify who sent it, so
that the card feels like it came from me.

Acceptance criteria:

3.1. THE SYSTEM SHALL accept a name of 1 to 24 Unicode code points.

3.2. THE SYSTEM SHALL accept an optional message of 0 to 80 Unicode code points.

3.3. THE SYSTEM SHALL accept an optional sender of 0 to 24 Unicode code points.

3.4. IF the name is blank after trimming, OR any field contains malformed Unicode, a line
break, or an unsupported control character, THEN THE SYSTEM SHALL reject the card and
report the reason in friendly language.

3.5. THE SYSTEM SHALL preserve accepted text exactly as entered, including leading and
trailing spaces and punctuation, without trimming it during serialization. Trimming is
used only to decide whether the name is blank.

3.6. THE SYSTEM SHALL show a live character count for the name, message, and sender, each
counted in Unicode code points.

3.7. WHEN the complete encoded card would exceed its scan-code capacity, THE SYSTEM SHALL
show the capacity warning rather than truncating the greeting.

3.8. WHILE a card is invalid or over capacity, THE SYSTEM SHALL prevent printing or
sharing it.

### R4. Create a self-contained card link

**User story:** As a sender, I want my card to carry everything needed to reconstruct it
without storing the message on a server.

Acceptance criteria:

4.1. WHEN a valid card is created, THE SYSTEM SHALL serialize the name, message, and
sender, in that fixed order, into a versioned URL fragment of the form `#v1.PAYLOAD`.

4.2. WHEN a well-formed `#v1.PAYLOAD` fragment is decoded, THE SYSTEM SHALL reconstruct the
original name, message, and sender exactly.

4.3. THE SYSTEM SHALL enforce the maximum encoded link size of 400 ASCII bytes for the
complete canonical URL before rendering a scan code.

4.4. THE SYSTEM SHALL perform all card encoding and decoding locally in the browser.

4.5. THE SYSTEM SHALL NOT transmit card contents through a query string, a request body,
an analytics event, or any network API.

4.6. THE SYSTEM SHALL keep the version-one decoding contract stable so that a previously
printed card continues to open after the hosting domain changes.

### R5. Print a musical card

**User story:** As a sender, I want to print a physical greeting that the recipient can
scan.

Acceptance criteria:

5.1. THE SYSTEM SHALL generate the scan code locally using a vendored MIT-licensed
encoder, in byte mode at medium error correction, choosing the smallest version that fits
up to version 15.

5.2. THE SYSTEM SHALL render the card as SVG using explicit fills and strokes rather than
CSS backgrounds.

5.3. THE SYSTEM SHALL include on the printed card the recipient name, a melody strip, the
scan code, and the instruction "Scan to play your song.", plus the sender line when a
sender was supplied.

5.4. THE SYSTEM SHALL keep the personal message off the visible printed card so that it is
revealed only during playback.

5.5. THE SYSTEM SHALL preserve a quiet zone of at least four white modules on every side of
the scan code, with no stitching, text, or decoration inside it.

5.6. WHEN printing, THE SYSTEM SHALL hide navigation, buttons, form controls, and all
non-card content, showing only the finished card at its intended size.

5.7. THE SYSTEM SHALL print a complete, legible card without relying on the browser's
background-graphics printing setting.

5.8. WHEN the visitor prints from the browser menu (for example Ctrl+P) on index.html, THE
SYSTEM SHALL keep the hidden print-card element in sync with the current valid card, updating
it before printing (on beforeprint) and whenever a card is shown on the play screen or the
maker preview becomes printable, so the browser-menu print renders the current card rather
than a stale or blank card. IF no valid card exists, THEN THE SYSTEM SHALL print the page
content rather than a blank page, and the hide-everything print rule SHALL apply only while a
card is present.

5.9. WHEN the judges page is printed, THE SYSTEM SHALL print its own page content readably
rather than a blank page.

### R6. Play a received card

**User story:** As a recipient, I want to scan a card and hear the greeting it contains.

Acceptance criteria:

6.1. WHEN a valid card link opens, THE SYSTEM SHALL display the received-card player
showing the recipient name.

6.2. THE SYSTEM SHALL wait for an explicit user gesture before starting any audio.

6.3. WHEN Play is selected, THE SYSTEM SHALL play the signature melody first.

6.4. WHEN a message exists, THE SYSTEM SHALL then reveal the original message characters in
their original order, each in synchronization with its own note event.

6.5. WHEN the message is empty, THE SYSTEM SHALL reveal the name during the signature
melody instead.

6.6. THE SYSTEM SHALL display the sender when a sender was supplied.

6.7. WHEN playback is stopped or restarted, THE SYSTEM SHALL cancel all pending audio and
reveal events from the previous session so that only the active session can reveal text.

6.8. THE SYSTEM SHALL offer a silent reveal that reveals the message in time without audio.

6.9. THE SYSTEM SHALL provide a control to read the complete message immediately.

### R7. Handle invalid or damaged links

**User story:** As a recipient, I want a useful response if a card link is incomplete or
damaged.

Acceptance criteria:

7.1. IF the URL contains an unsupported version, malformed encoding, an invalid data
structure, or an oversized payload, THEN THE SYSTEM SHALL show the friendly damaged-card
screen.

7.2. THE SYSTEM SHALL NOT execute any content recovered from a card link.

7.3. THE SYSTEM SHALL render all user-controlled content as text only, using safe text
insertion.

7.4. THE SYSTEM SHALL provide a route from the damaged-card screen back to the card maker.

7.5. THE SYSTEM SHALL NOT expose raw exceptions, stack traces, or decoded payloads in the
interface.

### R8. Support mobile and accessible interaction

**User story:** As a recipient using a phone or a keyboard, I want to open and enjoy a
card without unnecessary obstacles.

Acceptance criteria:

8.1. THE SYSTEM SHALL support both touch and keyboard operation for all controls.

8.2. THE SYSTEM SHALL provide visible focus indicators and descriptive labels for every
control.

8.3. THE SYSTEM SHALL remain usable on a screen 320 pixels wide.

8.4. WHILE the operating system or browser requests reduced motion, THE SYSTEM SHALL
respect that preference.

8.5. THE SYSTEM SHALL allow the complete message to be read without sound or animation.

8.6. WHEN running on a supported iPhone browser, THE SYSTEM SHALL attempt playback-mode
audio by feature-detecting and assigning `navigator.audioSession.type`, handling any
failure safely.

8.7. IF audio is unavailable, THEN THE SYSTEM SHALL allow the message reveal to continue
silently.

8.8. THE SYSTEM SHALL animate the hero music-box drum without a two-dimensional rotation of
the drum outline: the drum outline SHALL stay fixed inside the box, and any sense of turning
SHALL come from motion within the drum (for example pin rows moving inside a clip that
matches the drum, or a highlight sweep). WHILE reduced motion is requested, the drum SHALL
not move. This SHALL hold on both index.html and judges.html.

8.8a. THE SYSTEM SHALL place the drum clip-path on a static wrapper group that does not carry
the pin-sweep animation, and SHALL animate an inner group that holds the pins, so the pins
are clipped to the fixed drum outline and never drift outside it as they sweep. The element
carrying the `music-box-pins` animation class SHALL be a child of the wrapper that carries the
`clip-path`, not the same element.

8.8b. THE SYSTEM SHALL draw the music-box body so that no element crosses the drum or the
casket edges: the keyhole stem that previously poked out under the drum SHALL be removed,
leaving a simple keyhole or none.

8.9. WHEN a playback control that currently holds keyboard focus is hidden by a control swap
(Tap to play, Stop, and Play again on the play screen, and the equivalent name-tune and
full-greeting controls in the maker), THE SYSTEM SHALL move focus to the control that
replaces it (Stop when playback starts, Play again when it ends or is stopped), and SHALL
move focus only when focus was on the control being hidden, so a mouse user is not disturbed.

8.9a. WHEN playback on the play screen starts from Play again (the replay -> Stop swap, not
only Tap to play -> Stop), and WHEN any other control swap on the play screen hides the
focused control (for example the full-greeting and sing-along controls if they swap), THE
SYSTEM SHALL move focus to the control that replaces it, so keyboard focus never falls to
document.body and Tab never skips past Stop.

8.9b. WHEN the interactive cipher demonstration swaps "Play these notes" for Stop and back,
THE SYSTEM SHALL move keyboard focus with the swap in both directions using the same
`moveFocusOnSwap` helper, so focus is not lost to document.body.

### R9. Demonstrate the stitched architecture

**User story:** As a judge, I want to understand why the application belongs in the
Frankenstein category.

Acceptance criteria:

9.1. THE SYSTEM SHALL provide a judges page that describes the five combined mechanisms.

9.2. THE SYSTEM SHALL visually connect the five mechanisms using a gilded thread join.

9.3. THE SYSTEM SHALL provide three working sample cards generated through the real card
encoder, not hardcoded links that bypass validation.

9.4. THE SYSTEM SHALL link to the public repository.

9.5. THE SYSTEM SHALL explain how Kiro requirements, design, correctness properties,
steering, and hooks guided the implementation.

9.6. THE SYSTEM SHALL report only actual test results, never invented counts.

### R10. Maintain privacy and deployment independence

**User story:** As the author, I want the application to stay private by design and
portable across hosts.

Acceptance criteria:

10.1. THE SYSTEM SHALL operate as a static application with no backend.

10.2. THE SYSTEM SHALL load all application assets from the same origin.

10.3. THE SYSTEM SHALL NOT use analytics, remote fonts, remote audio, external runtime
libraries, cookies, or persistent storage for card contents.

10.4. THE SYSTEM SHALL support deployment under a repository subpath by using relative
asset references.

10.5. THE SYSTEM SHALL keep its version-one decoding contract stable when the hosting
domain changes.

### R11. Play the greeting as a full-card song

**User story:** As a recipient, I want the whole card to play as a short, finished song
with accompaniment, so that the greeting sounds produced and beautiful while the melody
still spells out the exact words.

Acceptance criteria:

11.1. WHEN a card is played, THE SYSTEM SHALL arrange it as a song with a short
instrumental intro, the name as the opening motif, the message as verse phrases with a
short rest between words and a longer rest at commas and sentence ends, a soft closing line
for the sender when one is present, a return of the name motif as a refrain with a
counter-melody, and a ritardando into a final held tonic cadence.

11.2. THE SYSTEM SHALL carry the exact name, message, and sender in the melody events of
the song (the name motif, the verse, and the sender line), one melody note event per
original code point, in the original order, so that decoding the melody events alone
recovers the exact name, message, and sender.

11.3. THE SYSTEM SHALL treat the intro, accompaniment, bass, chords, pad, percussion,
refrain repeat, counter-melody, and cadence as decorative events that the melody decoder
ignores and never reconstructs text from.

11.4. THE SYSTEM SHALL derive the bass line, chord choices, percussion, counter-melody,
and cadence deterministically from the melody, so the same card always produces the same
arrangement.

11.5. THE SYSTEM SHALL keep every sounding melody pitch within one pleasant key and apply
voice leading so adjacent melody notes avoid harsh octave leaps, without changing the slot
identity that makes the A to Z cipher reversible.

11.6. THE SYSTEM SHALL synthesize all song audio locally in the browser with no network
request, no recorded samples, and no external service, using a music-box or celesta lead
voice, a plucked or harpsichord accompaniment, a pad, a soft percussion pulse, and a
code-generated reverb, with the final mix peak kept below minus one decibel full scale and
no clipping.

11.7. THE SYSTEM SHALL keep the synchronized reveal and the silent reveal working against
the song timeline, revealing each message code point in time with its own melody note.

11.8. WHEN a sing-along option is provided, THE SYSTEM SHALL keep it off by default, use
only the local browser speech facility when enabled, and require no network voice pack.

### R12. Demonstrate and read back the cipher from the notes

**User story:** As a curious visitor or judge, I want to see and verify that the A to Z
cipher can be read back from the notes alone, and I want the interface to behave honestly
and reliably while I explore and play cards.

Acceptance criteria:

12.1. THE SYSTEM SHALL provide a pure function that maps an array of canonical
`{pitch, duration}` note pairs, with no character field, back to the canonical text: slots
0 to 25 to A to Z, 26 to a space, 27 to a period, 28 to an exclamation mark, and 29 to a
question mark, deriving each slot as pitch index times three plus duration index.

12.2. WHEN a note pair carries a pitch or duration outside the defined cipher sets, THE
SYSTEM SHALL throw a clear error rather than returning a wrong character.

12.3. THE SYSTEM SHALL carry each melody event's canonical cipher pitch and duration
separately from any sounding octave, so the canonical pitch and duration of the melody
events alone decode to the uppercase name, message, and sender in order.

12.4. THE SYSTEM SHALL provide an interactive cipher demonstration in the How it works
panel that, using the real cipher functions at runtime, shows a word as rows of letter,
canonical note name, and duration, and a line that recovers the word from the canonical
pitch and duration only, updating as the visitor types a short A to Z word and offering a
control to play just those notes after stopping any other playback.

12.5. THE SYSTEM SHALL render all visitor-typed demonstration content as text only.

12.6. THE SYSTEM SHALL NOT state anywhere in the interface or source that the whole song
can be decoded losslessly from sound; it SHALL state that the A to Z cipher can be read
back from the notes and that other writing systems keep their exact text only in the card
link.

12.7. IF the clipboard is unavailable or a copy fails, THEN THE SYSTEM SHALL show the
actual card link on screen in a visible, selectable, read-only field, and SHALL NOT
instruct the visitor to copy an address that is not shown.

12.8. WHEN a preview or song generation fails because a field is too long or otherwise
invalid, THE SYSTEM SHALL report the real problem with the real count and limit once,
directly under the field that has the problem, and SHALL show a neutral line in the preview
area that points to the field without repeating the error, and SHALL show the "Enter a name
to see your card." prompt only when the name is actually empty. (The exact placement and
the single role=alert region are specified in R15.4.)

12.9. THE SYSTEM SHALL provide, in addition to the name-tune preview, a clearly labelled
control on the Make screen that plays the whole card song (name tune, message verse,
sender line, and name tune return) through the same arranger and player path the recipient
uses, with a Stop control.

12.10. WHEN a player is replaced, a playback mode changes, or the visitor navigates between
cards or screens, THE SYSTEM SHALL stop and invalidate the existing player so its timers
cannot fire later, and SHALL cancel any pending browser speech. Player stop SHALL be
idempotent and a stopped player SHALL ignore late timer callbacks.

12.11. WHEN the skip link is activated, THE SYSTEM SHALL move keyboard focus to the main
content without changing the URL fragment, and the router SHALL ignore any hash that is not
a versioned card fragment rather than showing the damaged-card screen.

12.12. THE SYSTEM SHALL derive the demonstration card links for the judges page from the
real codec and sample definitions through a script, so that each printed link decodes
through the codec back to exactly the sample fields.

12.13. WHEN the cipher demonstration finishes playing its notes or is stopped, THE SYSTEM
SHALL clear or replace the "Playing ..." status line so it does not linger after the notes
have ended.

12.14. WHEN any other playback starts (for example "Hear your tune", the full greeting, the
play screen, or anything through disposeActivePlayer) while the cipher demonstration is
playing, OR WHEN the demonstration's own audio is stopped by someone else, THE SYSTEM SHALL
reset the demonstration's controls to show "Play these notes", clear its status line, and
remove its row highlight, so the demo never shows a stuck Stop button, status, or highlight
after its sound has stopped. The demonstration SHALL be registered with the same
active-player mechanism (or notified by an equivalent event) so this reset runs whenever
another playback takes over.

### R13. Keep the card legible and present an honest evidence package

**User story:** As a judge or a sender, I want the printed card to keep its ornament clear
of every word, and I want the judges page and the documents to explain the product, the
cipher, and the real build evidence accurately, so that I can review the project quickly
and trust what it says.

Acceptance criteria:

13.1. THE SYSTEM SHALL draw the printed card so that each gold corner flourish stays clear
of every text element on the card (the wordmark, the tagline, the recipient name, the
sender line, and the scan instruction) and clear of the scan code's quiet zone, while
keeping the gilded frame and the wax seal.

13.2. THE SYSTEM SHALL keep the scan instruction caption within the card width.

13.3. THE SYSTEM SHALL state, on the judges page and near the top of the README and the
devpost draft, a plain purpose statement that explains what the product turns words into,
who it is for (anyone sending a card to family, a partner, a friend, or a teacher), and
what it is useful for, without claiming any tested reaction or any appeal to a particular
age range.

13.4. THE SYSTEM SHALL describe the cipher precisely in the judges page, the README, the
KIRO file, and the devpost draft: every letter maps deterministically to a note; the
canonical A to Z cipher is reversible and `decodeNotes` recovers A to Z text from canonical
pitch and duration alone with no stored characters (P12); the complete greeting is
preserved exactly in the card link and the song's melody-event representation (P10); other
writing systems and emoji produce deterministic notes whose original characters cannot
always be recovered from sound alone; and the accompaniment adds richness without changing
the encoded greeting (P11). It SHALL note that the word "From" is shown on screen while the
sender's name is what is encoded, and SHALL mention the interactive demo in How it works.

13.5. THE SYSTEM SHALL present a traceability table in `evidence/traceability.md` mapping
each requirement area to its implementation, its proof, and the real Kiro session that
built it, with relative links to the implementation files.

13.6. THE SYSTEM SHALL show, in the judges-page correctness table, the real seed and case
count for every seeded property (including P1, P2, P3, P9, and P12) taken from a fresh test
run, and SHALL state that some song-property cases skip generated inputs that fail card
validation, so generated-case counts are not all assertions on valid cards. The total test
count SHALL match a fresh run wherever it appears.

13.7. THE SYSTEM SHALL highlight, on the judges page and in the KIRO file, two real
examples drawn from the recorded evidence: the public-copy hook failures during the palette
rework and how they were fixed, and the before-and-after audio refinement across the two
sound passes, quoting only what the logs show.

13.8. THE SYSTEM SHALL present, on the judges page, a primary demo block above every other
sample with a plain static anchor whose link is the exact Michael Smith card URL produced
by the demo-link script and that works with scripting disabled, a link to the pre-rendered
arrangement, a screenshots section with width and height on each image, an evidence-links
section linking the documents, specs, steering, hooks, tests, and the CI workflow, and
links to the three pre-rendered arrangements, while keeping the Content-Security-Policy
working for self-hosted images.

13.9. THE SYSTEM SHALL record the session 8 and session 9 Kiro sessions in the KIRO session
table with their real identifiers where known, and SHALL mention the CI workflow.

13.10. THE SYSTEM SHALL NOT claim that any demonstration video exists, that the card was
tested on a phone or printed on paper, or that the product produced any measured reaction
from real users.

13.11. THE SYSTEM SHALL derive the corner-flourish keep-out boxes used by the card layout
test from the transform actually written on each flourish element in the built SVG, parsing
that element's transform attribute (translate, rotate, and scale in the order written) and
applying it to the real flourish path point geometry point by point, not to a pre-scaled
box, so that the layout test checks the rendered extent rather than an assumed one. No text
box, the wax seal, or the scan code with its quiet zone SHALL come within one millimetre of
any flourish's rendered extent, and the scale parsed from the built SVG SHALL equal the
flourish scale the card builder uses.

13.12. THE SYSTEM SHALL fit the recipient name and the sender line to the name column
(78 mm wide, starting at x = 18 mm, ending before the scan block that starts at 106 mm) by
shrinking the font in steps until the text fits, and SHALL measure the text width from the
drawn glyphs when a browser layout is available, so the fit reflects the real font rather
than a per-character guess. In the browser, THE SYSTEM SHALL measure width with
`getComputedTextLength()` on a `<text>` element attached to a hidden measuring SVG in the
document, after the card fonts have loaded (through `document.fonts` when available). WHEN
the measured text still exceeds the column at the minimum font size, THE SYSTEM SHALL apply
`textLength` with `lengthAdjust="spacingAndGlyphs"` as a last resort, only compressing the
text (never stretching a name that already fits within the column), so the name or sender
never reaches the scan-code box or its quiet zone. This SHALL hold for names such as
OOOOOOOOOO, WWWWWWWWWWWWWWWWWWWWWWWW, GRANDMOTHER, MOHAMMED, アレクサンドラ,
中文字音楽音楽音楽, and a maximum-length emoji name, and SHALL apply equally to the sender
line.

13.13. WHEN no browser layout is available (for example in Node, or an SVG without layout),
THE SYSTEM SHALL fall back to a pure per-character width estimate, counting full-width East
Asian characters, wide Latin capitals, and symbol or pictograph glyphs (such as ⭐ U+2B50,
⌚ U+231A, ▶ U+25B6, and colour emoji) as wider than a narrow Latin letter, and that estimate
SHALL never be narrower than the glyphs' real drawn width for the tested strings, so the
Node fallback stays conservative and a card built without layout still keeps the name and the
sender clear of the scan-code box. The fallback width classes SHALL cover the symbol and
pictograph ranges (for example U+2190 to U+2BFF, U+2300 to U+23FF, and U+25A0 to U+25FF)
rather than only the two hard-coded emoji ranges, and SHALL count each emoji or symbol
grapheme (including a variation-selector or zero-width-joiner sequence, once per grapheme
cluster where the platform exposes grapheme segmentation, otherwise per code point) at no
less than its measured drawn width. The same estimate and overflow guard SHALL apply to the
name and the sender line, holding for a name of twelve identical emoji or symbols, a
maximum-length emoji name, a mixed emoji string, and a repeated zero-width-joiner family
emoji.

13.14. WHEN the card is first built before the card fonts have finished loading, THE SYSTEM
SHALL wait for `document.fonts.ready` (or otherwise load the card font) and rebuild the
preview once the fonts load, so a width measured in a fallback font is corrected to the real
font. The printed card and the play-screen card SHALL use the same measured-fit path as the
maker preview.

### R14. Responsive playback

**User story:** As a recipient or a sender, I want the song to start quickly and smoothly
when I tap play, so that opening a card feels instant and never freezes the page.

Acceptance criteria:

14.1. WHILE the browser supports a module Web Worker, THE SYSTEM SHALL render the song off
the main thread so that song rendering never blocks the main thread for more than 200
milliseconds.

14.2. WHEN the demo Michael Smith card is rendered at 44100 hertz in Node on the continuous
integration hardware, THE SYSTEM SHALL complete `renderSong` in under 1500 milliseconds.

14.3. THE SYSTEM SHALL produce an identical rendered buffer for the same card and sample
rate every time (deterministic rendering), keeping the final mix peak below minus one
decibel full scale through the existing master chain.

14.4. WHEN the same card is played again, THE SYSTEM SHALL reuse the cached rendered buffer
rather than rendering it a second time, keeping at most one cache entry keyed on the card
fields and the sample rate.

14.5. WHEN a card opens on the play screen, THE SYSTEM SHALL begin preparing the song
before the visitor taps play, so the tap usually finds the buffer already rendered.

14.6. WHILE the buffer is not ready after a tap, THE SYSTEM SHALL show a visible
"Preparing your song" status through an aria-live polite region and keep the play control
disabled or marked busy, then start the audio and the reveal timers together so the letters
stay in time with the sound.

14.7. WHEN playback is stopped while the song is still preparing, THE SYSTEM SHALL cancel
cleanly through the generation check so a buffer that arrives late never starts sounding.

14.8. THE SYSTEM SHALL keep the quiet intro within about 10 decibels of the body of the
demo song, measured as the root-mean-square level of the first 3.8 seconds against the
level of the remainder.

14.9. IF a Web Worker is unavailable or the worker render fails, THEN THE SYSTEM SHALL fall
back to an inline render on the main thread so playback still works.

14.10. WHEN a pre-tap render exists at one sample rate (for example 44100 hertz from
prefetch) and the AudioContext created on the tap runs at a different sample rate (for
example 48000 hertz), THE SYSTEM SHALL reuse the pre-tap raw render by creating the
AudioBuffer at the render's own sample rate (letting Web Audio resample on playback) rather
than discarding it and rendering a second time, while keeping the final-buffer cache key
keyed on the card fields and the context sample rate.

14.11. WHEN a pre-tap render started by prefetch is still in flight and the visitor taps
play for the same song before it finishes, THE SYSTEM SHALL await that in-flight prefetch and
reuse its result rather than posting a second render to the worker, so that only one worker
render is performed per song. THE SYSTEM SHALL track the in-flight prefetch promise per song
content key, and prepare() for the same content key SHALL await it (building the AudioBuffer
from its result at the render's own sample rate) instead of starting another render.


### R15. Correct visual and form defects from outside review

**User story:** As a sender, a recipient, or a judge, I want the buttons, the printed card,
the form errors, the link routing, and the responsive layout to behave correctly, so that
nothing is unreadable, overlapping, duplicated, or stuck.

Acceptance criteria:

15.1. THE SYSTEM SHALL render the judges-page primary-action links (the "open and play
this card" button links inside the judges content) with ivory text on a navy background,
and ivory text on burgundy on hover, at a contrast ratio of at least 4.5 to 1, with the
button text colour set by a rule whose selector specificity is at least that of the
`.judges a` link rule. THE SYSTEM SHALL present the primary Michael Smith demo link as a
large, clearly readable button rather than the smallest text in its block.

15.2. THE SYSTEM SHALL keep every resolvable text-on-background colour pair in the
stylesheet, including the judges button pair, at a WCAG AA contrast ratio of at least 4.5
to 1.

15.3. THE SYSTEM SHALL lay out the printed and previewed card so that the sender line, the
wax seal, the scan code with its quiet zone, and the melody strip each stay clear of every
corner flourish by at least one millimetre, computing the flourish extent from the real
path geometry with its transform and scale applied, and SHALL draw the melody strip on the
ivory paper rather than a white patch. This SHALL hold for the demo card and for a card
with a maximum-length name and sender.

15.4. WHEN a field value is too long or invalid, THE SYSTEM SHALL show the problem once:
directly under the field that has the problem, through a single role=alert region, with the
offending field marked aria-invalid="true" and associated by aria-describedby, and the card
preview SHALL show a neutral line that does not repeat the error. The exact field wording
SHALL remain unchanged. THE SYSTEM SHALL give an input marked aria-invalid="true" a visible
style (a clear border in a palette colour at WCAG AA contrast, not colour alone, shown with
the existing error text), so the highlighted field is visibly distinct.

15.5. IF a card hash begins with a version marker other than the supported version, or is
otherwise a malformed card hash, THEN THE SYSTEM SHALL show the damaged-card screen rather
than the card maker.

15.6. WHILE a song is playing, THE SYSTEM SHALL hide the "Tap to play" control and show
only Stop; WHEN the song ends, THE SYSTEM SHALL show "Play again" and SHALL NOT show "Tap
to play".

15.7. THE SYSTEM SHALL show the "Link copied." confirmation in the ordinary text colour,
not the error colour.

15.8. WHEN the visitor follows "Make your own card" from the player, THE SYSTEM SHALL land
at the top of the maker with keyboard focus on the name field.

15.9. WHEN the visitor presses Enter in the message box, THE SYSTEM SHALL prevent a line
break from being inserted.

15.10. THE SYSTEM SHALL keep the field counter and the limit check in agreement, so a value
the counter shows as within the limit is never then rejected for length, or SHALL state the
real budget reason in plain words.

15.11. THE SYSTEM SHALL give the hero text at least 16 pixels of padding inside the gold
frame on narrow screens, and SHALL place the "Your card" preview before the Print action on
narrow screens. The preview SHALL sit inside the maker form after the name, message, sender
and full-greeting fields but before the Print and Copy actions, so on narrow screens the form
comes first (the name input stays near the top) while the preview still precedes the Print
action. On wide screens the preview SHALL occupy the sticky right column of the two-column
maker layout.

15.12. THE SYSTEM SHALL wrap the judges properties table in a container that scrolls
horizontally on its own, so a narrow viewport does not force sideways scrolling of the whole
page.

15.13. THE SYSTEM SHALL set each judges-page image width and height attribute to the real
pixel dimensions of the image file.

15.14. THE SYSTEM SHALL provide, in index.html, a noscript message in plain words that
explains the card needs JavaScript and links the same-origin demo arrangement and the
judges page.

15.15. THE SYSTEM SHALL hide the "Five parts, one song" diagram block on the player screen
while keeping it in How it works and on the judges page.

15.16. THE SYSTEM SHALL use "no backend" rather than "no server" in public copy, because a
printed card still needs the host to serve the page.

15.17. THE SYSTEM SHALL lay out the maker screen on narrow viewports (for example at or
below 600 pixels wide, covering 375x667, 390x844, and 360x800) so that the top of the name
input falls within the first screen, at less than the viewport height minus 80 pixels,
without the hero music box pushing it below the fold. On narrow screens THE SYSTEM SHALL make
the hero music box much smaller or move it after the form and tighten the hero spacing. The
narrow-screen stylesheet rule SHALL shrink or reorder the hero art below the form rather than
leave it at its desktop size above the form. Nothing SHALL overlap, there SHALL be no sideways
scroll at 320 pixels, and the Versailles look on desktop SHALL stay unchanged.

### R16. Run the tests in continuous integration and keep the generators inside the valid domain

**User story:** As the author and a judge, I want continuous integration to actually run
every test and fail when a test fails, and I want the property-test generators to produce
only cards the product accepts, so that a green run is real evidence and a fresh seed never
produces a false failure.

Acceptance criteria:

16.1. THE SYSTEM SHALL run continuous integration on Node 22 LTS.

16.2. WHEN continuous integration runs, THE SYSTEM SHALL execute every test file under
`tests/` by passing the files explicitly rather than relying on a quoted glob the Node test
runner might not expand.

16.3. WHEN any test fails, THE SYSTEM SHALL fail the continuous-integration job, including
when a test fails inside a command whose output is piped (the pipeline SHALL use
`set -o pipefail` or an equivalent so a failing test is not hidden by a later `tee`).

16.4. IF no test files are found or the run reports zero tests (pass plus fail equal to
zero), THEN THE SYSTEM SHALL fail the continuous-integration job rather than report success.

16.5. THE SYSTEM SHALL keep the `npm test` script runnable on Node 20 and later, without
depending on a quoted `**` glob that only the Node 21-and-later test runner expands.

16.6. THE SYSTEM SHALL build every generated "valid card" so that `validateCard` accepts it:
the name SHALL contain at least one non-space character and SHALL stay within the name
length and character limits, and the message and sender SHALL stay within their length and
character limits, so that the P4 and P5 property assertions on validity hold for any seed.

16.7. THE SYSTEM SHALL keep a fresh property-test seed per continuous-integration run while
the property tests pass for every seed.

### R17. Keep the sample arrangements and every stated duration true to the current build

**User story:** As a judge who hears a sample arrangement and reads a stated length, I want
the audio files and the written durations to match the song the current arranger produces,
so that nothing I hear or read is from an older render.

Acceptance criteria:

17.1. THE SYSTEM SHALL render the sample MP3 files under `media/` from the current arranger
and the current synthesized voices (`src/arrange.js` and `src/instruments.js`), through the
offline renderer (`scripts/render-song.mjs`), so a sample file is never an older render.

17.2. THE SYSTEM SHALL write a machine-readable durations manifest (`media/durations.json`)
recording each sample's rendered song duration in seconds, produced by the same renderer
that writes the MP3 files.

17.3. THE SYSTEM SHALL keep each sample MP3's duration within 0.5 seconds of the duration
the current arranger produces for that sample card (the song length plus the renderer's
fixed release tail).

17.4. THE SYSTEM SHALL state every "about N seconds" duration claim in public copy
(`README.md`, `judges.html`, and `docs/devpost-draft.md`) as the current demo arrangement's
rendered duration rounded to the nearest second.

17.5. WHEN the sample MP3 files are rendered, THE SYSTEM SHALL strip all audio-file metadata
and set no personal metadata other than, at most, an artist tag reading "John Khan", and
SHALL keep the files small.

### R18. Clean small fixes from an outside review of the live build

**User story:** As a judge, a screen-reader user, and the author, I want the page to leave no
stray hidden elements, to announce the revealed message once, to keep the music-box drum full
as its pins sweep, to clear a stale copy status, to keep a short emoji name clear of the card
label, and to keep the Kiro session table honest, so the build stays tidy and accessible.

Acceptance criteria:

18.1. WHEN the printed card is built, THE SYSTEM SHALL reuse a single hidden measuring SVG in
the document rather than leaving one behind after each build, so the document body never holds
more than one measuring SVG however many times a card is built.

18.2. THE SYSTEM SHALL NOT place `aria-live` on the visual letter-by-letter reveal element, and
SHALL announce the complete revealed message exactly once per playback through a separate
visually hidden live region, without changing the visual letter-by-letter reveal.

18.3. THE SYSTEM SHALL draw the hero music-box drum with enough pin columns that the sideways
pin sweep loops seamlessly with the drum full the whole time: the column spacing SHALL equal
the sweep distance in the stylesheet, and no pin column SHALL pop in or leave the drum empty at
the loop boundary. THE SYSTEM SHALL leave no keyhole disc or stem element on the body under the
drum.

18.4. WHEN the clipboard copy fallback field is hidden again (after an edit to the card fields
or after a successful copy), THE SYSTEM SHALL clear the copy-status text so a stale
"Copy this link:" status does not remain.

18.5. WHEN a recipient name contains one or more emoji, THE SYSTEM SHALL start the name at a
font size no larger than 13 millimetres and chosen so that the emoji glyph box (1.2 em above
the name baseline) stays at least 2 millimetres below the "An invitation for" label's baseline,
and SHALL then continue the measured shrink loop as before.

18.6. THE SYSTEM SHALL record the real Kiro session identifiers in the session tables in
`KIRO.md` and `judges.html`, replacing any placeholder that says an identifier was recorded
afterwards when the real identifier is known.

### R19. A second review pass: seamless pins, a safe copy race, an honest count, one tagline, and honest records

**User story:** As a judge, a sender, and the author, I want the music-box drum to stay full
through the whole loop, the copy control to ignore a result the sender has moved past, the name
count to agree with the real limit, a single tagline at the top of the maker, and the Kiro
session records to be honest and complete, so the live build is tidy, correct, and truthful.

Acceptance criteria:

19.1. THE SYSTEM SHALL draw the hero music-box drum so the pin pattern repeats over the full
sweep period. The pin stagger repeats every two columns, so the pin-sweep keyframe SHALL move
the full two-column period and the drum SHALL carry enough columns that it stays full for the
whole sweep. At the end of one sweep step every pin SHALL sit exactly where a pin sat at the
start, so the loop boundary matches frame for frame.

19.2. WHEN a copy of the card link is requested and the sender edits the greeting or requests
another copy before the first result resolves, THE SYSTEM SHALL ignore the stale result: a
resolved or rejected copy SHALL update the copy status and the fallback field only while it is
still the current copy request. Every new copy and every edit SHALL invalidate any earlier copy
request and clear any pending copy-status timer, so an older success timer cannot clear a newer
status and a stale result cannot show a stale status or fallback link. The "Copy this link:"
status SHALL be visible exactly when the fallback field is visible.

19.3. THE SYSTEM SHALL count the name, message, and sender in the same unit that the limit and
`validateCard` count, namely Unicode code points. THE SYSTEM SHALL never display a count greater
than the field limit; WHEN a field exceeds its limit, THE SYSTEM SHALL show the field error
rather than an impossible count. The input's maximum length SHALL be consistent with the
code-point limit that `validateCard` enforces.

19.4. THE SYSTEM SHALL show the product tagline "Every name has a tune." exactly once as visible
text at the top of the maker, outside any card artwork. The card artwork keeps its own tagline.

19.5. THE SYSTEM SHALL record every Kiro session with its real identifier once the identifier is
known, in the `KIRO.md` session table and the `evidence/development-log.md` entry, and SHALL
keep the `judges.html` session narrative covering the review sessions consistent with `KIRO.md`.

19.6. THE SYSTEM SHALL label the property seeds quoted on the judges page as the seeds from the
saved local test run in `evidence/test-results.txt`, and SHALL state that continuous integration
uses a fresh seed per run (from the run number) and link the workflow runs page rather than
quote a stale CI seed. The quoted seeds SHALL match the regenerated `evidence/test-results.txt`
exactly.

### R20. A final software pass: no native truncation of fields, and a copy fallback that stays

**User story:** As a sender, I want to type or paste any name, message, or sender up to the real
code-point limit without the browser silently cutting my text or counting an emoji wrongly, and I
want the on-screen link that appears when the clipboard is blocked to stay visible while I print
or play the card, so I can still copy the link by hand.

Acceptance criteria:

20.1. THE SYSTEM SHALL NOT place a native `maxlength` attribute on the name, message, or sender
input, because `maxlength` counts UTF-16 code units rather than Unicode code points and so would
truncate an emoji name or sender below the real code-point limit and silently cut a pasted
message. The code-point limit SHALL be enforced only by `validateCard` and the field error, so
the browser never truncates typing or pasting.

20.2. WHILE a field is over its code-point limit, THE SYSTEM SHALL keep the field count at or
below the limit (through `countLabel`), show the field error with the real count and limit (for
example "The name is 28 characters. The limit is 24."), mark the field `aria-invalid="true"`, and
keep Print and Copy disabled. This SHALL hold for text pasted whole as well as typed, and the
error SHALL appear after a paste on the input event without another keystroke.

20.3. THE SYSTEM SHALL keep the clipboard copy fallback and its "Copy this link:" status visible
after a blocked copy until one of these happens: a later copy succeeds, the card fields are
edited (which makes the link stale, so hiding it then is correct), or the visitor leaves the
maker. A control that does not change the card (Print your card, Hear your full greeting, or any
other non-editing control) SHALL NOT hide the fallback or clear its status. Only an edit to the
name, message, or sender SHALL invalidate a pending copy and hide the fallback.
