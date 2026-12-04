// app.js
//
// Entry point and screen routing for Signature Tune. One page, hash routing:
//   - no fragment            -> Make screen
//   - #v1.PAYLOAD (valid)    -> Play screen
//   - anything else after #  -> Damaged card screen
//
// All user-controlled content is rendered with textContent or DOM node
// creation. No innerHTML, no document.write, no dynamic navigation from card
// text. No network requests at runtime.

import {
  validateCard,
  packFragment,
  buildLink,
  unpackFragment,
  fitsUrlBudget,
  codePointLength,
  NAME_MAX,
  MESSAGE_MAX,
  SENDER_MAX
} from './codec.js';
import { buildTuneStrip } from './tune-strip.js';
import { buildCard } from './card.js';
import { buildFivePartsDiagram, buildTornCard } from './diagrams.js';
import { buildMusicBox } from './ornament.js';
import { AudioEngine } from './audio.js';
import { Player } from './player.js';
import { SingAlong } from './singalong.js';

const doc = document;

// ---------- element lookup ----------
const $ = (id) => doc.getElementById(id);

const screens = {
  make: $('make-screen'),
  play: $('play-screen'),
  damaged: $('damaged-screen')
};

// ---------- shared audio + player wiring ----------
const audio = new AudioEngine();
const singAlong = new SingAlong(); // off by default

function makeTimerDeps() {
  return {
    setTimer: (cb, delay) => window.setTimeout(cb, delay),
    clearTimer: (id) => window.clearTimeout(id)
  };
}

// ---------- routing ----------
function showScreen(name) {
  for (const key of Object.keys(screens)) {
    screens[key].hidden = key !== name;
  }
}

function route() {
  const hash = window.location.hash || '';
  if (hash === '' || hash === '#') {
    showMake();
    return;
  }
  // Something after '#'. Try to decode it as a card.
  const result = unpackFragment(hash);
  if (result.ok) {
    showPlay(result.card);
  } else {
    showDamaged();
  }
}

// ---------- Make screen ----------
let makePlayer = null;

function showMake() {
  showScreen('make');
  if (!makeState.wired) wireMake();
  updateMakePreview();
}

const makeState = { wired: false };

function readMakeFields() {
  return {
    name: $('name-input').value,
    message: $('message-input').value,
    sender: $('sender-input').value
  };
}

function setCount(el, value, max) {
  el.textContent = `${codePointLength(value)} of ${max}`;
}

function updateMakePreview() {
  const { name, message, sender } = readMakeFields();

  setCount($('name-count'), name, NAME_MAX);
  setCount($('message-count'), message, MESSAGE_MAX);
  setCount($('sender-count'), sender, SENDER_MAX);

  // Tune strip follows the name live.
  const stripHost = $('tune-strip-host');
  stripHost.replaceChildren();
  if (name.length > 0) {
    stripHost.appendChild(buildTuneStrip(name, { document: doc }));
  }

  const validation = validateCard(name, message, sender);
  const warning = $('message-warning');
  const error = $('make-error');
  warning.hidden = true;
  error.hidden = true;

  const playBtn = $('make-play');
  const printBtn = $('make-print');
  const copyBtn = $('make-copy');

  // Decide playable / printable.
  let printable = false;
  if (!validation.ok) {
    // Only surface an error for a non-blank name that is actually wrong;
    // keep the form quiet while the name is still empty.
    if (name.trim().length > 0) {
      error.textContent = validation.reason;
      error.hidden = false;
    }
    playBtn.disabled = name.trim().length === 0 || !validateCard(name, '', '').ok;
  } else {
    playBtn.disabled = false;
    if (!fitsUrlBudget(validation.card)) {
      warning.hidden = false;
      printable = false;
    } else {
      printable = true;
    }
  }

  // The tune can play as long as the name alone is valid, even if the message
  // is over the budget.
  const nameOnly = validateCard(name, '', '');
  playBtn.disabled = !nameOnly.ok;

  printBtn.disabled = !printable;
  copyBtn.disabled = !printable;

  // Card preview.
  const previewHost = $('card-preview-host');
  previewHost.replaceChildren();
  if (printable) {
    const card = buildCard(validation.card, { document: doc });
    if (card.ok) {
      previewHost.appendChild(card.svg);
    }
  } else {
    const note = doc.createElement('p');
    note.className = 'count';
    note.textContent = 'Enter a name to see your card.';
    previewHost.appendChild(note);
  }

  return { validation, printable };
}

