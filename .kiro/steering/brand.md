---
inclusion: always
---

# Signature Tune brand standards

## Identity

Product name: Signature Tune

Tagline: Every name has a tune.

Author: John Khan

Location: Toronto, Ontario

The product should feel like a royal invitation from a French palace with a small
gilded music box inside it. Think Versailles: gilt frames, ivory paper, candlelight,
a hall of mirrors, and a wax-sealed card you open by hand.

## Overall look

The look is a royal French invitation and a jewelled music box. Warm ivory and cream
paper, gilded gold ornament, a fine rococo frame around the card, an elegant serif
display face, and a wax seal. Deep navy ink for text and burgundy for accents and
emphasis. Soft palace pastels (rose, powder blue, sage) appear only as quiet decorative
washes, never as text colours.

It must look nothing like an arcade or coin-op game. No pixel fonts. No neon. No dark
screens. No glow, no scanlines, no retro game styling. If a choice makes the page feel
like a gilded invitation and a music box in a palace hall, it is right. If it makes the
page feel like an arcade cabinet, it is wrong.

## Colour palette

Use only the following authored interface colours and their rgba tints and gradients:

- Ivory (page background): #FBF6EC
- White (card surface, scan-code light): #FFFFFF
- Navy ink (body text, headings, scan-code modules, primary buttons): #1A2238
- Muted navy (secondary text): #4A5270
- Gold text and fine rules (on light surfaces): #8A6D1D
- Bright gilt (ornament fills and gradients only, never text): #C9A227
- Deep gilt (ornament shading only): #B08D33
- Burgundy (accents, emphasis, validation errors, wax seal): #6E1423
- Soft rose (decorative wash only): #E8C8C8
- Powder blue (decorative wash only): #C9D8E4
- Sage (decorative wash only): #BFC9A8

Refer to these colours by these names: Ivory, White, Navy, Muted navy, Gold, Gilt,
Burgundy, Rose, Powder blue, Sage.

Gradients between gilt tones (#C9A227, #B08D33, #8A6D1D) are allowed for the gold
ornament so it reads as metal. Opacity and rgba tints of any approved colour are
permitted. Do not introduce colours outside this list. Do not add a dark mode.

Text colours must meet WCAG AA contrast on their background. Navy on ivory, navy on
white, navy on any pastel wash, burgundy on ivory, and ivory on navy or burgundy all
clear AA. The bright gilt tones are for ornament only and must never be used as text
on a light surface; use Gold (#8A6D1D) when gold-coloured text is needed.

## Typography

Use a self-hosted serif display face for the wordmark, headings, large card names, the
tagline, the message reveal, and the sender line. The face is Cormorant Garamond,
licensed under the SIL Open Font Licence and vendored under fonts/ as small WOFF2
subsets with the OFL text kept beside them. No font is ever loaded over the network.

Use a clean locally available system sans-serif for form controls, counts, instructions,
and general interface text.

Use a minimum 16-pixel body text size. The body base is larger for readability.

Avoid tiny labels, excessive uppercase text, decorative typefaces that reduce
readability, and any pixel or bitmap game typeface.

## Visual language

Draw inspiration from royal invitations, gilt picture frames, music boxes, candlelit
palace halls, and wax-sealed stationery.

Use generous space, fine gold rules, and restrained rococo corner ornaments. Keep the
ornament original: author it yourself as SVG or draw it in code. Never download
copyrighted artwork, icon sets, or paid fonts.

The interface should feel warm, elegant, and uncluttered. Rich, not busy.

Do not use institutional names, crests, academic imagery, or unrelated brand marks.

Do not introduce horror imagery or an arcade aesthetic.

## Frankenstein visual treatment

Represent the five application mechanisms as individual components joined together. In
this palace look the join is a gilded thread or ribbon rather than a surgical stitch, but
it carries the same meaning: five separate parts sewn into one working object.

Use this treatment on the judges page and selectively on printed cards.

## Motion

Micro-animations are tasteful and subtle: a gentle candlelit shimmer in the hall-of-
mirrors background, a slow turning music-box cylinder, and the comb teeth plucking as the
song plays. As the song plays, the current word is highlighted on a scrolling staff or on
the cylinder.

Every animation must respect prefers-reduced-motion: under reduced motion nothing moves,
and the same information is shown in a static form.

## Printed cards

Render the finished card in SVG with explicit fills and strokes.

The printed card is a royal invitation: a rococo gold frame, the name in the serif
display face, a wax seal, and the scan code. The personal message is never printed on the
card; the paper stays sealed until the card is opened on screen.

Keep the scan code on an uninterrupted white surface. Never place ornament, text,
illustration, wax seal, or logo inside its quiet zone.

Use dark navy scan-code modules and preserve sharp module boundaries.

The card must remain legible when printed without background graphics enabled, so all
colour on the card comes from explicit SVG fills, not CSS backgrounds.

## Accessibility

Maintain clear text contrast at WCAG AA or better.

Provide visible keyboard focus indicators. Keep a full keyboard-only path.

Use comfortably sized touch targets.

Never rely on colour alone to communicate status.

Respect reduced-motion preferences.

The complete message must remain readable without sound.

## Brand acceptance

Before completing a visual task, verify the approved palette, text legibility and WCAG AA
contrast, mobile layout at 390x844, desktop layout at 1440x900, print layout (one page,
card only), and project identity. Confirm the page reads as a royal French invitation and
a gilded music box, not as an arcade or coin-op game.

Do not add visual complexity that interferes with making, printing, or playing a card.
