import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Flame,
  FlaskConical,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { LAB_RESCUE_SCENARIOS, RescueOption, RescueScenario } from '../../data/labRescueScenarios';

const STORAGE_KEY = 'chemdex:lab-rescue-progress:v1';

interface RescueProgress {
  unlockedStage: number;
  completedIds: string[];
  bestScore: number;
}

function loadProgress(): RescueProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { unlockedStage: 1, completedIds: [], bestScore: 0 };
    const parsed = JSON.parse(raw);
    return {
      unlockedStage: Math.max(1, Number(parsed.unlockedStage) || 1),
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      bestScore: Number(parsed.bestScore) || 0,
    };
  } catch {
    return { unlockedStage: 1, completedIds: [], bestScore: 0 };
  }
}

function saveProgress(next: RescueProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function shuffleWithOrder(steps: string[], seed: number): string[] {
  const arr = [...steps];
  if (arr.length <= 1) return arr;
  // Deterministic non-identity shuffle so user always has to arrange them
  const rotated = [...arr.slice(1), arr[0]];
  if (seed % 2 === 0 && rotated.length >= 3) {
    [rotated[0], rotated[1]] = [rotated[1], rotated[0]];
  }
  return rotated;
}

function ScenarioIllustration({
  theme,
  outcome,
}: {
  theme: RescueScenario['visualTheme'];
  outcome: RescueOption['outcomeType'] | null;
}) {
  const bg =
    outcome === 'safe'
      ? 'from-emerald-500/20 to-cyan-500/15 border-emerald-400/40'
      : outcome === 'danger'
        ? 'from-rose-500/25 to-orange-500/20 border-rose-400/50'
        : outcome === 'warning'
          ? 'from-amber-500/25 to-yellow-500/15 border-amber-400/45'
          : 'from-slate-800 to-slate-900 border-slate-700';

  const statusText =
    outcome === 'safe'
      ? 'PHÒNG LAB ĐÃ ĐƯỢC GIẢI CỨU'
      : outcome === 'danger'
        ? 'CẢNH BÁO SỰ CỐ LAN RỘNG!'
        : outcome === 'warning'
          ? 'CHƯA XỬ LÝ TRIỆT ĐỂ'
          : 'TÌNH HUỐNG KHẨN CẤP ĐANG DIỄN RA';

  return (
    <div className={`rounded-2xl border bg-gradient-to-br p-4 flex items-center gap-4 ${bg}`}>
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-950/60 border border-white/10">
        {outcome === 'safe' ? (
          <ShieldCheck className="h-9 w-9 text-emerald-400" />
        ) : outcome === 'danger' ? (
          <AlertTriangle className="h-9 w-9 text-rose-400 animate-bounce" />
        ) : theme === 'fire' || theme === 'metal' ? (
          <Flame className="h-9 w-9 text-orange-400 animate-pulse" />
        ) : (
          <FlaskConical className="h-9 w-9 text-cyan-300 animate-pulse" />
        )}
      </div>
      <div className="min-w-0">
        <div
          className={`text-[11px] font-black uppercase tracking-[0.14em] ${
            outcome === 'safe'
              ? 'text-emerald-300'
              : outcome === 'danger'
                ? 'text-rose-300'
                : 'text-amber-300'
          }`}
        >
          {statusText}
        </div>
        <p className="mt-1 text-xs text-slate-300 leading-relaxed">
          {outcome === 'safe'
            ? 'Thao tác chính xác giúp bảo vệ an toàn cho bạn và cả phòng thí nghiệm.'
            : outcome === 'danger'
              ? 'Phản ứng sai cách làm mức độ nguy hiểm tăng vọt. Hãy đọc giải thích khoa học và thử lại!'
              : 'Đọc kỹ dữ kiện hóa học bên dưới và chọn phương án xử lý tối ưu nhất.'}
        </p>
      </div>
    </div>
  );
}

export const LabRescueModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [progress, setProgress] = useState<RescueProgress>(() => loadProgress());
  const [activeIdx, setActiveIdx] = useState<number>(() => {
    const firstPending = LAB_RESCUE_SCENARIOS.findIndex((s) => !loadProgress().completedIds.includes(s.id));
    return firstPending >= 0 ? firstPending : 0;
  });
  const [selectedOpt, setSelectedOpt] = useState<RescueOption | null>(null);
  const [sessionScore, setSessionScore] = useState<number>(100);
  const [phase, setPhase] = useState<'decide' | 'order' | 'done'>('decide');
  const [orderedSteps, setOrderedSteps] = useState<string[]>([]);
  const [orderFeedback, setOrderFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const scenario = LAB_RESCUE_SCENARIOS[activeIdx];
  const poolSteps = useMemo(
    () => shuffleWithOrder(scenario.correctOrderSteps, scenario.stageNumber),
    [scenario]
  );

  const selectStage = (idx: number) => {
    if (idx + 1 > progress.unlockedStage) return;
    setActiveIdx(idx);
    setSelectedOpt(null);
    setPhase('decide');
    setOrderedSteps([]);
    setOrderFeedback('idle');
  };

  const handleChooseOption = (opt: RescueOption) => {
    setSelectedOpt(opt);
    const nextScore = Math.max(0, Math.min(200, sessionScore + opt.scoreDelta));
    setSessionScore(nextScore);
    if (opt.outcomeType === 'safe') {
      const completedSet = new Set(progress.completedIds);
      completedSet.add(scenario.id);
      const nextProgress: RescueProgress = {
        unlockedStage: Math.min(
          LAB_RESCUE_SCENARIOS.length,
          Math.max(progress.unlockedStage, scenario.stageNumber + 1)
        ),
        completedIds: [...completedSet],
        bestScore: Math.max(progress.bestScore, nextScore),
      };
      setProgress(nextProgress);
      saveProgress(nextProgress);
    }
  };

  const startOrderRound = () => {
    setOrderedSteps([]);
    setOrderFeedback('idle');
    setPhase('order');
  };

  const toggleStepPick = (step: string) => {
    if (orderedSteps.includes(step)) {
      setOrderedSteps((prev) => prev.filter((s) => s !== step));
      setOrderFeedback('idle');
      return;
    }
    const next = [...orderedSteps, step];
    setOrderedSteps(next);
    if (next.length === scenario.correctOrderSteps.length) {
      const ok = next.every((s, i) => s === scenario.correctOrderSteps[i]);
      setOrderFeedback(ok ? 'correct' : 'wrong');
      if (ok) {
        const bonusScore = sessionScore + 15;
        setSessionScore(bonusScore);
        const nextProgress: RescueProgress = {
          ...progress,
          bestScore: Math.max(progress.bestScore, bonusScore),
        };
        setProgress(nextProgress);
        saveProgress(nextProgress);
      }
    }
  };

  const goNextStage = () => {
    if (activeIdx + 1 < LAB_RESCUE_SCENARIOS.length) {
      selectStage(activeIdx + 1);
    } else {
      setPhase('done');
    }
  };

  const resetAll = () => {
    const fresh: RescueProgress = { unlockedStage: 1, completedIds: [], bestScore: progress.bestScore };
    setProgress(fresh);
    saveProgress(fresh);
    setSessionScore(100);
    setActiveIdx(0);
    setSelectedOpt(null);
    setPhase('decide');
    setOrderedSteps([]);
    setOrderFeedback('idle');
  };

  return (
    <div
      className="fixed inset-0 z-[9600] flex items-center justify-center bg-slate-950/80 p-2 sm:p-4 backdrop-blur-md pointer-events-auto"
      data-ui
      role="dialog"
      aria-modal="true"
      aria-label="Mini-game Giải cứu phòng thí nghiệm Hóa học"
    >
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-rose-600 text-white shadow-lg">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base sm:text-lg font-black tracking-tight text-white">
                Mini-game: Giải Cứu Phòng Thí Nghiệm
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Chọn cách xử lý → Xem kết quả trực quan → Sắp xếp quy trình chuẩn để mở khóa chặng mới
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
              <Award className="h-3.5 w-3.5" />
              <span>{sessionScore} điểm</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              aria-label="Đóng mini-game"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Stage progress strip */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-800 bg-slate-900/95 px-4 py-2.5 sm:px-6">
          {LAB_RESCUE_SCENARIOS.map((s, idx) => {
            const unlocked = idx + 1 <= progress.unlockedStage;
            const completed = progress.completedIds.includes(s.id);
            const active = idx === activeIdx && phase !== 'done';
            return (
              <button
                key={s.id}
                type="button"
                disabled={!unlocked}
                onClick={() => selectStage(idx)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : completed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      : unlocked
                        ? 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500'
                        : 'cursor-not-allowed border-slate-800 bg-slate-950/60 text-slate-600'
                }`}
              >
                {completed ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : !unlocked ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <span className="font-mono text-[11px]">{s.stageNumber}</span>
                )}
                <span>Chặng {s.stageNumber}</span>
              </button>
            );
          })}
          <span className="ml-auto shrink-0 text-[11px] font-semibold text-slate-400">
            {progress.completedIds.length}/{LAB_RESCUE_SCENARIOS.length} hoàn thành
          </span>
        </div>

        {/* Main body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {phase === 'done' ? (
            <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 to-cyan-500/10 p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                <Award className="h-9 w-9" />
              </div>
              <h3 className="text-2xl font-black text-white">
                Chúc mừng! Bạn đã hoàn thành Chiến dịch Giải Cứu Phòng Lab!
              </h3>
              <p className="mx-auto max-w-xl text-sm text-slate-300 leading-relaxed">
                Bạn đã nắm vững toàn bộ 8 tình huống xử lý sự cố trọng yếu từ cháy đèn cồn, pha loãng H₂SO₄ đặc, sơ cứu bỏng acid/kiềm đến rò rỉ khí Cl₂ và xử lý thủy ngân bằng sulfur.
              </p>
              <div className="flex justify-center gap-4 pt-2">
                <div className="rounded-2xl bg-slate-900/80 border border-slate-700 px-5 py-3">
                  <div className="text-xs text-slate-400">Điểm phiên này</div>
                  <div className="text-2xl font-black text-emerald-300 font-mono">{sessionScore}</div>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-slate-700 px-5 py-3">
                  <div className="text-xs text-slate-400">Kỷ lục cá nhân</div>
                  <div className="text-2xl font-black text-amber-300 font-mono">{progress.bestScore}</div>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
                >
                  <RefreshCw className="h-4 w-4" /> Chơi lại từ đầu
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-cyan-400"
                >
                  Quay lại An toàn Lab
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="rounded-full bg-rose-500/20 border border-rose-500/40 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                      {scenario.hazardTag} · Mức độ: {scenario.severity}
                    </span>
                    <span className="text-xs text-slate-400">{scenario.subtitle}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    Chặng {scenario.stageNumber}: {scenario.title}
                  </h3>
                </div>
              </div>

              <ScenarioIllustration theme={scenario.visualTheme} outcome={selectedOpt?.outcomeType ?? null} />

              <div className="rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4 text-sm text-slate-200 leading-relaxed">
                <strong className="text-cyan-300">Tình huống: </strong>
                {scenario.situation}
              </div>

              {phase === 'decide' && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Bạn sẽ hành động như thế nào ngay lúc này?
                  </div>
                  {scenario.options.map((opt) => {
                    const isPicked = selectedOpt?.id === opt.id;
                    const borderStyle = !isPicked
                      ? 'border-slate-700 bg-slate-800/70 hover:border-cyan-400/70 hover:bg-slate-800'
                      : opt.outcomeType === 'safe'
                        ? 'border-emerald-400 bg-emerald-500/15'
                        : opt.outcomeType === 'warning'
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-rose-400 bg-rose-500/15';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChooseOption(opt)}
                        className={`w-full rounded-2xl border p-3.5 sm:p-4 text-left text-sm font-medium transition ${borderStyle}`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-500 text-[11px] font-bold text-slate-300">
                            {isPicked ? (opt.outcomeType === 'safe' ? '✓' : '!') : '•'}
                          </span>
                          <span className="text-slate-100 leading-relaxed">{opt.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {phase === 'decide' && selectedOpt && (
                <div
                  className={`rounded-2xl border p-4 space-y-2.5 ${
                    selectedOpt.outcomeType === 'safe'
                      ? 'border-emerald-500/40 bg-emerald-950/40'
                      : selectedOpt.outcomeType === 'warning'
                        ? 'border-amber-500/40 bg-amber-950/40'
                        : 'border-rose-500/40 bg-rose-950/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className={`font-black text-base ${
                        selectedOpt.outcomeType === 'safe'
                          ? 'text-emerald-300'
                          : selectedOpt.outcomeType === 'warning'
                            ? 'text-amber-300'
                            : 'text-rose-300'
                      }`}
                    >
                      {selectedOpt.outcomeTitle}
                    </h4>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900/70">
                      {selectedOpt.scoreDelta > 0 ? `+${selectedOpt.scoreDelta}` : selectedOpt.scoreDelta} điểm
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{selectedOpt.outcomeDetail}</p>
                  <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3 text-xs text-cyan-200 leading-relaxed">
                    <strong>Cơ sở hóa học: </strong>
                    {selectedOpt.scientificNote}
                  </div>

                  {selectedOpt.outcomeType === 'safe' ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={startOrderRound}
                        className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Thử thách thưởng: Sắp xếp thứ tự 3 bước (+15 điểm)
                      </button>
                      <button
                        type="button"
                        onClick={goNextStage}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-300"
                      >
                        {activeIdx + 1 < LAB_RESCUE_SCENARIOS.length ? 'Mở khóa chặng tiếp theo' : 'Hoàn thành chiến dịch'}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-amber-200 pt-1">
                      Hãy chọn lại phương án xử lý an toàn ở trên để mở khóa chặng tiếp theo!
                    </p>
                  )}
                </div>
              )}

              {phase === 'order' && (
                <div className="rounded-2xl border border-cyan-500/35 bg-slate-800/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-cyan-300">
                      Sắp xếp thứ tự đúng 3 bước xử lý chuẩn (chạm lần lượt từ Bước 1 → Bước 3)
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderedSteps([]);
                        setOrderFeedback('idle');
                      }}
                      className="text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      Chọn lại
                    </button>
                  </div>

                  <div className="space-y-2">
                    {poolSteps.map((step) => {
                      const pickedIdx = orderedSteps.indexOf(step);
                      return (
                        <button
                          key={step}
                          type="button"
                          onClick={() => toggleStepPick(step)}
                          className={`w-full rounded-xl border p-3 text-left text-xs sm:text-sm flex items-start gap-3 transition ${
                            pickedIdx >= 0
                              ? 'border-cyan-400 bg-cyan-500/20 text-white'
                              : 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-800 border border-slate-600 font-mono text-xs font-bold text-cyan-300">
                            {pickedIdx >= 0 ? pickedIdx + 1 : '?'}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </button>
                      );
                    })}
                  </div>

                  {orderFeedback === 'correct' && (
                    <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                      <span><strong>Tuyệt vời! (+15 điểm)</strong> Quy trình xử lý hoàn toàn chuẩn xác.</span>
                      <button
                        type="button"
                        onClick={goNextStage}
                        className="rounded-lg bg-emerald-400 px-3.5 py-1.5 font-black text-slate-950"
                      >
                        Chặng kế tiếp →
                      </button>
                    </div>
                  )}
                  {orderFeedback === 'wrong' && (
                    <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
                      Thứ tự chưa chuẩn. Gợi ý: luôn ưu tiên cảnh báo/cô lập nguy hiểm hoặc sơ cứu tức thời trước bước xử lý hậu kỳ. Bấm "Chọn lại" để thử lại!
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
                <strong className="text-slate-200">Ghi nhớ cốt lõi: </strong>
                {scenario.keyTakeaway}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