async function makeHearTune() {
  const { name } = readMakeFields();
  const nameOnly = validateCard(name, '', '');
  if (!nameOnly.ok) return;

  // Start audio from this gesture.
  const ready = await audio.resume();
  const audioNote = $('make-audio-note');
  if (ready) {
    audio.beginSession();
    audioNote.hidden = true;
  } else {
    audioNote.textContent = 'Sound is off, so just the tune strip is shown.';
    audioNote.hidden = false;
  }

  if (!makePlayer) {
    makePlayer = new Player({
      ...makeTimerDeps(),
      audio: ready ? audio : null,
      onStateChange: (active) => {
        $('make-stop').hidden = !active;
        $('make-replay').hidden = active;
      },
      onDone: () => {
        $('make-replay').hidden = false;
      }
    });
  } else {
    makePlayer.audio = ready ? audio : null;
  }

  // Play just the signature tune: a card with no message reveals the name.
  makePlayer.play({ name: nameOnly.card.name, message: '', sender: '' });
  $('make-replay').hidden = true;
}

function wireMake() {
  makeState.wired = true;

  for (const id of ['name-input', 'message-input', 'sender-input']) {
    $(id).addEventListener('input', updateMakePreview);
  }

  $('make-play').addEventListener('click', makeHearTune);
  $('make-replay').addEventListener('click', makeHearTune);
  $('make-stop').addEventListener('click', () => {
    if (makePlayer) makePlayer.stop();
  });

  $('make-print').addEventListener('click', () => {
    const { validation, printable } = updateMakePreview();
    if (!printable || !validation.ok) return;
    const card = buildCard(validation.card, { document: doc });
    if (!card.ok) return;
    const host = $('print-card');
    host.replaceChildren();
    host.appendChild(card.svg);
    window.print();
  });

  $('make-copy').addEventListener('click', async () => {
    const { validation, printable } = updateMakePreview();
    const status = $('copy-status');
    if (!printable || !validation.ok) return;
    const link = buildLink(validation.card);
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
        copied = true;
      }
    } catch {
      copied = false;
    }
    status.textContent = copied ? 'Link copied.' : 'Copy the link from the address bar after printing.';
    window.setTimeout(() => { status.textContent = ''; }, 4000);
  });
}

// ---------- Play screen ----------
let playPlayer = null;
let currentCard = null;
let playStrip = null;
let playNoteTick = 0;
let lastVerseStartMs = Infinity;

function showPlay(card) {
  currentCard = card;
  showScreen('play');

  $('play-name').textContent = card.name;

  const tuneHost = $('play-tune-host');
  tuneHost.replaceChildren();
  playStrip = buildTuneStrip(card.name, { document: doc, showLetters: true });
  tuneHost.appendChild(playStrip);

  const reveal = $('reveal-text');
  reveal.textContent = '';

  const sender = $('play-sender');
  if (card.sender && card.sender.length > 0) {
    sender.textContent = 'From ' + card.sender;
    sender.hidden = false;
  } else {
    sender.textContent = '';
    sender.hidden = true;
  }

  // Full message control is only meaningful when there is a message.
  $('play-full').hidden = card.message.length === 0;
  $('play-silent').hidden = card.message.length === 0 && card.name.length === 0;

  if (!playState.wired) wirePlay();
}

const playState = { wired: false };

function ensurePlayPlayer(withAudio) {
  const reveal = $('reveal-text');
  playPlayer = new Player({
    ...makeTimerDeps(),
    audio: withAudio ? audio : null,
    onReveal: (revealedSoFar) => {
      reveal.textContent = revealedSoFar;
    },
    onNote: (ev) => {
      // Sing-along: speak verse words in time (off by default).
      if (ev.role === 'verse') {
        const isLast = ev.startMs >= lastVerseStartMs;
        singAlong.noteStarted(ev, isLast);
      }
      if (!playStrip || !playStrip.highlight) return;
      if (ev.phase === 'signature') {
        playStrip.highlight(ev.signatureIndex);
      } else {
        // During the message reveal, keep the music box comb alive by lighting
        // a note in turn, so a note is always lit while playing.
        if (playStrip.highlightCount) {
          playStrip.highlight(playNoteTick % playStrip.highlightCount());
          playNoteTick += 1;
        }
      }
    },
    onStateChange: (active) => {
      $('play-stop').hidden = !active;
      $('play-replay').hidden = active;
      if (!active && playStrip && playStrip.clearHighlight) playStrip.clearHighlight();
    },
    onDone: () => {
      $('play-replay').hidden = false;
      if (playStrip && playStrip.clearHighlight) playStrip.clearHighlight();
    }
  });
  return playPlayer;
}

