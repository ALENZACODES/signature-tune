// app.js
//
// Entry point and screen routing for Signature Tune. One page, hash routing:
//   - no fragment            -> Make screen
//   - #v1.PAYLOAD (valid)    -> Play screen
//   - #v1.PAYLOAD (invalid)  -> Damaged card screen
//   - any non-card hash      -> ignored (treated as a page anchor, Make screen)
//
// All user-controlled content is rendered with textContent or DOM node
// creation. No innerHTML, no document.write, no dynamic navigation from card
// text. No network requests at runtime.
//
// Playback lifecycle: every Player is tracked. Before a new player replaces an
// old one, before a mode change, and before any screen or card navigation, the
// active player is stopped and disposed so its timers cannot fire later, and
// any pending speech is cancelled. Player.stop is idempotent and a stopped
// player ignores late timer callbacks through its generation counter.

import {
  validateCard,
  packFragment,
  buildLink,
  unpackFragment,
  fitsUrlBudget,
  isCardFragment,
  routeFor,
  NAME_MAX,
  MESSAGE_MAX,
  SENDER_MAX
} from './codec.js';
import { previewState, errorPlacement, announceReveal, countLabel, createCopyController } from './make-helpers.js';
import { moveFocusOnSwap, moveFocusFromAny } from './control-focus.js';
import { syncPrintCard } from './print-sync.js';
import { buildTuneStrip } from './tune-strip.js';
import { buildCard } from './card.js';
import { buildFivePartsDiagram, buildTornCard } from './diagrams.js';
import { buildMusicBox } from './ornament.js';
import { AudioEngine } from './audio.js';
import { Player } from './player.js';
import { buildSong } from './arrange.js';
import { SingAlong } from './singalong.js';
import { wireCipherDemo } from './cipher-demo.js';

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

// The single active player across the whole app. Only one thing plays at a
// time. disposeActivePlayer() stops it (idempotent) and cancels speech, so no
// stale timer or speech can fire after it.
let activePlayer = null;

// The interactive cipher demo, wired in wireMake(). When any other playback
// takes over, its controls, status, and highlight are reset so a stuck Stop
// button, status line, or row highlight never lingers (R12.14).
let cipherDemo = null;

function disposeActivePlayer() {
  if (activePlayer) {
    activePlayer.stop();
    activePlayer = null;
  }
  singAlong.cancel();
  if (cipherDemo && cipherDemo.reset) cipherDemo.reset();
}

// The current valid card for printing, if any. Kept so a browser-menu print
// (Ctrl+P) renders the current card rather than a stale or blank one.
let currentPrintCard = null;

// The copy-request controller, created in wireMake(). It guards the clipboard
// copy against a race: every copy and every edit bumps a request counter and
// clears any pending status timer, so a stale result cannot set a stale status
// or fallback and an older success timer cannot clear a newer status (R19.2).
let copyController = null;

function updatePrintCard(card) {
  currentPrintCard = card || null;
  syncPrintCard({ document: doc, body: doc.body, card: currentPrintCard, buildCard });
}

// ---------- routing ----------
function showScreen(name) {
  for (const key of Object.keys(screens)) {
    screens[key].hidden = key !== name;
  }
  // The "Five parts, one song" block belongs on the make screen (and How it
  // works / the judges page), not under a recipient's card on the play screen.
  const fiveParts = doc.querySelector('.five-parts');
  if (fiveParts) fiveParts.hidden = name === 'play';
}

function route() {
  const hash = window.location.hash || '';
  // Any navigation stops and disposes the current player first.
  disposeActivePlayer();

  const target = routeFor(hash);
  if (target === 'play') {
    showPlay(unpackFragment(hash).card);
  } else if (target === 'damaged') {
    showDamaged();
  } else {
    showMake();
  }
}

// ---------- Make screen ----------
let makePlayer = null;      // the name-tune preview player
let makeFullPlayer = null;  // the full-greeting preview player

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
  // Count in code points (the unit the limit and validateCard use) and never
  // show a number above the limit; when a field is over, the maker shows the
  // field error rather than an impossible count like "28 of 24" (R19.3).
  el.textContent = countLabel(value, max).text;
}

