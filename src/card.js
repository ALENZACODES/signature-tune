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
import { buildFrame, buildWaxSeal, cornerScrollBounds } from './ornament.js';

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
const FLOURISH_SCALE = 0.26;

// Exported so a layout test can confirm the scale written on the built SVG
// flourish elements matches the scale the card builder intends.
export const CARD_FLOURISH_SCALE = FLOURISH_SCALE;
export const CARD_FRAME_INSET = FRAME_INSET;

/**
 * The real card-space extents of the four corner flourishes, computed from the
 * actual flourish path geometry (via cornerScrollBounds) with each corner's
 * scale, rotation, and translation applied. These are the true keep-out boxes;
 * every text box, the wax seal, and the scan code (with its quiet zone) must
 * stay clear of them. Order: top-left, top-right, bottom-right, bottom-left.
 */
function computeFlourishRegions(scale = FLOURISH_SCALE, inset = FRAME_INSET, w = CARD_W, h = CARD_H) {
  const b = cornerScrollBounds(scale);
  const corners = [
    { x: inset, y: inset, rot: 0 },
    { x: w - inset, y: inset, rot: 90 },
    { x: w - inset, y: h - inset, rot: 180 },
    { x: inset, y: h - inset, rot: 270 }
  ];
  const localCorners = [
    [b.minX, b.minY], [b.maxX, b.minY], [b.minX, b.maxY], [b.maxX, b.maxY]
  ];
  return corners.map((c) => {
    const rad = (c.rot * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const [px, py] of localCorners) {
      const X = c.x + (px * cos - py * sin);
      const Y = c.y + (px * sin + py * cos);
      if (X < x1) x1 = X;
      if (Y < y1) y1 = Y;
      if (X > x2) x2 = X;
      if (Y > y2) y2 = Y;
    }
    return { x1, y1, x2, y2 };
  });
}

/**
 * Corner flourish keep-out regions on the card, as axis-aligned boxes computed
 * from the real flourish geometry. No text box, the wax seal, or the scan code
 * (with its quiet zone) may come within the clearance margin of any of these.
 */
export const FLOURISH_REGIONS = computeFlourishRegions();

// Left text column start, kept clear of the left-corner flourishes.
const LEFT_X = 18;

// Conservative per-character horizontal advance as a fraction of the font size,
// used to estimate a text element's width from its character count. Serif
// display text is wider than sans; both estimates stay on the generous side so
// the computed box is never narrower than the drawn glyphs. These are the base
// advances for ordinary (narrow-ish) Latin letters; wider characters are scaled
// up by charAdvanceFactor below.
const SERIF_ADVANCE = 0.62;
const SANS_ADVANCE = 0.58;

// Emoji advance as a fraction of an em. Colour emoji fonts draw each emoji about
// 1.25 to 1.35 em wide; counting them at 1.35 em keeps the width estimate from
// under-counting, so the textLength guard arms before a real render can push a
// name or sender into the scan code. An all-emoji name estimated at one em was
// what let twelve emoji run under the scan code before this fix (R13.13).
const EMOJI_EM = 1.35;

// Arm the overflow guard when the estimate reaches this fraction of the column
// width, so real font differences (emoji drawn wider than estimated) cannot push
// text into the scan box or its quiet zone. (R13.13)
const GUARD_FRACTION = 0.92;

/**
 * Is this code point part of an emoji presentation (base emoji, regional
 * indicator, variation selector, or zero-width joiner)? Used both to apply the
 * emoji em width and to treat a ZWJ/variation-selector sequence as one wide
 * glyph when grapheme segmentation is unavailable.
 * @param {number} cp
 * @returns {boolean}
 */
function isEmojiCodePoint(cp) {
  return (
    (cp >= 0x1F000 && cp <= 0x1FAFF) || (cp >= 0x2600 && cp <= 0x27BF) ||
    (cp >= 0x1F1E6 && cp <= 0x1F1FF) || cp === 0x200D || cp === 0xFE0F ||
    cp === 0xFE0E || cp === 0x20E3 || (cp >= 0x1F3FB && cp <= 0x1F3FF)
  );
}

/**
 * Does the string contain emoji or full-width East Asian glyphs, whose real
 * drawn width can exceed a per-character estimate depending on the font? For
 * such strings the overflow guard arms at the tighter GUARD_FRACTION; a string
 * of ordinary Latin letters, whose estimate is reliably generous, keeps the
 * plain "only when it overflows the column" threshold so ordinary names are
 * drawn exactly as before (no added textLength). (R13.13)
 * @param {string} str
 * @returns {boolean}
 */
