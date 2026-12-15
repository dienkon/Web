import React, { useEffect } from 'react';
import { Award, Flame, Sparkles, X, RotateCcw, CheckCircle2 } from 'lucide-react';
import {
  useLabSkillsStore,
  SKILL_DOMAINS,
  FLAME_ATLAS_ENTRIES,
  LAB_BADGES,
  getLabRank,
} from '../engine/labSkills';
import { useAppStore } from '../store/useAppStore';
import { burnerIsBurning } from '../engine/burnerEnergy';
import { uiText } from '../utils/uiText';

/** Collapsible Lab Skills & Flame Spectrum Atlas Modal */
export function LabSkillsModal({ onClose }: { onClose: () => void }) {
  const xp = useLabSkillsStore(s => s.xp);
  const discoveredFlames = useLabSkillsStore(s => s.discoveredFlames);
  const unlockedBadges = useLabSkillsStore(s => s.unlockedBadges);
  const resetSkills = useLabSkillsStore(s => s.resetSkills);
  const language = useAppStore(s => s.language);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const vi = language !== 'en';
  const t = (en: string, viStr: string) => (vi ? viStr : en);

  const totalXp = Object.values(xp).reduce((sum, val) => sum + val, 0);
  const rank = getLabRank(totalXp);
  const rankPct = Math.min(
    100,
    Math.max(4, Math.round(((totalXp - rank.prevLevelXp) / Math.max(1, rank.nextLevelXp - rank.prevLevelXp)) * 100))
  );

  const runFlameSampleNow = (formula: string) => {
    const store = useAppStore.getState();
    let targetId = store.selectedBurnerId || store.burnerIds[0];
    if (!targetId) {
      store.addBurner();
      targetId = useAppStore.getState().burnerIds[0];
    }
    if (!targetId) return;
    const current = useAppStore.getState().burners[targetId];
    if (current && !burnerIsBurning(current)) {
      if ((current.fuelLevel_ml ?? 0) <= 0.1) store.refillBurner(targetId, 100);
      store.toggleBurner(targetId);
    }
    store.focusBurner(targetId);
    store.applyChemicalToBurner(targetId, formula, { source: 'quick' });
    onClose();
  };

  return (
    <div
      data-testid="lab-skills-modal"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/25 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86dvh] flex flex-col rounded-3xl border border-slate-200 bg-white text-slate-800 shadow-[0_24px_60px_rgba(15,23,42,0.16)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200/80 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 border border-amber-200 text-amber-700 shadow-xs">
              <Award size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t('3D Lab Skills & Flame Spectrum Atlas', uiText('Kĩ năng Thực hành 3D & Bảng phổ Ngọn lửa'))}
              </h2>
              <p className="text-xs text-slate-500">
                {t(`Level ${rank.level} · ${rank.title_en} (${totalXp} XP)`, uiText(`Cấp ${rank.level} · ${rank.title_vi} (${totalXp} XP)`))}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close skills panel', uiText('Đóng bảng kỹ năng'))}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
          {/* Overall Mastery Progress Bar */}
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-800">
                {vi ? rank.title_vi : rank.title_en}
              </span>
              <span className="font-mono text-slate-600 font-semibold">
                {totalXp} / {rank.nextLevelXp} XP
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200/90 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-sky-500 transition-all duration-300"
                style={{ width: `${rankPct}%` }}
              />
            </div>
          </div>

          {/* 5 Skill Domains */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('Practical Skill Domains', uiText('5 Nhóm kĩ năng phòng thí nghiệm'))}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SKILL_DOMAINS.map(domain => {
                const cur = xp[domain.id] ?? 0;
                const pct = Math.min(100, Math.round((cur / domain.maxXp) * 100));
                return (
                  <div key={domain.id} className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">{vi ? domain.name_vi : domain.name_en}</span>
                      <span className="font-mono text-[11px] font-semibold text-slate-600">{pct}%</span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-snug">
                      {vi ? domain.desc_vi : domain.desc_en}
                    </p>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: domain.accent }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Flame Spectrum Atlas Collection */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Flame size={13} className="text-amber-500" />
                {t('Flame Spectrum Atlas', uiText('Bộ sưu tập Phản ứng Ngọn lửa'))}
              </h3>
              <span className="text-xs font-mono font-bold text-amber-700">
                {discoveredFlames.length}/{FLAME_ATLAS_ENTRIES.length}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FLAME_ATLAS_ENTRIES.map(entry => {
                const unlocked = discoveredFlames.includes(entry.key);
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => runFlameSampleNow(entry.sampleFormula)}
                    className={`flex flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-all hover:scale-[1.03] cursor-pointer ${
                      unlocked
                        ? 'border-amber-300 bg-amber-50/70 shadow-xs'
                        : 'border-slate-200 bg-slate-50/75 opacity-85 hover:opacity-100 hover:border-slate-300 hover:bg-white'
                    }`}
                    title={t(`Click to test ${entry.sampleFormula} in the alcohol flame`, uiText(`Nhấn để thử ngay ${entry.sampleFormula} trong ngọn lửa`))}
                  >
                    <div
                      className="w-7 h-7 rounded-full border border-slate-300/80 flex items-center justify-center text-[11px] font-black mb-1.5"
                      style={{
                        backgroundColor: unlocked ? entry.colorHex : '#e2e8f0',
                        color: unlocked
                          ? (entry.colorHex === '#f8fafc' || entry.colorHex === '#fbbf24' || entry.colorHex === '#67e8f9' || entry.colorHex === '#84cc16' ? '#0f172a' : '#ffffff')
                          : '#475569',
                        boxShadow: unlocked ? `0 0 10px ${entry.colorHex}66` : 'none',
                      }}
                    >
                      {entry.symbol}
                    </div>
                    <div className="text-[10px] font-bold text-slate-800 leading-tight">
                      {vi ? entry.name_vi : entry.name_en}
                    </div>
                    <div className="text-[9px] font-mono text-slate-500 mt-0.5">
                      {unlocked ? entry.wavelengthLabel : `${t('Try', uiText('Thử'))} ${entry.sampleFormula}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Practical Skill Badges */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Sparkles size={13} className="text-sky-600" />
              {t('Lab Mastery Badges', uiText('Huy hiệu kĩ năng thực hành'))}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LAB_BADGES.map(badge => {
                const earned = unlockedBadges.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 ${
                      earned
                        ? 'border-emerald-200 bg-emerald-50/75 text-slate-900'
                        : 'border-slate-200/80 bg-slate-50/60 text-slate-500'
                    }`}
                  >
                    <span className={`text-xl ${earned ? '' : 'grayscale opacity-50'}`}>{badge.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <span className="truncate">{vi ? badge.title_vi : badge.title_en}</span>
                        {earned && <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />}
                      </div>
                      <p className="text-[10px] text-slate-500 leading-snug">
                        {vi ? badge.desc_vi : badge.desc_en}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-6 py-3 border-t border-slate-200/80 bg-slate-50/80 text-[11px] text-slate-500">
          <span>
            {t('Tip: Drag any chemical directly onto the alcohol burner flame!', uiText('Mẹo: Kéo bất kỳ hóa chất nào thả thẳng vào ngọn lửa đèn cồn!'))}
          </span>
          <button
            type="button"
            onClick={() => resetSkills()}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>{t('Reset progress', uiText('Đặt lại tiến độ'))}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
