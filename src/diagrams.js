// diagrams.js
//
// Decorative SVG diagrams built with DOM methods only. No user text goes in
// here, so these are fixed illustrations drawn in the Versailles palette:
// navy line icons joined by a gilded thread, on ivory.
//
//   - buildFivePartsDiagram: the five mechanisms as simple line icons joined by
//     a gilt thread with small knots, so the whole reads as one object sewn
//     from five parts.
//   - buildTornCard: a calm torn-card illustration with a gilt dashed tear, for
//     the damaged-link screen.

const SVG_NS = 'http://www.w3.org/2000/svg';
const NAVY = '#1A2238';
const GOLD = '#8A6D1D';
const GILT = '#C9A227';
const BURGUNDY = '#6E1423';
const IVORY = '#FBF6EC';
const WHITE = '#FFFFFF';

function el(doc, name, attrs) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function ink(doc, name, attrs) {
  return el(doc, name, { fill: 'none', stroke: NAVY, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...attrs });
}

function label(doc, x, y, str) {
  const t = el(doc, 'text', {
    x, y, 'text-anchor': 'middle',
    'font-family': '"Cormorant Garamond", Georgia, serif', 'font-size': 14, fill: NAVY, 'font-weight': 600
  });
  t.appendChild(doc.createTextNode(str));
  return t;
}

// Each icon is drawn inside a 64 by 64 box starting at (0,0); the caller
// translates it into place.
function iconLetters(doc) {
  const g = el(doc, 'g', {});
  g.appendChild(ink(doc, 'rect', { x: 8, y: 10, width: 48, height: 44, rx: 4 }));
  g.appendChild(ink(doc, 'line', { x1: 16, y1: 24, x2: 48, y2: 24 }));
  g.appendChild(ink(doc, 'line', { x1: 16, y1: 32, x2: 48, y2: 32 }));
  g.appendChild(ink(doc, 'line', { x1: 16, y1: 40, x2: 36, y2: 40 }));
  return g;
}

function iconComb(doc) {
  const g = el(doc, 'g', {});
  // A music box comb: a spine with teeth of different lengths, plus a note bead.
  g.appendChild(ink(doc, 'line', { x1: 10, y1: 14, x2: 10, y2: 50 }));
  const lens = [40, 34, 44, 30, 38, 28];
  lens.forEach((len, i) => {
    const y = 16 + i * 6;
    g.appendChild(ink(doc, 'line', { x1: 10, y1: y, x2: 10 + len, y2: y }));
  });
  g.appendChild(el(doc, 'circle', { cx: 50, cy: 20, r: 4, fill: NAVY }));
  return g;
}

function iconCard(doc) {
  const g = el(doc, 'g', {});
  // A folded greeting card.
  g.appendChild(ink(doc, 'rect', { x: 10, y: 14, width: 44, height: 36, rx: 3 }));
  g.appendChild(ink(doc, 'line', { x1: 32, y1: 14, x2: 32, y2: 50 }));
  g.appendChild(ink(doc, 'path', { d: 'M14 20 q4 6 8 0' }));
  return g;
}

function iconScan(doc) {
  const g = el(doc, 'g', {});
  // Scan-code squares: three finder corners and a few modules.
  const corner = (x, y) => {
    g.appendChild(ink(doc, 'rect', { x, y, width: 14, height: 14, rx: 1 }));
    g.appendChild(el(doc, 'rect', { x: x + 4, y: y + 4, width: 6, height: 6, fill: NAVY }));
  };
  corner(10, 12);
  corner(40, 12);
  corner(10, 42);
  g.appendChild(el(doc, 'rect', { x: 42, y: 44, width: 5, height: 5, fill: NAVY }));
  g.appendChild(el(doc, 'rect', { x: 50, y: 44, width: 5, height: 5, fill: NAVY }));
  g.appendChild(el(doc, 'rect', { x: 42, y: 52, width: 5, height: 5, fill: NAVY }));
  return g;
}

function iconLink(doc) {
  const g = el(doc, 'g', {});
  // A link of two chain rings.
  g.appendChild(ink(doc, 'rect', { x: 10, y: 24, width: 26, height: 16, rx: 8 }));
  g.appendChild(ink(doc, 'rect', { x: 28, y: 24, width: 26, height: 16, rx: 8 }));
  return g;
}

/**
 * Build the five-part stitched diagram. Five labelled line icons on a row,
 * joined by dashed Seam Red seams, so the five mechanisms read as one object.
 * @param {object} [options]
 * @param {Document} [options.document]
 * @returns {SVGElement}
 */
