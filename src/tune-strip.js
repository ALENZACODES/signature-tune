// tune-strip.js
//
// Draws the SVG melody strip for a name's signature tune, styled like a music
// box comb or a gilded stave: five fine gold lines, each note a rounded bead
// whose length shows its duration, and the revealed letter shown under its
// note. The strip is built with DOM methods only, never from strings, so no
// user text is ever interpreted as markup. It is deterministic: the same name
// always draws the same strip. During playback, the current note can be lit in
// burgundy through the returned highlight handle.

import { encode, PITCHES, DURATIONS, decodeSlot } from './cipher.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Versailles palette: navy ink, gold rules, burgundy highlight, on white.
const NAVY = '#1A2238';
const GOLD = '#8A6D1D';
const BURGUNDY = '#6E1423';
const WHITE = '#FFFFFF';

const PITCH_MIN = Math.min(...PITCHES);
const PITCH_MAX = Math.max(...PITCHES);
const DURATION_MIN = Math.min(...DURATIONS);
const DURATION_MAX = Math.max(...DURATIONS);

/**
 * Build the SVG melody strip element for a name.
 *
 * @param {string} name the recipient name (its tune is drawn, not its text)
 * @param {object} [options]
 * @param {Document} [options.document] DOM document (defaults to global document)
 * @param {number} [options.height] strip height in pixels
 * @param {number} [options.noteSpacing] horizontal spacing between notes
 * @param {number} [options.noteRadius] base bead height in pixels
 * @param {boolean} [options.showLetters] draw the revealed letter under each note
 * @returns {SVGElement & {highlight?: (index: number) => void}}
 */
export function buildTuneStrip(name, options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('buildTuneStrip requires a DOM document');
  }
  const showLetters = options.showLetters === true;
  const noteSpacing = options.noteSpacing || 22;
  const baseRadius = options.noteRadius || 3.2;
  const padX = options.padX || 14;
  const laneTop = options.padY || 12;
  const laneHeight = options.laneHeight || 56;
  const letterRow = showLetters ? 22 : 0;
  const laneBottom = laneTop + laneHeight;
  const height = options.height || (laneBottom + 12 + letterRow);

  const events = encode(name);
  const width = padX * 2 + Math.max(1, events.length) * noteSpacing;

  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('role', 'img');
  const title = doc.createElementNS(SVG_NS, 'title');
  title.appendChild(doc.createTextNode('Melody strip'));
  svg.appendChild(title);

  // Surface so the strip prints without background graphics. On the card this
  // is the ivory paper colour; on screen (the default) it is white.
  const background = doc.createElementNS(SVG_NS, 'rect');
  background.setAttribute('x', '0');
  background.setAttribute('y', '0');
  background.setAttribute('width', String(width));
  background.setAttribute('height', String(height));
  background.setAttribute('fill', options.background || WHITE);
  svg.appendChild(background);

  // Five fine blue lines, like the teeth of a music box comb.
  for (let i = 0; i < 5; i++) {
    const y = laneTop + (laneHeight * i) / 4;
    const line = doc.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(padX));
    line.setAttribute('y1', String(y));
    line.setAttribute('x2', String(width - padX));
    line.setAttribute('y2', String(y));
    line.setAttribute('stroke', GOLD);
    line.setAttribute('stroke-width', '0.75');
    line.setAttribute('stroke-opacity', '0.55');
    svg.appendChild(line);
  }

  const pitchSpan = PITCH_MAX - PITCH_MIN || 1;
  const durationSpan = DURATION_MAX - DURATION_MIN || 1;
  const beadHeight = baseRadius * 2;

  const beads = [];

  events.forEach((event, index) => {
    const slotLeft = padX + noteSpacing * index;
    const pitchFraction = (event.pitch - PITCH_MIN) / pitchSpan;
    const cy = laneBottom - pitchFraction * laneHeight;
    // Longer notes are drawn as longer beads.
    const durationFraction = (event.duration - DURATION_MIN) / durationSpan;
    const beadLen = noteSpacing * 0.5 + durationFraction * noteSpacing * 0.42;
    const beadX = slotLeft + (noteSpacing - beadLen) / 2;

    const bead = doc.createElementNS(SVG_NS, 'rect');
    bead.setAttribute('x', String(beadX));
    bead.setAttribute('y', String(cy - baseRadius));
    bead.setAttribute('width', String(beadLen));
    bead.setAttribute('height', String(beadHeight));
    bead.setAttribute('rx', String(baseRadius));
    bead.setAttribute('ry', String(baseRadius));
    bead.setAttribute('fill', NAVY);
    bead.setAttribute('class', 'note-bead');
    svg.appendChild(bead);
    beads.push(bead);

    if (showLetters) {
      // Show the decoded A to Z letter under the note, or a small dot for
      // notes that have no unique letter (spaces, punctuation, other scripts).
      const letter = decodeSlot(event.slot);
      const label = doc.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', String(slotLeft + noteSpacing / 2));
      label.setAttribute('y', String(laneBottom + 20));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-family', 'Georgia, "Times New Roman", serif');
      label.setAttribute('font-size', '13');
      label.setAttribute('fill', NAVY);
      label.appendChild(doc.createTextNode(letter === null ? '.' : letter));
      if (letter === null) label.setAttribute('fill-opacity', '0.4');
      svg.appendChild(label);
    }
  });

  // Highlight handle: light one note in Seam Red, reset the rest to Ink Blue.
  svg.highlight = (index) => {
    beads.forEach((bead, i) => {
      bead.setAttribute('fill', i === index ? BURGUNDY : NAVY);
    });
  };
  svg.clearHighlight = () => {
    beads.forEach((bead) => bead.setAttribute('fill', NAVY));
  };
  svg.highlightCount = () => beads.length;

  return svg;
}
