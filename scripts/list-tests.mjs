// list-tests.mjs
//
// Lists every test file under tests/ (files ending in .test.js), one per line,
// so a caller can pass them explicitly to the Node test runner. The Node 20
// test runner does not expand a quoted "tests/**/*.test.js" glob, so CI and the
// npm test script list the files explicitly through this script instead.
//
// Usage:
//   node --test $(node scripts/list-tests.mjs)
//
// Exits non-zero with a message on stderr when no test files are found, so a
// run that would otherwise report zero tests fails loudly.

import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const testsDir = join(root, 'tests');

const files = readdirSync(testsDir)
  .filter((name) => name.endsWith('.test.js'))
  .sort()
  .map((name) => relative(root, join(testsDir, name)));

if (files.length === 0) {
  process.stderr.write('list-tests: no test files found under tests/\n');
  process.exit(1);
}

process.stdout.write(files.join('\n') + '\n');
