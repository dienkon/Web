import React, { useMemo, useRef } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  FlaskConical,
  GripVertical,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { UNKNOWN_CHALLENGES } from '../../data/unknownChallenges';
import { useUnknownWorkbenchStore } from '../../store/useUnknownWorkbenchStore';
import { usePointerDragStore } from '../../store/usePointerDragStore';
import { useLabStore } from '../../store/useLabStore';

/**
 * Floating non-blocking Interactive 2D Workbench HUD for the Unlabeled Bottles game.
 * Lets learners physically drag & drop diagnostic reagents directly onto Lọ A, B, C, D
 * on the live 2D Lab Workbench, observe precipitates/gas/color/silver mirror, log clues,
 * and assign identities right inside Lab 2D.
 */
export const UnknownWorkbenchHUD: React.FC = () => {
  const {
    activeChallengeId,
    vesselIdsBySlot,
    clues,
    guesses,
    submitted,
    showHint,
    panelExpanded,
    completedIds,
    launchChallengeOnBench,
    refillMysteryVessels,
    applyReagentToMysteryVessel,
    setGuess,
    setShowHint,
    setPanelExpanded,
    submitGuesses,
    exitChallenge,
  } = useUnknownWorkbenchStore();

  const selectedEquipmentId = useLabStore((s) => s.selectedEquipmentId);
  const equipment = useLabStore((s) => s.equipment);
  const suppressClickRef = useRef(false);

  const challengeIndex = useMemo(
    () => UNKNOWN_CHALLENGES.findIndex((c) => c.id === activeChallengeId),
    [activeChallengeId]
  );
  const challenge = challengeIndex >= 0 ? UNKNOWN_CHALLENGES[challengeIndex] : null;

  const choiceOptions = useMemo(() => {
    if (!challenge) return [];
    return [...challenge.bottles].sort((a, b) => a.name.localeCompare(b.name));
  }, [challenge]);

  if (!challenge) return null;

  const answeredCount = challenge.bottles.filter((b) => Boolean(guesses[b.slot])).length;
  const allAnswered = answeredCount === challenge.bottles.length;
  const correctCount = challenge.bottles.filter((b) => guesses[b.slot] === b.chemicalId).length;
  const isPerfect = submitted && correctCount === challenge.bottles.length;

  const selectedVessel = selectedEquipmentId ? equipment[selectedEquipmentId] : null;
  const targetMysteryVesselId = selectedVessel?.mysterySlot
    ? selectedVessel.id
    : vesselIdsBySlot.A ?? null;

  const startReagentDrag = (
    reagent: (typeof challenge.reagents)[number],
    e: React.PointerEvent
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    const dragStore = usePointerDragStore.getState();
    dragStore.startDrag(
      {
        kind: 'unknown_reagent',
        reagentId: reagent.id,
        formula: reagent.formula,
        label: reagent.label,
        colorHex: reagent.color,
      },
      e.clientX,
      e.clientY
    );

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
    const onMove = (ev: PointerEvent) => {
      usePointerDragStore.getState().moveDrag(ev.clientX, ev.clientY);
    };
    const onCancel = () => {
      cleanup();
      usePointerDragStore.getState().clearDrag();
    };
    const onUp = (ev: PointerEvent) => {
      cleanup();
      const st = usePointerDragStore.getState();
      if (st.activeDrag && st.isDraggingMoved) {
        suppressClickRef.current = true;
        window.dispatchEvent(
          new CustomEvent('chemdex:pointer-drop', {
            detail: { payload: st.activeDrag, clientX: ev.clientX, clientY: ev.clientY },
          })
        );
      }
      st.clearDrag();
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  return (
    <div
      className="absolute inset-x-2 sm:inset-x-3 top-2 z-30 pointer-events-none flex flex-col gap-2"
      data-unknown-hud="true"
    >
      {/* Top Mission Control Strip + Draggable Reagent Dock */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto rounded-2xl border border-indigo-400/50 bg-white/95 shadow-xl backdrop-blur-md overflow-hidden"
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-3 py-2 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <FlaskConical className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-[13px] font-extrabold truncate">
              {challenge.title}
            </span>
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
              <Trophy className="w-3 h-3 text-amber-300" />
              {completedIds.length}/{UNKNOWN_CHALLENGES.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              aria-label="Chọn chặng Lọ mất nhãn"
              value={challenge.id}
              onChange={(e) => launchChallengeOnBench(e.target.value)}
              className="rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 px-2 py-1 text-[11px] font-bold text-white outline-none cursor-pointer [&>option]:text-slate-900"
            >
              {UNKNOWN_CHALLENGES.map((c, idx) => (
                <option key={c.id} value={c.id}>
                  Chặng {idx + 1} ({c.domain}) {completedIds.includes(c.id) ? '✓' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={refillMysteryVessels}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2 py-1 text-[11px] font-bold cursor-pointer"
              title="Rót lại 4 mẫu sạch như ban đầu (vẫn giữ nhật ký & đáp án đã chọn)"
            >
              <RefreshCw className="w-3 h-3" />
              <span className="hidden sm:inline">Mẫu mới</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-400/25 hover:bg-amber-400/40 px-2 py-1 text-[11px] font-bold text-amber-100 cursor-pointer"
              title="Xem gợi ý hóa học"
            >
              <HelpCircle className="w-3 h-3" />
              <span className="hidden sm:inline">Gợi ý</span>
            </button>
            <button
              type="button"
              onClick={() => setPanelExpanded(!panelExpanded)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/90 hover:bg-emerald-400 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs cursor-pointer"
              title={panelExpanded ? 'Thu gọn bảng dán nhãn để thao tác rộng trên bàn Lab' : 'Mở bảng dán nhãn & kiểm tra đáp án'}
            >
              {panelExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{panelExpanded ? 'Thu gọn' : `🏷️ Dán nhãn (${answeredCount}/4)`}</span>
            </button>
            <button
              type="button"
              onClick={exitChallenge}
              className="inline-flex items-center justify-center rounded-lg bg-white/15 hover:bg-rose-500/80 p-1 cursor-pointer"
              title="Thoát chế độ Lọ mất nhãn"
              aria-label="Thoát chế độ Lọ mất nhãn"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Draggable Reagent Bar (Always visible so users can drag & drop freely onto bench bottles!) */}
        <div className="px-3 py-2 flex flex-wrap items-center gap-2 border-b border-slate-200/80 bg-slate-50/95">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-700 uppercase tracking-wide shrink-0">
            <Droplets className="w-3.5 h-3.5" />
            Kéo thả thuốc thử vào Lọ A–D:
          </span>

          <div className="flex flex-wrap items-center gap-1.5 flex-1">
            {challenge.reagents.map((reagent) => (
              <button
                key={reagent.id}
                type="button"
                onPointerDown={(e) => startReagentDrag(reagent, e)}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  if (targetMysteryVesselId) {
                    applyReagentToMysteryVessel(targetMysteryVesselId, reagent.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white hover:border-blue-500 hover:shadow-sm px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-grab active:cursor-grabbing select-none touch-none transition"
                title={`Kéo thả ${reagent.label} (${reagent.formula}) lên Lọ A/B/C/D trên bàn — hoặc bấm để nhỏ vào lọ đang chọn`}
              >
                <GripVertical className="w-3 h-3 text-slate-400" />
                <span
                  className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                  style={{ backgroundColor: reagent.color }}
                />
                <span>{reagent.label}</span>
                <span className="font-mono text-[10.5px] text-blue-700">({reagent.formula})</span>
              </button>
            ))}
          </div>

          <span className="hidden xl:inline text-[11px] text-slate-500">
            Mẹo: Kéo thả thuốc thử trên hoặc từ Kho bên trái trực tiếp vào từng cốc trên bàn!
          </span>
        </div>

        {showHint && (
          <div className="px-3 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-medium">
            💡 {challenge.hint}
          </div>
        )}

        {/* Collapsible Label Assignment & Live Clue Matrix */}
        {panelExpanded && (
          <div className="p-2.5 sm:p-3 space-y-2.5 max-h-[42dvh] overflow-y-auto bg-white">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {challenge.bottles.map((bottle) => {
                const vid = vesselIdsBySlot[bottle.slot];
                const eq = vid ? equipment[vid] : null;
                const isRight = submitted && guesses[bottle.slot] === bottle.chemicalId;
                const isWrong = submitted && guesses[bottle.slot] !== bottle.chemicalId;
                const latestClue = clues.find((c) => c.slot === bottle.slot);

                return (
                  <div
                    key={bottle.slot}
                    className={`rounded-xl border p-2 flex flex-col gap-1.5 transition ${
                      isRight
                        ? 'border-emerald-400 bg-emerald-50/70'
                        : isWrong
                          ? 'border-rose-400 bg-rose-50/70'
                          : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-indigo-700">
                        <span className="inline-grid h-5 w-5 place-items-center rounded-md bg-indigo-600 text-white text-[11px]">
                          {bottle.slot}
                        </span>
                        <span>Lọ {bottle.slot}</span>
                      </span>
                      {eq?.mysteryLastPhenomenon && (
                        <span className="text-[10px] font-bold text-sky-700 truncate max-w-[110px]" title={eq.mysteryLastPhenomenon}>
                          Đã thử ✓
                        </span>
                      )}
                    </div>

                    <select
                      aria-label={`Dán nhãn cho Lọ ${bottle.slot}`}
                      value={guesses[bottle.slot] ?? ''}
                      onChange={(e) => setGuess(bottle.slot, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11.5px] font-bold text-slate-900 outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="">-- Chọn chất --</option>
                      {choiceOptions.map((opt) => (
                        <option key={opt.chemicalId} value={opt.chemicalId}>
                          {opt.formula} — {opt.name}
                        </option>
                      ))}
                    </select>

                    <p className="text-[10.5px] text-slate-600 leading-snug line-clamp-2 min-h-[28px]">
                      {latestClue
                        ? `+ ${latestClue.reagentFormula}: ${latestClue.observation}`
                        : 'Kéo thuốc thử vào cốc này trên bàn Lab để quan sát hiện tượng.'}
                    </p>

                    {submitted && (
                      <div
                        className={`text-[10.5px] font-extrabold ${
                          isRight ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isRight ? '✓ Chính xác!' : `✗ Đáp án: ${bottle.formula} (${bottle.name})`}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Action & Result Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
              <div className="text-xs font-semibold">
                {submitted ? (
                  isPerfect ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-extrabold">
                      <Sparkles className="w-4 h-4" />
                      Xuất sắc! Bạn đã giải mã đúng 4/4 lọ mất nhãn trên bàn Lab 2D!
                    </span>
                  ) : (
                    <span className="text-rose-700 font-bold">
                      Đúng {correctCount}/4 lọ — xem sơ đồ suy luận bên dưới hoặc nhấn "Mẫu mới" để thử lại!
                    </span>
                  )
                ) : (
                  <span className="text-slate-600">
                    {clues.length > 0
                      ? `Đã ghi nhận ${clues.length} phép thử thực nghiệm trên bàn Lab.`
                      : challenge.description}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={submitGuesses}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Kiểm tra đáp án
                </button>
                {isPerfect && challengeIndex + 1 < UNKNOWN_CHALLENGES.length && (
                  <button
                    type="button"
                    onClick={() => launchChallengeOnBench(UNKNOWN_CHALLENGES[challengeIndex + 1].id)}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                  >
                    Chặng tiếp theo →
                  </button>
                )}
              </div>
            </div>

            {submitted && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs text-blue-950 leading-relaxed space-y-1">
                <div>
                  <strong>Sơ đồ suy luận chuẩn:</strong> {challenge.debriefSummary}
                </div>
                {clues.some((c) => c.equation) && (
                  <div className="pt-1 border-t border-blue-200/70 space-y-0.5">
                    {Array.from(
                      new Set(clues.filter((c) => c.equation).map((c) => c.equation!))
                    ).map((eq) => (
                      <div key={eq} className="font-mono text-[11px] text-emerald-800 font-bold">
                        • {eq}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
