// card.js
//
// Draws the finished greeting card as a single SVG with explicit fills and
// strokes, so it prints without the browser's background-graphics setting.
// Built with DOM methods only; user text is set with textContent, never parsed
// as markup. The personal message is never drawn on the card: the paper carries
// only the name, the tune strip, the scan code, the instruction, and the
// optional sender, joined by a dashed red seam.

import { buildTuneStrip } from './tune-strip.js';
import { scanCodeSvg } from './scan-code.js';
import { buildLink } from './codec.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const INK_BLUE = '#011F5B';
const SEAM_RED = '#990000';
const WHITE = '#FFFFFF';

// Card geometry in SVG user units (1 unit = 1 mm): 150 mm by 100 mm landscape.
const CARD_W = 150;
const CARD_H = 100;

function el(doc, name, attrs) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function text(doc, content, attrs) {
  const node = el(doc, 'text', attrs);
  node.appendChild(doc.createTextNode(content));
  return node;
}

/**
 * Build the finished card SVG for a validated card.
 *
 * @param {{name: string, message: string, sender: string}} card
 * @param {object} [options]
 * @param {Document} [options.document] DOM document (defaults to global document)
 * @returns {{ok: true, svg: SVGElement} | {ok: false}} ok:false when the scan code will not fit
 */
export function buildCard(card, options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('buildCard requires a DOM document');
  }

  const link = buildLink(card);
  const scan = scanCodeSvg(link, { document: doc, moduleSize: 1, darkColor: INK_BLUE, lightColor: WHITE });
  if (!scan.ok) {
    return { ok: false };
  }

  const svg = el(doc, 'svg', {
    xmlns: SVG_NS,
    viewBox: `0 0 ${CARD_W} ${CARD_H}`,
    width: `${CARD_W}mm`,
    height: `${CARD_H}mm`,
    role: 'img'
  });
  const title = el(doc, 'title', {});
  title.appendChild(doc.createTextNode('Signature Tune card'));
  svg.appendChild(title);

  // White paper surface (explicit fill, not a CSS background).
  svg.appendChild(el(doc, 'rect', { x: 0, y: 0, width: CARD_W, height: CARD_H, fill: WHITE }));

  // Fine blue border frame.
  svg.appendChild(el(doc, 'rect', {
    x: 3, y: 3, width: CARD_W - 6, height: CARD_H - 6,
    fill: 'none', stroke: INK_BLUE, 'stroke-width': 0.4
  }));

  // Wordmark (serif) top-left.
  svg.appendChild(text(doc, 'Signature Tune', {
    x: 10, y: 15,
    'font-family': 'Georgia, "Times New Roman", serif',
    'font-size': 7, fill: INK_BLUE
  }));
  svg.appendChild(text(doc, 'Every name has a tune.', {
    x: 10, y: 21,
    'font-family': 'Georgia, "Times New Roman", serif',
    'font-size': 3.4, fill: INK_BLUE, 'fill-opacity': 0.75
  }));

  // Dashed red seam under the wordmark (the Frankenstein stitch).
  svg.appendChild(el(doc, 'line', {
    x1: 10, y1: 26, x2: CARD_W - 55, y2: 26,
    stroke: SEAM_RED, 'stroke-width': 0.6, 'stroke-dasharray': '2 2'
  }));

  // Recipient name (serif display). Scale font down for longer names so it fits.
  const nameLen = [...card.name].length;
  const nameFontSize = nameLen <= 10 ? 14 : nameLen <= 16 ? 10 : 7.5;
  svg.appendChild(text(doc, card.name, {
    x: 10, y: 44,
    'font-family': 'Georgia, "Times New Roman", serif',
    'font-size': nameFontSize, fill: INK_BLUE
  }));

  // Melody strip under the name, scaled to fit the left area before the seam.
  const strip = buildTuneStrip(card.name, {
    document: doc, height: 14, noteSpacing: 6, noteRadius: 1.1, padX: 2, padY: 2, laneHeight: 10
  });
  // Available width from x=10 to a little before the vertical seam.
  const stripMaxWidth = (CARD_W - 52) - 10 - 4;
  const stripNativeWidth = Number(strip.getAttribute('width')) || stripMaxWidth;
  const stripScale = stripNativeWidth > stripMaxWidth ? stripMaxWidth / stripNativeWidth : 1;
  // Wrap the strip in a positioned, scaled group.
  const stripGroup = el(doc, 'g', { transform: `translate(10, 50) scale(${stripScale})` });
  stripGroup.appendChild(strip);
  svg.appendChild(stripGroup);

  // Optional sender line (bottom-left).
  if (card.sender && card.sender.length > 0) {
    svg.appendChild(text(doc, 'From ' + card.sender, {
      x: 10, y: 90,
      'font-family': 'Helvetica, Arial, sans-serif',
      'font-size': 4.5, fill: INK_BLUE
    }));
  }

  // Vertical dashed red seam separating the message area from the scan code.
  svg.appendChild(el(doc, 'line', {
    x1: CARD_W - 52, y1: 10, x2: CARD_W - 52, y2: CARD_H - 10,
    stroke: SEAM_RED, 'stroke-width': 0.6, 'stroke-dasharray': '2 2'
  }));

  // Scan code block on the right, on a solid white surface with its quiet zone
  // intact. The scan SVG's own viewBox is in module units; place and size it.
  const scanSize = 40; // mm, roughly 40 mm square (within a 60 mm budget)
  const scanX = CARD_W - 46;
  const scanY = 24;
  const scanGroup = el(doc, 'g', { transform: `translate(${scanX}, ${scanY})` });
  // Resize the scan SVG to the intended physical size.
  scan.svg.setAttribute('width', String(scanSize));
  scan.svg.setAttribute('height', String(scanSize));
  scanGroup.appendChild(scan.svg);
  svg.appendChild(scanGroup);

  // Scan instruction under the scan code.
  svg.appendChild(text(doc, 'Scan to play your song.', {
    x: scanX + scanSize / 2, y: scanY + scanSize + 6,
    'font-family': 'Helvetica, Arial, sans-serif',
    'font-size': 4, fill: INK_BLUE, 'text-anchor': 'middle'
  }));

  return { ok: true, svg };
}
