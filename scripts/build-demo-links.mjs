// build-demo-links.mjs
//
// Print, as JSON, the exact canonical card URLs for the demo cards. It imports
// the real codec and the real sample definitions (src/samples.js), so the URLs
// it prints are produced by the same packer and pass the same validation as any
// card a sender makes. It never hand-writes a link.
//
// Usage:
//   node scripts/build-demo-links.mjs
//
// The output is a JSON array of { title, name, message, sender, url } objects,
// the first of which is the Michael Smith demo card. Session 9 pastes the
// Michael Smith URL into the judges page; this script is the single source of
// that link.

import { SAMPLES } from '../src/samples.js';
import { CANONICAL_BASE } from '../src/codec.js';

const links = SAMPLES.map((sample) => ({
  title: sample.title,
  name: sample.card.name,
  message: sample.card.message,
  sender: sample.card.sender,
  url: sample.link
}));

// A convenience top-level object: the Michael Smith card is the first sample.
const output = {
  base: CANONICAL_BASE,
  michaelSmith: links[0],
  samples: links
};

process.stdout.write(JSON.stringify(output, null, 2) + '\n');
