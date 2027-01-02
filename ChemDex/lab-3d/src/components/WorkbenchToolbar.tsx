import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WorkbenchRecovery } from './WorkbenchRecovery';
import { TorchControls } from './TorchControls';
import { PhysicsPanel } from '../physical/PhysicsPanel';
import { useAppStore } from '../store/useAppStore';
import { MAX_SAMPLE_MARKERS, useSampleRecorder } from '../handling/sampleRecorder';
import { useShallow } from 'zustand/react/shallow';
import { LabEnvironmentControls } from './LabEnvironmentControls';
import { burnerIsBurning } from '../engine/burnerEnergy';
import { useLabSkillsStore, FLAME_ATLAS_ENTRIES } from '../engine/labSkills';
import { uiText } from '../utils/uiText';
import {
  Undo2, Redo2, Move, Pause, Play,
  RotateCcw, Globe, Presentation, BookOpen, Compass, Volume2, VolumeX,
  Lock, Unlock, FileText, Wrench, SlidersHorizontal, X, Flag, Flame, Award,
  Scissors, Wind, Pin, PinOff, ZoomIn, ZoomOut
} from 'lucide-react';

const InstrumentPanel = lazy(() => import('./InstrumentPanel'));
const LabSkillsModal = lazy(() => import('./LabSkillsHUD').then(m => ({ default: m.LabSkillsModal })));

