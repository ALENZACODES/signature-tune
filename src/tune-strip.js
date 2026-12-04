// tune-strip.js
//
// Draws the compact SVG melody strip for a name's signature tune. It builds SVG
// with DOM methods only, never from strings, so no user-controlled text is ever
// interpreted as markup. Pitches are placed as blue notes on fine blue staff
// lines; higher pitches sit higher, and longer notes are drawn a little wider.

import { encode, PITCHES, DURATIONS } from './cipher.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Palette (Ink Blue on white).
const INK_BLUE = '#011F5B';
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
 * @param {number} [options.noteRadius] base note radius in pixels
 * @returns {SVGElement}
 */
export function buildTuneStrip(name, options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('buildTuneStrip requires a DOM document');
  }
  const height = options.height || 56;
  const noteSpacing = options.noteSpacing || 18;
  const baseRadius = options.noteRadius || 3;
  const padX = options.padX || 12;
  const padY = options.padY || 10;

  const events = encode(name);
  const width = padX * 2 + Math.max(1, events.length) * noteSpacing;

  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('role', 'img');
  // A plain text label describing the strip for assistive technology.
  const title = doc.createElementNS(SVG_NS, 'title');
  title.appendChild(doc.createTextNode('Melody strip'));
  svg.appendChild(title);

  // White surface so the strip prints without background graphics.
  const background = doc.createElementNS(SVG_NS, 'rect');
  background.setAttribute('x', '0');
  background.setAttribute('y', '0');
  background.setAttribute('width', String(width));
  background.setAttribute('height', String(height));
  background.setAttribute('fill', WHITE);
  svg.appendChild(background);

  // Three fine blue staff lines.
  const topY = padY;
  const bottomY = height - padY;
  for (let i = 0; i < 3; i++) {
    const y = topY + ((bottomY - topY) * i) / 2;
    const line = doc.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(padX));
    line.setAttribute('y1', String(y));
    line.setAttribute('x2', String(width - padX));
    line.setAttribute('y2', String(y));
    line.setAttribute('stroke', INK_BLUE);
    line.setAttribute('stroke-width', '0.5');
    line.setAttribute('stroke-opacity', '0.4');
    svg.appendChild(line);
  }

  const pitchSpan = PITCH_MAX - PITCH_MIN || 1;
  const durationSpan = DURATION_MAX - DURATION_MIN || 1;

  events.forEach((event, index) => {
    const cx = padX + noteSpacing * index + noteSpacing / 2;
    // Higher pitch sits higher on the strip.
    const pitchFraction = (event.pitch - PITCH_MIN) / pitchSpan;
    const cy = bottomY - pitchFraction * (bottomY - topY);
    // Longer notes are a touch wider.
    const durationFraction = (event.duration - DURATION_MIN) / durationSpan;
    const rx = baseRadius + durationFraction * (baseRadius * 0.8);
    const ry = baseRadius;

    const note = doc.createElementNS(SVG_NS, 'ellipse');
    note.setAttribute('cx', String(cx));
    note.setAttribute('cy', String(cy));
    note.setAttribute('rx', String(rx));
    note.setAttribute('ry', String(ry));
    note.setAttribute('fill', INK_BLUE);
    svg.appendChild(note);
  });

  return svg;
}
