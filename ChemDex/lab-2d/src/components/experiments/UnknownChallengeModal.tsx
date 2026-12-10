import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  FlaskConical,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { UNKNOWN_CHALLENGES, TubeReactionEffect } from '../../data/unknownChallenges';

interface UnknownChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STORAGE_KEY = 'chemdex:lab2d-unknown-completed:v1';

function loadCompleted(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const UnknownChallengeModal: React.FC<UnknownChallengeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [selectedReagentId, setSelectedReagentId] = useState<string>(
    UNKNOWN_CHALLENGES[0].reagents[0].id
  );
  // results[slot] = { reagentLabel, effect }
  const [tubeStates, setTubeStates] = useState<
    Record<string, { reagentLabel: string; effect: TubeReactionEffect }>
  >({});
  const [logs, setLogs] = useState<
    { slot: string; reagent: string; observation: string; equation?: string }[]
  >([]);
  const [guesses, setGuesses] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompleted());

  const challenge = UNKNOWN_CHALLENGES[challengeIdx];

  const choiceOptions = useMemo(() => {
    return [...challenge.bottles].sort((a, b) => a.name.localeCompare(b.name));
  }, [challenge]);

  if (!isOpen) return null;

  const switchChallenge = (idx: number) => {
    setChallengeIdx(idx);
    setSelectedReagentId(UNKNOWN_CHALLENGES[idx].reagents[0].id);
    setTubeStates({});
    setLogs([]);
    setGuesses({});
    setSubmitted(false);
    setShowHint(false);
  };

  const handleDropReagent = (slot: 'A' | 'B' | 'C' | 'D') => {
    const bottle = challenge.bottles.find((b) => b.slot === slot);
    const reagent = challenge.reagents.find((r) => r.id === selectedReagentId);
    if (!bottle || !reagent) return;
    const effect: TubeReactionEffect =
      challenge.reactions[reagent.id]?.[bottle.chemicalId] ?? {
        liquidColor: bottle.initialColor,
        observation: 'Không có hiện tượng rõ rệt.',
      };
    setTubeStates((prev) => ({
      ...prev,
      [slot]: { reagentLabel: reagent.formula, effect },
    }));
    setLogs((prev) => [
      {
        slot,
        reagent: `${reagent.label} (${reagent.formula})`,
        observation: effect.observation,
        equation: effect.equation,
      },
      ...prev.slice(0, 14),
    ]);
  };

  const allAnswered = challenge.bottles.every((b) => Boolean(guesses[b.slot]));
  const correctCount = challenge.bottles.filter((b) => guesses[b.slot] === b.chemicalId).length;
  const isPerfect = submitted && correctCount === challenge.bottles.length;

  const handleSubmit = () => {
    setSubmitted(true);
    if (correctCount === challenge.bottles.length && !completedIds.includes(challenge.id)) {
      const next = [...completedIds, challenge.id];
      setCompletedIds(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Thử thách Nhận biết Lọ mất nhãn"
    >
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-4 py-3 text-white sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm sm:text-base font-extrabold">
                Thử Thách Nhận Biết Lọ Mất Nhãn (Vô cơ &amp; Hữu cơ)
              </h2>
              <p className="text-[11px] text-blue-100">
                Chọn thuốc thử → Chạm từng ống nghiệm A, B, C, D để nhỏ giọt → Ghi nhận hiện tượng &amp; dán đúng nhãn!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              {completedIds.length}/{UNKNOWN_CHALLENGES.length} chặng
            </span>
            <button
              type="button"
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 hover:bg-white/25"
              aria-label="Đóng thử thách"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Challenge Selector Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2">
          {UNKNOWN_CHALLENGES.map((ch, idx) => {
            const done = completedIds.includes(ch.id);
            const active = idx === challengeIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => switchChallenge(idx)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : done
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                }`}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>Chặng {idx + 1}</span>
                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : ch.domain === 'Hữu cơ'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {ch.domain}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Prompt & Hint */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{challenge.title}</h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {challenge.description}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
              >
                <HelpCircle className="h-3.5 w-3.5" /> {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTubeStates({});
                  setLogs([]);
                  setSubmitted(false);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                title="Rửa sạch 4 ống nghiệm"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Rửa ống
              </button>
            </div>
          </div>

          {showHint && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs sm:text-sm text-amber-900">
              💡 {challenge.hint}
            </div>
          )}

          {/* Step 1: Reagent Dropper Bar */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              <Droplets className="h-4 w-4 text-blue-600" />
              Bước 1: Chọn ống nhỏ giọt thuốc thử
            </div>
            <div className="flex flex-wrap gap-2">
              {challenge.reagents.map((r) => {
                const active = r.id === selectedReagentId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReagentId(r.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold transition min-h-[42px] ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-500/25'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: r.color }}
                    />
                    <span>{r.label}</span>
                    <span className="font-mono text-[11px] text-slate-500">({r.formula})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: 4 Unlabeled Bottles & Visual Test Tubes */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Bước 2: Chạm nút "Nhỏ thuốc thử" vào từng ống nghiệm A, B, C, D và chọn tên chất tương ứng
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {challenge.bottles.map((bottle) => {
                const state = tubeStates[bottle.slot];
                const liquidBg = state ? state.effect.liquidColor : bottle.initialColor;
                const isRight = submitted && guesses[bottle.slot] === bottle.chemicalId;
                const isWrong = submitted && guesses[bottle.slot] !== bottle.chemicalId;

                return (
                  <div
                    key={bottle.slot}
                    className={`rounded-2xl border p-3.5 flex flex-col gap-3 transition ${
                      isRight
                        ? 'border-emerald-400 bg-emerald-50/50'
                        : isWrong
                          ? 'border-rose-400 bg-rose-50/50'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 font-mono text-sm font-black text-white">
                        {bottle.slot}
                      </span>
                      {state && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700">
                          + {state.reagentLabel}
                        </span>
                      )}
                    </div>

                    {/* Visual Test Tube */}
                    <div className="mx-auto flex flex-col items-center">
                      <div className="relative h-28 w-14 overflow-hidden rounded-b-full border-2 border-slate-400/80 bg-slate-100/70 shadow-inner">
                        {/* Silver mirror coating */}
                        {state?.effect.hasSilverMirror && (
                          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-r from-slate-300 via-white to-slate-400 opacity-90 border-t border-slate-400" />
                        )}
                        {/* Liquid */}
                        <div
                          className="absolute inset-x-0 bottom-0 h-16 transition-colors duration-500"
                          style={{
                            backgroundColor: liquidBg,
                            opacity: state?.effect.hasSilverMirror ? 0.35 : 0.9,
                          }}
                        />
                        {/* Precipitate */}
                        {state?.effect.precipitateColor && (
                          <div
                            className="absolute inset-x-1 bottom-1 h-5 rounded-b-full border border-slate-300/60 transition-all duration-500"
                            style={{ backgroundColor: state.effect.precipitateColor }}
                          />
                        )}
                        {/* Gas bubbles */}
                        {state?.effect.hasGas && (
                          <div className="absolute inset-0 flex items-center justify-around px-2">
                            <span className="h-2 w-2 rounded-full bg-white/90 border border-slate-400 animate-bounce" />
                            <span className="h-1.5 w-1.5 rounded-full bg-white/90 border border-slate-400 animate-ping" />
                            <span className="h-2 w-2 rounded-full bg-white/90 border border-slate-400 animate-bounce" />
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDropReagent(bottle.slot)}
                      className="w-full min-h-[40px] rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] px-3 py-2 text-xs font-extrabold text-white transition flex items-center justify-center gap-1.5"
                    >
                      <Droplets className="h-3.5 w-3.5" /> Nhỏ thuốc thử vào {bottle.slot}
                    </button>

                    <p className="min-h-[38px] rounded-lg bg-slate-50 p-2 text-[11px] text-slate-700 leading-snug">
                      {state ? state.effect.observation : 'Chưa thử mẫu này.'}
                    </p>

                    {/* Label assignment */}
                    <label className="block space-y-1">
                      <span className="text-[11px] font-bold text-slate-600">
                        Dán nhãn cho lọ {bottle.slot}:
                      </span>
                      <select
                        value={guesses[bottle.slot] ?? ''}
                        onChange={(e) => {
                          setGuesses((prev) => ({ ...prev, [bottle.slot]: e.target.value }));
                          setSubmitted(false);
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 min-h-[38px]"
                      >
                        <option value="">-- Chọn chất --</option>
                        {choiceOptions.map((opt) => (
                          <option key={opt.chemicalId} value={opt.chemicalId}>
                            {opt.formula} — {opt.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    {submitted && (
                      <div
                        className={`text-[11px] font-bold ${
                          isRight ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isRight ? '✓ Chính xác!' : `✗ Đáp án đúng: ${bottle.formula} (${bottle.name})`}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Submit & Debrief */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-xs sm:text-sm">
              {submitted ? (
                isPerfect ? (
                  <span className="font-extrabold text-emerald-700 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" /> Xuất sắc! Bạn đã nhận biết đúng 4/4 lọ mất nhãn!
                  </span>
                ) : (
                  <span className="font-bold text-rose-700">
                    Bạn trả lời đúng {correctCount}/4 lọ. Hãy xem giải thích và thử lại nhé!
                  </span>
                )
              ) : (
                <span className="text-slate-600">
                  Hãy dán nhãn đủ cả 4 lọ A, B, C, D rồi bấm kiểm tra.
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!allAnswered}
                onClick={handleSubmit}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Kiểm tra đáp án
              </button>
              {isPerfect && challengeIdx + 1 < UNKNOWN_CHALLENGES.length && (
                <button
                  type="button"
                  onClick={() => switchChallenge(challengeIdx + 1)}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-blue-700"
                >
                  Chặng tiếp theo →
                </button>
              )}
            </div>
          </div>

          {submitted && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs sm:text-sm text-blue-950 leading-relaxed">
              <strong>Tóm tắt sơ đồ nhận biết chuẩn: </strong>
              {challenge.debriefSummary}
            </div>
          )}

          {/* Observation Log */}
          {logs.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Nhật ký quan sát thí nghiệm ({logs.length} lần thử)
              </h4>
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
                {logs.map((entry, idx) => (
                  <div key={idx} className="py-1.5 flex flex-col gap-0.5">
                    <div>
                      <span className="font-mono font-black text-blue-700">Lọ {entry.slot}</span>{' '}
                      <span className="text-slate-500">+ {entry.reagent}:</span>{' '}
                      <span className="text-slate-800">{entry.observation}</span>
                    </div>
                    {entry.equation && (
                      <code className="text-[11px] text-emerald-700 font-mono">{entry.equation}</code>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
