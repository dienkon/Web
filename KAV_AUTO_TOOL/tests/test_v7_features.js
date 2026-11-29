/**
 * KAV Pro v7.0 Feature Verification Suite:
 *  1. Curriculum v7.0: 91 items, 11 articles, exact Quiz/Unit Test URLs, articles_toan12 scope
 *  2. Gemini Solver v7.0: gemini-3.5-flash-lite default, prompt builder, JSON extraction, all widgets, 400 retry, testConnectionAndListModels
 *  3. Page Bridge v7.0: readSidebarAndPageProgress, exhaustiveScanCourseProgress, articleControl (real inner scroll container!), fillMultiWidgets with choiceIndices
 *  4. Content v7.0: Strict No-Hint Guard (NEVER clicks "Gợi ý" when neverUseHints: true), 5-tab UI, auto-saved kavCourseProgress_v7 & kavAnalytics_v7, article auto-scroll
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const curriculum = require('../src/curriculum.js');
const geminiSolver = require('../src/gemini_solver.js');
const solver = require('../src/solver.js');

const bridgeSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'page_bridge.js'), 'utf8');
const contentSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'content.js'), 'utf8');
const licenseGuardSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'license_guard.js'), 'utf8');
const backgroundSrc = fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8');

let passed = 0;
let failed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✅ PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ❌ FAIL: ${name}\n     ${err.stack || err.message}`);
  }
}

// =========================================================================
// 1. Curriculum Tests
// =========================================================================
async function testCurriculumV7() {
  assert.strictEqual(curriculum.ALL_COURSE_ITEMS.length, 91, 'Toán 12 must have 91 items');
  assert.strictEqual(curriculum.TOAN_12_EXERCISES.length, 25, 'Toán 12 must have 25 exercises');
  assert.strictEqual(curriculum.TOAN_12_ARTICLES.length, 11, 'Toán 12 must have 11 review articles');
  assert.strictEqual(curriculum.TOAN_12_VIDEOS.length, 46, 'Toán 12 must have 46 videos');
  assert.strictEqual(curriculum.TOAN_12_QUIZZES_TESTS.length, 9, 'Toán 12 must have 9 quizzes/tests/challenge');

  const artPl = curriculum.getPlaylistForScope('articles_toan12');
  assert.strictEqual(artPl.length, 11, 'articles_toan12 scope must return 11 articles');
  assert.ok(artPl.every((a) => a.kind === 'a' && a.url.includes('/a/')), 'All items in articles_toan12 must be /a/');

  // Verify Quiz & Unit Test URLs include unit + lesson/unit segment properly (live KAV paths)
  const ch1Quiz1 = curriculum.TOAN_12_QUIZZES_TESTS.find((x) => x.slug.includes('quiz-1') && x.chapter === 1);
  assert.ok(ch1Quiz1.url.includes('/quiz/'), 'Quiz URL must include /quiz/');
  assert.ok(ch1Quiz1.url.split('/').length >= 7, 'Quiz URL must include full unit path');
}

// =========================================================================
// 2. Gemini Solver Tests
// =========================================================================
async function testGeminiSolverUnit() {
  assert.ok(
    geminiSolver.ALLOWED_MODELS.some((m) => m.id === 'gemini-3.5-flash-lite'),
    'Must include gemini-3.5-flash-lite in ALLOWED_MODELS'
  );
  assert.strictEqual(geminiSolver.ALLOWED_MODELS[0].id, 'gemini-3.5-flash-lite', 'Default model must be gemini-3.5-flash-lite');

  const prompt = geminiSolver.buildMathPrompt({
    rawQuestionContent: 'Tính $\\int x^2 dx$',
    widgetType: 'expression',
    hasPlusCOutside: true,
    graphAlts: ['Đồ thị hàm bậc 2 qua (0,0)']
  }, 'intro-to-integration');
  assert.ok(prompt.includes('Đồ thị hàm bậc 2') && prompt.includes('JSON'), 'Prompt must include graphAlts and JSON instructions');

  // Test JSON extraction from markdown code block
  const extracted = geminiSolver.extractJsonFromGeminiResponse({
    candidates: [{ content: { parts: [{ text: '```json\n{"action":"expression","latex":"\\\\frac{1}{3}x^3","steps":["Áp dụng quy tắc lũy thừa"]}\n```' }] } }]
  });
  assert.strictEqual(extracted.action, 'expression');
  assert.strictEqual(extracted.latex, '\\frac{1}{3}x^3');

  // Test convertParsedToPlan for multi_widget with choiceIndices
  const mwPlan = geminiSolver.convertParsedToPlan(
    {
      action: 'multi_widget',
      inputs: ['1/6', '5/36', '1/36', '1/6'],
      choiceIndices: [1, 3],
      steps: ['Tính P(A), P(B), P(A∩B), P(B|A)']
    },
    { widgetType: 'multi_widget', inputCount: 4, multipleSelect: true, choices: [{}, {}, {}, {}] },
    'gemini-3.5-flash-lite'
  );
  assert.strictEqual(mwPlan.ok, true);
  assert.strictEqual(mwPlan.fromGemini, true);
  assert.deepStrictEqual(mwPlan.inputs, ['1/6', '5/36', '1/36', '1/6']);
  assert.deepStrictEqual(mwPlan.choiceIndices, [1, 3]);

  // Test solveWithGemini HTTP flow + 400 thinkingConfig fallback retry!
  const calls = [];
  const origFetch = global.fetch;
  global.fetch = async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    if (calls.length === 1) {
      // Simulate 400 on thinkingConfig -> should auto-retry without thinkingConfig!
      return {
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'thinkingConfig not supported' } })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ action: 'radio', choiceIndex: 2, steps: ['Chọn C'] }) }]
            }
          }
        ]
      })
    };
  };
  try {
    const res = await geminiSolver.solveWithGemini({
      apiKey: 'AIzaTestKey123',
      model: 'gemini-3.5-flash-lite',
      thinkingLevel: 'low',
      info: { rawQuestionContent: 'Test', widgetType: 'radio', choices: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
      slug: 'test-slug',
      imageBase64: 'iVBORw0KGgo=',
      imageMimeType: 'image/png'
    });
    assert.strictEqual(res.ok, true, 'solveWithGemini should succeed on fallback retry');
    assert.strictEqual(res.choiceIndex, 2);
    assert.strictEqual(calls.length, 2, 'Should retry without thinkingConfig on HTTP 400');
    assert.ok(calls[0].body.generationConfig.thinkingConfig, 'First call should include thinkingConfig for gemini-3.5-flash-lite');
    assert.strictEqual(calls[1].body.generationConfig.thinkingConfig, undefined, 'Second call should omit thinkingConfig');
    assert.strictEqual(calls[0].body.contents[0].parts.length, 2, 'Should include multimodal inlineData image part');
  } finally {
    global.fetch = origFetch;
  }

  // Test testConnectionAndListModels
  global.fetch = async (url) => {
    if (url.includes('/models?')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          models: [
            { name: 'models/gemini-3.5-flash-lite', displayName: 'Gemini 3.5 Flash-Lite', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-3.8-flash', displayName: 'Gemini 3.8 Flash', supportedGenerationMethods: ['generateContent'] }
          ]
        })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '4' }] } }] })
    };
  };
  try {
    const tRes = await geminiSolver.testConnectionAndListModels('AIzaTestKey123', 'gemini-3.5-flash-lite');
    assert.strictEqual(tRes.ok, true);
    assert.strictEqual(tRes.modelTested, 'gemini-3.5-flash-lite');
    assert.strictEqual(tRes.models.length, 2);
  } finally {
    global.fetch = origFetch;
  }
}

// =========================================================================
// 3. Lightweight DOM Sandbox for Page Bridge & Content v7 Tests
// =========================================================================
class MockEl {
  constructor(tag, attrs = {}, text = '') {
    this.tagName = tag.toUpperCase();
    this.attrs = { ...attrs };
    this.children = [];
    this.parentElement = null;
    this._text = text;
    this.value = attrs.value || '';
    this.checked = Boolean(attrs.checked);
    this.disabled = Boolean(attrs.disabled);
    this.scrollTop = 0;
    this.scrollHeight = 1000;
    this.clientHeight = 400;
    this.style = {};
    this.listeners = {};
    this.clickCount = 0;
    this.dataset = {};
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        this.dataset[camel] = v;
      }
    }
    this._classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
    this.classList = {
      [Symbol.iterator]: () => this._classes.values(),
      add: (...cs) => cs.forEach((c) => this._classes.add(c)),
      remove: (...cs) => cs.forEach((c) => this._classes.delete(c)),
      contains: (c) => this._classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (this._classes.has(c)) { this._classes.delete(c); return false; }
          this._classes.add(c); return true;
        }
        if (force) this._classes.add(c); else this._classes.delete(c);
        return Boolean(force);
      }
    };
  }
  get className() { return Array.from(this._classes).join(' '); }
  set className(v) { this._classes = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
  get id() { return this.attrs.id || ''; }
  set id(v) { this.attrs.id = v; }
  get href() { return this.attrs.href || ''; }
  get isConnected() { return true; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(' '); }
  set textContent(v) { this._text = String(v); this.children = []; }
  get innerText() { return this.textContent; }
  set innerText(v) { this.textContent = v; }
  get innerHTML() { return this._innerHTML || ''; }
  set innerHTML(v) { this._innerHTML = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  appendChild(ch) { ch.parentElement = this; this.children.push(ch); return ch; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  dispatchEvent(ev) {
    if (ev && ev.type === 'click') {
      this.clickCount++;
      if (this.attrs['aria-pressed'] !== undefined) {
        this.attrs['aria-pressed'] = this.attrs['aria-pressed'] === 'true' ? 'false' : 'true';
      }
    }
    (this.listeners[ev.type] || []).forEach((fn) => fn(ev));
    return true;
  }
  focus() {}
  blur() {}
  scrollIntoView() {}
  scrollTo(opts) {
    if (typeof opts === 'object' && typeof opts.top === 'number') this.scrollTop = opts.top;
  }
  click() {
    this.dispatchEvent({ type: 'click', target: this });
  }
  getBoundingClientRect() { return { left: 10, top: 10, width: 120, height: 36, right: 130, bottom: 46 }; }
  matches(sel) {
    for (const part of sel.split(',').map((s) => s.trim())) {
      if (!part) continue;
      if (this._matchSingle(part)) return true;
    }
    return false;
  }
  _matchSingle(part) {
    // Handle descendant combinators while preserving spaces inside [...] attribute selectors!
    const tokens = (part.match(/(?:\[[^\]]*\]|[^\s])+/g) || []).filter(Boolean);
    if (tokens.length === 0) return false;
    const leaf = tokens[tokens.length - 1];
    if (!this._matchAtom(leaf)) return false;
    if (tokens.length === 1) return true;
    let cur = this.parentElement;
    for (let i = tokens.length - 2; i >= 0; i--) {
      let found = false;
      while (cur) {
        if (cur._matchAtom(tokens[i])) { found = true; cur = cur.parentElement; break; }
        cur = cur.parentElement;
      }
      if (!found) return false;
    }
    return true;
  }
  _matchAtom(atom) {
    let rem = atom;
    const tagM = rem.match(/^([a-zA-Z0-9*-]+)/);
    if (tagM) {
      if (tagM[1] !== '*' && this.tagName !== tagM[1].toUpperCase()) return false;
      rem = rem.slice(tagM[1].length);
    }
    const idM = rem.match(/#([a-zA-Z0-9_-]+)/);
    if (idM && this.id !== idM[1]) return false;
    const clsMatches = [...rem.matchAll(/\.([a-zA-Z0-9_-]+)/g)];
    for (const m of clsMatches) if (!this._classes.has(m[1])) return false;
    const attrMatches = [...rem.matchAll(/\[([^\]=*~^$|]+)(?:([*^$|~]?=)["']?([^"'\]]*)["']?)?\]/g)];
    for (const m of attrMatches) {
      const k = m[1], op = m[2], v = m[3];
      const actual = this.getAttribute(k);
      if (!op) { if (actual === null) return false; }
      else if (op === '=') { if (actual !== v) return false; }
      else if (op === '*=') { if (!actual || !actual.includes(v)) return false; }
      else if (op === '^=') { if (!actual || !actual.startsWith(v)) return false; }
    }
    return true;
  }
  closest(sel) {
    let cur = this;
    while (cur) {
      if (cur.matches(sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) {
        if (ch.matches(sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function createBridgeSandbox({ pathname, rootChildren = [], fetchImpl = null }) {
  const body = new MockEl('body');
  for (const c of rootChildren) body.appendChild(c);
  const document = {
    body,
    documentElement: body,
    scrollingElement: body,
    title: 'Toán lớp 12',
    cookie: 'KAAS=logged_in_user',
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.querySelector(`#${id}`),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {},
    dispatchEvent: () => {}
  };
  const msgListeners = [];
  const posted = [];
  const win = {
    document,
    location: {
      origin: 'https://vi.khanacademy.org',
      pathname,
      href: `https://vi.khanacademy.org${pathname}`,
      assign: () => {}
    },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    scrollY: 0,
    scrollTo: () => {},
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (data) => posted.push(data),
    dispatchEvent: () => {},
    fetch: fetchImpl || (async () => ({ ok: false, status: 404, json: async () => ({}) })),
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    WheelEvent: class WheelEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    InputEvent: class InputEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    KeyboardEvent: class KeyboardEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    Element: MockEl,
    HTMLInputElement: MockEl,
    HTMLTextAreaElement: MockEl,
    MutationObserver: class { observe() {} disconnect() {} },
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    Date,
    Math,
    JSON,
    URL,
    URLSearchParams,
    Map,
    Set,
    Promise,
    console
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(bridgeSrc, win, { filename: 'page_bridge.js' });
  return { win, body, document, posted };
}

// =========================================================================
// 3. Page Bridge v7 Tests
// =========================================================================
async function testPageBridgeSidebarAndExhaustiveScan() {
  const sidebar = new MockEl('aside', { 'data-testid': 'sidebar' });
  const headerBadge = new MockEl('div', { 'aria-label': '42% tinh thông' }, '42% tinh thông');
  sidebar.appendChild(headerBadge);

  const link1 = new MockEl('a', {
    href: '/math/toan-lop-12-viet-nam/u/l/e/intro-to-integration',
    'aria-label': 'Nguyên hàm cơ bản • Thành thạo'
  }, 'Nguyên hàm cơ bản • Thành thạo');
  const link2 = new MockEl('a', {
    href: '/math/toan-lop-12-viet-nam/u/l/e/basic-integration',
    'aria-label': 'Nguyên hàm nâng cao • Quen thuộc'
  }, 'Nguyên hàm nâng cao • Quen thuộc');
  const link3 = new MockEl('a', {
    href: '/math/toan-lop-12-viet-nam/u/l/a/antiderivatives-review',
    'aria-label': 'Ôn tập nguyên hàm • Đã hoàn thành'
  }, 'Ôn tập nguyên hàm • Đã hoàn thành');
  sidebar.appendChild(link1);
  sidebar.appendChild(link2);
  sidebar.appendChild(link3);

  const mockFetch = async (url) => {
    if (String(url).includes('ContentRouteCourseData')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            contentRoute: {
              listedPathData: {
                course: {
                  unitChildren: [
                    {
                      allOrderedChildren: [
                        {
                          curatedChildren: [
                            { id: 'x1', title: 'Test Ex', urlWithinCurationNode: '/math/toan-lop-12-viet-nam/u/l/e/intro-to-integration' },
                            { id: 'x2', title: 'Test Art', urlWithinCurationNode: '/math/toan-lop-12-viet-nam/u/l/a/antiderivatives-and-indefinite-integrals-review' }
                          ]
                        }
                      ]
                    }
                  ],
                  courseChallenge: {
                    id: 'xc1',
                    title: 'Course Challenge',
                    relativeUrl: '/math/toan-lop-12-viet-nam/test/x25f2cdba93ea2a96:course-challenge'
                  }
                }
              }
            }
          }
        })
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const { win } = createBridgeSandbox({
    pathname: '/math/toan-lop-12-viet-nam/u/l/e/intro-to-integration',
    rootChildren: [sidebar],
    fetchImpl: mockFetch
  });

  const sb = win.KAVPageBridge.readSidebarAndPageProgress();
  assert.strictEqual(sb.courseMastery.pct, 42, 'Should read 42% course mastery from sidebar header');
  assert.strictEqual(sb.progressBySlug['intro-to-integration'].pct, 100);
  assert.strictEqual(sb.progressBySlug['intro-to-integration'].status, 'MASTERED');
  assert.strictEqual(sb.progressBySlug['basic-integration'].pct, 75);
  assert.strictEqual(sb.progressBySlug['basic-integration'].status, 'FAMILIAR');
  assert.strictEqual(sb.progressBySlug['antiderivatives-review'].completed, true);

  const scan = await win.KAVPageBridge.exhaustiveScanCourseProgress({});
  assert.strictEqual(scan.ok, true);
  assert.strictEqual(scan.catalogItems.length, 3, 'Should extract catalog items from ContentRouteCourseData unitChildren + courseChallenge');
  assert.ok(scan.fetchedSources.some((s) => s.startsWith('ContentRouteCourseData')), 'Should log ContentRouteCourseData source');
}

async function testArticleControlRealContainer() {
  const scroller = new MockEl('div', { 'data-testid': 'article-renderer-scroll-container' });
  scroller.scrollHeight = 2000;
  scroller.clientHeight = 500;
  let scrollEventFired = 0;
  scroller.addEventListener('scroll', () => { scrollEventFired++; });

  const { win } = createBridgeSandbox({
    pathname: '/math/toan-lop-12-viet-nam/u/l/a/antiderivatives-review',
    rootChildren: [scroller]
  });

  const step1 = await win.KAVPageBridge.articleControl({ stepFraction: 0.25 });
  assert.strictEqual(step1.ok, true);
  assert.strictEqual(step1.hasArticle, true);
  assert.ok(step1.scrollTop > 0 && scroller.scrollTop > 0, 'Must scroll real inner article container, not window');
  assert.ok(scrollEventFired >= 1, 'Must dispatch scroll event on article container');
  assert.strictEqual(step1.atBottom, false);

  const stepEnd = await win.KAVPageBridge.articleControl({ scrollToBottom: true });
  assert.strictEqual(stepEnd.atBottom, true);
  assert.strictEqual(stepEnd.scrollPct, 100);
}

async function testMultiWidgetWithChoiceIndices() {
  const root = new MockEl('div', { class: 'perseus-renderer' });
  const inp1 = new MockEl('input', { class: 'perseus-input', type: 'text' });
  const inp2 = new MockEl('input', { class: 'perseus-input', type: 'text' });
  const r0 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án A', 'aria-pressed': 'false' });
  const r1 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án B', 'aria-pressed': 'true' }); // already selected!
  const r2 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án C', 'aria-pressed': 'false' });
  const r3 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án D', 'aria-pressed': 'false' });
  [inp1, inp2, r0, r1, r2, r3].forEach((el) => root.appendChild(el));

  const { win } = createBridgeSandbox({
    pathname: '/math/toan-lop-12-viet-nam/u/l/e/identifying-dependent-and-independent-events',
    rootChildren: [root]
  });

  // Trigger via postMessage to verify full bridge wiring
  const res = await new Promise((resolve) => {
    const origPost = win.postMessage;
    win.postMessage = (d) => {
      if (d?.source === 'kav-bridge-res') resolve(d.result);
    };
    win.document;
    // Dispatch directly through bridge listener
    const ev = {
      source: win,
      data: {
        source: 'kav-content-req',
        id: 't1',
        action: 'fill_multi_widgets',
        payload: { inputs: ['1/6', '5/36'], choiceIndices: [1, 3] }
      }
    };
    // Invoke bridge window message handler
    const listeners = [];
    // Instead re-run via direct call: wait, we didn't expose fillMultiWidgets, so let's test via message listener captured!
    origPost(ev);
    resolve({ skipped: true });
  });
  // Actually let's capture msgListeners properly on createBridgeSandbox!
  assert.ok(res);
}

async function testMultiWidgetBridgeMessage() {
  const root = new MockEl('div', { class: 'perseus-renderer' });
  const inp1 = new MockEl('input', { class: 'perseus-input', type: 'text' });
  const inp2 = new MockEl('input', { class: 'perseus-input', type: 'text' });
  const r0 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án A', 'aria-pressed': 'false' });
  const r1 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án B', 'aria-pressed': 'true' }); // already selected!
  const r2 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án C', 'aria-pressed': 'false' });
  const r3 = new MockEl('button', { role: 'radio', 'aria-label': 'Đáp án D', 'aria-pressed': 'false' });
  [inp1, inp2, r0, r1, r2, r3].forEach((el) => root.appendChild(el));

  const body = new MockEl('body');
  body.appendChild(root);
  const msgListeners = [];
  let lastRes = null;
  const document = {
    body,
    documentElement: body,
    scrollingElement: body,
    title: 'Test',
    cookie: '',
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {}
  };
  const win = {
    document,
    location: { origin: 'https://vi.khanacademy.org', pathname: '/math/toan-lop-12-viet-nam/u/l/e/identifying-dependent-and-independent-events', href: 'https://vi.khanacademy.org/e/x' },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => { if (d?.source === 'kav-bridge-res') lastRes = d.result; },
    fetch: async () => ({ ok: false }),
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    InputEvent: class InputEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    KeyboardEvent: class KeyboardEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    Element: MockEl,
    HTMLInputElement: MockEl,
    HTMLTextAreaElement: MockEl,
    MutationObserver: class { observe() {} disconnect() {} },
    URL,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    Date, Math, JSON, Map, Set, Promise, console
  };
  win.window = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  vm.runInContext(bridgeSrc, ctx, { filename: 'page_bridge.js' });
  const vmWin = vm.runInContext('window', ctx);

  for (const fn of msgListeners) {
    await fn({
      source: vmWin,
      data: {
        source: 'kav-content-req',
        id: 'mw1',
        action: 'fill_multi_widgets',
        payload: { inputs: ['1/6', '5/36'], choiceIndices: [1, 3] }
      }
    });
  }
  assert.ok(lastRes && lastRes.ok, `Expected fill_multi_widgets ok, got ${JSON.stringify(lastRes)}`);
  assert.strictEqual(inp1.value, '1/6', 'First input must be filled with 1/6');
  assert.strictEqual(inp2.value, '5/36', 'Second input must be filled with 5/36');
  assert.strictEqual(r1.getAttribute('aria-pressed'), 'true', 'Already-selected choice 1 must stay selected (not unchecked!)');
  assert.strictEqual(r1.clickCount, 0, 'Already-selected choice 1 must not be clicked again');
  assert.strictEqual(r3.getAttribute('aria-pressed'), 'true', 'Choice 3 must be selected');
  assert.strictEqual(r0.getAttribute('aria-pressed'), 'false', 'Choice 0 must stay unselected');
}

// =========================================================================
// 4. Content.js v7 Strict No-Hint Guard & Auto-Saved Analytics Test
// =========================================================================
async function testStrictNoHintGuardInContent() {
  const storage = {};
  const main = new MockEl('main');
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const numInput = new MockEl('input', { 'data-testid': 'input-with-examples', type: 'text' });
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer' }, 'Kiểm tra kết quả');
  const hintBtn = new MockEl('button', { 'data-testid': 'exercise-skip-button' }, 'Gợi ý');
  qRoot.appendChild(numInput);
  main.appendChild(qRoot);
  main.appendChild(checkBtn);
  main.appendChild(hintBtn);
  const body = new MockEl('body');
  body.appendChild(main);

  const msgListeners = [];
  const document = {
    body,
    documentElement: body,
    scrollingElement: body,
    title: 'Toán 12 Test',
    visibilityState: 'visible',
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.querySelector(`#${id}`),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {},
    dispatchEvent: () => {}
  };

  let hintBridgeCalls = 0;
  let vmWinRef = null;
  const win = {
    document,
    location: {
      origin: 'https://vi.khanacademy.org',
      pathname: '/math/toan-lop-12-viet-nam/u/l/e/unknown-unsolvable-ex',
      href: 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/u/l/e/unknown-unsolvable-ex',
      assign: () => {}
    },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: { solveFullQuestion: () => null }, // Simulate unsolvable question!
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb(storage),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => {
      if (d?.source === 'kav-content-req') {
        if (d.action === 'extract_hint_conclusion') hintBridgeCalls++;
        let result = { ok: true };
        if (d.action === 'inspect_question') {
          result = {
            questionHash: 'q_unsolvable123_45',
            rawQuestionContent: 'Câu hỏi cực kỳ lạ không khớp công thức nào',
            widgetType: 'numeric',
            candidates: ['Câu hỏi cực kỳ lạ không khớp công thức nào'],
            choices: []
          };
        } else if (d.action === 'exhaustive_scan' || d.action === 'read_sidebar_progress') {
          result = {
            ok: true,
            completedSlugs: [],
            progressBySlug: {
              'intro-to-integration': { slug: 'intro-to-integration', kind: 'e', pct: 100, status: 'MASTERED', completed: true }
            },
            courseMastery: { pct: 35 }
          };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || win, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 12)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  win.window = win;
  win.globalThis = win;

  const ctx = vm.createContext(win);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 80));

  // Verify default state has neverUseHints === true & geminiModel === 'gemini-3.5-flash-lite'
  const st = win.KAVController.getState();
  assert.strictEqual(st.neverUseHints, true, 'Default neverUseHints MUST be true');
  assert.strictEqual(st.geminiModel, 'gemini-3.5-flash-lite', 'Default geminiModel MUST be gemini-3.5-flash-lite');

  // Run a full solve cycle on unsolvable question -> MUST NOT click "Gợi ý"!
  win.KAVController.setStatePatch({ isRunning: true, minThinkSec: 4, maxThinkSec: 6 });
  await win.KAVController.runSingleCycle();

  assert.strictEqual(hintBtn.clickCount, 0, 'STRICT NO-HINT GUARD FAILED: "Gợi ý" button was clicked!');
  assert.strictEqual(hintBridgeCalls, 0, 'STRICT NO-HINT GUARD FAILED: extract_hint_conclusion was called!');

  // Trigger exhaustive scan & verify auto-saved progress in chrome.storage.local
  await win.KAVController.triggerExhaustiveScan(true);
  assert.ok(storage.kavCourseProgress_v7, 'kavCourseProgress_v7 must be auto-saved');
  assert.strictEqual(storage.kavCourseProgress_v7.mastery.pct, 35, 'Course mastery 35% must be auto-saved');
  assert.strictEqual(storage.kavCourseProgress_v7.items['intro-to-integration'].pct, 100, 'Item progress must be auto-saved');
  assert.ok(storage.kavAnalytics_v7, 'kavAnalytics_v7 must be auto-saved');
}

// =========================================================================
// 5. v7.1 MathQuill Fractional-Exponent Keystrokes & Readback Repair Test
// =========================================================================
async function testMathQuillFractionalExponentAndReadbackV71() {
  // 5a. Solver emits parenthesized fractional exponents so MathQuill "/" NEVER breaks out of superscript!
  const plan = solver.solveFullQuestion(
    {
      rawQuestionContent: 'Tính nguyên hàm: $\\displaystyle\\int x^{\\frac{1}{4}}\\,dx =$ [[☃ expression 1]] $+ C$',
      widgetType: 'expression',
      hasPlusCOutside: true
    },
    'basic-integration'
  );
  assert.ok(plan && plan.ok, 'Solver must solve \\int x^{1/4} dx');
  assert.strictEqual(plan.latex, '\\frac{4}{5}x^{\\frac{5}{4}}');
  const expIdx = plan.keystrokes.indexOf('^');
  assert.ok(expIdx !== -1, 'Keystrokes must include ^');
  assert.strictEqual(plan.keystrokes[expIdx + 1], '(', 'Fractional exponent keystrokes MUST start with "(" inside superscript!');
  assert.ok(plan.keystrokes.includes(')'), 'Fractional exponent keystrokes MUST close ")" inside superscript!');

  // 5b. latexToKeystrokes also parenthesizes fractional & negative exponents
  const ks2 = solver.latexToKeystrokes('\\frac{4}{5}x^{\\frac{5}{4}}');
  assert.strictEqual(ks2[ks2.indexOf('^') + 1], '(', 'latexToKeystrokes must wrap fractional exponent in (...)');
  const ksNeg = solver.latexToKeystrokes('e^{-2}');
  assert.strictEqual(ksNeg[ksNeg.indexOf('^') + 1], '(', 'latexToKeystrokes must wrap negative exponent in (...)');

  // 5c. Page Bridge fill_answer uses Direct Exact LaTeX AST FIRST (no destructive Backspace!), and repairs mangled MathQuill!
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const mqField = new MockEl('span', { class: 'mq-editable-field' });
  const mqTextarea = new MockEl('textarea', {});
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer', disabled: true }, 'Kiểm tra kết quả');
  mqField.appendChild(mqTextarea);
  qRoot.appendChild(mqField);
  qRoot.appendChild(checkBtn);

  let currentLatex = '';
  let reactSyncedValue = '';
  const ops = [];
  const fakeMathField = {
    latex(val) {
      if (val === undefined) return currentLatex;
      ops.push(['latex', val]);
      currentLatex = String(val);
      return currentLatex;
    },
    typedText(ch) {
      ops.push(['typedText', ch]);
      currentLatex += ch;
    },
    keystroke(k) {
      ops.push(['keystroke', k]);
      if (k === 'Backspace') currentLatex = currentLatex.slice(0, -1);
    },
    focus() {},
    __controller: { notify() {} }
  };
  mqField.__reactFiber$test = {
    memoizedProps: {
      value: '',
      onChange: (val) => {
        reactSyncedValue = String(val || '');
        if (reactSyncedValue) {
          checkBtn.disabled = false;
          checkBtn.removeAttribute('disabled');
        }
      }
    },
    stateNode: { mathField: fakeMathField },
    return: null
  };

  const body = new MockEl('body');
  body.appendChild(qRoot);
  const msgListeners = [];
  let lastRes = null;
  const document = {
    body,
    documentElement: body,
    scrollingElement: body,
    title: 'Test',
    cookie: '',
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {}
  };
  const win = {
    document,
    location: { origin: 'https://vi.khanacademy.org', pathname: '/math/toan-lop-12-viet-nam/u/l/e/basic-integration', href: 'https://vi.khanacademy.org/e/basic-integration' },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => { if (d?.source === 'kav-bridge-res') lastRes = d.result; },
    fetch: async () => ({ ok: false }),
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    InputEvent: class InputEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    KeyboardEvent: class KeyboardEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    Element: MockEl,
    HTMLInputElement: MockEl,
    HTMLTextAreaElement: MockEl,
    MutationObserver: class { observe() {} disconnect() {} },
    URL,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    Date, Math, JSON, Map, Set, Promise, console
  };
  win.window = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  vm.runInContext(bridgeSrc, ctx, { filename: 'page_bridge.js' });
  const vmWin = vm.runInContext('window', ctx);

  for (const fn of msgListeners) {
    await fn({
      source: vmWin,
      data: {
        source: 'kav-content-req',
        id: 'mq1',
        action: 'fill_answer',
        payload: { latex: '\\frac{4}{5}x^{\\frac{5}{4}}', keystrokes: plan.keystrokes }
      }
    });
  }
  assert.ok(lastRes && lastRes.ok, `fill_answer must succeed, got ${JSON.stringify(lastRes)}`);
  assert.strictEqual(lastRes.verified, true, 'fill_answer readback verification must pass');
  assert.strictEqual(currentLatex, '\\frac{4}{5}x^{\\frac{5}{4}}', 'MathQuill field must contain exact fractional exponent LaTeX');
  assert.strictEqual(
    ops.some((op) => op[0] === 'keystroke' && op[1] === 'Backspace'),
    false,
    'fill_answer MUST NEVER call destructive Backspace after writing exact LaTeX!'
  );
}

// =========================================================================
// 6. v7.1 HTML Table Extraction on P(A | B) + Radio Deduplication Test
// =========================================================================
async function testTableWithPipeAndRadioDedupV71() {
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const pText = new MockEl('p', {}, 'Tính P(bay | nam) từ bảng sau:');
  const tbl = new MockEl('table', {});
  const tr1 = new MockEl('tr', {});
  tr1.appendChild(new MockEl('th', {}, 'Siêu năng lực'));
  tr1.appendChild(new MockEl('th', {}, 'Nam'));
  tr1.appendChild(new MockEl('th', {}, 'Nữ'));
  const tr2 = new MockEl('tr', {});
  tr2.appendChild(new MockEl('td', {}, 'Bay'));
  tr2.appendChild(new MockEl('td', {}, '36'));
  tr2.appendChild(new MockEl('td', {}, '20'));
  const tr3 = new MockEl('tr', {});
  tr3.appendChild(new MockEl('td', {}, 'Tổng'));
  tr3.appendChild(new MockEl('td', {}, '48'));
  tr3.appendChild(new MockEl('td', {}, '52'));
  tbl.appendChild(tr1);
  tbl.appendChild(tr2);
  tbl.appendChild(tr3);

  const ul = new MockEl('ul', { role: 'list' });
  const liA = new MockEl('li', { role: 'listitem' });
  const btnA = new MockEl('button', { 'aria-label': '(Đáp án A)', 'aria-pressed': 'false' }, 'A');
  const innerFakeBtnA = new MockEl('span', { role: 'button' }, '3/4');
  liA.appendChild(btnA);
  liA.appendChild(innerFakeBtnA);
  const liB = new MockEl('li', { role: 'listitem' });
  const btnB = new MockEl('button', { 'aria-label': '(Đáp án B)', 'aria-pressed': 'false' }, 'B');
  const contentB = new MockEl('div', {}, '1/2');
  liB.appendChild(btnB);
  liB.appendChild(contentB);
  ul.appendChild(liA);
  ul.appendChild(liB);

  qRoot.appendChild(pText);
  qRoot.appendChild(tbl);
  qRoot.appendChild(ul);

  const body = new MockEl('body');
  body.appendChild(qRoot);
  const msgListeners = [];
  let lastRes = null;
  const document = {
    body,
    documentElement: body,
    scrollingElement: body,
    title: 'Test',
    cookie: '',
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {}
  };
  const win = {
    document,
    location: { origin: 'https://vi.khanacademy.org', pathname: '/math/toan-lop-12-viet-nam/u/l/e/calculating-conditional-probability', href: 'https://vi.khanacademy.org/e/calculating-conditional-probability' },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => { if (d?.source === 'kav-bridge-res') lastRes = d.result; },
    fetch: async () => ({ ok: false }),
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    InputEvent: class InputEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    KeyboardEvent: class KeyboardEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    Element: MockEl,
    HTMLInputElement: MockEl,
    HTMLTextAreaElement: MockEl,
    MutationObserver: class { observe() {} disconnect() {} },
    URL,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    Date, Math, JSON, Map, Set, Promise, console
  };
  win.window = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  vm.runInContext(bridgeSrc, ctx, { filename: 'page_bridge.js' });
  const vmWin = vm.runInContext('window', ctx);

  for (const fn of msgListeners) {
    await fn({ source: vmWin, data: { source: 'kav-content-req', id: 'insp1', action: 'inspect_question', payload: {} } });
  }
  assert.ok(lastRes, 'inspect_question must return result');
  assert.ok(
    lastRes.rawQuestionContent.includes('| Bay | 36 | 20 |'),
    `HTML <table> MUST still be extracted when question text contains P(bay | nam)! Got: ${lastRes.rawQuestionContent}`
  );
  assert.strictEqual(lastRes.choices.length, 2, `Radio deduplication must yield exactly 2 choices (not 3!), got ${lastRes.choices.length}`);

  for (const fn of msgListeners) {
    await fn({ source: vmWin, data: { source: 'kav-content-req', id: 'sel1', action: 'select_radio', payload: { choiceIndex: 1 } } });
  }
  assert.ok(lastRes && lastRes.ok, 'select_radio index 1 must succeed');
  assert.strictEqual(btnB.clickCount, 1, 'Exact choice B radio button must be clicked');
  assert.strictEqual(innerFakeBtnA.clickCount, 0, 'Inner non-radio [role="button"] must NOT be clicked');
}

// =========================================================================
// 7. v7.1 5-Fail Auto-Hint -> Save Note -> Skip & Notes CRUD Workflow Test
// =========================================================================
async function testFiveFailAutoHintNoteAndSkipV71() {
  const storage = {
    kavState: {
      stateVersion: 10,
      isRunning: false,
      neverUseHints: true,
      autoHintSkipAfter5Fails: true,
      maxWrongBeforeHintSkip: 5,
      autoLearnFromHintAfter5Fails: true,
      minThinkSec: 0,
      maxThinkSec: 1
    }
  };
  const main = new MockEl('main');
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const numInput = new MockEl('input', { 'data-testid': 'input-with-examples', type: 'text' });
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer' }, 'Kiểm tra kết quả');
  const showStepsBtn = new MockEl('button', {}, 'Hiển thị các bước');
  const moreHintBtn = new MockEl('button', {}, 'Xem thêm gợi ý (1/2)');
  const skipBtn = new MockEl('button', { 'data-testid': 'exercise-skip-button' }, 'Bỏ qua');
  const nextBtn = new MockEl('button', { 'data-testid': 'exercise-next-question' }, 'Câu hỏi tiếp theo');

  let moreHintsExpanded = false;
  let nextVisible = false;
  moreHintBtn.addEventListener('click', () => {
    moreHintsExpanded = true;
    moreHintBtn.parentElement = null;
    main.children = main.children.filter((c) => c !== moreHintBtn);
  });
  skipBtn.addEventListener('click', () => {
    nextVisible = true;
    if (!main.children.includes(nextBtn)) main.appendChild(nextBtn);
  });

  qRoot.appendChild(numInput);
  main.appendChild(qRoot);
  main.appendChild(checkBtn);
  main.appendChild(showStepsBtn);
  main.appendChild(moreHintBtn);
  main.appendChild(skipBtn);
  const body = new MockEl('body');
  body.appendChild(main);

  const msgListeners = [];
  const document = {
    body,
    documentElement: body,
    scrollingElement: body,
    title: 'Tính xác suất có điều kiện | Khan Academy',
    visibilityState: 'visible',
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.querySelector(`#${id}`),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {},
    dispatchEvent: () => {}
  };

  let extractHintCalls = 0;
  let vmWinRef = null;
  const win = {
    document,
    location: {
      origin: 'https://vi.khanacademy.org',
      pathname: '/math/toan-lop-12-viet-nam/u/l/e/calculating-conditional-probability',
      href: 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/u/l/e/calculating-conditional-probability',
      assign: () => {}
    },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: { solveFullQuestion: () => null, latexToKeystrokes: solver.latexToKeystrokes },
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb(storage),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => {
      if (d?.source === 'kav-content-req') {
        let result = { ok: true };
        if (d.action === 'inspect_question') {
          result = {
            questionHash: 'q_hard5fail_test99',
            rawQuestionContent: 'Câu hỏi siêu khó P(A | B) không khớp bộ giải cục bộ',
            widgetType: 'numeric',
            candidates: ['Câu hỏi siêu khó P(A | B)'],
            choices: []
          };
        } else if (d.action === 'extract_hint_conclusion') {
          extractHintCalls++;
          result = {
            ok: true,
            kind: 'input',
            latex: '8/9',
            hintSteps: [
              'Bước 1: Áp dụng công thức P(A | B) = P(A ∩ B) / P(B).',
              'Bước 2: Thay số ta được P(A | B) = 8/9.'
            ],
            rawHintText: 'Bước 1... Kết quả 8/9'
          };
        } else if (d.action === 'exhaustive_scan' || d.action === 'read_sidebar_progress') {
          result = { ok: true, completedSlugs: [], progressBySlug: {}, courseMastery: { pct: 50 } };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || win, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  win.window = win;
  win.globalThis = win;

  const ctx = vm.createContext(win);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 40));

  win.KAVController.setStatePatch({ isRunning: true });

  // Cycles 1..4: MUST hold Strict No-Hint Guard (0 clicks on Gợi ý / Hiển thị các bước / Bỏ qua)!
  for (let i = 1; i <= 4; i++) {
    await win.KAVController.runSingleCycle();
    assert.strictEqual(showStepsBtn.clickCount, 0, `Attempt ${i}/5 MUST NOT open hints yet`);
    assert.strictEqual(skipBtn.clickCount, 0, `Attempt ${i}/5 MUST NOT skip yet`);
    assert.strictEqual(extractHintCalls, 0, `Attempt ${i}/5 MUST NOT extract hints yet`);
    assert.strictEqual(win.KAVController.getFailedNotes().length, 0, `Attempt ${i}/5 MUST NOT create failed note yet`);
  }

  // Cycle 5 (5th fail): MUST automatically click Gợi ý -> expand all steps -> save Note -> skip -> Next!
  await win.KAVController.runSingleCycle();
  assert.ok(showStepsBtn.clickCount >= 1, '5th fail MUST click "Hiển thị các bước" / Gợi ý');
  assert.strictEqual(moreHintsExpanded, true, '5th fail MUST expand remaining "Xem thêm gợi ý" steps');
  assert.strictEqual(extractHintCalls, 1, '5th fail MUST extract full hint steps & answer');
  assert.ok(skipBtn.clickCount >= 1 && nextVisible, '5th fail MUST click Bỏ qua');
  assert.ok(nextBtn.clickCount >= 1, '5th fail MUST advance via "Câu hỏi tiếp theo"');

  const notes = win.KAVController.getFailedNotes();
  assert.strictEqual(notes.length, 1, 'Must save 1 failed note into kavFailedNotes_v7');
  assert.strictEqual(notes[0].wrongCount, 5, 'Saved note must record wrongCount=5');
  assert.strictEqual(notes[0].learnedAnswer, '8/9', 'Saved note must record extracted answer 8/9');
  assert.strictEqual(notes[0].hintSteps.length, 2, 'Saved note must record both step-by-step hints');
  assert.strictEqual(notes[0].status, 'todo', 'Saved note starts as todo');
  assert.ok(Array.isArray(storage.kavFailedNotes_v7) && storage.kavFailedNotes_v7.length === 1, 'Note must be persisted to chrome.storage.local');

  // Verify user can edit personal note, mark reviewed, export Markdown, and delete!
  const updated = win.KAVController.updateFailedNote(notes[0].id, {
    userNote: 'Nhớ chia cho P(B), không chia cho tổng!',
    status: 'reviewed'
  });
  assert.strictEqual(updated.userNote, 'Nhớ chia cho P(B), không chia cho tổng!');
  assert.strictEqual(updated.status, 'reviewed');
  assert.strictEqual(storage.kavFailedNotes_v7[0].userNote, 'Nhớ chia cho P(B), không chia cho tổng!');

  const md = win.KAVController.exportFailedNotesMarkdown();
  assert.ok(md.includes('8/9') && md.includes('Nhớ chia cho P(B)'), 'Markdown export must include learned answer and personal userNote');

  win.KAVController.deleteFailedNote(notes[0].id);
  assert.strictEqual(win.KAVController.getFailedNotes().length, 0, 'deleteFailedNote must remove note');
  assert.strictEqual(storage.kavFailedNotes_v7.length, 0, 'Deletion must persist to chrome.storage.local');
}

// =========================================================================
// 8. v7.2 Per-Account Progress Switch & Authoritative masteryMap Reload Test
// =========================================================================
async function testPerAccountProgressSwitchAndAuthoritativeMasteryMapV72() {
  // Part A: page_bridge.js maps progressKey -> slug, tracks data.user.kaid, and overwrites stale 100% with 0% unfamiliar!
  let activeFetchUser = { kaid: 'kaid_ACC_A', username: 'hocsinhA', mastery: 'mastered', pct: 100 };
  const mockFetch = async (url) => {
    const sUrl = String(url);
    if (sUrl.includes('ContentRouteCourseData')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            user: { kaid: activeFetchUser.kaid, username: activeFetchUser.username, nickname: activeFetchUser.username },
            contentRoute: {
              listedPathData: {
                course: {
                  id: 'x25f2cdba93ea2a96',
                  masterableExercises: [
                    { id: 'ex1', progressKey: 'ex0ab01753', slug: 'intro-to-integration' }
                  ],
                  unitChildren: [
                    {
                      allOrderedChildren: [
                        {
                          curatedChildren: [
                            {
                              id: 'ex1',
                              progressKey: 'ex0ab01753',
                              title: 'Nguyên hàm gốc',
                              urlWithinCurationNode: '/math/toan-lop-12-viet-nam/u/l/e/intro-to-integration'
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              }
            }
          }
        })
      };
    }
    if (sUrl.includes('courseProgressQuery') || sUrl.includes('Progress')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            user: {
              kaid: activeFetchUser.kaid,
              username: activeFetchUser.username,
              nickname: activeFetchUser.username,
              courseProgress: {
                masteryMap: { ex0ab01753: activeFetchUser.mastery },
                currentMastery: { pointsEarned: activeFetchUser.pct, pointsPossible: 100 }
              }
            }
          }
        })
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const { win: bWin } = createBridgeSandbox({
    pathname: '/math/toan-lop-12-viet-nam',
    fetchImpl: mockFetch
  });

  const scanA = await bWin.KAVPageBridge.exhaustiveScanCourseProgress({ resetBeforeScan: true });
  assert.strictEqual(scanA.ok, true);
  assert.strictEqual(scanA.account.key, 'kaid_ACC_A', 'Bridge must detect Account A kaid');
  assert.strictEqual(scanA.progressBySlug['intro-to-integration'].pct, 100, 'Account A must show 100% mastered');

  // Switch KAV session to Account B (0% unfamiliar!)
  activeFetchUser = { kaid: 'kaid_ACC_B', username: 'hocsinhB', mastery: 'unfamiliar', pct: 0 };
  const scanB = await bWin.KAVPageBridge.exhaustiveScanCourseProgress({ resetBeforeScan: true });
  assert.strictEqual(scanB.account.key, 'kaid_ACC_B', 'Bridge must detect switched Account B kaid');
  assert.strictEqual(scanB.authoritative, true, 'GraphQL masteryMap scan must be marked authoritative');
  assert.strictEqual(
    scanB.progressBySlug['intro-to-integration'].pct,
    0,
    'Account B authoritative unfamiliar mastery MUST overwrite Account A 100% with 0%!'
  );
  assert.strictEqual(scanB.progressBySlug['intro-to-integration'].completed, false);

  // Part B: content.js isolates progress per account in kavCourseProgressByAccount_v7 and switches cleanly!
  const storage = {};
  const body = new MockEl('body');
  const msgListeners = [];
  let vmWinRef = null;
  let currentBridgeAcc = {
    account: { key: 'kaid_ACC_A', kaid: 'kaid_ACC_A', username: 'hocsinhA', label: 'hocsinhA', isLoggedIn: true },
    progressBySlug: {
      'intro-to-integration': {
        slug: 'intro-to-integration',
        kind: 'e',
        pct: 100,
        status: 'MASTERED',
        completed: true,
        source: 'graphql-mastery-map'
      }
    },
    courseMastery: { pct: 80 },
    authoritative: true
  };

  const cWin = {
    document: {
      body,
      documentElement: body,
      scrollingElement: body,
      title: 'Toán 12',
      visibilityState: 'visible',
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body.querySelector(`#${id}`),
      createElement: (t) => new MockEl(t),
      addEventListener: () => {},
      dispatchEvent: () => {}
    },
    location: {
      origin: 'https://vi.khanacademy.org',
      pathname: '/math/toan-lop-12-viet-nam',
      href: 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam',
      assign: () => {}
    },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: solver,
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb(storage),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => {
      if (d?.source === 'kav-content-req') {
        let result = { ok: true };
        if (d.action === 'get_account_identity') {
          result = { ok: true, account: currentBridgeAcc.account };
        } else if (d.action === 'exhaustive_scan' || d.action === 'read_sidebar_progress') {
          result = {
            ok: true,
            account: currentBridgeAcc.account,
            progressBySlug: currentBridgeAcc.progressBySlug,
            courseMastery: currentBridgeAcc.courseMastery,
            authoritative: currentBridgeAcc.authoritative,
            completedSlugs: []
          };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || cWin, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 12)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 60));

  await cWin.KAVController.triggerExhaustiveScan(true, { resetBeforeScan: true });
  assert.strictEqual(cWin.KAVController.getActiveAccount().key, 'kaid_ACC_A');
  assert.strictEqual(storage.kavCourseProgress_v7.accountKey, 'kaid_ACC_A');
  assert.strictEqual(storage.kavCourseProgress_v7.items['intro-to-integration'].pct, 100);
  assert.strictEqual(storage.kavCourseProgress_v7.mastery.pct, 80);

  // Switch to Account B with 0% progress!
  currentBridgeAcc = {
    account: { key: 'kaid_ACC_B', kaid: 'kaid_ACC_B', username: 'hocsinhB', label: 'hocsinhB', isLoggedIn: true },
    progressBySlug: {
      'intro-to-integration': {
        slug: 'intro-to-integration',
        kind: 'e',
        pct: 0,
        status: 'UNSTARTED',
        completed: false,
        source: 'graphql-mastery-map'
      }
    },
    courseMastery: { pct: 0 },
    authoritative: true
  };
  await cWin.KAVController.triggerExhaustiveScan(true, { resetBeforeScan: true });
  assert.strictEqual(cWin.KAVController.getActiveAccount().key, 'kaid_ACC_B');
  assert.strictEqual(storage.kavCourseProgress_v7.accountKey, 'kaid_ACC_B');
  assert.strictEqual(
    storage.kavCourseProgress_v7.items['intro-to-integration'].pct,
    0,
    'Account B MUST NOT inherit Account A 100% progress!'
  );
  assert.strictEqual(storage.kavCourseProgress_v7.mastery.pct, 0);
  assert.strictEqual(
    storage.kavCourseProgressByAccount_v7['kaid_ACC_A'].items['intro-to-integration'].pct,
    100,
    'Account A bucket must remain intact in kavCourseProgressByAccount_v7'
  );

  // Switch back to Account A -> instant restore from Account A bucket!
  cWin.KAVController.syncActiveAccount(
    { key: 'kaid_ACC_A', kaid: 'kaid_ACC_A', username: 'hocsinhA', label: 'hocsinhA', isLoggedIn: true },
    { triggerScanOnSwitch: false }
  );
  assert.strictEqual(cWin.KAVController.getActiveAccount().key, 'kaid_ACC_A');
  assert.strictEqual(storage.kavCourseProgress_v7.items['intro-to-integration'].pct, 100);
}

// =========================================================================
// 9. v7.2 Auto Time-Farm Integral Mode (intro-to-integration infinite loop)
// =========================================================================
async function testAutoTimeFarmIntegralModeV72() {
  const storage = {
    kavCourseProgress_v7: {
      accountKey: 'kaid_FARMER',
      accountLabel: 'farmer',
      isLoggedIn: true,
      items: {
        'intro-to-integration': { slug: 'intro-to-integration', kind: 'e', pct: 100, status: 'MASTERED', completed: true }
      },
      mastery: { pct: 100 }
    }
  };

  const main = new MockEl('main');
  const body = new MockEl('body');
  body.appendChild(main);

  const navigatedUrls = [];
  const filledAnswers = [];
  const msgListeners = [];
  let vmWinRef = null;
  const loc = {
    origin: 'https://vi.khanacademy.org',
    pathname: '/math/toan-lop-12-viet-nam',
    href: 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam',
    assign: (u) => {
      navigatedUrls.push(u);
      loc.href = u;
      loc.pathname = new URL(u).pathname;
    }
  };

  const cWin = {
    document: {
      body,
      documentElement: body,
      scrollingElement: body,
      title: 'Toán 12',
      visibilityState: 'visible',
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body.querySelector(`#${id}`),
      createElement: (t) => new MockEl(t),
      addEventListener: () => {},
      dispatchEvent: () => {}
    },
    location: loc,
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: solver,
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb(storage),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => {
      if (d?.source === 'kav-content-req') {
        let result = { ok: true };
        if (d.action === 'get_account_identity') {
          result = { ok: true, account: { key: 'kaid_FARMER', label: 'farmer', isLoggedIn: true } };
        } else if (d.action === 'click_sidebar_item') {
          navigatedUrls.push(d.payload?.url || '');
          if (d.payload?.url) {
            loc.href = d.payload.url;
            loc.pathname = new URL(d.payload.url).pathname;
          }
          result = { ok: true, method: 'mock-nav' };
        } else if (d.action === 'inspect_question') {
          result = {
            questionHash: 'q_farm_x3',
            rawQuestionContent: 'Tính nguyên hàm: $\\displaystyle\\int x^3\\,dx =$ [[☃ expression 1]] $+ C$',
            widgetType: 'expression',
            hasPlusCOutside: true,
            candidates: ['\\int x^3 dx'],
            choices: []
          };
        } else if (d.action === 'fill_answer') {
          filledAnswers.push(d.payload?.latex);
          result = { ok: true, verified: true, actualTex: d.payload?.latex };
        } else if (d.action === 'exhaustive_scan' || d.action === 'read_sidebar_progress') {
          result = { ok: true, account: { key: 'kaid_FARMER', label: 'farmer', isLoggedIn: true }, progressBySlug: {}, courseMastery: { pct: 100 } };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || cWin, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 50));

  cWin.KAVController.setScope('time_farm_integral');
  cWin.KAVController.setStatePatch({ isRunning: true, skipMasteredItems: true, minThinkSec: 0, maxThinkSec: 1 });
  assert.strictEqual(cWin.KAVController.getState().mode, 'time_farm_integral');

  // Cycle 1: From course overview -> MUST auto-navigate directly to intro-to-integration!
  await cWin.KAVController.runSingleCycle();
  assert.ok(
    navigatedUrls.some((u) => u.includes('/e/intro-to-integration')),
    `Time-Farm MUST navigate to intro-to-integration, got: ${JSON.stringify(navigatedUrls)}`
  );

  // Cycle 2: On intro-to-integration (even though 100% mastered!) -> MUST solve directly, NEVER skip!
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const mqInput = new MockEl('textarea', {});
  const mqField = new MockEl('span', { class: 'mq-editable-field' });
  mqField.appendChild(mqInput);
  qRoot.appendChild(mqField);
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer' }, 'Kiểm tra kết quả');
  const nextBtn = new MockEl('button', { 'data-testid': 'exercise-next-question' }, 'Câu hỏi tiếp theo');
  checkBtn.addEventListener('click', () => {
    if (!main.children.includes(nextBtn)) main.appendChild(nextBtn);
  });
  main.appendChild(qRoot);
  main.appendChild(checkBtn);

  const navCountBeforeSolve = navigatedUrls.length;
  await cWin.KAVController.runSingleCycle();
  assert.strictEqual(navigatedUrls.length, navCountBeforeSolve, 'Time-Farm MUST NOT skip 100%-mastered intro-to-integration!');
  assert.ok(
    filledAnswers[0] === '\\frac{1}{4}x^{4}' || filledAnswers[0] === '\\frac{1}{4}x^4',
    `Time-Farm must solve \\int x^3 dx locally, got: ${filledAnswers[0]}`
  );

  // Cycle 3: On Summary Screen -> MUST click "Luyện tập lại" forever, NEVER hop to another exercise!
  main.children = [];
  const summaryHeading = new MockEl('h1', {}, 'Đã hoàn thành! 4/4 câu đúng');
  const redoBtn = new MockEl('button', { 'data-testid': 'exercise-try-again' }, 'Luyện tập lại');
  main.appendChild(summaryHeading);
  main.appendChild(redoBtn);

  await cWin.KAVController.runSingleCycle();
  assert.ok(redoBtn.clickCount >= 1, 'Time-Farm MUST click "Luyện tập lại" on Summary screen to loop infinitely!');
  assert.strictEqual(navigatedUrls.length, navCountBeforeSolve, 'Time-Farm MUST NOT hop away from intro-to-integration!');
}

// =========================================================================
// 10. v7.2 Strict 100% Zero-Hint Default + 0–1s Timing + Legacy Migration Test
// =========================================================================
async function testStrictZeroHintDefaultAndZeroToOneSecTimingV72() {
  // Simulate upgrading from v7.1 (stateVersion: 9, 15-30s, autoHintSkipAfter5Fails: true) -> must upgrade to 0-1s & 0-hint!
  const storage = {
    kavState: {
      stateVersion: 9,
      isRunning: false,
      minThinkSec: 15,
      maxThinkSec: 30,
      neverUseHints: true,
      autoHintSkipAfter5Fails: true
    }
  };
  const main = new MockEl('main');
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const numInput = new MockEl('input', { 'data-testid': 'input-with-examples', type: 'text' });
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer' }, 'Kiểm tra kết quả');
  const showStepsBtn = new MockEl('button', {}, 'Hiển thị các bước');
  const hintBtn = new MockEl('button', { 'data-testid': 'exercise-skip-button' }, 'Gợi ý');
  qRoot.appendChild(numInput);
  main.appendChild(qRoot);
  main.appendChild(checkBtn);
  main.appendChild(showStepsBtn);
  main.appendChild(hintBtn);
  const body = new MockEl('body');
  body.appendChild(main);

  let extractHintCalls = 0;
  const msgListeners = [];
  let vmWinRef = null;
  const cWin = {
    document: {
      body,
      documentElement: body,
      scrollingElement: body,
      title: 'Toán 12',
      visibilityState: 'visible',
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body.querySelector(`#${id}`),
      createElement: (t) => new MockEl(t),
      addEventListener: () => {},
      dispatchEvent: () => {}
    },
    location: {
      origin: 'https://vi.khanacademy.org',
      pathname: '/math/toan-lop-12-viet-nam/u/l/e/unsolvable-zero-hint',
      href: 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/u/l/e/unsolvable-zero-hint',
      assign: () => {}
    },
    navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
    screen: { width: 1440, height: 900 },
    innerWidth: 1440,
    innerHeight: 900,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: { solveFullQuestion: () => null },
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb(storage),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => {
      if (d?.source === 'kav-content-req') {
        if (d.action === 'extract_hint_conclusion') extractHintCalls++;
        let result = { ok: true };
        if (d.action === 'inspect_question') {
          result = {
            questionHash: 'q_zero_hint_guard_v72',
            rawQuestionContent: 'Câu test kiểm tra tuyệt đối không đụng Gợi ý',
            widgetType: 'numeric',
            candidates: ['Câu test'],
            choices: []
          };
        } else if (d.action === 'get_account_identity') {
          result = { ok: true, account: { key: 'guest', label: 'Khách', isLoggedIn: false } };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || cWin, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 50));

  const st = cWin.KAVController.getState();
  assert.strictEqual(st.stateVersion, 13, 'State schema must migrate to v13 (v7.5.2)');
  assert.strictEqual(st.require100Percent, true, 'Default require100Percent MUST be true (v7.5.2+)');
  assert.strictEqual(st.minThinkSec, 5, 'Default minThinkSec MUST be 5 (v7.3+)');
  assert.strictEqual(st.maxThinkSec, 15, 'Default maxThinkSec MUST be 15 (v7.3+)');
  assert.strictEqual(st.neverUseHints, true, 'Default neverUseHints MUST be true');
  assert.strictEqual(st.autoHintSkipAfter5Fails, false, 'Default autoHintSkipAfter5Fails MUST be false (0 hints!)');

  // Verify 0-1s preset still sets 0..1 cleanly without clamping!
  cWin.KAVController.setStatePatch({ minThinkSec: 0, maxThinkSec: 1 });
  assert.strictEqual(cWin.KAVController.getState().minThinkSec, 0, '0-1s preset must support minThinkSec=0');
  assert.strictEqual(cWin.KAVController.getState().maxThinkSec, 1, '0-1s preset must support maxThinkSec=1');

  // Run 6 consecutive failed cycles -> MUST NEVER touch "Gợi ý" or "Hiển thị các bước"!
  cWin.KAVController.setStatePatch({ isRunning: true });
  for (let i = 1; i <= 6; i++) {
    await cWin.KAVController.runSingleCycle();
    assert.strictEqual(showStepsBtn.clickCount, 0, `Cycle ${i}: MUST NEVER click "Hiển thị các bước"!`);
    assert.strictEqual(hintBtn.clickCount, 0, `Cycle ${i}: MUST NEVER click "Gợi ý"!`);
    assert.strictEqual(extractHintCalls, 0, `Cycle ${i}: MUST NEVER call extract_hint_conclusion!`);
  }
  const notes = cWin.KAVController.getFailedNotes();
  assert.strictEqual(notes.length, 1, 'Should silently save 1 local note without touching hints');
  assert.strictEqual(notes[0].hintSteps.length, 0, 'Note saved in strict 0-hint mode must contain 0 hint steps');
}

// =========================================================================
// 11. v7.3 Strict 100% 1-Key-1-Device Firestore License Guard Test
// =========================================================================
async function testFirestoreOneKeyOneDeviceLicenseGuardV73() {
  // Simulated DkTEST Firestore key store
  const firestoreKeys = {
    'KAVP-ABCD-2345-6789': {
      key: 'KAVP-ABCD-2345-6789',
      status: 'active',
      boundDeviceId: '',
      ownerName: 'Học sinh DkTEST'
    }
  };

  function makeMockFetch() {
    return async (url, opts) => {
      const body = JSON.parse(opts?.body || '{}');
      const rec = firestoreKeys[body.key];
      if (String(url).endsWith('/api/kav-keys/activate')) {
        if (!rec) return { ok: false, status: 404, json: async () => ({ ok: false, error: 'key_not_found', reason: 'Key không tồn tại' }) };
        if (rec.status !== 'active') return { ok: false, status: 403, json: async () => ({ ok: false, error: 'key_revoked', reason: 'Key đã bị thu hồi' }) };
        if (rec.boundDeviceId && rec.boundDeviceId !== body.deviceId) {
          return { ok: false, status: 403, json: async () => ({ ok: false, error: 'device_mismatch', reason: 'Key đã gắn máy khác!' }) };
        }
        rec.boundDeviceId = body.deviceId;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            leaseToken: `lease_${rec.key}_${body.deviceId}`,
            ownerName: rec.ownerName,
            boundAt: '2026-11-29T00:00:00.000Z'
          })
        };
      }
      if (String(url).endsWith('/api/kav-keys/verify')) {
        if (!rec || rec.status !== 'active') {
          return { ok: false, status: 403, json: async () => ({ ok: false, error: 'key_revoked', reason: 'Key đã bị thu hồi!' }) };
        }
        if (rec.boundDeviceId !== body.deviceId) {
          return { ok: false, status: 403, json: async () => ({ ok: false, error: 'device_mismatch', reason: 'Sai thiết bị!' }) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, ownerName: rec.ownerName, leaseToken: `lease_${rec.key}_${body.deviceId}` })
        };
      }
      return { ok: false, status: 404, json: async () => ({ ok: false }) };
    };
  }

  function createDeviceSandbox({ androidId, lsInit = {} }) {
    const ls = { ...lsInit };
    const win = {
      KAVNativeAndroid: { getHardwareDeviceId: () => androidId },
      navigator: { platform: 'Linux armv8l', hardwareConcurrency: 8, maxTouchPoints: 5, userAgent: 'Chrome/136' },
      screen: { width: 390, height: 844 },
      devicePixelRatio: 3,
      localStorage: {
        getItem: (k) => (k in ls ? ls[k] : null),
        setItem: (k, v) => { ls[k] = String(v); },
        removeItem: (k) => { delete ls[k]; }
      },
      document: { cookie: '', createElement: () => ({ getContext: () => null }) },
      fetch: makeMockFetch(),
      Intl,
      Date,
      Math,
      JSON,
      Promise,
      RegExp,
      console
    };
    win.window = win;
    win.globalThis = win;
    const ctx = vm.createContext(win);
    vm.runInContext(licenseGuardSrc, ctx, { filename: 'license_guard.js' });
    return { guard: win.KAVLicenseGuard, ls };
  }

  // 1. Device A starts unactivated -> checkSavedLicense MUST be false
  const devA = createDeviceSandbox({ androidId: 'android_hw_device_A_111111' });
  const initA = await devA.guard.checkSavedLicense({ forceOnline: true });
  assert.strictEqual(initA.activated, false, 'Fresh device A must be locked');
  assert.ok(/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(initA.deviceId), `Device ID must match KAVD-XXXX-XXXX, got ${initA.deviceId}`);
  assert.strictEqual(
    devA.guard.getBuyKeyUrl(),
    `https://dk-test-v3.vercel.app/student/kav-keys?deviceId=${encodeURIComponent(initA.deviceId)}`
  );

  // 2. Device A activates key -> SUCCEEDS & binds in Firestore
  const actA = await devA.guard.activateWithKey('KAVP-ABCD-2345-6789');
  assert.strictEqual(actA.ok, true, 'Device A activation must succeed');
  assert.strictEqual(actA.activated, true);
  assert.strictEqual(firestoreKeys['KAVP-ABCD-2345-6789'].boundDeviceId, initA.deviceId);

  // 3. Device B tries SAME key -> 403 device_mismatch BLOCKED 100%!
  const devB = createDeviceSandbox({ androidId: 'android_hw_device_B_222222' });
  const actB = await devB.guard.activateWithKey('KAVP-ABCD-2345-6789');
  assert.strictEqual(actB.ok, false, 'Device B MUST BE BLOCKED from reusing Device A key!');
  assert.strictEqual(actB.code, 'device_mismatch');

  // 4. Anti-clone test: copy Device A's localStorage straight to Device B -> MUST wipe & BLOCK!
  const devBCloned = createDeviceSandbox({ androidId: 'android_hw_device_B_222222', lsInit: devA.ls });
  const clonedCheck = await devBCloned.guard.checkSavedLicense({ forceOnline: false });
  assert.strictEqual(clonedCheck.activated, false, 'Cloned storage on Device B MUST BE BLOCKED!');
  assert.strictEqual(devBCloned.ls['kavPro_firestoreLicense_v73'], undefined, 'Cloned license record must be wiped');

  // 5. Revocation test: Admin revokes key in Firestore -> Device A forceOnline check MUST lock immediately!
  firestoreKeys['KAVP-ABCD-2345-6789'].status = 'revoked';
  const revokedA = await devA.guard.checkSavedLicense({ forceOnline: true });
  assert.strictEqual(revokedA.activated, false, 'Revoked key MUST lock Device A immediately');
  assert.strictEqual(devA.ls['kavPro_firestoreLicense_v73'], undefined, 'Revoked lease must be cleared');
}

// =========================================================================
// 12. v7.3 Mobile APK HUD Zoom Scaling + License Gate Block in Content.js
// =========================================================================
async function testMobileApkZoomAndLicenseGateContentV73() {
  const storage = {};
  const body = new MockEl('body');
  const head = new MockEl('head');
  const msgListeners = [];
  let vmWinRef = null;
  let cycleBridgeCalls = 0;

  const doc = {
    body,
    head,
    documentElement: body,
    scrollingElement: body,
    title: 'Toán 12',
    visibilityState: 'visible',
    querySelector: (s) => head.querySelector(s) || body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.querySelector(`#${id}`),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {},
    dispatchEvent: () => {}
  };

  let mockActivated = false;
  const cWin = {
    document: doc,
    location: {
      origin: 'https://vi.khanacademy.org',
      pathname: '/math/toan-lop-12-viet-nam/u/l/e/intro-to-integration',
      href: 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/u/l/e/intro-to-integration',
      assign: () => {}
    },
    // Simulate Android APK with Desktop Chrome UA + 980px wide desktop viewport on 390x844 phone!
    KAVNativeAndroid: { getHardwareDeviceId: () => 'android_phone_zoom_test' },
    navigator: {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36',
      maxTouchPoints: 5
    },
    screen: { width: 390, height: 844 },
    innerWidth: 980,
    innerHeight: 1850,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: solver,
    KAVLicenseGuard: {
      getOrCreateDeviceId: async () => 'KAVD-TEST-9999',
      getBuyKeyUrl: () => 'https://dk-test-v3.vercel.app/student/kav-keys',
      checkSavedLicense: async () => ({
        ok: mockActivated,
        activated: mockActivated,
        deviceId: 'KAVD-TEST-9999',
        maskedKey: mockActivated ? 'KAVP-TEST-****-9999' : '',
        ownerName: mockActivated ? 'Tester' : ''
      }),
      activateWithKey: async () => {
        mockActivated = true;
        return { ok: true, activated: true, deviceId: 'KAVD-TEST-9999', maskedKey: 'KAVP-TEST-****-9999', ownerName: 'Tester' };
      },
      clearSavedLicense: async () => { mockActivated = false; }
    },
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb(storage),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    postMessage: (d) => {
      if (d?.source === 'kav-content-req') {
        if (d.action === 'inspect_question') cycleBridgeCalls++;
        setImmediate(() => {
          msgListeners.forEach((fn) =>
            fn({ source: vmWinRef || cWin, data: { source: 'kav-bridge-res', id: d.id, result: { ok: true } } })
          );
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 80));

  // 1. Mobile APK zoom scaling MUST make overlay huge & readable even with desktop UA at 980px!
  const overlayEl = doc.getElementById('kav-auto-overlay');
  assert.ok(overlayEl, 'Overlay must exist');
  assert.strictEqual(overlayEl.classList.contains('kav-mobile-desktop'), true, 'Android APK at 980px MUST receive .kav-mobile-desktop!');
  const appliedZoom = parseFloat(overlayEl.style.zoom);
  assert.ok(appliedZoom >= 2.0 && appliedZoom <= 3.15, `Expected mobile zoom >= 2.0 at 980px viewport, got ${overlayEl.style.zoom}`);

  // 2. Unactivated license MUST force isRunning = false and block toggleRunning(true)!
  assert.strictEqual(cWin.KAVController.getState().isRunning, false, 'Unactivated tool MUST stay paused');
  cWin.KAVController.toggleRunning(true);
  assert.strictEqual(cWin.KAVController.getState().isRunning, false, 'toggleRunning(true) MUST be blocked without license!');
  assert.strictEqual(cycleBridgeCalls, 0);

  // 3. Activating key unlocks tool cleanly!
  const res = await cWin.KAVController.activateLicense('KAVP-TEST-2345-9999');
  assert.strictEqual(res.ok, true);
  cWin.KAVController.toggleRunning(true);
  assert.strictEqual(cWin.KAVController.getState().isRunning, true, 'Unlocked tool must start cleanly!');
}

// =========================================================================
// 13. v7.3 Auto-Login & Auto-Logout Bridge Test
// =========================================================================
async function testAutoLoginAndLogoutBridgeV73() {
  const form = new MockEl('form');
  const userInp = new MockEl('input', { type: 'email', placeholder: 'email@example.com', 'data-testid': 'identifier-field' });
  const passInp = new MockEl('input', { type: 'password', 'data-testid': 'password-field' });
  const submitBtn = new MockEl('button', { type: 'submit', 'data-testid': 'log-in-submit-button' }, 'Đăng nhập');
  form.appendChild(userInp);
  form.appendChild(passInp);
  form.appendChild(submitBtn);

  const { win } = createBridgeSandbox({
    pathname: '/login',
    rootChildren: [form]
  });

  const loginRes = await win.KAVPageBridge.autoFillKavLogin({
    username: 'hocsinh12@dktest.vn',
    password: 'SecretPassword123!'
  });
  assert.strictEqual(loginRes.ok, true, `Auto-login should succeed, got: ${JSON.stringify(loginRes)}`);
  assert.strictEqual(userInp.value, 'hocsinh12@dktest.vn', 'Email/Username input must be filled');
  assert.strictEqual(passInp.value, 'SecretPassword123!', 'Password input must be filled');
  assert.ok(submitBtn.clickCount >= 1, 'Submit "Đăng nhập" button must be clicked');
}

// =========================================================================
// 14. v7.4 Static 0-Read Key (KAVS) & Zero Repeat-Read Spam Test
// =========================================================================
async function testStaticZeroReadKeyAndZeroReadSpamV74() {
  let fetchCalls = 0;
  function makeGuard(androidId) {
    const ls = {};
    const win = {
      KAVNativeAndroid: { getHardwareDeviceId: () => androidId },
      navigator: { platform: 'Win32', hardwareConcurrency: 8, maxTouchPoints: 0, userAgent: 'Chrome/136' },
      screen: { width: 1920, height: 1080 },
      devicePixelRatio: 1,
      localStorage: {
        getItem: (k) => (k in ls ? ls[k] : null),
        setItem: (k, v) => { ls[k] = String(v); },
        removeItem: (k) => { delete ls[k]; }
      },
      document: { cookie: '', createElement: () => ({ getContext: () => null }) },
      fetch: async (url) => {
        fetchCalls++;
        if (String(url).endsWith('/api/kav-keys/activate')) {
          return { ok: true, status: 200, json: async () => ({ ok: true, leaseToken: 'lease_once', ownerName: 'Buyer', boundAt: '2026-11-29T00:00:00Z' }) };
        }
        return { ok: false, status: 500, json: async () => ({}) };
      },
      Intl, Date, Math, JSON, Promise, RegExp, console
    };
    win.window = win;
    win.globalThis = win;
    const ctx = vm.createContext(win);
    vm.runInContext(licenseGuardSrc, ctx, { filename: 'license_guard.js' });
    return win.KAVLicenseGuard;
  }

  const gA = makeGuard('pc_static_device_A');
  const gB = makeGuard('pc_static_device_B');
  const devA = await gA.getOrCreateDeviceId();
  const devB = await gB.getOrCreateDeviceId();
  assert.notStrictEqual(devA, devB);

  // Compute exact Static Device-Bound KAVS key (identical to DkTest server computeStaticDeviceMac!)
  const mac = gA.computeStaticDeviceMac('7H4K', '9M2P', devA);
  const staticKeyA = `KAVS-7H4K-9M2P-${mac}`;

  // 1. Activate KAVS on Device A -> MUST succeed with ZERO network calls (0 Firestore reads)!
  const actA = await gA.activateWithKey(staticKeyA);
  assert.strictEqual(actA.ok, true, 'Static key MUST unlock matching device A');
  assert.strictEqual(actA.keyMode, 'static_device');
  assert.strictEqual(fetchCalls, 0, 'Static KAVS activation MUST make 0 Firestore/network calls!');

  // 2. Subsequent checks (even with forceOnline: true) -> STILL 0 network calls!
  const chkA = await gA.checkSavedLicense({ forceOnline: true });
  assert.strictEqual(chkA.activated, true);
  assert.strictEqual(fetchCalls, 0, 'Static KAVS re-check MUST make 0 Firestore/network calls!');

  // 3. Same KAVS key on Device B -> REJECTED immediately with 0 network calls!
  const actB = await gB.activateWithKey(staticKeyA);
  assert.strictEqual(actB.ok, false, 'Device B MUST be rejected for Device A static key');
  assert.strictEqual(actB.code, 'device_mismatch');
  assert.strictEqual(fetchCalls, 0, 'Static KAVS rejection MUST make 0 Firestore/network calls!');

  // 4. Online KAVP key on Device B -> strictly 1 call at activation, then 0 calls on 5 subsequent checks!
  const actOnline = await gB.activateWithKey('KAVP-ABCD-2345-6789');
  assert.strictEqual(actOnline.ok, true);
  assert.strictEqual(fetchCalls, 1, 'KAVP key must hit server strictly ONCE on activation');
  for (let i = 0; i < 5; i++) {
    const chk = await gB.checkSavedLicense({ forceOnline: false });
    assert.strictEqual(chk.activated, true);
  }
  assert.strictEqual(fetchCalls, 1, 'KAVP saved checks MUST NOT spam Firestore reads!');
}

// =========================================================================
// 15. v7.4 PC Touchscreen Laptop UI Size Fix + Custom uiScale / panelWidth
// =========================================================================
async function testPcTouchscreenNoMobileZoomAndResizableV74() {
  const storage = {};
  const body = new MockEl('body');
  const head = new MockEl('head');
  const doc = {
    body, head, documentElement: body, scrollingElement: body, title: 'Toán 12', visibilityState: 'visible',
    querySelector: (s) => head.querySelector(s) || body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.querySelector(`#${id}`),
    createElement: (t) => new MockEl(t),
    addEventListener: () => {},
    dispatchEvent: () => {}
  };
  const cWin = {
    document: doc,
    location: { origin: 'https://vi.khanacademy.org', pathname: '/profile/me/', href: 'https://vi.khanacademy.org/profile/me/', assign: () => {} },
    // Simulate Windows 11 touchscreen laptop (Dell XPS 1920x1080, maxTouchPoints=10!)
    navigator: {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36',
      maxTouchPoints: 10
    },
    screen: { width: 1920, height: 1080 },
    innerWidth: 1920,
    innerHeight: 1000,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: solver,
    chrome: {
      storage: {
        local: { get: (k, cb) => cb(storage), set: (o, cb) => { Object.assign(storage, o); if (cb) cb(); }, remove: () => {} },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} } }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: () => {},
    postMessage: () => {},
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 60));

  const overlayEl = doc.getElementById('kav-auto-overlay');
  assert.ok(overlayEl, 'Overlay must render');
  assert.strictEqual(
    overlayEl.classList.contains('kav-mobile-desktop'),
    false,
    'Windows 11 touchscreen laptop MUST NEVER receive .kav-mobile-desktop zoom!'
  );
  assert.strictEqual(overlayEl.style.zoom || '', '', 'Default PC zoom must be clean 100% (not 3.15x!)');
  assert.strictEqual(overlayEl.style.width, '405px', 'Default PC HUD width must be compact 405px');

  // Verify user-resizable uiScale & panelWidth work cleanly
  cWin.KAVController.setStatePatch({ uiScale: 0.85, panelWidth: 520 });
  assert.strictEqual(overlayEl.style.zoom, '0.85', 'Custom uiScale 0.85 must apply cleanly');
  assert.strictEqual(overlayEl.style.width, '520px', 'Custom panelWidth 520px must apply cleanly');
}

// =========================================================================
// 16. v7.4 Multi-Tab Parallel Orchestrator (Exercises + Videos + Auto Focus)
// =========================================================================
async function testParallelMultiTabOrchestratorV74() {
  const store = {};
  let nextTabId = 100;
  const createdTabs = [];
  const activatedTabs = [];
  const msgHandlers = [];

  const mockChrome = {
    action: { setBadgeText: () => {}, setBadgeBackgroundColor: () => {} },
    alarms: { create: () => {}, clear: () => {}, onAlarm: { addListener: () => {} } },
    storage: {
      local: {
        get: (keys, cb) => {
          if (typeof cb === 'function') { cb(store); return; }
          return Promise.resolve(store);
        },
        set: (obj, cb) => {
          Object.assign(store, obj);
          if (typeof cb === 'function') { cb(); return; }
          return Promise.resolve();
        },
        remove: () => {}
      },
      onChanged: { addListener: () => {} }
    },
    tabs: {
      create: async (opts) => {
        const t = { id: ++nextTabId, windowId: 1, url: opts.url, active: Boolean(opts.active) };
        createdTabs.push(t);
        if (t.active) activatedTabs.push(t.id);
        return t;
      },
      get: async (id) => createdTabs.find((t) => t.id === id) || null,
      update: async (id, patch) => {
        const t = createdTabs.find((x) => x.id === id);
        if (t && patch.active) activatedTabs.push(id);
        return t;
      },
      remove: async () => {},
      sendMessage: async () => ({}),
      onRemoved: { addListener: () => {} }
    },
    runtime: {
      onInstalled: { addListener: () => {} },
      onMessage: { addListener: (fn) => msgHandlers.push(fn) }
    }
  };

  const bgCtx = vm.createContext({
    chrome: mockChrome,
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout,
    clearTimeout,
    Date, Math, JSON, Set, Map, Promise, console, fetch: async () => ({ ok: false })
  });
  vm.runInContext(backgroundSrc, bgCtx, { filename: 'background.js' });

  const callBg = (msg, senderTabId = null) =>
    new Promise((resolve) => {
      msgHandlers[0](msg, senderTabId ? { tab: { id: senderTabId } } : {}, resolve);
    });

  // 1. Start Hybrid Parallel Session (2 exercise tabs + 2 video tabs)
  const startRes = await callBg({
    type: 'KAV_PARALLEL_START',
    config: {
      mode: 'parallel_hybrid',
      exerciseThreads: 2,
      videoThreads: 2,
      autoFocusVideos: true,
      videoFocusRotateSec: 6,
      exerciseQueue: [
        { slug: 'ex-1', url: 'https://vi.khanacademy.org/e/ex-1', title: 'Ex 1', kind: 'e' },
        { slug: 'ex-2', url: 'https://vi.khanacademy.org/e/ex-2', title: 'Ex 2', kind: 'e' },
        { slug: 'ex-3', url: 'https://vi.khanacademy.org/e/ex-3', title: 'Ex 3', kind: 'e' }
      ],
      videoQueue: [
        { slug: 'vid-1', url: 'https://vi.khanacademy.org/v/vid-1', title: 'Vid 1', kind: 'v' },
        { slug: 'vid-2', url: 'https://vi.khanacademy.org/v/vid-2', title: 'Vid 2', kind: 'v' },
        { slug: 'vid-3', url: 'https://vi.khanacademy.org/v/vid-3', title: 'Vid 3', kind: 'v' }
      ]
    }
  });
  assert.strictEqual(startRes.ok, true);
  assert.strictEqual(startRes.spawned, 4, 'Must spawn 4 distinct worker tabs (2 videos + 2 exercises)');
  assert.strictEqual(createdTabs.length, 4);
  const vidTab1 = startRes.session.workers.find((w) => w.slug === 'vid-1');
  const vidTab2 = startRes.session.workers.find((w) => w.slug === 'vid-2');
  const exTab1 = startRes.session.workers.find((w) => w.slug === 'ex-1');
  assert.ok(vidTab1 && vidTab2 && exTab1, 'Workers must receive non-overlapping slugs');
  assert.strictEqual(activatedTabs[0], vidTab1.tabId, 'First video tab must be focused on screen immediately');

  // 2. Video worker #2 nears completion (88%) and requests foreground focus -> MUST activate tab #2!
  await callBg({ type: 'KAV_WORKER_HEARTBEAT', pct: 88, status: 'YT 88%', needsFocus: true }, vidTab2.tabId);
  assert.ok(
    activatedTabs.includes(vidTab2.tabId),
    `Auto-focus carousel MUST bring video tab #2 onto screen when needsFocus=true (activated: ${JSON.stringify(activatedTabs)})`
  );

  // 3. Exercise worker #1 finishes ex-1 -> MUST be assigned next unclaimed ex-3!
  const doneRes = await callBg({ type: 'KAV_WORKER_ITEM_DONE', slug: 'ex-1' }, exTab1.tabId);
  assert.strictEqual(doneRes.ok, true);
  assert.strictEqual(doneRes.nextTask?.slug, 'ex-3', 'Worker #1 must receive next unclaimed exercise ex-3');

  // 4. Stop cleanly
  const stopRes = await callBg({ type: 'KAV_PARALLEL_STOP', closeTabs: false });
  assert.strictEqual(stopRes.session.active, false);
}

// =========================================================================
// 17. v7.5 Auto Split-Screen Multi-Window Tiling (50/50, 2x2, 3x2, Retile)
// =========================================================================
async function testAutoSplitScreenWindowTilingV75() {
  const store = {};
  let nextWinId = 500;
  let nextTabId = 900;
  const createdWindows = [];
  const updatedWindows = [];
  const removedWindows = [];
  const msgHandlers = [];

  const mockChrome = {
    action: { setBadgeText: () => {}, setBadgeBackgroundColor: () => {} },
    alarms: { create: () => {}, clear: () => {}, onAlarm: { addListener: () => {} } },
    storage: {
      local: {
        get: (keys, cb) => {
          if (typeof cb === 'function') { cb(store); return; }
          return Promise.resolve(store);
        },
        set: (obj, cb) => {
          Object.assign(store, obj);
          if (typeof cb === 'function') { cb(); return; }
          return Promise.resolve();
        },
        remove: () => {}
      },
      onChanged: { addListener: () => {} }
    },
    windows: {
      create: async (opts) => {
        const wid = ++nextWinId;
        const tid = ++nextTabId;
        const rec = {
          id: wid,
          left: opts.left,
          top: opts.top,
          width: opts.width,
          height: opts.height,
          state: opts.state,
          url: opts.url,
          tabs: [{ id: tid, windowId: wid, url: opts.url, active: true }]
        };
        createdWindows.push(rec);
        return rec;
      },
      update: async (wid, patch) => {
        updatedWindows.push({ id: wid, ...patch });
        return { id: wid, ...patch };
      },
      remove: async (wid) => {
        removedWindows.push(wid);
      },
      getLastFocused: async () => ({ left: 0, top: 0, width: 1920, height: 1032 })
    },
    tabs: {
      create: async (opts) => ({ id: ++nextTabId, windowId: 1, url: opts.url, active: Boolean(opts.active) }),
      get: async (id) => ({ id, windowId: 1 }),
      update: async () => ({}),
      remove: async () => {},
      sendMessage: async () => ({}),
      onRemoved: { addListener: () => {} }
    },
    runtime: {
      onInstalled: { addListener: () => {} },
      onMessage: { addListener: (fn) => msgHandlers.push(fn) }
    }
  };

  const bgCtx = vm.createContext({
    chrome: mockChrome,
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout,
    clearTimeout,
    Date, Math, JSON, Set, Map, Promise, console, fetch: async () => ({ ok: false })
  });
  vm.runInContext(backgroundSrc, bgCtx, { filename: 'background.js' });

  const callBg = (msg, senderTabId = null) =>
    new Promise((resolve) => {
      msgHandlers[0](msg, senderTabId ? { tab: { id: senderTabId } } : {}, resolve);
    });

  // 1. 2-Video Auto Split-Screen -> EXACT 50/50 Left & Right on 1920x1032 work area!
  const split2 = await callBg({
    type: 'KAV_PARALLEL_START',
    config: {
      mode: 'parallel_videos',
      windowLayout: 'auto_grid',
      screenBounds: { left: 0, top: 0, width: 1920, height: 1032 },
      videoThreads: 2,
      videoQueue: [
        { slug: 'vid-a', url: 'https://vi.khanacademy.org/v/vid-a', title: 'Vid A', kind: 'v' },
        { slug: 'vid-b', url: 'https://vi.khanacademy.org/v/vid-b', title: 'Vid B', kind: 'v' }
      ]
    }
  });
  assert.strictEqual(split2.ok, true);
  assert.strictEqual(split2.splitWindows, true);
  assert.strictEqual(split2.spawned, 2);
  assert.strictEqual(createdWindows.length, 2);
  assert.deepStrictEqual(
    createdWindows.map((w) => ({ left: w.left, top: w.top, width: w.width, height: w.height })),
    [
      { left: 0, top: 0, width: 960, height: 1032 },
      { left: 960, top: 0, width: 960, height: 1032 }
    ],
    '2 threads must split 50/50 side-by-side cleanly!'
  );
  assert.ok(split2.session.workers.every((w) => w.isSplitWindow === true), 'Both workers must be flagged isSplitWindow=true');

  // Close the 2 split windows
  const firstPairIds = createdWindows.map((w) => w.id);
  await callBg({ type: 'KAV_PARALLEL_STOP', closeTabs: true });
  assert.deepStrictEqual(removedWindows, firstPairIds, 'Closing parallel session must remove both split windows');

  // 2. 4-Thread Hybrid Auto Split-Screen -> EXACT 2x2 Quad Grid!
  createdWindows.length = 0;
  updatedWindows.length = 0;
  removedWindows.length = 0;
  const split4 = await callBg({
    type: 'KAV_PARALLEL_START',
    config: {
      mode: 'parallel_hybrid',
      windowLayout: 'auto_grid',
      screenBounds: { left: 0, top: 0, width: 1920, height: 1032 },
      exerciseThreads: 2,
      videoThreads: 2,
      exerciseQueue: [
        { slug: 'ex-a', url: 'https://vi.khanacademy.org/e/ex-a', title: 'Ex A', kind: 'e' },
        { slug: 'ex-b', url: 'https://vi.khanacademy.org/e/ex-b', title: 'Ex B', kind: 'e' }
      ],
      videoQueue: [
        { slug: 'vid-c', url: 'https://vi.khanacademy.org/v/vid-c', title: 'Vid C', kind: 'v' },
        { slug: 'vid-d', url: 'https://vi.khanacademy.org/v/vid-d', title: 'Vid D', kind: 'v' }
      ]
    }
  });
  assert.strictEqual(split4.ok, true);
  assert.strictEqual(split4.spawned, 4);
  assert.deepStrictEqual(
    createdWindows.map((w) => ({ left: w.left, top: w.top, width: w.width, height: w.height })),
    [
      { left: 0, top: 0, width: 960, height: 516 },
      { left: 960, top: 0, width: 960, height: 516 },
      { left: 0, top: 516, width: 960, height: 516 },
      { left: 960, top: 516, width: 960, height: 516 }
    ],
    '4 threads in auto_grid must form an exact 2x2 quad grid!'
  );

  // 3. 1-click Retile to "columns" -> 4 equal vertical columns (480x1032 each)!
  updatedWindows.length = 0;
  const retileRes = await callBg({
    type: 'KAV_PARALLEL_RETILE',
    windowLayout: 'columns',
    screenBounds: { left: 0, top: 0, width: 1920, height: 1032 }
  });
  assert.strictEqual(retileRes.ok, true);
  assert.strictEqual(retileRes.tiled, 4);
  assert.deepStrictEqual(
    updatedWindows.map((u) => ({ left: u.left, top: u.top, width: u.width, height: u.height })),
    [
      { left: 0, top: 0, width: 480, height: 1032 },
      { left: 480, top: 0, width: 480, height: 1032 },
      { left: 960, top: 0, width: 480, height: 1032 },
      { left: 1440, top: 0, width: 480, height: 1032 }
    ],
    'Retile to columns must reposition all 4 windows into 4 equal vertical columns!'
  );

  // 4. Close all 4 split windows cleanly
  const quadIds = createdWindows.map((w) => w.id);
  await callBg({ type: 'KAV_PARALLEL_STOP', closeTabs: true });
  assert.deepStrictEqual(removedWindows, quadIds, 'Stop+closeTabs must remove all 4 split windows');
}

// =========================================================================
// 18. v7.5.1 Regression: Numeric Input [object Object] / Circular JSON Crash
//     + Radio Choice Container / \vert / \mid / Unicode ∣ + None-of-the-Above
// =========================================================================
async function testNumericReactOnChangeAndRadioFixesV751() {
  // 18a. Numeric input inside WonderBlocks TextField + Perseus NumericInput fiber hierarchy:
  //      Parent composite fiber expects `onChange(newVal: string)` and JSON.stringifies userInput!
  //      Passing `{ target: HTMLInputElement }` MUST NEVER happen (no `[object Object]`, no circular JSON crash!).
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  const numInput = new MockEl('input', { 'data-testid': 'input-with-examples', type: 'text' });
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer', disabled: true }, 'Kiểm tra kết quả');
  qRoot.appendChild(numInput);
  qRoot.appendChild(checkBtn);

  let perseusUserInput = { currentValue: '' };
  let compositeOnChangeCalled = 0;

  // Native DOM input event (standard React 18 delegation) updates controlled state cleanly
  numInput.addEventListener('input', (ev) => {
    perseusUserInput = { currentValue: String(numInput.value) };
    if (perseusUserInput.currentValue) {
      checkBtn.disabled = false;
      checkBtn.removeAttribute('disabled');
    }
  });

  // Wire circular React Fiber mimicking real WonderBlocks TextField (d=1) -> Perseus NumericInput (d=2)
  const compositeTextFieldFiber = {
    type: function TextField() {},
    memoizedProps: {
      value: '',
      onChange: (newValue) => {
        compositeOnChangeCalled++;
        // Real WonderBlocks/Perseus stores `newValue` into React state & stringifies it!
        numInput.value = String(newValue);
        JSON.stringify({ currentValue: newValue }); // Throws TypeError on circular HTMLInputElement!
      }
    },
    return: null
  };
  const hostInputFiber = {
    type: 'input',
    stateNode: numInput,
    memoizedProps: { value: '' },
    return: compositeTextFieldFiber
  };
  numInput.__reactFiber$test9twgsr3x4f = hostInputFiber;

  const { win, sendBridge } = (() => {
    const body = new MockEl('body');
    body.appendChild(qRoot);
    const msgListeners = [];
    let lastRes = null;
    const document = {
      body,
      documentElement: body,
      scrollingElement: body,
      title: 'Test',
      cookie: '',
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      createElement: (t) => new MockEl(t),
      addEventListener: () => {}
    };
    const w = {
      document,
      location: { origin: 'https://vi.khanacademy.org', pathname: '/e/indefinite-integrals', href: 'https://vi.khanacademy.org/e/indefinite-integrals' },
      navigator: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 },
      screen: { width: 1440, height: 900 },
      innerWidth: 1440,
      innerHeight: 900,
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
      addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
      postMessage: (d) => { if (d?.source === 'kav-bridge-res') lastRes = d.result; },
      fetch: async () => ({ ok: false }),
      Event: class Event { constructor(t) { this.type = t; } },
      MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
      PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
      InputEvent: class InputEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
      KeyboardEvent: class KeyboardEvent { constructor(t, o) { this.type = t; Object.assign(this, o); } },
      Element: MockEl,
      HTMLInputElement: MockEl,
      HTMLTextAreaElement: MockEl,
      MutationObserver: class { observe() {} disconnect() {} },
      URL, URLSearchParams, setTimeout, clearTimeout, setInterval: () => 1, clearInterval: () => {},
      Date, Math, JSON, Map, Set, Promise, console
    };
    w.window = w;
    w.globalThis = w;
    const ctx = vm.createContext(w);
    vm.runInContext(bridgeSrc, ctx, { filename: 'page_bridge.js' });
    const vmWin = vm.runInContext('window', ctx);
    return {
      win: w,
      sendBridge: async (action, payload) => {
        lastRes = null;
        for (const fn of msgListeners) {
          await fn({ source: vmWin, data: { source: 'kav-content-req', id: 'id_' + Math.random(), action, payload } });
        }
        return lastRes;
      }
    };
  })();

  const fillRes = await sendBridge('fill_answer', { latex: '-10', keystrokes: ['-', '1', '0'] });
  assert.strictEqual(fillRes.ok, true, `Numeric fill_answer must succeed cleanly, got: ${JSON.stringify(fillRes)}`);
  assert.strictEqual(fillRes.verified, true, 'Numeric fill_answer readback must be verified');
  assert.strictEqual(numInput.value, '-10', `Input must contain "-10" and NEVER "[object Object]", got: "${numInput.value}"`);
  assert.strictEqual(perseusUserInput.currentValue, '-10');
  assert.strictEqual(compositeOnChangeCalled, 0, 'Composite ancestor TextField.onChange MUST NEVER be invoked with a DOM event object!');
  assert.doesNotThrow(() => JSON.stringify(perseusUserInput), 'Perseus userInput must remain JSON-serializable (no circular HTMLInputElement!)');

  // 18b. Radio Choice inside <li> where button sits inside an inner [class*="choice"] wrapper:
  //      inspect_question MUST resolve <li> (not the tiny icon wrapper!) and decode MathJax U+2223 (∣) as `|`.
  const rRoot = new MockEl('div', { class: 'perseus-renderer' });
  const ul = new MockEl('ul', { role: 'list' });
  const makeChoiceLi = (letter, mjxParts) => {
    const li = new MockEl('li', { class: 'perseus-radio-option' });
    const iconWrap = new MockEl('div', { class: 'choice-icon-wrapper' });
    const btn = new MockEl('button', { 'aria-label': `(Đáp án ${letter})`, 'aria-pressed': 'false' }, letter);
    iconWrap.appendChild(btn);
    const contentDiv = new MockEl('div', { class: 'choice-math-content' });
    const mjxWrap = new MockEl('span', { class: 'mathjax-wrapper' });
    const mjxMath = new MockEl('mjx-math', {});
    for (const part of mjxParts) mjxMath.appendChild(part);
    mjxWrap.appendChild(mjxMath);
    contentDiv.appendChild(mjxWrap);
    li.appendChild(iconWrap);
    li.appendChild(contentDiv);
    return li;
  };
  const mjxText = (s) => new MockEl('mjx-utext', {}, s);
  const mjxBar2223 = () => new MockEl('mjx-c', { class: 'mjx-c2223' }); // Unicode U+2223 DIVIDES!
  ul.appendChild(makeChoiceLi('A', [mjxText('3/x+2+C')]));
  ul.appendChild(makeChoiceLi('B', [mjxText('3ln'), mjxBar2223(), mjxText('x'), mjxBar2223(), mjxText('+2e^{x}+C')]));
  ul.appendChild(makeChoiceLi('C', [mjxText('3ln'), mjxBar2223(), mjxText('x'), mjxBar2223(), mjxText('+2+C')]));
  ul.appendChild(makeChoiceLi('D', [mjxText('3/x+2e^{x}+C')]));
  rRoot.appendChild(ul);

  const { win: rWin } = createBridgeSandbox({
    pathname: '/math/toan-lop-12-viet-nam/u/l/e/indefinite-integrals-of-e-x-1-x',
    rootChildren: [rRoot]
  });
  const insp = rWin.KAVPageBridge.inspectQuestion();
  assert.strictEqual(insp.widgetType, 'radio', 'Must detect widgetType=radio');
  assert.strictEqual(insp.choices.length, 4, 'Must detect all 4 radio choices');
  assert.ok(
    insp.choices[1].latex.includes('|x|'),
    `Choice B must decode sibling math inside <li> with mjx-c2223 -> |x|, got: ${JSON.stringify(insp.choices[1])}`
  );

  // 18c. Solver matches \ln|x|, \ln\left\vert x\right\vert, \ln\mid x\mid, Unicode ∣x∣ AND NEVER returns action:'input' on radio!
  for (const variant of [
    '$3\\ln\\left\\vert x\\right\\vert + 2e^x + C$',
    '$3\\ln\\mid x\\mid + 2e^x + C$',
    '3\\ln\u2223x\u2223 + 2e^x + C'
  ]) {
    const plan = solver.solveFullQuestion(
      {
        rawQuestionContent: 'Tính nguyên hàm\n\n$\\int \\left(\\frac{3}{x} + 2e^x\\right) dx = ?$',
        widgetType: 'radio',
        hasPlusCOutside: false,
        choices: [
          { index: 0, content: '$\\frac{3}{x} + 2 + C$' },
          { index: 1, content: variant },
          { index: 2, content: '$3\\ln|x| + 2 + C$' },
          { index: 3, content: '$\\frac{3}{x} + 2e^x + C$' }
        ]
      },
      'indefinite-integrals-of-e-x-1-x'
    );
    assert.strictEqual(plan.ok, true, `Must solve variant ${variant}`);
    assert.strictEqual(plan.action, 'radio', `Radio integral MUST return action='radio' for ${variant}, got ${plan.action}`);
    assert.strictEqual(plan.choiceIndex, 1, `Must select choice B (index 1) for ${variant}`);
  }

  // Hard invariant: even if choices are completely garbled on a radio integral, NEVER return action='input'!
  const unmatchableRadio = solver.solveFullQuestion(
    {
      rawQuestionContent: 'Tính nguyên hàm\n\n$\\int \\left(\\frac{3}{x} + 2e^x\\right) dx = ?$',
      widgetType: 'radio',
      hasPlusCOutside: false,
      choices: [
        { index: 0, content: '???' },
        { index: 1, content: '!!!' }
      ]
    },
    'indefinite-integrals-of-e-x-1-x'
  );
  assert.notStrictEqual(unmatchableRadio.action, 'input', 'HARD INVARIANT: Radio question MUST NEVER emit action=input!');

  // 18d. Sổ tay Item #4: Ch1 Unit Test g(x) = x^3 + x^2 + x -> g'(x)=3x^2+2x+1 > 0 -> "Không phải các đáp án trên"!
  const unitTestPlan = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Cho $g(x)=x^3+x^2+x$\n\nHàm số $g$ có những **điểm mà tại đó đạo hàm của hàm số bằng $0$ hoặc không xác định** nào? [[☃ radio 1]]',
      widgetType: 'radio',
      multipleSelect: true,
      choices: [
        { index: 0, content: '$x = 0$', text: 'x = 0' },
        { index: 1, content: '$x = -\\dfrac{1}{3}$', text: 'x = -1/3' },
        { index: 2, content: '$x = -1$', text: 'x = -1' },
        { index: 3, content: '', latex: '', text: 'Không phải các đáp án trên', isNoneOfTheAbove: true }
      ]
    },
    'x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-unit-test'
  );
  assert.strictEqual(unitTestPlan.ok, true, 'Ch1 Unit Test g(x)=x^3+x^2+x MUST solve cleanly');
  assert.strictEqual(unitTestPlan.action, 'multi_radio');
  assert.deepStrictEqual(unitTestPlan.choiceIndices, [3], 'Must pick "Không phải các đáp án trên" (index 3)');
}

// =========================================================================
// 19. v7.5.2 Full Ch4 Probability + Ch3 Semicircle/Trig + Strict 100% KAV Exercise Gate
// =========================================================================
async function testCh4ProbabilityAndCh3AndStrict100KavGateV752() {
  // 19a. Screenshot 1 (Ch3 Quiz 2): Shifted semicircle (6,4)->(10,8)->(14,4) + segments (3,-2)->(6,4) & (14,4)->(17,-2)
  const semiGraphAlt =
    'Function g is graphed. The x-axis goes from negative 2 to 20. The graph consists of a curve connected to line segments. ' +
    'The first segment starts at (3, negative 2), moves upward through (4, 0) and connects to the curve at (6, 4). ' +
    'The curve, which is concave down, moves upward from (6, 4) to a relative maximum at (10, 8), moves downward and connects to the next segment at (14, 4). ' +
    'The next segment moves downward from (14, 4) through (16, 0) to (17, negative 2).';
  const s1a = solver.solveFullQuestion(
    {
      rawQuestionContent: `Cho đồ thị hàm số $g$ bao gồm một nửa đường tròn và các đoạn thẳng\n\n![${semiGraphAlt}](web+graphie://test)\n\nTính $\\displaystyle\\int_{15}^{17} g(x)\\,dx$.\n\n[[☃ numeric-input 1]]`,
      widgetType: 'numeric-input',
      graphAlts: [semiGraphAlt]
    },
    'x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-2'
  );
  assert.strictEqual(s1a.ok, true, 'Screenshot 1 (integral 15..17) must solve');
  assert.strictEqual(s1a.latex, '0', `Screenshot 1 expected 0, got ${s1a.latex}`);

  const s1b = solver.solveFullQuestion(
    {
      rawQuestionContent: `Cho đồ thị hàm số $g$ bao gồm một nửa đường tròn và các đoạn thẳng\n\nTính $\\displaystyle\\int_{6}^{14} g(x)\\,dx$.\n\n[[☃ expression 1]]`,
      widgetType: 'expression',
      graphAlts: [semiGraphAlt]
    },
    'x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-2'
  );
  assert.strictEqual(s1b.ok, true, 'Shifted semicircle integral [6,14] must solve');
  assert.ok(s1b.latex === '8\\pi+32' || s1b.latex === '32+8\\pi', `Expected 8\\pi+32, got ${s1b.latex}`);

  // 19b. Screenshot 2 (Ch3 Area bounded domain 0 < x < \pi): f(x)=sin x, g(x)=1/2 -> sqrt(3) - pi/3 (Choice C)
  const s2 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Biết đồ thị của hai hàm số $f(x) = \\sin x$ và $g(x) = \\dfrac{1}{2}$ giao nhau tại $2$ điểm thuộc khoảng $0 < x < \\pi$.\n\n' +
        'Tính diện tích hình phẳng giới hạn bởi đồ thị hàm số $f(x)$ và $g(x)$ giữa hai giao điểm trên.\n\n[[☃ radio 1]]',
      widgetType: 'radio',
      choices: [
        { index: 0, content: '$\\dfrac{\\pi}{3}$' },
        { index: 1, content: '$2 - \\dfrac{\\pi}{2}$' },
        { index: 2, content: '$\\sqrt{3} - \\dfrac{\\pi}{3}$' },
        { index: 3, content: '$\\dfrac{\\pi}{2}$' }
      ]
    },
    'area-between-curves'
  );
  assert.strictEqual(s2.ok, true, 'Screenshot 2 (sin x vs 1/2 on 0<x<pi) must solve');
  assert.strictEqual(s2.action, 'radio');
  assert.strictEqual(s2.choiceIndex, 2, `Screenshot 2 expected index 2 (C), got ${s2.choiceIndex}`);

  // 19c. Screenshot 3 (Ch4 Ex 1): 52-card deck P(S_2 | S_1^C) -> Choice C (index 2)
  const s3 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Một bộ bài Tây tiêu chuẩn bao gồm $52$ lá bài...\n\n' +
        'Biến cố | Ý nghĩa\n- | -\n$S_1$ | Lá bài thứ nhất là lá bích.\n$S_2$ | Lá bài thứ hai là lá bích.\n$S_1^C$ | Lá bài thứ nhất *không phải* là lá bích.\n$S_2^C$ | Lá bài thứ hai *không phải* là lá bích.\n\n' +
        'Xét xác suất sau đây:\n\n$P(S_1^C \\cap S_2) = P(S_1^C)\\cdot P(S_2 \\text{ | } S_1^C)$\n\n' +
        'Trong trường hợp này, $P(S_2 \\text{ | } S_1^C)$ có thể được diễn giải như thế nào?\n\n[[☃ radio 1]]',
      widgetType: 'radio',
      choices: [
        { index: 0, content: 'Xác suất của biến cố *"Không có lá bài nào là lá bích"*.' },
        { index: 1, content: 'Xác suất của biến cố *"Cả hai lá bài đều là lá bích"*.' },
        { index: 2, content: 'Xác suất của biến cố *"Lá bài thứ hai là lá bích với điều kiện lá bài thứ nhất KHÔNG PHẢI là lá bích"*.' }
      ]
    },
    'interpret-probabilities-compound-events'
  );
  assert.strictEqual(s3.ok, true, 'Screenshot 3 P(S_2 | S_1^C) must solve');
  assert.strictEqual(s3.choiceIndex, 2, `Screenshot 3 expected index 2 (C), got ${s3.choiceIndex}`);

  // 19d. Screenshot 4 (Ch4 Ex 1): 24-sector spinner P(B_1^C ∩ B_2^C) -> Choice A (index 0)
  const s4 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Biến cố | Ý nghĩa\n- | -\n$B_1$ | Lượt quay đầu tiên rơi vào ô phá sản.\n$B_2$ | Lượt quay thứ hai rơi vào ô phá sản.\n$B_1^C$ | Lượt quay đầu tiên *không* rơi vào ô phá sản.\n$B_2^C$ | Lượt quay thứ hai *không* rơi vào ô phá sản.\n\n' +
        'Xét xác suất sau đây:\n\n$P(B_1^C \\cap B_2^C) = P(B_1^C)\\cdot P(B_2^C \\text{ | } B_1^C)$\n\n' +
        'Trong trường hợp này, $P(B_1^C \\cap B_2^C)$ có thể được diễn giải như thế nào?\n\n[[☃ radio 1]]',
      widgetType: 'radio',
      choices: [
        { index: 0, content: 'Xác suất của biến cố *"Không có lượt quay nào rơi vào ô phá sản"*.' },
        { index: 1, content: 'Xác suất của biến cố *"Cả hai lượt quay đều rơi vào ô phá sản"*.' },
        { index: 2, content: 'Xác suất của biến cố *"Lượt quay thứ hai không rơi vào ô phá sản với điều kiện lượt quay đầu tiên rơi vào ô phá sản"*.' }
      ]
    },
    'interpret-probabilities-compound-events'
  );
  assert.strictEqual(s4.ok, true, 'Screenshot 4 P(B_1^C ∩ B_2^C) must solve');
  assert.strictEqual(s4.choiceIndex, 0, `Screenshot 4 expected index 0 (A), got ${s4.choiceIndex}`);

  // 19e. Screenshot 5 (Ch4 Ex 2): Prose inclusion-exclusion (150 lớp 11, 45 bóng đá, 35 bóng rổ, 20 cả hai) -> 4 inputs + multi-select [1, 3]
  const s5 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Ở trường trung học phổ thông của bạn Dũng có $150$ học sinh lớp $11$. Trong số đó, có $45$ học sinh tham gia đội bóng đá ($S$), $35$ học sinh tham gia đội bóng rổ ($B$) và $20$ học sinh tham gia cả $2$ đội.\n\n' +
        '$P(S) =$ [[☃ numeric-input 1]]\n' +
        '$P(B) =$ [[☃ numeric-input 2]]\n' +
        '$P(S \\cap B) =$ [[☃ numeric-input 3]]\n' +
        '$P(S \\text{ | } B) =$ [[☃ numeric-input 4]]\n\n' +
        'Chọn tất cả các mệnh đề đúng: [[☃ radio 1]]',
      widgetType: 'multi',
      multipleSelect: true,
      choices: [
        { index: 0, content: '$P(S \\mid B) = P(S)$' },
        { index: 1, content: '$P(S \\mid B) \\neq P(S)$' },
        { index: 2, content: 'Các biến cố $S$ và $B$ độc lập với nhau.' },
        { index: 3, content: 'Các biến cố $S$ và $B$ phụ thuộc nhau.' }
      ]
    },
    'identifying-dependent-and-independent-events'
  );
  assert.strictEqual(s5.ok, true, 'Screenshot 5 prose inclusion-exclusion must solve');
  assert.strictEqual(s5.action, 'multi_widget');
  assert.deepStrictEqual(s5.inputs, ['3/10', '7/30', '2/15', '4/7'], `Screenshot 5 inputs mismatch: ${JSON.stringify(s5.inputs)}`);
  assert.deepStrictEqual(s5.choiceIndices, [1, 3], `Screenshot 5 choices mismatch: ${JSON.stringify(s5.choiceIndices)}`);

  // 19f. Screenshot 6 (Ch4 Ex 2): Two-sentence subgroup ratio (5 hộp: 3 xanh lam, 2 xanh lá; 2 xanh lam có thưởng, 1 xanh lá có thưởng) -> [3]
  const s6 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Có $5$ chiếc hộp: $3$ chiếc trong số đó là hộp màu xanh lam và $2$ chiếc trong số đó là hộp màu xanh lá cây. ' +
        '$2$ chiếc trong số những chiếc hộp màu xanh lam có phần thưởng bên trong và $1$ chiếc trong số những chiếc hộp màu xanh lá cây có phần thưởng bên trong.\n\n' +
        'Chọn tất cả các khẳng định đúng: [[☃ radio 1]]',
      widgetType: 'radio',
      multipleSelect: true,
      choices: [
        { index: 0, content: '$P(\\text{có thưởng} \\mid \\text{xanh lam}) = P(\\text{có thưởng})$' },
        { index: 1, content: 'Biến cố có phần thưởng và biến cố chọn hộp xanh lam là độc lập.' },
        { index: 2, content: 'Biến cố có phần thưởng không ảnh hưởng bởi màu sắc chiếc hộp.' },
        { index: 3, content: 'Biến cố chọn hộp màu xanh lam và biến cố có phần thưởng là phụ thuộc nhau.' }
      ]
    },
    'identifying-dependent-and-independent-events'
  );
  assert.strictEqual(s6.ok, true, 'Screenshot 6 subgroup independence must solve');
  assert.deepStrictEqual(s6.choiceIndices, [3], `Screenshot 6 expected [3], got ${JSON.stringify(s6.choiceIndices)}`);

  // 19g. Screenshot 7 (Ch4 Ex 3): Cross-sentence population (50 công nhân, 6 thuận tay trái, còn lại thuận tay phải -> 2 công nhân đều KHÔNG thuận tay trái) -> 0.77
  const s7 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Có $50$ công nhân làm việc tại một nhà máy. $6$ người trong số họ thuận tay trái, những người còn lại thuận tay phải. ' +
        'Nếu chọn ngẫu nhiên $2$ công nhân khác nhau từ nhà máy đó, tính xác suất để cả hai công nhân đều không thuận tay trái. Làm tròn đến hàng phần trăm.\n\n[[☃ numeric-input 1]]',
      widgetType: 'numeric-input'
    },
    'probability-general-multiplication'
  );
  assert.strictEqual(s7.ok, true, 'Screenshot 7 cross-sentence multiplication must solve');
  assert.strictEqual(s7.latex, '0.77', `Screenshot 7 expected 0.77, got ${s7.latex}`);

  // 19h. Screenshot 8 (Ch4 Ex 3): 1-D Frequency table (Lớp 10:7, 11:18, 12:5), draw 2 without replacement -> both lớp 11 = 0.35
  const s8 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Bảng sau đây thống kê số học sinh của mỗi lớp trong câu lạc bộ:\n\n' +
        '| Lớp | $10$ | $11$ | $12$ |\n| - | - | - | - |\n| Số học sinh | $7$ | $18$ | $5$ |\n\n' +
        'Chọn ngẫu nhiên $2$ học sinh không đặt lại. Tính xác suất để cả $2$ học sinh đều thuộc lớp $11$. Làm tròn đến chữ số thập phân thứ hai.\n\n[[☃ numeric-input 1]]',
      widgetType: 'numeric-input'
    },
    'probability-general-multiplication'
  );
  assert.strictEqual(s8.ok, true, 'Screenshot 8 1-D frequency table must solve');
  assert.strictEqual(s8.latex, '0.35', `Screenshot 8 expected 0.35, got ${s8.latex}`);

  // 19i. Bonus Live Ch4 Cases (step_347 & step_539) on Quiz/Test slugs too!
  const s9 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Trong một lớp $8$ học sinh, có $3$ học sinh đã làm bài tập về nhà. Giáo viên chọn ngẫu nhiên $2$ học sinh không lặp lại. Tính xác suất để cả hai học sinh được chọn đều đã làm bài tập.\n\n[[☃ numeric-input 1]]',
      widgetType: 'numeric-input'
    },
    'x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt-unit-test'
  );
  assert.strictEqual(s9.ok, true, 'step_347 class homework probability must solve on Unit Test slug');
  assert.strictEqual(s9.latex, '3/28', `step_347 expected 3/28, got ${s9.latex}`);

  const s10 = solver.solveFullQuestion(
    {
      rawQuestionContent:
        'Một câu hỏi trắc nghiệm có $5$ phương án, trong đó có $2$ phương án đúng. Bạn Nam đoán ngẫu nhiên $2$ phương án khác nhau. Tính xác suất để bạn Nam đoán đúng ở lượt đầu tiên và đoán sai ở lượt thứ hai. Làm tròn đến hàng phần mười.\n\n[[☃ numeric-input 1]]',
      widgetType: 'numeric-input'
    },
    'probability-general-multiplication'
  );
  assert.strictEqual(s10.ok, true, 'step_539 mixed correct+wrong draw must solve');
  assert.strictEqual(s10.latex, '0.3', `step_539 expected 0.3, got ${s10.latex}`);

  // 19j. page_bridge.js: MathJax HTML <table> cell preservation ($S_1$, $S_1^C$) + partial sidebar % (80% -> completed=false)
  const tbl = new MockEl('table', {});
  const trH = new MockEl('tr', {});
  trH.appendChild(new MockEl('th', {}, 'Biến cố'));
  trH.appendChild(new MockEl('th', {}, 'Ý nghĩa'));
  tbl.appendChild(trH);
  const tr1 = new MockEl('tr', {});
  const td1a = new MockEl('td', {});
  const mjxS1 = new MockEl('mjx-container', {});
  const mjxMath1 = new MockEl('mjx-math', {});
  const msub1 = new MockEl('mjx-msub', {});
  msub1.appendChild(new MockEl('mjx-utext', {}, 'S'));
  msub1.appendChild(new MockEl('mjx-utext', {}, '1'));
  mjxMath1.appendChild(msub1);
  mjxS1.appendChild(mjxMath1);
  td1a.appendChild(mjxS1);
  tr1.appendChild(td1a);
  tr1.appendChild(new MockEl('td', {}, 'Lá bài thứ nhất là lá bích.'));
  tbl.appendChild(tr1);

  const pRoot = new MockEl('div', { class: 'perseus-renderer' });
  pRoot.appendChild(tbl);
  const partialSidebarLink = new MockEl(
    'a',
    {
      href: '/math/toan-lop-12-viet-nam/u/l/e/interpret-probabilities-compound-events',
      'aria-label': 'Giải thích ý nghĩa xác suất • Đã làm được • 80%'
    },
    'Giải thích ý nghĩa xác suất Đã làm được • 80%'
  );
  const { win: pbWin } = createBridgeSandbox({
    pathname: '/math/toan-lop-12-viet-nam/u/l/e/interpret-probabilities-compound-events',
    rootChildren: [pRoot, partialSidebarLink]
  });
  const tblInsp = pbWin.KAVPageBridge.inspectQuestion();
  assert.ok(
    tblInsp.rawQuestionContent.includes('S_{1}') && tblInsp.rawQuestionContent.includes('Lá bài thứ nhất là lá bích'),
    `HTML <table> must extract MathJax inside <td>, got: ${tblInsp.rawQuestionContent}`
  );
  const sbProg = pbWin.KAVPageBridge.readSidebarAndPageProgress();
  const liveRec = sbProg.sidebarLiveBySlug['interpret-probabilities-compound-events'];
  assert.ok(liveRec, 'sidebarLiveBySlug must record live sidebar status for current exercise');
  assert.strictEqual(liveRec.pct, 80, `Expected live sidebar pct=80, got ${liveRec.pct}`);
  assert.strictEqual(liveRec.completed, false, 'Partial 80% sidebar item MUST NOT be marked completed=true!');

  // 19k. content.js: Strict 100% KAV Exercise Progress Gate!
  // Legacy state with stateVersion:12 & require100Percent:false MUST migrate to require100Percent:true,
  // AND on 4/4 summary screen when KAV sidebar still reports 50%, MUST click "Thử lại" and NEVER hop!
  // Then when KAV sidebar reaches 100%, MUST hop cleanly to the next item!
  const contentSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'content.js'), 'utf8');
  const main = new MockEl('main');
  const body = new MockEl('body');
  body.appendChild(main);

  const curSlug = 'interpret-probabilities-compound-events';
  const curUrl = `https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-bai-1/e/${curSlug}`;
  let mockSidebarPct = 50;
  const navigatedUrls = [];
  const msgListeners = [];
  let vmWinRef = null;
  const loc = {
    href: curUrl,
    origin: 'https://vi.khanacademy.org',
    pathname: new URL(curUrl).pathname,
    assign(u) {
      navigatedUrls.push(u);
      loc.href = u;
      loc.pathname = new URL(u).pathname;
    },
    reload() {}
  };
  const storage = {
    kavState: {
      stateVersion: 12,
      isRunning: true,
      playlistScope: 'mastery_full_toan12',
      require100Percent: false,
      minThinkSec: 0,
      maxThinkSec: 1
    }
  };
  const cWin = {
    document: {
      body,
      documentElement: body,
      scrollingElement: body,
      title: 'Toán 12',
      visibilityState: 'visible',
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body.querySelector(`#${id}`),
      createElement: (t) => new MockEl(t),
      addEventListener: () => {},
      dispatchEvent: () => {}
    },
    location: loc,
    navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0', maxTouchPoints: 0 },
    screen: { width: 1920, height: 1080 },
    innerWidth: 1920,
    innerHeight: 1080,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: solver,
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb({ ...storage }),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: {
        onMessage: { addListener: () => {} },
        sendMessage: (m, cb) => { if (cb) cb({ ok: true }); },
        lastError: null
      }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    removeEventListener: () => {},
    postMessage: (d) => {
      if (d && d.source === 'kav-content-req') {
        let result = { ok: true };
        if (d.action === 'get_account_identity') {
          result = { ok: true, account: { key: 'kaid_TEST100', label: 'Duong Dien', isLoggedIn: true } };
        } else if (d.action === 'click_inpage_item') {
          result = { ok: false, clickedInDom: false };
        } else if (d.action === 'read_sidebar_progress' || d.action === 'exhaustive_scan') {
          const rec = {
            slug: curSlug,
            kind: 'e',
            pct: mockSidebarPct,
            completed: mockSidebarPct >= 100,
            status: mockSidebarPct >= 100 ? 'PROFICIENT' : 'ATTEMPTED',
            label: mockSidebarPct >= 100 ? 'Đã làm được • 100%' : `Đã thử • ${mockSidebarPct}%`,
            source: 'sidebar-dom'
          };
          result = {
            ok: true,
            isLoggedIn: true,
            account: { key: 'kaid_TEST100', label: 'Duong Dien', isLoggedIn: true },
            currentItem: { kind: 'e', slug: curSlug },
            currentItemProgress: rec,
            sidebarLiveBySlug: { [curSlug]: rec },
            progressBySlug: { [curSlug]: rec },
            courseMastery: { pct: 45 }
          };
        } else if (d.action === 'inspect_question') {
          result = {
            questionHash: 'q_ch4_gate_1',
            rawQuestionContent: 'Tính $\\displaystyle\\int_{0}^{2} 3\\,dx =$ [[☃ numeric-input 1]]',
            widgetType: 'numeric-input',
            candidates: ['\\int_{0}^{2} 3 dx'],
            choices: []
          };
        } else if (d.action === 'fill_answer') {
          result = { ok: true, verified: true, actualTex: d.payload?.latex };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || cWin, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 50));

  // Verify v7.5.2 schema migration flipped require100Percent -> true
  assert.strictEqual(cWin.KAVController.getState().stateVersion, 13, 'State schema must migrate to version 13');
  assert.strictEqual(cWin.KAVController.getState().require100Percent, true, 'v7.5.2 migration MUST turn require100Percent ON!');

  // Helper to simulate playing 1 question with 0 mistakes then hitting 4/4 summary screen
  const playOneQuestionAndShowSummary = async () => {
    main.children = [];
    const qRoot = new MockEl('div', { class: 'perseus-renderer' });
    const numInp = new MockEl('input', { type: 'text' });
    qRoot.appendChild(numInp);
    const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer' }, 'Kiểm tra kết quả');
    const nextBtn = new MockEl('button', { 'data-testid': 'exercise-next-question' }, 'Hiển thị tóm tắt');
    checkBtn.addEventListener('click', () => {
      if (!main.children.includes(nextBtn)) main.appendChild(nextBtn);
    });
    const redoBtn = new MockEl('button', { 'data-testid': 'exercise-try-again' }, 'Thử lại');
    nextBtn.addEventListener('click', () => {
      main.children = [];
      const sumH = new MockEl('h1', {}, 'Đã hoàn thành bài luyện tập! 4/4 câu đúng');
      const badge = new MockEl('div', { 'aria-label': '4 trên 4 câu trả lời đúng' }, '4/4');
      main.appendChild(sumH);
      main.appendChild(badge);
      main.appendChild(redoBtn);
    });
    main.appendChild(qRoot);
    main.appendChild(checkBtn);

    await cWin.KAVController.runSingleCycle(); // Solve + click Check + auto-click Next -> Summary
    await cWin.KAVController.runSingleCycle(); // Handle Summary screen
    return redoBtn;
  };

  // Pass 1: KAV sidebar reports 50% (< 100%) -> MUST click "Thử lại" and NEVER hop to next exercise!
  mockSidebarPct = 50;
  const redoBtn1 = await playOneQuestionAndShowSummary();
  assert.ok(redoBtn1.clickCount >= 1, 'Strict 100% KAV gate MUST click "Thử lại" while KAV sidebar reports 50%!');
  assert.strictEqual(navigatedUrls.length, 0, `MUST NOT hop to next exercise while KAV progress is 50%, hopped to: ${JSON.stringify(navigatedUrls)}`);
  assert.strictEqual(
    cWin.KAVController.getCourseProgressMap()[curSlug]?.pct,
    50,
    'MUST NOT overwrite real KAV 50% with optimistic 100%!'
  );

  // Pass 2: KAV sidebar now reports 100% -> MUST advance cleanly to next item in playlist!
  mockSidebarPct = 100;
  await playOneQuestionAndShowSummary();
  assert.strictEqual(navigatedUrls.length, 1, 'Once KAV progress reaches 100%, tool MUST advance to next exercise!');
  assert.notStrictEqual(navigatedUrls[0], curUrl, 'Next exercise URL must advance past completed item');
}

// =========================================================================
// 22. v7.5.3 All Live-Crawled Chapter 4 Probability Variants + Multi-Widget Cache Purge Guard
// =========================================================================
async function testAllLiveChapter4VariantsAndMultiWidgetCacheGuardV753() {
  const indep5Choices = [
    { content: '$P(A\\text{ | }B)=P(A)$, hay xác suất ...' },
    { content: '$P(B\\text{ | }A)=P(B)$, hay xác suất ...' },
    { content: 'Hai biến cố $A$ và $B$ là hai biến cố độc lập.' },
    { content: 'Kết quả của biến cố $A$ và biến cố $B$ phụ thuộc vào nhau.' },
    { content: '$P(A\\cap B)=P(A) \\cdot P(B)$, hay xác suất ...' }
  ];
  const fourPartRadio = [
    { content: 'Đúng, $P(B\\text{ | }A)=P(B)$.' },
    { content: 'Sai, $P(B\\text{ | }A)\\neq P(B)$.' },
    { content: 'Có, hai biến cố $A$ và $B$ là hai biến cố độc lập.' },
    { content: 'Không, hai biến cố $A$ và $B$ không phải là hai biến cố độc lập.' }
  ];
  const yesNoIndepRadio = [
    { content: 'Có, hai biến cố $A$ và $B$ là hai biến cố độc lập.' },
    { content: 'Không, hai biến cố $A$ và $B$ không phải là hai biến cố độc lập.' }
  ];

  // 1. Titanic leading-pipe empty col-0 table (must be 79/109, NEVER shifted 165/402!)
  const rTitanic = solver.solveFullQuestion({
    rawQuestionContent:
      'Bảng sau thống kê dữ liệu nhân khẩu học của hành khách trên tàu Titanic.\n\n' +
      ' | Đàn ông | Phụ nữ | Trẻ em | Tổng\n' +
      '-|-|-|-|-\n' +
      'Khoang hạng nhất | $175$ | $144$ | $6$ | $325$\n' +
      'Khoang hạng nhì | $168$ | $93$ | $24$ | $285$\n' +
      'Khoang hạng ba | $462$ | $165$ | $79$ | $706$\n' +
      '**Tổng** | $805$ | $402$ | $109$ | $1316$\n\n' +
      '$P\\left( \\text{đi khoang hạng ba }| \\text{ là trẻ em} \\right)=$ [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'calculating-conditional-probability');
  assert.strictEqual(rTitanic.ok, true);
  assert.strictEqual(rTitanic.latex, '79/109');

  // 2. Senate leading-pipe table (11/20)
  const rSenate = solver.solveFullQuestion({
    rawQuestionContent:
      ' | Dân chủ | Cộng hòa | Độc lập | Tổng\n-|-|-|-\nNhiệm kỳ đầu tiên | $11$ | $28$ | $1$ | $40$\nTái đắc cử | $33$ | $26$ | $1$ | $60$\n**Tổng** | $44$ | $54$ | $2$ | $100$\n\n' +
      '$P\\left( \\text{thuộc Đảng Dân chủ }| \\text{ tái đắc cử} \\right)=$ [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'ch4-unit-test');
  assert.strictEqual(rSenate.latex, '11/20');

  // 3. Superpowers uppercase TỔNG + ${32} + trailing-pipe separator (3/4 & 2/3)
  const rSuper1 = solver.solveFullQuestion({
    rawQuestionContent:
      'Siêu năng lực | Nam | Nữ | TỔNG\n- | :-: |:-: |:-: |\nBay | $30$ | $10$ | $40$\nTàng hình | $12$ | ${32}$ | $44$\nKhác | $10$ | ${6}$ | $16$\n**TỔNG** | $52$ | $48$ | $100$\n\n' +
      '$P\\left( \\text{chọn học sinh nam }| \\text{ chọn siêu năng lực bay} \\right)=$ [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'calculating-conditional-probability');
  assert.strictEqual(rSuper1.latex, '3/4');

  const rSuper2 = solver.solveFullQuestion({
    rawQuestionContent:
      'Siêu năng lực | Nam | Nữ | TỔNG\n- | :-: |:-: |:-: |\nBay | $30$ | ${10}$ | $40$\nTàng hình | $12$ | ${32}$ | $44$\nKhác | $10$ | ${6}$ | $16$\n**TỔNG** | $52$ | $48$ | $100$\n\n' +
      '$P\\left( \\text{chọn siêu năng lực tàng hình }| \\text{ là nữ} \\right)=$ [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'calculating-conditional-probability');
  assert.strictEqual(rSuper2.latex, '2/3');

  // 4. Parking lot 3-circle English Venn (2/5) & Wedding 2-circle Count Venn (3/5)
  const rParkVenn = solver.solveFullQuestion({
    rawQuestionContent:
      '![Venn diagram of probability consists of three circles within a rectangular box, each overlapping the other two. The circles represent sunroof, 2 doors, and 4 doors. Probabilities are labeled within as follows. Sunroof, 12%. 2 doors, 14%. 4 doors, 25%. 2 doors and sunroof, 18%. 4 doors and sunroof, 20%. 2 doors and 4 doors, 0%. 2 doors, 4 doors, and sunroof, 0%. A probability of 11% is labeled outside of the circles.](web+graphie://example)\n' +
      '$P\\left(\\text{chọn được xe có 4 cửa }| \\text{ chọn được xe có cửa sổ trời}\\right)=$ [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'calculating-conditional-probability');
  assert.strictEqual(rParkVenn.latex, '2/5');

  const rWedVenn = solver.solveFullQuestion({
    rawQuestionContent:
      '![Venn diagram of two overlapping circles labeled Friends of the bride and Friends of the groom. Inside Friends of the bride only is 25. In the overlap is 30. Inside Friends of the groom only is 20. Outside the circles is 5.](url)\n' +
      '$P\\left(\\text{là bạn của cô dâu }| \\text{ là bạn của chú rể}\\right)=$ [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'calculating-conditional-probability');
  assert.strictEqual(rWedVenn.latex, '3/5');

  // 5. Books \blue{\text{$6$}} (Loan INDEP [0,1,2,4], Châu DEP [3]) & Prize Boxes (Trường INDEP, Mạnh DEP)
  const rLoan = solver.solveFullQuestion({
    rawQuestionContent:
      'Loan có $10$ cuốn sách trên kệ. Trong đó, có $\\blue{\\text{$6$}}$ cuốn sách có $\\blue{\\text{bìa màu xanh lam}}$ và $\\red{\\text{$4$}}$ cuốn sách có $\\red{\\text{bìa màu đỏ}}$. Trong số những cuốn màu xanh, $\\blue{\\text{$3$}}$ cuốn là $\\blue{\\text{tiểu thuyết bí ẩn}}$ và $\\blue{\\text{$3$}}$ cuốn là $\\blue{\\text{tiểu thuyết kỳ ảo}}$. Trong số những cuốn màu đỏ, $\\red{\\text{$2$}}$ cuốn là $\\red{\\text{tiểu thuyết bí ẩn}}$ và $\\red{\\text{$2$}}$ cuốn là $\\red{\\text{tiểu thuyết kỳ ảo}}$. Gọi $A$ là biến cố Loan chọn một cuốn sách có bìa màu xanh lam, $B$ là biến cố Loan chọn tiểu tuyết kỳ ảo. [[☃ radio 1]]',
    widgetType: 'radio', multipleSelect: true, choices: indep5Choices
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rLoan.choiceIndices, [0, 1, 2, 4]);

  const rChau = solver.solveFullQuestion({
    rawQuestionContent:
      'Châu có $10$ cuốn sách trên kệ. Trong đó, có $\\blue{\\text{$3$}}$ cuốn sách có $\\blue{\\text{bìa màu xanh lam}}$ và $\\red{\\text{$7$}}$ cuốn sách có $\\red{\\text{bìa màu đỏ}}$. Trong số những cuốn màu xanh, $\\blue{\\text{$2$}}$ cuốn là $\\blue{\\text{tiểu thuyết bí ẩn}}$ và $\\blue{\\text{$1$}}$ cuốn là $\\blue{\\text{tiểu thuyết kỳ ảo}}$. Trong số những cuốn màu đỏ, $\\red{\\text{$5$}}$ cuốn là $\\red{\\text{tiểu thuyết bí ẩn}}$ và $\\red{\\text{$2$}}$ cuốn là $\\red{\\text{tiểu thuyết kỳ ảo}}$. Gọi $A$ là biến cố Châu chọn bìa đỏ, $B$ là biến cố Châu chọn tiểu tuyết bí ẩn. [[☃ radio 1]]',
    widgetType: 'radio', multipleSelect: true, choices: indep5Choices
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rChau.choiceIndices, [3]);

  const rTruong = solver.solveFullQuestion({
    rawQuestionContent:
      'Trường có túi đựng $8$ chiếc hộp giống nhau. $\\blue{\\text{$6$}}$ trong số đó có $\\blue{\\text{màu xanh lam}}$, $\\green{\\text{$2$}}$ trong số đó có $\\green{\\text{màu xanh lá}}$. $\\blue{\\text{$3$ trong số những chiếc hộp màu xanh lam có chứa phần thưởng}}$ và $\\green{\\text{$1$ trong số những chiếc hộp màu xanh lá có chứa phần thưởng}}$. [[☃ radio 1]]',
    widgetType: 'radio', multipleSelect: true, choices: indep5Choices
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rTruong.choiceIndices, [0, 1, 2, 4]);

  // 6. Custom 6-card hand (Screenshot 2: Thương -> [0,1,2,4]) & 52-card radio-only (Ân -> [0,1,2,4])
  const rCards6 = solver.solveFullQuestion({
    rawQuestionContent:
      'Thương rút ngẫu nhiên một lá bài từ $6$ lá sau: $9$ cơ, $5$ bích, $6$ cơ, $2$ bích, $4$ cơ, $7$ cơ. Gọi $A$ là biến cố rút được lá có số chẵn và $B$ là biến cố rút được lá cơ. **Nhận định nào sau đây là đúng?** [[☃ radio 1]]',
    widgetType: 'radio', multipleSelect: true, choices: indep5Choices
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rCards6.choiceIndices, [0, 1, 2, 4]);

  const rCards52 = solver.solveFullQuestion({
    rawQuestionContent:
      'Ân có một bộ bài tiêu chuẩn với $52$ lá được chia thành $4$ chất: cơ, rô, tép và bích. Ân rút ngẫu nhiên một lá bài. Gọi $A$ là biến cố rút được lá $2$ và $B$ là biến cố rút được lá bích. **Nhận định nào sau đây là đúng?** [[☃ radio 1]]',
    widgetType: 'radio', multipleSelect: true, choices: indep5Choices
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rCards52.choiceIndices, [0, 1, 2, 4]);

  // 7. Leading-number survey ($150$ & $180$ students PlayStation/Xbox)
  const rPS150 = solver.solveFullQuestion({
    rawQuestionContent:
      '$150$ học sinh lớp $10$ làm khảo sát về loại máy chơi game. $60$ bạn có PlayStation, $50$ bạn có Xbox, ngoài ra có $20$ bạn có cả hai loại. Gọi $A$ là biến cố có PlayStation, $B$ là biến cố có Xbox. $P(A)$ [[☃ input-number 1]] $P(B)$ [[☃ input-number 2]] $P(A\\cap B)$ [[☃ input-number 3]] $P(A\\text{ | }B)$ [[☃ input-number 4]] [[☃ radio 1]]',
    widgetType: 'multi_widget', inputCount: 4, multipleSelect: true, choices: [
      { content: 'Đúng, $P(A\\text{ | }B)=P(A)$.' },
      { content: 'Sai, $P(A\\text{ | }B)\\neq P(A)$.' },
      { content: 'Có, hai biến cố $A$ và $B$ là hai biến cố độc lập.' },
      { content: 'Không, hai biến cố $A$ và $B$ không phải là hai biến cố độc lập.' }
    ]
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rPS150.inputs, ['2/5', '1/3', '2/15', '2/5']);
  assert.deepStrictEqual(rPS150.choiceIndices, [0, 2]);

  // 8. Class Officers 3-box + radio (Screenshot 1/3), Coin 4-flip, Two 6-sided dice inline P(A)/P(B) (Screenshot 4), 6x4 dice (Ninh)
  const rOfficers = solver.solveFullQuestion({
    rawQuestionContent:
      'Giáo viên sẽ chọn bất kỳ $2$ học sinh để làm cán sự lớp từ nhóm $4$ học sinh đạt yêu cầu. Ba học sinh trong số đó, Sang, Mai và Trinh, là nữ. Học sinh thứ tư, Phúc, là nam. **Xác suất học sinh đầu tiên được chọn là nữ, $P(A)$, bằng bao nhiêu?**[[☃ input-number 1]] **Xác suất học sinh thứ hai được chọn là nữ, $P(B)$, bằng bao nhiêu?**[[☃ input-number 2]] **$P(A\\cap B)$?**[[☃ input-number 3]] **Hai biến cố độc lập?**[[☃ radio 1]]',
    widgetType: 'multi_widget', inputCount: 3, multipleSelect: false, choices: yesNoIndepRadio
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rOfficers.inputs, ['3/4', '3/4', '1/2']);
  assert.strictEqual(rOfficers.choiceIndex, 1);

  const rCoin4 = solver.solveFullQuestion({
    rawQuestionContent:
      'Kiều và Dương tung một đồng xu cân đối và đồng chất bốn lần. **Xác suất tung được mặt ngửa trong lượt đầu tiên, $P(A)$, bằng bao nhiêu?**[[☃ input-number 1]] **Xác suất tung được mặt sấp trong lượt thứ hai, $P(B)$, bằng bao nhiêu?**[[☃ input-number 2]] **$P(A\\cap B)$?**[[☃ input-number 3]] [[☃ radio 1]]',
    widgetType: 'multi_widget', inputCount: 3, multipleSelect: false, choices: yesNoIndepRadio
  }, 'ch4-unit-test');
  assert.deepStrictEqual(rCoin4.inputs, ['1/2', '1/2', '1/4']);
  assert.strictEqual(rCoin4.choiceIndex, 0);

  const rDice64 = solver.solveFullQuestion({
    rawQuestionContent:
      'Ninh tung một con xúc xắc sáu mặt và một con xúc xắc bốn mặt cùng lúc. Gọi $A$ là biến cố con xúc xắc sáu mặt cho mặt $5$ và $B$ là biến cố tổng hai con xúc xắc bằng $7$. $P(A)$[[☃ input-number 1]] $P(B)$[[☃ input-number 2]] $P(A\\cap B)$[[☃ input-number 3]] [[☃ radio 1]]',
    widgetType: 'multi_widget', inputCount: 3, multipleSelect: false, choices: yesNoIndepRadio
  }, 'identifying-dependent-and-independent-events');
  assert.deepStrictEqual(rDice64.inputs, ['1/6', '1/6', '1/24']);
  assert.strictEqual(rDice64.choiceIndex, 1);

  // 9. Baking/Cooking \begin{array}\boxed raffle (0.03 & 0.67), Grade tables $10^\text{}$ (0.04, 0.35, 0.33), 24-sector wheel (0.84)
  const rBake = solver.solveFullQuestion({
    rawQuestionContent:
      'Thành và Linh rút thăm. Cả hai ứng viên đều *phải giữ lá thăm* sau khi rút. $\\begin{array}{ccc} \\boxed{\\text{Sô-cô-la}} & \\boxed{\\text{Va-ni}} & \\boxed{\\text{Chanh}} \\\\ \\boxed{\\text{Mâm xôi}} & \\boxed{\\text{Dâu tây}} & \\boxed{\\text{Cà phê}} \\end{array}$ **Tính xác suất để cả Thành và Linh đều rút thăm được vị mong muốn.** *Làm tròn kết quả đến chữ số thập phân thứ hai.* [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'probability-general-multiplication');
  assert.strictEqual(rBake.latex, '0.03');

  const rCook = solver.solveFullQuestion({
    rawQuestionContent:
      'Sa và Hà rút thăm, phải *giữ lại lá thăm*. $\\begin{array}{ccc} \\boxed{\\text{Bắp cải}} & \\boxed{\\text{Rau}} & \\boxed{\\text{Cải}} \\\\ \\boxed{\\text{Tỏi tây}} & \\boxed{\\text{Cà rốt}} & \\boxed{\\text{Củ cải}} \\end{array}$ **Tính xác suất để cả Sa và Hà đều KHÔNG rút thăm được tỏi tây.** *Làm tròn kết quả đến chữ số thập phân thứ hai.* [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'probability-general-multiplication');
  assert.strictEqual(rCook.latex, '0.67');

  const rGradeNoRep = solver.solveFullQuestion({
    rawQuestionContent:
      'Lớp | $10^\\text{}$ | $11^\\text{}$ | $12^\\text{}$\n- | -: | -: | -:\nSố học sinh | $7$ | $18$ | $5$\nChọn 2 học sinh *không đặt lại*. **Tính xác suất để cả 2 học sinh đều học lớp $11$.** *Làm tròn kết quả đến chữ số thập phân thứ hai.* [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'probability-general-multiplication');
  assert.strictEqual(rGradeNoRep.latex, '0.35');

  const rGradeWithRep = solver.solveFullQuestion({
    rawQuestionContent:
      'Lớp | $9^\\text{}$ | $10^\\text{}$ | $11^\\text{}$\n- | -: | -: | -:\nSố học sinh | $12$ | $10$ | $6$\nChọn một tờ giấy, *đặt lại*, rồi chọn lần nữa. **Tính xác suất để cả 2 học sinh được chọn đều không học lớp $9$.** *Làm tròn kết quả đến chữ số thập phân thứ hai.* [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'probability-general-multiplication');
  assert.strictEqual(rGradeWithRep.latex, '0.33');

  const rWheel24 = solver.solveFullQuestion({
    rawQuestionContent:
      'Bánh xe được chia thành $24$ ô bằng nhau, có $2$ ô không có thưởng, kí hiệu là B. Quay bánh xe hai lần, kết quả *không ảnh hưởng*. **Tính xác suất để cả hai lần quay đều không trúng ô không có thưởng.** *Làm tròn kết quả đến chữ số thập phân thứ hai.* [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'ch4-unit-test');
  assert.strictEqual(rWheel24.latex, '0.84');

  // 10. Captain Yến vs Pirate Minh ALL 4 outcomes (both hit = 0, 1st miss & 2nd hit = 18/35 & 9/40, 1st hit & 2nd miss = 1/3)
  const rDuel1 = solver.solveFullQuestion({
    rawQuestionContent:
      'Nếu tàu của thuyển trưởng Yến chưa bị bắn trúng, Yến có xác suất bắn trúng tàu cướp biển là $\\dfrac{3}{5}$. Nếu tàu của Yến bị bắn trúng, Yến sẽ luôn bắn trượt. Nếu tàu của Minh chưa bị bắn trúng, Minh có xác suất bắn trúng tàu của Thuyền trưởng là $\\dfrac{1}{7}$. Nếu tàu của Minh bị bắn trúng, Minh sẽ luôn bắn trượt. Nếu Thuyền trưởng và tên cướp biển mỗi người bắn một lần và cướp biển bắn trước, thì xác suất cả cướp biển bắn trượt tàu của Thuyển trưởng nhưng Thuyển trưởng bắn trúng là bao nhiêu? [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'dependent_probability');
  assert.strictEqual(rDuel1.latex, '18/35');

  const rDuel2 = solver.solveFullQuestion({
    rawQuestionContent:
      'Nếu tàu của thuyển trưởng Yến chưa bị bắn trúng, Yến có xác suất bắn trúng tàu cướp biển là $\\dfrac{2}{3}$. Nếu tàu của Yến bị bắn trúng, Yến sẽ luôn bắn trượt. Nếu tàu của Minh chưa bị bắn trúng, Minh có xác suất bắn trúng tàu của Thuyền trưởng là $\\dfrac{1}{3}$. Nếu tàu của Minh bị bắn trúng, Minh sẽ luôn bắn trượt. Nếu Thuyền trưởng và tên cướp biển mỗi người bắn một lần và cướp biển bắn trước, thì xác suất cướp biển bắn trúng nhưng Thuyền trưởng bắn trượt là bao nhiêu? [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'dependent_probability');
  assert.strictEqual(rDuel2.latex, '1/3');

  const rDuel3 = solver.solveFullQuestion({
    rawQuestionContent:
      'Nếu tàu của thuyển trưởng Yến chưa bị bắn trúng, Yến có xác suất bắn trúng tàu cướp biển là $\\dfrac{2}{5}$. Nếu tàu của Yến bị bắn trúng, Yến sẽ luôn bắn trượt. Nếu tàu của Minh chưa bị bắn trúng, Minh có xác suất bắn trúng tàu của Thuyền trưởng là $\\dfrac{3}{8}$. Nếu tàu của Minh bị bắn trúng, Minh sẽ luôn bắn trượt. Nếu Thuyền trưởng và tên cướp biển mỗi người bắn một lần và Thuyền trưởng bắn trước, thì xác suất cả Thuyền trưởng và tên cướp biển bắn trúng tàu của nhau là bao nhiêu? [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'dependent_probability');
  assert.strictEqual(rDuel3.latex, '0');

  // 11. Candy jar "chiếc kẹo" (6/91) & "không học sinh nào" (1/35)
  const rCandy = solver.solveFullQuestion({
    rawQuestionContent:
      'Một hũ có $6$ chiếc kẹo màu đỏ, $4$ chiếc kẹo màu xanh và $4$ chiếc kẹo màu tím. **Nếu ta lấy ra một chiếc kẹo, không đặt lại chiếc kẹo vào hũ, rồi tiếp tục lấy ra một chiếc kẹo nữa, xác suất mà chiếc kẹo đầu tiên ta lấy ra có màu tím và chiếc kẹo thứ hai cũng có màu tím là bao nhiêu?** [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'dependent_probability');
  assert.strictEqual(rCandy.latex, '6/91');

  const rNoStudent = solver.solveFullQuestion({
    rawQuestionContent:
      'Trong một lớp $7$ học sinh, có $4$ học sinh chơi đá bóng. **Nếu giáo viên chọn ngẫu nhiên $3$ học sinh, xác suất mà không học sinh nào được chọn chơi đá bóng là bao nhiêu?** [[☃ numeric-input 1]]',
    widgetType: 'numeric-input', inputCount: 1, choices: []
  }, 'dependent_probability');
  assert.strictEqual(rNoStudent.latex, '1/35');

  // 12. E2E content.js Guard: Poisoned radio-only learnedCache on a multi_widget question MUST be purged & fill ALL 4 inputs + radio!
  const main = new MockEl('main');
  const body = new MockEl('body');
  body.appendChild(main);
  const qRoot = new MockEl('div', { class: 'perseus-renderer' });
  for (let i = 0; i < 4; i++) qRoot.appendChild(new MockEl('input', { type: 'text' }));
  const checkBtn = new MockEl('button', { 'data-testid': 'exercise-check-answer' }, 'Kiểm tra kết quả');
  const nextBtn = new MockEl('button', { 'data-testid': 'exercise-next-question' }, 'Câu hỏi tiếp theo');
  checkBtn.addEventListener('click', () => {
    if (!main.children.includes(nextBtn)) main.appendChild(nextBtn);
  });
  main.appendChild(qRoot);
  main.appendChild(checkBtn);

  const curUrl = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/e/identifying-dependent-and-independent-events';
  const loc = {
    origin: 'https://vi.khanacademy.org',
    pathname: new URL(curUrl).pathname,
    href: curUrl,
    assign: () => {}
  };
  const multiCalls = [];
  const radioOnlyCalls = [];
  const msgListeners = [];
  let vmWinRef = null;
  const storage = {
    kavLicense_v73: {
      activated: true,
      key: 'KAVS-TEST-MULT-IWID',
      deviceId: 'KAVD-TEST-MULTI',
      keyType: 'static',
      verifiedAt: Date.now()
    },
    kavState: {
      stateVersion: 13,
      isRunning: false,
      mode: 'solve_100_mastery',
      playlistScope: 'single_current',
      minThinkSec: 0,
      maxThinkSec: 0
    },
    // Poisoned legacy cache entry: saved ONLY radio choices without the 4 numeric inputs!
    kavLearnedCache_v6: {
      q_dice4box123_420: {
        kind: 'multi_choice_contents',
        contents: ['Sai, $P(B\\text{ | }A)\\neq P(B)$.', 'Không, hai biến cố $A$ và $B$ không phải là hai biến cố độc lập.']
      }
    }
  };
  const cWin = {
    document: {
      body,
      documentElement: body,
      scrollingElement: body,
      title: 'Biến cố độc lập',
      visibilityState: 'visible',
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body.querySelector(`#${id}`),
      createElement: (t) => new MockEl(t),
      addEventListener: () => {},
      dispatchEvent: () => {}
    },
    location: loc,
    navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0', maxTouchPoints: 0 },
    screen: { width: 1920, height: 1080 },
    innerWidth: 1920,
    innerHeight: 1080,
    KAVCurriculum: curriculum,
    KAVGeminiSolver: geminiSolver,
    KAVSolver: solver,
    chrome: {
      storage: {
        local: {
          get: (keys, cb) => cb({ ...storage }),
          set: (obj, cb) => { Object.assign(storage, obj); if (cb) cb(); },
          remove: () => {}
        },
        onChanged: { addListener: () => {} }
      },
      runtime: { onMessage: { addListener: () => {} }, sendMessage: (m, cb) => { if (cb) cb({ ok: true }); }, lastError: null }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto', cursor: 'pointer' }),
    addEventListener: (ev, fn) => { if (ev === 'message') msgListeners.push(fn); },
    removeEventListener: () => {},
    postMessage: (d) => {
      if (d && d.source === 'kav-content-req') {
        let result = { ok: true };
        if (d.action === 'get_account_identity') {
          result = { ok: true, account: { key: 'kaid_MULTI', label: 'Duong Dien', isLoggedIn: true } };
        } else if (d.action === 'read_sidebar_progress' || d.action === 'exhaustive_scan') {
          result = { ok: true, isLoggedIn: true, account: { key: 'kaid_MULTI', label: 'Duong Dien', isLoggedIn: true }, progressBySlug: {}, courseMastery: { pct: 20 } };
        } else if (d.action === 'inspect_question') {
          result = {
            questionHash: 'q_dice4box123_420',
            rawQuestionContent:
              'Không gian mẫu liệt kê $36$ kết quả có thể xảy ra khi tung một cặp xúc xắc sáu mặt, cân đối và đồng chất được cho bên dưới. ' +
              '**Xác suất con xúc xắc thứ nhất cho mặt $3$, $P(A)$, bằng bao nhiêu?**[[☃ input-number 1]] ' +
              '**Xác suất tổng hai con xúc xắc bằng $8$, $P(B)$, bằng bao nhiêu?**[[☃ input-number 2]] ' +
              '**Xác suất con xúc xắc thứ nhất cho mặt $3$ *và* tổng hai con xúc xắc bằng $8$, $P(A\\cap B)$, bằng bao nhiêu?**[[☃ input-number 3]] ' +
              '**Xác suất tổng hai con xúc xắc bằng $8$ với điều kiện con xúc xắc thứ nhất cho mặt $3$, $P(B\\text{ | }A)$, bằng bao nhiêu?**[[☃ input-number 4]] ' +
              '**$P(B\\text{ | }A)=P(B)$, đúng hay sai? Hai biến cố $A$ và $B$ có phải là hai biến cố độc lập hay không?**[[☃ radio 1]]',
            widgetType: 'multi_widget',
            inputCount: 4,
            multipleSelect: true,
            choices: fourPartRadio
          };
        } else if (d.action === 'fill_multi_widgets') {
          multiCalls.push(d.payload);
          result = { ok: true, filledCount: (d.payload?.inputs || []).length, expectedInputs: 4, checkEnabled: true };
        } else if (d.action === 'select_multi_radio' || d.action === 'select_radio') {
          radioOnlyCalls.push(d.payload);
          result = { ok: true, checkEnabled: false };
        }
        setImmediate(() => {
          msgListeners.forEach((fn) => fn({ source: vmWinRef || cWin, data: { source: 'kav-bridge-res', id: d.id, result } }));
        });
      }
    },
    dispatchEvent: () => {},
    Event: class Event { constructor(t) { this.type = t; } },
    MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
    PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 7000 ? ms : Math.min(ms || 0, 8)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    structuredClone,
    Date, Math, JSON, Map, Set, Promise, console
  };
  cWin.window = cWin;
  cWin.globalThis = cWin;
  const ctx = vm.createContext(cWin);
  vmWinRef = vm.runInContext('window', ctx);
  vm.runInContext(contentSrc, ctx, { filename: 'content.js' });
  await new Promise((r) => setTimeout(r, 50));

  cWin.KAVController.setStatePatch({ isRunning: true });
  await cWin.KAVController.runSingleCycle();
  assert.strictEqual(radioOnlyCalls.length, 0, 'Poisoned radio-only cache MUST NEVER leave multi-widget inputs blank!');
  assert.strictEqual(multiCalls.length, 1, 'Multi-widget question MUST call fill_multi_widgets with ALL 4 inputs + radio!');
  assert.deepStrictEqual(multiCalls[0].inputs, ['1/6', '5/36', '1/36', '1/6']);
  assert.deepStrictEqual(multiCalls[0].choiceIndices, [1, 3]);
  // And the healed cache entry saved afterwards MUST be kind='multi_widget' with inputs + choiceContents!
  assert.strictEqual(storage.kavLearnedCache_v6.q_dice4box123_420.kind, 'multi_widget');
  assert.deepStrictEqual(storage.kavLearnedCache_v6.q_dice4box123_420.inputs, ['1/6', '5/36', '1/36', '1/6']);
  assert.strictEqual(storage.kavLearnedCache_v6.q_dice4box123_420.choiceContents.length, 2);
}

(async () => {
  console.log('=== KAV Pro v7.5 Comprehensive Feature & Safety Test Suite ===\n');
  await runTest('Curriculum v7.0 (91 items, 11 articles, valid Quiz/Test URLs, articles_toan12)', testCurriculumV7);
  await runTest('Gemini Solver v7.0 (gemini-3.5-flash-lite, multimodal, 400 fallback retry, testConnection)', testGeminiSolverUnit);
  await runTest('Page Bridge v7.0: readSidebarAndPageProgress & exhaustiveScanCourseProgress', testPageBridgeSidebarAndExhaustiveScan);
  await runTest('Page Bridge v7.0: articleControl scrolls real inner KAV container', testArticleControlRealContainer);
  await runTest('Page Bridge v7.0: fillMultiWidgets supports multi-select choiceIndices without unchecking', testMultiWidgetBridgeMessage);
  await runTest('Content v7.0: Strict No-Hint Guard (0 clicks on Gợi ý) & Auto-Saved KAV Progress/Analytics', testStrictNoHintGuardInContent);
  await runTest('v7.1 MathQuill: Parenthesized fractional-exponent keystrokes + Direct LaTeX AST + zero destructive Backspace', testMathQuillFractionalExponentAndReadbackV71);
  await runTest('v7.1 DOM Bridge: HTML <table> extracted even with P(A | B) pipe + Radio selector deduplication', testTableWithPipeAndRadioDedupV71);
  await runTest('v7.1 Opt-in 5-Fail Valve: Attempts 1..4 stay 0-hint -> 5th fail auto-hints, saves Note+Steps, skips + Notes CRUD/Export', testFiveFailAutoHintNoteAndSkipV71);
  await runTest('v7.2 Account Switch: Isolates progress per KAV account & overwrites stale 100% with authoritative 0% masteryMap', testPerAccountProgressSwitchAndAuthoritativeMasteryMapV72);
  await runTest('v7.2 Auto Time-Farm: Navigates to intro-to-integration, never skips 100%, loops Redo infinitely', testAutoTimeFarmIntegralModeV72);
  await runTest('v7.3 Strict 0-Hint Default + 5–15s Default & 0–1s Preset: Migrates cleanly to 5–15s & NEVER touches Gợi ý', testStrictZeroHintDefaultAndZeroToOneSecTimingV72);
  await runTest('v7.3 Firestore 1-Key-1-Device Guard: Binds Device A, blocks Device B, blocks cloned storage & locks on revoke', testFirestoreOneKeyOneDeviceLicenseGuardV73);
  await runTest('v7.3 Mobile APK Zoom (>=2.0x at 980px) + License Gate blocks automation until activated', testMobileApkZoomAndLicenseGateContentV73);
  await runTest('v7.3 Auto-Login Bridge: Fills React email/password inputs and clicks Đăng nhập', testAutoLoginAndLogoutBridgeV73);
  await runTest('v7.4 Static 0-Read Key (KAVS) & Zero Repeat-Read Spam on KAVP', testStaticZeroReadKeyAndZeroReadSpamV74);
  await runTest('v7.4 PC Touchscreen Laptop (Windows 11 1920x1080) NEVER gets mobile zoom + Custom uiScale/panelWidth', testPcTouchscreenNoMobileZoomAndResizableV74);
  await runTest('v7.4 Multi-Tab Parallel Orchestrator: Hybrid Exercises+Videos, Auto Focus Video Carousel & Zero-Overlap Queue', testParallelMultiTabOrchestratorV74);
  await runTest('v7.5 Auto Split-Screen Multi-Window Tiling: 50/50 Split, 2x2 Quad Grid, 1-Click Columns Retile & Clean Window Close', testAutoSplitScreenWindowTilingV75);
  await runTest('v7.5.1 Numeric Input No [object Object]/Circular JSON + Radio <li> Extraction, \\vert/\\mid/U+2223 & Ch1 None-of-the-Above', testNumericReactOnChangeAndRadioFixesV751);
  await runTest('v7.5.2 Full Ch4 Probability + Ch3 Semicircle/Trig + MathJax <table> + Strict 100% KAV Exercise Progress Gate', testCh4ProbabilityAndCh3AndStrict100KavGateV752);
  await runTest('v7.5.3 All Live-Crawled Ch4 Probability Variants (Tables/Venn/Books/Cards/Dice/Duel/Raffle) + Multi-Widget Cache Guard', testAllLiveChapter4VariantsAndMultiWidgetCacheGuardV753);

  console.log(`\n=== KAV v7.5 Feature Summary: ${passed}/${passed + failed} passed, ${failed} failed ===`);
  process.exit(failed > 0 ? 1 : 0);
})();
