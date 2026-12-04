// ornament.js
//
// Original rococo ornament drawn in code as SVG, built with DOM methods only.
// Nothing here carries user text, so these are fixed decorations in the
// Versailles palette: gilt frames and corner scrolls, a jewelled gilt music box
// with an animated comb and cylinder, and a wax seal. Every path and gradient
// is authored here; no third-party artwork, icon set, or font is used.
//
// All gold fills use a gilt gradient (bright gilt #C9A227 to deep gilt #B08D33
// to gold #8A6D1D) so the metal reads as light catching a bevel.

const SVG_NS = 'http://www.w3.org/2000/svg';

const NAVY = '#1A2238';
const GOLD = '#8A6D1D';
const GILT = '#C9A227';
const DEEP_GILT = '#B08D33';
const BURGUNDY = '#6E1423';
const IVORY = '#FBF6EC';
const WHITE = '#FFFFFF';

function el(doc, name, attrs = {}) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

let gradientSeq = 0;

// A reusable vertical gilt gradient. Returns the id to reference as fill.
function giltGradient(doc, defs, id) {
  const grad = el(doc, 'linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.appendChild(el(doc, 'stop', { offset: '0%', 'stop-color': GILT }));
  grad.appendChild(el(doc, 'stop', { offset: '45%', 'stop-color': DEEP_GILT }));
  grad.appendChild(el(doc, 'stop', { offset: '100%', 'stop-color': GOLD }));
  defs.appendChild(grad);
  return `url(#${id})`;
}

// One rococo corner flourish drawn inside a small unit box, origin at the inner
// corner pointing down-right. The caller rotates and translates it to each
// corner and may scale it. It is a compact C-scroll with a short leaf sprig and
// a jewel, sized to hug the corner without crossing into the card's text.
//
// The geometry is declared once in CORNER_SCROLL_PARTS so both the drawing and
// cornerScrollBounds() read the same source. Each path's `d` and each jewel is
// the authored shape; the bounds come from the real point and control-point
// coordinates (a cubic bezier stays inside the convex hull of its control
// points, so using every coordinate gives a conservative, never-too-small box).
const CORNER_SCROLL_PARTS = {
  paths: [
    // Compact C-scroll curl at the corner.
    { d: 'M3 3 C 3 14, 14 3, 20 6 C 14 7, 11 11, 10 16 C 9 11, 6 9, 2 10 C 7 8, 8 6, 3 3 Z', strokeWidth: 0.5 },
    // Short leaf sprig along the top edge.
    { d: 'M20 6 C 27 4.5, 34 6, 40 4.5 C 33 8, 27 7.5, 21 9 Z', strokeWidth: 0.4 },
    // Short leaf sprig down the side edge.
    { d: 'M6 10 C 4.5 17, 6 24, 4.5 31 C 8 24, 7.5 17, 9 11 Z', strokeWidth: 0.4 }
  ],
  jewel: { cx: 4, cy: 4, r: 1.8, strokeWidth: 0.5 }
};

// Pull every numeric coordinate pair out of a path `d` string (commands and
// commas are ignored; coordinates come in x y pairs).
function pathPoints(d) {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const pts = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  return pts;
}

/**
 * Every authored point of one corner flourish in its own unit space (scale 1),
 * before any transform: the path coordinates and control points (with stroke
 * half-widths added) and the jewel circle extremes. A layout check can apply
 * the element's real transform to each of these points to get the true,
 * rendered keep-out region, point by point, instead of a pre-scaled box.
 *
 * @returns {Array<[number, number]>}
 */
export function cornerScrollPoints() {
  const pts = [];
  for (const p of CORNER_SCROLL_PARTS.paths) {
    const hw = p.strokeWidth / 2;
    for (const [x, y] of pathPoints(p.d)) {
      pts.push([x - hw, y - hw]);
      pts.push([x + hw, y + hw]);
      pts.push([x - hw, y + hw]);
      pts.push([x + hw, y - hw]);
    }
  }
  const j = CORNER_SCROLL_PARTS.jewel;
  const jr = j.r + j.strokeWidth / 2;
  pts.push([j.cx - jr, j.cy - jr]);
  pts.push([j.cx + jr, j.cy + jr]);
  pts.push([j.cx - jr, j.cy + jr]);
  pts.push([j.cx + jr, j.cy - jr]);
  return pts;
}

/**
 * Bounding box of one corner flourish in its own unit space at a given scale,
 * before the corner translate and rotate. Computed from the real path points,
 * control points, and the jewel circle (with stroke half-widths added), so a
 * layout test can place the actual keep-out region.
 *
 * @param {number} [scale]
 * @returns {{minX:number, minY:number, maxX:number, maxY:number}}
 */
export function cornerScrollBounds(scale = 1) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const include = (x, y) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const p of CORNER_SCROLL_PARTS.paths) {
    const hw = p.strokeWidth / 2;
    for (const [x, y] of pathPoints(p.d)) {
      include(x - hw, y - hw);
      include(x + hw, y + hw);
    }
  }
  const j = CORNER_SCROLL_PARTS.jewel;
  const jr = j.r + j.strokeWidth / 2;
  include(j.cx - jr, j.cy - jr);
  include(j.cx + jr, j.cy + jr);
  return { minX: minX * scale, minY: minY * scale, maxX: maxX * scale, maxY: maxY * scale };
}

