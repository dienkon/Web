const TARGET_EXERCISE_URL =
  'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration';
const COURSE_HOME_URL = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam';
const PROGRESS_STORE_KEY = 'kavCourseProgress_v7';
const ANALYTICS_STORE_KEY = 'kavAnalytics_v7';
const FAILED_NOTES_STORE_KEY = 'kavFailedNotes_v7';

const ui = {
  hdrKavPct: document.getElementById('hdr-kav-pct'),
  pill: document.getElementById('state-pill'),
  clock: document.getElementById('elapsed-clock'),
  liveStatus: document.getElementById('live-status'),
  pillNoHint: document.getElementById('pill-nohint'),
  pillAi: document.getElementById('pill-ai'),
  solved: document.getElementById('st-solved'),
  articles: document.getElementById('st-articles'),
  videos: document.getElementById('st-videos'),
  loops: document.getElementById('st-loops'),
  scope: document.getElementById('scope-select'),
  loopsPerEx: document.getElementById('loops-per-ex'),
  mode: document.getElementById('mode-select'),
  minSec: document.getElementById('min-sec'),
  maxSec: document.getElementById('max-sec'),
  limitMin: document.getElementById('limit-min'),
  toggleBtn: document.getElementById('toggle-btn'),
  instantBtn: document.getElementById('instant-btn'),
  hopBtn: document.getElementById('hop-btn'),
  resetBtn: document.getElementById('reset-btn'),
  openTargetBtn: document.getElementById('open-target-btn'),
  openCourseBtn: document.getElementById('open-course-btn'),
  presets: Array.from(document.querySelectorAll('.preset-btn')),
  // Stats tab
  statsAccount: document.getElementById('stats-account'),
  statsOverallPct: document.getElementById('stats-overall-pct'),
  statsOverallSub: document.getElementById('stats-overall-sub'),
  statsOverallBar: document.getElementById('stats-overall-bar'),
  statsKindE: document.getElementById('stats-kind-e'),
  statsKindQt: document.getElementById('stats-kind-qt'),
  statsKindA: document.getElementById('stats-kind-a'),
  statsKindV: document.getElementById('stats-kind-v'),
  statsChapters: document.getElementById('stats-chapters'),
  statsAcc: document.getElementById('stats-acc'),
  statsGemini: document.getElementById('stats-gemini'),
  statsStreak: document.getElementById('stats-streak'),
  statsTodayTime: document.getElementById('stats-today-time'),
  statsTotalTime: document.getElementById('stats-total-time'),
  popupScanBtn: document.getElementById('popup-scan-btn'),
  popupNotesSummary: document.getElementById('popup-notes-summary'),
  popupNotesPreview: document.getElementById('popup-notes-preview'),
  popupExportNotesBtn: document.getElementById('popup-export-notes-btn'),
  // AI & Settings tab
  geminiKey: document.getElementById('gemini-key'),
  geminiEye: document.getElementById('gemini-eye'),
  geminiModel: document.getElementById('gemini-model'),
  geminiCustomWrap: document.getElementById('gemini-custom-wrap'),
  geminiCustomModel: document.getElementById('gemini-custom-model'),
  geminiMode: document.getElementById('gemini-mode'),
  geminiThinking: document.getElementById('gemini-thinking'),
  geminiTestBtn: document.getElementById('gemini-test-btn'),
  geminiSaveBtn: document.getElementById('gemini-save-btn'),
  aiStatus: document.getElementById('ai-status'),
  chkNeverHints: document.getElementById('chk-never-hints'),
  chkAutoHint5: document.getElementById('chk-auto-hint-5'),
  maxWrong5: document.getElementById('max-wrong-5'),
  chkAutoLearn5: document.getElementById('chk-auto-learn-5'),
  chkSkipMastered: document.getElementById('chk-skip-mastered'),
  chkReq100: document.getElementById('chk-req-100'),
  chkDesktopSb: document.getElementById('chk-desktop-sb'),
  chkKeepAwake: document.getElementById('chk-keep-awake'),
  // Firestore License Bar
  licBar: document.getElementById('lic-bar'),
  licDeviceId: document.getElementById('lic-device-id'),
  licStatusPill: document.getElementById('lic-status-pill'),
  licGateControls: document.getElementById('lic-gate-controls'),
  licActiveControls: document.getElementById('lic-active-controls'),
  licKeyInput: document.getElementById('lic-key-input'),
  licActivateBtn: document.getElementById('lic-activate-btn'),
  licBuyBtn: document.getElementById('lic-buy-btn'),
  licBuyMoreBtn: document.getElementById('lic-buy-more-btn'),
  licResetLocalBtn: document.getElementById('lic-reset-local-btn'),
  licMsg: document.getElementById('lic-msg'),
  licActiveInfo: document.getElementById('lic-active-info'),
  // Account Auto-Login / Switch
  accBadge: document.getElementById('popup-acc-badge'),
  accUser: document.getElementById('acc-user'),
  accPass: document.getElementById('acc-pass'),
  accPassEye: document.getElementById('acc-pass-eye'),
  chkAutoLogin: document.getElementById('chk-auto-login'),
  accLoginBtn: document.getElementById('acc-login-btn'),
  accSwitchBtn: document.getElementById('acc-switch-btn'),
  // Parallel Multi-Thread Tab
  tabParallelBtn: document.getElementById('tab-parallel-btn'),
  popParBadge: document.getElementById('pop-par-badge'),
  popParMode: document.getElementById('pop-par-mode'),
  popParLayout: document.getElementById('pop-par-layout'),
  popParExN: document.getElementById('pop-par-ex-n'),
  popParVidN: document.getElementById('pop-par-vid-n'),
  popParExScope: document.getElementById('pop-par-ex-scope'),
  popParVidScope: document.getElementById('pop-par-vid-scope'),
  popParAutoFocus: document.getElementById('pop-par-autofocus'),
  popParRotateSec: document.getElementById('pop-par-rotate-sec'),
  popParStartBtn: document.getElementById('pop-par-start-btn'),
  popParRetileBtn: document.getElementById('pop-par-retile-btn'),
  popParStopBtn: document.getElementById('pop-par-stop-btn'),
  popParCloseBtn: document.getElementById('pop-par-close-btn'),
  popParStatus: document.getElementById('pop-par-status'),
  popParProgress: document.getElementById('pop-par-progress'),
  popParWorkers: document.getElementById('pop-par-workers'),
  // HUD Size controls
  popSizeLbl: document.getElementById('pop-size-lbl'),
  popSizePresets: document.getElementById('pop-size-presets'),
  popWidthSlider: document.getElementById('pop-width-slider')
};

let currentState = null;
let currentLicense = { activated: false, deviceId: '', maskedKey: '', ownerName: '', reason: '' };
let storedProgress = { items: {}, mastery: { pct: null }, accountKey: '', accountLabel: '' };
let storedAnalytics = { daily: {}, recent: [], totalStudySec: 0 };
let storedNotes = [];
let activeAccountLabel = '';