function updateMakePreview(opts) {
  const fromEdit = !!(opts && opts.fromEdit);
  const fields = readMakeFields();
  const { name, message, sender } = fields;

  setCount($('name-count'), name, NAME_MAX);
  setCount($('message-count'), message, MESSAGE_MAX);
  setCount($('sender-count'), sender, SENDER_MAX);

  // Tune strip follows the name live.
  const stripHost = $('tune-strip-host');
  stripHost.replaceChildren();
  if (name.length > 0) {
    stripHost.appendChild(buildTuneStrip(name, { document: doc }));
  }

  // Clear every per-field error and aria-invalid mark before deciding.
  for (const f of ['name', 'message', 'sender']) {
    const errEl = $(`${f}-error`);
    if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
    const input = $(`${f}-input`);
    if (input) input.removeAttribute('aria-invalid');
  }

  const playBtn = $('make-play');
  const fullBtn = $('make-full-play');
  const printBtn = $('make-print');
  const copyBtn = $('make-copy');

  // Decide what the preview should show, honestly, from the real limits.
  const state = previewState(fields);
  const printable = state.kind === 'card';

  // Place the one error (if any) under its field, as the only alert, and show a
  // neutral line in the preview.
  const placement = errorPlacement(fields);
  const previewHost = $('card-preview-host');
  previewHost.replaceChildren();

  if (!placement.ok) {
    // A general problem (field null) falls to the message field as the single
    // place to show it.
    const key = placement.field || 'message';
    const errEl = $(`${key}-error`);
    if (errEl) {
      errEl.textContent = placement.message;
      errEl.hidden = false;
    }
    const input = $(`${key}-input`);
    if (input) input.setAttribute('aria-invalid', 'true');
    const note = doc.createElement('p');
    note.className = 'count';
    note.textContent = placement.preview;
    previewHost.appendChild(note);
  } else if (state.kind === 'empty') {
    const note = doc.createElement('p');
    note.className = 'count';
    note.textContent = state.message;
    previewHost.appendChild(note);
  } else {
    const card = buildCard(state.card, { document: doc });
    if (card.ok) {
      previewHost.appendChild(card.svg);
    }
  }

  // The name tune can play whenever the name alone is valid, even if the
  // message is over budget. The full greeting needs a printable, valid card.
  const nameOnly = validateCard(name, '', '');
  playBtn.disabled = !nameOnly.ok;
  if (fullBtn) fullBtn.disabled = !printable;

  printBtn.disabled = !printable;
  copyBtn.disabled = !printable;

  // Only an edit to the name, message, or sender invalidates a pending copy and
  // hides the stale copy status and fallback, because after an edit the link
  // would be stale. A refresh triggered by a non-editing control (Print, Hear
  // your full greeting, the copy click itself, a font reload) leaves the copy
  // fallback in place, so a blocked-copy fallback stays visible until a later
  // copy succeeds, the card is edited, or the visitor leaves the maker
  // (R18.4, R19.2, R20.3).
  if (fromEdit && copyController) copyController.invalidate();

  // Keep the hidden print card in sync so a browser-menu print (Ctrl+P) prints
  // the current card. When nothing is printable, clear it so the page prints.
  updatePrintCard(printable ? state.card : null);

  return { printable, card: printable ? state.card : null };
}

async function makeHearTune() {
  const { name } = readMakeFields();
  const nameOnly = validateCard(name, '', '');
  if (!nameOnly.ok) return;

  // Stop and dispose anything already playing before this new preview.
  disposeActivePlayer();

  const ready = await audio.resume();
  const audioNote = $('make-audio-note');
  if (ready) {
    audio.beginSession();
    audioNote.hidden = true;
  } else {
    audioNote.textContent = 'Sound is off, so just the tune strip is shown.';
    audioNote.hidden = false;
  }

  makePlayer = new Player({
    ...makeTimerDeps(),
    audio: ready ? audio : null,
    onStateChange: (active) => {
      const stop = $('make-stop');
      const replay = $('make-replay');
      const prevActive = doc.activeElement;
      stop.hidden = !active;
      replay.hidden = active;
      if (active) {
        // "Play again" hides while playing; if it held focus, move to Stop.
        // ("Hear your tune" itself stays visible, so focus there is left alone.)
        moveFocusOnSwap(replay, stop, prevActive);
      } else {
        // Stop hid; move focus to Play again.
        moveFocusOnSwap(stop, replay, prevActive);
      }
    },
    onDone: () => {
      $('make-replay').hidden = false;
    }
  });
  activePlayer = makePlayer;

  // Play just the signature tune: a card with no message reveals the name.
  makePlayer.play({ name: nameOnly.card.name, message: '', sender: '' });
  $('make-replay').hidden = true;
}

