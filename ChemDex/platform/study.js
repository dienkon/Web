import bank from "../shared/study-questions.json";
import gdpt from "../shared/study-gdpt2018.json";
import { shell, escape, read, write, toast } from "./common.js";

shell("study");

const $ = (id) => document.getElementById(id);

let progress = read("study-progress", { answers: {}, current: 0, tf: {}, sa: {}, duelWins: 0 });
if (!progress.answers || typeof progress.answers !== "object") progress.answers = {};
if (!progress.tf || typeof progress.tf !== "object") progress.tf = {};
if (!progress.sa || typeof progress.sa !== "object") progress.sa = {};
if (!Number.isFinite(Number(progress.duelWins))) progress.duelWins = 0;

progress.answers = Object.fromEntries(
  bank
    .filter(
      (q) =>
        Number.isInteger(progress.answers[q.id]?.choice) &&
        progress.answers[q.id].choice >= 0 &&
        progress.answers[q.id].choice < q.options.length
    )
    .map((q) => [
      q.id,
      { ...progress.answers[q.id], correct: progress.answers[q.id].choice === q.answer },
    ])
);

const urlTab = new URLSearchParams(location.search).get("tab");
let activeTab = ["mcq", "tf", "sa", "duel", "mock"].includes(urlTab) ? urlTab : "mcq";
let mode = "all";
let topic = "";
let answered = false;

// Filters for GDPT 2018 tabs
let tfGrade = "all";
let tfIdx = 0;
let saGrade = "all";
let saIdx = 0;

// 1v1 Duel state
let duelTimer = null;
let duelState = null;

// Mock exam state
let mockState = null;

function save() {
  if (!write("study-progress", progress))
    toast("Không lưu được tiến độ trên trình duyệt.");
}

function tfPoints(correctStatementsCount) {
  const map = { 0: 0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0 };
  return map[correctStatementsCount] ?? 0;
}