function hasWideGlyphs(str) {
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    const fullWidth =
      (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0x2E80 && cp <= 0xA4CF) ||
      (cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0xF900 && cp <= 0xFAFF) ||
      (cp >= 0x3000 && cp <= 0x303F) || (cp >= 0x3040 && cp <= 0x30FF) ||
      (cp >= 0xFF00 && cp <= 0xFF60) || (cp >= 0x20000 && cp <= 0x3FFFD);
    if (fullWidth || isEmojiCodePoint(cp)) return true;
  }
  return false;
}

/**
 * Per-character width factor (relative to a base narrow Latin letter) for width
 * estimation. Full-width East Asian characters take about a full em; emoji take
 * about 1.35 em (colour emoji fonts draw wider than one em); wide Latin capitals
 * (W, M) and similar take more room than average. Counting these wider keeps the estimate from under-counting a name's real drawn width,
 * which is what let wide names run under the scan code before this fix.
 *
 * The returned factor multiplies the base advance (SERIF_ADVANCE/SANS_ADVANCE),
 * so a factor of 1 keeps the base advance and a larger factor widens it.
 * @param {string} ch a single-character string (one code point)
 * @returns {number}
 */
function charAdvanceFactor(ch) {
  const cp = ch.codePointAt(0);
  // Full-width / wide East Asian ranges (Hangul, CJK, Kana, full-width forms).
  const fullWidth =
    (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0x2E80 && cp <= 0xA4CF) ||
    (cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0xF900 && cp <= 0xFAFF) ||
    (cp >= 0x3000 && cp <= 0x303F) || (cp >= 0x3040 && cp <= 0x30FF) ||
    (cp >= 0xFF00 && cp <= 0xFF60) || (cp >= 0x20000 && cp <= 0x3FFFD);
  const emoji =
    (cp >= 0x1F000 && cp <= 0x1FAFF) || (cp >= 0x2600 && cp <= 0x27BF) ||
    (cp >= 0x1F1E6 && cp <= 0x1F1FF);
  if (emoji) return EMOJI_EM / SERIF_ADVANCE;      // ~1.35 em (colour emoji fonts)
  if (fullWidth) return 1.0 / SERIF_ADVANCE;        // about one em wide
  // Wide Latin capitals relative to the base narrow advance.
  if (ch === 'W' || ch === 'M' || ch === 'W'.toLowerCase()) return 0.8 / SERIF_ADVANCE;
  return 1;
}

/**
 * Split a string into display units for width estimation: one unit per grapheme
 * cluster where the platform exposes Intl.Segmenter, otherwise per code point,
 * except that a run of emoji-related code points (base emoji, variation
 * selectors, zero-width joiners, skin-tone modifiers, regional indicators) is
 * folded into a single unit so a ZWJ sequence or a variation-selector emoji
 * counts once, not once per component. Each unit is represented by its first
 * code point, which carries the width class for charAdvanceFactor.
 * @param {string} str
 * @returns {string[]} array of single-code-point strings, one per display unit
 */
function displayUnits(str) {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    const units = [];
    for (const { segment } of seg.segment(str)) {
      units.push(String.fromCodePoint(segment.codePointAt(0)));
    }
    return units;
  }
  // Fallback: fold adjacent emoji-related code points into one unit.
  const units = [];
  let prevEmoji = false;
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    const emoji = isEmojiCodePoint(cp);
    if (emoji && prevEmoji) continue; // same cluster as the previous emoji unit
    units.push(ch);
    prevEmoji = emoji;
  }
  return units;
}

/**
 * Estimate the drawn width of a string at a font size, counting wide and
 * full-width characters as wider than narrow Latin letters, and emoji at ~1.35
 * em per grapheme cluster.
 * @param {string} content
 * @param {number} fontSize
 * @param {number} advance base advance (SERIF_ADVANCE or SANS_ADVANCE)
 * @returns {number}
 */
function estimateTextWidth(content, fontSize, advance = SANS_ADVANCE) {
  let units = 0;
  for (const ch of displayUnits(content)) units += advance * charAdvanceFactor(ch);
  return units * fontSize;
}

/**
 * Estimate a text element's bounding box from its content, font size, starting
 * x, baseline y, and text-anchor. Width is character count times a conservative
 * per-character advance; height is the font size (ascent above the baseline,
 * descent below). The box is intentionally generous so a layout test never
 * under-counts the drawn extent.
 */