async function makeHearFullGreeting() {
  const { printable, card } = updateMakePreview();
  if (!printable || !card) return;

  // Stop and dispose anything already playing before this new preview.
  disposeActivePlayer();

  const ready = await audio.resume();
  const note = $('make-full-note');
  if (ready) {
    audio.beginSession();
    note.hidden = true;
  } else {
    note.textContent = 'Sound is off. The full greeting still plays its reveal in time.';
    note.hidden = false;
  }

  makeFullPlayer = new Player({
    ...makeTimerDeps(),
    audio: ready ? audio : null,
    onStateChange: (active) => {
      const stop = $('make-full-stop');
      const fullPlay = $('make-full-play');
      const prevActive = doc.activeElement;
      stop.hidden = !active;
      if (!active) {
        // The full-greeting Stop hid; return focus to "Hear your full greeting".
        moveFocusOnSwap(stop, fullPlay, prevActive);
      }
    }
  });
  activePlayer = makeFullPlayer;

  // The full card song: the same buildSong and Player path as the recipient.
  makeFullPlayer.play(card);
}

function wireMake() {
  makeState.wired = true;

  // The copy-request controller owns the copy status, the fallback field, and
  // the 4 s clear timer, with a request counter that guards against a stale
  // result (R19.2).
  copyController = createCopyController({
    statusEl: $('copy-status'),
    fallbackEl: $('copy-fallback'),
    fieldEl: $('copy-link-field'),
    setTimer: (cb, ms) => window.setTimeout(cb, ms),
    clearTimer: (id) => window.clearTimeout(id),
    clearAfterMs: 4000
  });

  for (const id of ['name-input', 'message-input', 'sender-input']) {
    // A field edit refreshes the preview and invalidates any pending copy
    // (the link would be stale), so the fromEdit flag is set here.
    $(id).addEventListener('input', () => updateMakePreview({ fromEdit: true }));
  }

  // Pressing Enter in the message box must not insert a line break: a line
  // break is an unsupported control character and would otherwise trigger the
  // validation error. Shift+Enter is blocked the same way.
  $('message-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
    }
  });

  $('make-play').addEventListener('click', makeHearTune);
  $('make-replay').addEventListener('click', makeHearTune);
  $('make-stop').addEventListener('click', disposeActivePlayer);

  $('make-full-play').addEventListener('click', makeHearFullGreeting);
  $('make-full-stop').addEventListener('click', disposeActivePlayer);

  $('make-print').addEventListener('click', () => {
    const { printable, card } = updateMakePreview();
    if (!printable || !card) return;
    // updateMakePreview already synced #print-card and the body class.
    window.print();
  });

  $('make-copy').addEventListener('click', async () => {
    const { printable, card } = updateMakePreview();
    if (!printable || !card) return;
    const link = buildLink(card);
    // Start a copy request; its token guards against a later edit or copy
    // superseding this result (R19.2). This preview refresh does not edit the
    // card, so it does not invalidate the previous copy; begin() bumps the
    // counter and clears any pending timer, so this copy's settle() is the
    // current one and an older success timer cannot clear this status.
    const token = copyController.begin();
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
        copied = true;
      }
    } catch {
      copied = false;
    }
    copyController.settle(token, { copied, link });
  });

  // Select the fallback link when the visitor focuses it.
  const copyField = $('copy-link-field');
  if (copyField) {
    copyField.addEventListener('focus', () => copyField.select());
  }

  // Interactive cipher demo inside the How it works panel.
  let demoPlayer = null;
  const demo = wireCipherDemo({
    document: doc,
    stopOthers: () => {
      disposeActivePlayer();
      if (demoPlayer) { demoPlayer.stop(); demoPlayer = null; }
    },
    stopNotes: () => {
      if (demoPlayer) { demoPlayer.stop(); demoPlayer = null; }
    },
    playNotes: async (song, hooks = {}) => {
      // Prepare the short notes-only buffer, then play it, lighting each row as
      // its note sounds through the player's onNote. The reveal path is unused
      // here (notes-only song has no revealing events).
      const ready = await audio.resume();
      if (!ready) return false;
      audio.beginSession();
      demoPlayer = new Player({
        ...makeTimerDeps(),
        audio,
        onNote: (ev) => { if (hooks.onNote) hooks.onNote(ev); },
        onDone: () => {
          if (hooks.onDone) hooks.onDone();
          demoPlayer = null;
        }
      });
      activePlayer = demoPlayer;
      demoPlayer.playRaw(song, {
        onNote: hooks.onNote,
        onDone: hooks.onDone
      });
      return true;
    }
  });
  cipherDemo = demo;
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

  // A received card can be printed from the browser menu: keep #print-card in
  // sync so Ctrl+P prints this card, not a stale one.
  updatePrintCard(card);

  $('play-name').textContent = card.name;

  const tuneHost = $('play-tune-host');
  tuneHost.replaceChildren();
  playStrip = buildTuneStrip(card.name, { document: doc, showLetters: true });
  tuneHost.appendChild(playStrip);

  const reveal = $('reveal-text');
  reveal.textContent = '';
  const announce = $('reveal-announce');
  if (announce) announce.textContent = '';

  // Reset the play controls to the initial state for this card.
  $('play-start').hidden = false;
  $('play-stop').hidden = true;
  $('play-replay').hidden = true;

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

  // Start preparing the song before the tap, so the tap usually finds the
  // buffer ready. This renders off the main thread when a worker is available;
  // with no worker it does nothing and the tap renders then.
  audio.prefetch(buildSong(card));

  if (!playState.wired) wirePlay();
}

