import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useLabSkillsStore } from '../engine/labSkills';
import { useAppStore } from '../store/useAppStore';
import { uiText } from '../utils/uiText';

/** Non-blocking micro-banner celebrating new flame discoveries & unlocked lab skills */
export const SkillUnlockBanner = React.memo(function SkillUnlockBanner() {
  const recentUnlock = useLabSkillsStore(s => s.recentUnlock);
  const dismissUnlock = useLabSkillsStore(s => s.dismissUnlock);
  const language = useAppStore(s => s.language);
  const isPresentationMode = useAppStore(s => s.isPresentationMode);

  useEffect(() => {
    if (!recentUnlock) return;
    const timer = setTimeout(() => {
      dismissUnlock();
    }, 4200);
    return () => clearTimeout(timer);
  }, [recentUnlock, dismissUnlock]);

  if (!recentUnlock || isPresentationMode) return null;

  const vi = language !== 'en';

  return (
    <div
      data-testid="skill-unlock-banner"
      className="absolute top-14 left-3 z-[25] pointer-events-auto max-w-xs animate-in fade-in slide-in-from-left-4 duration-200"
    >
      <div className="flex items-center gap-2.5 rounded-2xl border border-amber-300/90 bg-white/95 px-3 py-2 text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.12)] backdrop-blur-xl">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-base shrink-0">
          {recentUnlock.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold text-amber-800 leading-tight truncate">
            {vi ? recentUnlock.title_vi : recentUnlock.title_en}
          </div>
          <div className="text-[10px] text-slate-600 leading-snug truncate">
            {vi ? recentUnlock.detail_vi : recentUnlock.detail_en}
          </div>
        </div>
        <button
          type="button"
          onClick={dismissUnlock}
          aria-label={vi ? uiText('Đóng thông báo kỹ năng') : 'Close skill notification'}
          className="p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
});
