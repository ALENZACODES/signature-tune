// judges.js
//
// Entry point for the judges page. It renders the five-part diagram, the music
// box, and the three sample cards. Each sample is built through the real codec,
// so its link passes the same validation as any card a sender makes. The sample
// links point at the live player, which decodes the greeting from the link
// alone.
//
// All content here is either fixed application copy or fictional sample data.
// Sample fields are drawn with DOM methods and textContent, never parsed as
// markup.

import { SAMPLES } from './samples.js';
import { buildCard } from './card.js';
import { buildFivePartsDiagram } from './diagrams.js';
import { buildMusicBox } from './ornament.js';

const doc = document;
const $ = (id) => doc.getElementById(id);

function renderOrnaments() {
  const diagram = $('judges-diagram-host');
  if (diagram && diagram.childElementCount === 0) {
    diagram.appendChild(buildFivePartsDiagram({ document: doc }));
  }
  const box = $('judges-music-box');
  if (box && box.childElementCount === 0) {
    box.appendChild(buildMusicBox({ document: doc }));
  }
}

// A short, fixed caption for each sample, in the same order as SAMPLES.
const SAMPLE_CAPTIONS = [
  'The primary demo: a card for Michael Smith, from Sarah.',
  'A birthday card for Nana, from Priya.',
  'A thank you note for a teacher, from a student.'
];

// Pre-rendered arrangement file for each sample, in the same order as SAMPLES.
// These were produced offline by scripts/render-song.mjs using the same
// arranger and synthesized voices the browser uses.
const SAMPLE_AUDIO = [
  'media/01-for-michael.mp3',
  'media/02-birthday-card.mp3',
  'media/03-thank-you-note.mp3'
];

function renderSamples() {
  const host = $('samples-host');
  if (!host || host.childElementCount > 0) return;

  SAMPLES.forEach((sample, i) => {
    const figure = doc.createElement('figure');
    figure.className = 'sample-card';

    // The card preview, built through the real card builder.
    const preview = doc.createElement('div');
    preview.className = 'sample-preview';
    const built = buildCard(sample.card, { document: doc });
    if (built.ok) {
      preview.appendChild(built.svg);
    }
    figure.appendChild(preview);

    const caption = doc.createElement('figcaption');
    caption.className = 'sample-caption';

    const title = doc.createElement('p');
    title.className = 'sample-title';
    title.textContent = sample.title;
    caption.appendChild(title);

    const note = doc.createElement('p');
    note.className = 'sample-note';
    note.textContent = SAMPLE_CAPTIONS[i] || '';
    caption.appendChild(note);

    // A link to open and play the card, generated only from the validated
    // sample link (a trusted application destination).
    const playLink = doc.createElement('a');
    playLink.className = 'btn btn-primary';
    playLink.href = sample.link;
    playLink.textContent = 'Open and play this card';
    caption.appendChild(playLink);

    // "Hear the full arrangement": a same-origin pre-rendered file.
    const audioSrc = SAMPLE_AUDIO[i];
    if (audioSrc) {
      const audioWrap = doc.createElement('div');
      audioWrap.className = 'sample-audio';

      const audioLabel = doc.createElement('p');
      audioLabel.className = 'sample-audio-label';
      audioLabel.textContent = 'Hear the full arrangement';
      audioWrap.appendChild(audioLabel);

      const audio = doc.createElement('audio');
      audio.controls = true;
      audio.preload = 'none';
      audio.src = audioSrc;
      audioWrap.appendChild(audio);

      caption.appendChild(audioWrap);
    }

    figure.appendChild(caption);
    host.appendChild(figure);
  });
}

renderOrnaments();
renderSamples();

// Skip link: move focus to the main content without changing the hash, so the
// behaviour matches the Make page and no "#main" fragment is left in the URL.
(function wireSkipLink() {
  const link = doc.querySelector('.skip-link');
  const main = $('main');
  if (!link || !main) return;
  link.addEventListener('click', (ev) => {
    ev.preventDefault();
    main.focus();
  });
})();
