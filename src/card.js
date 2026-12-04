// card.js
//
// Draws the finished greeting card as a single SVG with explicit fills and
// strokes, so it prints without the browser's background-graphics setting.
// Built with DOM methods only; user text is set with textContent, never parsed
// as markup. The personal message is never drawn on the card: the paper carries
// only the name, the tune strip, the scan code, the instruction, the optional
// sender, a rococo gold frame, and a wax seal. The card is a royal invitation.

import { buildTuneStrip } from './tune-strip.js';
import { scanCodeSvg } from './scan-code.js';
import { buildLink } from './codec.js';
import { buildFrame, buildWaxSeal } from './ornament.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Versailles palette.
const NAVY = '#1A2238';
const MUTED_NAVY = '#4A5270';
const GOLD = '#8A6D1D';
const BURGUNDY = '#6E1423';
const IVORY = '#FBF6EC';
const WHITE = '#FFFFFF';

// Card geometry in SVG user units (1 unit = 1 mm): 150 mm by 100 mm landscape.
export const CARD_W = 150;
export const CARD_H = 100;

// Gilt frame inset and corner flourish scale. The flourishes are kept small so
// they hug the four corners and never cross into any text or the scan code.
const FRAME_INSET = 5;
const FLOURISH_SCALE = 0.14;

// The corner flourish, at FLOURISH_SCALE and FRAME_INSET, reaches at most this
// far in from each corner (measured from the flourish bounding boxes, with a
// small safety margin added). Text and the caption must stay clear of these
// square corner regions.
const FLOURISH_REACH = 12;

/**
 * Corner flourish keep-out regions on the card, as axis-aligned boxes. No text
 * anchor or caption box may fall inside any of these. Exported so a test can
 * assert the layout keeps text clear of the corner ornament.
 */
export const FLOURISH_REGIONS = [
  { x1: 0, y1: 0, x2: FLOURISH_REACH, y2: FLOURISH_REACH }, // top-left
  { x1: CARD_W - FLOURISH_REACH, y1: 0, x2: CARD_W, y2: FLOURISH_REACH }, // top-right
  { x1: CARD_W - FLOURISH_REACH, y1: CARD_H - FLOURISH_REACH, x2: CARD_W, y2: CARD_H }, // bottom-right
  { x1: 0, y1: CARD_H - FLOURISH_REACH, x2: FLOURISH_REACH, y2: CARD_H } // bottom-left
];

// Left text column start, kept clear of the left-corner flourishes.
const LEFT_X = 18;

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
 * @returns {{ok: true, svg: SVGElement, layout: object} | {ok: false}} ok:false when the scan code will not fit
 */
