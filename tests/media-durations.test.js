// media-durations.test.js
//
// R17: the sample MP3 files and every stated duration must match the song the
// current arranger produces, not an older render.
//
// This test is pure: it computes each sample's rendered song duration from
// buildSong() plus the renderer's fixed release tail (RENDER_TAIL_SEC), then
//   - checks media/durations.json records a duration within 0.5 s of that, and
//   - checks every "about N seconds" claim in the public copy (README.md,
//     judges.html, docs/devpost-draft.md) matches the demo arrangement's
//     rendered duration rounded to the nearest second.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { buildSong } from '../src/arrange.js';
import { RENDER_TAIL_SEC } from '../src/instruments.js';
import { SAMPLES } from '../src/samples.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

/** Rendered duration of a sample in seconds: song length plus the release tail. */
function renderedDurationSec(card) {
  return buildSong(card).totalMs / 1000 + RENDER_TAIL_SEC;
}

// The three samples map to the three media files by order.
const EXPECTED_FILES = [
  '01-for-michael.mp3',
  '02-birthday-card.mp3',
  '03-thank-you-note.mp3'
];

const DEMO_DURATION_SEC = renderedDurationSec(SAMPLES[0].card);
const DEMO_ROUNDED = Math.round(DEMO_DURATION_SEC);

test('media/durations.json matches the current arrangement within 0.5 s', () => {
  const manifestPath = join(root, 'media', 'durations.json');
  assert.ok(existsSync(manifestPath), 'media/durations.json must exist');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.ok(manifest && typeof manifest === 'object', 'manifest must be an object');
  const samples = manifest.samples || manifest;

  SAMPLES.forEach((s, i) => {
    const file = EXPECTED_FILES[i];
    const computed = renderedDurationSec(s.card);
    const entry = Array.isArray(samples)
      ? samples.find((e) => e.file === file)
      : samples[file];
    assert.ok(entry != null, `manifest must record ${file}`);
    const recorded = typeof entry === 'number' ? entry : entry.durationSec;
    assert.ok(
      typeof recorded === 'number' && Number.isFinite(recorded),
      `manifest duration for ${file} must be a number`
    );
    assert.ok(
      Math.abs(recorded - computed) <= 0.5,
      `manifest duration for ${file} (${recorded}s) must be within 0.5 s of the current ` +
        `arrangement (${computed.toFixed(3)}s)`
    );
  });
});

test('every "about N seconds" claim matches the demo rounded to the nearest second', () => {
  const files = ['README.md', 'judges.html', 'docs/devpost-draft.md'];
  const re = /about\s+(\d+)\s+seconds/gi;
  let found = 0;
  for (const rel of files) {
    const p = join(root, rel);
    assert.ok(existsSync(p), `${rel} must exist`);
    const text = readFileSync(p, 'utf8');
    let m;
    while ((m = re.exec(text)) !== null) {
      found += 1;
      const n = Number(m[1]);
      assert.equal(
        n,
        DEMO_ROUNDED,
        `${rel} says "about ${n} seconds" but the demo arrangement rounds to ` +
          `${DEMO_ROUNDED} seconds (${DEMO_DURATION_SEC.toFixed(3)}s)`
      );
    }
  }
  assert.ok(found > 0, 'expected at least one "about N seconds" claim in the public copy');
});
