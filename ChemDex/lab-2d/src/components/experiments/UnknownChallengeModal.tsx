import React, { useMemo } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  Play,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { UNKNOWN_CHALLENGES } from '../../data/unknownChallenges';
import { useUnknownWorkbenchStore } from '../../store/useUnknownWorkbenchStore';

interface UnknownChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Stage Launcher Modal for Interactive 2D Workbench Unlabeled-Bottle Challenges.
 * Selecting any stage spawns the 4 unlabeled bottles (Lọ A, B, C, D) directly onto the
 * interactive 2D Lab Workbench where learners drag & drop reagents, dip Litmus strips,
 * heat vessels, observe real precipitates/gas/silver mirror, and deduce every identity.
 */
export const UnknownChallengeModal: React.FC<UnknownChallengeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const completedIds = useUnknownWorkbenchStore((s) => s.completedIds);
  const activeChallengeId = useUnknownWorkbenchStore((s) => s.activeChallengeId);
  const launchChallengeOnBench = useUnknownWorkbenchStore((s) => s.launchChallengeOnBench);

  const grouped = useMemo(
    () => ({
      inorganic: UNKNOWN_CHALLENGES.filter((c) => c.domain === 'Vô cơ'),
      organic: UNKNOWN_CHALLENGES.filter((c) => c.domain === 'Hữu cơ'),
    }),
    []
  );

  if (!isOpen) return null;

  const startStage = (challengeId: string) => {
    launchChallengeOnBench(challengeId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Chọn chặng Nhận biết Lọ mất nhãn trên bàn Lab 2D"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-5 py-4 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base sm:text-lg font-extrabold">
                Nhận Biết Lọ Mất Nhãn — Tương Tác Trực Tiếp Trên Bàn Lab 2D
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Đưa 4 lọ bí ẩn A, B, C, D lên bàn thí nghiệm 2D · Kéo thả thuốc thử trực tiếp, quan sát kết tủa / khí / gương bạc &amp; suy luận!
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
              className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              aria-label="Đóng cửa sổ"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs sm:text-sm text-sky-950 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <strong>Trải nghiệm thực hành thật trên bàn 2D:</strong> Khi bắt đầu một chặng, 4 lọ hóa chất mất nhãn (A, B, C, D) sẽ xuất hiện ngay trên bàn thí nghiệm. Bạn kéo thả thuốc thử từ khay nhiệm vụ hoặc từ Kho hóa chất bên trái trực tiếp vào từng lọ, dùng Giấy quỳ tím, Đèn Bunsen để quan sát hiện tượng thực và dán đúng nhãn!
            </div>
          </div>

          {[
            { label: 'Phần I · Hóa học Vô cơ (4 chặng)', items: grouped.inorganic },
            { label: 'Phần II · Hóa học Hữu cơ 11–12 (2 chặng)', items: grouped.organic },
          ].map((section) => (
            <section key={section.label} className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {section.label}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {section.items.map((ch) => {
                  const done = completedIds.includes(ch.id);
                  const isActive = activeChallengeId === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-2xl border p-4 flex flex-col gap-2.5 transition ${
                        isActive
                          ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20'
                          : done
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              ch.domain === 'Hữu cơ'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-sky-100 text-sky-700'
                            }`}
                          >
                            {ch.level}
                          </span>
                          {done && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                              <CheckCircle2 className="w-3 h-3" /> Đã hoàn thành
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono font-bold text-slate-400">
                          {ch.reagents.length} thuốc thử
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                        {ch.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed flex-1">
                        {ch.description}
                      </p>

                      <div className="flex flex-wrap gap-1">
                        {ch.reagents.map((r) => (
                          <span
                            key={r.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[10.5px] font-mono font-semibold text-slate-700"
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-slate-300"
                              style={{ backgroundColor: r.color }}
                            />
                            {r.formula}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => startStage(ch.id)}
                        className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] px-3.5 py-2.5 text-xs font-extrabold text-white shadow-xs transition cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{isActive ? 'Đang chơi — Khởi động lại trên bàn 2D' : 'Vào bàn Lab 2D thực hành kéo thả'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
