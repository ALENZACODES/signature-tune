// check-public-copy.mjs
//
// Read-only mechanical checker for public project files. It reports copy and
// brand violations and exits 1 when any are found. It never modifies files.
//
// Checks:
//   - em dashes or en dashes in prose
//   - literal backslash-n sequences shown as visible copy
//   - colours outside the approved Versailles palette (ivory, white, navy,
//     muted navy, gold, gilt tones, burgundy, and the rose/powder-blue/sage
//     decorative washes); rgba() tints and gradients of these are allowed
//     because they reference the same approved hex literals
//   - author metadata: when a machine-readable author field is present it must
//     read "John Khan"
//   - the trademarked scan-code name outside the README notice; the trademark
//     text is stored in plain form and only the README is allowed to carry it
//
// It scans public files (index.html, judges.html, README.md, KIRO.md, the
// docs/ and styles/ and src/ directories, media/durations.json, and any .svg)
// and skips vendor/ and node_modules/.
//
// Earlier versions of this script carried hashed lists of banned tool, model,
// company, institution, and author names and compared file tokens against them.
// Those lists were removed: a checker that hides a list of names reads as a tool
// built to conceal other tools, which is the opposite of honest copy. The
// palette, punctuation, author-metadata, and trademark checks do the real work.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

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
const PUBLIC_DIRS = ['styles', 'src', 'docs'];
// Individual public files outside the directories above (for example the
// machine-readable sample-duration manifest the renderer writes).
const PUBLIC_EXTRA_FILES = ['media/durations.json'];

const README = 'README.md';

// The approved project author. A machine-readable author field in a public
// file must read exactly this.
const APPROVED_AUTHOR = 'John Khan';

// Trademarked two-letter scan-code name and its common branded forms, stored in
// plain text. The check is case-sensitive so lowercase code identifiers (the
// vendored "qrcode" import and a "qr" variable in src/scan-code.js) are not the
// brand and stay unflagged. Only the README is allowed to carry the trademark
// notice.
const TRADEMARK_FORMS = new Set(['QR', 'QR Code', 'QR-Code', 'QRCode']);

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
  for (const f of PUBLIC_EXTRA_FILES) {
    const p = join(ROOT, f);
    if (existsSync(p)) files.push(p);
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

    // Trademarked scan-code name outside the README trademark notice.
    if (!isReadme) {
      for (const gram of trademarkGrams(line)) {
        if (TRADEMARK_FORMS.has(gram)) {
          addViolation(rel, lineNo, 'trademarked scan-code name outside README', line.trim());
          break;
        }
      }
    }

    // Author metadata: a machine-readable author field must read "John Khan".
    // Covers HTML <meta name="author" content="..."> and a JSON "author": "..."
    // field (for example in an inline manifest). Prose mentions are not checked.
    const metaAuthor = line.match(/name\s*=\s*["']author["'][^>]*content\s*=\s*["']([^"']*)["']/i);
    if (metaAuthor && metaAuthor[1].trim() !== APPROVED_AUTHOR) {
      addViolation(rel, lineNo, `author metadata is not "${APPROVED_AUTHOR}"`, line.trim());
    }
    const jsonAuthor = line.match(/["']author["']\s*:\s*["']([^"']*)["']/);
    if (jsonAuthor && jsonAuthor[1].trim() !== APPROVED_AUTHOR) {
      addViolation(rel, lineNo, `author metadata is not "${APPROVED_AUTHOR}"`, line.trim());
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