async function playStart() {
  if (!currentCard) return;
  const ready = await audio.resume();
  const audioNote = $('play-audio-note');
  if (ready) {
    audio.beginSession();
    audioNote.hidden = true;
  } else {
    audioNote.textContent = 'Sound is off. The message still appears in time.';
    audioNote.hidden = false;
  }
  $('reveal-text').textContent = '';
  ensurePlayPlayer(ready);
  playNoteTick = 0;
  singAlong.reset();
  const schedule = playPlayer.play(currentCard);
  const verseNotes = schedule.events.filter((e) => e.role === 'verse');
  lastVerseStartMs = verseNotes.length ? verseNotes[verseNotes.length - 1].startMs : Infinity;
  $('play-replay').hidden = true;
}

function playSilent() {
  if (!currentCard) return;
  const audioNote = $('play-audio-note');
  audioNote.textContent = 'Sound is off. The message still appears in time.';
  audioNote.hidden = false;
  $('reveal-text').textContent = '';
  ensurePlayPlayer(false);
  playNoteTick = 0;
  singAlong.reset();
  const schedule = playPlayer.play(currentCard);
  const verseNotes = schedule.events.filter((e) => e.role === 'verse');
  lastVerseStartMs = verseNotes.length ? verseNotes[verseNotes.length - 1].startMs : Infinity;
  $('play-replay').hidden = true;
}

function wirePlay() {
  playState.wired = true;
  $('play-start').addEventListener('click', playStart);
  $('play-replay').addEventListener('click', playStart);
  $('play-stop').addEventListener('click', () => {
    if (playPlayer) playPlayer.stop();
    singAlong.cancel();
  });
  $('play-silent').addEventListener('click', playSilent);
  $('play-full').addEventListener('click', () => {
    if (!currentCard) return;
    if (playPlayer) playPlayer.stop();
    singAlong.cancel();
    const target = currentCard.message.length > 0 ? currentCard.message : currentCard.name;
    $('reveal-text').textContent = target;
  });
  const singBox = $('play-sing');
  if (singBox) {
    // Off by default. Hide the control if the browser offers no local speech.
    singBox.checked = false;
    if (!singAlong.isSupported()) {
      const label = singBox.closest('.sing-toggle');
      if (label) label.hidden = true;
    }
    singBox.addEventListener('change', () => {
      singAlong.setEnabled(singBox.checked);
    });
  }
}

// ---------- Damaged screen ----------
function showDamaged() {
  showScreen('damaged');
  const host = $('torn-host');
  if (host && host.childElementCount === 0) {
    host.appendChild(buildTornCard({ document: doc }));
  }
}

// ---------- "make your own" links ----------
// Clear the fragment and route to the Make screen without a full reload.
function wireMakeOwnLinks() {
  for (const id of ['make-own-link', 'damaged-make-link']) {
    const link = $(id);
    if (!link) continue;
    link.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (window.location.hash) {
        // Clearing the hash triggers hashchange -> route().
        history.pushState('', document.title, window.location.pathname + window.location.search);
      }
      route();
    });
  }
}

// ---------- boot ----------
function renderStaticDiagrams() {
  const host = $('five-parts-host');
  if (host && host.childElementCount === 0) {
    host.appendChild(buildFivePartsDiagram({ document: doc }));
  }
  const boxHost = $('music-box-host');
  if (boxHost && boxHost.childElementCount === 0) {
    boxHost.appendChild(buildMusicBox({ document: doc }));
  }
}

window.addEventListener('hashchange', route);
wireMakeOwnLinks();
renderStaticDiagrams();
route();
