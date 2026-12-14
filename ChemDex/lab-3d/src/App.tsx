import React, { useState, useEffect } from 'react';
import { LabScene } from './components/three/LabScene';
import { useAppStore, CHEMICALS, getChemical } from './store/useAppStore';
import { WorkbenchToolbar } from './components/WorkbenchToolbar';
import { LabNavigation } from './components/LabNavigation';
import { LabOnboarding, useLabOnboarding } from './components/LabOnboarding';
import { LabTour } from './components/LabTour';
import { useLabTour } from './store/useLabTour';
import { LAB_TOUR_STEPS } from './data/labTour';
import type { GuideDestination } from './data/labOnboarding';
import { MeasurementHUD } from './components/MeasurementHUD';
import { VesselInspector } from './components/VesselInspector';
const TitrationPanel = React.lazy(() => import('./components/TitrationPanel').then(m => ({ default: m.TitrationPanel })));
const GuidedExperimentPanel = React.lazy(() => import('./components/GuidedExperimentPanel').then(m => ({ default: m.GuidedExperimentPanel })));
import { DosageModal } from './components/DosageModal';
import { LitmusTestModal } from './components/LitmusTestModal';
const LabReportModal = React.lazy(() => import('./components/LabReportModal').then(m => ({ default: m.LabReportModal })));
import { ErrorBoundary } from './components/ErrorBoundary';
import { ResizableSidebar } from './components/ResizableSidebar';
const AutoLabWorkspace = React.lazy(() => import('./vfx/autoplay/AutoLabWorkspace'));
import { getChemicalHazardsAndPpe } from './engine/safetyEngine';
const VfxGallery = React.lazy(() => import('./vfx/dev/VfxGallery').then(m => ({ default: m.VfxGallery })));
const SimulationDebugPanel = React.lazy(() => import('./simulation/ui/SimulationDebugPanel').then(m => ({ default: m.SimulationDebugPanel })));
const isDev = (typeof window !== 'undefined' && (window.location.search.includes('dev=1') || window.location.search.includes('vfx=1')));
import { PourHUD } from './pour/hud/PourHUD';
import { PourInput } from './pour/input/PourInput';
import { ControlRing } from './ui/ControlRing';
import { CheatSheet } from './ui/CheatSheet';
import { Toast } from './components/Toast';
import { RadialMenu } from './ui/RadialMenu';
import { handleLabKeyDown } from './input/KeyMap';
import { EXPERIMENT_CURRICULUM } from './data/experiments';
import { ChemicalEquationCard, ChemicalFormula } from './components/ChemicalEquationView';
import { ContextualLabGuideHUD } from './components/ContextualLabGuideHUD';
import { BurnerControlBar } from './components/BurnerControlBar';
import { CobaltGlassOverlay } from './components/CobaltGlassOverlay';
import { SkillUnlockBanner } from './components/SkillUnlockBanner';
import { getFlameCatalogHighlight } from './engine/burnerFlameReactions';
import { burnerIsBurning } from './engine/burnerEnergy';
import { NOMINAL_DROP_ML } from './handling/doseTiming';
import { stockReceiverProblem } from './handling/stockDoseTarget';
import { uiText } from './utils/uiText';
import {
  Beaker, FlaskConical, AlertTriangle, Info, X, Plus, Move,
  Search, ShieldAlert, Sparkles, Droplet, Flame, TestTube, Scale, BookOpen,
  Thermometer, Pipette, Wand2, Filter, Layers,
  ChevronLeft, ChevronRight, PanelLeftClose, PanelRightClose
} from 'lucide-react';

type CatalogTab = 'chemicals' | 'instruments' | 'experiments' | 'safety';
type InspectorTab = 'vessel' | 'reaction' | 'titration';