function cornerScroll(doc, giltFill, scale = 1) {
  const g = el(doc, 'g', scale === 1 ? {} : { transform: `scale(${scale})` });
  for (const p of CORNER_SCROLL_PARTS.paths) {
    g.appendChild(el(doc, 'path', {
      d: p.d, fill: giltFill, stroke: GOLD, 'stroke-width': p.strokeWidth
    }));
  }
  const j = CORNER_SCROLL_PARTS.jewel;
  g.appendChild(el(doc, 'circle', {
    cx: j.cx, cy: j.cy, r: j.r, fill: BURGUNDY, stroke: GOLD, 'stroke-width': j.strokeWidth
  }));
  return g;
}

/**
 * Build a rococo gilt frame that fills a given SVG viewBox: a double gold rule
 * with a rococo scroll at each corner. Returns a <g> to drop into an existing
 * SVG, plus it registers its gradient in the supplied defs element.
 *
 * @param {Document} doc
 * @param {SVGElement} defs a <defs> already appended to the target svg
 * @param {{width:number,height:number,inset?:number}} box
 * @returns {SVGGElement}
 */
export function buildFrame(doc, defs, box) {
  const { width, height } = box;
  const inset = box.inset != null ? box.inset : 8;
  const ornamentScale = box.ornamentScale != null ? box.ornamentScale : Math.min(width, height) / 220;
  const giltFill = giltGradient(doc, defs, `gilt-frame-${gradientSeq++}`);
  const g = el(doc, 'g', {});

  // Double gold rule rectangle.
  g.appendChild(el(doc, 'rect', {
    x: inset, y: inset, width: width - inset * 2, height: height - inset * 2,
    rx: 6, fill: 'none', stroke: giltFill, 'stroke-width': 2
  }));
  g.appendChild(el(doc, 'rect', {
    x: inset + 2.5, y: inset + 2.5, width: width - (inset + 2.5) * 2, height: height - (inset + 2.5) * 2,
    rx: 4, fill: 'none', stroke: GOLD, 'stroke-width': 0.5, 'stroke-opacity': 0.8
  }));

  // Four corner flourishes, rotated to face inward and scaled to the card.
  const corners = [
    { x: inset, y: inset, rot: 0 },
    { x: width - inset, y: inset, rot: 90 },
    { x: width - inset, y: height - inset, rot: 180 },
    { x: inset, y: height - inset, rot: 270 }
  ];
  for (const c of corners) {
    const scroll = cornerScroll(doc, giltFill, 1);
    // Compose translate, rotate, and scale in one attribute so the scale is
    // not lost. Order matters: position the corner, face it inward, then size
    // it. A layout check parses this exact attribute to get the rendered extent.
    scroll.setAttribute('transform', `translate(${c.x}, ${c.y}) rotate(${c.rot}) scale(${ornamentScale})`);
    g.appendChild(scroll);
  }

  // A small centred crest flourish on the top rule.
  const crestX = width / 2;
  const crestScale = Math.min(1, ornamentScale * 1.4);
  const crest = el(doc, 'g', { transform: `translate(${crestX}, ${inset}) scale(${crestScale})` });
  crest.appendChild(el(doc, 'path', {
    d: 'M-14 2 C -8 -6, 8 -6, 14 2 C 6 0, -6 0, -14 2 Z',
    fill: giltFill, stroke: GOLD, 'stroke-width': 0.5
  }));
  crest.appendChild(el(doc, 'circle', { cx: 0, cy: 0, r: 2.4, fill: BURGUNDY, stroke: GOLD, 'stroke-width': 0.6 }));
  g.appendChild(crest);

  return g;
}

