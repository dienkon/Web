import React, { useState, useEffect } from 'react';
import { LAB_KEY_BINDINGS } from '../input/KeyMap';
import { useAppStore } from '../store/useAppStore';
import { HelpCircle, X, Keyboard, MousePointer } from 'lucide-react';

export const CheatSheet: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const lang = useAppStore(state => state.language);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') setIsOpen(false);
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {/* Floating help toggle button */}
      <button
        onClick={() => setIsOpen(true)}
        className="absolute bottom-3 left-3 z-20 bg-white/88 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/90 px-3 py-1.5 rounded-full shadow-xs backdrop-blur-md transition-all active:scale-95 flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer"
        title={lang === 'vi' ? 'Bảng phím tắt (?)' : 'Shortcuts Cheat-Sheet (?)'}
      >
        <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
        <span className="hidden sm:inline">{lang === 'vi' ? 'Phím tắt' : 'Shortcuts'}</span>
      </button>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/25 backdrop-blur-sm animate-in fade-in" onClick={() => setIsOpen(false)}>
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative text-slate-800" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setIsOpen(false)}
              aria-label={lang === 'vi' ? 'Đóng trợ giúp' : 'Close help'} className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 rounded-2xl bg-sky-50 text-sky-600 border border-sky-200">
                <Keyboard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {lang === 'vi' ? 'Bảng điều khiển phòng lab' : 'Lab Controls & Gestures'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'vi' ? 'Chuột, bàn phím và cảm ứng chuẩn xác' : 'Mouse, keyboard, and touch interaction parity'}
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {LAB_KEY_BINDINGS.map((binding, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                >
                  <span className="text-slate-700 font-medium">
                    {lang === 'vi' ? binding.action_vi : binding.action_en}
                  </span>
                  <kbd className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg font-mono text-sky-700 font-bold text-[11px] shadow-2xs">
                    {binding.key}
                  </kbd>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 flex justify-between items-center text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <MousePointer className="w-3.5 h-3.5 text-amber-500" />
                {lang === 'vi' ? 'Nhấp phải: Mở menu vòng tròn' : 'Right-click: Radial context menu'}
              </span>
              <span>{lang === 'vi' ? 'Nhấn Esc hoặc ? để đóng' : 'Press Esc or ? to close'}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
