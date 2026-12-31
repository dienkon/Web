import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../store/useStore';
import { vi } from '../../i18n/vi';
import {
  AlertOctagon, ArrowRight, Atom, BookOpen, Check, ChevronDown, Compass, ExternalLink, Maximize2,
  Gamepad2, GraduationCap, Map as MapIcon, Play, RotateCcw, Settings, ShieldAlert, ShieldCheck, Sparkles,
  User, Zap,
} from 'lucide-react';
import { requestLandscapeFullscreen } from '../../systems/device/useOrientationGate';
import { ConfirmPopup } from './ConfirmPopup';
import { INITIAL_TASKS } from '../../data/tasks';
import { RESCUE_MISSIONS } from '../../rescue3d/rescue3dMissions';
import { useRescue3DStore } from '../../rescue3d/useRescue3DStore';

const MODES = [
  { id: 'learn', label: vi.menu.modeLearn, eyebrow: 'Làm quen', desc: 'Chỉ dẫn từng bước, tự do luyện tập', icon: GraduationCap },
  { id: 'challenge', label: vi.menu.modeChallenge, eyebrow: 'Tình huống', desc: 'Sự cố phát sinh và giới hạn lỗi', icon: Zap },
  { id: 'exam', label: vi.menu.modeExam, eyebrow: 'Đánh giá', desc: 'Chấm điểm và cấp chứng nhận', icon: ShieldCheck },
] as const;

