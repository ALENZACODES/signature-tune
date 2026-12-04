# Requirements analysis

## How this was done

Kiro's IDE has an "Analyze Requirements" button in the spec workflow. This project is
being built in Kiro CLI, where that button is not available. This analysis is the honest
equivalent, done by hand in Kiro CLI, not by the IDE button: a pass over
`requirements.md` for ambiguity, conflicts, and untestable acceptance criteria, followed by
edits to the requirements. The findings and the resulting changes are recorded below so
the review is auditable.

## Method

Each acceptance criterion was checked against three questions:

1. Ambiguity: could two readers reasonably build different things from this wording?
2. Conflict: does it contradict another criterion, the steering files, or the design?
3. Testability: is there a concrete, observable check that passes or fails?

The source brief states its acceptance criteria in prose. The main work was to make them
numbered, to make hidden assumptions explicit, and to give each one a testable form.

## Findings and changes

### F1. Name length had no stated minimum (ambiguity, testability)

The brief said a name of up to 24 code points. "Up to 24" does not state the lower bound,
and a separate rule rejects blank names. Resolved by stating R3.1 as "1 to 24 Unicode code
points" and keeping the blank-name rejection in R3.4. The lower bound is now explicit and
testable.

### F2. "Valid name" was used before it was defined (ambiguity)

R1 referred to a "nonblank valid name" before the validation rules appeared in R3. Left
the term in R1.1 for the user-facing behaviour, but made R3.4 the single definition of
rejection (blank after trim, malformed Unicode, line breaks, unsupported control
characters) so there is one authority for validity. Added R1.7 so R1 explicitly defers to
that definition by refusing to present a blank or invalid name as playable or printable.

### F3. Code points versus UTF-16 units was implicit (ambiguity, testability)

Length limits and character counts could be read as UTF-16 code units, which would miscount
emoji and other astral characters. Made every count in R3.1, R3.2, R3.3, and R3.6 say
"Unicode code points" so a test can assert the count directly. This matches the design,
which counts code points.

### F4. "Preserve text exactly" versus "trim to check blank" looked contradictory (conflict)

One rule says preserve text exactly without trimming; another uses trimming. These are not
actually in conflict once scoped. R3.5 now states trimming is used only to decide whether
the name is blank, and that stored and serialized text is never trimmed. The two rules now
read as one consistent policy.

### F5. Capacity limit stated two different ceilings (potential conflict)

The message limit is 80 code points, and the complete URL limit is 400 ASCII bytes. A long
multi-byte message can hit 400 bytes before 80 code points. Rather than treat this as a
conflict, R3.7 now says the capacity warning is shown instead of truncating, and R4.3 sets
the 400-byte URL budget as the hard gate before a scan code is rendered. Both limits apply;
whichever binds first triggers the warning. This is testable at the boundary.

### F6. "All other supported Unicode" did not define supported (ambiguity, testability)

R2.4 and R1.4 spoke of other writing systems without a crisp boundary. The boundary that
can be tested is: well-formed Unicode (no unpaired surrogates), excluding line breaks and
unsupported control characters, which are rejected by R3.4. Encoding then maps every
accepted code point deterministically into the 30 slots. Reworded R1.4 and R2.4 to say
"every supported Unicode code point" and anchored "supported" to the R3.4 rejection rules.

### F7. Reversibility scope could be overread (ambiguity, honesty)

A reader could assume any input round-trips through notes. The brief is explicit that only
A to Z round-trips. R2.3 now limits exact recovery to A to Z canonical uppercase, and R2.6
states that a received message is only ever reconstructed from the card link, never from
fallback notes. This also keeps the copy honest.

### F8. "Friendly error state" was not observable (testability)

R7.1 said show a friendly error state. Made it concrete: show the damaged-card screen with
the approved heading and explanation, a route back to the maker (R7.4), and no raw
exceptions, stack traces, or decoded payloads (R7.5). These are observable in a test or a
review.

### F9. iPhone audio behaviour mixed a method with a guarantee (ambiguity, testability)

The brief named `navigator.audioSession.type = "playback"` as both a requirement and a
caveat. R8.6 now states the testable behaviour: feature-detect and attempt the assignment,
handle failure safely. R8.7 covers the fallback: if audio is unavailable, the reveal
continues silently. The device-dependent outcome is left to manual testing, which the
testing strategy already calls for.

### F10. "Report only actual test results" needed an anchor (testability, honesty)

R9.6 could be read as a style note. Tied it to the copy steering rule against inventing
test counts, and to the tasks that record actual seeds, case counts, and pass or fail
results. A reviewer can check the judges page and README against the recorded run.

### F11. Deployment independence restated twice (minor redundancy)

Domain stability appeared in both R4.6 and R10.5. Kept both on purpose: R4.6 frames it as a
link-encoding guarantee for senders, R10.5 as a deployment property. They say the same
thing from two viewpoints and do not conflict. Noted here so the duplication is deliberate,
not an oversight.

## Untestable or manual-only criteria

A few criteria cannot be covered by the automated suite and are assigned to manual testing
in `tasks.md` and the testing strategy:

- Real audio output and print layout (R5.6, R5.7, R6.3).
- Physical scanning of a printed card (R5.1, R5.5): a matrix passing its capacity test is
  not a substitute for scanning paper.
- iPhone silent-mode playback (R8.6).
- Reduced-motion rendering and 320px layout review (R8.3, R8.4), which are checked by
  review rather than by the Node suite.

These are flagged rather than dropped, so the gap between automated and manual coverage is
explicit.

## Result

After these changes, every acceptance criterion in `requirements.md` is numbered, has a
single clear meaning, does not contradict another criterion or the steering files, and
either has a concrete automated check or is listed above as manual. The requirements are
ready to drive the design and tasks.
