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

// Baselines (mm) of the "An invitation for" label and the recipient name, and
// the emoji glyph box height above the baseline (about 1.2 em for colour emoji
// fonts). An emoji name must keep its glyph box at least LABEL_CLEARANCE below
// the label baseline, and starts no larger than EMOJI_NAME_MAX_START (R18.5).
const LABEL_BASELINE_Y = 42;
const NAME_BASELINE_Y = 56;
const EMOJI_BOX_EM = 1.2;
const LABEL_CLEARANCE = 2;
const EMOJI_NAME_MAX_START = 13;

// Conservative per-character horizontal advance as a fraction of the font size,
// used ONLY for the pure fallback estimate when no measurer is available (Node,
// or an SVG without layout). In the browser the real drawn width is measured
// with getComputedTextLength(), so this estimate never governs the browser fit.
// The fallback is intentionally generous so a card built without layout never
// lets a name or sender run under the scan code. SERIF_ADVANCE is the base
// advance for an ordinary (narrow) serif letter; wider glyph classes are scaled
// up by charAdvanceFactor below. These numbers were checked against the real
// Cormorant Garamond 600 widths measured by scripts/measure-widths.mjs so the
// estimate is never narrower than the glyphs actually draw.
export const SERIF_ADVANCE = 0.62;
const SANS_ADVANCE = 0.58;

// Target em widths (fractions of the font size) for the fallback estimate,
// chosen to stay at or above the real measured Cormorant Garamond widths:
//   capital letters measured 0.76 to 0.92 em (O 0.77, W 0.92); full-width East
//   Asian glyphs about 1.0 em; symbol and colour-emoji glyphs about 1.25 em.
const CAP_EM = 0.82;        // ordinary capital A to Z (>= measured 0.77)
const WIDE_CAP_EM = 0.95;   // the widest capitals W, M (>= measured 0.92)
const FULLWIDTH_EM = 1.0;   // CJK / Kana / full-width forms
const EMOJI_EM = 1.35;      // colour emoji and symbol pictographs (>= measured 1.25)

// Arm the fallback overflow guard when the estimate reaches this fraction of
// the column width, so real font differences cannot push text into the scan box
// or its quiet zone when no measurer corrected the fit.
const GUARD_FRACTION = 0.92;

/**
 * Is this code point part of an emoji or a wide symbol/pictograph presentation?
 * Covers the two emoji blocks AND the symbol and pictograph ranges that colour
 * fonts draw wide (for example ⭐ U+2B50, ⌚ U+231A, ▶ U+25B6), plus regional
 * indicators, variation selectors, and the zero-width joiner, so a width
 * estimate counts these glyphs as wide and treats a ZWJ/variation sequence as
 * one wide glyph when grapheme segmentation is unavailable.
 * @param {number} cp
 * @returns {boolean}
 */
function isWideSymbolCodePoint(cp) {
  return (
    (cp >= 0x1F000 && cp <= 0x1FAFF) ||  // emoji & pictographs
    (cp >= 0x2600 && cp <= 0x27BF) ||    // misc symbols & dingbats
    (cp >= 0x2190 && cp <= 0x2BFF) ||    // arrows, technical, shapes, misc symbols (⭐ 2B50, ▶ 25B6)
    (cp >= 0x2300 && cp <= 0x23FF) ||    // misc technical (⌚ 231A)
    (cp >= 0x25A0 && cp <= 0x25FF) ||    // geometric shapes
    (cp >= 0x1F1E6 && cp <= 0x1F1FF) ||  // regional indicators
    cp === 0x200D || cp === 0xFE0F || cp === 0xFE0E || cp === 0x20E3 ||
    (cp >= 0x1F3FB && cp <= 0x1F3FF)     // skin-tone modifiers
  );
}