function parseNonNegSec(val, fallback) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function todayKey() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function computeElapsed(st) {
  if (!st) return 0;
  let total = st.accumulatedMs || 0;
  if (st.isRunning && st.sessionStartedAt) {
    total += Math.max(0, Date.now() - st.sessionStartedAt);
  }
  return total;
}

function getEffectiveModel(st) {
  if (st?.geminiModel === '__custom__' && st?.geminiCustomModel?.trim()) {
    return st.geminiCustomModel.trim();
  }
  return st?.geminiModel || 'gemini-3.5-flash-lite';
}

function populateGeminiModels(extra = []) {
  const curated = window.KAVGeminiSolver?.ALLOWED_MODELS || [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Mặc định • Nhanh & Rẻ)' },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
    { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }
  ];
  const seen = new Set();
  const opts = [];
  for (const m of curated) {
    seen.add(m.id);
    opts.push(`<option value="${escapeHtml(m.id)}">${escapeHtml(m.label || m.id)}</option>`);
  }
  for (const rm of extra) {
    if (!rm?.id || seen.has(rm.id)) continue;
    seen.add(rm.id);
    opts.push(`<option value="${escapeHtml(rm.id)}">☁️ ${escapeHtml(rm.id)}</option>`);
  }
  opts.push(`<option value="__custom__">✏️ Tự nhập mã model khác...</option>`);
  ui.geminiModel.innerHTML = opts.join('');
}

function computeLocalSummary() {
  const items = window.KAVCurriculum?.ALL_COURSE_ITEMS || [];
  const pMap = storedProgress?.items || {};
  const byKind = { e: { d: 0, t: 0 }, qt: { d: 0, t: 0 }, a: { d: 0, t: 0 }, v: { d: 0, t: 0 } };
  const rawChMeta = window.KAVCurriculum?.CHAPTER_META;
  const chMeta = {
    1: 'Chương 1: Ứng dụng đạo hàm',
    2: 'Chương 2: Vec-tơ & Oxyz',
    3: 'Chương 3: Nguyên hàm & Tích phân',
    4: 'Chương 4: Xác suất có điều kiện'
  };
  if (Array.isArray(rawChMeta)) {
    for (const m of rawChMeta) {
      if (m && typeof m.chapter === 'number' && m.title) chMeta[m.chapter] = m.title;
    }
  } else if (rawChMeta && typeof rawChMeta === 'object') {
    Object.assign(chMeta, rawChMeta);
  }
  const chs = { 1: { d: 0, t: 0 }, 2: { d: 0, t: 0 }, 3: { d: 0, t: 0 }, 4: { d: 0, t: 0 } };
  let doneAll = 0;

  for (const it of items) {
    const rec = pMap[it.slug];
    const done = Boolean(rec && (rec.completed || (rec.pct || 0) >= 100));
    if (done) doneAll++;
    const kb = it.kind === 'quiz' || it.kind === 'test' ? 'qt' : it.kind;
    if (byKind[kb]) {
      byKind[kb].t++;
      if (done) byKind[kb].d++;
    }
    if (chs[it.chapter]) {
      chs[it.chapter].t++;
      if (done) chs[it.chapter].d++;
    }
  }

  const itemPct = items.length > 0 ? Math.round((doneAll / items.length) * 100) : 0;
  const offPct = typeof storedProgress?.mastery?.pct === 'number' ? storedProgress.mastery.pct : null;
  return {
    total: items.length,
    doneAll,
    displayPct: offPct !== null ? offPct : itemPct,
    offPct,
    byKind,
    chs,
    chMeta
  };
}

function renderAnalyticsPanel(st) {
  const sum = computeLocalSummary();
  ui.hdrKavPct.textContent = `KAV ${sum.displayPct}%`;
  if (ui.statsAccount) {
    const lbl = activeAccountLabel || storedProgress?.accountLabel || 'Chưa nhận diện (Mở tab KAV để đồng bộ)';
    ui.statsAccount.textContent = `👤 Tài khoản: ${lbl}`;
  }
  ui.statsOverallPct.textContent = `${sum.displayPct}%`;
  ui.statsOverallBar.style.width = `${sum.displayPct}%`;
  const offTxt = sum.offPct !== null ? `KAV Tinh thông: ${sum.offPct}% • ` : '';
  ui.statsOverallSub.textContent = `${offTxt}Hoàn thành ${sum.doneAll}/${sum.total} mục Toán 12`;

  ui.statsKindE.textContent = `${sum.byKind.e.d}/${sum.byKind.e.t}`;
  ui.statsKindQt.textContent = `${sum.byKind.qt.d}/${sum.byKind.qt.t}`;
  ui.statsKindA.textContent = `${sum.byKind.a.d}/${sum.byKind.a.t}`;
  ui.statsKindV.textContent = `${sum.byKind.v.d}/${sum.byKind.v.t}`;

  ui.statsChapters.innerHTML = [1, 2, 3, 4]
    .map((ch) => {
      const c = sum.chs[ch];
      const pct = c.t > 0 ? Math.round((c.d / c.t) * 100) : 0;
      return (
        `<div class="ch-row">` +
        `<div class="ch-row-top"><span>${escapeHtml(sum.chMeta[ch])}</span><strong>${c.d}/${c.t} (${pct}%)</strong></div>` +
        `<div class="progress-track"><div class="progress-bar" style="width:${pct}%"></div></div>` +
        `</div>`
      );
    })
    .join('');

  const solved = Number(st?.stats?.solved) || 0;
  const firstTry = Number(st?.stats?.firstTrySolved) || 0;
  const acc = solved > 0 ? Math.round((firstTry / solved) * 100) : 100;
  ui.statsAcc.textContent = `${acc}%`;
  ui.statsGemini.textContent = String(st?.stats?.geminiSolved || 0);
  ui.statsStreak.textContent = `${st?.stats?.bestStreak || 0}🔥`;

  const tRec = storedAnalytics?.daily?.[todayKey()] || {};
  ui.statsTodayTime.textContent = formatDuration((tRec.studySec || 0) * 1000);
  const totalSec = (Number(storedAnalytics?.totalStudySec) || 0) + Math.floor(computeElapsed(st) / 1000);
  ui.statsTotalTime.textContent = formatDuration(totalSec * 1000);

  if (ui.popupNotesSummary) {
    const totalNotes = storedNotes.length;
    const todoNotes = storedNotes.filter((n) => n.status !== 'reviewed').length;
    ui.popupNotesSummary.textContent = `📝 Sổ tay Câu sai: 🔴 ${todoNotes} cần ôn / ${totalNotes} tổng`;
    if (ui.popupNotesPreview) {
      if (totalNotes === 0) {
        ui.popupNotesPreview.textContent =
          'Chưa có câu sai nào. Nếu 1 câu sai quá 5 lần, tool sẽ tự mở Gợi ý, lưu cách làm vào Tab 📝 Note & Bỏ qua.';
      } else {
        const top = storedNotes.slice(0, 3);
        ui.popupNotesPreview.innerHTML = top
          .map(
            (n) =>
              `<div style="margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">` +
              `${n.status === 'reviewed' ? '✅' : '🔴'} <b>${escapeHtml(n.exerciseTitle)}</b>` +
              `${n.learnedAnswer ? ` → <span style="color:#6ee7b7">${escapeHtml(n.learnedAnswer)}</span>` : ''}` +
              `</div>`
          )
          .join('');
      }
    }
  }
}