/**
 * Build a wax seal as a standalone SVG group: a burgundy medallion with a gold
 * rim, a pressed monogram "ST", and a tiny gilt sheen. Drawn with DOM methods.
 *
 * @param {Document} doc
 * @param {SVGElement} defs
 * @param {{cx:number,cy:number,r:number}} spec
 * @returns {SVGGElement}
 */
export function buildWaxSeal(doc, defs, spec) {
  const { cx, cy, r } = spec;
  const giltFill = giltGradient(doc, defs, `gilt-seal-${gradientSeq++}`);
  const g = el(doc, 'g', {});

  // Scalloped wax edge: a ring of small bumps.
  const bumps = 18;
  let d = '';
  for (let i = 0; i <= bumps; i++) {
    const a = (i / bumps) * Math.PI * 2;
    const rr = r * (i % 2 === 0 ? 1.06 : 0.98);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + ' ';
  }
  d += 'Z';
  g.appendChild(el(doc, 'path', { d, fill: BURGUNDY, stroke: GOLD, 'stroke-width': 0.6, 'stroke-opacity': 0.5 }));
  // Inner disc with a subtle lighter burgundy sheen.
  g.appendChild(el(doc, 'circle', { cx, cy, r: r * 0.82, fill: BURGUNDY }));
  g.appendChild(el(doc, 'circle', {
    cx: cx - r * 0.22, cy: cy - r * 0.22, r: r * 0.5, fill: WHITE, 'fill-opacity': 0.08
  }));
  // Gold rim ring.
  g.appendChild(el(doc, 'circle', { cx, cy, r: r * 0.72, fill: 'none', stroke: giltFill, 'stroke-width': r * 0.08 }));
  // Pressed monogram ST in gilt.
  const mono = el(doc, 'text', {
    x: cx, y: cy, 'text-anchor': 'middle', 'dominant-baseline': 'central',
    'font-family': '"Cormorant Garamond", Georgia, serif',
    'font-size': r * 0.9, 'font-weight': 600, fill: giltFill
  });
  mono.appendChild(doc.createTextNode('ST'));
  g.appendChild(mono);
  return g;
}

/**
 * Build the on-screen jewelled gilt music box: a gold casket with a jewel, a
 * fixed side-on cylinder whose pins sweep sideways inside a clip to suggest
 * turning, and a comb of teeth that pluck. Motion is driven by CSS classes (see
 * styles/main.css) which are disabled under reduced motion. The drum outline is
 * never rotated in 2D (it is drawn side-on, so a rotation would tumble it).
 *
 * @param {object} [options]
 * @param {Document} [options.document]
 * @returns {SVGElement}
 */
