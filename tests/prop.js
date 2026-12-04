// prop.js
//
// Seeded pseudo-random generator and property-test helpers for Signature Tune.
// No external dependencies. Each property run records its seed and case count
// and, on failure, prints the seed and the exact failing input so a run is
// reproducible.
//
// Seeds: each property passes a fixed per-property seed, so local runs are
// reproducible by default. When the PROP_SEED environment variable is set (CI
// sets it to a fresh value, for example from the run number or $RANDOM), the
// fixed seed is mixed with PROP_SEED so every property gets a distinct, fresh
// sequence; the actual seed used is returned and printed on each run.

/**
 * A small, deterministic 32-bit pseudo-random generator (mulberry32).
 * Given the same seed it produces the same sequence on every run.
 */
export class Rng {
  /** @param {number} seed 32-bit unsigned seed */
  constructor(seed) {
    this.seed = seed >>> 0;
    this.state = seed >>> 0;
  }

  /** @returns {number} float in [0, 1) */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** @param {number} min @param {number} max @returns {number} integer in [min, max] */
  intInRange(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** @param {Array<T>} arr @returns {T} a random element @template T */
  pick(arr) {
    return arr[this.intInRange(0, arr.length - 1)];
  }
}

/**
 * Run a property over a number of seeded cases. On the first failure it throws
 * an Error that includes the seed, the case index, and the JSON of the failing
 * input, then rethrows the original assertion so the test reports clearly.
 *
 * @param {object} config
 * @param {number} config.seed base per-property seed (overridable by PROP_SEED)
 * @param {number} config.cases number of generated cases to run
 * @param {(rng: Rng, index: number) => T} config.generate build one input
 * @param {(input: T, index: number) => void} config.check assert the property
 * @param {string} [config.name] a label used in failure messages
 * @template T
 * @returns {{seed: number, cases: number}} the seed actually used and the count
 */
export function forAll({ seed, cases, generate, check, name = 'property' }) {
  // CI sets PROP_SEED to a fresh value (for example from the run number or
  // $RANDOM) so each CI run exercises a new seed, which is printed in the log.
  // When PROP_SEED is unset, the fixed per-property seed is used, so local runs
  // stay reproducible. A per-property offset keeps the properties from all
  // drawing the same sequence when one base seed is supplied.
  let effectiveSeed = seed;
  const envSeed = process.env.PROP_SEED;
  if (envSeed !== undefined && envSeed !== '') {
    const base = Number.parseInt(envSeed, 10);
    if (Number.isFinite(base)) {
      // Mix the base seed with the property's own fixed seed so each property
      // still gets a distinct sequence under a single PROP_SEED.
      effectiveSeed = ((base >>> 0) ^ (seed >>> 0)) >>> 0;
    }
  }
  const rng = new Rng(effectiveSeed);
  for (let i = 0; i < cases; i++) {
    const input = generate(rng, i);
    try {
      check(input, i);
    } catch (err) {
      let printable;
      try {
        printable = JSON.stringify(input);
      } catch {
        printable = String(input);
      }
      const header =
        `\n[${name}] FAILED on case ${i} of ${cases}` +
        `\n  seed: ${effectiveSeed}` +
        `\n  input: ${printable}\n`;
      // Attach the context to the error message and rethrow.
      err.message = header + (err.message || '');
      throw err;
    }
  }
  return { seed: effectiveSeed, cases };
}
