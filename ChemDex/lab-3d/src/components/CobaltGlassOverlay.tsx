import React from 'react';
import { Eye, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { uiText } from '../utils/uiText';

/**
 * Optical Cobalt Blue Glass viewing lens overlay.
 * Allows students to observe K+ violet flame emission cleanly while filtering out 589 nm Na+ yellow glare.
 */
export const CobaltGlassOverlay = React.memo(function CobaltGlassOverlay() {
  const active = useAppStore(s => s.cobaltGlassActive);
  const language = useAppStore(s => s.language);

  if (!active) return null;

  const vi = language !== 'en';

  return (
    <div
      data-testid="cobalt-glass-overlay"
      className="absolute inset-0 z-[15] pointer-events-none select-none overflow-hidden"
    >
      {/* Authentic cobalt-blue optical glass transmission filter & lens rim */}
      <div
        className="w-full h-full transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle at 50% 52%, rgba(29, 78, 216, 0.22) 0%, rgba(30, 58, 138, 0.42) 58%, rgba(15, 23, 66, 0.78) 100%)',
          boxShadow: 'inset 0 0 110px rgba(30, 64, 175, 0.65), inset 0 0 0 3px rgba(99, 102, 241, 0.45)',
          mixBlendMode: 'multiply',
        }}
      />

      {/* Subtle glass highlight streak */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background: 'linear-gradient(125deg, rgba(165, 180, 252, 0.35) 0%, transparent 32%, transparent 68%, rgba(99, 102, 241, 0.25) 100%)',
        }}
      />

      {/* Top informational status pill with quick exit */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-auto">
        <div className="flex items-center gap-2 rounded-full border border-indigo-200 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-indigo-900 shadow-lg backdrop-blur-xl">
          <Eye size={13} className="text-indigo-600 animate-pulse" />
          <span>
            {vi
              ? uiText('Kính lọc Coban · Hấp thụ ánh vàng 589 nm Na⁺ · Soi rõ tím K⁺')
              : 'Cobalt Blue Glass Filter · Absorbing 589 nm Na⁺ · Unmasking K⁺ Lilac'}
          </span>
          <button
            type="button"
            onClick={() => useAppStore.getState().toggleCobaltGlass()}
            className="ml-1 inline-flex items-center gap-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700 cursor-pointer"
          >
            <span>{vi ? uiText('Tắt') : 'Off'} (C)</span>
            <X size={11} />
          </button>
        </div>
      </div>
    </div>
  );
});