function renderState(st, liveStatusText) {
  if (!st) return;
  currentState = st;

  const running = Boolean(st.isRunning);
  ui.pill.textContent = running ? 'ĐANG CHẠY' : 'TẠM DỪNG';
  ui.pill.classList.toggle('running', running);

  ui.clock.textContent = formatDuration(computeElapsed(st));
  if (liveStatusText) ui.liveStatus.textContent = liveStatusText;

  const noHint = st.neverUseHints !== false;
  const maxF = Math.max(2, Math.min(10, Number(st.maxWrongBeforeHintSkip) || 5));
  ui.pillNoHint.textContent = noHint
    ? st.autoHintSkipAfter5Fails === true
      ? `🛡️ 0 Gợi ý (${maxF}→Note)`
      : '🛡️ 100% 0 Gợi ý'
    : '⚠️ Cho phép Gợi ý';
  ui.pillNoHint.className = `mini-pill ${noHint ? 'ok' : 'warn'}`;

  const hasKey = Boolean(String(st.geminiApiKey || '').trim()) && st.geminiMode !== 'off';
  ui.pillAi.textContent = hasKey ? `🤖 ${getEffectiveModel(st)}` : '🤖 Cục bộ 100%';
  ui.pillAi.className = `mini-pill ${hasKey ? 'ai' : ''}`;

  ui.solved.textContent = String(st.stats?.solved || 0);
  ui.articles.textContent = String(st.stats?.articlesRead || 0);
  ui.videos.textContent = String(st.stats?.videosWatched || 0);
  ui.loops.textContent = String(st.stats?.loops || 0);

  ui.toggleBtn.textContent = running ? '⏸ Tạm dừng' : '▶ Bắt đầu';
  ui.toggleBtn.classList.toggle('stop', running);

  renderAnalyticsPanel(st);
}

function syncPresetHighlight(mn, mx) {
  ui.presets.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.min) === mn && Number(btn.dataset.max) === mx);
  });
}

function renderLicenseBar(lic) {
  if (!lic) return;
  currentLicense = { ...currentLicense, ...lic };
  if (ui.licDeviceId) ui.licDeviceId.textContent = currentLicense.deviceId || 'Đang tạo...';
  const ok = Boolean(currentLicense.activated);
  if (ui.licBar) ui.licBar.classList.toggle('locked', !ok);
  if (ui.licStatusPill) {
    const modeTag = currentLicense.keyMode === 'static_device' ? 'Tĩnh 0-Read' : '1-Read';
    ui.licStatusPill.textContent = ok ? `✅ VIP • ${modeTag}` : '🔒 Chưa kích hoạt';
    ui.licStatusPill.className = `mini-pill ${ok ? 'ok' : 'warn'}`;
  }
  if (ui.licGateControls) ui.licGateControls.style.display = ok ? 'none' : 'flex';
  if (ui.licActiveControls) ui.licActiveControls.style.display = ok ? 'flex' : 'none';
  if (ui.licActiveInfo) {
    ui.licActiveInfo.textContent = `✅ ${currentLicense.maskedKey || 'Key hợp lệ'} (${currentLicense.ownerName || 'DkTEST'})`;
  }
  if (ui.licMsg && currentLicense.reason && !ok) {
    ui.licMsg.textContent = currentLicense.reason;
    ui.licMsg.style.color = '#fda4af';
  }
}

async function refreshPopupLicense(forceOnline = false) {
  if (!window.KAVLicenseGuard) return;
  try {
    const deviceId = await window.KAVLicenseGuard.getOrCreateDeviceId();
    const res = await window.KAVLicenseGuard.checkSavedLicense({ forceOnline });
    renderLicenseBar({
      activated: Boolean(res?.activated),
      deviceId: res?.deviceId || deviceId,
      maskedKey: res?.maskedKey || '',
      ownerName: res?.ownerName || '',
      reason: res?.reason || ''
    });
  } catch (_) {}
}

function syncControls(st) {
  if (!st) return;
  ui.scope.value = st.playlistScope || 'single_current';
  ui.loopsPerEx.value = String(st.loopsPerExercise ?? 1);
  ui.mode.value = st.mode || 'solve_100_mastery';
  const mn = parseNonNegSec(st.minThinkSec, 5);
  const mx = Math.max(mn, parseNonNegSec(st.maxThinkSec, 15));
  ui.minSec.value = String(mn);
  ui.maxSec.value = String(mx);
  syncPresetHighlight(mn, mx);
  ui.limitMin.value = String(st.targetDurationMin ?? 0);

  if (ui.accUser && document.activeElement !== ui.accUser) ui.accUser.value = st.kavAccountUser || '';
  if (ui.accPass && document.activeElement !== ui.accPass) ui.accPass.value = st.kavAccountPass || '';
  if (ui.chkAutoLogin) ui.chkAutoLogin.checked = Boolean(st.autoLoginEnabled);
  if (ui.accBadge) {
    ui.accBadge.textContent = st.kavAccountUser
      ? `${st.autoLoginEnabled ? '⚡ Auto' : 'Đã lưu'}: ${st.kavAccountUser.slice(0, 14)}`
      : 'Mở nhập ▾';
  }
  const sc = Math.max(0.75, Math.min(1.45, Number(st.uiScale) || 1.0));
  const pw = Math.max(320, Math.min(760, Number(st.panelWidth) || 405));
  if (ui.popSizeLbl) ui.popSizeLbl.textContent = `${Math.round(sc * 100)}% • ${pw}px`;
  if (ui.popWidthSlider && document.activeElement !== ui.popWidthSlider) ui.popWidthSlider.value = String(pw);
  if (ui.popSizePresets) {
    ui.popSizePresets.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('active', Math.abs(Number(b.dataset.scale) - sc) < 0.03);
    });
  }

  ui.chkNeverHints.checked = st.neverUseHints !== false;
  if (ui.chkAutoHint5) ui.chkAutoHint5.checked = st.autoHintSkipAfter5Fails === true;
  if (ui.maxWrong5 && document.activeElement !== ui.maxWrong5) {
    ui.maxWrong5.value = String(Math.max(2, Math.min(10, Number(st.maxWrongBeforeHintSkip) || 5)));
  }
  if (ui.chkAutoLearn5) ui.chkAutoLearn5.checked = st.autoLearnFromHintAfter5Fails !== false;
  ui.chkSkipMastered.checked = st.skipMasteredItems !== false;
  ui.chkReq100.checked = st.require100Percent !== false;
  ui.chkDesktopSb.checked = st.forceDesktopMode !== false;
  ui.chkKeepAwake.checked = st.keepAwake !== false;

  if (document.activeElement !== ui.geminiKey) ui.geminiKey.value = st.geminiApiKey || '';
  const mVal = st.geminiModel || 'gemini-3.5-flash-lite';
  if (Array.from(ui.geminiModel.options).some((o) => o.value === mVal)) {
    ui.geminiModel.value = mVal;
  }
  if (document.activeElement !== ui.geminiCustomModel) ui.geminiCustomModel.value = st.geminiCustomModel || '';
  ui.geminiCustomWrap.style.display = mVal === '__custom__' ? 'flex' : 'none';
  ui.geminiMode.value = st.geminiMode || 'fallback';
  ui.geminiThinking.value = st.geminiThinkingLevel || 'low';
}