export function buildMusicBox(options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('buildMusicBox requires a DOM document');

  const width = 320;
  const height = 210;
  const svg = el(doc, 'svg', {
    xmlns: SVG_NS, viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'music-box-svg'
  });
  const title = el(doc, 'title', {});
  title.appendChild(doc.createTextNode('A gilded music box'));
  svg.appendChild(title);

  const defs = el(doc, 'defs', {});
  svg.appendChild(defs);
  const giltFill = giltGradient(doc, defs, `gilt-box-${gradientSeq++}`);
  const woodFill = giltGradient(doc, defs, `gilt-box-wood-${gradientSeq++}`);

  // Casket body.
  svg.appendChild(el(doc, 'rect', { x: 36, y: 86, width: 248, height: 96, rx: 10, fill: woodFill, stroke: GOLD, 'stroke-width': 2 }));
  // Open lid (raised, angled).
  const lid = el(doc, 'g', { class: 'music-box-lid' });
  lid.appendChild(el(doc, 'path', {
    d: 'M36 86 L60 44 L300 44 L284 86 Z', fill: giltFill, stroke: GOLD, 'stroke-width': 2, 'stroke-linejoin': 'round'
  }));
  // A mirror panel inside the lid (hall of mirrors).
  lid.appendChild(el(doc, 'path', { d: 'M70 54 L292 54 L278 80 L58 80 Z', fill: '#C9D8E4', 'fill-opacity': 0.5, stroke: GOLD, 'stroke-width': 0.6 }));
  svg.appendChild(lid);

  // Gold trim band on the body. The keyhole disc that used to sit under the
  // drum is removed: it showed slightly under the drum and broke the clean
  // casket face, so nothing is drawn there now (R18.3).
  svg.appendChild(el(doc, 'rect', { x: 36, y: 96, width: 248, height: 6, fill: giltFill }));
  // A ruby jewel on the front.
  svg.appendChild(el(doc, 'circle', { cx: 210, cy: 150, r: 7, fill: BURGUNDY, stroke: giltFill, 'stroke-width': 2 }));
  svg.appendChild(el(doc, 'circle', { cx: 112, cy: 150, r: 5, fill: '#E8C8C8', stroke: giltFill, 'stroke-width': 1.5 }));

  // The mechanism sits above the body, behind the lid: a cylinder with pins and
  // a comb. Put them in a group so they read as the works.
  const works = el(doc, 'g', { transform: 'translate(0,0)' });

  // Comb: a gold spine with teeth of varied length, to the right of the cylinder.
  const comb = el(doc, 'g', { class: 'music-box-comb' });
  comb.appendChild(el(doc, 'rect', { x: 196, y: 92, width: 6, height: 70, fill: giltFill, stroke: GOLD, 'stroke-width': 0.6 }));
  const teeth = [34, 40, 30, 44, 36, 48, 32, 42, 28];
  teeth.forEach((len, i) => {
    const y = 96 + i * 7;
    const tooth = el(doc, 'rect', {
      x: 202, y: y, width: len, height: 2.6, rx: 1.3, fill: giltFill, stroke: GOLD, 'stroke-width': 0.4,
      class: 'comb-tooth'
    });
    comb.appendChild(tooth);
  });

  // Cylinder: a side-on gold drum. The drum outline stays fixed; the sense of
  // turning comes from the pin rows sweeping sideways inside a clip that matches
  // the drum, never a 2D rotation of the whole drum (which would tumble it end
  // over end, since the drum is drawn side-on).
  const cyl = el(doc, 'g', { class: 'music-box-cylinder' });
  const drumCx = 130, drumCy = 128, drumRx = 60, drumRy = 30;
  // A clipPath shaped like the drum, so the moving pins stay within its outline.
  const clipId = `drum-clip-${gradientSeq++}`;
  const clip = el(doc, 'clipPath', { id: clipId });
  clip.appendChild(el(doc, 'ellipse', { cx: drumCx, cy: drumCy, rx: drumRx, ry: drumRy }));
  defs.appendChild(clip);
  // Drum body and end cap (fixed outline).
  cyl.appendChild(el(doc, 'ellipse', { cx: drumCx, cy: drumCy, rx: drumRx, ry: drumRy, fill: woodFill, stroke: GOLD, 'stroke-width': 1.5 }));
  cyl.appendChild(el(doc, 'ellipse', { cx: 70, cy: drumCy, rx: 10, ry: drumRy, fill: giltFill, stroke: GOLD, 'stroke-width': 1 }));
  // Pins arranged in a grid, inside a static wrapper that carries the drum clip
  // so the clip itself never moves. The inner group carries the pin-sweep
  // animation (class music-box-pins) and sweeps sideways to suggest the drum
  // turning; because the clip sits on the static wrapper and not on the moving
  // group, the pins stay inside the fixed drum outline. The pins alternate a
  // 3-unit vertical stagger between odd and even columns, so the pin pattern
  // repeats every two columns (a period of 30 px at a 15 px spacing). The sweep
  // distance (see styles/main.css) is that full two-column period, and 13
  // columns at 15 px span from before the drum's left edge to past its right
  // edge so the drum stays full through the whole sweep. Because the sweep is a
  // whole pattern period, the frame at the end of the loop matches the first
  // frame exactly: every pin lands where a pin sat at the start (R19.1).
  const pinClip = el(doc, 'g', { class: 'music-box-pin-clip', 'clip-path': `url(#${clipId})` });
  const pins = el(doc, 'g', { class: 'music-box-pins' });
  const PIN_SPACING = 15; // px; two of these (30 px) equal the pin-sweep translate distance in CSS
  const PIN_COLUMNS = 13; // span 55..235, covering the drum (70..190) plus a full period each side through the sweep
  const PIN_START_X = 55;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < PIN_COLUMNS; col++) {
      const px = PIN_START_X + col * PIN_SPACING;
      const py = 108 + row * 10 + (col % 2) * 3;
      pins.appendChild(el(doc, 'circle', { cx: px, cy: py, r: 1.6, fill: GOLD }));
    }
  }
  pinClip.appendChild(pins);
  cyl.appendChild(pinClip);
  works.appendChild(cyl);
  works.appendChild(comb);
  svg.appendChild(works);

  // Gold feet.
  svg.appendChild(el(doc, 'rect', { x: 48, y: 182, width: 18, height: 10, rx: 3, fill: giltFill }));
  svg.appendChild(el(doc, 'rect', { x: 254, y: 182, width: 18, height: 10, rx: 3, fill: giltFill }));

  return svg;
}