const playState = { wired: false };

function buildPlayPlayer(withAudio) {
  const reveal = $('reveal-text');
  const player = new Player({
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
        if (playStrip.highlightCount) {
          playStrip.highlight(playNoteTick % playStrip.highlightCount());
          playNoteTick += 1;
        }
      }
    },
    onStateChange: (active) => {
      // While playing, hide "Tap to play" and show only Stop. When the session
      // ends (completion or stop), "Play again" replaces "Tap to play"; the
      // initial "Tap to play" returns only when a new card opens (showPlay).
      const start = $('play-start');
      const stop = $('play-stop');
      const replay = $('play-replay');
      const prevActive = doc.activeElement;
      start.hidden = true;
      stop.hidden = !active;
      replay.hidden = active;
      if (active) {
        // Playing starts: both "Tap to play" and "Play again" are now hidden.
        // If either held focus, move it to Stop so Tab does not skip past Stop
        // and focus never falls to document.body.
        moveFocusFromAny([start, replay], stop, prevActive);
      } else {
        // Stop just hid; if it held focus, move focus to Play again.
        moveFocusOnSwap(stop, replay, prevActive);
      }
      if (!active) {
        // Clear any lingering "Preparing" state on stop or completion.
        const status = $('play-preparing');
        const tap = $('play-start');
        if (status) status.hidden = true;
        if (tap) { tap.disabled = false; tap.removeAttribute('aria-busy'); }
        if (playStrip && playStrip.clearHighlight) playStrip.clearHighlight();
      }
    },
    onPreparing: (preparing) => {
      const status = $('play-preparing');
      const tap = $('play-start');
      if (status) status.hidden = !preparing;
      if (tap) {
        tap.disabled = preparing;
        if (preparing) tap.setAttribute('aria-busy', 'true');
        else tap.removeAttribute('aria-busy');
      }
    },
    onDone: () => {
      $('play-replay').hidden = false;
      if (playStrip && playStrip.clearHighlight) playStrip.clearHighlight();
    }
  });
  return player;
}

function startPlayback(card, withAudio) {
  // Stop and dispose any current player (and any pending speech) before the
  // new session, so a mode change (sound/silent) cannot leave stale timers.
  disposeActivePlayer();
  $('reveal-text').textContent = '';
  // Announce the whole message once for screen readers, so the visual
  // letter-by-letter reveal (which carries no aria-live) is not read out one
  // letter at a time (R18.2).
  announceReveal($('reveal-announce'), card);
  playNoteTick = 0;
  singAlong.reset();
  playPlayer = buildPlayPlayer(withAudio);
  activePlayer = playPlayer;
  const schedule = playPlayer.play(card);
  const verseNotes = schedule.events.filter((e) => e.role === 'verse');
  lastVerseStartMs = verseNotes.length ? verseNotes[verseNotes.length - 1].startMs : Infinity;
  $('play-replay').hidden = true;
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
  startPlayback(currentCard, ready);
}

