// cipher-demo.js
//
// The interactive cipher demonstration inside the How it works panel. It shows,
// using the real cipher functions at runtime, how each letter of a word maps to
// one canonical note, and that the word can be read back from the canonical
// pitch and duration alone (no character field). The visitor can type a short
// A to Z word and play just those notes with the shared audio engine.
//
// "Play these notes" plays a notes-only song (buildNotesOnlySong): only the
// melody events for the word's letters, from time 0, with no intro, bass,
// chords, pad, percussion, counter-melody, sender, or cadence (R12.4). As each
// note sounds, its row lights up (a class and aria-current), cleared when done.
// The Play button toggles to Stop while the notes are sounding.
//
// All visitor text is rendered with textContent and DOM node creation only.
// Nothing here uses innerHTML or interprets a string as markup.

import { canonicalPairs, decodeNotes, noteName } from './cipher.js';
import { buildNotesOnlySong } from './arrange.js';
import { moveFocusOnSwap } from './control-focus.js';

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
 * @param {(song: object, hooks: {onNote: (ev: object) => void, onDone: () => void}) => Promise<boolean>|boolean} deps.playNotes
 *   play a notes-only song, calling onNote as each note sounds and onDone at the
 *   end; resolves/returns whether audio actually started
 * @param {() => void} [deps.stopNotes] stop the demo's own playback
 * @returns {{render: (word: string) => void, highlightRow: (i: number) => void, clearHighlight: () => void}}
 */
export function wireCipherDemo(deps) {
  const doc = deps.document;
  const input = doc.getElementById('cipher-demo-input');
  const rowsHost = doc.getElementById('cipher-demo-rows');
  const recovered = doc.getElementById('cipher-demo-recovered');
  const playBtn = doc.getElementById('cipher-demo-play');
  const stopBtn = doc.getElementById('cipher-demo-stop');
  const note = doc.getElementById('cipher-demo-note');
  if (!input || !rowsHost || !recovered) {
    return { render: () => {}, highlightRow: () => {}, clearHighlight: () => {} };
  }

  let currentHighlight = -1;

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

  /** Light the row at index i as its note sounds; clear the previous one. */
  function highlightRow(i) {
    clearHighlight();
    const row = rowsHost.children[i];
    if (!row) return;
    currentHighlight = i;
    row.className = 'cipher-row is-current';
    row.setAttribute('aria-current', 'true');
  }

  /** Remove any row highlight. */
  function clearHighlight() {
    if (currentHighlight >= 0) {
      const prev = rowsHost.children[currentHighlight];
      if (prev) {
        prev.className = 'cipher-row';
        prev.removeAttribute('aria-current');
      }
    }
    currentHighlight = -1;
  }

  /** Clear the "Playing ..." status line so it does not linger after playback. */
  function clearStatus() {
    if (note) {
      note.textContent = '';
      note.hidden = true;
    }
  }

  /** Show the Play button (not sounding). */
  function showPlay() {
    const active = doc.activeElement;
    if (playBtn) playBtn.hidden = false;
    if (stopBtn) stopBtn.hidden = true;
    // Stop just hid; if it held focus, move focus to Play these notes, so
    // keyboard focus is not lost to document.body.
    moveFocusOnSwap(stopBtn, playBtn, active);
  }

  /** Show the Stop button (sounding). */
  function showStop() {
    const active = doc.activeElement;
    if (playBtn) playBtn.hidden = true;
    if (stopBtn) stopBtn.hidden = false;
    // Play these notes just hid; if it held focus, move focus to Stop.
    moveFocusOnSwap(playBtn, stopBtn, active);
  }

  /** Render the rows and the recovered line for a word. */
  function render(rawWord) {
    const word = sanitizeWord(rawWord);
    const pairs = canonicalPairs(word);

    clearHighlight();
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
    if (deps.stopNotes) deps.stopNotes();
    showPlay();
    clearStatus();
    render(input.value);
  });

  function stopDemo() {
    if (deps.stopNotes) deps.stopNotes();
    clearHighlight();
    showPlay();
    clearStatus();
  }

  // Restore the demo's controls, status, and highlight without touching its
  // own audio. Called when another playback takes over (so the demo's audio
  // was already stopped by someone else) so the Stop button, the "Playing ..."
  // status, and the row highlight do not linger (R12.14).
  function reset() {
    clearHighlight();
    showPlay();
    clearStatus();
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', stopDemo);
  }

  if (playBtn) {
    playBtn.addEventListener('click', async () => {
      const word = sanitizeWord(input.value);
      if (word.length === 0) return;
      // Stop any other playback first, then play just these notes.
      deps.stopOthers();
      clearHighlight();
      const song = buildNotesOnlySong(word);
      showStop();
      const hooks = {
        onNote: (ev) => {
          // Light the row for this note. The notes-only song is in letter order
          // from time 0, so the row index is the note's position.
          const idx = song.events.indexOf(ev);
          if (idx >= 0) highlightRow(idx);
        },
        onDone: () => {
          clearHighlight();
          showPlay();
          clearStatus();
        }
      };
      const started = await deps.playNotes(song, hooks);
      if (note) {
        if (started) {
          note.textContent = 'Playing ' + word.split('').join(' ') +
            ': ' + word.length + (word.length === 1 ? ' note.' : ' notes.');
          note.hidden = false;
        } else {
          note.textContent = 'Sound is off, so the notes are shown but not played.';
          note.hidden = false;
          clearHighlight();
          showPlay();
        }
      }
    });
  }

  // Seed with the example word LOVE.
  input.value = 'LOVE';
  render('LOVE');
  showPlay();

  return { render, highlightRow, clearHighlight, reset, stop: reset };
}
