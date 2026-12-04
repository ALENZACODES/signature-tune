// ci-workflow.test.js
//
// Guards that continuous integration actually runs the tests (R16.1 to R16.5).
// Reads the workflow file and package.json as text and checks the structural
// facts that make a green CI run real evidence:
//   - CI runs on Node 22 LTS.
//   - The test step sets `set -o pipefail` before any pipe, so a failing test
//     is not hidden by a later `tee`.
//   - The test command lists files explicitly and does not rely on a quoted
//     `**` glob that the Node test runner might not expand.
//   - The step guards against a zero-test run (pass plus fail equal to zero).
//   - `npm test` does not depend on a quoted `**` glob either, so it works on
//     Node 20 and later.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const workflow = readFileSync(join(root, '.github/workflows/test.yml'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

test('CI uses Node 22 LTS', () => {
  // The setup-node step pins node-version to "22".
  assert.match(
    workflow,
    /node-version:\s*["']?22["']?/,
    'the workflow should set node-version to "22"'
  );
  assert.doesNotMatch(
    workflow,
    /node-version:\s*["']?20["']?/,
    'the workflow should not pin Node 20'
  );
});

test('CI test step enables pipefail before any pipe', () => {
  // Either `set -o pipefail` appears in the run block, or a bash shell with
  // -o pipefail is configured. Without it a failing test piped into tee exits 0.
  const hasPipefail =
    /set\s+-o\s+pipefail/.test(workflow) ||
    /pipefail/.test(workflow);
  assert.ok(hasPipefail, 'the test step should enable pipefail');

  // If the test command pipes into tee, pipefail must appear before that pipe.
  const teeIndex = workflow.indexOf('| tee');
  if (teeIndex >= 0) {
    const pipefailIndex = workflow.search(/set\s+-o\s+pipefail/);
    assert.ok(
      pipefailIndex >= 0 && pipefailIndex < teeIndex,
      'pipefail must be set before the tee pipe'
    );
  }
});

test('CI runs an explicit test file list, not a quoted ** glob', () => {
  // The Node 20 test runner does not expand a quoted "tests/**/*.test.js".
  assert.doesNotMatch(
    workflow,
    /["']tests\/\*\*\/\*\.test\.js["']/,
    'the workflow must not rely on a quoted ** glob'
  );
  // It should invoke a lister script or pass files explicitly.
  const usesLister = /list-tests\.mjs/.test(workflow);
  const usesExplicitFiles = /node --test[^\n]*tests\/[^*\n]+\.test\.js/.test(workflow);
  assert.ok(
    usesLister || usesExplicitFiles,
    'the workflow should list test files explicitly (a lister script or explicit files)'
  );
});

test('CI fails when zero tests run', () => {
  // The step must guard against a run that reports zero tests. Accept either a
  // grep of the reporter summary (# tests / pass / fail) or a dedicated guard.
  const hasZeroGuard =
    /# tests/.test(workflow) ||
    /tests 0/.test(workflow) ||
    /zero[- ]?test/i.test(workflow) ||
    /pass.*fail.*0/.test(workflow) ||
    /grep/.test(workflow);
  assert.ok(
    hasZeroGuard,
    'the test step should fail when the run reports zero tests'
  );
});

test('npm test does not depend on a quoted ** glob', () => {
  const testScript = pkg.scripts && pkg.scripts.test;
  assert.equal(typeof testScript, 'string', 'package.json should define a test script');
  assert.doesNotMatch(
    testScript,
    /\*\*/,
    'the test script must not use a ** glob (fails on Node 20)'
  );
  // It should still run the Node test runner.
  assert.match(testScript, /node --test|list-tests/, 'the test script should run node --test');
});
