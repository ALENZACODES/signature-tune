// screenshot-dimensions.test.js
//
// R15.13: every judges-page image width/height attribute must match the real
// pixel dimensions of the PNG file it points at. This reads the PNG headers
// (IHDR width/height are big-endian 32-bit integers at byte offsets 16 and 20)
// and compares them to the attributes in judges.html.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const html = readFileSync(join(root, 'judges.html'), 'utf8');

function pngSize(path) {
  const buf = readFileSync(path);
  assert.equal(buf.slice(1, 4).toString('latin1'), 'PNG', `${path} is a PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// Pull every <img> with a local png src plus width and height.
const imgRe = /<img\s+src="([^"]+\.png)"\s+width="(\d+)"\s+height="(\d+)"/g;

test('every local PNG image declares its real dimensions', () => {
  let found = 0;
  let m;
  while ((m = imgRe.exec(html)) !== null) {
    const [, src, w, h] = m;
    if (src.startsWith('http')) continue;
    found += 1;
    const size = pngSize(join(root, src));
    assert.equal(Number(w), size.width, `${src} width attribute matches file`);
    assert.equal(Number(h), size.height, `${src} height attribute matches file`);
  }
  assert.ok(found >= 6, `found ${found} local images to check`);
});