function updateStoredConfig(patch) {
  chrome.storage.local.get(['kavState'], (res) => {
    const prev = res?.kavState || {};
    const next = { ...prev, ...patch };
    chrome.storage.local.set({ kavState: next }, () => {
      renderState(next);
    });
  });
}

async function queryActiveKhanTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs?.[0];
  if (tab?.id && tab.url && tab.url.includes('khanacademy.org')) return tab;
  return null;
}

async function pollLiveStatus() {
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      const resp = await chrome.tabs.sendMessage(tab.id, { type: 'KAV_GET_LIVE_STATUS' });
      if (resp && resp.state) {
        if (resp.account?.label) activeAccountLabel = resp.account.label;
        if (resp.account?.key && resp.account.key !== storedProgress?.accountKey) {
          chrome.storage.local.get([PROGRESS_STORE_KEY], (r) => {
            if (r?.[PROGRESS_STORE_KEY]) {
              storedProgress = r[PROGRESS_STORE_KEY];
              renderAnalyticsPanel(resp.state);
            }
          });
        }
        if (resp.analytics) storedAnalytics = resp.analytics;
        if (resp.courseMastery) storedProgress.mastery = resp.courseMastery;
        if (Array.isArray(resp.failedNotes)) storedNotes = resp.failedNotes;
        if (resp.license) renderLicenseBar(resp.license);
        renderState(resp.state, resp.currentStatus);
        return;
      }
    } catch (_) {
      ui.liveStatus.textContent = 'Hãy tải lại (F5) tab Khan Academy để kích hoạt KAV Pro v7.5.';
    }
  }

  chrome.storage.local.get(['kavState', PROGRESS_STORE_KEY, ANALYTICS_STORE_KEY, FAILED_NOTES_STORE_KEY], (res) => {
    if (res?.[PROGRESS_STORE_KEY]) storedProgress = res[PROGRESS_STORE_KEY];
    if (res?.[ANALYTICS_STORE_KEY]) storedAnalytics = res[ANALYTICS_STORE_KEY];
    if (Array.isArray(res?.[FAILED_NOTES_STORE_KEY])) storedNotes = res[FAILED_NOTES_STORE_KEY];
    if (res?.kavState) renderState(res.kavState);
  });
}

