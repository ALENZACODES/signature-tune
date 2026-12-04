// check-public-copy.mjs
//
// Read-only mechanical checker for public project files. It reports copy and
// brand violations and exits 1 when any are found. It never modifies files.
//
// Checks:
//   - em dashes or en dashes in prose
//   - literal backslash-n sequences shown as visible copy
//   - the trademarked two-letter scan-code name outside the README notice
//   - names of any AI tool, model, company, or assistant other than Kiro
//   - university names
//   - colours outside the approved Versailles palette (ivory, white, navy,
//     muted navy, gold, gilt tones, burgundy, and the rose/powder-blue/sage
//     decorative washes); rgba() tints and gradients of these are allowed
//     because they reference the same approved hex literals
//   - author names other than John Khan
//
// It scans public files (index.html, judges.html, README.md, KIRO.md, styles/,
// src/, and any .svg) and skips vendor/ and node_modules/.
//
// The banned tool, institution, and author names, and the trademarked scan-code
// name, are stored only as SHA-256 hex digests of their lowercased form (and,
// for the trademark, its exact capitalized form). This keeps the repository
// from naming any other development tool, model, company, or assistant in
// readable text. At check time each public file is tokenized into words and
// short adjacent phrases, those tokens are hashed with the same function, and
// the digests are compared.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

// Scan root. Defaults to the repository root (the parent of scripts/), but can
// be overridden with --root=DIR or the CHECK_PUBLIC_COPY_ROOT env var so the
// checker can be exercised against a fixture directory outside the repository.
const DEFAULT_ROOT = fileURLToPath(new URL('..', import.meta.url));

function resolveRoot() {
  const flag = process.argv.find((a) => a.startsWith('--root='));
  if (flag) return flag.slice('--root='.length);
  if (process.env.CHECK_PUBLIC_COPY_ROOT) return process.env.CHECK_PUBLIC_COPY_ROOT;
  return DEFAULT_ROOT;
}

const ROOT = resolveRoot();

const SKIP_DIRS = new Set(['vendor', 'node_modules', '.git', '.kiro', 'tests', 'scripts', 'evidence']);

// Files and directories that count as authored public copy.
const PUBLIC_ROOT_FILES = ['index.html', 'judges.html', 'README.md', 'KIRO.md'];
const PUBLIC_DIRS = ['styles', 'src'];

const README = 'README.md';

function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

// Trademarked two-letter scan-code name, stored as SHA-256 digests of its exact
// capitalized brand forms. The trademark check is case-sensitive: the branded
// uppercase word "QR", the "QR Code" / "QR-Code" phrase, and the joined
// "QRCode" form are flagged, but lowercase code identifiers that contain the
// letters (for example the vendored library's "qrcode" import and the "qr"
// local variable in src/scan-code.js) are not the brand and stay unflagged.
// Those identifiers live in src/ only and never in interface copy.
const TRADEMARK_HASHES = new Set([
  'a439fba430a33b87ab005d350187fb06e2d7e8ff35d3d029ad4f09cec942ada0', // QR
  '5a779155eadaaa3b21f6dd7a5d95e02a389edafbb2c1b00e1b3ecdf19892315a', // QR Code
  '1825105041a8e61e5e571dd253de41ca02cedee33f6efd731f868b1a1ca44616', // QR-Code
  '3e6029dd5452523218794f5459b8dac1dd5dee008600bb2a02868ebbbd4dab5d', // QRCode
]);