export function buildFivePartsDiagram(options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('buildFivePartsDiagram requires a DOM document');

  const parts = [
    { icon: iconLetters, name: 'Letters' },
    { icon: iconComb, name: 'Music box' },
    { icon: iconCard, name: 'Card' },
    { icon: iconScan, name: 'Scan code' },
    { icon: iconLink, name: 'Link' }
  ];
  const cell = 128;        // horizontal space per part
  const iconBox = 64;
  const width = cell * parts.length;
  const height = 120;
  const rowY = 18;         // top of icon row

  const svg = el(doc, 'svg', {
    xmlns: SVG_NS, width, height, viewBox: `0 0 ${width} ${height}`, role: 'img'
  });
  const title = el(doc, 'title', {});
  title.appendChild(doc.createTextNode('Five parts joined by a gilded thread'));
  svg.appendChild(title);
  svg.appendChild(el(doc, 'rect', { x: 0, y: 0, width, height, fill: IVORY }));

  const centreY = rowY + iconBox / 2;

  // A gilded thread between neighbouring parts, drawn first so icons sit on top
  // of the thread. A small gold knot at each join reads as sewn together.
  for (let i = 0; i < parts.length - 1; i++) {
    const x1 = cell * i + (cell + iconBox) / 2;
    const x2 = cell * (i + 1) + (cell - iconBox) / 2;
    svg.appendChild(el(doc, 'line', {
      x1, y1: centreY, x2, y2: centreY,
      stroke: GOLD, 'stroke-width': 2, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round'
    }));
    // A small gold knot at each join.
    const mid = (x1 + x2) / 2;
    svg.appendChild(el(doc, 'circle', { cx: mid, cy: centreY, r: 3.2, fill: GILT, stroke: GOLD, 'stroke-width': 0.8 }));
    svg.appendChild(el(doc, 'circle', { cx: mid, cy: centreY, r: 1.2, fill: BURGUNDY }));
  }

  parts.forEach((part, i) => {
    const ox = cell * i + (cell - iconBox) / 2;
    const g = part.icon(doc);
    g.setAttribute('transform', `translate(${ox}, ${rowY})`);
    svg.appendChild(g);
    svg.appendChild(label(doc, cell * i + cell / 2, rowY + iconBox + 24, part.name));
  });

  return svg;
}

/**
 * Build a calm torn-card illustration for the damaged-link screen: an ivory
 * card with a fine gold edge, split by a burgundy dashed tear.
 * @param {object} [options]
 * @param {Document} [options.document]
 * @returns {SVGElement}
 */
export function buildTornCard(options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('buildTornCard requires a DOM document');

  const width = 220, height = 150;
  const svg = el(doc, 'svg', {
    xmlns: SVG_NS, width, height, viewBox: `0 0 ${width} ${height}`, role: 'img'
  });
  const title = el(doc, 'title', {});
  title.appendChild(doc.createTextNode('A torn card'));
  svg.appendChild(title);

  // A jagged tear line down the middle.
  const tear = 'M110 12 L100 34 L116 54 L98 76 L118 98 L104 120 L112 138';

  // Left half of the card (ivory paper, gold edge).
  svg.appendChild(el(doc, 'path', {
    d: 'M18 18 L110 12 L100 34 L116 54 L98 76 L118 98 L104 120 L112 138 L18 132 Z',
    fill: WHITE, stroke: GOLD, 'stroke-width': 2, 'stroke-linejoin': 'round'
  }));
  // Right half, nudged apart to read as torn.
  svg.appendChild(el(doc, 'path', {
    d: 'M122 14 L202 20 L202 134 L124 140 L116 118 L130 98 L110 76 L128 54 L112 34 Z',
    fill: WHITE, stroke: GOLD, 'stroke-width': 2, 'stroke-linejoin': 'round'
  }));

  // A few faint ruled lines on each half, like stationery.
  for (let i = 0; i < 3; i++) {
    const y = 48 + i * 22;
    svg.appendChild(el(doc, 'line', { x1: 30, y1: y, x2: 86, y2: y - 2, stroke: NAVY, 'stroke-width': 1, 'stroke-opacity': 0.25 }));
    svg.appendChild(el(doc, 'line', { x1: 140, y1: y, x2: 190, y2: y - 2, stroke: NAVY, 'stroke-width': 1, 'stroke-opacity': 0.25 }));
  }

  // The burgundy dashed tear on top.
  svg.appendChild(el(doc, 'path', {
    d: tear, fill: 'none', stroke: BURGUNDY, 'stroke-width': 2.5,
    'stroke-dasharray': '6 5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
  }));

  return svg;
}