// Tabs switching
document.getElementById('popup-tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  const tabName = btn.dataset.tab;
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${tabName}`));
});

populateGeminiModels();

chrome.storage.local.get(['kavState', PROGRESS_STORE_KEY, ANALYTICS_STORE_KEY, FAILED_NOTES_STORE_KEY], (res) => {
  if (res?.[PROGRESS_STORE_KEY]) storedProgress = res[PROGRESS_STORE_KEY];
  if (res?.[ANALYTICS_STORE_KEY]) storedAnalytics = res[ANALYTICS_STORE_KEY];
  if (Array.isArray(res?.[FAILED_NOTES_STORE_KEY])) storedNotes = res[FAILED_NOTES_STORE_KEY];
  if (res?.kavState) {
    syncControls(res.kavState);
    renderState(res.kavState);
  } else {
    renderAnalyticsPanel({});
  }
  pollLiveStatus();
  refreshPopupLicense(false);
  pollParallelPopupStatus();
});

setInterval(() => {
  pollLiveStatus();
  pollParallelPopupStatus();
}, 1200);

// License Gate Handlers (Static 0-Read & 1-Read linked to DkTEST)
const openDkTestBuyKey = () => {
  const url = window.KAVLicenseGuard?.getBuyKeyUrl
    ? window.KAVLicenseGuard.getBuyKeyUrl(currentLicense.deviceId || '')
    : 'https://dk-test-v3.vercel.app/student/kav-keys';
  chrome.tabs.create({ url });
};

// HUD Size Controls (syncs live to in-page HUD)
ui.popSizePresets?.addEventListener('click', (e) => {
  const btn = e.target.closest('.preset-btn');
  if (!btn || !btn.dataset.scale) return;
  const sc = Math.max(0.75, Math.min(1.45, Number(btn.dataset.scale) || 1.0));
  const pw = parseInt(ui.popWidthSlider?.value || '405', 10) || 405;
  if (ui.popSizeLbl) ui.popSizeLbl.textContent = `${Math.round(sc * 100)}% • ${pw}px`;
  ui.popSizePresets.querySelectorAll('.preset-btn').forEach((b) => {
    b.classList.toggle('active', Math.abs(Number(b.dataset.scale) - sc) < 0.03);
  });
  updateStoredConfig({ uiScale: sc });
});
ui.popWidthSlider?.addEventListener('input', () => {
  const pw = Math.max(320, Math.min(760, parseInt(ui.popWidthSlider.value, 10) || 405));
  const sc = Math.max(0.75, Math.min(1.45, Number(currentState?.uiScale) || 1.0));
  if (ui.popSizeLbl) ui.popSizeLbl.textContent = `${Math.round(sc * 100)}% • ${pw}px`;
  updateStoredConfig({ panelWidth: pw, expanded: pw >= 600 });
});

// Parallel Multi-Tab & Auto Split-Screen Orchestrator UI
function getPopupScreenBounds() {
  const s = window.screen || {};
  const width = Math.max(800, Math.round(Number(s.availWidth || s.width) || 1920));
  const height = Math.max(540, Math.round(Number(s.availHeight || s.height) || 1032));
  const left = Math.round(Number(s.availLeft) || 0);
  const top = Math.round(Number(s.availTop) || 0);
  return { left, top, width, height };
}

function updatePopupParallelStartLabel() {
  const m = ui.popParMode?.value || 'parallel_videos';
  const lay = ui.popParLayout?.value || 'auto_grid';
  const exN = m === 'parallel_videos' ? 0 : Math.max(1, Math.min(6, parseInt(ui.popParExN?.value, 10) || 2));
  const vidN = m === 'parallel_exercises' ? 0 : Math.max(1, Math.min(6, parseInt(ui.popParVidN?.value, 10) || 2));
  if (ui.popParExN) ui.popParExN.disabled = m === 'parallel_videos';
  if (ui.popParVidN) ui.popParVidN.disabled = m === 'parallel_exercises';
  const total = exN + vidN;
  if (ui.popParStartBtn) {
    if (lay === 'tabs_only') {
      ui.popParStartBtn.textContent = `🚀 Mở ${total} tab Song Song`;
    } else if (total === 2) {
      ui.popParStartBtn.textContent = '🪟 Chia đôi 2 cửa sổ & Chạy';
    } else if (total === 4 && lay === 'auto_grid') {
      ui.popParStartBtn.textContent = '🪟 Chia 4 ô (2×2) & Chạy';
    } else {
      ui.popParStartBtn.textContent = `🪟 Chia ${total} cửa sổ & Chạy`;
    }
  }
}
ui.popParMode?.addEventListener('change', updatePopupParallelStartLabel);
ui.popParLayout?.addEventListener('change', updatePopupParallelStartLabel);
ui.popParExN?.addEventListener('input', updatePopupParallelStartLabel);
ui.popParVidN?.addEventListener('input', updatePopupParallelStartLabel);
updatePopupParallelStartLabel();

function buildPopupParallelQueues(exScope, vidScope) {
  const exList = window.KAVCurriculum?.getPlaylistForScope(exScope || 'mastery_full_toan12', COURSE_HOME_URL) || [];
  const exerciseQueue = exList
    .filter((it) => it && it.slug && it.url && it.kind !== 'v')
    .map((it) => ({ slug: it.slug, url: it.url, title: it.title, kind: it.kind || 'e' }));

  let videoQueue = [];
  if (vidScope === 'videos_toan12' || vidScope === 'videos_lop_12') {
    videoQueue = (window.KAVCurriculum?.TOAN_12_VIDEOS || []).map((it) => ({
      slug: it.slug,
      url: it.url,
      title: it.title,
      kind: 'v'
    }));
  } else if (window.KAVVideoCurriculum?.getVideoPlaylist) {
    videoQueue = (window.KAVVideoCurriculum.getVideoPlaylist(vidScope || 'videos_lop_12', COURSE_HOME_URL) || []).map((v) => ({
      slug: v.slug,
      url: v.url,
      title: v.title,
      kind: 'v'
    }));
  }
  return { exerciseQueue, videoQueue };
}

function renderParallelPopupSession(s) {
  if (!ui.popParWorkers) return;
  const workers = Array.isArray(s?.workers) ? s.workers : [];
  const activeCount = workers.filter((w) => w && w.status !== 'finished').length;
  const hasSplit = workers.some((w) => w && w.isSplitWindow && w.status !== 'finished');
  if (ui.tabParallelBtn) {
    ui.tabParallelBtn.textContent = s?.active && activeCount > 0 ? `⚡ Song(${activeCount})` : '⚡ Song song';
  }
  if (ui.popParBadge) {
    ui.popParBadge.textContent = s?.active
      ? hasSplit
        ? `🪟 Chia ${activeCount} cửa sổ`
        : `Chạy ${activeCount} tab`
      : 'Chưa chạy';
    ui.popParBadge.className = `mini-pill ${s?.active ? 'ok' : 'ai'}`;
  }
  if (ui.popParProgress) {
    ui.popParProgress.textContent = s ? `${s.completedCount || 0}/${s.totalInitial || 0} xong` : '0/0 xong';
  }
  if (workers.length === 0) {
    ui.popParWorkers.innerHTML = '<div class="sub-line" style="text-align:center; padding:6px;">Chưa có luồng nào đang chạy.</div>';
    return;
  }
  ui.popParWorkers.innerHTML = workers
    .map((w) => {
      const icon = w.role === 'video' ? '🎬' : '🧮';
      const splitBadge = w.isSplitWindow ? ' 🪟' : '';
      const foc = w.isFocused ? ' 👁' : '';
      return (
        `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:8px;background:#070b14;border:1px solid ${w.isFocused ? 'rgba(16,185,129,0.6)' : 'rgba(148,163,184,0.2)'};font-size:10.5px;">` +
        `<div style="min-width:0;flex:1;">` +
        `<div style="font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#${w.slot} ${icon}${splitBadge}${foc} ${escapeHtml(w.title || w.slug)}</div>` +
        `<div class="sub-line" style="font-size:9.5px;">${escapeHtml(w.status || '')} • ${w.pct || 0}%</div>` +
        `</div>` +
        `<button type="button" class="mini-action-btn" data-pop-focus-tab="${w.tabId}">Xem</button>` +
        `</div>`
      );
    })
    .join('');
}

function pollParallelPopupStatus() {
  chrome.runtime.sendMessage({ type: 'KAV_PARALLEL_STATUS' }, (resp) => {
    if (chrome.runtime.lastError) return;
    if (resp && resp.ok && resp.session) renderParallelPopupSession(resp.session);
  });
}

ui.popParStartBtn?.addEventListener('click', () => {
  if (window.KAVLicenseGuard && !currentLicense.activated) {
    if (ui.popParStatus) {
      ui.popParStatus.className = 'ai-status err';
      ui.popParStatus.textContent = '🔒 Vui lòng kích hoạt Key (15.000đ tại DkTEST) trước khi chạy Song Song!';
    }
    return;
  }
  const { exerciseQueue, videoQueue } = buildPopupParallelQueues(ui.popParExScope?.value, ui.popParVidScope?.value);
  const windowLayout = ui.popParLayout?.value || 'auto_grid';
  if (ui.popParStatus) {
    ui.popParStatus.className = 'ai-status';
    ui.popParStatus.textContent =
      windowLayout === 'tabs_only'
        ? '⏳ Đang mở các tab luồng song song...'
        : '⏳ Đang tự động mở & chia màn hình các cửa sổ song song...';
  }
  chrome.runtime.sendMessage(
    {
      type: 'KAV_PARALLEL_START',
      config: {
        mode: ui.popParMode?.value || 'parallel_videos',
        windowLayout,
        screenBounds: getPopupScreenBounds(),
        exerciseThreads: Math.max(1, Math.min(6, parseInt(ui.popParExN?.value, 10) || 2)),
        videoThreads: Math.max(1, Math.min(6, parseInt(ui.popParVidN?.value, 10) || 2)),
        autoFocusVideos: ui.popParAutoFocus ? ui.popParAutoFocus.checked : true,
        videoFocusRotateSec: Math.max(4, Math.min(25, parseInt(ui.popParRotateSec?.value, 10) || 8)),
        skipMastered: currentState?.skipMasteredItems !== false,
        exerciseQueue,
        videoQueue
      }
    },
    (res) => {
      if (res && res.ok) {
        if (ui.popParStatus) {
          ui.popParStatus.className = 'ai-status ok';
          ui.popParStatus.textContent = res.splitWindows
            ? `✅ Đã tự chia màn hình ${res.spawned} cửa sổ song song! Video & Bài tập đang chạy đồng thời trên màn ảnh.`
            : `✅ Đã mở ${res.spawned} tab song song!`;
        }
        if (res.session) renderParallelPopupSession(res.session);
      } else if (ui.popParStatus) {
        ui.popParStatus.className = 'ai-status err';
        ui.popParStatus.textContent = res?.reason || '❌ Không thể khởi chạy chế độ song song.';
      }
    }
  );
});

