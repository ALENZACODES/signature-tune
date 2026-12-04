// measure-widths.mjs
//
// Measures the real drawn width of a set of test strings in Cormorant Garamond
// 600 (the card name face) using headless Chrome, and saves the widths per 100
// px of font size to tests/fixtures/real-text-widths.json.
//
// It writes a small HTML page to /tmp that @font-face-loads the vendored
// fonts/cormorant-garamond-600.woff2, draws each test string into a hidden SVG
// <text> at font-size 100, and reads getComputedTextLength() after the font has
// loaded via document.fonts. Chrome is driven over its DevTools pipe
// (--remote-debugging-pipe); no network debugging port is used and ports 9222
// to 9230 are never touched. The /tmp page and the /tmp Chrome profile are
// deleted afterwards.
//
// Run from the repo root:
//   node scripts/measure-widths.mjs

import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const fontPath = resolve(repoRoot, 'fonts/cormorant-garamond-600.woff2');
const fontBytes = readFileSync(fontPath);
const fontDataUrl = 'data:font/woff2;base64,' + fontBytes.toString('base64');

// The test strings, keyed by a stable name used in the fixture JSON.
const STRINGS = {
  'ten-O': 'OOOOOOOOOO',
  'twentyfour-W': 'W'.repeat(24),
  GRANDMOTHER: 'GRANDMOTHER',
  MOHAMMED: 'MOHAMMED',
  'Michael Smith': 'Michael Smith',
  katakana: 'アレクサンドラ',
  cjk: '中文字音楽音楽音楽',
  'twelve-star': '\u2B50'.repeat(12),
  'twelve-watch': '\u231A'.repeat(12),
  'twelve-play': '\u25B6'.repeat(12),
  'twelve-grin': '\u{1F600}'.repeat(12),
  'From Sarah': 'From Sarah'
};

const FONT_SIZE = 100;
const htmlPath = '/tmp/st-measure.html';
const profileDir = '/tmp/st-measure-profile';