function textBox(content, { x, y, fontSize, anchor = 'start', advance = SANS_ADVANCE }) {
  const width = estimateTextWidth(content, fontSize, advance);
  let left;
  if (anchor === 'middle') left = x - width / 2;
  else if (anchor === 'end') left = x - width;
  else left = x;
  const ascent = fontSize * 0.8;
  const descent = fontSize * 0.25;
  return { x1: left, y1: y - ascent, x2: left + width, y2: y + descent };
}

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
  // Collected real bounding boxes (text, seal, scan) so a layout test can check
  // true geometry, not just anchor points, against the flourish extents.
  const boxes = [];
  const addText = (label, content, spec) => {
    boxes.push({ label, kind: 'text', ...textBox(content, spec) });
  };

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
  addText('wordmark', 'Signature Tune', { x: LEFT_X, y: 22, fontSize: 8, advance: SERIF_ADVANCE });
  svg.appendChild(text(doc, 'Signature Tune', {
    x: LEFT_X, y: 22,
    'font-family': '"Cormorant Garamond", Georgia, "Times New Roman", serif',
    'font-size': 8, 'font-weight': 600, fill: NAVY
  }));
  anchors.push({ label: 'tagline', x: LEFT_X, y: 28 });
  addText('tagline', 'Every name has a tune.', { x: LEFT_X, y: 28, fontSize: 3.6, advance: SERIF_ADVANCE });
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
  addText('invitation-label', 'An invitation for', { x: LEFT_X, y: 42, fontSize: 3.2 });
  svg.appendChild(text(doc, 'An invitation for', {
    x: LEFT_X, y: 42,
    'font-family': 'Helvetica, Arial, sans-serif',
    'font-size': 3.2, fill: MUTED_NAVY, 'letter-spacing': 0.3
  }));

  // Recipient name (serif display). Scale the font down for longer names so the
  // whole name stays within the left column, clear of the central seam and the
  // scan block on the right. Width is estimated per character (full-width East
  // Asian characters, emoji, and wide Latin letters count wider), so a wide
  // name shrinks enough and never runs under the scan code.
  const nameLen = [...card.name].length;
  const nameColWidth = (CARD_W - 54) - LEFT_X; // left column up to the seam
  let nameFontSize = nameLen <= 10 ? 15 : nameLen <= 16 ? 11 : 8;
  while (nameFontSize > 4 && estimateTextWidth(card.name, nameFontSize, SERIF_ADVANCE) > nameColWidth) {
    nameFontSize -= 0.5;
  }
  // Hard guard: if the estimate reaches 92% of the column width (a wide
  // full-width or emoji name, where the real font may draw wider than the
  // estimate), constrain the drawn glyphs with textLength + lengthAdjust so the
  // name never reaches the scan-code box or its quiet zone. (R13.13)
  const nameEstWidth = estimateTextWidth(card.name, nameFontSize, SERIF_ADVANCE);
  const nameAttrs = {
    x: LEFT_X, y: 56,
    'font-family': '"Cormorant Garamond", Georgia, "Times New Roman", serif',
    'font-size': nameFontSize, 'font-weight': 600, fill: NAVY
  };
  let nameDrawnWidth = nameEstWidth;
  const nameGuardAt = hasWideGlyphs(card.name) ? nameColWidth * GUARD_FRACTION : nameColWidth;
  if (nameEstWidth > nameGuardAt) {
    nameAttrs.textLength = nameColWidth;
    nameAttrs.lengthAdjust = 'spacingAndGlyphs';
    nameDrawnWidth = nameColWidth;
  }
  anchors.push({ label: 'name', x: LEFT_X, y: 56 });
  // Record the real drawn box (honouring any textLength constraint).
  boxes.push({ label: 'name', kind: 'text', x1: LEFT_X, y1: 56 - nameFontSize * 0.8, x2: LEFT_X + nameDrawnWidth, y2: 56 + nameFontSize * 0.25 });
  svg.appendChild(text(doc, card.name, nameAttrs));

  // Melody strip under the name, scaled to fit the left area before the seam.
  // It is drawn on the ivory paper (not a white patch) so it reads as part of
  // the invitation.
  const strip = buildTuneStrip(card.name, {
    document: doc, height: 14, noteSpacing: 6, noteRadius: 1.1, padX: 2, padY: 2,
    laneHeight: 10, background: IVORY
  });
  const stripMaxWidth = (CARD_W - 54) - LEFT_X - 4;
  const stripNativeWidth = Number(strip.getAttribute('width')) || stripMaxWidth;
  const stripScale = stripNativeWidth > stripMaxWidth ? stripMaxWidth / stripNativeWidth : 1;
  const stripGroup = el(doc, 'g', { transform: `translate(${LEFT_X}, 62) scale(${stripScale})` });
  stripGroup.appendChild(strip);
  svg.appendChild(stripGroup);

  // Optional sender line (bottom-left), in italic serif like a signature. The
  // baseline sits clear above the bottom-left flourish so the text never
  // overlaps it, even with a maximum-length sender. Width is estimated per
  // character so a wide (full-width) sender stays clear of the scan column.
  const senderBaselineY = 84;
  if (card.sender && card.sender.length > 0) {
    const senderText = 'From ' + card.sender;
    const senderColWidth = (CARD_W - 54) - LEFT_X;
    let senderFontSize = 5;
    while (senderFontSize > 3 && estimateTextWidth(senderText, senderFontSize, SERIF_ADVANCE) > senderColWidth) {
      senderFontSize -= 0.25;
    }
    const senderEstWidth = estimateTextWidth(senderText, senderFontSize, SERIF_ADVANCE);
    const senderAttrs = {
      x: LEFT_X, y: senderBaselineY,
      'font-family': '"Cormorant Garamond", Georgia, serif', 'font-style': 'italic',
      'font-size': senderFontSize, fill: NAVY
    };
    let senderDrawnWidth = senderEstWidth;
    const senderGuardAt = hasWideGlyphs(senderText) ? senderColWidth * GUARD_FRACTION : senderColWidth;
    if (senderEstWidth > senderGuardAt) {
      senderAttrs.textLength = senderColWidth;
      senderAttrs.lengthAdjust = 'spacingAndGlyphs';
      senderDrawnWidth = senderColWidth;
    }
    anchors.push({ label: 'sender', x: LEFT_X, y: senderBaselineY });
    boxes.push({
      label: 'sender', kind: 'text',
      x1: LEFT_X, y1: senderBaselineY - senderFontSize * 0.8,
      x2: LEFT_X + senderDrawnWidth, y2: senderBaselineY + senderFontSize * 0.25
    });
    svg.appendChild(text(doc, senderText, senderAttrs));
  }

  // Thin gold vertical rule separating the message area from the scan code.
  svg.appendChild(el(doc, 'line', {
    x1: CARD_W - 50, y1: 14, x2: CARD_W - 50, y2: CARD_H - 14,
    stroke: GOLD, 'stroke-width': 0.5, 'stroke-opacity': 0.7, 'stroke-dasharray': '1.5 1.5'
  }));

  // Scan code block on the right, on a solid white surface with its quiet zone
  // intact. Nothing decorative is drawn inside the quiet zone. The block is
  // placed so its white surface (quiet zone included) stays clear of the
  // top-right and bottom-right corner flourishes.
  const scanSize = 36; // mm square (within budget)
  const scanX = CARD_W - 44;
  const scanY = 24;
  const scanGroup = el(doc, 'g', { transform: `translate(${scanX}, ${scanY})` });
  scan.svg.setAttribute('width', String(scanSize));
  scan.svg.setAttribute('height', String(scanSize));
  scanGroup.appendChild(scan.svg);
  svg.appendChild(scanGroup);
  // The scan box, including its quiet zone, is the whole white square.
  boxes.push({ label: 'scan', kind: 'scan', x1: scanX, y1: scanY, x2: scanX + scanSize, y2: scanY + scanSize });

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
  addText('caption', caption, { x: captionCx, y: captionY, fontSize: captionFontSize, anchor: 'middle' });
  svg.appendChild(text(doc, caption, {
    x: captionCx, y: captionY,
    'font-family': 'Helvetica, Arial, sans-serif',
    'font-size': captionFontSize, fill: NAVY, 'text-anchor': 'middle'
  }));

  // Wax seal in the lower area, below the scan block and left of the
  // bottom-right flourish, so it has its own clear space and touches no
  // flourish. Its scalloped edge reaches r * 1.06.
  const sealR = 7.5;
  const sealCx = CARD_W - 26;
  const sealCy = CARD_H - 13;
  svg.appendChild(buildWaxSeal(doc, defs, { cx: sealCx, cy: sealCy, r: sealR }));
  const sealReach = sealR * 1.06;
  boxes.push({
    label: 'seal', kind: 'seal',
    x1: sealCx - sealReach, y1: sealCy - sealReach,
    x2: sealCx + sealReach, y2: sealCy + sealReach
  });

  return {
    ok: true,
    svg,
    layout: { width: CARD_W, height: CARD_H, anchors, boxes, flourishRegions: FLOURISH_REGIONS }
  };
}

/**
 * Build just the card layout boxes (text, seal, scan) and flourish regions for
 * a card, without needing to inspect the SVG. Used by the layout test to check
 * real geometry with clearance. Returns null when the card does not fit.
 *
 * @param {{name:string, message:string, sender:string}} card
 * @param {{document: Document}} options
 * @returns {{boxes: Array, flourishRegions: Array} | null}
 */
export function cardLayout(card, options) {
  const built = buildCard(card, options);
  if (!built.ok) return null;
  return { boxes: built.layout.boxes, flourishRegions: built.layout.flourishRegions };
}
