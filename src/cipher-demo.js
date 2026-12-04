// cipher-demo.js
//
// The interactive cipher demonstration inside the How it works panel. It shows,
// using the real cipher functions at runtime, how each letter of a word maps to
// one canonical note, and that the word can be read back from the canonical
// pitch and duration alone (no character field). The visitor can type a short
// A to Z word and play just those notes with the shared audio engine.
//
// All visitor text is rendered with textContent and DOM node creation only.
// Nothing here uses innerHTML or interprets a string as markup.

import { canonicalPairs, decodeNotes, noteName } from './cipher.js';
import { buildSong } from './arrange.js';

const DEMO_MAX = 12;

/** Keep only A to Z, uppercase, and cap the length. */
function sanitizeWord(raw) {
  const letters = String(raw).toUpperCase().replace(/[^A-Z]/g, '');
  return letters.slice(0, DEMO_MAX);
}

/**
 * Wire the interactive cipher demo.
 *
 * @param {object} deps
 * @param {Document} deps.document
 * @param {() => void} deps.stopOthers stop any other playback before playing
 * @param {(song: object) => Promise<boolean>|boolean} deps.playNotes play a song, resolving/returning whether audio actually started
 * @returns {{render: (word: string) => void}}
 */
export function wireCipherDemo(deps) {
  const doc = deps.document;
  const input = doc.getElementById('cipher-demo-input');
  const rowsHost = doc.getElementById('cipher-demo-rows');
  const recovered = doc.getElementById('cipher-demo-recovered');
  const playBtn = doc.getElementById('cipher-demo-play');
  const note = doc.getElementById('cipher-demo-note');
  if (!input || !rowsHost || !recovered) {
    return { render: () => {} };
  }

  /** Build one labelled row for a letter and its canonical note. */
  function buildRow(letter, pair) {
    const row = doc.createElement('div');
    row.className = 'cipher-row';

    const l = doc.createElement('span');
    l.className = 'cipher-letter';
    l.textContent = letter;

    const n = doc.createElement('span');
    n.className = 'cipher-note';
    n.textContent = 'note ' + noteName(pair.pitch);

    const d = doc.createElement('span');
    d.className = 'cipher-dur';
    d.textContent = pair.duration + ' ms';

    row.appendChild(l);
    row.appendChild(n);
    row.appendChild(d);
    return row;
  }

  /** Render the rows and the recovered line for a word. */
  function render(rawWord) {
    const word = sanitizeWord(rawWord);
    const pairs = canonicalPairs(word);

    rowsHost.replaceChildren();
    for (let i = 0; i < word.length; i++) {
      rowsHost.appendChild(buildRow(word[i], pairs[i]));
    }

    // Read the word back from the canonical pitch and duration only.
    const back = word.length > 0 ? decodeNotes(pairs) : '';
    recovered.textContent = 'Recovered from canonical pitch and duration only: ' + back;

    if (playBtn) playBtn.disabled = word.length === 0;
  }

  input.addEventListener('input', () => {
    // Keep the field itself to A to Z so what the visitor sees is what plays.
    const cleaned = sanitizeWord(input.value);
    if (input.value !== cleaned) input.value = cleaned;
    render(input.value);
  });

  if (playBtn) {
    playBtn.addEventListener('click', async () => {
      const word = sanitizeWord(input.value);
      if (word.length === 0) return;
      // Stop any other playback first, then play just these notes.
      deps.stopOthers();
      const song = buildSong({ name: word, message: '', sender: '' });
      const started = await deps.playNotes(song);
      if (note) {
        if (started) {
          note.hidden = true;
        } else {
          note.textContent = 'Sound is off, so the notes are shown but not played.';
          note.hidden = false;
        }
      }
    });
  }

  // Seed with the example word LOVE.
  input.value = 'LOVE';
  render('LOVE');

  return { render };
}