ui.popParRetileBtn?.addEventListener('click', () => {
  chrome.runtime.sendMessage(
    {
      type: 'KAV_PARALLEL_RETILE',
      screenBounds: getPopupScreenBounds(),
      windowLayout: ui.popParLayout?.value || 'auto_grid'
    },
    (res) => {
      if (res && res.ok) {
        if (res.session) renderParallelPopupSession(res.session);
        if (ui.popParStatus) {
          ui.popParStatus.className = 'ai-status ok';
          ui.popParStatus.textContent = `📐 Đã căn chia lại ${res.tiled} cửa sổ vừa khít màn hình!`;
        }
      } else if (ui.popParStatus) {
        ui.popParStatus.className = 'ai-status err';
        ui.popParStatus.textContent = res?.reason || '⚠️ Chưa có cửa sổ chia màn hình nào đang mở.';
      }
    }
  );
});

ui.popParStopBtn?.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'KAV_PARALLEL_STOP', closeTabs: false }, (res) => {
    if (res?.session) renderParallelPopupSession(res.session);
    if (ui.popParStatus) {
      ui.popParStatus.className = 'ai-status';
      ui.popParStatus.textContent = '⏹ Đã dừng phân phối bài mới cho tất cả luồng.';
    }
  });
});

ui.popParCloseBtn?.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'KAV_PARALLEL_STOP', closeTabs: true }, (res) => {
    if (res?.session) renderParallelPopupSession(res.session);
    if (ui.popParStatus) {
      ui.popParStatus.className = 'ai-status';
      ui.popParStatus.textContent = '🧹 Đã đóng toàn bộ cửa sổ/tab luồng song song.';
    }
  });
});

ui.popParWorkers?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-pop-focus-tab]');
  if (!btn) return;
  const tid = Number(btn.dataset.popFocusTab);
  if (tid > 0) chrome.runtime.sendMessage({ type: 'KAV_PARALLEL_FOCUS_TAB', tabId: tid });
});
ui.licBuyBtn?.addEventListener('click', openDkTestBuyKey);
ui.licBuyMoreBtn?.addEventListener('click', openDkTestBuyKey);

async function activateKeyFromPopup() {
  const raw = (ui.licKeyInput?.value || '').trim();
  if (!raw) {
    if (ui.licMsg) {
      ui.licMsg.textContent = '❌ Nhập mã Key (KAVP-XXXX-XXXX-XXXX) mua tại DkTEST (15.000đ)!';
      ui.licMsg.style.color = '#fda4af';
    }
    return;
  }
  if (ui.licActivateBtn) {
    ui.licActivateBtn.disabled = true;
    ui.licActivateBtn.textContent = '⏳...';
  }
  if (ui.licMsg) {
    ui.licMsg.textContent = '⏳ Đang xác thực Firestore DkTEST & khóa Key cho máy này...';
    ui.licMsg.style.color = '#bae6fd';
  }
  const res = window.KAVLicenseGuard
    ? await window.KAVLicenseGuard.activateWithKey(raw)
    : { ok: false, reason: 'Thiếu KAVLicenseGuard' };
  if (ui.licActivateBtn) {
    ui.licActivateBtn.disabled = false;
    ui.licActivateBtn.textContent = '🔓 Kích hoạt';
  }
  if (res && res.ok) {
    if (ui.licKeyInput) ui.licKeyInput.value = '';
    renderLicenseBar({
      activated: true,
      deviceId: res.deviceId,
      maskedKey: res.maskedKey,
      ownerName: res.ownerName,
      reason: ''
    });
    const tab = await queryActiveKhanTab();
    if (tab) {
      try { await chrome.tabs.sendMessage(tab.id, { type: 'KAV_GET_LICENSE', forceOnline: false }); } catch (_) {}
    }
  } else if (ui.licMsg) {
    ui.licMsg.textContent = res?.reason || '❌ Kích hoạt Key thất bại!';
    ui.licMsg.style.color = '#fda4af';
  }
}
ui.licActivateBtn?.addEventListener('click', activateKeyFromPopup);
ui.licKeyInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') activateKeyFromPopup();
});
ui.licResetLocalBtn?.addEventListener('click', async () => {
  if (window.KAVLicenseGuard?.clearSavedLicense) {
    await window.KAVLicenseGuard.clearSavedLicense();
  }
  await refreshPopupLicense(false);
});

// Account Auto-Login / Auto-Logout & Switch Handlers
function savePopupAccountCreds() {
  const u = (ui.accUser?.value || '').trim();
  const p = ui.accPass?.value || '';
  const autoLoginEnabled = Boolean(ui.chkAutoLogin?.checked);
  if (ui.accBadge) {
    ui.accBadge.textContent = u ? `${autoLoginEnabled ? '⚡ Auto' : 'Đã lưu'}: ${u.slice(0, 14)}` : 'Mở nhập ▾';
  }
  updateStoredConfig({ kavAccountUser: u, kavAccountPass: p, autoLoginEnabled });
}
ui.accUser?.addEventListener('change', savePopupAccountCreds);
ui.accPass?.addEventListener('change', savePopupAccountCreds);
ui.chkAutoLogin?.addEventListener('change', savePopupAccountCreds);
ui.accPassEye?.addEventListener('click', () => {
  if (!ui.accPass) return;
  ui.accPass.type = ui.accPass.type === 'password' ? 'text' : 'password';
});
ui.accLoginBtn?.addEventListener('click', async () => {
  savePopupAccountCreds();
  const u = (ui.accUser?.value || '').trim();
  const p = ui.accPass?.value || '';
  if (!u || !p) {
    ui.liveStatus.textContent = '⚠️ Vui lòng nhập đủ Email/Username và Mật khẩu KAV trước!';
    return;
  }
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'KAV_AUTO_LOGIN', username: u, password: p });
      ui.liveStatus.textContent = `🔑 Đã gửi lệnh tự đăng nhập KAV cho "${u}"!`;
      return;
    } catch (_) {}
  }
  updateStoredConfig({ kavAccountUser: u, kavAccountPass: p, pendingAutoLogin: true, returnUrlAfterLogin: TARGET_EXERCISE_URL });
  await openUrlInKhanTab('https://vi.khanacademy.org/login');
});
ui.accSwitchBtn?.addEventListener('click', async () => {
  savePopupAccountCreds();
  const u = (ui.accUser?.value || '').trim();
  const p = ui.accPass?.value || '';
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'KAV_LOGOUT_SWITCH', username: u, password: p });
      ui.liveStatus.textContent = u
        ? `🚪 Đang đăng xuất & tự đăng nhập sang "${u}"!`
        : '🚪 Đã gửi lệnh đăng xuất KAV!';
      return;
    } catch (_) {}
  }
  updateStoredConfig({
    kavAccountUser: u,
    kavAccountPass: p,
    pendingAutoLogin: Boolean(u && p),
    returnUrlAfterLogin: TARGET_EXERCISE_URL
  });
  await openUrlInKhanTab('https://vi.khanacademy.org/logout');
});