interface StartScreenProps {
  onEnterLandscape?: () => Promise<void>;
  onOpenRescue?: () => void;
  onOpenRescue2d?: () => void;
  onOpenIncompatible?: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  onEnterLandscape = requestLandscapeFullscreen,
  onOpenRescue,
  onOpenRescue2d,
  onOpenIncompatible,
}) => {
  const startGame = useStore((s) => s.startGame);
  const resumeGame = useStore((s) => s.resumeGame);
  const gameMode = useStore((s) => s.gameMode);
  const setGameMode = useStore((s) => s.setGameMode);
  const setShowRulesList = useStore((s) => s.setShowRulesList);
  const setShowCharacterCreator = useStore((s) => s.setShowCharacterCreator);
  const setShowSettings = useStore((s) => s.setShowSettings);
  const character = useStore((s) => s.character);
  const reduceMotion = useStore((s) => s.settings.reduceMotion);
  const rescueCompletedCount = useRescue3DStore((s) => s.progress.completedMissionIds.length);
  const [hasSave, setHasSave] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [showModeSelect, setShowModeSelect] = useState(false);
  const selectedMode = MODES.find((mode) => mode.id === gameMode) ?? MODES[0];
  const SelectedModeIcon = selectedMode.icon;

  useEffect(() => {
    try { setHasSave(Boolean(localStorage.getItem('labSafetySave'))); }
    catch { setHasSave(false); }
  }, []);

  const handleStart = () => {
    if (hasSave) setConfirmNew(true); else startGame();
  };

  return (
    <div className="start-shell absolute inset-0 z-20 overflow-y-auto select-none pointer-events-auto" data-ui>
      {confirmNew && <ConfirmPopup title="Bắt đầu lượt mới?" message="Lượt mới sẽ thay thế tiến trình đang lưu trên máy này." onClose={()=>setConfirmNew(false)} onConfirm={()=>{setConfirmNew(false);startGame();}}/>}
      <div className="start-grid absolute inset-0" aria-hidden="true" />
      <div className="start-vignette absolute inset-0" aria-hidden="true" />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 min-h-full p-4 sm:p-6 lg:p-8 flex flex-col"
      >
        <header className="flex items-center justify-between pointer-events-auto">
          <a href="/" className="group inline-flex items-center gap-3" aria-label="Về trang chủ ChemDex">
            <span className="relative grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white/95 text-cyan-600 shadow-sm backdrop-blur-none">
              <img src={new URL("../../../../assets/icon/chemdex-64.png", import.meta.url).href} alt="" width="40" height="40" className="rounded-xl" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-slate-950 bg-emerald-400" />
            </span>
            <span>
              <strong className="block text-sm font-black tracking-[0.16em] text-slate-800">CHEMDEX</strong>
              <span className="block text-[9px] font-bold uppercase tracking-[0.22em] text-cyan-700">An toàn thí nghiệm</span>
            </span>
          </a>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setShowCharacterCreator(true)} className="start-icon-button group w-auto gap-2 px-3" aria-label="Tùy chỉnh nhân vật">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-cyan-300/15 text-cyan-700"><User className="h-3.5 w-3.5" /></span>
              <span className="hidden max-w-28 truncate text-xs font-bold text-slate-800 sm:block">{character.name}</span>
            </button>
            <button type="button" onClick={() => setShowSettings(true)} className="start-icon-button" aria-label="Cài đặt"><Settings className="h-4 w-4" /></button>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 items-center py-2 sm:py-4">
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, x: -28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto w-full max-w-[560px]"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-cyan-800 backdrop-blur-none">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" /></span>
              Thực hành xử lý tình huống
            </div>

            <div className="mb-3">
              <p className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-700"><Atom className="h-3.5 w-3.5" />2 Chế độ 3D độc lập</p>
              <h1 className="max-w-[560px] text-[clamp(2rem,4.4vw,3.55rem)] font-black leading-[0.95] tracking-[-0.05em] text-slate-800">AN TOÀN PHÒNG LAB<span className="text-cyan-600">.</span></h1>
              <p className="mt-2 max-w-[500px] text-xs sm:text-sm font-medium leading-5 text-slate-600">Chọn giữa <strong className="text-slate-800">Học Quy Tắc An Toàn</strong> theo từng chặng hoặc bước ngay vào <strong className="text-amber-700">Game 3D Giải Cứu Phòng Lab</strong> góc nhìn thứ nhất với hệ model &amp; hiệu ứng thực tế.</p>
            </div>

            {/* MODE 1: Học Quy Tắc An Toàn (5-stage guided 3D academy) */}
            <div className="mb-3.5 rounded-3xl border border-cyan-200/90 bg-white/92 p-4 shadow-sm backdrop-blur-none">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-cyan-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">Chế độ 1</span>
                  <strong className="text-sm font-black text-slate-800">Học Quy Tắc An Toàn (3D)</strong>
                </div>
                <span className="font-mono text-[10px] font-bold text-cyan-700">05 chặng · {INITIAL_TASKS.length} thao tác</span>
              </div>

              <div className="relative mb-2.5">
                <button type="button" onClick={() => setShowModeSelect((value) => !value)} aria-expanded={showModeSelect} className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-2.5 text-left transition hover:border-cyan-300">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-cyan-300/30 bg-cyan-100/70 text-cyan-700"><SelectedModeIcon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-cyan-700">Hình thức · {selectedMode.eyebrow}</span>
                    <strong className="block truncate text-xs font-extrabold text-slate-800">{selectedMode.label} — {selectedMode.desc}</strong>
                  </span>
                  <ChevronDown className={`h-4 w-4 text-slate-600 transition-transform ${showModeSelect ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {showModeSelect && (
                    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-30 grid gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg sm:grid-cols-3">
                      {MODES.map((mode) => {
                        const Icon = mode.icon;
                        const selected = mode.id === gameMode;
                        return (
                          <button key={mode.id} type="button" onClick={() => { setGameMode(mode.id); setShowModeSelect(false); }} className={`rounded-xl border p-3 text-left transition ${selected ? 'border-cyan-400 bg-cyan-50' : 'border-slate-100 bg-slate-50/70 hover:border-slate-300'}`}>
                            <div className="mb-1.5 flex items-center justify-between"><Icon className={`h-4 w-4 ${selected ? 'text-cyan-700' : 'text-slate-600'}`} />{selected && <Check className="h-3.5 w-3.5 text-emerald-700" />}</div>
                            <strong className="block text-xs font-extrabold text-slate-800">{mode.label}</strong>
                            <span className="mt-1 block text-[9px] leading-4 text-slate-600">{mode.desc}</span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={handleStart} className="start-primary group flex min-h-12 flex-1 items-center justify-between rounded-2xl px-4 text-left">
                  <span><span className="block text-[9px] font-black uppercase tracking-[0.16em] text-cyan-950/65">Học theo quy trình chuẩn</span><strong className="text-sm font-black text-cyan-950">{hasSave ? 'Lượt chơi mới' : vi.menu.start}</strong></span>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-cyan-100 text-slate-800 transition-transform group-hover:translate-x-1"><Play className="h-4 w-4 fill-current" /></span>
                </button>
                {hasSave && <button type="button" onClick={resumeGame} className="start-secondary flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 text-xs font-extrabold text-slate-800"><RotateCcw className="h-4 w-4 text-emerald-700" />{vi.menu.continue}</button>}
              </div>
            </div>

            {/* MODE 2: Game 3D Giải Cứu Phòng Lab (Standalone 3D Action Game!) */}
            <div className="mb-3.5 rounded-3xl border-2 border-amber-400/85 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/90 p-4 text-white shadow-lg">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-gradient-to-r from-amber-400 to-rose-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">Chế độ 2 · Góc nhìn thứ nhất FPS</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[9px] font-black text-cyan-200"><MapIcon className="h-2.5 w-2.5" />Lab 20×15m · P.A.S.S</span>
                </div>
                <span className="font-mono text-[10px] font-bold text-amber-300">{rescueCompletedCount}/{RESCUE_MISSIONS.length} màn hoàn thành</span>
              </div>

              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 text-white shadow-md">
                  <ShieldAlert className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-white">Giải Cứu Phòng Thí Nghiệm 3D (FPS)</h2>
                  <p className="mt-0.5 text-[11px] sm:text-xs leading-relaxed text-slate-300">
                    Nhập vai góc nhìn thứ nhất trong phòng Lab chuẩn 20×15m: cầm Bình CO₂ quét gốc lửa Ethanol, xúc Cát khô dập cháy Na, rắc NaHCO₃ trung hòa H₂SO₄ đặc, phủ S₈ khóa Hg &amp; hạ kính Tủ Hút Cl₂!
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-open-rescue3d="true"
                  onClick={() => onOpenRescue?.()}
                  className="group flex min-h-11 flex-1 items-center justify-between rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-4 text-left text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="h-4 w-4" />
                    <strong className="text-xs sm:text-sm font-black">Vào Game 3D Giải Cứu Phòng Lab</strong>
                  </span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
                {onOpenRescue2d && (
                  <button
                    type="button"
                    onClick={onOpenRescue2d}
                    className="rounded-2xl border border-slate-700 bg-slate-800/80 px-3 py-2.5 text-[11px] font-bold text-slate-200 hover:border-amber-400/60 hover:text-white"
                    title="Chế độ trắc nghiệm tình huống nhanh dạng thẻ 2D"
                  >
                    Trắc nghiệm 2D
                  </button>
                )}
              </div>
            </div>

            {/* Auxiliary quick safety tools */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenIncompatible?.()}
                className="group flex items-center gap-3 rounded-2xl border border-rose-200 bg-white/90 p-3 text-left shadow-sm transition hover:border-rose-400 active:scale-[0.99]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm">
                  <AlertOctagon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-xs font-black text-slate-800">Các Cặp Hóa Chất Kỵ Nhau</strong>
                  <span className="block text-[10px] text-slate-600">Tra cứu tương kỵ &amp; cảnh báo GHS</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowRulesList(true)}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 p-3 text-left shadow-sm transition hover:border-cyan-400 active:scale-[0.99]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-100 text-cyan-700">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-xs font-black text-slate-800">Sổ Tay Quy Tắc An Toàn</strong>
                  <span className="block text-[10px] text-slate-600">Đọc nhanh quy chuẩn phòng lab</span>
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void onEnterLandscape()}
              className="mt-2.5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-3.5 text-xs font-extrabold text-slate-700 transition hover:border-cyan-300 hover:text-cyan-800 active:scale-[0.98]"
            >
              <Maximize2 className="h-3.5 w-3.5 text-cyan-600" aria-hidden="true" />
              {vi.device.fullscreenLandscape}
            </button>
          </motion.section>
        </main>

        <footer className="pointer-events-auto flex items-end justify-between gap-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
          <div className="hidden items-center gap-2 sm:flex"><Gamepad2 className="h-3.5 w-3.5 text-cyan-600" />WASD di chuyển · Chuột quan sát · E tương tác</div>
          <div className="ml-auto flex items-center gap-3">
            <a href="/" className="inline-flex items-center gap-1.5 transition hover:text-slate-800">Bảng tuần hoàn <ExternalLink className="h-3 w-3" /></a>
            <span className="h-3 w-px bg-white/15" />
            <a href="/lab-3d/" className="inline-flex items-center gap-1.5 transition hover:text-slate-800">Lab hóa học <Sparkles className="h-3 w-3" /></a>
          </div>
        </footer>
      </motion.div>
    </div>
  );
};
