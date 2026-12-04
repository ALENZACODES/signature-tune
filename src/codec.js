// codec.js
//
// Pure card validation, versioned link packing, and defensive unpacking for
// Signature Tune. No DOM, no audio, no network.
//
// A card is three strings in a fixed order: name, message, sender. The card
// link fragment is #v1.PAYLOAD, where PAYLOAD is the unpadded Base64 URL
// encoding of the UTF-8 bytes of the compact JSON array [name, message, sender].

export const VERSION = 'v1';
export const FRAGMENT_PREFIX = '#v1.';
export const PAYLOAD_PREFIX = 'v1.';

// Canonical deployment base. The decoding contract depends only on the version
// marker and payload, not on this host, so cards keep working if it changes.
export const CANONICAL_BASE = 'https://alenza.dev/signature-tune/';

// Code-point length limits.
export const NAME_MIN = 1;
export const NAME_MAX = 24;
export const MESSAGE_MAX = 80;
export const SENDER_MAX = 24;

// The complete canonical URL may not exceed this many ASCII bytes.
export const MAX_URL_BYTES = 400;

const encoder = new TextEncoder();

/**
 * Count Unicode code points (not UTF-16 code units).
 * @param {string} str
 * @returns {number}
 */
export function codePointLength(str) {
  let count = 0;
  for (const _ of str) {
    count++;
  }
  return count;
}

/**
 * Is this string free of unpaired surrogates (well-formed Unicode)?
 * @param {string} str
 * @returns {boolean}
 */
function isWellFormedUnicode(str) {
  if (typeof str.isWellFormed === 'function') {
    return str.isWellFormed();
  }
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      // High surrogate must be followed by a low surrogate.
      const next = str.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        return false;
      }
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      // Lone low surrogate.
      return false;
    }
  }
  return true;
}

/**
 * Does this string contain a line break or an unsupported control character?
 * Allowed: ordinary printable characters. Rejected: C0 controls (U+0000 to
 * U+001F), DEL (U+007F), and C1 controls (U+0080 to U+009F). Line breaks fall
 * inside the C0 range and are therefore rejected here too.
 * @param {string} str
 * @returns {boolean}
 */
function hasForbiddenControl(str) {
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp <= 0x1f || cp === 0x7f || (cp >= 0x80 && cp <= 0x9f)) {
      return true;
    }
  }
  return false;
}

/**
 * A field is blank if it is empty or only whitespace after trimming.
 * Trimming is used only for this blank check; stored text is never trimmed.
 * @param {string} str
 * @returns {boolean}
 */
function isBlank(str) {
  return str.trim().length === 0;
}

/**
 * Controlled error result. Never carries technical detail.
 * @param {string} reason friendly, non-technical reason
 * @param {('name'|'message'|'sender'|null)} [field] which field the problem is about
 */
function fail(reason, field = null) {
  return { ok: false, reason, field };
}

/**
 * Validate the three card fields. Returns a validated card or a controlled
 * error with a friendly reason. Text is preserved exactly; trimming is only
 * used to decide whether the name is blank.
 * @param {unknown} name
 * @param {unknown} message
 * @param {unknown} sender
 * @returns {{ok: true, card: {name: string, message: string, sender: string}} | {ok: false, reason: string, field: ('name'|'message'|'sender'|null)}}
 */
export function validateCard(name, message, sender) {
  // message and sender default to empty strings when absent.
  if (message === undefined || message === null) message = '';
  if (sender === undefined || sender === null) sender = '';

  if (typeof name !== 'string' || typeof message !== 'string' || typeof sender !== 'string') {
    return fail('This card is missing some details. Please check the name, message, and sender.');
  }

  // Report the specific field that fails, so the maker can mark only that field
  // (not always the message field) with aria-invalid and its error.
  const fields = [
    ['name', name],
    ['message', message],
    ['sender', sender]
  ];

  for (const [field, value] of fields) {
    if (!isWellFormedUnicode(value)) {
      return fail('Some characters in this card could not be read. Please retype them.', field);
    }
  }

  for (const [field, value] of fields) {
    if (hasForbiddenControl(value)) {
      return fail('Please remove any line breaks or hidden characters and try again.', field);
    }
  }

  if (isBlank(name)) {
    return fail('Please enter a name for the card.', 'name');
  }

  const nameLen = codePointLength(name);
  if (nameLen < NAME_MIN || nameLen > NAME_MAX) {
    return fail('The name is a little too long for the card. Try shortening it.', 'name');
  }

  const messageLen = codePointLength(message);
  if (messageLen > MESSAGE_MAX) {
    return fail('This message is a little too long for the card. Try shortening it.', 'message');
  }

  const senderLen = codePointLength(sender);
  if (senderLen > SENDER_MAX) {
    return fail('The sender name is a little too long for the card. Try shortening it.', 'sender');
  }

  return { ok: true, card: { name, message, sender } };
}