ui.scope.addEventListener('change', () => {
  const val = ui.scope.value;
  const patch = { playlistScope: val, currentExLoops: 0 };
  if (val === 'time_farm_integral') {
    patch.mode = 'time_farm_integral';
    patch.lockedUrl = TARGET_EXERCISE_URL;
  } else if (val === 'articles_toan12') {
    patch.mode = 'article_auto_100';
  } else if (val.startsWith('videos_') || val === 'current_grade_videos') {
    patch.mode = 'video_auto_100';
  } else if (
    ui.mode.value === 'video_auto_100' ||
    ui.mode.value === 'article_auto_100' ||
    ui.mode.value === 'time_farm_integral'
  ) {
    patch.mode = 'solve_100_mastery';
  }
  if (patch.mode) ui.mode.value = patch.mode;
  updateStoredConfig(patch);
});

ui.loopsPerEx.addEventListener('change', () => {
  const v = Math.max(1, Math.min(20, parseInt(ui.loopsPerEx.value, 10) || 1));
  ui.loopsPerEx.value = String(v);
  updateStoredConfig({ loopsPerExercise: v });
});

ui.mode.addEventListener('change', () => {
  const patch = { mode: ui.mode.value };
  if (ui.mode.value === 'time_farm_integral') {
    patch.playlistScope = 'time_farm_integral';
    patch.lockedUrl = TARGET_EXERCISE_URL;
    ui.scope.value = 'time_farm_integral';
  } else if (ui.mode.value === 'article_auto_100' && (ui.scope.value === 'single_current' || ui.scope.value === 'time_farm_integral')) {
    patch.playlistScope = 'articles_toan12';
    ui.scope.value = 'articles_toan12';
  } else if (ui.mode.value === 'video_auto_100' && (ui.scope.value === 'single_current' || ui.scope.value === 'time_farm_integral')) {
    patch.playlistScope = 'current_grade_videos';
    ui.scope.value = 'current_grade_videos';
  } else if (ui.scope.value === 'time_farm_integral') {
    patch.playlistScope = 'single_current';
    ui.scope.value = 'single_current';
  }
  updateStoredConfig(patch);
});

function saveMinMax() {
  const mn = Math.max(0, Math.min(115, parseNonNegSec(ui.minSec.value, 5)));
  const mx = Math.max(mn, Math.min(120, parseNonNegSec(ui.maxSec.value, 15)));
  ui.minSec.value = String(mn);
  ui.maxSec.value = String(mx);
  syncPresetHighlight(mn, mx);
  updateStoredConfig({ minThinkSec: mn, maxThinkSec: mx });
}

ui.minSec.addEventListener('change', saveMinMax);
ui.maxSec.addEventListener('change', saveMinMax);
ui.presets.forEach((btn) => {
  btn.addEventListener('click', () => {
    ui.minSec.value = btn.dataset.min;
    ui.maxSec.value = btn.dataset.max;
    saveMinMax();
  });
});

ui.limitMin.addEventListener('change', () => {
  const val = Math.max(0, parseInt(ui.limitMin.value, 10) || 0);
  ui.limitMin.value = String(val);
  updateStoredConfig({ targetDurationMin: val });
});

// Checkboxes
ui.chkNeverHints.addEventListener('change', () => updateStoredConfig({ neverUseHints: ui.chkNeverHints.checked }));
ui.chkAutoHint5?.addEventListener('change', () =>
  updateStoredConfig({ autoHintSkipAfter5Fails: ui.chkAutoHint5.checked })
);
ui.maxWrong5?.addEventListener('change', () => {
  const v = Math.max(2, Math.min(10, parseInt(ui.maxWrong5.value, 10) || 5));
  ui.maxWrong5.value = String(v);
  updateStoredConfig({ maxWrongBeforeHintSkip: v });
});
ui.chkAutoLearn5?.addEventListener('change', () =>
  updateStoredConfig({ autoLearnFromHintAfter5Fails: ui.chkAutoLearn5.checked })
);
ui.chkSkipMastered.addEventListener('change', () => updateStoredConfig({ skipMasteredItems: ui.chkSkipMastered.checked }));
ui.chkReq100.addEventListener('change', () => updateStoredConfig({ require100Percent: ui.chkReq100.checked }));
ui.chkDesktopSb.addEventListener('change', () =>
  updateStoredConfig({ forceDesktopMode: ui.chkDesktopSb.checked, alwaysOpenSidebar: ui.chkDesktopSb.checked })
);
ui.chkKeepAwake.addEventListener('change', () => updateStoredConfig({ keepAwake: ui.chkKeepAwake.checked }));