// Banned assistant, model, company, and tool names (Kiro is allowed). The list
// is stored only as SHA-256 digests of the lowercased names, so this checker,
// and therefore the repository, never spells out any other development tool,
// model, company, or assistant in readable text. It covers the same 19 names as
// the earlier plain-text list; some are single words and two are two-word
// phrases.
const DISALLOWED_TOOL_HASHES = new Set([
  '3ea125d0bff386e6754b3782b300016fc79a9cf8f8669c0a5c3db64467ddb681', // 1 word
  '60965168ce762e949600281ba6d01fee136e5b6e8257b1f216f9025ed324474c', // 1 word
  '1b1ae706971632ada5f6db3654eda45148f24fac0f7abc55c19565494a5361da', // 1 word
  'b7a292cfae494a7862c3a37a0731e53a3212a3dd59e9e276e460a0a97f9fa83c', // 1 word
  'e408ee3d83092ec7f7418c8430df349d62d43b57195888fb7609daf4ff22b368', // 1 word
  '88935407039ab8e18cf2f7bd1611c314e5187d99403ccb7c2d44dcded189c862', // 1 word
  '7d3194f79e645c42e4396dda38be04766810ec6a00d00aced3ffc2a0a1f1a9ef', // 1 word
  'c857d09db23e6822e3600bc06ad8d58f92ed62bc8efd81c753f77048662cb97d', // 1 word
  'c70eca6b0f88f44d81a41311647e50fda1ac454ec04ffd442b0eb4743a993131', // 1 word
  '5d72436256ada53828b51895a94bb8489e9f1ac4fe937a8024ef1594e7045ff6', // 1 word
  '9058f79c893a1d7e20b13009b95b9cf3211478a91a47e2ad65bdfedad6fc98f4', // 1 word
  'fc5a1047f5919892fcdf8aa79ea5d6bb6531b5c176939ef0110906cb225941c1', // 1 word
  '920510199770f4d65cb8aaa2cd12bdb2b8c37f5b3907c50a734a0e3409da2823', // 1 word
  '46a4eebd20d881ecfc0ecb54f6d8346524fadb143726d256b1a045303fc67717', // 1 word
  '0ac0192d441f96da3a4a3174330c3a74e034a3a4704fded0e87515d1a97c19dc', // 1 word
  '97f128115e33c7693db6156c493d1fcbe0ebf4a870b6b49cd4b6b865233f7725', // 1 word
  '5792d2981981be5a2677cd353db6f55cd9d2779570061ae8d86176635b3cc745', // 1 word
  '5e650e77fb06e0a8f0c97359e939b86df7940dd1a48d567d8c96d61229e88ebc', // 1 word
  'd51588dc77f0efec956de6e8118ecedc62a6c1009b249aa1bfbd91340805dd3c', // 2 words
  'b47a48e62b24e6a7470ef084931bc84937630bce83bd8f71878902e0cd8e2e0e', // 2 words
  '6f7ac1823da81d2e52d1a1549ee69c85bbf8bb56d06682849e7c09da2785ce3b', // 1 word
]);

// Banned institution hints, stored as lowercased SHA-256 digests. Covers the
// same four hints as the earlier plain-text list, including one three-word
// phrase, so the tokenizer builds phrases of up to three words below.
const DISALLOWED_INSTITUTION_HASHES = new Set([
  'adba6c0ec8a8d89efb03de642427a09302fa4f7474989ecf33fd545a30d2ff5b', // 1 word
  '776af9401679287d8d332e26e99062919d58a135f4ef5ba85d4ec981b50f58ae', // 1 word
  'df23d81d70552b86d23782c4fa3cf550097fd1395ac0a924a3b0a993c1b02a43', // 3 words
  '2b2bfcb8c9b79c905f7a06f16c6ad9eb98af46cf5eda4af0e3b4bc821552dfdd', // 1 word
]);

// Banned author-like attributions (the approved author is John Khan), stored as
// lowercased SHA-256 digests.
const DISALLOWED_AUTHOR_HASHES = new Set([
  'ed37d99b1445238af3386f81a77a2caf3fffc0cd610be39b4f3ba53943dc66bf', // 2 words
  '94890005f3b2117a353da7260259531878cae4f541bf59998511887d1f0221a5', // 2 words
  '32ddaf65cc3aa8d3e6eda3ca2da7c18b71e169e9aa444cccb479c9ca759dd095', // 2 words
  '822b33ad87c148a0a20a5ba7cd5ebcaa68d36a18e7aad165554903f52ca82757', // 1 word
]);

// Largest phrase length (in words) among the hashed name sets. The tokenizer
// builds adjacent phrases up to this length so multi-word names stay covered.
const MAX_NAME_PHRASE_WORDS = 3;

// Approved palette (only these colour literals may appear). The Versailles
// palette: ivory and white surfaces, navy and muted-navy ink, gold and the
// brighter gilt ornament tones, burgundy accents, and the rose, powder-blue,
// and sage decorative washes. rgba() tints and linear-gradient() blends in the
// CSS reference these same literals, so allowing the hex values here covers the
// gradients and tints too. Plain black is kept for neutral shadows.
const APPROVED_HEX = new Set([
  '#fbf6ec', // ivory (page background)
  '#ffffff', '#fff', // white (card surface, scan-code light)
  '#1a2238', // navy ink
  '#4a5270', // muted navy (secondary text)
  '#8a6d1d', // gold text and fine rules
  '#c9a227', // bright gilt (ornament only)
  '#b08d33', // deep gilt (ornament only)
  '#6e1423', // burgundy
  '#e8c8c8', // soft rose (decorative wash)
  '#c9d8e4', // powder blue (decorative wash)
  '#bfc9a8', // sage (decorative wash)
  '#000', '#000000' // neutral shadow black
]);
// Any hex colour literal.
const HEX_COLOR = /#[0-9a-fA-F]{3,8}\b/g;

const violations = [];

function addViolation(file, line, message, snippet) {
  violations.push({ file, line, message, snippet });
}

function isProseLine(line) {
  return line.trim().length > 0;
}

/**
 * Build lowercased word tokens and adjacent phrases (1..maxWords words, joined
 * by a single space) from a line. Tokens keep internal hyphens so a hyphenated
 * name survives as a single word; surrounding punctuation is dropped.
 */