function normalizeNumAnswer(val) {
  return String(val ?? "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/,/g, ".")
    .toLowerCase();
}

function isShortAnswerCorrect(q, userVal) {
  const norm = normalizeNumAnswer(userVal);
  if (!norm) return false;
  const accepted = (q.accept ?? [q.answer]).map(normalizeNumAnswer);
  if (accepted.includes(norm)) return true;
  const uNum = Number(norm);
  const aNum = Number(normalizeNumAnswer(q.answer));
  return Number.isFinite(uNum) && Number.isFinite(aNum) && Math.abs(uNum - aNum) < 0.005;
}

function computeTopicWeakness() {
  const map = new Map();
  const record = (topicName, ok) => {
    const entry = map.get(topicName) ?? { topic: topicName, total: 0, wrong: 0 };
    entry.total += 1;
    if (!ok) entry.wrong += 1;
    map.set(topicName, entry);
  };
  for (const q of bank) {
    const ans = progress.answers[q.id];
    if (ans) record(q.topic, Boolean(ans.correct));
  }
  for (const q of gdpt.trueFalse) {
    const ans = progress.tf[q.id];
    if (ans) record(q.topic, ans.correctCount === 4);
  }
  for (const q of gdpt.shortAnswer) {
    const ans = progress.sa[q.id];
    if (ans) record(q.topic, Boolean(ans.correct));
  }
  return [...map.values()].sort((a, b) => b.wrong / b.total - a.wrong / a.total || b.wrong - a.wrong);
}

document.querySelector("#app").innerHTML = `
  <section class="hero">
    <div>
      <div class="eyebrow">ÔN TẬP &amp; THI THỬ CHUẨN GDPT 2018</div>
      <h1>Luyện chắc kiến thức, sẵn sàng mọi dạng đề mới.</h1>
      <p>Đầy đủ 3 định dạng đề Bộ GD&amp;ĐT (Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý, Trả lời ngắn), đấu tốc độ 1v1 và hệ thống tự động thống kê lỗ hổng kiến thức.</p>
    </div>
    <div class="hero-stat">
      <strong>${bank.length + gdpt.trueFalse.length + gdpt.shortAnswer.length}</strong>
      <span>CÂU HỎI CÓ LỜI GIẢI</span>
      <div class="hero-stat-sub">3 định dạng GDPT 2018 · Lưu tiến độ tự động</div>
    </div>
  </section>

  <div class="structure-mode-tabs" role="tablist" aria-label="Chế độ ôn tập">
    <button type="button" class="mode-tab" role="tab" data-study-tab="mcq">📘 Phần I · Trắc nghiệm (${bank.length})</button>
    <button type="button" class="mode-tab" role="tab" data-study-tab="tf">✅ Phần II · Đúng/Sai 4 ý (${gdpt.trueFalse.length}) <span class="mode-tab-pill">GDPT 2018</span></button>
    <button type="button" class="mode-tab" role="tab" data-study-tab="sa">🔢 Phần III · Trả lời ngắn (${gdpt.shortAnswer.length})</button>
    <button type="button" class="mode-tab" role="tab" data-study-tab="duel">⚔️ Đấu 1v1 ChemBot</button>
    <button type="button" class="mode-tab" role="tab" data-study-tab="mock">📝 Thi thử thang 10</button>
  </div>

  <div id="weakness-banner"></div>
  <div id="study-workspace"></div>
`;

function renderWeaknessBanner() {
  const host = $("weakness-banner");
  const stats = computeTopicWeakness();
  const weak = stats.filter((s) => s.wrong > 0).slice(0, 3);
  if (!weak.length) {
    host.innerHTML = "";
    return;
  }
  const topWeak = weak[0];
  host.innerHTML = `
    <div class="panel study-weakness-box">
      <div class="study-weakness-head">
        <div>
          <span class="section-label">🎯 PHÂN TÍCH ĐIỂM YẾU TỰ ĐỘNG</span>
          <p style="margin:4px 0 0;font-size:13px">Bạn đang hay nhầm ở: ${weak
            .map(
              (w) =>
                `<strong>${escape(w.topic)}</strong> <span class="muted">(${w.wrong}/${w.total} câu cần ôn)</span>`
            )
            .join(" · ")}</p>
        </div>
        <button type="button" class="button primary" id="btn-practice-weakest">Ôn ngay câu sai →</button>
      </div>
    </div>
  `;
  const btn = $("btn-practice-weakest");
  if (btn) {
    btn.onclick = () => {
      activeTab = "mcq";
      mode = "wrong";
      if (bank.some((q) => q.topic === topWeak.topic && progress.answers[q.id]?.correct === false)) {
        topic = topWeak.topic;
      } else {
        topic = "";
      }
      progress.current = 0;
      renderAll();
    };
  }
}

function updateTabButtons() {
  document.querySelectorAll("[data-study-tab]").forEach((btn) => {
    const active = btn.dataset.studyTab === activeTab;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

// ============================================================================
// TAB 1: Phần I — Original 60-question MCQ Bank
// ============================================================================
function queueMcq() {
  return bank.filter(
    (q) =>
      (!topic || q.topic === topic) &&
      (mode !== "wrong" || progress.answers[q.id]?.correct === false) &&
      (mode !== "unanswered" || !progress.answers[q.id])
  );
}

function renderMcq() {
  answered = false;
  const done = Object.values(progress.answers);
  const correct = done.filter((a) => a.correct).length;
  const list = queueMcq();

  $("study-workspace").innerHTML = `
    <div class="toolbar panel">
      <button class="button ${mode === "all" ? "primary" : ""}" id="all">Tất cả câu hỏi</button>
      <button class="button ${mode === "unanswered" ? "primary" : ""}" id="unanswered">Chưa làm</button>
      <button class="button ${mode === "wrong" ? "primary" : ""}" id="wrong">Ôn lại câu sai (${done.length - correct})</button>
      <label>
        <span class="sr-only">Chủ đề</span>
        <select id="topic">
          <option value="">Mọi chủ đề</option>
          ${[...new Set(bank.map((q) => q.topic))]
            .map((t) => `<option value="${escape(t)}" ${t === topic ? "selected" : ""}>${escape(t)}</option>`)
            .join("")}
        </select>
      </label>
      <span class="muted" id="stats" role="status">Đã làm ${done.length}/${bank.length} · Đúng ${correct} · Cần ôn ${done.length - correct}</span>
      <button class="button" id="reset">Đặt lại tiến độ</button>
    </div>
    <section class="panel quiz" id="quiz"></section>
  `;

  $("all").onclick = () => { mode = "all"; progress.current = 0; renderAll(); };
  $("unanswered").onclick = () => { mode = "unanswered"; progress.current = 0; renderAll(); };
  $("wrong").onclick = () => { mode = "wrong"; progress.current = 0; renderAll(); };
  $("topic").onchange = (e) => { topic = e.target.value; progress.current = 0; renderAll(); };
  $("reset").onclick = () => {
    if (confirm("Đặt lại toàn bộ tiến độ ôn tập trên máy này?")) {
      progress = { answers: {}, current: 0, tf: {}, sa: {}, duelWins: progress.duelWins };
      save();
      renderAll();
    }
  };

  if (!list.length) {
    $("quiz").innerHTML =
      '<div class="empty"><h2>Không có câu cần ôn trong bộ lọc này.</h2><p>Chọn "Tất cả câu hỏi" hoặc đổi chủ đề để tiếp tục luyện tập.</p></div>';
    return;
  }

  const index = (Number.isFinite(Number(progress.current)) ? Math.max(0, Math.floor(Number(progress.current))) : 0) % list.length;
  const q = list[index];

  $("quiz").innerHTML = `
    <div class="card-top">
      <span class="badge">${escape(q.topic)}</span>
      <span class="muted">${index + 1} / ${list.length}</span>
    </div>
    <div class="progress"><span style="width:${((index + 1) / list.length) * 100}%"></span></div>
    <h2>${escape(q.question)}</h2>
    <div class="quiz-options">
      ${q.options
        .map((option, i) => `<button class="button" data-answer="${i}">${String.fromCharCode(65 + i)}. ${escape(option)}</button>`)
        .join("")}
    </div>
    <div id="explanation" role="status"></div>
    <div class="viewer-toolbar">
      <button class="button" id="prev" ${index === 0 ? "disabled" : ""}>← Câu trước</button>
      <button class="button primary" id="next">Câu tiếp →</button>
    </div>
  `;

  $("quiz")
    .querySelectorAll("[data-answer]")
    .forEach((button) => {
      button.onclick = () => {
        if (answered) return;
        answered = true;
        const choice = Number(button.dataset.answer);
        progress.answers[q.id] = {
          choice,
          correct: choice === q.answer,
          answeredAt: new Date().toISOString(),
        };
        save();
        renderWeaknessBanner();
        const doneNow = Object.values(progress.answers);
        const correctNow = doneNow.filter((a) => a.correct).length;
        $("stats").textContent = `Đã làm ${doneNow.length}/${bank.length} · Đúng ${correctNow} · Cần ôn ${doneNow.length - correctNow}`;
        $("quiz")
          .querySelectorAll("[data-answer]")
          .forEach((b) => {
            b.disabled = true;
            if (Number(b.dataset.answer) === q.answer) b.classList.add("correct");
            else if (b === button) b.classList.add("wrong");
          });
        $("explanation").innerHTML =
          `<div class="atom-readout"><strong>${choice === q.answer ? "✅ Chính xác!" : "❌ Cùng xem lại nhé:"}</strong> ${escape(q.explanation)}</div>`;
      };
    });

  $("prev").onclick = () => {
    progress.current = Math.max(0, index - 1);
    save();
    renderMcq();
  };
  $("next").onclick = () => {
    const removed = answered && (mode === "unanswered" || (mode === "wrong" && progress.answers[q.id]?.correct));
    progress.current = removed ? index : index + 1;
    save();
    renderMcq();
  };
}

// ============================================================================
// TAB 2: Phần II — GDPT 2018 4-Statement True/False
// ============================================================================
function renderTrueFalse() {
  const list = gdpt.trueFalse.filter((q) => tfGrade === "all" || String(q.grade) === tfGrade);
  const idx = list.length ? tfIdx % list.length : 0;
  const q = list[idx];
  const saved = q ? progress.tf[q.id] : null;
  let picks = saved ? { ...saved.picks } : {};
  let graded = Boolean(saved);

  const totalScore = Object.values(progress.tf).reduce((s, r) => s + (r.score || 0), 0);

  $("study-workspace").innerHTML = `
    <div class="toolbar panel">
      <div class="mb-group">
        <span class="mb-group-label">Khối lớp:</span>
        ${["all", "10", "11", "12"]
          .map(
            (g) =>
              `<button type="button" class="button ${tfGrade === g ? "primary" : ""}" data-tf-grade="${g}">${g === "all" ? "Tất cả" : `Hóa ${g}`}</button>`
          )
          .join("")}
      </div>
      <span class="muted">Quy tắc chấm chuẩn Bộ GD: 1 ý = 0,1đ · 2 ý = 0,25đ · 3 ý = 0,5đ · 4 ý = 1,0đ</span>
      <span class="badge">Tổng điểm Phần II: ${totalScore.toFixed(2)} / ${gdpt.trueFalse.length.toFixed(1)}đ</span>
    </div>
    <section class="panel quiz" id="tf-card"></section>
  `;

  document.querySelectorAll("[data-tf-grade]").forEach((btn) => {
    btn.onclick = () => {
      tfGrade = btn.dataset.tfGrade;
      tfIdx = 0;
      renderTrueFalse();
    };
  });

  if (!q) return;

  function drawTfCard() {
    const correctCount = q.statements.filter((st) => picks[st.key] === st.answer).length;
    const score = tfPoints(correctCount);

    $("tf-card").innerHTML = `
      <div class="card-top">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <span class="badge">Hóa ${q.grade}</span>
          <span class="badge">${escape(q.topic)}</span>
          <span class="badge">${escape(q.difficulty)}</span>
        </div>
        <span class="muted">Câu ${idx + 1} / ${list.length}</span>
      </div>
      <div class="progress"><span style="width:${((idx + 1) / list.length) * 100}%"></span></div>
      <h2 style="font-size:1.15rem;line-height:1.5">${escape(q.stem)}</h2>
      <div class="tf-list">
        ${q.statements
          .map((st) => {
            const val = picks[st.key];
            const isRight = graded && val === st.answer;
            const isWrong = graded && val !== st.answer;
            return `
              <div class="tf-row ${isRight ? "is-correct" : ""} ${isWrong ? "is-wrong" : ""}">
                <div class="tf-statement">
                  <strong>${st.key})</strong> ${escape(st.text)}
                </div>
                <div class="tf-toggle-group">
                  <button type="button" class="button tf-btn ${val === true ? "primary" : ""}" data-st="${st.key}" data-val="true" ${graded ? "disabled" : ""}>Đúng</button>
                  <button type="button" class="button tf-btn ${val === false ? "primary" : ""}" data-st="${st.key}" data-val="false" ${graded ? "disabled" : ""}>Sai</button>
                </div>
                ${
                  graded
                    ? `<div class="tf-explain">
                        <strong>${isRight ? "✅ Đúng" : `❌ Đáp án: ${st.answer ? "ĐÚNG" : "SAI"}`}</strong> — ${escape(st.explanation)}
                      </div>`
                    : ""
                }
              </div>
            `;
          })
          .join("")}
      </div>
      ${
        graded
          ? `<div class="atom-readout" style="margin-top:12px">
              <strong>Kết quả câu này:</strong> Đúng ${correctCount}/4 ý → đạt <strong>+${score.toFixed(2)} điểm</strong> (thang chuẩn Bộ GD&amp;ĐT).
            </div>`
          : ""
      }
      <div class="viewer-toolbar" style="margin-top:14px">
        <button type="button" class="button" id="tf-prev" ${idx === 0 ? "disabled" : ""}>← Câu trước</button>
        ${
          !graded
            ? `<button type="button" class="button primary" id="tf-grade-btn" ${Object.keys(picks).length < 4 ? "disabled" : ""}>Chấm điểm 4 ý</button>`
            : `<button type="button" class="button" id="tf-retry">Làm lại câu này</button>`
        }
        <button type="button" class="button primary" id="tf-next">Câu tiếp →</button>
      </div>
    `;

    $("tf-card").querySelectorAll("[data-st]").forEach((btn) => {
      btn.onclick = () => {
        if (graded) return;
        picks[btn.dataset.st] = btn.dataset.val === "true";
        drawTfCard();
      };
    });

    const gradeBtn = $("tf-grade-btn");
    if (gradeBtn) {
      gradeBtn.onclick = () => {
        graded = true;
        const cc = q.statements.filter((st) => picks[st.key] === st.answer).length;
        progress.tf[q.id] = { picks, correctCount: cc, score: tfPoints(cc) };
        save();
        renderWeaknessBanner();
        drawTfCard();
      };
    }

    const retryBtn = $("tf-retry");
    if (retryBtn) {
      retryBtn.onclick = () => {
        picks = {};
        graded = false;
        delete progress.tf[q.id];
        save();
        drawTfCard();
      };
    }

    $("tf-prev").onclick = () => { tfIdx = Math.max(0, idx - 1); renderTrueFalse(); };
    $("tf-next").onclick = () => { tfIdx = (idx + 1) % list.length; renderTrueFalse(); };
  }

  drawTfCard();
}

// ============================================================================
// TAB 3: Phần III — GDPT 2018 Short Answer (Numeric)
// ============================================================================
function renderShortAnswer() {
  const list = gdpt.shortAnswer.filter((q) => saGrade === "all" || String(q.grade) === saGrade);
  const idx = list.length ? saIdx % list.length : 0;
  const q = list[idx];
  const saved = q ? progress.sa[q.id] : null;
  const correctTotal = Object.values(progress.sa).filter((x) => x.correct).length;

  $("study-workspace").innerHTML = `
    <div class="toolbar panel">
      <div class="mb-group">
        <span class="mb-group-label">Khối lớp:</span>
        ${["all", "10", "11", "12"]
          .map(
            (g) =>
              `<button type="button" class="button ${saGrade === g ? "primary" : ""}" data-sa-grade="${g}">${g === "all" ? "Tất cả" : `Hóa ${g}`}</button>`
          )
          .join("")}
      </div>
      <span class="muted">Định dạng Trả lời ngắn (tối đa 4 ký tự số, chấp nhận dấu chấm hoặc dấu phẩy)</span>
      <span class="badge">Đúng ${correctTotal} / ${gdpt.shortAnswer.length} câu</span>
    </div>
    <section class="panel quiz" id="sa-card"></section>
  `;

  document.querySelectorAll("[data-sa-grade]").forEach((btn) => {
    btn.onclick = () => {
      saGrade = btn.dataset.saGrade;
      saIdx = 0;
      renderShortAnswer();
    };
  });

  if (!q) return;

  $("sa-card").innerHTML = `
    <div class="card-top">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span class="badge">Hóa ${q.grade}</span>
        <span class="badge">${escape(q.topic)}</span>
        <span class="badge">${escape(q.difficulty)}</span>
      </div>
      <span class="muted">Câu ${idx + 1} / ${list.length}</span>
    </div>
    <div class="progress"><span style="width:${((idx + 1) / list.length) * 100}%"></span></div>
    <h2 style="font-size:1.15rem;line-height:1.55">${escape(q.question)}</h2>

    <form id="sa-form" class="sa-form">
      <label class="sa-input-group">
        <span>Đáp án số của bạn:</span>
        <input id="sa-input" type="text" inputmode="decimal" autocomplete="off" placeholder="VD: 21.6 hoặc 3" value="${escape(saved?.value ?? "")}" />
        ${q.unit ? `<span class="sa-unit">${escape(q.unit)}</span>` : ""}
      </label>
      <button type="submit" class="button primary">Kiểm tra đáp án</button>
    </form>

    <div id="sa-feedback" role="status">
      ${
        saved
          ? `<div class="atom-readout" style="margin-top:12px">
              <strong>${saved.correct ? "✅ Chính xác!" : `❌ Chưa đúng (Đáp án chuẩn: ${escape(q.answer)}${q.unit ? " " + escape(q.unit) : ""})`}</strong>
              <p style="margin:6px 0 0">${escape(q.solution)}</p>
            </div>`
          : ""
      }
    </div>

    <div class="viewer-toolbar" style="margin-top:14px">
      <button type="button" class="button" id="sa-prev" ${idx === 0 ? "disabled" : ""}>← Câu trước</button>
      <button type="button" class="button primary" id="sa-next">Câu tiếp →</button>
    </div>
  `;

  $("sa-form").onsubmit = (ev) => {
    ev.preventDefault();
    const val = $("sa-input").value.trim();
    if (!val) return toast("Nhập giá trị số trước khi kiểm tra.");
    const ok = isShortAnswerCorrect(q, val);
    progress.sa[q.id] = { value: val, correct: ok };
    save();
    renderWeaknessBanner();
    renderShortAnswer();
  };

  $("sa-prev").onclick = () => { saIdx = Math.max(0, idx - 1); renderShortAnswer(); };
  $("sa-next").onclick = () => { saIdx = (idx + 1) % list.length; renderShortAnswer(); };
}

// ============================================================================
// TAB 4: ⚔️ 1v1 Speed Battle vs ChemBot (#9 Request + Row 85)
// ============================================================================
function stopDuelTimer() {
  if (duelTimer) {
    clearInterval(duelTimer);
    duelTimer = null;
  }
}

function startDuel(botLevel = "medium") {
  stopDuelTimer();
  const shuffled = [...bank].sort(() => Math.random() - 0.5).slice(0, 8);
  duelState = {
    botLevel,
    botName: botLevel === "hard" ? "ChemBot Chuyên Hóa" : botLevel === "easy" ? "ChemBot Tân Binh" : "ChemBot Tiêu Chuẩn",
    botAccuracy: botLevel === "hard" ? 0.85 : botLevel === "easy" ? 0.55 : 0.72,
    questions: shuffled,
    round: 0,
    myScore: 0,
    botScore: 0,
    streak: 0,
    timeLeft: 15,
    roundResolved: false,
    lastResult: null,
  };
  runDuelRound();
}

function runDuelRound() {
  stopDuelTimer();
  if (!duelState) return;
  if (duelState.round >= duelState.questions.length) {
    if (duelState.myScore > duelState.botScore) {
      progress.duelWins = (progress.duelWins || 0) + 1;
      save();
    }
    renderDuel();
    return;
  }
  duelState.timeLeft = 15;
  duelState.roundResolved = false;
  duelState.lastResult = null;
  renderDuel();

  duelTimer = setInterval(() => {
    if (!duelState || duelState.roundResolved) return;
    duelState.timeLeft -= 1;
    const tEl = $("duel-timer");
    if (tEl) tEl.textContent = `${duelState.timeLeft}s`;
    if (duelState.timeLeft <= 0) {
      resolveDuelAnswer(-1);
    }
  }, 1000);
}

function resolveDuelAnswer(choiceIdx) {
  if (!duelState || duelState.roundResolved) return;
  stopDuelTimer();
  duelState.roundResolved = true;
  const q = duelState.questions[duelState.round];
  const myOk = choiceIdx === q.answer;
  const myGain = myOk ? 100 + duelState.timeLeft * 5 + duelState.streak * 15 : 0;
  duelState.streak = myOk ? duelState.streak + 1 : 0;
  duelState.myScore += myGain;

  const botOk = Math.random() < duelState.botAccuracy;
  const botGain = botOk ? 90 + Math.floor(Math.random() * 60) : 0;
  duelState.botScore += botGain;
  duelState.lastResult = { choiceIdx, myOk, myGain, botOk, botGain, explanation: q.explanation };
  renderDuel();
}

function renderDuel() {
  if (!duelState) {
    $("study-workspace").innerHTML = `
      <section class="panel duel-lobby">
        <div class="eyebrow">ĐẤU TRÍ TỐC ĐỘ 1V1</div>
        <h2>Thách đấu 8 câu hỏi tốc độ cùng ChemBot</h2>
        <p class="muted">Trả lời đúng càng nhanh điểm càng cao (+combo streak). Không cần tạo phòng hay chờ ghép trận!</p>
        <div class="duel-stats-pill">🏆 Số trận thắng của bạn trên thiết bị này: <strong>${progress.duelWins || 0}</strong></div>
        <div class="duel-difficulty-grid">
          <button type="button" class="panel duel-card" data-start-duel="easy">
            <strong>🟢 Tân Binh</strong>
            <span class="muted">Tỉ lệ đúng của Bot ~55% · Khởi động nhẹ</span>
          </button>
          <button type="button" class="panel duel-card" data-start-duel="medium">
            <strong>🔵 Tiêu Chuẩn</strong>
            <span class="muted">Tỉ lệ đúng của Bot ~72% · Cân bằng kịch tính</span>
          </button>
          <button type="button" class="panel duel-card" data-start-duel="hard">
            <strong>🔴 Chuyên Hóa</strong>
            <span class="muted">Tỉ lệ đúng của Bot ~85% · Thử thách tốc độ cao</span>
          </button>
        </div>
      </section>
    `;
    document.querySelectorAll("[data-start-duel]").forEach((btn) => {
      btn.onclick = () => startDuel(btn.dataset.startDuel);
    });
    return;
  }

  if (duelState.round >= duelState.questions.length) {
    const win = duelState.myScore > duelState.botScore;
    const draw = duelState.myScore === duelState.botScore;
    $("study-workspace").innerHTML = `
      <section class="panel duel-lobby" style="text-align:center">
        <div class="eyebrow">KẾT THÚC TRẬN ĐẤU 1V1</div>
        <h2>${win ? "🏆 CHIẾN THẮNG TUYỆT ĐỐI!" : draw ? "🤝 HÒA KỊCH TÍNH!" : "💪 CHƯA THẮNG — PHỤC THÙ NGAY!"}</h2>
        <div class="duel-scoreboard" style="max-width:460px;margin:16px auto">
          <div class="duel-player me"><span>Bạn</span><strong>${duelState.myScore}</strong></div>
          <div class="duel-vs">VS</div>
          <div class="duel-player bot"><span>${escape(duelState.botName)}</span><strong>${duelState.botScore}</strong></div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="button primary" id="duel-rematch">⚔️ Đấu lại ngay</button>
          <button type="button" class="button" id="duel-lobby">Đổi cấp độ Bot</button>
        </div>
      </section>
    `;
    $("duel-rematch").onclick = () => startDuel(duelState.botLevel);
    $("duel-lobby").onclick = () => { duelState = null; renderDuel(); };
    return;
  }

  const q = duelState.questions[duelState.round];
  const totalPts = Math.max(1, duelState.myScore + duelState.botScore);
  const myPct = Math.round((duelState.myScore / totalPts) * 100);

  $("study-workspace").innerHTML = `
    <section class="panel quiz">
      <div class="duel-scoreboard">
        <div class="duel-player me"><span>Bạn ${duelState.streak > 1 ? `🔥×${duelState.streak}` : ""}</span><strong>${duelState.myScore}</strong></div>
        <div class="duel-center">
          <div class="badge">Hiệp ${duelState.round + 1} / ${duelState.questions.length}</div>
          <div id="duel-timer" class="duel-timer">${duelState.timeLeft}s</div>
        </div>
        <div class="duel-player bot"><span>${escape(duelState.botName)}</span><strong>${duelState.botScore}</strong></div>
      </div>

      <div class="duel-tugbar"><span style="width:${duelState.myScore + duelState.botScore === 0 ? 50 : myPct}%"></span></div>

      <div class="card-top" style="margin-top:12px">
        <span class="badge">${escape(q.topic)}</span>
      </div>
      <h2>${escape(q.question)}</h2>
      <div class="quiz-options">
        ${q.options
          .map((opt, i) => {
            let cls = "button";
            if (duelState.roundResolved) {
              if (i === q.answer) cls += " correct";
              else if (i === duelState.lastResult?.choiceIdx) cls += " wrong";
            }
            return `<button type="button" class="${cls}" data-duel-opt="${i}" ${duelState.roundResolved ? "disabled" : ""}>${String.fromCharCode(65 + i)}. ${escape(opt)}</button>`;
          })
          .join("")}
      </div>

      ${
        duelState.roundResolved && duelState.lastResult
          ? `<div class="atom-readout" style="margin-top:12px">
              <strong>${duelState.lastResult.myOk ? `✅ Bạn +${duelState.lastResult.myGain} điểm` : "❌ Bạn +0 điểm"} · ${duelState.lastResult.botOk ? `${escape(duelState.botName)} +${duelState.lastResult.botGain} điểm` : `${escape(duelState.botName)} trả lời sai!`}</strong>
              <p style="margin:6px 0 0">${escape(duelState.lastResult.explanation)}</p>
            </div>
            <div class="viewer-toolbar" style="margin-top:12px">
              <button type="button" class="button primary" id="duel-next">${duelState.round + 1 < duelState.questions.length ? "Hiệp tiếp theo →" : "Xem kết quả chung cuộc →"}</button>
            </div>`
          : ""
      }
    </section>
  `;

  document.querySelectorAll("[data-duel-opt]").forEach((btn) => {
    btn.onclick = () => resolveDuelAnswer(Number(btn.dataset.duelOpt));
  });
  const nextBtn = $("duel-next");
  if (nextBtn) {
    nextBtn.onclick = () => {
      duelState.round += 1;
      runDuelRound();
    };
  }
}

// ============================================================================
// TAB 5: 📝 Thi thử chuẩn Bộ GD&ĐT (Thang điểm 10)
// ============================================================================
function startMockExam() {
  const mcqPick = [...bank].sort(() => Math.random() - 0.5).slice(0, 12); // 12 × 0.25 = 3.0đ
  const tfPick = [...gdpt.trueFalse].sort(() => Math.random() - 0.5).slice(0, 4); // 4 × 1.0 = 4.0đ
  const saPick = [...gdpt.shortAnswer].sort(() => Math.random() - 0.5).slice(0, 6); // 6 × 0.5 = 3.0đ
  mockState = {
    mcq: mcqPick,
    tf: tfPick,
    sa: saPick,
    mcqAns: {},
    tfAns: {},
    saAns: {},
    submitted: false,
  };
  renderMockExam();
}

function renderMockExam() {
  if (!mockState) {
    $("study-workspace").innerHTML = `
      <section class="panel duel-lobby">
        <div class="eyebrow">ĐỀ THI THỬ RÚT GỌN CHUẨN CẤU TRÚC 2025–2026</div>
        <h2>Bài thi tổng hợp 3 phần · Chấm điểm tự động thang 10</h2>
        <ul class="muted" style="line-height:1.8;padding-left:20px;margin:10px 0 18px">
          <li><strong>Phần I (3,0 điểm):</strong> 12 câu trắc nghiệm nhiều lựa chọn (0,25 điểm/câu)</li>
          <li><strong>Phần II (4,0 điểm):</strong> 4 câu Đúng/Sai 4 ý (chấm lũy tiến chuẩn Bộ GD: 0,1 / 0,25 / 0,5 / 1,0 điểm)</li>
          <li><strong>Phần III (3,0 điểm):</strong> 6 câu Trả lời ngắn điền số (0,5 điểm/câu)</li>
        </ul>
        <button type="button" class="button primary" id="start-mock-btn">📝 Bắt đầu tạo đề thi thử ngay</button>
      </section>
    `;
    $("start-mock-btn").onclick = startMockExam;
    return;
  }

  let scoreI = 0, scoreII = 0, scoreIII = 0;
  if (mockState.submitted) {
    mockState.mcq.forEach((q) => {
      if (mockState.mcqAns[q.id] === q.answer) scoreI += 0.25;
    });
    mockState.tf.forEach((q) => {
      const picks = mockState.tfAns[q.id] || {};
      const cc = q.statements.filter((st) => picks[st.key] === st.answer).length;
      scoreII += tfPoints(cc);
    });
    mockState.sa.forEach((q) => {
      if (isShortAnswerCorrect(q, mockState.saAns[q.id])) scoreIII += 0.5;
    });
  }
  const total10 = scoreI + scoreII + scoreIII;

  $("study-workspace").innerHTML = `
    <div class="panel" style="padding:18px;display:flex;flex-direction:column;gap:20px">
      ${
        mockState.submitted
          ? `<div class="mb-status ok" style="padding:16px">
              <h2 style="margin:0 0 6px">Điểm tổng kết: ${total10.toFixed(2)} / 10,00 điểm</h2>
              <p style="margin:0">Phần I: <strong>${scoreI.toFixed(2)}/3,0</strong> · Phần II: <strong>${scoreII.toFixed(2)}/4,0</strong> · Phần III: <strong>${scoreIII.toFixed(2)}/3,0</strong></p>
              <button type="button" class="button primary" id="mock-new" style="margin-top:10px">Tạo đề thi mới</button>
            </div>`
          : `<div class="mb-bar-head">
              <div><span class="eyebrow">ĐANG LÀM BÀI THI THỬ</span><h3 style="margin:4px 0 0">Hoàn thành cả 3 phần rồi bấm "Nộp bài chấm thang 10"</h3></div>
              <button type="button" class="button" id="mock-cancel">Hủy đề</button>
            </div>`
      }

      <div>
        <h3>Phần I. Trắc nghiệm nhiều lựa chọn (12 câu · 3,0 điểm)</h3>
        <div class="mock-list">
          ${mockState.mcq
            .map((q, idx) => {
              const picked = mockState.mcqAns[q.id];
              return `
                <div class="mock-item">
                  <p><strong>Câu ${idx + 1}.</strong> ${escape(q.question)}</p>
                  <div class="mock-opt-grid">
                    ${q.options
                      .map((opt, oi) => {
                        let cls = "button";
                        if (mockState.submitted) {
                          if (oi === q.answer) cls += " correct";
                          else if (oi === picked) cls += " wrong";
                        } else if (oi === picked) cls += " primary";
                        return `<button type="button" class="${cls}" data-m-mcq="${q.id}" data-oi="${oi}" ${mockState.submitted ? "disabled" : ""}>${String.fromCharCode(65 + oi)}. ${escape(opt)}</button>`;
                      })
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>

      <div>
        <h3>Phần II. Trắc nghiệm Đúng / Sai 4 ý (4 câu · 4,0 điểm)</h3>
        <div class="mock-list">
          ${mockState.tf
            .map((q, idx) => {
              const picks = mockState.tfAns[q.id] || {};
              return `
                <div class="mock-item">
                  <p><strong>Câu ${idx + 1}.</strong> ${escape(q.stem)}</p>
                  <div class="tf-list">
                    ${q.statements
                      .map((st) => {
                        const val = picks[st.key];
                        const ok = mockState.submitted && val === st.answer;
                        const bad = mockState.submitted && val !== st.answer;
                        return `
                          <div class="tf-row ${ok ? "is-correct" : ""} ${bad ? "is-wrong" : ""}">
                            <div class="tf-statement"><strong>${st.key})</strong> ${escape(st.text)}</div>
                            <div class="tf-toggle-group">
                              <button type="button" class="button tf-btn ${val === true ? "primary" : ""}" data-m-tf="${q.id}" data-st="${st.key}" data-val="true" ${mockState.submitted ? "disabled" : ""}>Đúng</button>
                              <button type="button" class="button tf-btn ${val === false ? "primary" : ""}" data-m-tf="${q.id}" data-st="${st.key}" data-val="false" ${mockState.submitted ? "disabled" : ""}>Sai</button>
                            </div>
                          </div>
                        `;
                      })
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>

      <div>
        <h3>Phần III. Trả lời ngắn (6 câu · 3,0 điểm)</h3>
        <div class="mock-list">
          ${mockState.sa
            .map((q, idx) => {
              const val = mockState.saAns[q.id] ?? "";
              const ok = mockState.submitted && isShortAnswerCorrect(q, val);
              return `
                <div class="mock-item">
                  <p><strong>Câu ${idx + 1}.</strong> ${escape(q.question)}</p>
                  <input type="text" inputmode="decimal" class="mock-sa-input" data-m-sa="${q.id}" value="${escape(val)}" placeholder="Nhập đáp án số..." ${mockState.submitted ? "disabled" : ""} />
                  ${
                    mockState.submitted
                      ? `<p class="muted" style="margin:6px 0 0">${ok ? "✅ Chính xác (+0,5đ)" : `❌ Đáp án chuẩn: ${escape(q.answer)}`} — ${escape(q.solution)}</p>`
                      : ""
                  }
                </div>
              `;
            })
            .join("")}
        </div>
      </div>

      ${
        !mockState.submitted
          ? `<button type="button" class="button primary" id="mock-submit" style="padding:14px;font-size:15px">✅ Nộp bài &amp; Chấm điểm thang 10</button>`
          : ""
      }
    </div>
  `;

  document.querySelectorAll("[data-m-mcq]").forEach((btn) => {
    btn.onclick = () => {
      mockState.mcqAns[btn.dataset.mMcq] = Number(btn.dataset.oi);
      renderMockExam();
    };
  });
  document.querySelectorAll("[data-m-tf]").forEach((btn) => {
    btn.onclick = () => {
      const qid = btn.dataset.mTf;
      mockState.tfAns[qid] = mockState.tfAns[qid] || {};
      mockState.tfAns[qid][btn.dataset.st] = btn.dataset.val === "true";
      renderMockExam();
    };
  });
  document.querySelectorAll("[data-m-sa]").forEach((inp) => {
    inp.oninput = () => {
      mockState.saAns[inp.dataset.mSa] = inp.value;
    };
  });
  const submitBtn = $("mock-submit");
  if (submitBtn) {
    submitBtn.onclick = () => {
      mockState.submitted = true;
      window.scrollTo({ top: 0, behavior: "smooth" });
      renderMockExam();
    };
  }
  const cancelBtn = $("mock-cancel");
  if (cancelBtn) cancelBtn.onclick = () => { mockState = null; renderMockExam(); };
  const newBtn = $("mock-new");
  if (newBtn) newBtn.onclick = startMockExam;
}

function renderAll() {
  stopDuelTimer();
  updateTabButtons();
  renderWeaknessBanner();
  if (activeTab === "mcq") renderMcq();
  else if (activeTab === "tf") renderTrueFalse();
  else if (activeTab === "sa") renderShortAnswer();
  else if (activeTab === "duel") renderDuel();
  else if (activeTab === "mock") renderMockExam();
}

document.querySelectorAll("[data-study-tab]").forEach((btn) => {
  btn.onclick = () => {
    activeTab = btn.dataset.studyTab;
    renderAll();
  };
});

renderAll();
