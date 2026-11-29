/**
 * KAV Auto Study v6.0 — DOM, MathJax v3 CHTML, Hint Extractor & Splash Screen Verification Suite
 * Runs in pure Node.js (`vm`) against the real unmodified `src/curriculum.js`, `src/solver.js`,
 * `src/page_bridge.js`, and `src/content.js` without modifying any `src/*` file.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

// ============================================================================
// Lightweight Zero-Dependency Browser DOM Mock for KAV v6.0
// ============================================================================
function splitTopLevelCommas(selectorGroup) {
  const parts = [];
  let cur = '';
  let bracketDepth = 0;
  let parenDepth = 0;
  let quote = '';
  for (let i = 0; i < selectorGroup.length; i++) {
    const ch = selectorGroup[i];
    if (quote) {
      cur += ch;
      if (ch === quote && selectorGroup[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);

    if (ch === ',' && bracketDepth === 0 && parenDepth === 0) {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function tokenizeComplexSelector(sel) {
  // Splits a single selector into combinator chain: [{ combinator: ' ' | '>', compound: '...' }, ...]
  const tokens = [];
  let cur = '';
  let bracketDepth = 0;
  let parenDepth = 0;
  let quote = '';
  let pendingCombinator = null;

  const flush = () => {
    const trimmed = cur.trim();
    if (trimmed) {
      tokens.push({ combinator: pendingCombinator, compound: trimmed });
      pendingCombinator = ' ';
      cur = '';
    }
  };

  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (quote) {
      cur += ch;
      if (ch === quote && sel[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '[') {
      bracketDepth++;
      cur += ch;
      continue;
    }
    if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      cur += ch;
      continue;
    }
    if (ch === '(') {
      parenDepth++;
      cur += ch;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      cur += ch;
      continue;
    }

    if (bracketDepth === 0 && parenDepth === 0) {
      if (ch === '>') {
        flush();
        pendingCombinator = '>';
        continue;
      }
      if (/\s/.test(ch)) {
        flush();
        continue;
      }
    }
    cur += ch;
  }
  flush();
  return tokens;
}

function matchesCompound(el, compound) {
  if (!el || el.nodeType !== 1) return false;
  let s = compound.trim();
  if (!s || s === '*') return true;

  // Extract `:not(...)` clauses first
  const notClauses = [];
  s = s.replace(/:not\(([^()]*)\)/g, (_, inner) => {
    notClauses.push(inner.trim());
    return '';
  });
  for (const nc of notClauses) {
    if (matchesCompound(el, nc)) return false;
  }

  // Extract `[attr...]` clauses
  const attrClauses = [];
  s = s.replace(/\[([^\]]+)\]/g, (_, inner) => {
    attrClauses.push(inner.trim());
    return '';
  });
  for (const ac of attrClauses) {
    const m = ac.match(/^([a-zA-Z0-9_:-]+)\s*(?:(\*=|\^=|\$=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?$/);
    if (!m) return false;
    const attrName = m[1];
    const op = m[2];
    const expected = m[3] ?? m[4] ?? m[5] ?? '';
    if (!op) {
      if (!el.hasAttribute(attrName)) return false;
    } else {
      const actual = el.getAttribute(attrName);
      if (actual === null || actual === undefined) return false;
      if (op === '=' && actual !== expected) return false;
      if (op === '*=' && !actual.includes(expected)) return false;
      if (op === '^=' && !actual.startsWith(expected)) return false;
      if (op === '$=' && !actual.endsWith(expected)) return false;
    }
  }

  // Extract `#id`
  let idMatch;
  const idRegex = /#([a-zA-Z0-9_-]+)/g;
  while ((idMatch = idRegex.exec(s)) !== null) {
    if (el.id !== idMatch[1]) return false;
  }
  s = s.replace(/#[a-zA-Z0-9_-]+/g, '');

  // Extract `.class`
  let clsMatch;
  const clsRegex = /\.([a-zA-Z0-9_-]+)/g;
  while ((clsMatch = clsRegex.exec(s)) !== null) {
    if (!el.classList.contains(clsMatch[1])) return false;
  }
  s = s.replace(/\.[a-zA-Z0-9_-]+/g, '');

  // Remaining tag name (if any)
  const tag = s.trim().toLowerCase();
  if (tag && el.tagName.toLowerCase() !== tag) return false;

  return true;
}

function matchesChain(el, chain, idx = chain.length - 1) {
  if (!el || idx < 0) return false;
  const step = chain[idx];
  if (!matchesCompound(el, step.compound)) return false;
  if (idx === 0) return true;

  const prevCombinator = step.combinator;
  if (prevCombinator === '>') {
    return Boolean(el.parentElement && matchesChain(el.parentElement, chain, idx - 1));
  }
  let p = el.parentElement;
  while (p) {
    if (matchesChain(p, chain, idx - 1)) return true;
    p = p.parentElement;
  }
  return false;
}

function matchesSelector(el, selectorGroup) {
  if (!el || el.nodeType !== 1 || !selectorGroup) return false;
  const parts = splitTopLevelCommas(selectorGroup);
  for (const part of parts) {
    const chain = tokenizeComplexSelector(part);
    if (chain.length > 0 && matchesChain(el, chain)) return true;
  }
  return false;
}

class MockClassList {
  constructor(owner) {
    this._owner = owner;
  }
  _set() {
    return new Set(
      String(this._owner._attrs.get('class') || '')
        .split(/\s+/)
        .filter(Boolean)
    );
  }
  _sync(set) {
    this._owner._attrs.set('class', Array.from(set).join(' '));
  }
  add(...names) {
    const s = this._set();
    for (const n of names) if (n) s.add(n);
    this._sync(s);
  }
  remove(...names) {
    const s = this._set();
    for (const n of names) s.delete(n);
    this._sync(s);
  }
  contains(name) {
    return this._set().has(name);
  }
  toggle(name, force) {
    const s = this._set();
    const shouldAdd = typeof force === 'boolean' ? force : !s.has(name);
    if (shouldAdd) s.add(name);
    else s.delete(name);
    this._sync(s);
    return shouldAdd;
  }
  [Symbol.iterator]() {
    return this._set().values();
  }
}

class MockTextNode {
  constructor(text, ownerDoc) {
    this.nodeType = 3;
    this.nodeValue = String(text ?? '');
    this.ownerDocument = ownerDoc;
    this.parentNode = null;
    this.parentElement = null;
  }
  get textContent() {
    return this.nodeValue;
  }
  set textContent(v) {
    this.nodeValue = String(v ?? '');
  }
}

class MockElement {
  constructor(tagName, ownerDoc) {
    this.nodeType = 1;
    this.tagName = String(tagName || 'DIV').toUpperCase();
    this.ownerDocument = ownerDoc;
    this.parentNode = null;
    this.parentElement = null;
    this.childNodes = [];
    this._attrs = new Map();
    this._listeners = new Map();
    this.style = {
      display: '',
      visibility: '',
      opacity: '1',
      pointerEvents: 'auto',
      cursor: 'pointer'
    };
    this.classList = new MockClassList(this);
    this._rect = null;
    this._value = '';
    this.checked = false;

    const self = this;
    this.dataset = new Proxy(
      {},
      {
        get(_, prop) {
          if (typeof prop !== 'string') return undefined;
          const attr = 'data-' + prop.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
          return self.getAttribute(attr) ?? undefined;
        },
        set(_, prop, val) {
          const attr = 'data-' + String(prop).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
          self.setAttribute(attr, String(val));
          return true;
        }
      }
    );
  }

  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }

  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur === this.ownerDocument?.documentElement) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  get id() {
    return this._attrs.get('id') || '';
  }
  set id(v) {
    if (v === '' || v === null || v === undefined) this._attrs.delete('id');
    else this._attrs.set('id', String(v));
  }

  get className() {
    return this._attrs.get('class') || '';
  }
  set className(v) {
    this._attrs.set('class', String(v || ''));
  }

  get href() {
    const raw = this._attrs.get('href') || '';
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    return 'https://vi.khanacademy.org' + (raw.startsWith('/') ? raw : '/' + raw);
  }
  set href(v) {
    this._attrs.set('href', String(v || ''));
  }

  get disabled() {
    return this._attrs.has('disabled');
  }
  set disabled(v) {
    if (v) this._attrs.set('disabled', '');
    else this._attrs.delete('disabled');
  }

  get alt() {
    return this._attrs.get('alt') || '';
  }
  set alt(v) {
    this._attrs.set('alt', String(v || ''));
  }

  get src() {
    return this._attrs.get('src') || '';
  }
  set src(v) {
    this._attrs.set('src', String(v || ''));
  }

  get value() {
    return this._value;
  }
  set value(v) {
    this._value = String(v ?? '');
  }

  getAttribute(name) {
    const k = String(name).toLowerCase();
    return this._attrs.has(k) ? this._attrs.get(k) : null;
  }
  setAttribute(name, val) {
    const k = String(name).toLowerCase();
    this._attrs.set(k, String(val));
    if (k === 'value') this._value = String(val);
    if (k === 'checked') this.checked = true;
  }
  removeAttribute(name) {
    this._attrs.delete(String(name).toLowerCase());
  }
  hasAttribute(name) {
    return this._attrs.has(String(name).toLowerCase());
  }

  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    child.parentElement = this;
    this.childNodes.push(child);
    return child;
  }

  removeChild(child) {
    const idx = this.childNodes.indexOf(child);
    if (idx !== -1) {
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
      child.parentElement = null;
    }
    return child;
  }

  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }

  get textContent() {
    let out = '';
    for (const c of this.childNodes) {
      out += c.textContent;
    }
    return out;
  }
  set textContent(v) {
    this.childNodes = [];
    const s = String(v ?? '');
    if (s) this.appendChild(new MockTextNode(s, this.ownerDocument));
  }

  get innerText() {
    if (this.style?.display === 'none' || this.style?.visibility === 'hidden') return '';
    let out = '';
    for (const c of this.childNodes) {
      if (c.nodeType === 3) out += c.nodeValue;
      else if (c.nodeType === 1) {
        const tag = c.tagName;
        const block = /^(DIV|P|H1|H2|H3|H4|LI|SECTION|ASIDE|NAV|TR)$/.test(tag);
        const sub = c.innerText;
        if (block && out && !out.endsWith('\n')) out += '\n';
        out += sub;
        if (block && sub && !out.endsWith('\n')) out += '\n';
      }
    }
    return out;
  }
  set innerText(v) {
    this.textContent = v;
  }

  get innerHTML() {
    return '';
  }
  set innerHTML(html) {
    this.childNodes = [];
    parseHtmlInto(String(html || ''), this, this.ownerDocument);
  }

  setRect(rect) {
    this._rect = rect;
  }

  getBoundingClientRect() {
    if (this.style?.display === 'none' || this.style?.visibility === 'hidden') {
      return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    }
    if (this._rect) {
      return {
        ...this._rect,
        right: this._rect.left + this._rect.width,
        bottom: this._rect.top + this._rect.height
      };
    }
    if (this.tagName === 'ASIDE' || (this.tagName === 'NAV' && this.getAttribute('data-sidebar') === '1')) {
      return { left: 0, top: 64, width: 280, height: 680, right: 280, bottom: 744 };
    }
    return { left: 320, top: 180, width: 160, height: 42, right: 480, bottom: 222 };
  }

  get offsetWidth() {
    return this.getBoundingClientRect().width;
  }
  get offsetHeight() {
    return this.getBoundingClientRect().height;
  }

  scrollIntoView() {}

  focus() {
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
  }

  click() {
    if (this.ownerDocument) {
      this.ownerDocument._clickLog.push({
        tag: this.tagName,
        id: this.id,
        testId: this.getAttribute('data-testid') || '',
        href: this.getAttribute('href') || '',
        text: (this.innerText || this.textContent || '').trim()
      });
    }
    this.dispatchEvent({ type: 'click', bubbles: true, cancelable: true, target: this });
  }

  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const arr = this._listeners.get(type);
    if (!arr) return;
    const i = arr.indexOf(fn);
    if (i !== -1) arr.splice(i, 1);
  }
  dispatchEvent(evt) {
    if (!evt.target) evt.target = this;
    evt.currentTarget = this;
    evt.preventDefault = evt.preventDefault || (() => {});
    evt.stopPropagation =
      evt.stopPropagation ||
      (() => {
        evt._stopped = true;
      });
    const arr = this._listeners.get(evt.type) || [];
    for (const fn of [...arr]) {
      fn.call(this, evt);
    }
    if (evt.bubbles && !evt._stopped && this.parentElement) {
      this.parentElement.dispatchEvent(evt);
    }
    return true;
  }

  matches(sel) {
    return matchesSelector(this, sel);
  }

  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (matchesSelector(cur, sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (matchesSelector(child, sel)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }

  compareDocumentPosition(other) {
    if (this === other) return 0;
    const all = [];
    const root = this.ownerDocument?.documentElement || this;
    const dfs = (n) => {
      all.push(n);
      if (n.children) for (const c of n.children) dfs(c);
    };
    dfs(root);
    const i1 = all.indexOf(this);
    const i2 = all.indexOf(other);
    if (i1 === -1 || i2 === -1) return 0;
    // Relative to `this`: if `other` comes BEFORE `this`, return PRECEDING (2); else FOLLOWING (4)
    return i2 < i1 ? 2 : 4;
  }
}

class MockInputElement extends MockElement {}
class MockTextAreaElement extends MockElement {}

function decodeHtmlEntities(s) {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&bull;/g, '•')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseHtmlInto(html, parentEl, ownerDoc) {
  const voidTags = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);
  const tagRe = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9_:-]+)\s*>|<([a-zA-Z0-9_:-]+)((?:\s+[a-zA-Z0-9_:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
  const stack = [parentEl];
  let lastIdx = 0;
  let m;

  while ((m = tagRe.exec(html)) !== null) {
    if (m.index > lastIdx) {
      const txt = decodeHtmlEntities(html.slice(lastIdx, m.index));
      if (txt) stack[stack.length - 1].appendChild(new MockTextNode(txt, ownerDoc));
    }
    lastIdx = tagRe.lastIndex;

    if (m[0].startsWith('<!--')) continue;

    if (m[1]) {
      // Closing tag
      const closeTag = m[1].toUpperCase();
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tagName === closeTag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const openTag = m[2];
    const attrStr = m[3] || '';
    const selfClose = m[4] === '/' || voidTags.has(openTag.toLowerCase());
    const el = ownerDoc.createElement(openTag);

    const attrRe = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let am;
    while ((am = attrRe.exec(attrStr)) !== null) {
      const aName = am[1];
      const aVal = decodeHtmlEntities(am[2] ?? am[3] ?? am[4] ?? '');
      el.setAttribute(aName, aVal);
    }

    stack[stack.length - 1].appendChild(el);
    if (!selfClose) stack.push(el);
  }

  if (lastIdx < html.length) {
    const tail = decodeHtmlEntities(html.slice(lastIdx));
    if (tail) stack[stack.length - 1].appendChild(new MockTextNode(tail, ownerDoc));
  }
}

function createSimulationSandbox({
  initialUrl = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration',
  initialStorage = {},
  mockFetchHandler = null
} = {}) {
  const storageMap = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear(),
    _dump: () => Object.fromEntries(storageMap.entries())
  };

  const parsedInit = new URL(initialUrl);
  const location = {
    href: parsedInit.href,
    origin: parsedInit.origin,
    pathname: parsedInit.pathname,
    assign(nextUrl) {
      const u = new URL(nextUrl, this.origin);
      this.href = u.href;
      this.pathname = u.pathname;
      this._navLog.push(u.href);
    },
    _navLog: []
  };

  const document = {
    _clickLog: [],
    _listeners: new Map(),
    visibilityState: 'visible',
    title: 'Khan Academy Toán 12',
    activeElement: null,
    createElement(tag) {
      const lower = String(tag).toLowerCase();
      if (lower === 'input') return new MockInputElement('INPUT', document);
      if (lower === 'textarea') return new MockTextAreaElement('TEXTAREA', document);
      return new MockElement(tag, document);
    },
    getElementById(id) {
      return this.documentElement.querySelector(`#${id}`);
    },
    querySelector(sel) {
      return this.documentElement.querySelector(sel);
    },
    querySelectorAll(sel) {
      return this.documentElement.querySelectorAll(sel);
    },
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      const arr = this._listeners.get(evt.type) || [];
      for (const fn of arr) fn(evt);
      return true;
    }
  };

  document.documentElement = new MockElement('HTML', document);
  document.head = new MockElement('HEAD', document);
  document.body = new MockElement('BODY', document);
  document.documentElement.appendChild(document.head);
  document.documentElement.appendChild(document.body);
  document.scrollingElement = document.documentElement;

  const winListeners = new Map();
  class FakeEvent {
    constructor(type, opts = {}) {
      this.type = type;
      Object.assign(this, opts);
    }
    preventDefault() {}
    stopPropagation() {
      this._stopped = true;
    }
  }

  class FakeDataTransfer {
    constructor() {
      this._m = new Map();
    }
    setData(k, v) {
      this._m.set(k, String(v));
    }
    getData(k) {
      return this._m.get(k) || '';
    }
  }

  let fakeNow = 1700000000000;
  const FakeDate = function (...args) {
    if (args.length === 0) return new Date(fakeNow);
    return new Date(...args);
  };
  FakeDate.now = () => fakeNow;
  FakeDate.parse = Date.parse;
  FakeDate.UTC = Date.UTC;

  let vmWindowRef = null;
  const sandbox = {
    console,
    structuredClone,
    URL,
    Math,
    Date: FakeDate,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    WeakSet,
    WeakMap,
    RegExp,
    Promise,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    location,
    document,
    localStorage,
    navigator: {},
    innerWidth: 1366,
    innerHeight: 768,
    Element: MockElement,
    HTMLInputElement: MockInputElement,
    HTMLTextAreaElement: MockTextAreaElement,
    Event: FakeEvent,
    CustomEvent: FakeEvent,
    MouseEvent: FakeEvent,
    PointerEvent: FakeEvent,
    KeyboardEvent: FakeEvent,
    InputEvent: FakeEvent,
    ClipboardEvent: FakeEvent,
    DataTransfer: FakeDataTransfer,
    scrollTo() {},
    getComputedStyle(el) {
      return {
        display: el?.style?.display || 'block',
        visibility: el?.style?.visibility || 'visible',
        opacity: el?.style?.opacity ?? '1',
        pointerEvents: el?.style?.pointerEvents || 'auto',
        cursor: el?.style?.cursor || 'pointer'
      };
    },
    // Advance virtual clock on sleep timers (<5000ms -> 1ms), while keeping long bridge timeouts (>=5000ms) alive!
    setTimeout(fn, ms = 0) {
      const delay = Number(ms) || 0;
      if (delay >= 5000) {
        return setTimeout(fn, 500);
      }
      return setTimeout(() => {
        fakeNow += Math.max(0, delay);
        fn();
      }, 1);
    },
    clearTimeout(id) {
      clearTimeout(id);
    },
    // Do not auto-fire background 950ms ticker so tests drive `runSingleCycle()` deterministically
    setInterval() {
      return 1;
    },
    clearInterval() {},
    fetch: async (...args) => {
      if (mockFetchHandler) return mockFetchHandler(...args);
      return { clone: () => ({ json: async () => ({}) }), json: async () => ({}) };
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = winListeners.get(type);
      if (!arr) return;
      const idx = arr.indexOf(fn);
      if (idx !== -1) arr.splice(idx, 1);
    },
    dispatchEvent(evt) {
      const arr = winListeners.get(evt.type) || [];
      for (const fn of [...arr]) fn(evt);
      return true;
    },
    postMessage(data) {
      setImmediate(() => {
        const arr = winListeners.get('message') || [];
        const evt = { source: vmWindowRef || sandbox.window, origin: '', data };
        for (const fn of [...arr]) fn(evt);
      });
    }
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  vmWindowRef = vm.runInContext('window', ctx);
  for (const rel of ['src/video_curriculum.js', 'src/curriculum.js', 'src/solver.js', 'src/page_bridge.js', 'src/content.js']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }

  return { sandbox, document, location, localStorage };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ============================================================================
// Verification Suite
// ============================================================================
async function runAllDomTests() {
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`  ✅ PASS: ${name}`);
    } catch (err) {
      failed++;
      console.error(`  ❌ FAIL: ${name}\n     ${err?.stack || err}`);
    }
  }

  console.log('=== KAV v6.0 DOM & Bridge Simulation Verification ===\n');

  // --------------------------------------------------------------------------
  // TEST 1: Unstarted exercise splash screen + sidebar "Thành thạo • 100%"
  // --------------------------------------------------------------------------
  await test('Bug 1: Unstarted exercise splash ("Bạn đã sẵn sàng luyện tập?" + "Hãy cùng bắt đầu nào!" + sidebar "Thành thạo • 100%") clicks start and NEVER triggers summary or claims 100%', async () => {
    const initialState = {
      stateVersion: 6,
      isRunning: true,
      playlistScope: 'mastery_full_toan12',
      loopsPerExercise: 1,
      require100Percent: true,
      mode: 'solve_100_mastery',
      minThinkSec: 4,
      maxThinkSec: 6,
      stats: { solved: 0, skipped: 0, loops: 0, videosWatched: 0 }
    };

    const { sandbox, document, location, localStorage } = createSimulationSandbox({
      initialStorage: {
        kavState_v6: JSON.stringify(initialState),
        kavLearnedCache_v4: JSON.stringify({ q_old_poisoned_4: { kind: 'input', latex: '3/3' } })
      }
    });

    await wait(30); // Let init() load state & build overlay

    // Build realistic Khan Academy page: Sidebar with `/e/` links showing "Thành thạo • 100%"
    // + Main exercise splash screen ("Bạn đã sẵn sàng luyện tập?" -> "Hãy cùng bắt đầu nào!")
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <aside data-testid="sidebar">
        <div role="group" aria-label="Danh sách nội dung">
          <a href="/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration">
            Nguyên hàm cơ bản • Thành thạo • 100%
          </a>
          <a href="/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/basic-integration">
            Nguyên hàm của hàm số lũy thừa • Thành thạo • 100%
          </a>
        </div>
      </aside>
      <main role="main">
        <div class="sidebar-mirror">
          <a href="/math/toan-lop-12-viet-nam/e/intro-to-integration">Thành thạo • 100%</a>
        </div>
        <section id="problem-area" data-testid="exercise-problem-area">
          <h2>Bạn đã sẵn sàng luyện tập?</h2>
          <p>Hãy cho chúng tôi thấy khả năng của bạn! 4 câu hỏi.</p>
          <button data-testid="lets-go-button">Hãy cùng bắt đầu nào!</button>
        </section>
      </main>
    `;
    document.body.appendChild(wrapper);

    // 1. Legacy poisoned v4 cache must have been wiped on load
    assert.strictEqual(localStorage.getItem('kavLearnedCache_v4'), null, 'Poisoned kavLearnedCache_v4 must be wiped');

    // 2. Intro start vs Summary Redo must be strictly disjoint
    const introBtn = sandbox.window.KAVController.findIntroStartButton();
    const redoBtn = sandbox.window.KAVController.findSummaryRedoButton();
    assert.ok(introBtn, 'findIntroStartButton() must locate "Hãy cùng bắt đầu nào!"');
    assert.strictEqual(introBtn.innerText.trim(), 'Hãy cùng bắt đầu nào!');
    assert.strictEqual(redoBtn, null, 'findSummaryRedoButton() must be null on intro splash');

    // 3. Summary screen & 100% check MUST BOTH BE FALSE!
    assert.strictEqual(
      sandbox.window.KAVController.isSummaryScreenVisible(),
      false,
      'isSummaryScreenVisible() MUST be false on unstarted splash screen'
    );
    assert.strictEqual(
      sandbox.window.KAVController.didSummaryAchieve100Percent(),
      false,
      'didSummaryAchieve100Percent() MUST be false before completing any question'
    );

    // 4. Execute `runSingleCycle()` and verify it clicks "Hãy cùng bắt đầu nào!" and does NOT navigate away
    document._clickLog = [];
    const startBtnEl = document.querySelector('[data-testid="lets-go-button"]');
    startBtnEl.addEventListener('click', () => {
      // Simulate Khan Academy transitioning from splash to Q1 upon click
      startBtnEl.remove();
    });

    await sandbox.window.KAVController.runSingleCycle();

    const clickedStart = document._clickLog.some((c) => c.text.includes('Hãy cùng bắt đầu nào!'));
    const clickedSidebar = document._clickLog.some((c) => c.href.includes('/e/'));
    assert.strictEqual(clickedStart, true, 'runSingleCycle() MUST click "Hãy cùng bắt đầu nào!"');
    assert.strictEqual(clickedSidebar, false, 'runSingleCycle() MUST NOT click sidebar /e/ link on splash');
    assert.strictEqual(location._navLog.length, 0, 'Must NOT navigate away from unstarted exercise');

    const savedAfter = JSON.parse(localStorage.getItem('kavState_v6'));
    assert.strictEqual(savedAfter.stats.loops, 0, 'stats.loops must remain 0 on splash start');
    assert.strictEqual(
      document.getElementById('kav-stat-loops')?.textContent,
      '0',
      'HUD loops counter must remain 0 on splash start'
    );
    const hudMsg = document.getElementById('kav-status-msg')?.textContent || '';
    assert.ok(!hudMsg.includes('Đã đạt 100%'), `HUD status must NEVER claim "Đã đạt 100%!" on splash (got: ${hudMsg})`);
  });

  // --------------------------------------------------------------------------
  // TEST 2: Summary screen accuracy check (75% retry vs 100% pass, ignoring sidebar 100%)
  // --------------------------------------------------------------------------
  await test('Bug 1b: Summary screen ignores sidebar "Thành thạo • 100%" when score badge is "3 trên 4" (75%), and only passes on genuine "4 trên 4" with 0 mistakes', async () => {
    const initialState = {
      stateVersion: 6,
      isRunning: true,
      playlistScope: 'single_current',
      require100Percent: true,
      mode: 'solve_100_mastery',
      minThinkSec: 4,
      maxThinkSec: 6
    };
    const { sandbox, document } = createSimulationSandbox({
      initialStorage: { kavState_v6: JSON.stringify(initialState) }
    });
    await wait(30);

    // Simulate transitioning 1 question ("Hiển thị tóm tắt") so `questionsCompletedInCurrentSet === 1`
    const stage = document.createElement('div');
    stage.innerHTML = `
      <aside data-testid="sidebar">
        <a href="/math/toan-lop-12-viet-nam/e/intro-to-integration">Thành thạo • 100%</a>
      </aside>
      <main role="main">
        <section id="problem-area" data-testid="exercise-problem-area">
          <button data-testid="show-summary-button">Hiển thị tóm tắt</button>
        </section>
      </main>
    `;
    document.body.appendChild(stage);

    const showSumBtn = document.querySelector('[data-testid="show-summary-button"]');
    showSumBtn.addEventListener('click', () => {
      // Transition to 3/4 (75%) summary screen while sidebar STILL says "Thành thạo • 100%"!
      document.querySelector('#problem-area').innerHTML = `
        <h2>Đã hoàn thành bài luyện tập!</h2>
        <div aria-label="Đã trả lời đúng 3 trên 4 câu hỏi">75%</div>
        <button data-testid="exercise-try-again">Thử lại</button>
      `;
    });

    await sandbox.window.KAVController.runSingleCycle();
    assert.strictEqual(sandbox.window.KAVController.getQuestionsCompletedInCurrentSet(), 1);
    assert.strictEqual(sandbox.window.KAVController.isSummaryScreenVisible(), true);
    assert.strictEqual(
      sandbox.window.KAVController.didSummaryAchieve100Percent(),
      false,
      '3/4 summary MUST NOT report 100% even when sidebar contains "Thành thạo • 100%"'
    );

    // Now update badge to 4/4 (0 mistakes in current set)
    document.querySelector('[aria-label*="trả lời đúng"]').setAttribute('aria-label', 'Đã trả lời đúng 4 trên 4 câu hỏi');
    assert.strictEqual(
      sandbox.window.KAVController.didSummaryAchieve100Percent(),
      true,
      'Genuine 4/4 summary with 0 mistakes MUST report 100%'
    );
  });

  // --------------------------------------------------------------------------
  // TEST 3: MathJax v3 CHTML `<mjx-mfrac>` decoding & full solve of `\int x^{\frac{1}{4}}\,dx =`
  // --------------------------------------------------------------------------
  await test('Bug 2a: MathJax v3 CHTML `<mjx-mfrac>` decodes `<mjx-dbox>...<mjx-den>` to `x^{\\frac{1}{4}}` (plus nested fractions) and solves `\\int x^{\\frac{1}{4}}\\,dx =` to `\\frac{4}{5}x^{\\frac{5}{4}}`', async () => {
    const { sandbox, document } = createSimulationSandbox();
    await wait(25);

    // Exact MathJax v3 CHTML markup from user/brief for `x^{\frac{1}{4}}`
    const msupHolder = document.createElement('div');
    msupHolder.innerHTML = `<mjx-msup><mjx-mi><mjx-c class="mjx-c1D465"></mjx-c></mjx-mi><mjx-script><mjx-mfrac><mjx-frac><mjx-num><mjx-n><mjx-c class="mjx-c31"></mjx-c></mjx-n></mjx-num><mjx-dbox><mjx-dtable><mjx-dtr><mjx-den><mjx-n><mjx-c class="mjx-c34"></mjx-c></mjx-n></mjx-den></mjx-dtr></mjx-dtable></mjx-dbox></mjx-frac></mjx-mfrac></mjx-script></mjx-msup>`;
    const msupNode = msupHolder.children[0];

    const decodedExp = sandbox.window.KAVPageBridge.decodeMathJaxNode(msupNode);
    assert.strictEqual(decodedExp, 'x^{\\frac{1}{4}}', `Expected x^{\\frac{1}{4}}, got ${decodedExp}`);

    // Nested fraction check: `\frac{1}{1 + \frac{2}{3}}` — outer `<mjx-mfrac>` must NOT steal inner `<mjx-den>`!
    const nestedHolder = document.createElement('div');
    nestedHolder.innerHTML = `
      <mjx-mfrac><mjx-frac>
        <mjx-num><mjx-n><mjx-c class="mjx-c31"></mjx-c></mjx-n></mjx-num>
        <mjx-dbox><mjx-dtable><mjx-dtr><mjx-den>
          <mjx-n><mjx-c class="mjx-c31"></mjx-c></mjx-n>
          <mjx-mo><mjx-c class="mjx-c2B"></mjx-c></mjx-mo>
          <mjx-mfrac><mjx-frac>
            <mjx-num><mjx-n><mjx-c class="mjx-c32"></mjx-c></mjx-n></mjx-num>
            <mjx-dbox><mjx-dtable><mjx-dtr><mjx-den><mjx-n><mjx-c class="mjx-c33"></mjx-c></mjx-n></mjx-den></mjx-dtr></mjx-dtable></mjx-dbox>
          </mjx-frac></mjx-mfrac>
        </mjx-den></mjx-dtr></mjx-dtable></mjx-dbox>
      </mjx-frac></mjx-mfrac>
    `;
    const decodedNested = sandbox.window.KAVPageBridge.decodeMathJaxNode(nestedHolder.children[0]);
    assert.strictEqual(decodedNested, '\\frac{1}{1+\\frac{2}{3}}');

    // Full Perseus question DOM for `\int x^{\frac{1}{4}}\,dx = [expression] + C`
    document.body.innerHTML = `
      <main>
        <div class="perseus-renderer">
          <p>Tìm nguyên hàm bất định sau:</p>
          <span class="mathjax-wrapper">
            <mjx-container>
              <mjx-math>
                <mjx-mo><mjx-c class="mjx-c222B"></mjx-c></mjx-mo>
                <mjx-msup>
                  <mjx-mi><mjx-c class="mjx-c1D465"></mjx-c></mjx-mi>
                  <mjx-script>
                    <mjx-mfrac>
                      <mjx-frac>
                        <mjx-num><mjx-n><mjx-c class="mjx-c31"></mjx-c></mjx-n></mjx-num>
                        <mjx-dbox><mjx-dtable><mjx-dtr><mjx-den><mjx-n><mjx-c class="mjx-c34"></mjx-c></mjx-n></mjx-den></mjx-dtr></mjx-dtable></mjx-dbox>
                      </mjx-frac>
                    </mjx-mfrac>
                  </mjx-script>
                </mjx-msup>
                <mjx-mspace></mjx-mspace>
                <mjx-mi><mjx-c class="mjx-c1D451"></mjx-c></mjx-mi>
                <mjx-mi><mjx-c class="mjx-c1D465"></mjx-c></mjx-mi>
                <mjx-mo><mjx-c class="mjx-c3D"></mjx-c></mjx-mo>
              </mjx-math>
            </mjx-container>
          </span>
          <span class="mq-editable-field"><span class="mq-textarea"><textarea></textarea></span></span>
          <span class="mathjax-wrapper">
            <mjx-container>
              <mjx-math>
                <mjx-mo><mjx-c class="mjx-c2B"></mjx-c></mjx-mo>
                <mjx-mi><mjx-c class="mjx-c1D436"></mjx-c></mjx-mi>
              </mjx-math>
            </mjx-container>
          </span>
          <button data-testid="exercise-check-answer">Kiểm tra kết quả</button>
        </div>
      </main>
    `;

    const info = sandbox.window.KAVPageBridge.inspectQuestion();
    assert.strictEqual(info.widgetType, 'expression');
    assert.strictEqual(info.hasPlusCOutside, true);
    assert.ok(
      info.candidates.some((c) => c.includes('x^{\\frac{1}{4}}')),
      `Expected candidates to contain x^{\\frac{1}{4}}, got ${JSON.stringify(info.candidates)}`
    );
    assert.ok(
      !info.candidates.some((c) => /\\frac\{1\}\{\s*\}/.test(c)),
      'Candidates must NEVER contain broken \\frac{1}{}'
    );
    assert.ok(/^q_[0-9a-z]+_\d+$/.test(info.questionHash), `Expected valid questionHash, got "${info.questionHash}"`);

    const solved = sandbox.window.KAVSolver.solveFullQuestion(info, 'intro-to-integration');
    assert.strictEqual(solved.ok, true, 'Solver must succeed on decoded MathJax v3 CHTML integral');
    assert.strictEqual(solved.latex, '\\frac{4}{5}x^{\\frac{5}{4}}');
  });

  // --------------------------------------------------------------------------
  // TEST 4: `extractHintConclusion()` with step badge `3 / 3` + conclusion formula
  // --------------------------------------------------------------------------
  await test('Bug 2c: `extractHintConclusion()` on hint with step badge `3 / 3` + `Kết luận: \\int x^{1/4} dx = \\frac{4}{5}x^{5/4} + C` extracts `\\frac{4}{5}x^{\\frac{5}{4}}` and NEVER `"3/3"`', async () => {
    const { sandbox, document } = createSimulationSandbox();
    await wait(25);

    // Case A: KaTeX/annotation math span inside `.perseus-hint-renderer` alongside `3 / 3` step badge
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint-row">
            <span class="perseus-hint-label">1 / 3</span>
            <div class="perseus-hint-renderer">Áp dụng quy tắc lũy thừa ngược cho nguyên hàm.</div>
          </div>
          <div class="hint-row">
            <span class="perseus-hint-label">2 / 3</span>
            <div class="perseus-hint-renderer">Cộng 1 vào số mũ: 1/4 + 1 = 5/4.</div>
          </div>
          <div class="hint-row">
            <span class="perseus-hint-label">3 / 3</span>
            <div class="perseus-hint-renderer">
              <span>3 / 3</span>
              <p>Kết luận: <span class="katex"><annotation encoding="application/x-tex">\\int x^{1/4} dx = \\frac{4}{5}x^{5/4} + C</annotation></span></p>
            </div>
          </div>
          <button class="perseus-hint-button">Xem thêm gợi ý (3/3)</button>
        </div>
      </main>
    `;

    const resKatex = sandbox.window.KAVPageBridge.extractHintConclusion();
    assert.strictEqual(resKatex.ok, true);
    assert.strictEqual(resKatex.latex, '\\frac{4}{5}x^{\\frac{5}{4}}');
    assert.notStrictEqual(resKatex.latex, '3/3');

    // Case B: Plain-text conclusion fallback inside `.perseus-hint-renderer` with `3 / 3` step badge
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint-row">
            <span class="hint-step-badge">3 / 3</span>
            <div class="perseus-hint-renderer">3 / 3
Kết luận: \\int x^{1/4} dx = \\frac{4}{5}x^{5/4} + C</div>
          </div>
        </div>
      </main>
    `;
    const resPlain = sandbox.window.KAVPageBridge.extractHintConclusion();
    assert.strictEqual(resPlain.ok, true);
    assert.strictEqual(resPlain.latex, '\\frac{4}{5}x^{\\frac{5}{4}}');

    // Case C: Only step badges (`3 / 3`) and prose without `=` conclusion -> MUST return `{ ok: false }`, NEVER `"3/3"`!
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint-step-badge">3 / 3</div>
          <div class="perseus-hint-renderer">3 / 3 Hãy rút gọn phân số ở tử số và mẫu số.</div>
        </div>
      </main>
    `;
    const resNoConclusion = sandbox.window.KAVPageBridge.extractHintConclusion();
    assert.strictEqual(resNoConclusion.ok, false, 'Hint without conclusion equation must NOT return step counter');
  });

  // --------------------------------------------------------------------------
  // TEST 5: Passive `document_start` GraphQL `itemDataAnswerless` capture
  // --------------------------------------------------------------------------
  await test('Bug 2b: Passive `window.fetch` GraphQL hook captures `itemDataAnswerless` and enriches `inspectQuestion()`', async () => {
    const perseusPayload = {
      data: {
        assessmentItem: {
          item: {
            id: 'item_frac_exp_01',
            itemDataAnswerless: JSON.stringify({
              question: {
                content: 'Tìm nguyên hàm bất định:\n\n$\\displaystyle \\int x^{\\frac{1}{4}}\\,dx =$ [[☃ expression 1]] $+ C$',
                widgets: {
                  'expression 1': { type: 'expression', options: {} }
                }
              }
            })
          }
        }
      }
    };

    const { sandbox, document } = createSimulationSandbox({
      mockFetchHandler: async () => ({
        clone: () => ({ json: async () => perseusPayload }),
        json: async () => perseusPayload
      })
    });
    await wait(20);

    // Simulate Khan Academy calling GraphQL via `window.fetch`
    await sandbox.window.fetch('https://vi.khanacademy.org/api/internal/graphql/getAssessmentItem', {
      method: 'POST'
    });
    await wait(20);

    document.body.innerHTML = `
      <main>
        <div class="perseus-renderer">
          <p>Tìm nguyên hàm bất định:</p>
          <span class="katex"><annotation encoding="application/x-tex">\\int x^{\\frac{1}{4}}\\,dx =</annotation></span>
          <span class="mq-editable-field"><span class="mq-textarea"><textarea></textarea></span></span>
          <button data-testid="exercise-check-answer">Kiểm tra</button>
        </div>
      </main>
    `;

    const info = sandbox.window.KAVPageBridge.inspectQuestion();
    assert.ok(
      info.rawQuestionContent.includes('[[☃ expression 1]]'),
      `Expected captured rawQuestionContent from GraphQL, got: ${info.rawQuestionContent}`
    );
    assert.strictEqual(info.hasPlusCOutside, true);
  });

  // --------------------------------------------------------------------------
  // TEST 6: Learned cache v6 hardening (`>= 15` chars hash seed + rejects `"3/3"`)
  // --------------------------------------------------------------------------
  await test('Bug 2d: `kavLearnedCache_v6` rejects `< 15` char hash seeds and strips poisoned `"3/3"` / `"1 / 3"` entries so solver runs cleanly', async () => {
    const { sandbox, document } = createSimulationSandbox();
    await wait(20);

    // Too-short DOM (< 15 non-whitespace chars) must produce empty `questionHash`
    document.body.innerHTML = `
      <main>
        <div class="perseus-renderer">
          <p>x = ?</p>
          <input type="text" class="perseus-input" />
          <button data-testid="exercise-check-answer">Kiểm tra</button>
        </div>
      </main>
    `;
    const shortInfo = sandbox.window.KAVPageBridge.inspectQuestion();
    assert.strictEqual(shortInfo.questionHash, '', 'Short seed (< 15 chars) must return empty questionHash');

    // Now render full `\int x^{\frac{1}{4}}\,dx =` question and compute its real hash
    document.body.innerHTML = `
      <main>
        <div class="perseus-renderer">
          <p>Tìm nguyên hàm bất định sau:</p>
          <span class="katex"><annotation encoding="application/x-tex">\\int x^{\\frac{1}{4}}\\,dx =</annotation></span>
          <span class="mq-editable-field"><span class="mq-textarea"><textarea></textarea></span></span>
          <span class="katex"><annotation encoding="application/x-tex">+ C</annotation></span>
          <button data-testid="exercise-check-answer">Kiểm tra kết quả</button>
        </div>
      </main>
    `;
    const fullInfo = sandbox.window.KAVPageBridge.inspectQuestion();
    assert.ok(fullInfo.questionHash.length > 5, 'Full question must produce non-empty questionHash');

    // Boot a fresh sandbox pre-poisoned with `"3/3"` under that exact `questionHash` in `kavLearnedCache_v6`
    const poisonedSandbox = createSimulationSandbox({
      initialStorage: {
        kavState_v6: JSON.stringify({
          stateVersion: 6,
          isRunning: true,
          mode: 'solve_100_mastery',
          minThinkSec: 4,
          maxThinkSec: 6
        }),
        kavLearnedCache_v6: JSON.stringify({
          [fullInfo.questionHash]: { kind: 'input', latex: '3/3' },
          q_short_8: { kind: 'input', latex: '999' }
        })
      }
    });
    await wait(25);

    const qWrap = poisonedSandbox.document.createElement('div');
    qWrap.innerHTML = `
      <main>
        <div class="perseus-renderer">
          <p>Tìm nguyên hàm bất định sau:</p>
          <span class="katex"><annotation encoding="application/x-tex">\\int x^{\\frac{1}{4}}\\,dx =</annotation></span>
          <span class="mq-editable-field"><span class="mq-textarea"><textarea></textarea></span></span>
          <span class="katex"><annotation encoding="application/x-tex">+ C</annotation></span>
          <button data-testid="exercise-check-answer">Kiểm tra kết quả</button>
        </div>
      </main>
    `;
    poisonedSandbox.document.body.appendChild(qWrap);

    const checkBtn = poisonedSandbox.document.querySelector('[data-testid="exercise-check-answer"]');
    checkBtn.addEventListener('click', () => {
      // Simulate Khan Academy revealing Next after check
      const nxt = poisonedSandbox.document.createElement('button');
      nxt.setAttribute('data-testid', 'exercise-next-question');
      nxt.textContent = 'Câu hỏi tiếp theo';
      nxt.addEventListener('click', () => nxt.remove());
      poisonedSandbox.document.querySelector('.perseus-renderer').appendChild(nxt);
    });

    const cyclePromise = poisonedSandbox.sandbox.window.KAVController.runSingleCycle();
    await wait(15);
    poisonedSandbox.sandbox.window.KAVController.skipWait();
    await wait(15);
    poisonedSandbox.sandbox.window.KAVController.skipWait();
    await cyclePromise;
    const previewText = poisonedSandbox.document.getElementById('kav-math-preview')?.textContent || '';
    assert.ok(
      !previewText.includes('3/3'),
      `HUD preview must NEVER show poisoned "3/3" (got: ${previewText})`
    );
    assert.ok(
      previewText.includes('\\frac{4}{5}'),
      `HUD preview must show true solver answer \\frac{4}{5}x^{\\frac{5}{4}} (got: ${previewText})`
    );
  });

  // --------------------------------------------------------------------------
  // TEST 7: v6.2 All-Widget Hint Learning (`radio`, `multi_radio`, `dropdown`, prose numeric without `=`)
  // --------------------------------------------------------------------------
  await test('v6.2 All-Widget Hint Extractor: learns radio, multi_radio, dropdown, and prose-only numeric conclusions', async () => {
    const { sandbox, document } = createSimulationSandbox();
    await wait(20);

    // 7a. Single-choice radio hint with live `.perseus-hint-label` (`3 / 3`) + `.perseus-renderer`
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint perseus-hint-renderer">
            <span class="perseus-hint-label">3 / 3</span>
            <div class="perseus-renderer"><p>Vậy đáp án đúng là: x = 2 là tiệm cận đứng.</p></div>
          </div>
        </div>
      </main>
    `;
    const rRadio = sandbox.window.KAVPageBridge.extractHintConclusion({
      widgetType: 'radio',
      choices: [
        { index: 0, text: 'x = -2 là tiệm cận đứng' },
        { index: 1, text: 'x = 2 là tiệm cận đứng' },
        { index: 2, text: 'y = 2 là tiệm cận ngang' }
      ]
    });
    assert.strictEqual(rRadio.ok, true, `Radio hint failed: ${JSON.stringify(rRadio)}`);
    assert.strictEqual(rRadio.kind, 'choice_content');
    assert.strictEqual(rRadio.choiceIndex, 1);

    // 7b. Multi-select radio hint
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint perseus-hint-renderer">
            <span class="perseus-hint-label">2 / 2</span>
            <div class="perseus-renderer"><p>Các mệnh đề đúng là: Hàm số đồng biến trên (0, 2) và Cực đại tại x = 2.</p></div>
          </div>
        </div>
      </main>
    `;
    const rMulti = sandbox.window.KAVPageBridge.extractHintConclusion({
      widgetType: 'multi_radio',
      choices: [
        { index: 0, text: 'Hàm số đồng biến trên (0, 2)' },
        { index: 1, text: 'Hàm số nghịch biến trên (0, 2)' },
        { index: 2, text: 'Cực đại tại x = 2' }
      ]
    });
    assert.strictEqual(rMulti.ok, true, `Multi-radio hint failed: ${JSON.stringify(rMulti)}`);
    assert.strictEqual(rMulti.kind, 'multi_choice_contents');
    assert.deepStrictEqual(Array.from(rMulti.choiceIndices), [0, 2]);

    // 7c. Dropdown hint
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint perseus-hint-renderer">
            <span class="perseus-hint-label">2 / 2</span>
            <div class="perseus-renderer"><p>Vì f'(x) > 0 nên hàm số đồng biến trên khoảng này.</p></div>
          </div>
        </div>
      </main>
    `;
    const rDrop = sandbox.window.KAVPageBridge.extractHintConclusion({
      widgetType: 'dropdown',
      dropdownOptions: ['đồng biến', 'nghịch biến', 'không đổi']
    });
    assert.strictEqual(rDrop.ok, true, `Dropdown hint failed: ${JSON.stringify(rDrop)}`);
    assert.strictEqual(rDrop.kind, 'dropdown');
    assert.strictEqual(rDrop.optionText, 'đồng biến');

    // 7d. Numeric hint WITHOUT `=` sign (prose conclusion)
    document.body.innerHTML = `
      <main>
        <div class="perseus-hints-renderer">
          <div class="hint perseus-hint-renderer">
            <span class="perseus-hint-label">3 / 3</span>
            <div class="perseus-renderer"><p>Kết luận: Vậy giá trị lớn nhất cần tìm là 42.</p></div>
          </div>
        </div>
      </main>
    `;
    const rNum = sandbox.window.KAVPageBridge.extractHintConclusion({ widgetType: 'numeric' });
    assert.strictEqual(rNum.ok, true, `Prose numeric hint failed: ${JSON.stringify(rNum)}`);
    assert.strictEqual(rNum.latex, '42');
  });

  console.log(`\n=== DOM Verification Summary: ${passed}/${passed + failed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

runAllDomTests();