export function buildCard(card, options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('buildCard requires a DOM document');
  }

  const link = buildLink(card);
  const scan = scanCodeSvg(link, { document: doc, moduleSize: 1, darkColor: NAVY, lightColor: WHITE });
  if (!scan.ok) {
    return { ok: false };
  }

  // Collected text anchor points, so a test can confirm they sit in a safe box
  // clear of the corner flourish regions.
  const anchors = [];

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

  const defs = el(doc, 'defs', {});
  svg.appendChild(defs);

  // Ivory invitation surface (explicit fill, not a CSS background).
  svg.appendChild(el(doc, 'rect', { x: 0, y: 0, width: CARD_W, height: CARD_H, fill: IVORY }));

  // Rococo gilt frame around the whole card. Keep the corner flourishes small
  // so they hug the corners and never cross into any text or the scan code.
  svg.appendChild(buildFrame(doc, defs, {
    width: CARD_W, height: CARD_H, inset: FRAME_INSET, ornamentScale: FLOURISH_SCALE
  }));

  // Wordmark (serif) top-left, below the top-left flourish.
  anchors.push({ label: 'wordmark', x: LEFT_X, y: 22 });
  svg.appendChild(text(doc, 'Signature Tune', {
    x: LEFT_X, y: 22,
    'font-family': '"Cormorant Garamond", Georgia, "Times New Roman", serif',
    'font-size': 8, 'font-weight': 600, fill: NAVY
  }));
  anchors.push({ label: 'tagline', x: LEFT_X, y: 28 });
  svg.appendChild(text(doc, 'Every name has a tune.', {
    x: LEFT_X, y: 28,
    'font-family': '"Cormorant Garamond", Georgia, serif', 'font-style': 'italic',
    'font-size': 3.6, fill: MUTED_NAVY
  }));

  // Thin gold rule under the wordmark.
  svg.appendChild(el(doc, 'line', {
    x1: LEFT_X, y1: 32, x2: CARD_W - 54, y2: 32,
    stroke: GOLD, 'stroke-width': 0.5, 'stroke-opacity': 0.8
  }));

  // "An invitation for" label.
  anchors.push({ label: 'invitation-label', x: LEFT_X, y: 42 });
  svg.appendChild(text(doc, 'An invitation for', {
    x: LEFT_X, y: 42,
    'font-family': 'Helvetica, Arial, sans-serif',
    'font-size': 3.2, fill: MUTED_NAVY, 'letter-spacing': 0.3
  }));

  // Recipient name (serif display). Scale font down for longer names so it fits.
  const nameLen = [...card.name].length;
  const nameFontSize = nameLen <= 10 ? 15 : nameLen <= 16 ? 11 : 8;
  anchors.push({ label: 'name', x: LEFT_X, y: 56 });
  svg.appendChild(text(doc, card.name, {
    x: LEFT_X, y: 56,
    'font-family': '"Cormorant Garamond", Georgia, "Times New Roman", serif',
    'font-size': nameFontSize, 'font-weight': 600, fill: NAVY
  }));

  // Melody strip under the name, scaled to fit the left area before the seam.
  const strip = buildTuneStrip(card.name, {
    document: doc, height: 14, noteSpacing: 6, noteRadius: 1.1, padX: 2, padY: 2, laneHeight: 10
  });
  const stripMaxWidth = (CARD_W - 54) - LEFT_X - 4;
  const stripNativeWidth = Number(strip.getAttribute('width')) || stripMaxWidth;
  const stripScale = stripNativeWidth > stripMaxWidth ? stripMaxWidth / stripNativeWidth : 1;
  const stripGroup = el(doc, 'g', { transform: `translate(${LEFT_X}, 62) scale(${stripScale})` });
  stripGroup.appendChild(strip);
  svg.appendChild(stripGroup);

  // Optional sender line (bottom-left), in italic serif like a signature. The
  // baseline sits above the bottom-left flourish so the text never overlaps it.
  if (card.sender && card.sender.length > 0) {
    anchors.push({ label: 'sender', x: LEFT_X, y: 86 });
    svg.appendChild(text(doc, 'From ' + card.sender, {
      x: LEFT_X, y: 86,
      'font-family': '"Cormorant Garamond", Georgia, serif', 'font-style': 'italic',
      'font-size': 5, fill: NAVY
    }));
  }

  // Thin gold vertical rule separating the message area from the scan code.
  svg.appendChild(el(doc, 'line', {
    x1: CARD_W - 50, y1: 14, x2: CARD_W - 50, y2: CARD_H - 14,
    stroke: GOLD, 'stroke-width': 0.5, 'stroke-opacity': 0.7, 'stroke-dasharray': '1.5 1.5'
  }));

  // Scan code block on the right, on a solid white surface with its quiet zone
  // intact. Nothing decorative is drawn inside the quiet zone.
  const scanSize = 38; // mm square (within budget)
  const scanX = CARD_W - 45;
  const scanY = 20;
  const scanGroup = el(doc, 'g', { transform: `translate(${scanX}, ${scanY})` });
  scan.svg.setAttribute('width', String(scanSize));
  scan.svg.setAttribute('height', String(scanSize));
  scanGroup.appendChild(scan.svg);
  svg.appendChild(scanGroup);

  // Scan instruction under the scan code, centred on the scan block. The
  // caption font is sized so the whole line fits within the card width and
  // clear of the right-hand corner flourishes.
  const caption = 'Scan to play your song.';
  const captionFontSize = 3.2;
  const captionCx = scanX + scanSize / 2;
  const captionY = scanY + scanSize + 5;
  // Approximate half-width of the caption at this font (serif-free metrics are
  // about 0.52 em per character on average for this sans-serif line).
  const captionHalfWidth = (caption.length * captionFontSize * 0.52) / 2;
  anchors.push({
    label: 'caption',
    x: captionCx,
    y: captionY,
    anchor: 'middle',
    halfWidth: captionHalfWidth
  });
  svg.appendChild(text(doc, caption, {
    x: captionCx, y: captionY,
    'font-family': 'Helvetica, Arial, sans-serif',
    'font-size': captionFontSize, fill: NAVY, 'text-anchor': 'middle'
  }));

  // Wax seal in the lower-right corner, clear of the scan code's quiet zone.
  svg.appendChild(buildWaxSeal(doc, defs, { cx: CARD_W - 26, cy: CARD_H - 15, r: 8 }));

  return { ok: true, svg, layout: { width: CARD_W, height: CARD_H, anchors, flourishRegions: FLOURISH_REGIONS } };
}
