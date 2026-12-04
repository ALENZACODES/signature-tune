// singalong.js
//
// Optional "Sing it" helper. Off by default. When enabled, it speaks the words
// of the greeting in rhythm with the melody using only the browser's local
// speechSynthesis facility. It never loads a network voice pack and never makes
// a network request. If speechSynthesis is unavailable, it does nothing.
//
// All text spoken is the card's own greeting text, passed in as plain strings.
// Nothing here inserts markup or navigates.

/**
 * A small sing-along controller. The player calls noteStarted(event) for each
 * melody note; when a word has just finished (a space or the end of a field),
 * the collected word is spoken, pitched and paced per phrase, ducked under the
 * music by the caller.
 */
export class SingAlong {
  constructor() {
    this.enabled = false;
    this.synth = (typeof window !== 'undefined' && window.speechSynthesis) || null;
    this.buffer = '';
  }

  /** @returns {boolean} whether the browser offers local speech at all */
  isSupported() {
    return !!this.synth;
  }

  /** Turn the feature on or off. Cancels any speech when turned off. */
  setEnabled(on) {
    this.enabled = !!on && this.isSupported();
    if (!this.enabled) this.cancel();
  }

  /** Reset for a fresh playback. */
  reset() {
    this.buffer = '';
    this.cancel();
  }

  /** Stop any in-progress or queued speech. */
  cancel() {
    try {
      if (this.synth) this.synth.cancel();
    } catch {
      // Ignore; speech is best-effort.
    }
  }

  /**
   * Feed one melody note. Only verse notes (the message) are sung. A word is
   * spoken when a space or phrase-ending mark is reached, or at the final note.
   * @param {{role:string, char:string|null}} ev
   * @param {boolean} isLast whether this is the final verse note
   */
  noteStarted(ev, isLast) {
    if (!this.enabled || !this.synth) return;
    if (ev.role !== 'verse' || ev.char === null) return;
    const ch = ev.char;
    const isBreak = ch === ' ' || ch === ',' || ch === '.' || ch === '!' ||
      ch === '?' || ch === ';' || ch === ':';
    if (isBreak) {
      this.speak(this.buffer);
      this.buffer = '';
    } else {
      this.buffer += ch;
      if (isLast) {
        this.speak(this.buffer);
        this.buffer = '';
      }
    }
  }

  /**
   * Speak one word, ducked and in a gentle range. Guards every call so a
   * failure never breaks playback.
   * @param {string} word
   */
  speak(word) {
    const text = (word || '').trim();
    if (!text || !this.synth) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.volume = 0.6;   // ducked under the music
      u.rate = 1.05;    // roughly one word per phrase
      u.pitch = 1.1;    // light, friendly
      this.synth.speak(u);
    } catch {
      // Best-effort only.
    }
  }
}
