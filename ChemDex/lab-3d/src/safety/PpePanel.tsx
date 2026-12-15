import React, { useState, useEffect } from 'react';
import { ppeService, PPEState, PPEItem } from './Ppe';
import { useAppStore } from '../store/useAppStore';
import { ShieldCheck, ShieldAlert, Eye, Droplet, Sparkles, RefreshCw } from 'lucide-react';

export const PpePanel: React.FC = () => {
  const [ppe, setPpe] = useState<PPEState>(ppeService.getState());
  const lang = useAppStore(state => state.language);

  useEffect(() => {
    return ppeService.subscribe(s => setPpe(s));
  }, []);

  const items: Array<{ key: PPEItem; label_vi: string; label_en: string }> = [
    { key: 'goggles', label_vi: 'Kính bảo hộ', label_en: 'Safety Goggles' },
    { key: 'gloves', label_vi: 'Găng tay', label_en: 'Nitrile Gloves' },
    { key: 'labCoat', label_vi: 'Áo blu', label_en: 'Lab Coat' },
  ];

  return (
    <>
      {/* Eye Irritation Screen Overlay (Safe Capped Blur/Tear Vignette) */}
      {ppe.eyeIrritation && (
        <div 
          className="fixed inset-0 pointer-events-none z-40 transition-opacity duration-300"
          style={{
            background: 'radial-gradient(circle at center, transparent 40%, rgba(225, 29, 72, 0.25) 100%)',
            backdropFilter: `blur(${Math.round(ppe.eyeIrritationIntensity * 4)}px)`
          }}
        >
          <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-auto bg-white/95 border-2 border-rose-400 text-rose-900 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 backdrop-blur-md animate-bounce">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <div className="text-xs">
              <p className="font-bold text-rose-900">
                {lang === 'vi' ? 'Hóa chất bắn vào mắt! (Chưa đeo kính)' : 'Chemical Eye Splash! (No goggles)'}
              </p>
              <p className="text-[11px] text-rose-700">
                {lang === 'vi' ? 'Hãy dùng bồn rửa mắt cấp cứu ngay.' : 'Rinse immediately at emergency eye-wash.'}
              </p>
            </div>
            <button
              onClick={() => ppeService.rinseAtEyeWash()}
              className="ml-2 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs shadow-sm transition-colors cursor-pointer"
            >
              {lang === 'vi' ? 'Rửa mắt (Eye Wash)' : 'Rinse Eyes'}
            </button>
          </div>
        </div>
      )}

      {/* Skin exposure notification */}
      {ppe.skinExposure && (
        <div className="fixed bottom-24 left-6 z-40 bg-white/95 border-2 border-amber-400 text-amber-950 px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2.5 backdrop-blur-md">
          <Droplet className="w-4 h-4 text-amber-600 animate-pulse" />
          <div className="text-xs">
            <span className="font-bold">
              {lang === 'vi' ? 'Dính hóa chất lên tay!' : 'Skin Contact Alert!'}
            </span>
            <span className="text-[11px] text-amber-700 ml-1.5">
              ({ppe.exposedChemical || 'Chemical'})
            </span>
          </div>
          <button
            onClick={() => ppeService.washHands()}
            className="ml-2 px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg text-[11px] transition-colors cursor-pointer"
          >
            {lang === 'vi' ? 'Rửa tay' : 'Wash Hands'}
          </button>
        </div>
      )}

      {/* PPE Status & Toggle Dock */}
      <div className="fixed top-3 left-44 z-30 flex items-center gap-1.5 bg-white/95 backdrop-blur-md border border-slate-200/95 p-1.5 rounded-2xl shadow-md">
        <div className="px-2 py-1 text-[11px] font-semibold text-slate-600 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
          <span className="hidden md:inline">PPE</span>
        </div>

        {items.map(({ key, label_vi, label_en }) => {
          const equipped = ppe[key];
          return (
            <button
              key={key}
              onClick={() => ppeService.toggleItem(key)}
              title={lang === 'vi' ? label_vi : label_en}
              className={`px-2.5 py-1 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                equipped
                  ? 'bg-sky-50 text-sky-800 border border-sky-200 shadow-2xs'
                  : 'bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200/80'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${equipped ? 'bg-sky-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>{lang === 'vi' ? label_vi : label_en}</span>
            </button>
          );
        })}
      </div>
    </>
  );
};