ui.popupExportNotesBtn?.addEventListener('click', () => {
  const lines = [
    `# Sổ tay Câu sai & Học lại Toán 12 — KAV Pro (${todayKey()})`,
    `Tổng số ghi chú: ${storedNotes.length}`,
    ''
  ];
  storedNotes.forEach((n, idx) => {
    lines.push(`## ${idx + 1}. ${n.exerciseTitle} ${n.chapter ? `(Chương ${n.chapter})` : ''} — ${n.status === 'reviewed' ? '✅ Đã ôn' : '🔴 Cần làm lại'}`);
    lines.push(`- **Link làm lại:** ${n.url}`);
    lines.push(`- **Đề bài:** ${n.questionText}`);
    if (n.wrongCount > 0) lines.push(`- **Số lần sai:** ${n.wrongCount}`);
    if (n.learnedAnswer) lines.push(`- **Đáp án chuẩn:** \`${n.learnedAnswer}\``);
    if (Array.isArray(n.hintSteps) && n.hintSteps.length) {
      lines.push(`- **Cách làm (Gợi ý KAV):**`);
      n.hintSteps.forEach((st, i) => lines.push(`  ${i + 1}. ${st}`));
    }
    if (n.userNote) lines.push(`- **Ghi chú cá nhân:** ${n.userNote}`);
    lines.push('');
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kav_toan12_notes_${todayKey()}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
});

// Gemini AI inputs
function saveGeminiConfig(showMsg = false) {
  const patch = {
    geminiApiKey: ui.geminiKey.value.trim(),
    geminiModel: ui.geminiModel.value || 'gemini-3.5-flash-lite',
    geminiCustomModel: ui.geminiCustomModel.value.trim(),
    geminiMode: ui.geminiMode.value || 'fallback',
    geminiThinkingLevel: ui.geminiThinking.value || 'low'
  };
  ui.geminiCustomWrap.style.display = patch.geminiModel === '__custom__' ? 'flex' : 'none';
  updateStoredConfig(patch);
  if (showMsg) {
    ui.aiStatus.className = 'ai-status ok';
    ui.aiStatus.textContent = patch.geminiApiKey
      ? `✅ Đã lưu API Key & Model: ${getEffectiveModel(patch)} (${patch.geminiMode})`
      : 'ℹ️ Đã xóa API Key. Chỉ dùng bộ giải Toán 12 cục bộ 100%.';
  }
}

ui.geminiKey.addEventListener('change', () => saveGeminiConfig(true));
ui.geminiModel.addEventListener('change', () => saveGeminiConfig(true));
ui.geminiCustomModel.addEventListener('change', () => saveGeminiConfig(true));
ui.geminiMode.addEventListener('change', () => saveGeminiConfig(true));
ui.geminiThinking.addEventListener('change', () => saveGeminiConfig(true));
ui.geminiSaveBtn.addEventListener('click', () => saveGeminiConfig(true));
ui.geminiEye.addEventListener('click', () => {
  ui.geminiKey.type = ui.geminiKey.type === 'password' ? 'text' : 'password';
});

ui.geminiTestBtn.addEventListener('click', async () => {
  saveGeminiConfig(false);
  const key = ui.geminiKey.value.trim();
  if (!key) {
    ui.aiStatus.className = 'ai-status err';
    ui.aiStatus.textContent = '❌ Vui lòng nhập Gemini API Key trước!';
    return;
  }
  const model =
    ui.geminiModel.value === '__custom__' && ui.geminiCustomModel.value.trim()
      ? ui.geminiCustomModel.value.trim()
      : ui.geminiModel.value || 'gemini-3.5-flash-lite';
  ui.aiStatus.className = 'ai-status';
  ui.aiStatus.textContent = `⏳ Đang kiểm tra kết nối tới ${model}...`;

  const res = window.KAVGeminiSolver
    ? await window.KAVGeminiSolver.testConnectionAndListModels(key, model)
    : { ok: false, error: 'Thiếu module KAVGeminiSolver' };

  if (res && res.ok) {
    if (Array.isArray(res.models) && res.models.length > 0) {
      populateGeminiModels(res.models);
      ui.geminiModel.value = model;
    }
    ui.aiStatus.className = 'ai-status ok';
    ui.aiStatus.textContent = `✅ Thành công! Model ${res.modelTested} sẵn sàng (${res.models?.length || 0} model hỗ trợ).`;
  } else {
    ui.aiStatus.className = 'ai-status err';
    ui.aiStatus.textContent = `❌ Lỗi: ${res?.error || 'Không thể kết nối Gemini API'}`;
  }
});

// Exhaustive scan trigger from popup
ui.popupScanBtn.addEventListener('click', async () => {
  const tab = await queryActiveKhanTab();
  if (!tab) {
    ui.statsOverallSub.textContent = '⚠️ Hãy mở một tab Khan Academy Việt Nam để quét cạn!';
    return;
  }
  ui.popupScanBtn.textContent = '⏳ Đang quét...';
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'KAV_EXHAUSTIVE_SCAN' });
    chrome.storage.local.get([PROGRESS_STORE_KEY, ANALYTICS_STORE_KEY], (res) => {
      if (res?.[PROGRESS_STORE_KEY]) storedProgress = res[PROGRESS_STORE_KEY];
      if (res?.[ANALYTICS_STORE_KEY]) storedAnalytics = res[ANALYTICS_STORE_KEY];
      renderAnalyticsPanel(currentState || {});
    });
  } catch (_) {}
  ui.popupScanBtn.textContent = '🔄 Quét cạn KAV';
});

// Action buttons
ui.toggleBtn.addEventListener('click', async () => {
  if (window.KAVLicenseGuard && !currentLicense.activated) {
    ui.liveStatus.textContent = '🔒 Vui lòng kích hoạt Key Firestore (15.000đ tại DkTEST) trước khi chạy!';
    ui.licKeyInput?.focus();
    return;
  }
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      const resp = await chrome.tabs.sendMessage(tab.id, { type: 'KAV_TOGGLE_RUN' });
      if (resp?.state) {
        renderState(resp.state);
        return;
      }
    } catch (_) {}
  }

  chrome.storage.local.get(['kavState'], (res) => {
    const prev = res?.kavState || {};
    const nextRun = !prev.isRunning;
    updateStoredConfig({
      isRunning: nextRun,
      sessionStartedAt: nextRun ? Date.now() : null,
      accumulatedMs:
        !nextRun && prev.sessionStartedAt
          ? (prev.accumulatedMs || 0) + Math.max(0, Date.now() - prev.sessionStartedAt)
          : prev.accumulatedMs || 0
    });
  });
});

ui.instantBtn?.addEventListener('click', async () => {
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'KAV_TOGGLE_RUN', forceState: true });
      await chrome.tabs.sendMessage(tab.id, { type: 'KAV_SKIP_WAIT' });
    } catch (_) {}
  }
});

ui.hopBtn?.addEventListener('click', async () => {
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'KAV_NEXT_EXERCISE' });
    } catch (_) {}
  }
});

ui.resetBtn.addEventListener('click', async () => {
  const tab = await queryActiveKhanTab();
  if (tab) {
    try {
      const resp = await chrome.tabs.sendMessage(tab.id, { type: 'KAV_RESET_STATS' });
      if (resp?.state) {
        renderState(resp.state);
        return;
      }
    } catch (_) {}
  }
  updateStoredConfig({
    accumulatedMs: 0,
    sessionStartedAt: currentState?.isRunning ? Date.now() : null,
    currentExLoops: 0,
    stats: {
      solved: 0,
      firstTrySolved: 0,
      geminiSolved: 0,
      skipped: 0,
      loops: 0,
      videosWatched: 0,
      articlesRead: 0,
      exercisesVisited: 0,
      streak: 0,
      bestStreak: 0
    }
  });
});

async function openUrlInKhanTab(url) {
  const tab = await queryActiveKhanTab();
  if (tab) {
    await chrome.tabs.update(tab.id, { url });
  } else {
    await chrome.tabs.create({ url });
  }
  window.close();
}

ui.openTargetBtn.addEventListener('click', () => openUrlInKhanTab(TARGET_EXERCISE_URL));
ui.openCourseBtn.addEventListener('click', () => openUrlInKhanTab(COURSE_HOME_URL));
