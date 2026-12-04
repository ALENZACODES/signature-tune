// scan-code.js
//
// Thin wrapper over the vendored MIT scan-code encoder (vendor/qrcode.mjs by
// Kazuhiko Arase). It produces a scan-code matrix for a link in byte mode at
// medium error correction, choosing the smallest version that fits up to
// version 15, and it draws the matrix as SVG with explicit fills using DOM
// methods. It also exposes the capacity check used before a card is printable.

import qrcode from '../vendor/qrcode.mjs';

// Encoder settings fixed by the design.
export const ERROR_CORRECTION = 'M'; // medium
export const MAX_VERSION = 15;
// Version 15 holds a 77 by 77 module matrix before the quiet zone.
export const MAX_MODULE_COUNT = 77;
// At least four white modules on each side form the quiet zone.
export const QUIET_ZONE_MODULES = 4;

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Build a scan-code matrix for the given text.
 *
 * Tries byte mode at medium error correction from version 1 upward and returns
 * the smallest version (at most 15) whose matrix encodes the text. The encoder
 * throws when the text does not fit a given version, so a version that does not
 * throw and stays within the module ceiling is accepted.
 *
 * @param {string} text the complete canonical URL
 * @returns {{ok: true, matrix: boolean[][], moduleCount: number, version: number} | {ok: false}}
 */
export function makeMatrix(text) {
  for (let version = 1; version <= MAX_VERSION; version++) {
    try {
      const qr = qrcode(version, ERROR_CORRECTION);
      qr.addData(text, 'Byte');
      qr.make();
      const moduleCount = qr.getModuleCount();
      if (moduleCount > MAX_MODULE_COUNT) {
        // Should not happen within version 15, but guard anyway.
        continue;
      }
      const matrix = [];
      for (let r = 0; r < moduleCount; r++) {
        const row = [];
        for (let c = 0; c < moduleCount; c++) {
          row.push(qr.isDark(r, c));
        }
        matrix.push(row);
      }
      return { ok: true, matrix, moduleCount, version };
    } catch {
      // This version was too small; try the next one.
      continue;
    }
  }
  return { ok: false };
}

/**
 * Capacity check used before printing. Reports whether the text encodes within
 * the version-15, 77 by 77 ceiling in byte mode at medium error correction.
 * @param {string} text the complete canonical URL
 * @returns {{ok: true, moduleCount: number, version: number} | {ok: false}}
 */
export function checkCapacity(text) {
  const result = makeMatrix(text);
  if (!result.ok) {
    return { ok: false };
  }
  return { ok: true, moduleCount: result.moduleCount, version: result.version };
}

/**
 * Draw a scan-code matrix as an SVG element using DOM methods only.
 *
 * The matrix sits on a solid white surface with a quiet zone of white modules
 * on every side. Dark modules are drawn in the given colour (Ink Blue by
 * default). Nothing is drawn inside the quiet zone. Requires a DOM document; in
 * the browser pass `document`.
 *
 * @param {boolean[][]} matrix
 * @param {object} [options]
 * @param {Document} [options.document] DOM document (defaults to global document)
 * @param {number} [options.moduleSize] pixel size of each module
 * @param {string} [options.darkColor] fill for dark modules
 * @param {string} [options.lightColor] fill for the surface
 * @returns {SVGElement}
 */
export function matrixToSvg(matrix, options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('matrixToSvg requires a DOM document');
  }
  const moduleSize = options.moduleSize || 4;
  const darkColor = options.darkColor || '#011F5B';
  const lightColor = options.lightColor || '#FFFFFF';
  const count = matrix.length;
  const quiet = QUIET_ZONE_MODULES;
  const totalModules = count + quiet * 2;
  const size = totalModules * moduleSize;

  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('shape-rendering', 'crispEdges');

  // Solid white surface, including the quiet zone.
  const background = doc.createElementNS(SVG_NS, 'rect');
  background.setAttribute('x', '0');
  background.setAttribute('y', '0');
  background.setAttribute('width', String(size));
  background.setAttribute('height', String(size));
  background.setAttribute('fill', lightColor);
  svg.appendChild(background);

  // Dark modules, offset by the quiet zone.
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        const rect = doc.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', String((c + quiet) * moduleSize));
        rect.setAttribute('y', String((r + quiet) * moduleSize));
        rect.setAttribute('width', String(moduleSize));
        rect.setAttribute('height', String(moduleSize));
        rect.setAttribute('fill', darkColor);
        svg.appendChild(rect);
      }
    }
  }

  return svg;
}

/**
 * Convenience: build the SVG scan code for a link, or return an error.
 * @param {string} text the complete canonical URL
 * @param {object} [options] same options as matrixToSvg
 * @returns {{ok: true, svg: SVGElement, moduleCount: number, version: number} | {ok: false}}
 */
export function scanCodeSvg(text, options = {}) {
  const result = makeMatrix(text);
  if (!result.ok) {
    return { ok: false };
  }
  const svg = matrixToSvg(result.matrix, options);
  return { ok: true, svg, moduleCount: result.moduleCount, version: result.version };
}