// Build the HTML page. Each string gets an SVG <text> at font-size 100; the
// measurement script runs after document.fonts.ready and stores a {key: width}
// object on window.__widths. Text is inserted with textContent, never markup.
function buildHtml() {
  const pairs = JSON.stringify(Object.entries(STRINGS));
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<style>
@font-face {
  font-family: "Cormorant Garamond";
  font-style: normal; font-weight: 600;
  src: url("${fontDataUrl}") format("woff2");
}
#stage { position: absolute; left: -9999px; top: -9999px; }
#stage text { font-family: "Cormorant Garamond"; font-weight: 600; }
</style></head>
<body>
<svg id="stage" xmlns="http://www.w3.org/2000/svg" width="6000" height="2000"></svg>
<script>
window.__widths = null;
(async function () {
  var PAIRS = ${pairs};
  var FONT_SIZE = ${FONT_SIZE};
  var SVG_NS = "http://www.w3.org/2000/svg";
  var stage = document.getElementById("stage");
  var nodes = {};
  for (var i = 0; i < PAIRS.length; i++) {
    var t = document.createElementNS(SVG_NS, "text");
    t.setAttribute("x", "0");
    t.setAttribute("y", String(100 + i * 150));
    t.setAttribute("font-size", String(FONT_SIZE));
    t.textContent = PAIRS[i][1];
    stage.appendChild(t);
    nodes[PAIRS[i][0]] = t;
  }
  try {
    if (document.fonts && document.fonts.load) {
      await document.fonts.load('600 ' + FONT_SIZE + 'px "Cormorant Garamond"');
    }
    if (document.fonts && document.fonts.ready) { await document.fonts.ready; }
  } catch (e) {}
  var widths = {};
  for (var key in nodes) { widths[key] = nodes[key].getComputedTextLength(); }
  window.__widths = widths;
})();
</script></body></html>`;
}

function cleanup() {
  rmSync(htmlPath, { force: true });
  rmSync(profileDir, { recursive: true, force: true });
}

// --- Minimal CDP client over the DevTools pipe (fds 3 and 4) ---
class PipeCDP {
  constructor(child) {
    this.child = child;
    this.toChrome = child.stdio[3];
    this.fromChrome = child.stdio[4];
    this.nextId = 1;
    this.pending = new Map();
    this.sessions = new Map(); // sessionId handlers (unused beyond eval)
    this.buf = '';
    this.fromChrome.on('data', (d) => this._onData(d));
  }

  _onData(d) {
    this.buf += d.toString('utf8');
    let i;
    while ((i = this.buf.indexOf('\0')) >= 0) {
      const raw = this.buf.slice(0, i);
      this.buf = this.buf.slice(i + 1);
      if (!raw) continue;
      let obj;
      try { obj = JSON.parse(raw); } catch { continue; }
      if (obj.id && this.pending.has(obj.id)) {
        const { resolve: res, reject: rej } = this.pending.get(obj.id);
        this.pending.delete(obj.id);
        if (obj.error) rej(new Error(JSON.stringify(obj.error)));
        else res(obj.result);
      }
    }
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const msg = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej });
      this.toChrome.write(JSON.stringify(msg) + '\0');
    });
  }
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function measure() {
  const chrome = process.env.CHROME_BIN || 'google-chrome';
  const child = spawn(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--no-first-run', '--no-default-browser-check', '--no-proxy-server',
    '--disable-background-networking', '--disable-component-update',
    '--remote-debugging-pipe', '--user-data-dir=' + profileDir, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

  const cdp = new PipeCDP(child);
  try {
    // Create a page target and attach to it.
    await cdp.send('Browser.getVersion');
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });

    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);

    // Navigate to the measurement page.
    const fileUrl = 'file://' + htmlPath;
    await cdp.send('Page.navigate', { url: fileUrl }, sessionId);

    // Poll window.__widths until it is populated (fonts loaded, measured).
    let widths = null;
    for (let attempt = 0; attempt < 60 && !widths; attempt++) {
      await sleep(200);
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'window.__widths ? JSON.stringify(window.__widths) : ""',
        returnByValue: true
      }, sessionId);
      const val = r && r.result && r.result.value;
      if (val) widths = JSON.parse(val);
    }
    if (!widths) throw new Error('measurement did not complete (window.__widths stayed null)');
    return widths;
  } finally {
    // Close the browser cleanly over CDP, then make sure the child exits.
    try { await cdp.send('Browser.close'); } catch {}
    await sleep(300);
    if (child.exitCode === null) child.kill();
  }
}

async function main() {
  writeFileSync(htmlPath, buildHtml(), 'utf8');
  const widthsPx = await measure();

  // Measured at font-size 100, so each raw px value is the width per 100 px of
  // font size already.
  const perHundred = {};
  for (const [key, w] of Object.entries(widthsPx)) {
    perHundred[key] = Math.round(w * 1000) / 1000;
  }

  const fixture = {
    note:
      'Real getComputedTextLength() of each test string in Cormorant Garamond 600 ' +
      '(fonts/cormorant-garamond-600.woff2), measured at font-size 100, so each value ' +
      'is the drawn width per 100 px of font size. Multiply by fontSize/100 to get the ' +
      'width at a given font size.',
    measuredWith: 'headless Chrome over the DevTools pipe (--remote-debugging-pipe), getComputedTextLength()',
    fontFile: 'fonts/cormorant-garamond-600.woff2',
    fontSizeMeasuredAt: FONT_SIZE,
    date: new Date().toISOString().slice(0, 10),
    strings: STRINGS,
    widthPer100px: perHundred
  };

  const fixtureDir = resolve(repoRoot, 'tests/fixtures');
  mkdirSync(fixtureDir, { recursive: true });
  const fixturePath = resolve(fixtureDir, 'real-text-widths.json');
  writeFileSync(fixturePath, JSON.stringify(fixture, null, 2) + '\n', 'utf8');
  process.stdout.write('wrote ' + fixturePath + '\n');
  for (const [key, w] of Object.entries(perHundred)) {
    process.stdout.write('  ' + key + ': ' + w + '\n');
  }
}

try {
  await main();
} finally {
  cleanup();
}
