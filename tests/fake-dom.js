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
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name)
      ? this.attributes[name]
      : null;
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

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
  createElementNS(_ns, name) {
    return new FakeNode('element', name);
  }

  createElement(name) {
    return new FakeNode('element', name);
  }

  createTextNode(text) {
    const node = new FakeNode('text', '#text');
    node.textContent = String(text);
    return node;
  }
}