export function WorkbenchToolbar() {
  const [instrumentsOpen, setInstrumentsOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const discoveredCount = useLabSkillsStore(s => s.discoveredFlames.length);
  const benchPrepOpen = useAppStore(s => s.benchPrepHudOpen && !!s.benchPrep);
  const benchPrepCount = useAppStore(s => s.benchPrep?.pieces.length ?? 0);
  const gasTubeCount = useAppStore(s => s.gasTubeIds.length);
  const gasTubePanelOpen = useAppStore(s => s.gasTubePanelOpen);
  const primaryBurnerId = useAppStore(s => (s.selectedBurnerId && s.burners[s.selectedBurnerId] ? s.selectedBurnerId : s.burnerIds[0] ?? null));
  const primaryBurnerOn = useAppStore(s => {
    const id = s.selectedBurnerId && s.burners[s.selectedBurnerId] ? s.selectedBurnerId : s.burnerIds[0];
    return id && s.burners[id] ? burnerIsBurning(s.burners[id]) : false;
  });
  const markerCount = useSampleRecorder(state => state.recording?.status === 'recording' ? state.recording.markers.length : null);
  const settingsRoot = useRef<HTMLDivElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!settingsOpen) return;
    const outside = (event: PointerEvent) => {
      // Physics opens a portal dialog; interacting with it must keep its owner mounted.
      if (event.target instanceof Element && event.target.closest('[aria-modal="true"]')) return;
      if (!settingsRoot.current?.contains(event.target as Node)) setSettingsOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setSettingsOpen(false); settingsButton.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [settingsOpen]);
  const closeInstruments = useCallback(() => setInstrumentsOpen(false), []);
  const {
    language,
    setLanguage,
    labMode,
    setLabMode,
    isPresentationMode,
    setPresentationMode,
    setLabReportOpen,
    isSimulationPaused,
    setSimulationPaused,
    cameraPreset,
    setCameraPreset,
    isScreenLocked,
    toggleScreenLock,
    selectedVesselId,
    hasSelectedVessel,
    isSelectedVesselLocked,
    toggleLockVessel,
    moveMode,
    setMoveMode,
    canUndo,
    canRedo,
    doseBusy,
    undo,
    redo,
    timeScale,
    setTimeScale,
    soundEnabled,
    toggleSound,
    resetWorkbench
  } = useAppStore(useShallow(state => ({
    language: state.language, setLanguage: state.setLanguage,
    labMode: state.labMode, setLabMode: state.setLabMode,
    isPresentationMode: state.isPresentationMode, setPresentationMode: state.setPresentationMode,
    setLabReportOpen: state.setLabReportOpen,
    isSimulationPaused: state.isSimulationPaused, setSimulationPaused: state.setSimulationPaused,
    cameraPreset: state.cameraPreset, setCameraPreset: state.setCameraPreset,
    isScreenLocked: state.isScreenLocked, toggleScreenLock: state.toggleScreenLock,
    selectedVesselId: state.selectedVesselId,
    hasSelectedVessel: Boolean(state.selectedVesselId && state.vessels[state.selectedVesselId]),
    isSelectedVesselLocked: Boolean(state.selectedVesselId && state.vessels[state.selectedVesselId]?.isLocked),
    toggleLockVessel: state.toggleLockVessel,
    moveMode: state.moveMode, setMoveMode: state.setMoveMode,
    canUndo: state.canUndo, canRedo: state.canRedo, undo: state.undo, redo: state.redo,
    doseBusy: !!state.pouringChemical || state.stockDosePending,
    timeScale: state.timeScale, setTimeScale: state.setTimeScale,
    soundEnabled: state.soundEnabled, toggleSound: state.toggleSound,
    resetWorkbench: state.resetWorkbench,
  })));

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  const button = 'lab-toolbar-button';
  return <div className="lab-workbench-toolbar" aria-label={t('Workbench controls', 'Điều khiển bàn thí nghiệm')}>
    <button onClick={() => { setInstrumentsOpen(open => !open); setSettingsOpen(false); }}
      aria-label="Điều khiển dụng cụ" aria-expanded={instrumentsOpen} className={button} title="Điều khiển dụng cụ bằng nút và tọa độ">
      <Wrench size={16} /><span className="hidden sm:inline">{t('Instruments', 'Dụng cụ')}</span>
    </button>
    {instrumentsOpen && createPortal(<Suspense fallback={null}><InstrumentPanel onClose={closeInstruments} /></Suspense>, document.body)}
    <div className="flex gap-0.5 border-r border-slate-200 pr-1">
      <button onClick={undo} disabled={!canUndo || doseBusy} className={button} aria-label={t('Undo', 'Hoàn tác')} title={doseBusy ? t('Wait for the reagent transfer to finish', 'Chờ lần cấp hóa chất kết thúc') : t('Undo (Ctrl+Z)', 'Hoàn tác (Ctrl+Z)')}><Undo2 size={15} /></button>
      <button onClick={redo} disabled={!canRedo || doseBusy} className={button} aria-label={t('Redo', 'Làm lại')} title={doseBusy ? t('Wait for the reagent transfer to finish', 'Chờ lần cấp hóa chất kết thúc') : t('Redo (Ctrl+Y)', 'Làm lại (Ctrl+Y)')}><Redo2 size={15} /></button>
    </div>
    <button onClick={() => setMoveMode(!moveMode)} aria-pressed={moveMode} className={`${button} ${moveMode ? 'lab-control-active' : ''}`}
      aria-label={t('Move equipment', 'Di chuyển dụng cụ')} title={t('Move equipment', 'Di chuyển dụng cụ')}><Move size={15} /><span className="hidden md:inline">{t('Move', 'Di chuyển')}</span></button>
    <button data-testid="view-lock" onClick={toggleScreenLock} aria-pressed={isScreenLocked}
      aria-label={isScreenLocked ? t('Unlock view', 'Mở khóa góc nhìn') : t('Lock view', 'Khóa góc nhìn')}
      title={isScreenLocked ? t('Unlock view', 'Mở khóa góc nhìn') : t('Lock view, keep zoom', 'Khóa góc nhìn, vẫn cho phép thu phóng')}
      className={`${button} ${isScreenLocked ? 'lab-control-active' : ''}`}>
      {isScreenLocked ? <Lock size={15} /> : <Unlock size={15} />}
      <span className="hidden xl:inline">{isScreenLocked ? t('Unlock', 'Mở khóa') : t('Lock view', 'Khóa góc')}</span>
    </button>
    {[.8, 1.25].map(factor => {
      const label = factor < 1 ? t('Zoom in', 'Phóng to') : t('Zoom out', 'Thu nhỏ');
      return <button key={factor} title={label} aria-label={label} className={button}
        onClick={() => window.dispatchEvent(new CustomEvent('lab:zoom', { detail: factor }))}>
        {factor < 1 ? <ZoomIn size={15} /> : <ZoomOut size={15} />}
      </button>;
    })}
    <button onClick={() => selectedVesselId && toggleLockVessel(selectedVesselId)} disabled={!hasSelectedVessel}
      data-tour="vessel-lock"
      aria-pressed={isSelectedVesselLocked}
      aria-label={isSelectedVesselLocked ? t('Unlock selected vessel', 'Mở khóa bình đang chọn') : t('Lock selected vessel', 'Khóa bình đang chọn')}
      title={!hasSelectedVessel ? t('Select a vessel to lock its position', 'Chọn bình để khóa vị trí')
        : isSelectedVesselLocked ? t('Unlock selected vessel', 'Mở khóa bình đang chọn') : t('Lock selected vessel', 'Khóa bình đang chọn')}
      className={`${button} ${isSelectedVesselLocked ? 'bg-amber-100 text-amber-800' : ''} disabled:cursor-not-allowed disabled:opacity-45`}>
      {isSelectedVesselLocked ? <PinOff size={15} /> : <Pin size={15} />}
    </button>
    <button
      type="button"
      data-testid="toolbar-burner-toggle"
      aria-pressed={primaryBurnerOn}
      onClick={() => {
        const st = useAppStore.getState();
        if (primaryBurnerId && st.burners[primaryBurnerId]) {
          st.toggleBurner(primaryBurnerId);
        } else {
          st.addBurner();
          const addedId = useAppStore.getState().burnerIds[0];
          if (addedId) useAppStore.getState().toggleBurner(addedId);
        }
      }}
      className={`${button} ${primaryBurnerOn ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm' : ''}`}
      title={t('Toggle alcohol burner flame (B)', uiText('Bật / tắt đèn cồn nhanh (Phím B)'))}
    >
      <Flame size={15} className={primaryBurnerOn ? 'animate-pulse text-amber-100' : 'text-orange-500'} />
      <span className="hidden md:inline">{primaryBurnerOn ? t('Burner On', uiText('Đèn đang cháy')) : t('Burner', uiText('Đèn cồn'))}</span>
    </button>
    <TorchControls button={button} />
    <button
      type="button"
      data-testid="toolbar-prep-btn"
      aria-pressed={benchPrepOpen}
      onClick={() => {
        const st = useAppStore.getState();
        if (st.benchPrep && st.benchPrepHudOpen) {
          st.closeBenchPrep();
        } else if (st.benchPrep) {
          st.setBenchPrepHudOpen(true);
        } else {
          st.placeSpecimenOnPrepBench('Na');
        }
      }}
      className={`${button} ${
        benchPrepOpen
          ? 'bg-sky-600 text-white hover:bg-sky-700 shadow-sm'
          : benchPrepCount > 0
            ? 'bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100'
            : ''
      }`}
      title={
        benchPrepOpen
          ? t('Hide prep panel (keep items on bench)', uiText('Ẩn bảng cắt/uốn (giữ nguyên mẫu trên bàn)'))
          : benchPrepCount > 0
            ? t('Reopen prep panel for items on bench', uiText('Mở lại bảng điều khiển cho mẫu đang đặt trên bàn'))
            : t('Open 3D solid cutting & bending mat', uiText('Mở khay cắt & uốn tạo hình mẫu chất rắn 3D'))
      }
    >
      <Scissors size={14} className={benchPrepOpen ? 'text-white' : 'text-sky-600'} />
      <span className="hidden lg:inline">{t('Prep Mat', uiText('Cắt / Uốn'))}</span>
      {benchPrepCount > 0 && (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
            benchPrepOpen ? 'bg-white/25 text-white' : 'bg-sky-600 text-white'
          }`}
        >
          {benchPrepCount}
        </span>
      )}
    </button>
    <button
      type="button"
      data-testid="toolbar-gas-tube-btn"
      aria-pressed={gasTubePanelOpen}
      onClick={() => {
        const st = useAppStore.getState();
        st.setGasTubePanelOpen(!st.gasTubePanelOpen);
        setSettingsOpen(false);
      }}
      className={`${button} ${gasTubePanelOpen || gasTubeCount > 0 ? 'bg-cyan-600 text-white hover:bg-cyan-700 shadow-sm' : ''}`}
      aria-label={t('Collect and transfer gas', 'Thu khí và dẫn khí')}
      title={t('Collect and transfer gas', 'Thu khí và dẫn khí')}
    >
      <Wind size={14} className={gasTubePanelOpen || gasTubeCount > 0 ? 'text-white' : 'text-cyan-600'} />
      <span className="hidden lg:inline">{t('Gas tools', uiText('Thu khí'))}</span>
      {gasTubeCount > 0 && (
        <span className="rounded-full bg-white/25 px-1.5 py-0.2 text-[9px] font-bold text-white">
          {gasTubeCount}
        </span>
      )}
    </button>
    <button
      type="button"
      data-testid="toolbar-skills-btn"
      onClick={() => { setSkillsOpen(true); setSettingsOpen(false); }}
      className={button}
      title={t('Lab skills & Flame Spectrum Atlas', uiText('Kĩ năng Lab 3D & Bộ sưu tập phổ ngọn lửa'))}
    >
      <Award size={14} className="text-amber-500" />
      <span className="hidden lg:inline">{t('Skills', uiText('Kĩ năng'))}</span>
      <span className="rounded-full bg-slate-200/80 px-1.5 py-0.2 text-[9px] font-semibold text-slate-600">
        {discoveredCount}/{FLAME_ATLAS_ENTRIES.length}
      </span>
    </button>
    {skillsOpen && createPortal(<Suspense fallback={null}><LabSkillsModal onClose={() => setSkillsOpen(false)} /></Suspense>, document.body)}
    <div className="ml-auto flex shrink-0 items-center gap-1">
      <WorkbenchRecovery button={button} />
      <button onClick={() => setSimulationPaused(!isSimulationPaused)} className={`${button} ${isSimulationPaused ? 'bg-amber-100 text-amber-800' : ''}`}
        data-tour="simulation-pause"
        aria-label={isSimulationPaused ? t('Resume simulation', 'Tiếp tục phản ứng') : t('Pause simulation', 'Tạm dừng phản ứng')}
        title={isSimulationPaused ? t('Resume simulation', 'Tiếp tục phản ứng') : t('Pause simulation', 'Tạm dừng phản ứng')}>
        {isSimulationPaused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      {markerCount !== null && <button type="button" className={button} disabled={markerCount >= MAX_SAMPLE_MARKERS}
        aria-label={t('Mark a sample event', 'Đánh dấu mốc số đo')}
        title={t('Mark a sample event', 'Đánh dấu mốc số đo') + ' (' + markerCount + '/' + MAX_SAMPLE_MARKERS + ')'}
        onClick={() => useSampleRecorder.getState().mark(useAppStore.getState())}>
        <Flag size={15} />
      </button>}
      <select aria-label={t('Simulation speed', 'Tốc độ mô phỏng')} value={timeScale} onChange={event => setTimeScale(Number(event.target.value))}
        className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-1 text-xs font-semibold text-slate-600">
        {Array.from(new Set([0.5, 1, 2, 5, timeScale])).sort((a,b) => a-b).map(speed => <option key={speed} value={speed}>{speed}×</option>)}
      </select>
      <div ref={settingsRoot} className="relative">
        <button ref={settingsButton} className={`${button} ${settingsOpen ? 'lab-control-active' : ''}`} onClick={() => setSettingsOpen(value => !value)}
          aria-expanded={settingsOpen} aria-controls="lab-workbench-settings" aria-label={t('Workbench settings', 'Thiết lập bàn thí nghiệm')}>
          <SlidersHorizontal size={15} /><span className="hidden sm:inline">{t('Settings', 'Thiết lập')}</span>
        </button>
        {settingsOpen && <section id="lab-workbench-settings" className="lab-settings-panel" aria-label={t('Workbench settings', 'Thiết lập bàn thí nghiệm')}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">{t('Workbench settings', 'Thiết lập bàn thí nghiệm')}</h2>
            <button onClick={() => setSettingsOpen(false)} className={button} aria-label={t('Close settings', 'Đóng thiết lập')}><X size={16} /></button></div>
          <p className="lab-setting-label">{t('Mode', 'Chế độ')}</p>
          <div className="flex flex-wrap gap-1">
            <button onClick={() => { setLabMode('free'); setPresentationMode(false); }} className={`${button} ${labMode === 'free' && !isPresentationMode ? 'lab-control-active' : ''}`}><Compass size={14} />{t('Free', 'Tự do')}</button>
            <button onClick={() => { setLabMode('guided'); setPresentationMode(false); }} className={`${button} ${labMode === 'guided' && !isPresentationMode ? 'lab-control-active' : ''}`}><BookOpen size={14} />{t('Guided', 'Bài mẫu')}</button>
            <button onClick={() => { setPresentationMode(!isPresentationMode); setSettingsOpen(false); }} className={`${button} ${isPresentationMode ? 'lab-control-active' : ''}`}><Presentation size={14} />{isPresentationMode ? t('Exit presentation', 'Thoát trình chiếu') : t('Presentation', 'Trình chiếu')}</button>
          </div>
          <p className="lab-setting-label">{t('View', 'Góc nhìn')}</p>
          <div className="flex flex-wrap gap-1">
            {(['perspective', 'top', 'front', 'side'] as const).map((preset, index) => <button key={preset} disabled={isScreenLocked} onClick={() => setCameraPreset(preset)}
              aria-pressed={cameraPreset === preset} className={`${button} ${cameraPreset === preset ? 'lab-control-active' : ''}`}>
              {[t('3D', '3D'), t('Top', 'Trên'), t('Front', 'Trước'), t('Side', 'Hông')][index]}</button>)}
            <button onClick={toggleScreenLock} className={`${button} ${isScreenLocked ? 'lab-control-active' : ''}`} aria-pressed={isScreenLocked}>
              {isScreenLocked ? <Lock size={14} /> : <Unlock size={14} />}{isScreenLocked ? t('Unlock view', 'Mở khóa góc nhìn') : t('Lock view', 'Khóa góc nhìn')}</button>
          </div>
          <p className="lab-setting-label">{t('Environment & sound', 'Môi trường & âm thanh')}</p>
          <LabEnvironmentControls />
          <div className="mt-2 flex flex-wrap gap-1">
            <button onClick={toggleSound} className={button} aria-pressed={soundEnabled}>{soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}{soundEnabled ? t('Sound on', 'Bật âm thanh') : t('Sound off', 'Tắt âm thanh')}</button>
            <button onClick={() => setLanguage(language === 'en' ? 'vi' : 'en')} className={button}><Globe size={14} />{language === 'en' ? 'Tiếng Việt' : 'English'}</button>
          </div>
          <p className="lab-setting-label">{t('Learning tools', 'Công cụ học tập')}</p>
          <div className="flex flex-wrap items-center gap-1"><PhysicsPanel />
            <button onClick={() => { setLabReportOpen(true); setSettingsOpen(false); }} className={button}><FileText size={14} />{t('Lab report', 'Báo cáo thực hành')}</button>
          </div>
          <button className={`${button} mt-3 text-rose-700`} onClick={() => {
            if (confirm(t('Reset all vessels and lab equipment to default?', 'Dọn toàn bộ bàn và xóa lịch sử thao tác? Không thể hoàn tác.'))) { resetWorkbench(); setSettingsOpen(false); }
          }}><RotateCcw size={14} />{t('Reset workbench', 'Đặt lại bàn thí nghiệm')}</button>
        </section>}
      </div>
    </div>
  </div>;
}