// A single-glyph Extended_Pictographic test, used where the engine supports the
// Unicode property escape. It widens recognition beyond the ranges above.
let EXTENDED_PICTOGRAPHIC = null;
try {
  EXTENDED_PICTOGRAPHIC = new RegExp('\\p{Extended_Pictographic}', 'u');
} catch {
  EXTENDED_PICTOGRAPHIC = null;
}

/**
 * Does this single code point draw as a wide symbol or emoji glyph?
 * @param {string} ch one-code-point string
 * @returns {boolean}
 */
function isWideSymbolChar(ch) {
  const cp = ch.codePointAt(0);
  if (isWideSymbolCodePoint(cp)) return true;
  if (EXTENDED_PICTOGRAPHIC && EXTENDED_PICTOGRAPHIC.test(ch)) return true;
  return false;
}

/**
 * Is this code point part of an emoji/wide-symbol presentation? Kept under the
 * old name for the "has wide glyphs" check and the display-unit folding; now
 * delegates to the broader symbol/pictograph test so ⭐ ⌚ ▶ count as wide.
 * @param {number} cp
 * @returns {boolean}
 */
function isEmojiCodePoint(cp) {
  return isWideSymbolCodePoint(cp);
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
 * Per-character width factor (relative to the base narrow serif advance) for
 * the fallback width estimate. Full-width East Asian characters take about a
 * full em; symbol and colour-emoji glyphs about 1.35 em; wide Latin capitals
 * (W, M) the most among letters, ordinary capitals less. Counting these wider
 * keeps the estimate from under-counting a name's real drawn width, which is
 * what let wide names and symbol emoji run under the scan code before this fix.
 *
 * The returned factor multiplies the base advance (SERIF_ADVANCE/SANS_ADVANCE).
 * Each class is expressed as its target em width divided by SERIF_ADVANCE so
 * the product is the intended em width regardless of the base advance passed.
 * @param {string} ch a single-character string (one code point)
 * @returns {number}
 */
export function charAdvanceFactor(ch) {
  const cp = ch.codePointAt(0);
  // Full-width / wide East Asian ranges (Hangul, CJK, Kana, full-width forms).
  const fullWidth =
    (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0x2E80 && cp <= 0xA4CF) ||
    (cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0xF900 && cp <= 0xFAFF) ||
    (cp >= 0x3000 && cp <= 0x303F) || (cp >= 0x3040 && cp <= 0x30FF) ||
    (cp >= 0xFF00 && cp <= 0xFF60) || (cp >= 0x20000 && cp <= 0x3FFFD);
  if (isWideSymbolChar(ch)) return EMOJI_EM / SERIF_ADVANCE;   // symbols & colour emoji
  if (fullWidth) return FULLWIDTH_EM / SERIF_ADVANCE;           // about one em wide
  if (ch === 'W' || ch === 'M') return WIDE_CAP_EM / SERIF_ADVANCE;
  // Any other upper-case letter (A to Z and accented capitals).
  if (ch !== ch.toLowerCase() && ch === ch.toUpperCase()) return CAP_EM / SERIF_ADVANCE;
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
export function estimateTextWidth(content, fontSize, advance = SANS_ADVANCE) {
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

/**
 * Does the name contain an emoji or wide pictograph glyph? Such glyphs are drawn
 * by a colour emoji font whose glyph box reaches about 1.2 em above the baseline,
 * taller than a serif capital, so an emoji name needs a smaller start font to
 * keep clear of the label above it (R18.5).
 * @param {string} str
 * @returns {boolean}
 */
function hasEmoji(str) {
  for (const ch of str) {
    if (isWideSymbolChar(ch)) return true;
  }
  return false;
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

// Font weights used by the two fitted text elements, so a measurer can match
// the drawn weight. The name is 600 (semibold); the sender is 400 italic.
const NAME_FONT_WEIGHT = 600;
const SENDER_FONT_WEIGHT = 400;

/**
 * Build a DOM-backed width measurer when a real browser layout is available.
 * It appends a temporary <text> to a hidden, absolutely positioned <svg> in
 * document.body, reads getComputedTextLength(), and removes it. A single hidden
 * measuring SVG is created and reused across calls, and the caller removes it
 * through cleanup() when the build finishes, so the document body never holds
 * more than one measuring SVG however many cards are built. Returns null when
 * no usable layout exists (the fake test document, Node, or an SVG without
 * layout), so the caller can fall back to an injected measurer or the estimate.
 * @param {Document} doc
 * @returns {{measure:(text:string, fontSize:number, fontWeight:number, italic:boolean)=>number, cleanup:()=>void}|null}
 */
function domMeasurer(doc) {
  const body = doc.body;
  if (!body || typeof body.appendChild !== 'function') return null;
  // One hidden measuring SVG, reused across calls within one build.
  let host = null;
  const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
  const measure = (content, fontSize, fontWeight = 400, italic = false) => {
    try {
      if (!host) {
        host = doc.createElementNS(SVG_NS, 'svg');
        host.setAttribute('width', '0');
        host.setAttribute('height', '0');
        host.setAttribute('aria-hidden', 'true');
        host.style.position = 'absolute';
        host.style.left = '-99999px';
        host.style.top = '0';
        host.style.overflow = 'hidden';
        body.appendChild(host);
      }
      const t = doc.createElementNS(SVG_NS, 'text');
      t.setAttribute('x', '0');
      t.setAttribute('y', '0');
      t.setAttribute('font-family', SERIF);
      t.setAttribute('font-size', String(fontSize));
      t.setAttribute('font-weight', String(fontWeight));
      if (italic) t.setAttribute('font-style', 'italic');
      t.appendChild(doc.createTextNode(content));
      host.appendChild(t);
      // getComputedTextLength is only meaningful with a real layout engine.
      if (typeof t.getComputedTextLength !== 'function') {
        host.removeChild(t);
        return null;
      }
      const w = t.getComputedTextLength();
      host.removeChild(t);
      if (!Number.isFinite(w) || w <= 0) return null;
      return w;
    } catch {
      return null;
    }
  };
  const cleanup = () => {
    if (host && host.parentNode && typeof host.parentNode.removeChild === 'function') {
      host.parentNode.removeChild(host);
    } else if (host && typeof body.removeChild === 'function') {
      try { body.removeChild(host); } catch { /* already gone */ }
    }
    host = null;
  };
  return { measure, cleanup };
}

/**
 * Fit a text element to a column width by shrinking the font and, only as a
 * last resort at the minimum font size, compressing with textLength. Width is
 * taken from the measurer when it returns a finite width, otherwise from the
 * conservative estimate. textLength is applied ONLY when the content still
 * exceeds the column at the minimum font size (never to stretch text that fits).
 *
 * @param {object} opts
 * @param {string} opts.content the text to fit
 * @param {number} opts.startFont starting font size (mm)
 * @param {number} opts.minFont minimum font size (mm)
 * @param {number} opts.step shrink step (mm)
 * @param {number} opts.colWidth available column width (mm)
 * @param {number} opts.fontWeight weight for the measurer
 * @param {boolean} opts.italic italic for the measurer
 * @param {number} opts.baseAdvance SERIF_ADVANCE or SANS_ADVANCE for the estimate
 * @param {(t:string,fs:number,fw:number,it:boolean)=>number|null} [opts.measure]
 * @returns {{fontSize:number, textLength:number|null, drawnWidth:number}}
 */
function fitText(opts) {
  const {
    content, startFont, minFont, step, colWidth,
    fontWeight = 400, italic = false, baseAdvance, measure
  } = opts;

  const widthAt = (fs) => {
    if (measure) {
      const w = measure(content, fs, fontWeight, italic);
      if (Number.isFinite(w) && w > 0) return w;
    }
    return estimateTextWidth(content, fs, baseAdvance);
  };

  let fontSize = startFont;
  while (fontSize > minFont + 1e-9 && widthAt(fontSize) > colWidth) {
    fontSize = Math.round((fontSize - step) * 1000) / 1000;
  }
  if (fontSize < minFont) fontSize = minFont;

  const width = widthAt(fontSize);
  if (width > colWidth) {
    // Still too wide at the floor: compress with textLength (never stretch).
    return { fontSize, textLength: colWidth, drawnWidth: colWidth };
  }
  return { fontSize, textLength: null, drawnWidth: width };
}

/**
 * Build the finished card SVG for a validated card.
 *
 * @param {{name: string, message: string, sender: string}} card
 * @param {object} [options]
 * @param {Document} [options.document] DOM document (defaults to global document)
 * @param {(text:string, fontSize:number, fontWeight:number)=>number} [options.measureText]
 *   Optional width measurer. When present, card.js uses it to fit the name and
 *   sender to the column; otherwise it uses a DOM measurer (getComputedTextLength
 *   on a hidden SVG) when a real layout is available, and finally the pure
 *   per-character estimate (the conservative Node fallback).
 * @returns {{ok: true, svg: SVGElement, layout: object} | {ok: false}} ok:false when the scan code will not fit
 */
export function buildCard(card, options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('buildCard requires a DOM document');
  }

  // Resolve a width measurer: the injected one wins (tests and a caller that
  // already measured), then a DOM measurer when a real layout exists, else null
  // (the pure estimate is used). The injected measurer takes (text, fontSize,
  // fontWeight); wrap it to the (text, fontSize, fontWeight, italic) shape.
  let measure = null;
  let cleanupMeasurer = null;
  if (typeof options.measureText === 'function') {
    measure = (content, fontSize, fontWeight) => options.measureText(content, fontSize, fontWeight);
  } else {
    const dom = domMeasurer(doc);
    if (dom) {
      measure = dom.measure;
      cleanupMeasurer = dom.cleanup;
    }
  }

  const link = buildLink(card);
  const scan = scanCodeSvg(link, { document: doc, moduleSize: 1, darkColor: NAVY, lightColor: WHITE });
  if (!scan.ok) {
    if (cleanupMeasurer) cleanupMeasurer();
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
  anchors.push({ label: 'invitation-label', x: LEFT_X, y: LABEL_BASELINE_Y });
  addText('invitation-label', 'An invitation for', { x: LEFT_X, y: LABEL_BASELINE_Y, fontSize: 3.2 });
  svg.appendChild(text(doc, 'An invitation for', {
    x: LEFT_X, y: LABEL_BASELINE_Y,
    'font-family': 'Helvetica, Arial, sans-serif',
    'font-size': 3.2, fill: MUTED_NAVY, 'letter-spacing': 0.3
  }));

  // Recipient name (serif display). Fit it to the left name column (78 mm,
  // clear of the central seam and the scan block). The width is measured from
  // the drawn glyphs when a browser layout (or an injected measurer) is
  // available, so the fit reflects the real Cormorant Garamond metrics rather
  // than a per-character guess; otherwise a conservative estimate is used.
  // The font shrinks in steps until the text fits; textLength is applied only
  // as a last resort at the minimum font size, and only ever compresses.
  const nameLen = [...card.name].length;
  const nameColWidth = (CARD_W - 54) - LEFT_X; // 78 mm: left column up to the seam
  let nameStartFont = nameLen <= 10 ? 15 : nameLen <= 16 ? 11 : 8;
  // A name with emoji is drawn with a colour emoji font whose glyph box reaches
  // about 1.2 em above the baseline, much taller than a serif cap. At 15 mm the
  // glyph nearly touched the "An invitation for" label. Start an emoji name at a
  // font size chosen so the emoji glyph box (1.2 em above the name baseline at
  // NAME_BASELINE_Y) stays at least LABEL_CLEARANCE below the label baseline at
  // LABEL_BASELINE_Y, capped at EMOJI_NAME_MAX_START; the measured shrink loop
  // then continues from there as before (R18.5).
  if (hasEmoji(card.name)) {
    const clearanceFont = (NAME_BASELINE_Y - LABEL_BASELINE_Y - LABEL_CLEARANCE) / EMOJI_BOX_EM;
    nameStartFont = Math.min(nameStartFont, EMOJI_NAME_MAX_START, clearanceFont);
  }
  const nameFit = fitText({
    content: card.name,
    startFont: nameStartFont,
    minFont: 4,
    step: 0.5,
    colWidth: nameColWidth,
    fontWeight: NAME_FONT_WEIGHT,
    italic: false,
    baseAdvance: SERIF_ADVANCE,
    measure
  });
  // When no measurer corrected the fit, arm a tighter guard for wide glyphs so
  // the estimate's uncertainty cannot push a wide name into the scan box.
  if (!measure && nameFit.textLength === null && hasWideGlyphs(card.name)) {
    const est = estimateTextWidth(card.name, nameFit.fontSize, SERIF_ADVANCE);
    if (est > nameColWidth * GUARD_FRACTION) {
      nameFit.textLength = nameColWidth;
      nameFit.drawnWidth = nameColWidth;
    }
  }
  const nameFontSize = nameFit.fontSize;
  const nameAttrs = {
    x: LEFT_X, y: NAME_BASELINE_Y,
    'font-family': '"Cormorant Garamond", Georgia, "Times New Roman", serif',
    'font-size': nameFontSize, 'font-weight': 600, fill: NAVY
  };
  if (nameFit.textLength !== null) {
    nameAttrs.textLength = nameFit.textLength;
    nameAttrs.lengthAdjust = 'spacingAndGlyphs';
  }
  anchors.push({ label: 'name', x: LEFT_X, y: NAME_BASELINE_Y });
  // Record the real drawn box (honouring any textLength constraint).
  boxes.push({ label: 'name', kind: 'text', x1: LEFT_X, y1: NAME_BASELINE_Y - nameFontSize * 0.8, x2: LEFT_X + nameFit.drawnWidth, y2: NAME_BASELINE_Y + nameFontSize * 0.25 });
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
    const senderColWidth = (CARD_W - 54) - LEFT_X; // 78 mm
    const senderFit = fitText({
      content: senderText,
      startFont: 5,
      minFont: 3,
      step: 0.25,
      colWidth: senderColWidth,
      fontWeight: SENDER_FONT_WEIGHT,
      italic: true,
      baseAdvance: SERIF_ADVANCE,
      measure
    });
    if (!measure && senderFit.textLength === null && hasWideGlyphs(senderText)) {
      const est = estimateTextWidth(senderText, senderFit.fontSize, SERIF_ADVANCE);
      if (est > senderColWidth * GUARD_FRACTION) {
        senderFit.textLength = senderColWidth;
        senderFit.drawnWidth = senderColWidth;
      }
    }
    const senderFontSize = senderFit.fontSize;
    const senderAttrs = {
      x: LEFT_X, y: senderBaselineY,
      'font-family': '"Cormorant Garamond", Georgia, serif', 'font-style': 'italic',
      'font-size': senderFontSize, fill: NAVY
    };
    if (senderFit.textLength !== null) {
      senderAttrs.textLength = senderFit.textLength;
      senderAttrs.lengthAdjust = 'spacingAndGlyphs';
    }
    anchors.push({ label: 'sender', x: LEFT_X, y: senderBaselineY });
    boxes.push({
      label: 'sender', kind: 'text',
      x1: LEFT_X, y1: senderBaselineY - senderFontSize * 0.8,
      x2: LEFT_X + senderFit.drawnWidth, y2: senderBaselineY + senderFontSize * 0.25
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

  // Remove the hidden measuring SVG so the document body never accumulates
  // measuring SVGs across repeated builds (R18.1).
  if (cleanupMeasurer) cleanupMeasurer();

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