function LeftSidebar({ activeTab, setActiveTab, guidedStep, onOpenTitration }: {
  activeTab: CatalogTab; setActiveTab: (tab: CatalogTab) => void; guidedStep?: string; onOpenTitration: () => void;
}) {
  const leftSidebarOpen = useAppStore(state => state.leftSidebarOpen);
  const keepPractice = useAppStore(state => state.activeExperimentId !== null);
  const language = useAppStore(state => state.language);
  const addVessel = useAppStore(state => state.addVessel);
  const isMixing = useAppStore(state => state.isMixing);
  const isPouringDose = useAppStore(state => Boolean(state.pouringChemical));
  const [search, setSearch] = useState('');
  const [equipSearch, setEquipSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'liquid' | 'solid' | 'indicator' | 'flame'>('all');
  const hasBurnerOnBench = useAppStore(state => state.burnerIds.length > 0);
  useEffect(() => {
    if (guidedStep === 'add-beaker') setEquipSearch('');
    if (guidedStep === 'search-water') { setSearch(''); setFilterType('all'); }
    if (guidedStep === 'choose-water') { setSearch('H2O'); setFilterType('all'); }
  }, [guidedStep]);

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  // Filter chemicals (memoized to eliminate lag during drag and typing)
  const filteredChemicals = React.useMemo(() => {
    return CHEMICALS.filter(c => {
      const matchesSearch = c.formula.toLowerCase().includes(search.toLowerCase()) ||
        [c.name_en,c.name_vi,c.name_search??''].some(name=>name.toLowerCase().includes(search.toLowerCase()));
      if (!matchesSearch) return false;
      if (filterType === 'all') return true;
      if (filterType === 'indicator') return c.category === 'indicator';
      if (filterType === 'flame') return getFlameCatalogHighlight(c.formula) !== null;
      return c.type === filterType;
    });
  }, [search, filterType, language]);

  const safetySubstancesKey = useAppStore(state =>
    activeTab === 'safety'
      ? Array.from(new Set(Object.values(state.vessels).flatMap(v => v.substances))).sort().join('\u0001')
      : ''
  );

  if (!leftSidebarOpen && !keepPractice) return null;

  // Current active chemicals on workbench for safety tab
  const allWorkbenchSubstances = safetySubstancesKey ? safetySubstancesKey.split('\u0001') : [];
  const safetyInfo = getChemicalHazardsAndPpe(allWorkbenchSubstances);

  return (
    <ResizableSidebar side="left" hidden={!leftSidebarOpen} className="bg-white border-r border-slate-200 shadow-sm">
      {/* Sidebar Tabs */}
      <div className="flex items-center border-b border-slate-200 bg-slate-50/50">
        <button
          data-tour="chemicals-tab"
          onClick={() => setActiveTab('chemicals')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'chemicals' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Chemicals', 'Hóa chất')}
        </button>
        <button
          data-tour="equipment-tab"
          onClick={() => setActiveTab('instruments')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'instruments' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Equipment', 'Dụng cụ')}
        </button>
        <button
          data-tour="lessons-tab"
          onClick={() => setActiveTab('experiments')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'experiments' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Guide', 'Bài học')}
        </button>
        <button
          onClick={() => setActiveTab('safety')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'safety' ? 'bg-white text-amber-600 border-b-2 border-amber-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Safety', 'An toàn')}
        </button>
        <button
          onClick={useAppStore.getState().toggleLeftSidebar}
          className="px-2.5 py-2 text-slate-400 hover:text-slate-700"
          aria-label={t('Close panel', 'Đóng bảng')} title={t('Close panel', 'Đóng bảng')}
        >
          <X size={15} />
        </button>
      </div>

      {/* CHEMICALS TAB */}
      {activeTab === 'chemicals' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search & Filter pills */}
          <div className="p-2.5 border-b border-slate-100 bg-white space-y-1.5">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
              <input
                data-tour="chemical-search"
                type="text"
                placeholder={t('Search chemical...', 'Tìm hóa chất...')}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors bg-slate-50/50"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['all', 'liquid', 'solid', 'indicator', 'flame'] as const).map(ft => (
                <button
                  key={ft}
                  onClick={() => setFilterType(ft)}
                  className={`px-2 py-0.5 rounded text-[9px] font-semibold uppercase transition-colors cursor-pointer ${
                    filterType === ft
                      ? (ft === 'flame' ? 'bg-orange-500 text-white shadow-xs' : 'bg-blue-600 text-white shadow-xs')
                      : (ft === 'flame' ? 'bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200/80' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')
                  }`}
                >
                  {ft === 'all' ? t('All', 'Tất cả') : ft === 'liquid' ? t('Liquid', 'Lỏng') : ft === 'solid' ? t('Solid', 'Rắn') : ft === 'indicator' ? t('Indicator', 'Chỉ thị') : t('🔥 Flame', uiText('🔥 Thử lửa'))}
                </button>
              ))}
            </div>

            <p className="text-[10px] text-slate-400 leading-tight">
              {t('💡 Click to measure, press + for instant smart pour, or drag onto a vessel / burner!', uiText('💡 Nhấn để đong/cân, bấm + để rót nhanh 1 chạm, hoặc kéo thả vào bình / đèn cồn!'))}
            </p>
          </div>

          {/* Chemical List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredChemicals.map((chem, idx) => {
              const flameMeta = getFlameCatalogHighlight(chem.formula);
              const quickAmount = chem.formula === 'Na'
                ? 0.1
                : chem.type === 'solid'
                  ? 1.0
                  : chem.category === 'indicator' || chem.formula === 'Phenolphthalein'
                    ? 2 * NOMINAL_DROP_ML
                    : 10;
              const quickLabel = chem.formula === 'Na'
                ? '0.1g'
                : chem.type === 'solid'
                  ? '1g'
                  : chem.category === 'indicator' || chem.formula === 'Phenolphthalein'
                    ? t('2 drops', '2 giọt')
                    : '10mL';
              return (
              <div
                key={`${chem.formula}_${idx}`}
                data-tour={`chemical-${chem.formula}`}
                role="button" tabIndex={0}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.currentTarget.click(); } }}
                draggable={!isMixing}
                onDragStart={(e) => {
                  if (isMixing) {
                    e.preventDefault();
                    return;
                  }
                  e.dataTransfer.setData('chemical', chem.formula);
                  e.dataTransfer.effectAllowed = 'copy';
                  useAppStore.getState().setIsDraggingChemical(chem.formula);
                }}
                onDragEnd={() => {
                  useAppStore.getState().setIsDraggingChemical(null);
                  useAppStore.getState().setHoveredBurnerId(null);
                }}
                onClick={() => {
                  if (isMixing) return;
                  const state = useAppStore.getState();
                  const selected = state.selectedVesselId ? state.vessels[state.selectedVesselId] : null;
                  const target = (selected && !stockReceiverProblem(selected, chem.type))
                    ? selected.id
                    : (Object.values(state.vessels).find(v => !stockReceiverProblem(v, chem.type))?.id
                      || state.selectedVesselId
                      || Object.keys(state.vessels)[0]);
                  if (target) {
                    state.setPendingDispense({ chemical: chem.formula, targetVesselId: target });
                  }
                }}
                className={`flex items-center justify-between p-2 rounded-lg transition-all border border-slate-200/70 select-none group
                  ${isMixing ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:bg-blue-50/60 hover:border-blue-300 cursor-grab bg-white shadow-xs active:cursor-grabbing'}`}
                title={t('Click to measure into vessel, or drag onto vessel / alcohol burner', uiText('Nhấn để đong/cân vào bình, hoặc kéo thả vào bình / đèn cồn'))}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-inner shrink-0"
                    style={{ backgroundColor: chem.color }}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-tight flex items-center gap-1">
                      <ChemicalFormula formula={chem.formula} />
                      {flameMeta && (
                        <span
                          className="inline-block w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: flameMeta.badgeColor, boxShadow: `0 0 5px ${flameMeta.badgeColor}` }}
                          title={language === 'en' ? `Flame: ${flameMeta.label_en}` : uiText(`Thử lửa: ${flameMeta.label_vi}`)}
                        />
                      )}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium truncate">
                      {language === 'en' ? chem.name_en : chem.name_vi}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!isMixing && (
                    <button
                      type="button"
                      disabled={isPouringDose}
                      onClick={(e) => {
                        e.stopPropagation();
                        const st = useAppStore.getState();
                        if (st.pouringChemical) return;
                        const selected = st.selectedVesselId ? st.vessels[st.selectedVesselId] : null;
                        const target = (selected && !stockReceiverProblem(selected, chem.type))
                          ? selected.id
                          : Object.values(st.vessels).find(v => !stockReceiverProblem(v, chem.type))?.id;
                        if (target) {
                          st.triggerPour(chem.formula, target, quickAmount);
                        }
                      }}
                      className={`p-1 rounded-md transition-all cursor-pointer ${
                        isPouringDose
                          ? 'text-slate-300 cursor-not-allowed'
                          : 'text-blue-600 hover:bg-blue-100 hover:text-blue-700 opacity-65 group-hover:opacity-100'
                      }`}
                      title={t(`Quick add ${quickLabel} to vessel`, uiText(`Cho nhanh ${quickLabel} vào bình`))}
                      aria-label={t(`Quick add ${chem.formula}`, uiText(`Cho nhanh ${chem.formula}`))}
                    >
                      <Plus size={12} />
                    </button>
                  )}
                  {hasBurnerOnBench && !isMixing && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const st = useAppStore.getState();
                        const bId = st.selectedBurnerId || st.burnerIds[0];
                        if (bId) st.applyChemicalToBurner(bId, chem.formula, { source: 'quick' });
                      }}
                      className="p-1 rounded-md text-orange-500 hover:bg-orange-100 hover:text-orange-600 opacity-60 group-hover:opacity-100 transition-all cursor-pointer"
                      title={t('Drop directly into alcohol burner', uiText('Thả trực tiếp vào đèn cồn'))}
                      aria-label={t(`Drop ${chem.formula} into burner`, uiText(`Thả ${chem.formula} vào đèn cồn`))}
                    >
                      <Flame size={12} />
                    </button>
                  )}
                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                    chem.type === 'solid' ? 'bg-amber-100 text-amber-800' : (chem.category === 'indicator' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-800')
                  }`}>
                    {chem.type === 'solid' ? 'g' : 'mL'}
                  </span>
                  {chem.hazards.length > 0 && (
                    <span className="text-[9px] text-red-500" title={chem.hazards.join(', ')}>
                      ⚠️
                    </span>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INSTRUMENTS & EQUIPMENT TAB (OVERHAULED INTO 5 NEAT CATEGORIES) */}
      {activeTab === 'instruments' && (() => {
        const categories = [
          {
            id: 'reaction',
            title_en: 'Reaction Vessels',
            title_vi: 'Bình phản ứng',
            items: [
              { type: 'beaker', name_en: 'Beaker 100mL', name_vi: 'Cốc mỏ 100mL', cap: '100mL', icon: <Beaker size={18} className="text-blue-600" /> },
              { type: 'flask', name_en: 'Erlenmeyer Flask', name_vi: 'Bình tam giác', cap: '250mL', icon: <FlaskConical size={18} className="text-blue-600" /> },
              { type: 'test_tube', name_en: 'Test Tube 50mL', name_vi: 'Ống nghiệm 50mL', cap: '50mL', icon: <TestTube size={18} className="text-indigo-600" /> },
              { type: 'volumetric_flask', name_en: 'Volumetric Flask', name_vi: 'Bình định mức', cap: '100mL', icon: <FlaskConical size={18} className="text-cyan-600" /> },
            ]
          },
          {
            id: 'volumetric',
            title_en: 'Volumetric & Transfer',
            title_vi: 'Định lượng & Rót dịch',
            items: [
              { type: 'cylinder', name_en: 'Graduated Cylinder', name_vi: 'Ống đong 100mL', cap: '100mL', icon: <div className="w-3 h-5 border-2 border-indigo-500 rounded-xs flex flex-col justify-end"><div className="h-2 bg-indigo-400 w-full" /></div> },
              { type: 'wash_bottle', name_en: 'Wash Bottle 250mL', name_vi: 'Bình tia nước cất', cap: '250mL', icon: <Droplet size={18} className="text-sky-500" /> },
              { type: 'tool_pipette', name_en: 'Pasteur Pipette', name_vi: 'Pipet nhỏ giọt', cap: '2mL', icon: <Pipette size={18} className="text-teal-600" /> },
              { type: 'tool_burette', name_en: 'Burette Stand', name_vi: 'Buret chuẩn độ', cap: '50mL', icon: <div className="w-2.5 h-5 border-l-2 border-r-2 border-b-2 border-purple-500 flex flex-col justify-end"><div className="h-3 bg-purple-300 w-full" /></div> },
            ]
          },
          {
            id: 'thermal',
            title_en: 'Thermal & Ignition',
            title_vi: 'Đun nóng & Nhiệt độ',
            items: [
              { type: 'burner', name_en: 'Bunsen Burner', name_vi: 'Đèn cồn đun nóng', cap: 'Flame', icon: <Flame size={18} className="text-amber-500" /> },
              { type: 'hot_plate', name_en: 'Hot Plate & Stirrer', name_vi: 'Bếp gia nhiệt & Khuấy từ', cap: 'Plate', icon: <div className="w-4 h-3.5 border-2 border-orange-500 rounded bg-orange-100 flex items-center justify-center text-[10px]">♨️</div> },
              { type: 'crucible', name_en: 'Porcelain Crucible', name_vi: 'Chén nung sứ 50mL', cap: '50mL', icon: <div className="w-4 h-4 border-2 border-amber-600 rounded-b-md bg-amber-50 shadow-xs" /> },
              { type: 'watch_glass', name_en: 'Watch Glass 40mL', name_vi: 'Kính đồng hồ 40mL', cap: '40mL', icon: <div className="w-5 h-2.5 border-b-2 border-l border-r border-cyan-500 rounded-b-full bg-cyan-100/40" /> },
              { type: 'petri_dish', name_en: 'Petri Dish 60mL', name_vi: 'Đĩa Petri 60mL', cap: '60mL', icon: <div className="w-5 h-2 border-2 border-emerald-500 rounded-xs bg-emerald-50/50" /> },
            ]
          },
          {
            id: 'separation',
            title_en: 'Separation & Filtration',
            title_vi: 'Tách chiết & Lọc',
            items: [
              { type: 'separatory_funnel', name_en: 'Separatory Funnel', name_vi: 'Phễu chiết quả lê', cap: '150mL', icon: <div className="w-4 h-5 border-2 border-emerald-600 rounded-t-full rounded-b-xs flex items-center justify-center text-[9px] font-bold text-emerald-700">⚗️</div> },
              { type: 'filter_funnel', name_en: 'Filter Funnel 75mL', name_vi: 'Phễu lọc có giấy lọc', cap: '75mL', icon: <Filter size={18} className="text-emerald-600" /> },
              { type: 'evaporating_dish', name_en: 'Evaporating Dish', name_vi: 'Bát sứ cô cạn', cap: '100mL', icon: <div className="w-5 h-3 border-b-2 border-l border-r border-slate-400 rounded-b-xl bg-slate-100" /> },
              { type: 'condenser', name_en: 'Liebig Condenser', name_vi: 'Ống sinh hàn Liebig', cap: '120mL', icon: <Layers size={18} className="text-sky-600" /> },
              { type: 'pneumatic_trough', name_en: 'Pneumatic Trough', name_vi: 'Chậu thu khí dời nước', cap: 'Trough', icon: <div className="w-4 h-3 border-2 border-sky-500 rounded bg-sky-100 flex items-center justify-center text-[10px]">🫧</div> },
              { type: 'stopper', name_en: 'Rubber Stopper + Tube', name_vi: 'Nút cao su & Ống dẫn khí', cap: 'Plug', icon: <div className="w-4 h-4 bg-slate-700 text-white rounded-b flex items-center justify-center text-[9px] font-bold">⊥</div> },
            ]
          },
          {
            id: 'tools',
            title_en: 'Tools & Analytics',
            title_vi: 'Dụng cụ & Đo lường',
            items: [
              { type: 'retort_stand', name_en: 'Retort Stand', name_vi: 'Giá thí nghiệm sắt', cap: 'Stand', icon: <div className="w-3 h-5 border-l-2 border-slate-700 flex flex-col justify-end"><div className="w-3 h-1 bg-slate-800" /></div> },
              { type: 'retort_clamp', name_en: 'Retort Clamp', name_vi: 'Kẹp sắt vặn ốc', cap: 'Clamp', icon: <div className="w-4 h-2 border-t-2 border-b-2 border-slate-600" /> },
              { type: 'mortar_pestle', name_en: 'Mortar & Pestle', name_vi: 'Cối & Chày sứ', cap: '80mL', icon: <div className="w-4 h-3.5 border-2 border-violet-500 rounded-b-lg bg-violet-50 flex items-center justify-center text-[10px]">🥣</div> },
              { type: 'test_tube_rack', name_en: 'Test Tube Rack', name_vi: 'Giá để ống nghiệm', cap: 'Rack', icon: <div className="w-5 h-3 border-2 border-amber-800 rounded-xs flex gap-0.5 justify-center items-center"><div className="w-1 h-2 bg-blue-400 rounded-xs" /><div className="w-1 h-2 bg-purple-400 rounded-xs" /></div> },
              { type: 'tongs', name_en: 'Crucible Tongs', name_vi: 'Kẹp gắp chén nung', cap: 'Tongs', icon: <div className="w-4 h-4 border-2 border-slate-600 rounded-full flex items-center justify-center text-[9px] font-bold">✂</div> },
              { type: 'tool_balance', name_en: 'Analytical Balance', name_vi: 'Cân phân tích điện tử', cap: '0.001g', icon: <Scale size={18} className="text-indigo-600" /> },
              { type: 'tool_stirring_rod', name_en: 'Glass Stirring Rod', name_vi: 'Đũa thủy tinh', cap: 'Tool', icon: <Wand2 size={18} className="text-blue-500" /> },
              { type: 'tool_thermometer', name_en: 'Thermometer Probe', name_vi: 'Nhiệt kế điện tử', cap: 'Tool', icon: <Thermometer size={18} className="text-rose-500" /> },
              { type: 'tool_spatula', name_en: 'Chemical Spatula', name_vi: 'Thìa lấy hóa chất', cap: 'Tool', icon: <div className="w-4 h-1 bg-slate-500 rounded-full" /> },
              { type: 'tool_sponge', name_en: 'Cleaning Sponge', name_vi: 'Bọt biển / Khăn lau vết loang', cap: 'Clean', icon: <div className="w-4 h-3.5 border-2 border-emerald-500 rounded bg-emerald-100 flex items-center justify-center text-[10px]">🧽</div> },
            ]
          }
        ];

        const handleEquipClick = (item: any) => {
          if (item.type === 'burner') {
            useAppStore.getState().addBurner();
          } else if (item.type === 'tool_pipette') {
            const cur = useAppStore.getState().activeTool;
            useAppStore.getState().setActiveTool(cur === 'pipette' ? 'none' : 'pipette');
          } else if (item.type === 'tool_stirring_rod') {
            const cur = useAppStore.getState().activeTool;
            useAppStore.getState().setActiveTool(cur === 'stirring_rod' ? 'none' : 'stirring_rod');
          } else if (item.type === 'tool_thermometer') {
            const cur = useAppStore.getState().activeTool;
            useAppStore.getState().setActiveTool(cur === 'thermometer' ? 'none' : 'thermometer');
          } else if (item.type === 'tool_spatula') {
            const cur = useAppStore.getState().activeTool;
            useAppStore.getState().setActiveTool(cur === 'spatula' ? 'none' : 'spatula');
          } else if (item.type === 'tool_sponge') {
            const cur = useAppStore.getState().activeTool;
            useAppStore.getState().setActiveTool(cur === 'sponge' ? 'none' : 'sponge');
          } else if (item.type === 'tool_balance') {
            useAppStore.getState().setCameraPreset('front');
          } else if (item.type === 'tool_burette') {
            useAppStore.getState().setCameraPreset('front');
            useAppStore.getState().setRightSidebarOpen(true);
          } else {
            const tour = useLabTour.getState();
            const practising = tour.active && LAB_TOUR_STEPS[tour.index].id === 'add-beaker' && item.type === 'beaker';
            addVessel(item.type, language === 'en' ? item.name_en : item.name_vi, practising ? [0, 0, 4] : undefined);
          }
        };

        const q = equipSearch.trim().toLowerCase();

        return (
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/40">
            {/* Equipment Search Bar */}
            <div className="p-2.5 border-b border-slate-100 bg-white">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder={t('Search 20+ apparatus...', 'Tìm hơn 20 loại dụng cụ...')}
                  value={equipSearch}
                  onChange={e => setEquipSearch(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors bg-slate-50/50"
                />
              </div>
            </div>

            {/* Categorized Sections */}
            <div className="flex-1 p-3 overflow-y-auto space-y-3.5">
              {categories.map(cat => {
                const visibleItems = cat.items.filter(it =>
                  !q ||
                  it.name_en.toLowerCase().includes(q) ||
                  it.name_vi.toLowerCase().includes(q) ||
                  it.type.toLowerCase().includes(q)
                );
                if (visibleItems.length === 0) return null;

                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
                      <span>{language === 'en' ? cat.title_en : cat.title_vi}</span>
                      <span className="text-[9px] text-slate-400 font-mono">({visibleItems.length})</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {visibleItems.map(item => (
                        <button
                          key={item.type}
                          data-tour={item.type === 'beaker' ? 'add-beaker' : undefined}
                          onClick={() => handleEquipClick(item)}
                          className="flex flex-col items-center justify-center p-2.5 bg-white border border-slate-200/80 rounded-xl hover:bg-blue-50 hover:border-blue-300 hover:shadow-xs transition-all group relative text-center"
                          title={language === 'en' ? item.name_en : item.name_vi}
                        >
                          <div className="mb-1.5 group-hover:scale-110 transition-transform">
                            {item.icon}
                          </div>
                          <span className="text-[11px] font-bold text-slate-800 group-hover:text-blue-700 leading-tight">
                            {language === 'en' ? item.name_en : item.name_vi}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono mt-0.5">
                            {item.cap}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* CURRICULUM & EXPERIMENTS TAB */}
      {(activeTab === 'experiments' || keepPractice) && (
        <div className={activeTab === 'experiments' ? 'flex-1 p-3.5 overflow-y-auto' : 'hidden'}>
          <React.Suspense fallback={<p className="text-xs text-slate-500 p-2">{t('Loading experiments...', 'Đang tải danh sách bài học...')}</p>}>
            <GuidedExperimentPanel onOpenTitration={onOpenTitration} visible={leftSidebarOpen && activeTab === 'experiments'} />
          </React.Suspense>
        </div>
      )}

      {/* SAFETY & PPE ADVISORY TAB */}
      {activeTab === 'safety' && (
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase tracking-wider">
              <ShieldAlert size={16} />
              <span>{t('Active Safety Protocol', 'Quy tắc an toàn hiện hành')}</span>
            </div>
            <p className="text-[11px] text-amber-700 leading-relaxed">
              {t('Real-time inspection of active reagents on the workbench and mandated protective gear.', 'Kiểm tra mức độ nguy hiểm của các chất trên bàn và trang bị bảo hộ bắt buộc.')}
            </p>
          </div>

          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">{t('Identified GHS Hazards', 'Phân loại nguy hiểm GHS')}</h4>
            {safetyInfo.hazards.length === 0 ? (
              <p className="text-xs text-slate-400 italic">{t('No hazardous chemicals on table.', 'Không có hóa chất nguy hại trên bàn.')}</p>
            ) : (
              <div className="space-y-1.5">
                {safetyInfo.hazards.map(hazard => (
                  <div key={hazard} className="p-2 bg-red-50 text-red-800 rounded-lg border border-red-200 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle size={14} className="text-red-600 shrink-0" />
                    <span className="uppercase">{hazard.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </ResizableSidebar>
  );
}

const RightSidebar = React.memo(function RightSidebar({ activeTab, setActiveTab }: {
  activeTab: InspectorTab; setActiveTab: React.Dispatch<React.SetStateAction<InspectorTab>>;
}) {
  const rightSidebarOpen = useAppStore(state => state.rightSidebarOpen);
  const lastMixResult = useAppStore(state => state.lastMixResult);
  const isMixing = useAppStore(state => state.isMixing);
  const mixError = useAppStore(state => state.mixError);
  const language = useAppStore(state => state.language);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);
  const selectedReactionVessel = useAppStore(state =>
    activeTab === 'reaction' && state.selectedVesselId ? state.vessels[state.selectedVesselId] : null
  );

  // While titrating, vessel changes should leave the alignment controls visible.
  useEffect(() => {
    if (selectedVesselId) {
      setActiveTab(current => current === 'titration' ? current : 'vessel');
    }
  }, [selectedVesselId, setActiveTab]);

  // A measured drop can trigger a reaction without ending the titration.
  useEffect(() => {
    if (lastMixResult) {
      setActiveTab(current => current === 'titration' ? current : 'reaction');
    }
  }, [lastMixResult, setActiveTab]);

  if (!rightSidebarOpen) return null;

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  return (
    <ResizableSidebar side="right" className="bg-white border-l border-slate-200 shadow-sm">
      {/* Tab Header */}
      <div className="flex items-center border-b border-slate-200 bg-slate-50/50">
        <button
          onClick={() => setActiveTab('vessel')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'vessel' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Vessel', 'Thông tin bình')}
        </button>
        <button
          onClick={() => setActiveTab('reaction')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'reaction' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Reaction', 'Phản ứng')}
        </button>
        <button
          onClick={() => setActiveTab('titration')}
          className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'titration' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {t('Titration', 'Chuẩn độ')}
        </button>
        <button
          onClick={useAppStore.getState().toggleRightSidebar}
          className="px-2.5 py-2 text-slate-400 hover:text-slate-700"
          aria-label={t('Close panel', 'Đóng bảng')} title={t('Close panel', 'Đóng bảng')}
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {activeTab === 'vessel' ? (
          <VesselInspector />
        ) : activeTab === 'titration' ? (
          <React.Suspense fallback={<p className="text-xs text-slate-500 p-2">{t('Loading titration panel...', 'Đang tải bảng chuẩn độ...')}</p>}>
            <TitrationPanel />
          </React.Suspense>
        ) : (
          <>
            {isMixing && (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-xs text-slate-500 font-medium animate-pulse">{t('Analyzing chemical dynamics...', 'Đang tính toán động học phản ứng...')}</p>
              </div>
            )}

            {mixError && (
              <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-200">
                {t('Error', 'Lỗi')}: {mixError}
              </div>
            )}

            {!isMixing && !lastMixResult && !mixError && (
              <div className="text-center py-12 px-3 space-y-2.5">
                <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto">
                  <Sparkles size={20} />
                </div>
                <h4 className="text-xs font-bold text-slate-700">{t('Awaiting Experiment Action', 'Đang đợi thao tác thí nghiệm')}</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {t('Pour or mix chemicals into any vessel to observe realistic color transformations, precipitates, gas generation, and balanced equations.', 'Rót hoặc pha trộn hóa chất vào bình để quan sát sự chuyển màu, kết tủa, thoát khí và phương trình ion.')}
                </p>
              </div>
            )}

            {!isMixing && lastMixResult && (
              <div className="space-y-3 text-xs">
                {/* Summary & Resolution Provenance */}
                <section className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('Reaction Overview', 'Tổng quan phản ứng')}</h3>
                    {((lastMixResult as any)._resolutionSource || (lastMixResult.confidence === 1.0 ? 'deterministic' : null)) && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-blue-100 text-blue-800">
                        {(lastMixResult as any)._resolutionSource === 'firestore'
                          ? t('Database Verified', 'Đã lưu DB')
                          : (lastMixResult as any)._resolutionSource === 'memory_cache'
                          ? t('Cached', 'Bộ nhớ đệm')
                          : (lastMixResult as any)._resolutionSource === 'gemini'
                          ? t('AI Analyzed', 'Phân tích AI')
                          : t('Standard Reaction', 'Phản ứng chuẩn')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-900 leading-relaxed">{lastMixResult.summary}</p>
                </section>

                {/* Balanced Chemical Equation */}
                <section className="space-y-1.5">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('Balanced Chemical Equation', 'Phương trình hóa học')}</h3>
                  <ChemicalEquationCard
                    equation={lastMixResult.equation}
                    ionicEquation={lastMixResult.ionic_equation}
                    deltaH_kJ={(lastMixResult as any).deltaH_kJ}
                    vessel={selectedReactionVessel}
                    language={language}
                    theme="dark"
                  />
                </section>

                {/* Physical Observations */}
                <section className="space-y-1">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('Physical Phenomena', 'Hiện tượng quan sát được')}</h3>
                  <p className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 text-slate-700 leading-relaxed">
                    {lastMixResult.observable_changes}
                  </p>
                </section>

                {/* Safety Advisory */}
                {lastMixResult.is_dangerous && (
                  <section className="p-3 bg-red-50 rounded-xl border border-red-200 shadow-xs space-y-1">
                    <h3 className="text-[10px] font-bold text-red-600 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle size={13} /> {t('Hazard & Safety Notice', 'Lưu ý an toàn thí nghiệm')}
                    </h3>
                    <p className="text-[11px] text-red-900 leading-relaxed font-medium">
                      {lastMixResult.safety_notes}
                    </p>
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </ResizableSidebar>
  );
});

const TargetRecognitionHUD = React.memo(function TargetRecognitionHUD() {
  const nearestPourTargetId = useAppStore(state => state.nearestPourTargetId);
  const hoveredVesselId = useAppStore(state => state.hoveredVesselId);
  const hoveredBurnerId = useAppStore(state => state.hoveredBurnerId);
  const draggingChemical = useAppStore(state => state.isDraggingChemical);
  const isDraggingChemical = !!draggingChemical;
  const language = useAppStore(state => state.language);

  const burnerTarget = useAppStore(state => (isDraggingChemical && hoveredBurnerId ? state.burners[hoveredBurnerId] : null));
  const targetId = nearestPourTargetId || (isDraggingChemical ? hoveredVesselId : null);
  const target = useAppStore(state => targetId ? state.vessels[targetId] : null);

  if (burnerTarget && draggingChemical) {
    const lit = burnerIsBurning(burnerTarget);
    const isRefuel = !lit && draggingChemical === 'C2H5OH';
    return (
      <div className="lab-target-hud absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[calc(100%-1.5rem)]">
        <div className={`backdrop-blur-md text-white text-xs font-bold px-4 py-2 rounded-full shadow-xl border flex items-center gap-2 ${
          isRefuel
            ? 'bg-sky-600/92 border-sky-300/60'
            : lit
              ? 'bg-gradient-to-r from-orange-600/95 to-amber-600/95 border-amber-300/70'
              : 'bg-slate-800/95 border-amber-400/60'
        }`}>
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>
            {isRefuel
              ? (language === 'en' ? '⛽ Drop to safely refuel Alcohol Burner' : uiText('⛽ Thả để châm cồn an toàn vào Đèn cồn'))
              : lit
                ? (language === 'en' ? `🔥 Drop ${draggingChemical} into Flame — Trigger Flame Reaction!` : uiText(`🔥 Thả ${draggingChemical} vào ngọn lửa Đèn cồn — Phản ứng cháy!`))
                : (language === 'en' ? `🧪 Prime ${draggingChemical} on Unlit Burner (Press B to ignite)` : uiText(`🧪 Đặt mẫu ${draggingChemical} lên Đèn cồn (Bấm B để châm lửa)`))}
          </span>
        </div>
      </div>
    );
  }

  if (!target) return null;

  return (
    <div className="lab-target-hud absolute top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none max-w-[calc(100%-1.5rem)]">
      <div className="bg-emerald-600/90 backdrop-blur-md text-white text-xs font-bold px-4 py-2 rounded-full shadow-xl border border-emerald-400/50 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-white animate-ping" />
        <span>
          {nearestPourTargetId
            ? (language === 'en' ? `🎯 Pour liquid into: ${target.name}` : `🎯 Nhận diện đích rót: ${target.name}`)
            : (language === 'en' ? `🎯 Drop into: ${target.name}` : `🎯 Nhận diện thả vào: ${target.name}`)}
        </span>
        <span className="shrink-0 text-[10px] bg-emerald-700 px-2 py-0.5 rounded-full font-mono">
          {Number.isFinite(target.volume_ml) ? target.volume_ml.toFixed(1) : '0.0'} mL
        </span>
      </div>
    </div>
  );
});

export default function App() {
  const [workspace, setWorkspace] = useState<'manual' | 'auto'>(() => new URLSearchParams(window.location.search).get('mode') === 'auto' ? 'auto' : 'manual');
  const [catalogTab, setCatalogTab] = useState<CatalogTab>(() => new URLSearchParams(window.location.search).has('experiment') ? 'experiments' : 'chemicals');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('vessel');
  const openTitration = React.useCallback(() => {
    setInspectorTab('titration');
    useAppStore.getState().setRightSidebarOpen(true);
  }, []);
  const openReactionInspector = React.useCallback(() => {
    setInspectorTab('reaction');
    useAppStore.getState().setRightSidebarOpen(true);
  }, []);
  const [guideDestination, setGuideDestination] = useState<GuideDestination | null>(null);
  const guide = useLabOnboarding(false);
  const tourActive = useLabTour(state => state.active);
  const tourIndex = useLabTour(state => state.index);
  const tourStep = LAB_TOUR_STEPS[tourIndex].id;
  useEffect(() => {
    useLabTour.getState().initialize(!isDev && !useAppStore.getState().isPresentationMode, window.location.search);
  }, []);
  const changeWorkspace = (mode: 'manual' | 'auto') => {
    setWorkspace(mode);
    const url = new URL(window.location.href);
    if (mode === 'auto') url.searchParams.set('mode', 'auto'); else url.searchParams.delete('mode');
    window.history.replaceState(null, '', url);
  };
  const practiceGuideStep = (destination: GuideDestination) => {
    changeWorkspace(destination === 'auto' ? 'auto' : 'manual');
    setGuideDestination(destination);
  };
  useEffect(() => {
    if (!guideDestination) return;
    // Apply after the previous workspace has restored its panel state on exit.
    if (workspace === 'manual') {
      if (guideDestination === 'equipment') setCatalogTab('instruments');
      if (guideDestination === 'chemicals') setCatalogTab('chemicals');
      if (guideDestination === 'lessons') setCatalogTab('experiments');
      if (guideDestination !== 'manual') useAppStore.setState({
        leftSidebarOpen: guideDestination !== 'inspect', rightSidebarOpen: guideDestination === 'inspect',
      });
    }
    setGuideDestination(null);
  }, [guideDestination, workspace]);
  const openedExperiment = React.useRef<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('experiment');
    if (!id || openedExperiment.current === id) return;
    openedExperiment.current = id;
    const state = useAppStore.getState();
    const experiment = EXPERIMENT_CURRICULUM.find(e => e.id === id);
    if (!experiment) { state.showToast('Không tìm thấy bộ thí nghiệm được liên kết.', 'warning'); return; }
    state.setupExperimentPreset(id);
    useAppStore.setState({ leftSidebarOpen: true, rightSidebarOpen: true, isSimulationPaused: false });
    state.showToast(`Đã chuẩn bị: ${experiment.title_vi}`, 'success');
  }, []);
  const leftSidebarOpen = useAppStore(state => state.leftSidebarOpen);
  const rightSidebarOpen = useAppStore(state => state.rightSidebarOpen);
  const isPresentationMode = useAppStore(state => state.isPresentationMode);
  const isLabReportOpen = useAppStore(state => state.isLabReportOpen);
  const language = useAppStore(state => state.language);
  const toggleLeftSidebar = useAppStore(state => state.toggleLeftSidebar);
  const toggleRightSidebar = useAppStore(state => state.toggleRightSidebar);

  const lastPanels = React.useRef({ left: leftSidebarOpen, right: rightSidebarOpen });
  useEffect(() => {
    const previous = lastPanels.current;
    lastPanels.current = { left: leftSidebarOpen, right: rightSidebarOpen };
    if (workspace === 'manual' && window.innerWidth < 1024 && leftSidebarOpen && rightSidebarOpen) {
      useAppStore.setState(previous.left && !previous.right ? { leftSidebarOpen: false } : { rightSidebarOpen: false });
    }
  }, [leftSidebarOpen, rightSidebarOpen, workspace]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const panel = document.activeElement?.closest('[data-sidebar]')?.getAttribute('data-sidebar');
      useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false });
      if (panel) document.querySelector<HTMLButtonElement>(`[aria-controls="lab-${panel}-panel"]`)?.focus();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);

  useEffect(() => {
    if (workspace === 'auto') return;
    const onKeyDown = (e: KeyboardEvent) => {
      handleLabKeyDown(e);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspace]);

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  return (
    <div className="lab-app flex flex-col h-dvh w-full overflow-hidden bg-slate-50 font-sans text-slate-800 select-none">

      {/* Gentle Top-Right Toast Notification System */}
      <Toast />

      {/* Chemical Measurement, Litmus Paper & Student Lab Report Dialogs */}
      {workspace === 'manual' && (
        <>
          <DosageModal guidedAmount={tourActive && tourStep === 'confirm-water' ? 10 : undefined} />
          <LitmusTestModal />
          {isLabReportOpen && <React.Suspense fallback={null}><LabReportModal /></React.Suspense>}
        </>
      )}

      {!isPresentationMode && <LabNavigation workspace={workspace} onWorkspaceChange={changeWorkspace} onOpenGuide={() => useLabTour.getState().start()} guideStep={useLabTour.getState().completed ? undefined : tourIndex + 1} />}

      <LabTour visible={!guide.open} workspace={workspace} catalogTab={catalogTab} onWorkspaceChange={changeWorkspace} onCatalogTabChange={setCatalogTab} onReference={guide.show} />

      {guide.open && <LabOnboarding guide={guide} language={language} onLanguageChange={useAppStore.getState().setLanguage} onPractice={practiceGuideStep} />}

      {workspace === 'auto' ? <React.Suspense fallback={<div className="grid flex-1 place-items-center bg-[#091321] text-sm text-cyan-100">Đang chuẩn bị bàn tự động…</div>}><AutoLabWorkspace onExit={() => changeWorkspace('manual')} /></React.Suspense> : <React.Suspense fallback={<div className="grid flex-1 place-items-center bg-slate-100 text-sm text-slate-500">Đang chuẩn bị bàn thao tác…</div>}>
      {/* Workbench Secondary Toolbar (Camera, Undo/Redo, Grid, Modes, Speeds) */}
      <WorkbenchToolbar />

      {/* Main Lab Area */}
      <div id="manual-lab" role="tabpanel" aria-labelledby="manual-lab-tab" className="flex flex-1 min-h-0 overflow-hidden relative">
        {(leftSidebarOpen || rightSidebarOpen) && <button className="lab-sidebar-backdrop" aria-label={t('Close panels', 'Đóng các bảng')}
          onClick={() => useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false })} />}
        <LeftSidebar activeTab={catalogTab} setActiveTab={setCatalogTab} guidedStep={tourActive ? tourStep : undefined}
          onOpenTitration={openTitration} />

        {/* 3D Interactive Workbench Viewport */}
        <main
          data-lab-viewport className="flex-1 min-w-0 flex flex-col relative bg-slate-100 overflow-hidden"
        >
          {/* Top-Left Floating Controls: Measurement Telemetry HUD */}
          <div className="absolute top-3 left-3 right-3 z-20 pointer-events-none flex flex-col items-start gap-2">
            <MeasurementHUD />
          </div>

          {/* Real-time Pour Telemetry HUD & Multi-device Controls */}
          <PourHUD />
          <PourInput />

          {/* Interactive Lab Reality Tools & Controls */}
          <ControlRing />
          <CheatSheet />
          <RadialMenu />

          {/* Dynamic Pour & Drop Target Recognition HUD */}
          <TargetRecognitionHUD />

          {/* Cobalt Blue Glass Optical Viewing Lens */}
          <CobaltGlassOverlay />

          {/* Skill & Flame Spectrum Unlock Micro-Banner */}
          <SkillUnlockBanner />

          {/* Easy-Access Alcohol Burner Control Dock & Quick Flame Lab */}
          <BurnerControlBar />

          {/* Smart Contextual Lab Guidance & Live Equation HUD */}
          <ContextualLabGuideHUD onOpenReactionInspector={openReactionInspector} />

          {/* 3D Scene Viewport */}
          <div className="flex-1 min-h-0 min-w-0 relative z-0">
            <ErrorBoundary onReset={() => useAppStore.getState().resetWorkbench()}>
              <LabScene />
            </ErrorBoundary>
          </div>
        </main>

        <RightSidebar activeTab={inspectorTab} setActiveTab={setInspectorTab} />
        {isDev && (
          <React.Suspense fallback={null}>
            <VfxGallery />
          </React.Suspense>
        )}
      </div>
      </React.Suspense>}
    </div>
  );
}
