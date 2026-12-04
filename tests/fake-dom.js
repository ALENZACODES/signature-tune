// fake-dom.js
//
// A tiny DOM document stub for testing SVG builders without a browser. It
// supports createElementNS, createTextNode, setAttribute, and appendChild, and
// it records enough structure to assert on element type, attributes, and
// children. It never interprets any string as markup.

class FakeNode {
  constructor(kind, nodeName) {
    this.kind = kind; // 'element' or 'text'
    this.nodeName = nodeName || null;
    this.attributes = {};
    this.children = [];
    this.textContent = '';
    // Form-like state used by some interface helpers under test.
    this.value = '';
    this.disabled = false;
    this.hidden = false;
    this.listeners = {};
    this.ownerDocument = null;
    // A plain style bag, enough for helpers that set a few style properties.
    this.style = {};
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name)
      ? this.attributes[name]
      : null;
  }

  removeAttribute(name) {
    delete this.attributes[name];
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    return child;
  }

  /** Replace all children with the given nodes. */
  replaceChildren(...nodes) {
    this.children = [];
    for (const n of nodes) this.children.push(n);
  }

  /** Record an event listener so a test can dispatch it. */
  addEventListener(type, handler) {
    (this.listeners[type] = this.listeners[type] || []).push(handler);
  }

  /** Dispatch a recorded event type to its listeners. */
  dispatch(type, event = {}) {
    for (const h of this.listeners[type] || []) h(event);
  }

  focus() {
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
  }
  select() { /* no-op in the stub */ }

  /** All descendant elements with the given tag name. */
  querySelectorAll(tag) {
    const out = [];
    const walk = (node) => {
      for (const c of node.children) {
        if (c.kind === 'element' && c.nodeName === tag) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
}

export class FakeDocument {
  constructor() {
    this.byId = new Map();
    this.activeElement = null;
    // A body element so DOM-backed helpers (for example the card width
    // measurer) can append and remove hidden nodes as a real document would.
    this.body = new FakeNode('element', 'body');
    this.body.ownerDocument = this;
  }

  createElementNS(_ns, name) {
    const node = new FakeNode('element', name);
    node.ownerDocument = this;
    return node;
  }

  createElement(name) {
    const node = new FakeNode('element', name);
    node.ownerDocument = this;
    return node;
  }

  createTextNode(text) {
    const node = new FakeNode('text', '#text');
    node.ownerDocument = this;
    node.textContent = String(text);
    return node;
  }

  /** Register an element under an id so getElementById finds it. */
  register(id, node) {
    node.id = id;
    this.byId.set(id, node);
    return node;
  }

  getElementById(id) {
    return this.byId.get(id) || null;
  }
}