/**
 * Convert a byte array to an unpadded Base64 URL string.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Convert an unpadded Base64 URL string back to bytes.
 * Throws if the input contains characters outside the Base64 URL alphabet or is
 * otherwise malformed.
 * @param {string} b64url
 * @returns {Uint8Array}
 */
function base64UrlToBytes(b64url) {
  if (!/^[A-Za-z0-9\-_]*$/.test(b64url)) {
    throw new Error('invalid base64url');
  }
  let base64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  if (pad === 1) {
    // A length of 1 mod 4 is never valid unpadded Base64.
    throw new Error('invalid base64url length');
  }
  if (pad > 0) {
    base64 += '='.repeat(4 - pad);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Pack a validated card into a #v1.PAYLOAD fragment.
 * @param {{name: string, message: string, sender: string}} card
 * @returns {string} fragment beginning with "#v1."
 */
export function packFragment(card) {
  const json = JSON.stringify([card.name, card.message, card.sender]);
  const bytes = encoder.encode(json);
  const payload = bytesToBase64Url(bytes);
  return FRAGMENT_PREFIX + payload;
}

/**
 * Build the complete canonical URL for a validated card.
 * @param {{name: string, message: string, sender: string}} card
 * @param {string} [base] deployment base; defaults to the canonical base
 * @returns {string}
 */
export function buildLink(card, base = CANONICAL_BASE) {
  return base + packFragment(card);
}

/**
 * Byte length of the complete canonical URL for a card.
 * @param {{name: string, message: string, sender: string}} card
 * @returns {number}
 */
export function linkByteLength(card) {
  // The canonical URL is ASCII: the base is ASCII and the fragment is prefix
  // plus Base64 URL characters, so byte length equals string length. Measure
  // with the encoder to stay correct regardless.
  return encoder.encode(buildLink(card)).length;
}

/**
 * Does the card's canonical URL fit the 400-byte budget?
 * @param {{name: string, message: string, sender: string}} card
 * @returns {boolean}
 */
export function fitsUrlBudget(card) {
  return linkByteLength(card) <= MAX_URL_BYTES;
}

/**
 * Is this hash a card fragment the router should try to open? A card fragment
 * begins with the version marker ("#v1." or "v1."). Any other non-empty hash
 * (for example "#main" from a skip link, or "#section") is a page anchor, not a
 * card, and the router should ignore it rather than show the damaged-card
 * screen. An empty hash is not a card fragment either.
 * @param {unknown} hash the value of location.hash (may include the leading '#')
 * @returns {boolean}
 */
export function isCardFragment(hash) {
  if (typeof hash !== 'string') return false;
  let fragment = hash;
  if (fragment.startsWith('#')) fragment = fragment.slice(1);
  return fragment.startsWith(PAYLOAD_PREFIX);
}

/**
 * Does this hash look like a versioned card link of any version? True when the
 * hash, after an optional leading '#', matches "v<digits>." for any version
 * number (for example "v1.", "v2.", "v10."). A versioned hash is meant to be a
 * card: if its version is not the supported one, or it is otherwise malformed,
 * the router should show the damaged-card screen rather than silently fall back
 * to the card maker. A plain page anchor such as "#main" is not versioned.
 * @param {unknown} hash
 * @returns {boolean}
 */
export function isVersionedHash(hash) {
  if (typeof hash !== 'string') return false;
  let fragment = hash;
  if (fragment.startsWith('#')) fragment = fragment.slice(1);
  return /^v\d+\./.test(fragment);
}

const strictDecoder = new TextDecoder('utf-8', { fatal: true });

/**
 * Decode UTF-8 bytes strictly, rejecting invalid byte sequences.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function decodeUtf8Strict(bytes) {
  return strictDecoder.decode(bytes);
}

/**
 * Defensively unpack a fragment into a validated card or a controlled error.
 * Never throws to the caller. Recovered strings are returned as plain data and
 * are never executed, inserted as markup, or used as navigation targets.
 *
 * Accepts either a bare fragment ("#v1.PAYLOAD" or "v1.PAYLOAD") or a full URL
 * that contains such a fragment.
 * @param {unknown} input
 * @returns {{ok: true, card: {name: string, message: string, sender: string}} | {ok: false, reason: string}}
 */
export function unpackFragment(input) {
  try {
    if (typeof input !== 'string') {
      return fail('This card could not be opened.');
    }

    // Isolate the fragment. If a full URL is passed, take the part after '#'.
    let fragment = input;
    const hashIndex = fragment.indexOf('#');
    if (hashIndex >= 0) {
      fragment = fragment.slice(hashIndex + 1);
    }
    // At this point `fragment` should look like "v1.PAYLOAD".

    // Step 1: require the exact supported version prefix.
    if (!fragment.startsWith(PAYLOAD_PREFIX)) {
      return fail('This card could not be opened.');
    }
    const payload = fragment.slice(PAYLOAD_PREFIX.length);

    // Step 2: reject payloads that could never fit the URL budget. The base
    // plus prefix is fixed overhead; the payload cannot exceed the remainder.
    const overhead = encoder.encode(CANONICAL_BASE + FRAGMENT_PREFIX).length;
    if (payload.length > MAX_URL_BYTES - overhead) {
      return fail('This card could not be opened.');
    }

    // Step 3 and 4: Base64 URL decode and strict UTF-8 decode.
    const bytes = base64UrlToBytes(payload);
    const json = decodeUtf8Strict(bytes);

    // Step 5: parse JSON inside this try/catch boundary.
    const parsed = JSON.parse(json);

    // Step 6: require an array of exactly three strings.
    if (!Array.isArray(parsed) || parsed.length !== 3) {
      return fail('This card could not be opened.');
    }
    const [name, message, sender] = parsed;
    if (typeof name !== 'string' || typeof message !== 'string' || typeof sender !== 'string') {
      return fail('This card could not be opened.');
    }

    // Step 7: reapply the card validation rules.
    const validated = validateCard(name, message, sender);
    if (!validated.ok) {
      return fail('This card could not be opened.');
    }

    // Step 8: verify the canonical re-encoding fits the URL budget.
    if (!fitsUrlBudget(validated.card)) {
      return fail('This card could not be opened.');
    }

    return validated;
  } catch {
    // Any unexpected failure becomes a controlled error. No raw exception,
    // stack trace, or decoded payload ever reaches the caller.
    return fail('This card could not be opened.');
  }
}

/**
 * Decide which screen a URL hash should route to, purely, so the decision can
 * be tested without a browser:
 *   - 'make'    : an empty hash or a plain page anchor (for example "#main")
 *   - 'play'    : a supported card fragment that decodes to a valid card
 *   - 'damaged' : a supported card fragment that fails to decode, OR a
 *                 versioned hash of an unsupported version, OR any otherwise
 *                 malformed card hash
 *
 * A "#v2." link, or a "#v1." link with a broken payload, routes to 'damaged'.
 * A "#main" anchor routes to 'make'.
 * @param {unknown} hash
 * @returns {'make' | 'play' | 'damaged'}
 */
export function routeFor(hash) {
  if (typeof hash !== 'string' || hash === '' || hash === '#') return 'make';
  // A versioned hash is meant to be a card. Decide by whether it decodes.
  if (isCardFragment(hash) || isVersionedHash(hash)) {
    return unpackFragment(hash).ok ? 'play' : 'damaged';
  }
  // Any other non-empty hash is a page anchor, not a card.
  return 'make';
}