function playSilent() {
  if (!currentCard) return;
  const audioNote = $('play-audio-note');
  audioNote.textContent = 'Sound is off. The message still appears in time.';
  audioNote.hidden = false;
  startPlayback(currentCard, false);
}

function wirePlay() {
  playState.wired = true;
  $('play-start').addEventListener('click', playStart);
  $('play-replay').addEventListener('click', playStart);
  $('play-stop').addEventListener('click', disposeActivePlayer);
  $('play-silent').addEventListener('click', playSilent);
  $('play-full').addEventListener('click', () => {
    if (!currentCard) return;
    disposeActivePlayer();
    const target = currentCard.message.length > 0 ? currentCard.message : currentCard.name;
    $('reveal-text').textContent = target;
    // Announce the full message once as well, so "Read message" is spoken once.
    announceReveal($('reveal-announce'), currentCard);
  });
  const singBox = $('play-sing');
  if (singBox) {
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
  // No valid card on the damaged screen: clear the print holder so a menu
  // print renders the page content rather than a blank or stale card.
  updatePrintCard(null);
  const host = $('torn-host');
  if (host && host.childElementCount === 0) {
    host.appendChild(buildTornCard({ document: doc }));
  }
}

// ---------- "make your own" links ----------
function wireMakeOwnLinks() {
  for (const id of ['make-own-link', 'damaged-make-link']) {
    const link = $(id);
    if (!link) continue;
    link.addEventListener('click', (ev) => {
      ev.preventDefault();
      disposeActivePlayer();
      if (window.location.hash) {
        history.pushState('', document.title, window.location.pathname + window.location.search);
      }
      route();
      // Land at the top of the maker with focus on the name field.
      if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
      const nameInput = $('name-input');
      if (nameInput && typeof nameInput.focus === 'function') nameInput.focus();
    });
  }
}

// ---------- skip link ----------
// The skip link moves focus to the main content without ever touching the hash
// (so the router never sees "#main" as a card fragment).
function wireSkipLink() {
  const link = doc.querySelector('.skip-link');
  const main = $('main');
  if (!link || !main) return;
  link.addEventListener('click', (ev) => {
    ev.preventDefault();
    main.focus();
  });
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
// Keep the print card current for a browser-menu print (Ctrl+P): re-sync the
// hidden #print-card to the current card just before the print dialog opens.
window.addEventListener('beforeprint', () => {
  updatePrintCard(currentPrintCard);
});
wireMakeOwnLinks();
wireSkipLink();
renderStaticDiagrams();
route();

// The card fits the name and sender to the column from the real drawn glyph
// width (getComputedTextLength). Until the self-hosted Cormorant Garamond card
// font has loaded, that measurement is taken in a fallback font and can be
// wrong, so once the card fonts are ready, rebuild whatever card is on screen
// so the fit is corrected to the real font. (R13.14)
function rebuildCurrentCardForFonts() {
  const hash = window.location.hash || '';
  const target = routeFor(hash);
  if (target === 'play' && currentCard) {
    // Rebuild the hidden print card against the real font metrics.
    updatePrintCard(currentCard);
  } else if (target === 'make' && makeState.wired) {
    // Re-render the maker preview (and the print card) with measured widths.
    updateMakePreview();
  }
}

if (doc.fonts && doc.fonts.ready && typeof doc.fonts.ready.then === 'function') {
  // Load the two card display weights explicitly, then rebuild on ready.
  try {
    if (typeof doc.fonts.load === 'function') {
      doc.fonts.load('600 15px "Cormorant Garamond"');
      doc.fonts.load('italic 400 5px "Cormorant Garamond"');
    }
  } catch { /* measurement falls back to the estimate */ }
  Promise.resolve(doc.fonts.ready).then(rebuildCurrentCardForFonts).catch(() => {});
}
