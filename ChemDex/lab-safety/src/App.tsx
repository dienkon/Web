import { ScenarioPanel } from './scenarios/ScenarioPanel';
import { AcademyGate } from './academy/AcademyGate';
import { AudioLifecycle } from './audio/AudioLifecycle';
import React, { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import { StartScreen } from './components/ui/StartScreen';
import { lazy, Suspense } from 'react';
const CertificateScreen = lazy(() => import('./components/ui/CertificateScreen').then(m => ({ default: m.CertificateScreen })));
import { HUD } from './components/ui/HUD';
import { RuleDialog } from './components/ui/RuleDialog';
import { LabScene } from './components/3d/LabScene';
import { RulesListScreen } from './components/ui/RulesListScreen';
import { CharacterCreatorModal } from './components/ui/CharacterCreatorModal';
import { SettingsModal } from './components/ui/SettingsModal';
import { PerformanceHUD } from './systems/performance/PerformanceHUD';
import { TeacherDialog } from './components/ui/TeacherDialog';
const FireExtinguisherQuiz = lazy(() => import('./components/ui/FireExtinguisherQuiz').then(m => ({ default: m.FireExtinguisherQuiz })));
const BandageWrappingQuiz = lazy(() => import('./components/ui/BandageWrappingQuiz').then(m => ({ default: m.BandageWrappingQuiz })));
const ChemicalSymbolsQuiz = lazy(() => import('./components/ui/ChemicalSymbolsQuiz').then(m => ({ default: m.ChemicalSymbolsQuiz })));
const LabRescueModal = lazy(() => import('./components/ui/LabRescueModal').then(m => ({ default: m.LabRescueModal })));
const IncompatibleChemicalsModal = lazy(() => import('./components/ui/IncompatibleChemicalsModal').then(m => ({ default: m.IncompatibleChemicalsModal })));
const Rescue3DGame = lazy(() => import('./rescue3d/Rescue3DGame').then(m => ({ default: m.Rescue3DGame })));
import { Smartphone } from 'lucide-react';
import { useOrientationGate } from './systems/device/useOrientationGate';
import { vi } from './i18n/vi';
import { QuizInteractionGuard } from './systems/input/QuizInteractionGuard';
import { CinematicOverlay } from './components/ui/CinematicOverlay';
import { NoticePopup } from './components/ui/NoticePopup';
import { AdvancedPracticeLibrary } from './components/ui/AdvancedPracticeLibrary';
import { PlatformNavigationBridge } from './components/ui/PlatformNavigationBridge';
const AssetReview = import.meta.env.DEV ? lazy(()=>import('./components/3d/assets/AssetReview')) : null;

export default function App() {
  const view = useStore((state) => state.view);
  const setView = useStore((state) => state.setView);
  const cinematic = useStore(s => s.cinematic);
  const showRulesList = useStore((state) => state.showRulesList);
  const setShowRulesList = useStore((state) => state.setShowRulesList);

  const reduceMotion = useStore((state) => state.settings.reduceMotion);
  const { isBlocked: isOrientationBlocked, isPortrait, enterLandscape, entryMessage } = useOrientationGate();
  const [active2dModal, setActive2dModal] = useState<'rescue' | 'incompatible' | null>(() => {
    const tool = new URLSearchParams(window.location.search).get('tool');
    if (tool === 'incompatible') return 'incompatible';
    return null;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'rescue3d' || params.get('tool') === 'rescue') {
      setView('rescue3d');
    }
  }, [setView]);

  useEffect(() => {
    document.documentElement.classList.toggle('game-active', view === 'game' || view === 'rescue3d');
    return () => {
      document.documentElement.classList.remove('game-active');
    };
  }, [view]);

  if(AssetReview&&new URLSearchParams(window.location.search).has('asset-review'))return <Suspense fallback={<div>Đang dựng asset…</div>}><AssetReview/></Suspense>;

  // Only enforce landscape orientation inside the first-person safety rules walking scene;
  // allow portrait/desktop users to play Standalone 3D Lab Rescue, StartScreen, Sổ tay, and Incompatible Chemicals freely.
  const shouldShowOrientationGate = isOrientationBlocked && view === 'game' && !active2dModal;

  if (view === 'rescue3d') {
    return (
      <div
        className="app-shell w-full overflow-hidden bg-[#F7FAFD] relative font-sans select-none"
        onContextMenu={(event) => event.preventDefault()}
      >
        <AudioLifecycle />
        <PlatformNavigationBridge />
        <Suspense
          fallback={
            <div className="fixed inset-0 grid place-items-center bg-[#F7FAFD] text-teal-800 font-bold text-sm">
              Đang khởi tạo Phòng Lab 3D Góc Nhìn Thứ Nhất…
            </div>
          }
        >
          <Rescue3DGame onExitToMenu={() => setView('start')} />
        </Suspense>
      </div>
    );
  }

  return (
    <div
      className="app-shell w-full overflow-hidden bg-[#F7FAFD] relative font-sans select-none"
      onContextMenu={(event) => {
        if (view === 'game') event.preventDefault();
      }}
    >
      <AudioLifecycle />
      <PlatformNavigationBridge />
      {!cinematic && <AcademyGate />}
      {/* Live 3D Scene */}
      <LabScene />

      {/* In-Game UI Layer */}
      {view === 'game' && !cinematic && (
        <>
          <HUD />
          <QuizInteractionGuard />
          {import.meta.env.DEV && new URLSearchParams(window.location.search).get('perf') === '1' && <PerformanceHUD />}
          <TeacherDialog />
          {showRulesList && <RulesListScreen onClose={() => setShowRulesList(false)} />}
          <Suspense fallback={null}><FireExtinguisherQuiz /></Suspense>
          <Suspense fallback={null}><BandageWrappingQuiz /></Suspense>
          <Suspense fallback={null}><ChemicalSymbolsQuiz /></Suspense>
        </>
      )}

      {/* Menu Screens */}
      {view === 'start' && (
        <>
          <StartScreen
            onEnterLandscape={enterLandscape}
            onOpenRescue={() => setView('rescue3d')}
            onOpenRescue2d={() => setActive2dModal('rescue')}
            onOpenIncompatible={() => setActive2dModal('incompatible')}
          />
          {showRulesList && <RulesListScreen onClose={() => setShowRulesList(false)} />}
        </>
      )}
      {view === 'certificate' && <Suspense fallback={null}><CertificateScreen /></Suspense>}

      {/* Global Modals */}
      <RuleDialog />
      <CharacterCreatorModal />
      <SettingsModal />
      <CinematicOverlay />
      <ScenarioPanel />
      <NoticePopup />
      <AdvancedPracticeLibrary />
      {active2dModal === 'rescue' && (
        <Suspense fallback={null}>
          <LabRescueModal onClose={() => setActive2dModal(null)} />
        </Suspense>
      )}
      {active2dModal === 'incompatible' && (
        <Suspense fallback={null}>
          <IncompatibleChemicalsModal onClose={() => setActive2dModal(null)} />
        </Suspense>
      )}

      {shouldShowOrientationGate && (
        <div
          className="orientation-gate safe-pad fixed inset-0 z-[3000] grid place-items-center bg-white text-slate-800 pointer-events-auto"
          data-ui
          role="dialog"
          aria-modal="true"
          aria-labelledby="orientation-gate-title"
        >
          <div className="max-w-sm text-center px-6">
            <div className={`orientation-phone mx-auto mb-6 grid h-28 w-16 place-items-center rounded-[22px] border-4 border-cyan-200 bg-white shadow-sm ${reduceMotion ? 'motion-reduce' : ''}`}>
              <Smartphone className="h-9 w-9 text-cyan-700" aria-hidden="true" />
            </div>
            <h2 id="orientation-gate-title" className="text-2xl font-black tracking-tight">
              {isPortrait ? vi.device.rotateToLandscape : 'Vào chế độ toàn màn hình'}
            </h2>
            <p className="mt-3 text-sm font-medium leading-6 text-slate-600">
              {vi.device.rotateDescription}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button className="rounded-xl bg-cyan-700 px-5 py-3 font-bold text-white" onClick={()=>void enterLandscape?.()}>Mở toàn màn hình · xoay ngang</button>
              <button
                type="button"
                className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-bold text-amber-900"
                onClick={() => setView('rescue3d')}
              >
                Chơi Game 3D Giải Cứu Phòng Lab (dọc/ngang)
              </button>
              <button
                type="button"
                className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-700"
                onClick={() => setActive2dModal('incompatible')}
              >
                Tra cứu Hóa chất Kỵ Nhau
              </button>
            </div>
            <p role="status" className="mt-3 text-xs text-slate-500">{entryMessage}</p>
          </div>
        </div>
      )}
    </div>
  );
}
