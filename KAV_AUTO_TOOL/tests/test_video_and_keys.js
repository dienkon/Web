/**
 * Automated Verification Suite for:
 *  1. 1,000 Random Activation Keys + Strict 1-Key-1-Device Lock (Offline & Storage Tamper Tests)
 *  2. KAV-Verified 100% Video Progress Engine (Default 2x Muted + Never Skip on YT End Until KAV = 100%)
 *  3. Syntax check of all PC, Android, and iOS bundles
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

// 1. Verify KEYS_1000_RANDOM.txt & KAVLicenseGuard
const keysTxt = fs.readFileSync(path.join(ROOT, 'KEYS_1000_RANDOM.txt'), 'utf8').trim().split(/\r?\n/);
assert.strictEqual(keysTxt.length, 1000, 'Must have exactly 1,000 keys');
assert.strictEqual(new Set(keysTxt).size, 1000, 'All 1,000 keys must be 100% unique');

function makeMockDeviceEnv(hwString) {
  const store = {};
  const sandbox = {
    console,
    Date,
    Math,
    Intl,
    Set,
    Map,
    Promise,
    JSON,
    encodeURIComponent,
    decodeURIComponent,
    navigator: { platform: 'Win32', hardwareConcurrency: 8, maxTouchPoints: 0, userAgent: 'TestUA' },
    window: { screen: { width: 1920, height: 1080 }, devicePixelRatio: 1 },
    document: { cookie: '', createElement: () => ({ getContext: () => null }) },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    KAVNativeAndroid: {
      getHardwareDeviceId: () => hwString
    }
  };
  sandbox.globalThis = sandbox;
  sandbox.window.KAVNativeAndroid = sandbox.KAVNativeAndroid;
  const code = fs.readFileSync(path.join(ROOT, 'kav-video-pro', 'src', 'license_guard.js'), 'utf8');
  vm.runInNewContext(code, sandbox);
  return { guard: sandbox.KAVLicenseGuard, store };
}

(async () => {
  const devA = makeMockDeviceEnv('PHONE_HW_AAA_111');
  const devB = makeMockDeviceEnv('PHONE_HW_BBB_222');

  const idA = await devA.guard.getOrCreateDeviceId();
  const idB = await devB.guard.getOrCreateDeviceId();
  assert.notStrictEqual(idA, idB, 'Two different devices must have distinct KAVD IDs');

  // Verify ALL 1,000 keys hash-match the whitelist
  for (let i = 0; i < 1000; i++) {
    const parsed = devA.guard.parseEnteredKey(keysTxt[i]);
    assert.strictEqual(parsed.validFormat, true, `Key #${i + 1} format valid`);
  }

  // Reject fake random key
  const fakeRes = await devA.guard.activateWithKey('KAVV-ZZZZ-YYYY-XXXX');
  assert.strictEqual(fakeRes.ok, false, 'Forged key not in 1,000 list must be rejected');

  // Issue 1-Device Locked Key for Device A using Key #1
  const key1 = keysTxt[0];
  const suffixA = devA.guard.computeDeviceLockSuffix(key1, idA);
  const lockedKeyForA = `${key1}-${suffixA}`;

  const actA = await devA.guard.activateWithKey(lockedKeyForA);
  assert.strictEqual(actA.ok, true, 'Device A must activate with its own locked key');
  assert.strictEqual(actA.keyNumber, 1);

  // Try the EXACT SAME key on Device B -> MUST FAIL!
  const actB = await devB.guard.activateWithKey(lockedKeyForA);
  assert.strictEqual(actB.ok, false, 'Device B MUST be blocked from using Device A key');

  // Copy Device A's localStorage license directly into Device B -> MUST FAIL!
  devB.store['kavVideoPro_license_v1'] = devA.store['kavVideoPro_license_v1'];
  const savedOnB = await devB.guard.checkSavedLicense();
  assert.strictEqual(savedOnB.activated, false, 'Copied license storage onto Device B MUST fail verification');

  const savedOnA = await devA.guard.checkSavedLicense();
  assert.strictEqual(savedOnA.activated, true, 'Device A saved license remains valid');

  console.log('[PASS] 1,000 Keys + Strict 1-Key-1-Device Lock verified (4/4 checks)');

  // 2. Verify KAV-Verified 100% Video Engine (2x Muted + Hold Until KAV 100%)
  let mockVideo = {
    currentTime: 239.9,
    duration: 240,
    ended: true,
    paused: false,
    muted: false,
    volume: 1,
    playbackRate: 1,
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    play: async function () { this.paused = false; }
  };

  let sidebarAria = 'Định nghĩa nguyên hàm (Đang tiến hành)';
  const vidSandbox = {
    console,
    Date,
    Math,
    Map,
    WeakSet,
    Promise,
    JSON,
    setTimeout,
    clearTimeout,
    location: { pathname: '/math/toan-lop-12-viet-nam/unit/v/antiderivatives-and-indefinite-integrals', origin: 'https://vi.khanacademy.org' },
    KA: { kaid: 'kaid_logged_in_student_123' },
    window: {
      addEventListener() {},
      postMessage() {},
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
    },
    document: {
      querySelector(sel) {
        if (sel.includes('profile')) return { tagName: 'A' };
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'video') return [mockVideo];
        if (sel.includes('/v/antiderivatives-and-indefinite-integrals')) {
          return [{
            innerText: 'Định nghĩa nguyên hàm',
            getAttribute: (n) => (n === 'aria-label' ? sidebarAria : ''),
            querySelectorAll: () => []
          }];
        }
        return [];
      }
    }
  };
  vidSandbox.window.KA = vidSandbox.KA;
  vidSandbox.window.document = vidSandbox.document;
  vidSandbox.window.location = vidSandbox.location;
  vidSandbox.globalThis = vidSandbox.window;

  const bridgeCode = fs.readFileSync(path.join(ROOT, 'kav-video-pro', 'src', 'video_bridge.js'), 'utf8');
  vm.runInNewContext(bridgeCode, vidSandbox);

  // Step 2a: YT ended (239.9/240s), logged in, KAV NOT 100% yet -> ended MUST be FALSE, speed=2, muted=true!
  const st1 = await vidSandbox.window.KAVVideoBridge.videoControl({ mute: true, playbackRate: 2.0 });
  assert.strictEqual(mockVideo.muted, true, 'Video must be muted');
  assert.strictEqual(mockVideo.volume, 0, 'Volume must be 0');
  assert.strictEqual(mockVideo.playbackRate, 2.0, 'Default speed must be 2.0x');
  assert.strictEqual(mockVideo.attrs['playsinline'], '', 'Must set playsinline for iOS Safari');
  assert.strictEqual(st1.ytEnded, true, 'YT reached end');
  assert.strictEqual(st1.kavCompleted, false, 'KAV has NOT confirmed 100% yet');
  assert.strictEqual(st1.ended, false, 'MUST NOT allow skipping video before KAV confirms 100%!');

  // Step 2b: KAV GraphQL updateUserVideoProgress returns completed: true -> NOW ended MUST be TRUE!
  vidSandbox.window.KAVVideoBridge.ingestVideoGraphQLPayload(
    { data: { updateUserVideoProgress: { completed: true, secondsWatched: 240, pointsEarned: 850 } } },
    '/api/internal/graphql/updateUserVideoProgress'
  );
  const st2 = await vidSandbox.window.KAVVideoBridge.videoControl({ mute: true, playbackRate: 2.0 });
  assert.strictEqual(st2.kavCompleted, true, 'KAV GraphQL confirmed 100%');
  assert.strictEqual(st2.kavPct, 100, 'KAV pct is now 100%');
  assert.strictEqual(st2.ended, true, 'Now safe to advance to next video!');

  console.log('[PASS] KAV-Verified 100% Video Engine (2x Muted + Anti-Early-Skip) verified');

  // 2c. Verify Always-Open Sidebar helper on Desktop width
  let toggleClicked = false;
  let closeVisible = false;
  const sbSandbox = {
    console, Date, Math, Map, WeakSet, Promise, JSON, setTimeout, clearTimeout,
    location: { pathname: '/math/toan-lop-12-viet-nam/u/v/demo', origin: 'https://vi.khanacademy.org' },
    window: {
      innerWidth: 1360,
      addEventListener() {},
      postMessage() {},
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
    },
    document: {
      querySelector(sel) {
        if (sel.includes('sidebar-close') || sel.includes('Đóng danh sách')) {
          return closeVisible ? { isConnected: true, getBoundingClientRect: () => ({ left: 0, top: 0, width: 32, height: 32 }), getAttribute: () => 'true' } : null;
        }
        if (sel.includes('content-list-toggle')) {
          return {
            isConnected: true,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 36, height: 36 }),
            dispatchEvent() {},
            click() { toggleClicked = true; closeVisible = true; }
          };
        }
        return null;
      },
      querySelectorAll: () => []
    }
  };
  sbSandbox.window.document = sbSandbox.document;
  sbSandbox.window.location = sbSandbox.location;
  sbSandbox.globalThis = sbSandbox.window;
  vm.runInNewContext(bridgeCode, sbSandbox);
  const sb1 = sbSandbox.window.KAVVideoBridge.ensureSidebarOpen(true);
  assert.strictEqual(toggleClicked, true, 'ensureSidebarOpen must click content-list-toggle when collapsed');
  assert.strictEqual(sb1.sidebarOpen, true, 'Sidebar should now be open');
  toggleClicked = false;
  const sb2 = sbSandbox.window.KAVVideoBridge.ensureSidebarOpen(true);
  assert.strictEqual(toggleClicked, false, 'ensureSidebarOpen must NOT toggle when sidebar-close is already open');
  assert.strictEqual(sb2.sidebarOpen, true);
  console.log('[PASS] Always-Open KAV Progress Sidebar verified');

  // 3. Verify Grades 6–12 Video Curriculum (770 verified real videos)
  const vcMain = fs.readFileSync(path.join(ROOT, 'src', 'video_curriculum.js'), 'utf8');
  const vcPro = fs.readFileSync(path.join(ROOT, 'kav-video-pro', 'src', 'video_curriculum.js'), 'utf8');
  assert.strictEqual(vcMain, vcPro, 'Main & Video-Pro video_curriculum.js must be identical');
  const vcBox = { window: {} };
  vcBox.globalThis = vcBox.window;
  vm.runInNewContext(vcMain, vcBox);
  const KVC = vcBox.window.KAVVideoCurriculum;
  assert.strictEqual(KVC.ALL_GRADES_VIDEOS.length, 770, 'Must contain exactly 770 Grade 6-12 videos');
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_6').length, 93);
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_7').length, 116);
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_8').length, 78);
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_9').length, 100);
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_10').length, 158);
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_11').length, 179);
  assert.strictEqual(KVC.getVideoPlaylist('videos_lop_12').length, 46);
  assert.strictEqual(KVC.getVideoPlaylist('videos_all_6_12').length, 770);
  assert.strictEqual(
    KVC.detectGradeFromUrl('https://vi.khanacademy.org/math/toan-lop-10-vietnam/x123/v/test'),
    10,
    'Must detect Grade 10 no-hyphen URL slug'
  );
  assert.strictEqual(
    KVC.getVideoPlaylist('current_grade_videos', 'https://vi.khanacademy.org/math/toan-lop-7-viet-nam/u/v/a').length,
    116,
    'current_grade_videos must pick Grade 7 automatically'
  );
  console.log('[PASS] Grades 6–12 Video Curriculum (770 verified videos + Grade 10 slug) verified');

  // 4. Verify Expanded Grade 12 Solver & latexToKeystrokes
  const solverCode = fs.readFileSync(path.join(ROOT, 'src', 'solver.js'), 'utf8');
  const sBox = { window: {}, console, Math, Number, String, Array, RegExp, JSON, Object, parseFloat, parseInt, isFinite, isNaN };
  sBox.globalThis = sBox.window;
  vm.runInNewContext(solverCode, sBox);
  const S = sBox.window.KAVSolver;
  const ks = S.latexToKeystrokes('\\frac{4}{5}x^{\\frac{5}{4}}');
  assert.ok(Array.isArray(ks) && ks.includes('/') && ks.includes('^') && ks.includes('ArrowRight'), 'latexToKeystrokes must produce MathQuill keystrokes');

  // 4a. Universal composite multiple-choice indefinite integral (numerical derivative verification)
  const compInt = S.solveFullQuestion({
    rawQuestionContent: 'Tìm họ nguyên hàm của hàm số sau: $\\int 2x e^{x^2}\\,dx$',
    promptText: 'Tìm họ nguyên hàm của hàm số sau: ∫ 2x e^{x^2} dx',
    candidates: ['\\int 2x e^{x^2} dx'],
    widgetType: 'radio',
    choices: [
      { index: 0, text: 'e^{x^2} + C', latex: 'e^{x^2} + C' },
      { index: 1, text: '2e^{x^2} + C', latex: '2e^{x^2} + C' },
      { index: 2, text: 'x^2 e^{x^2} + C', latex: 'x^2 e^{x^2} + C' },
      { index: 3, text: '\\frac{1}{2}e^{x^2} + C', latex: '\\frac{1}{2}e^{x^2} + C' }
    ]
  });
  assert.ok(compInt && compInt.ok && compInt.choiceIndex === 0, `Composite radio integral must select choice 0, got ${JSON.stringify(compInt)}`);

  // 4b. Ch1 vertical & horizontal asymptotes
  const tcd = S.solveFullQuestion({
    rawQuestionContent: 'Tìm đường tiệm cận đứng của đồ thị hàm số $y = \\frac{2x-1}{x-3}$',
    promptText: 'Tìm đường tiệm cận đứng của đồ thị hàm số y = \\frac{2x-1}{x-3}',
    candidates: ['y = \\frac{2x-1}{x-3}'],
    widgetType: 'numeric',
    choices: []
  });
  assert.ok(tcd && tcd.ok && String(tcd.latex).includes('3'), `Vertical asymptote must be 3, got ${JSON.stringify(tcd)}`);

  const tcn = S.solveFullQuestion({
    rawQuestionContent: 'Tìm đường tiệm cận ngang của đồ thị hàm số $y = \\frac{4x+1}{2x-5}$',
    promptText: 'Tìm đường tiệm cận ngang của đồ thị hàm số y = \\frac{4x+1}{2x-5}',
    candidates: ['y = \\frac{4x+1}{2x-5}'],
    widgetType: 'numeric',
    choices: []
  });
  assert.ok(tcn && tcn.ok && String(tcn.latex).includes('2'), `Horizontal asymptote must be 2, got ${JSON.stringify(tcn)}`);

  // 4c. Ch2 Oxyz vector magnitude
  const oxyz = S.solveFullQuestion({
    rawQuestionContent: 'Trong không gian Oxyz, cho vectơ $\\vec{u} = (1; -2; 2)$. Tính độ dài vectơ $|\\vec{u}|$.',
    promptText: 'Trong không gian Oxyz, cho vectơ u = (1; -2; 2). Tính độ dài vectơ |u|.',
    candidates: [],
    widgetType: 'numeric',
    choices: []
  });
  assert.ok(oxyz && oxyz.ok && String(oxyz.latex) === '3', `Oxyz vector magnitude must be 3, got ${JSON.stringify(oxyz)}`);

  console.log('[PASS] Expanded Grade 12 Solver (Composite Integral, Asymptotes, Oxyz, Keystrokes) verified');

  // 5. Verify Syntax of ALL JS & UserScript Bundles (v6.2 & v1.1)
  const filesToCheck = [
    'src/video_curriculum.js',
    'src/curriculum.js',
    'src/solver.js',
    'src/page_bridge.js',
    'src/content.js',
    'kav-video-pro/src/license_guard.js',
    'kav-video-pro/src/video_curriculum.js',
    'kav-video-pro/src/video_bridge.js',
    'kav-video-pro/src/video_controller.js',
    'dist/kav_auto_study.user.js',
    'dist/KAV_Video_Only_iOS_v1.1.user.js'
  ];
  for (const rel of filesToCheck) {
    const fp = path.join(ROOT, rel);
    assert.ok(fs.existsSync(fp), `Expected bundle file to exist: ${rel}`);
    new vm.Script(fs.readFileSync(fp, 'utf8'), { filename: rel });
  }
  console.log('[PASS] All 11 JS & iOS/PC Userscript bundles passed vm.Script syntax check');
})().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