function nameGrams(line, maxWords) {
  const words = line.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  const grams = new Set();
  for (let i = 0; i < words.length; i++) {
    let phrase = words[i];
    grams.add(phrase);
    for (let n = 2; n <= maxWords && i + n - 1 < words.length; n++) {
      phrase += ' ' + words[i + n - 1];
      grams.add(phrase);
    }
  }
  return grams;
}

/**
 * Build case-sensitive letter tokens and adjacent two-word phrases for the
 * trademark check. For each adjacent pair both the space-joined and the
 * hyphen-joined form are produced so "QR Code" and "QR-Code" are both covered;
 * "QR" and the joined "QRCode" appear as single tokens.
 */
function trademarkGrams(line) {
  const words = line.match(/[A-Za-z]+/g) || [];
  const grams = new Set();
  for (let i = 0; i < words.length; i++) {
    grams.add(words[i]);
    if (i + 1 < words.length) {
      grams.add(words[i] + ' ' + words[i + 1]);
      grams.add(words[i] + '-' + words[i + 1]);
    }
  }
  return grams;
}

/** Collect public files to scan. */
function collectFiles() {
  const files = [];
  for (const f of PUBLIC_ROOT_FILES) {
    const p = join(ROOT, f);
    if (existsSync(p)) files.push(p);
  }
  for (const dir of PUBLIC_DIRS) {
    const p = join(ROOT, dir);
    if (existsSync(p)) walk(p, files);
  }
  // Any .svg anywhere outside skipped directories.
  walk(ROOT, files, true);
  // De-duplicate.
  return [...new Set(files)];
}

function walk(dir, files, svgOnly = false) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      walk(full, files, svgOnly);
    } else if (st.isFile()) {
      if (svgOnly) {
        if (extname(full).toLowerCase() === '.svg') files.push(full);
      } else {
        files.push(full);
      }
    }
  }
}

function checkFile(file) {
  const rel = relative(ROOT, file);
  const isReadme = basename(file) === README;
  let content;
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    return;
  }
  const lines = content.split(/\r?\n/);

  lines.forEach((line, i) => {
    const lineNo = i + 1;

    // Em dash (U+2014) or en dash (U+2013) in prose.
    if (isProseLine(line) && (line.includes('\u2014') || line.includes('\u2013'))) {
      addViolation(rel, lineNo, 'em or en dash in prose', line.trim());
    }

    // Literal backslash-n shown as visible copy (an escaped line-break sequence
    // that would render as text). Match a backslash followed by n or r that is
    // not a real newline.
    if (/\\[nr]/.test(line)) {
      addViolation(rel, lineNo, 'literal escaped line-break sequence in copy', line.trim());
    }

    // Trademarked two-letter scan-code name outside the README trademark notice.
    if (!isReadme) {
      for (const gram of trademarkGrams(line)) {
        if (TRADEMARK_HASHES.has(sha256(gram))) {
          addViolation(rel, lineNo, 'trademarked scan-code name outside README', line.trim());
          break;
        }
      }
    }

    // Disallowed tool, institution, and author names, matched by hashing
    // lowercased word tokens and short adjacent phrases.
    const grams = nameGrams(line, MAX_NAME_PHRASE_WORDS);
    let toolHit = false;
    let instHit = false;
    let authorHit = false;
    for (const gram of grams) {
      const digest = sha256(gram);
      if (!toolHit && DISALLOWED_TOOL_HASHES.has(digest)) {
        addViolation(rel, lineNo, 'names a tool other than Kiro', line.trim());
        toolHit = true;
      }
      if (!instHit && DISALLOWED_INSTITUTION_HASHES.has(digest)) {
        addViolation(rel, lineNo, 'names an institution', line.trim());
        instHit = true;
      }
      if (!authorHit && DISALLOWED_AUTHOR_HASHES.has(digest)) {
        addViolation(rel, lineNo, 'names an author other than John Khan', line.trim());
        authorHit = true;
      }
    }

    // Colours outside the approved palette.
    const hexMatches = line.match(HEX_COLOR);
    if (hexMatches) {
      for (const hex of hexMatches) {
        if (!APPROVED_HEX.has(hex.toLowerCase())) {
          addViolation(rel, lineNo, `colour outside the approved palette: "${hex}"`, line.trim());
        }
      }
    }
  });
}

function main() {
  const files = collectFiles();
  for (const file of files) {
    checkFile(file);
  }

  if (violations.length === 0) {
    console.log(`check-public-copy: scanned ${files.length} public file(s); no violations.`);
    process.exit(0);
  }

  console.error(`check-public-copy: ${violations.length} violation(s) found.\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}  ${v.message}`);
    console.error(`    ${v.snippet}`);
  }
  process.exit(1);
}

main();
