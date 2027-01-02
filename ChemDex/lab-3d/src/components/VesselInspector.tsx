import { freePrecipitateCohorts } from '../science/freePrecipitateCohorts';
import { metalSurfaceAppearances } from '../science/metalSurfaceAppearance';
import { SolidObservation } from './SolidObservation';
import { CollectedSample, GasObservation } from './GasObservation';
import { quickHeatPatch, quickHeatTarget, roomTemperature } from '../engine/quickHeat';
import { AluminumGelMeter } from './AluminumGelMeter';
import { shardManager } from '../damage/Shards';
import { ManualGasTest } from './GasProbeControls';
import { solutionAcidity } from '../science/aqueousTemperature';
import { canStirVessel } from '../science/stirring';
import { readSample } from '../handling/instrumentReadings';
import { computeUniversalVesselTelemetry } from '../science/universalTelemetry';
import { bulkAqueousConcentrations } from '../science/liquidLayers';
import React, { useMemo, useState } from 'react';
import { useAppStore, getChemical } from '../store/useAppStore';
import { 
  Trash2, Copy, Lock, Unlock, RotateCw, Focus, 
  Thermometer, Gauge, Beaker, Flame, Snowflake, 
  Sparkles, FlaskConical, TestTube, Check, Edit2, ArrowRight, Bot,
  AlertTriangle, RefreshCw, Droplets, Wind, Sliders, Activity, ChevronDown, ChevronUp
} from 'lucide-react';
import { formatTemperature, formatPH, formatVolume } from '../utils/units';
import { AIReactionQueryModal } from './AIReactionQueryModal';
import { WashBottleControls } from './WashBottleControls';
import { FunnelFlowControls } from './FunnelFlowControls';
import { HotPlateControls } from './HotPlateControls';
import { CondenserCoolingControls } from './CondenserCoolingControls';
import { CopperAmmoniaReadout } from './CopperAmmoniaReadout';
import { LandoltClockReadout } from './LandoltClockReadout';
import { BenchControls } from './BenchControls';
import { LibrarySpecimenControls } from './LibrarySpecimenControls';
import { ChemicalEquationCard, ChemicalFormula } from './ChemicalEquationView';
import { uiText } from '../utils/uiText';

export function VesselInspector() {
  const selectedVesselId = useAppStore(s => s.selectedVesselId);
  const paused = useAppStore(s => s.isSimulationPaused);
  const vessel = useAppStore(s => (s.selectedVesselId ? s.vessels[s.selectedVesselId] : null));
  const vesselIds = useAppStore(s => s.vesselIds);
  const burnerIds = useAppStore(s => s.burnerIds);
  const selectedBurnerId = useAppStore(s => s.selectedBurnerId);
  const activeKineticsEntry = useAppStore(s => (s.selectedVesselId ? s.activeKinetics[s.selectedVesselId] : undefined));
  const language = useAppStore(s => s.language);
  const setSelectedVesselId = useAppStore(s => s.setSelectedVesselId);
  const setVesselState = useAppStore(s => s.setVesselState);
  const duplicateVessel = useAppStore(s => s.duplicateVessel);
  const removeVessel = useAppStore(s => s.removeVessel);
  const toggleLockVessel = useAppStore(s => s.toggleLockVessel);
  const focusVessel = useAppStore(s => s.focusVessel);
  const replaceShatteredVessel = useAppStore(s => s.replaceShatteredVessel);
  const cleanGlassDebris = useAppStore(s => s.cleanGlassDebris);
  const grindMortar = useAppStore(s => s.grindMortar);
  const toggleStopcock = useAppStore(s => s.toggleStopcock);
  const emptyVessel = useAppStore(s => s.emptyVessel);
  const cleanVesselStain = useAppStore(s => s.cleanVesselStain);
  const squirtWashBottle = useAppStore(s => s.squirtWashBottle);
  const invertVolumetricFlask = useAppStore(s => s.invertVolumetricFlask);
  const toggleCondenserWater = useAppStore(s => s.toggleCondenserWater);
  const sealVessel = useAppStore(s => s.sealVessel);
  const collecting = useAppStore(s => !!vessel && s.gasTubeIds.some(id => {
    const tube = s.gasTubes[id];
    return tube?.collect && (tube.targetVesselId === vessel.id || tube.sourceVesselId === vessel.id);
  }));
  const toggleGripWithTongs = useAppStore(s => s.toggleGripWithTongs);
  const placeTestTubeInRack = useAppStore(s => s.placeTestTubeInRack);
  const removeTestTubeFromRack = useAppStore(s => s.removeTestTubeFromRack);
  const vessels = useAppStore.getState().vessels;

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [showUniversalParams, setShowUniversalParams] = useState(true);

  const universal = useMemo(
    () => (vessel ? computeUniversalVesselTelemetry(vessel) : null),
    [vessel]
  );

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  // Settled and suspended fractions share one aggregated formula row.
  const formulas = [...new Set(vessel?.substances)];

  // Empty state if no vessel is selected
  if (!vessel) {
    return (
      <div className="text-center py-10 px-3 space-y-4">
        <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center mx-auto border border-blue-100 shadow-xs">
          <Beaker size={24} />
        </div>
        <div>
          <h4 className="text-xs font-bold text-slate-800">
            {t('No Vessel Selected', 'Chưa chọn bình thí nghiệm')}
          </h4>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            {t('Click on any beaker, flask, or test tube on the workbench to inspect parameters, adjust temperature, test pH, or clean.', 'Nhấp vào bất kỳ bình hoặc ống nghiệm nào trên bàn để xem thông số, điều chỉnh nhiệt độ, thử pH hoặc rửa sạch.')}
          </p>
        </div>

        {/* Quick select buttons for existing vessels */}
        {vesselIds.length > 0 && (
          <div className="space-y-1.5 pt-2 text-left">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-1">
              {t('Vessels on Workbench', 'Bình trên bàn thí nghiệm')} ({vesselIds.length})
            </span>
            <div className="space-y-1">
              {vesselIds.map(id => {
                const v = vessels[id];
                if (!v) return null;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setSelectedVesselId(id);
                      focusVessel(id);
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/80 hover:border-blue-200 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                        {v.type === 'flask' ? <FlaskConical size={13} /> : v.type === 'test_tube' ? <TestTube size={13} /> : <Beaker size={13} />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600">
                          {v.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {v.volume_ml.toFixed(0)} / {v.capacity_ml} mL
                        </div>
                      </div>
                    </div>
                    <ArrowRight size={13} className="text-slate-400 group-hover:text-blue-500 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  const concentrations = bulkAqueousConcentrations(vessel);
  const handleStartEditName = () => {
    setEditedName(vessel.name);
    setIsEditingName(true);
  };

  const handleSaveName = () => {
    if (editedName.trim()) {
      setVesselState(vessel.id, { name: editedName.trim() });
    }
    setIsEditingName(false);
  };

  const fillPercentage = Math.min(100, Math.round((vessel.volume_ml / (vessel.capacity_ml || 100)) * 100));

  // Acidity follows the neutral point at the model temperature.
  // When strict ideal-dilute speciation does not cover a multi-solute/oxidizer/dye mixture,
  // seamlessly present the Universal Charge-Balance & Hydrolysis pH solver.
  const observation = readSample(vessel);
  const strictPh = observation.ph ?? NaN;
  const measuredPh = Number.isFinite(strictPh) ? strictPh : (universal?.ph ?? NaN);
  const effectiveRefTemp = observation.referenceTemperature_c ?? Math.max(0, Math.min(100, vessel.temperature_c));
  const acidity = (ph: number) => Number.isFinite(ph) ? solutionAcidity(ph, effectiveRefTemp) : null;
  const getPHColor = (ph: number) => {
    const state = acidity(ph);
    if (state === 'neutral') return 'bg-emerald-500/15 text-emerald-800 border-emerald-300';
    if (state === 'acidic') return ph < 3 ? 'bg-red-500/15 text-red-700 border-red-300' : 'bg-amber-500/15 text-amber-800 border-amber-300';
    if (state === 'basic') return ph > 11 ? 'bg-purple-500/15 text-purple-800 border-purple-300' : 'bg-blue-500/15 text-blue-800 border-blue-300';
    return 'bg-slate-500/15 text-slate-700 border-slate-300';
  };
  const getPHLabel = (ph: number) => {
    const state = acidity(ph);
    if (state === 'neutral') return t('Neutral', 'Trung tính');
    if (state === 'acidic') return ph < 3 ? t('Strongly acidic', 'Axit mạnh') : t('Acidic solution', 'Tính axit');
    if (state === 'basic') return ph > 11 ? t('Strongly basic', 'Kiềm mạnh') : t('Basic solution', 'Tính kiềm');
    return observation.basis === 'scenario' ? t('Scenario pH', 'pH kịch bản')
      : universal?.hasAqueous ? t('Insufficient data', 'Chưa đủ dữ liệu') : t('No aqueous phase', 'Chưa có pha nước');
  };

  const adjustTemperature = (action: 'warm' | 'cool', target?:number) => {
    const state = useAppStore.getState();
    const current = state.vessels[vessel.id];
    if (!current || state.pouringChemical || state.isMixing) return;
    const patch = quickHeatPatch(current, action, target);
    if (patch) setVesselState(current.id, patch);
  };

  const cohorts = freePrecipitateCohorts(vessel);
  const deposits = metalSurfaceAppearances(vessel);
  const hasSuspension = cohorts.length > 0;
  return (
    <div className="space-y-3.5 animate-in fade-in duration-200">
      {/* Vessel Header Card */}
      <div className="bg-white text-slate-900 p-3 rounded-2xl border border-slate-200/95 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center shrink-0">
              {vessel.type === 'flask' ? (
                <FlaskConical size={17} className="text-blue-600" />
              ) : vessel.type === 'test_tube' ? (
                <TestTube size={17} className="text-blue-600" />
              ) : (
                <Beaker size={17} className="text-blue-600" />
              )}
            </div>
            
            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <div className="flex items-center gap-1">
                  <input 
                    type="text" 
                    value={editedName} 
                    onChange={e => setEditedName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleSaveName(); }}
                    autoFocus
                    className="w-full bg-slate-50 text-xs px-2 py-1 rounded border border-blue-400 outline-none text-slate-900 font-bold"
                  />
                  <button onClick={handleSaveName} className="p-1 text-emerald-600 hover:text-emerald-700 cursor-pointer">
                    <Check size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 group cursor-pointer" onClick={handleStartEditName}>
                  <span className="text-xs font-bold tracking-wide truncate text-slate-900">{vessel.name}</span>
                  <Edit2 size={11} className="text-slate-400 group-hover:text-slate-600 transition-colors shrink-0" />
                </div>
              )}
              <span className="text-[10px] text-slate-500 block font-mono capitalize mt-0.5">
                {vessel.type} • {vessel.capacity_ml} mL
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 ml-2">
            <button 
              onClick={() => focusVessel(vessel.id)} 
              className="p-1.5 text-slate-500 hover:text-blue-700 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
              title={t('Focus camera on vessel', 'Tập trung camera vào bình')}
            >
              <Focus size={14} />
            </button>
          </div>
        </div>
      </div>

      <BenchControls key={vessel.id} vessel={vessel} running={!!activeKineticsEntry} />
      <CollectedSample vessel={vessel} en={language==='en'} />
      <ManualGasTest key={`gas-${vessel.id}`} v={vessel} />
      <LibrarySpecimenControls key={`specimen-${vessel.id}`} vesselId={vessel.id} />

      {/* Keep cleanup available after replacing a broken vessel. */}
      {(vessel.isShattered || shardManager.getShards().some(piece => piece.sourceVesselId === vessel.id)) && <button
        onClick={() => cleanGlassDebris(vessel.id)}
        className="w-full py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
      >
        {t('Brush & dustpan: collect this vessel’s landed glass', 'Chổi/hót rác: thu gom kính đã rơi của dụng cụ này')}
      </button>}
      {vessel.isShattered && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3 text-red-700 space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={16} />
            <div className="text-xs">
              <p className="font-bold">{t('Vessel Shattered!', 'Dụng cụ vỡ vụn!')}</p>
              <p className="text-[11px] text-red-600/90 mt-0.5">
                {vessel.shatterReason || t('Thermal shock or physical stress fractured the glassware.', 'Sốc nhiệt hoặc va đập đã phá hủy dụng cụ.')}
              </p>
            </div>
          </div>
          <button
            onClick={() => replaceShatteredVessel(vessel.id)}
            className="w-full py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
          >
            <RefreshCw size={13} />
            <span>{t('Replace with New Glassware', 'Thay dụng cụ mới')}</span>
          </button>
        </div>
      )}

      {/* Realtime Metrics & Gauge */}
      <div data-tour="vessel-measurements" className="grid grid-cols-2 gap-2">
        {/* Volume Fill */}
        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span className="flex items-center gap-1"><Gauge size={12} /> {vessel.gasCollector ? t('Liquid', 'Chất lỏng') : t('Volume', 'Thể tích')}</span>
            <span className="font-bold text-slate-700 font-mono">{fillPercentage}%</span>
          </div>
          <div className="mt-1.5">
            <span className="text-xs font-bold text-slate-900 block">{formatVolume(vessel.volume_ml)}</span>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div 
                className="h-full rounded-full transition-all duration-300"
                style={{ 
                  width: `${fillPercentage}%`,
                  backgroundColor: vessel.liquidColor || '#3b82f6'
                }} 
              />
            </div>
          </div>
        </div>

        {/* Temperature */}
        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span className="flex items-center gap-1"><Thermometer size={12} /> {t('Temp', 'Nhiệt độ')}</span>
            <div className="flex items-center gap-0.5">
              <button 
                onClick={() => adjustTemperature('cool')}
                data-testid="sample-cool"
                disabled={quickHeatTarget(vessel, 'cool') === null}
                title={t('Cool toward room temperature', 'Làm nguội về nhiệt độ phòng') + ' (' + formatTemperature(roomTemperature(vessel)) + ')'}
                className="p-1.5 hover:text-blue-600 rounded transition-colors disabled:opacity-30"
              >
                <Snowflake size={11} />
              </button>
              <button 
                onClick={() => adjustTemperature('warm')}
                data-testid="sample-warm"
                disabled={quickHeatTarget(vessel, 'warm') === null}
                title={t('Warm by up to 35°C. Use the burner for boiling.', 'Tăng tối đa 35°C. Dùng đèn đun để duy trì sôi.')}
                className="p-1.5 hover:text-amber-600 rounded transition-colors disabled:opacity-30"
              >
                <Flame size={11} />
              </button>
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className={`text-xs font-bold font-mono ${vessel.temperature_c > 70 ? 'text-red-600' : 'text-slate-900'}`}>
              {formatTemperature(vessel.temperature_c)}
            </span>
            {vessel.isBoiling && (
              <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1 py-0.2 rounded uppercase">
                {t('Boiling', 'Sôi')}
              </span>
            )}
          </div>
        </div>
      </div>

      {vessel.mass_g > 0 && !vessel.isSealed && !vessel.isLocked && (
        <div className="flex items-center flex-wrap gap-1.5 text-[11px] text-sky-800">
          <Snowflake size={13}/> {t('Chill to', 'Làm lạnh đến')}
          {[10,0].map(temp => <button key={temp} type="button" data-testid={'sample-chill-'+temp}
            className="px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 font-semibold disabled:opacity-40"
            disabled={quickHeatTarget(vessel,'cool',temp)===null}
            onClick={()=>adjustTemperature('cool',temp)}>{temp} °C</button>)}
        </div>
      )}
      {/* pH Indicator Pill */}
      <CopperAmmoniaReadout vessel={vessel} language={language} />
      <LandoltClockReadout vessel={vessel} language={language} />
      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between">
        <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: vessel.liquidColor || '#3b82f6' }} />
          pH Value
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold font-mono text-slate-800" title={observation.reason}>{universal?.phBasis === 'universal-equilibrium' && t('Estimated ', 'Ước tính ')}{formatPH(measuredPh)}</span>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPHColor(measuredPh)}`}>
            {getPHLabel(measuredPh)}
          </span>
        </div>
      </div>

      <AluminumGelMeter />
      {/* Physical State Tags (Precipitate, Gas, Fog, Fumes, Bumping, Pulverized) */}
      {(hasSuspension || vessel.hasGas || vessel.isExplosion || vessel.isSuperheated || vessel.bumpingSurge || (vessel.condensationMist || 0) > 0.15 || (vessel.fumingIntensity || 0) > 0.2 || vessel.isPulverized) && (
        <div className="flex flex-wrap gap-1.5">
          {vessel.isSuperheated && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-red-50 text-red-800 border border-red-200 flex items-center gap-1 animate-pulse">
              <Flame size={11} className="text-red-600" />
              {t('Superheated (Bumping Risk)', 'Quá nhiệt (Nguy cơ nổ bọt)')}
            </span>
          )}
          {vessel.bumpingSurge && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-orange-100 text-orange-900 border border-orange-300 flex items-center gap-1">
              <AlertTriangle size={11} className="text-orange-600" />
              {t('Bumping Surge!', 'Sôi trào đột ngột!')}
            </span>
          )}
          {((vessel.condensationMist || 0) > 0.15) && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 flex items-center gap-1">
              <Droplets size={11} className="text-cyan-600" />
              {t('Headspace Mist', 'Hơi đọng thành bình')}
            </span>
          )}
          {((vessel.fumingIntensity || 0) > 0.2) && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1">
              <Wind size={11} className="text-rose-600" />
              {t('Aerosol Fuming', 'Bốc khói hơi')}
            </span>
          )}
          {vessel.isPulverized && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <Check size={11} className="text-emerald-600" />
              {t('Finely Pulverized', 'Đã nghiền mịn')}
            </span>
          )}
          {hasSuspension && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
              <Sparkles size={11} className="text-amber-600" />
              {t('Precipitate', 'Kết tủa')}
            </span>
          )}
          {vessel.hasGas && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
              {t('Gas evolving', 'Khí sủi bọt')}
            </span>
          )}
        </div>
      )}

      {(hasSuspension || deposits.length > 0) && <SolidObservation
        vessel={vessel} cohorts={cohorts} deposits={deposits} en={language === 'en'} />}
      <GasObservation vessel={vessel} en={language === 'en'} />
      {vessel.glassEtch && (
        <section data-testid="etched-glass" className="space-y-1.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-amber-950">
          <h3 className="font-bold text-xs">{t('HF · Etched glass', 'HF · Thủy tinh đã bị ăn mòn')}</h3>
          <p>{t('The rough surface remains after emptying. This model represents the wetted surface as silica.',
            'Vết mờ vẫn còn khi đổ hết dung dịch. Mô hình quy phần thủy tinh tiếp xúc về SiO₂.')}</p>
          <p className="font-semibold">SiO₂ + 6HF → H₂SiF₆ + 2H₂O</p>
          <p>{t('Illustrative silica loss', 'Lượng SiO₂ hòa tan minh họa')} ≈ {(vessel.glassEtch.silica_g*1000).toFixed(3)} mg</p>
          <p className="font-bold text-red-800">{t('Simulation only. HF is highly toxic and attacks glass.', 'Chỉ mô phỏng. HF rất độc và ăn mòn thủy tinh.')}</p>
        </section>
      )}

      {/* Evaporative Waterline Stain Ring */}
      {((vessel.stainIntensity || 0) > 0.05) && (
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-xl p-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div 
              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0" 
              style={{ backgroundColor: vessel.stainColor || '#b45309' }} 
            />
            <div>
              <span className="font-bold text-amber-900 block">{t('Waterline Stain Ring', 'Vệt cặn bám thành bình')}</span>
              <span className="text-[10px] text-amber-700">
                {t('Evaporative residue deposits', 'Lắng cặn bay hơi')}: {Math.round((vessel.stainIntensity || 0) * 100)}%
              </span>
            </div>
          </div>
          <button
            onClick={() => cleanVesselStain(vessel.id)}
            className="py-1 px-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[11px] shadow-2xs transition-colors shrink-0"
          >
            {t('Scrub Clean', 'Cọ rửa')}
          </button>
        </div>
      )}

      {/* Mortar & Pestle Grinding Control */}
      {vessel.type === 'mortar_pestle' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Mortar & Pestle Pulverizer', 'Cối & Chày Nghiền')}</span>
            <span className="text-[10px] font-mono text-slate-500">
              {vessel.isPulverized ? t('Powder', 'Dạng bột') : t('Solid chunks', 'Dạng hạt')}
            </span>
          </div>
          <button
            onClick={() => grindMortar(vessel.id)}
            className="w-full py-1.5 px-3 bg-stone-700 hover:bg-stone-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
          >
            <RotateCw size={13} />
            <span>{t('Grind Solids with Pestle', 'Dùng chày nghiền mịn chất rắn')}</span>
          </button>
        </div>
      )}

      {['filter_funnel', 'separatory_funnel'].includes(vessel.type) && <FunnelFlowControls vessel={vessel} />}
      {/* Separatory Funnel Stopcock Control */}
      {vessel.type === 'separatory_funnel' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Separatory Funnel Valve', 'Khóa van phễu chiết')}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              vessel.stopcockOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
            }`}>
              {vessel.stopcockOpen ? t('Open (Draining)', 'Đang mở (Xả đáy)') : t('Closed (Sealed)', 'Đang khóa')}
            </span>
          </div>
          
          {((vessel.immiscibleOrganicVolume_ml || 0) > 0) && (
            <div className="bg-white/90 p-2 rounded-lg border border-slate-200 text-[11px] space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">{t('Organic Layer', 'Pha hữu cơ')}:</span>
                <span className="font-mono font-bold text-slate-800">{vessel.immiscibleOrganicVolume_ml?.toFixed(1)} mL</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">{t('Aqueous Layer', 'Pha nước')}:</span>
                <span className="font-mono font-bold text-slate-800">{Math.max(0, vessel.volume_ml - (vessel.immiscibleOrganicVolume_ml ?? 0)).toFixed(1)} mL</span>
              </div>
            </div>
          )}

          <button
            onClick={() => toggleStopcock(vessel.id)}
            className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs ${
              vessel.stopcockOpen 
                ? 'bg-amber-600 hover:bg-amber-700 text-white' 
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            <Sliders size={13} />
            <span>{vessel.stopcockOpen ? t('Close Stopcock Valve', 'Đóng khóa van xả') : t('Open Stopcock Valve (Drain)', 'Mở khóa van xả đáy')}</span>
          </button>
        </div>
      )}

      {/* Filter Funnel Filtration & Residue Control */}
      {vessel.type === 'filter_funnel' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Gravity Filtration Funnel', 'Phễu Lọc Trọng Lực')}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              vessel.isFiltrating ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-700'
            }`}>
              {vessel.isFiltrating ? t('Dripping Filtrate...', 'Đang lọc...') : t('Ready', 'Sẵn sàng')}
            </span>
          </div>

          {(vessel.filterPaperResidue_g || 0) > 0 && (
            <div className="bg-amber-50/90 border border-amber-200 p-2 rounded-lg text-[11px] space-y-1">
              <div className="flex justify-between items-center font-bold text-amber-900">
                <span>{t('Filter Paper Residue Cake', 'Cặn kết tủa trên giấy lọc')}:</span>
                <span className="font-mono">
                  {(vessel.filterPaperResidue_g ?? 0).toFixed(4)} g
                </span>
              </div>
              <div className="text-[10px] text-amber-700">
                {t('Substance', 'Chất rắn')}: {vessel.filterPaperResidueSubstance || vessel.precipitateSubstance || 'Precipitate'}
              </div>
            </div>
          )}


        </div>
      )}

      {/* Volumetric Flask Inversion & Calibration Control */}
      {vessel.type === 'volumetric_flask' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Volumetric Standard Flask (100 mL)', 'Bình Định Mức Chuẩn (100 mL)')}</span>
            <span className="text-[10px] font-mono text-blue-600 font-bold">
              {vessel.volume_ml.toFixed(1)} / {vessel.capacity_ml || 100} mL
            </span>
          </div>

          <button
            onClick={() => invertVolumetricFlask(vessel.id)}
            disabled={!vessel.isSealed || vessel.isShattered || vessel.volume_ml <= 0}
            className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
            title={t('Stopper the flask before mixing; excess solid can remain at saturation', 'Đậy nút trước khi dốc trộn; chất rắn dư vẫn còn khi dung dịch bão hòa')}
          >
            <RotateCw size={13} />
            <span>{t('Invert stoppered flask to mix', 'Dốc bình đã đậy nút để trộn')}</span>
          </button>
          <p className="text-[10px] text-slate-600">{t('Close the stopper below before mixing. Mixing does not guarantee full dissolution.', 'Đậy nút ở mục bên dưới trước khi trộn. Trộn không bảo đảm mọi chất rắn tan hết.')}</p>
        </div>
      )}

      {/* Liebig Condenser Water Circulation Control */}
      {vessel.type === 'condenser' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Liebig Condenser Jacket', 'Áo Sinh Hàn Liebig')}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              vessel.coolingWaterActive ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-200 text-slate-700'
            }`}>
              {vessel.coolingWaterActive ? t('Cooling Water ON', 'Nước làm mát ĐANG MỞ') : t('Water OFF', 'ĐANG TẮT')}
            </span>
          </div>

            <label className="block text-xs text-cyan-900">
              {t('Connected vapor source', 'Bình cấp hơi được nối')}
              <select aria-label="Bình cấp hơi cho sinh hàn" className="mt-1 w-full rounded border bg-white p-1.5"
                value={vessel.vaporSourceId ?? ''} onChange={event => setVesselState(vessel.id, { vaporSourceId: event.target.value || undefined })}>
                <option value="">{t('Not connected', 'Chưa nối bình cấp hơi')}</option>
                {vesselIds.filter(id => id !== vessel.id && ['beaker', 'flask', 'test_tube'].includes(vessels[id]?.type)).map(id =>
                  <option key={id} value={id}>{vessels[id].name}</option>)}
              </select>
            </label>
            <p className="text-[10px] text-cyan-800">{t('Water-vapor model with finite coolant flow and heat-transfer conductance. Unrecovered vapor remains in the exhaust budget.', 'Mô hình hơi nước với lưu lượng làm mát và khả năng truyền nhiệt hữu hạn. Hơi chưa thu được vẫn đi theo đường thoát khí.')}</p>
            <CondenserCoolingControls vesselId={vessel.id} />
            <button
              onClick={() => toggleCondenserWater(vessel.id)}
              disabled={vessel.isLocked || vessel.isShattered}
            className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs ${
              vessel.coolingWaterActive 
                ? 'bg-slate-600 hover:bg-slate-700 text-white' 
                : 'bg-cyan-600 hover:bg-cyan-700 text-white'
            }`}
          >
            <Droplets size={13} />
            <span>{vessel.coolingWaterActive ? t('Turn OFF Cooling Water', 'Tắt dòng nước làm mát') : t('Turn ON Cooling Water', 'Bật dòng nước làm mát')}</span>
          </button>
        </div>
      )}

      {vessel.type === 'hot_plate' && <HotPlateControls plateId={vessel.id} />}
      {universal && universal.hasContents && universal.hasAqueous && (
        <div className="lab-thermodynamics rounded-xl border border-sky-200/90 bg-gradient-to-br from-sky-50/75 via-white to-indigo-50/40 overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => setShowUniversalParams(v => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-bold text-sky-900 hover:bg-sky-100/50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Activity size={13} className="text-sky-600 shrink-0" />
              <span>{t('Full PhysChem & VLE Parameters', 'Thông số hóa lý và nhiệt động')}</span>
            </span>
            {showUniversalParams ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showUniversalParams && (
            <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-sky-200/60 text-[10.5px]">
              <div className="grid grid-cols-1 divide-y divide-sky-200/50 text-xs [&>div]:gap-3 [&>div]:items-baseline [&>div]:py-1.5 [&>div>span:last-child]:text-right [&>div>span:last-child]:tabular-nums [&>div>span]:min-w-0 [&>div>span]:[overflow-wrap:anywhere]">
                {universal.ph !== null && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">pH / pOH:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {universal.phBasis === 'universal-equilibrium' && '≈ '}{universal.ph.toFixed(2)} / {(universal.poh ?? 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">[H⁺]:</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {(universal.hydrogen_M ?? 0).toExponential(1)} M
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Ionic Str. I:', 'Lực ion I:')}</span>
                  <span className="font-mono font-semibold text-slate-800">{universal.ionicStrength_M.toFixed(3)} M</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">γ± / a_w:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {universal.meanActivityCoeff.toFixed(2)} / {universal.waterActivity !== null ? universal.waterActivity.toFixed(3) : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Boiling T_b:', 'Điểm sôi T_b:')}</span>
                  <span className="font-mono font-semibold text-orange-700">
                    {universal.boilingPoint_c.toFixed(2)} °C
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Freeze T_f:', 'Đông đặc T_f:')}</span>
                  <span className="font-mono font-semibold text-sky-700">
                    {universal.freezingPoint_c.toFixed(2)} °C
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Vapor P_vap:', 'Áp suất hơi:')}</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {universal.vaporPressure_kPa.toFixed(2)} kPa
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Osmotic Π:', 'Thẩm thấu Π:')}</span>
                  <span className="font-mono font-semibold text-indigo-800">
                    {universal.osmoticPressure_atm.toFixed(2)} atm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Conduct. κ:', 'Độ dẫn κ:')}</span>
                  <span className="font-mono font-semibold text-teal-800">
                    {universal.conductivity_mS_cm >= 1
                      ? `${universal.conductivity_mS_cm.toFixed(2)} mS/cm`
                      : `${(universal.conductivity_mS_cm * 1000).toFixed(1)} µS/cm`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Density ρ:', 'KL riêng ρ:')}</span>
                  <span className="font-mono font-semibold text-slate-800">{universal.density_g_ml.toFixed(3)} g/mL</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Viscosity η:', 'Độ nhớt η:')}</span>
                  <span className="font-mono font-semibold text-slate-800">{universal.viscosity_mPa_s.toFixed(2)} mPa·s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Heat C_p:', 'Nhiệt dung:')}</span>
                  <span className="font-mono font-semibold text-slate-800">{universal.specificHeat_J_gK.toFixed(2)} J/g·K</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Solute %:', '% chất tan:')}</span>
                  <span className="font-mono font-semibold text-slate-800">{universal.soluteMassPercent.toFixed(1)}% w/w</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">TDS / m:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {universal.tds_g_L.toFixed(1)} g/L
                  </span>
                </div>
              </div>
              {universal.redoxPotential_V !== null && (
                <div className="flex items-center justify-between pt-1 border-t border-sky-200/60">
                  <span className="text-slate-600 font-medium truncate pr-2">
                    {t('Redox E_h:', 'Thế oxi hóa E_h:')} <span className="text-[9.5px] text-slate-400">({universal.redoxCoupleLabel})</span>
                  </span>
                  <span className="font-mono font-bold text-purple-800 shrink-0">
                    {universal.redoxPotential_V >= 0 ? '+' : ''}{universal.redoxPotential_V.toFixed(2)} V
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1 border-t border-sky-200/50 text-[9.5px] text-slate-500">
                <span>
                  {universal.vleBasis === 'aqueous-peroxide'
                    ? t('H₂O₂ boiling point interpolated near 1 atm. Only water evaporates in this model.',
                      'Nội suy điểm sôi H₂O₂ gần 1 atm. Mô hình chỉ tính nước bay hơi.')
                    : universal.vleBasis === 'pure-water'
                    ? t('Model: Pure water IAPWS', 'Mô hình: Nước tinh khiết IAPWS')
                    : universal.vleBasis === 'ideal-dilute'
                      ? t('Model: Ideal-dilute VLE', 'Mô hình: VLE dung dịch loãng chuẩn')
                      : t('Model: Extended Davies + Raoult VLE', 'Mô hình: Davies + Raoult mở rộng')}
                </span>
                <span className="font-mono">
                  ΔH_rel: {universal.enthalpyRelative_kJ >= 0 ? '+' : ''}{universal.enthalpyRelative_kJ.toFixed(2)} kJ
                </span>
              </div>
            </div>
          )}
        </div>
      )}
      {vessel.thermalModelLimit && !universal?.hasAqueous && (
        <p className="text-xs text-amber-700">{vessel.thermalModelLimit} Phần năng lượng chưa biểu diễn: {(vessel.thermalEnergyOutsideModel_J ?? 0).toExponential(2)} J.</p>
      )}
      {vessel.type === 'wash_bottle' && <WashBottleControls vessel={vessel} />}

      {/* Test Tube Rack Slot Management */}
      {vessel.type === 'test_tube_rack' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Test Tube Rack (4 Slots)', 'Giá Ống Nghiệm (4 Vị Trí)')}</span>
            <span className="text-[10px] font-mono font-bold text-amber-800">
              {(vessel.slottedTestTubeIds?.length || 0)} / 4 {t('Slotted', 'Ống')}
            </span>
          </div>

          {selectedVesselId && selectedVesselId !== vessel.id && vessels[selectedVesselId]?.type === 'test_tube' && !(vessel.slottedTestTubeIds || []).includes(selectedVesselId) && (vessel.slottedTestTubeIds?.length || 0) < 4 && (
            <button
              onClick={() => placeTestTubeInRack(vessel.id, selectedVesselId)}
              className="w-full py-1.5 px-3 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
            >
              <TestTube size={13} />
              <span>{t('Insert Selected Tube into Rack', 'Cắm ống nghiệm đã chọn vào giá')}</span>
            </button>
          )}

          {(vessel.slottedTestTubeIds || []).length > 0 && (
            <div className="space-y-1 pt-1">
              <span className="text-[10px] text-slate-400 font-bold block">{t('Tubes in Rack', 'Các ống đang cắm trên giá')}:</span>
              {vessel.slottedTestTubeIds!.map((tubeId, idx) => {
                const tube = vessels[tubeId];
                if (!tube) return null;
                return (
                  <div key={tubeId} className="flex items-center justify-between bg-white p-1.5 rounded-lg border border-slate-200 text-xs">
                    <span className="font-mono text-slate-700 truncate">{idx + 1}. {tube.name}</span>
                    <button
                      onClick={() => removeTestTubeFromRack(vessel.id, tubeId)}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-red-50 hover:text-red-600 rounded text-[10px] font-bold transition-colors"
                    >
                      {t('Eject', 'Rút ra')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Lab Tongs Grip Management */}
      {vessel.type === 'tongs' && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Laboratory Crucible Tongs', 'Kẹp Gắp Phòng Thí Nghiệm')}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              vessel.grippedVesselId ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
            }`}>
              {vessel.grippedVesselId ? t('Gripping Vessel', 'Đang kẹp bình') : t('Idle (Open)', 'Đang mở')}
            </span>
          </div>

          {vessel.grippedVesselId ? (
            <div className="bg-white p-2 rounded-lg border border-slate-200 text-xs flex justify-between items-center">
              <span className="text-slate-700 truncate">{t('Holding', 'Đang giữ')}: <b>{vessels[vessel.grippedVesselId]?.name || vessel.grippedVesselId}</b></span>
              <button
                onClick={() => toggleGripWithTongs(vessel.id, vessel.grippedVesselId!)}
                className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors"
              >
                {t('Release', 'Nhả kẹp')}
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                if (selectedVesselId && selectedVesselId !== vessel.id) {
                  toggleGripWithTongs(vessel.id, selectedVesselId);
                }
              }}
              disabled={!selectedVesselId || selectedVesselId === vessel.id}
              className="w-full py-1.5 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs disabled:opacity-40 cursor-pointer"
            >
              <Sliders size={13} />
              <span>{t('Grip Selected Target Vessel', 'Kẹp bình thí nghiệm đã chọn')}</span>
            </button>
          )}
        </div>
      )}

      {/* Rubber Stopper & Overpressure Monitoring (For sealable vessels) */}
      {['flask', 'erlenmeyer', 'test_tube', 'volumetric_flask', 'beaker'].includes(vessel.type) && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('Rubber Stopper & Pressure', 'Nút Cao Su & Áp Suất Khí')}</span>
            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                vessel.isSealed ? 'bg-purple-100 text-purple-800' : 'bg-slate-200 text-slate-700'
              }`}>
                {vessel.isSealed ? t('Sealed', 'Đã đậy kín') : t('Open', 'Mở nắp')}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-600">
                {vessel.internalPressureModel === 'unavailable' ? '—' : `${(vessel.internalPressure_atm ?? 1).toFixed(2)} atm`}
              </span>
            </div>
          </div>

          {vessel.isSealed && (vessel.internalPressure_atm || 1.0) > 1.8 && (
            <div className="bg-red-50 border border-red-300 p-2 rounded-lg text-[11px] text-red-800 font-bold flex items-center gap-1.5 animate-pulse">
              <AlertTriangle size={14} className="text-red-600 shrink-0" />
              <span>{t('CRITICAL OVERPRESSURE! Danger of explosion (> 2.50 atm)', 'NGUY HIỂM ÁP SUẤT CAO! Nguy cơ nổ vỡ bình (> 2.50 atm)')}</span>
            </div>
          )}

          {collecting ? <button type="button"
            className="w-full rounded-lg bg-cyan-100 text-cyan-900 text-xs font-semibold py-2"
            onClick={()=>useAppStore.getState().setGasTubePanelOpen(true)}>
            {t('Manage collector', 'Quản lý bộ thu khí')}
          </button> : <button
            onClick={() => sealVessel(vessel.id)}
            className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer ${
              vessel.isSealed 
                ? 'bg-purple-600 hover:bg-purple-700 text-white' 
                : 'bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800'
            }`}
          >
            <Lock size={13} />
            <span>{vessel.isSealed ? t('Remove Stopper (Vent Pressure)', 'Tháo nút cao su (Xả khí)') : t('Seal Vessel with Stopper', 'Đậy kín nút cao su')}</span>
          </button>}
        </div>
      )}

      {/* Live Active Reaction Progress & Equation on Selected Vessel */}
      {activeKineticsEntry?.program && (
        <div className="p-2.5 bg-sky-50/75 rounded-xl border border-sky-200/90 space-y-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-bold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              {t('Active Reaction in Vessel', 'Phản ứng đang diễn ra')}
            </span>
            <span className="font-mono font-bold text-emerald-700">
              {Math.round(Math.min(100, Math.max(0, (activeKineticsEntry.progress ?? 0) * 100)))}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-sky-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-150"
              style={{ width: `${Math.min(100, Math.max(2, (activeKineticsEntry.progress ?? 0) * 100))}%` }}
            />
          </div>
          <ChemicalEquationCard
            equation={activeKineticsEntry.program.chemistry.equation}
            ionicEquation={activeKineticsEntry.program.chemistry.ionic}
            deltaH_kJ={activeKineticsEntry.program.chemistry.deltaH_kJ_per_mol}
            vessel={vessel}
            language={language}
            compact
            theme="light"
          />
        </div>
      )}

      {/* Dissolved Substances List */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold uppercase tracking-wider px-0.5">
          <span>{t('Contents & Reagents', 'Thành phần trong bình')}</span>
          <span className="text-[10px] font-mono text-slate-400">({formulas.length})</span>
        </div>

        {formulas.length === 0 ? (
          <div className="p-3 bg-slate-50/70 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 text-xs">
            {t('Vessel is currently empty', 'Bình hiện đang rỗng')}
          </div>
        ) : (
          <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
            {formulas.map(formula => {
              const chem = getChemical(formula);
              const concentration = concentrations.get(formula);
              const formatted = concentration === undefined ? null
                : concentration.toLocaleString(language === 'en' ? 'en-US' : 'vi-VN', {
                  notation: concentration < 1e-4 ? 'scientific' : 'standard',
                  maximumSignificantDigits: 4,
                });
              const ledgerEntries = vessel.contents.filter(c => c.formula === formula && c.mass_g > 1e-6);
              const totalMass_g = ledgerEntries.reduce((s, c) => s + c.mass_g, 0);
              const totalMoles = ledgerEntries.reduce((s, c) => s + c.moles, 0);
              return (
                <div 
                  key={formula}
                  className="flex items-center justify-between p-2 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/80 text-xs transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span 
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10" 
                      style={{ backgroundColor: chem.color || '#3b82f6' }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 truncate">
                          <ChemicalFormula formula={chem.formula} />
                        </span>
                        <a className="text-[10px] text-teal-700 underline shrink-0" href={`/tien-ich/cau-truc-3d/?q=${encodeURIComponent(chem.formula)}`} target="_blank" rel="noreferrer">{t('View structure 3D', 'Xem cấu trúc 3D')}</a>
                      </div>
                      {formatted && <span className="block font-mono text-[10px] text-slate-700">
                        {t('Aqueous sample concentration', 'Nồng độ mẫu')} · {formatted} mol/L
                      </span>}
                      {totalMass_g > 1e-5 && (
                        <span className="block font-mono text-[10px] text-slate-500">
                          {totalMass_g < 0.01 ? `${(totalMass_g * 1000).toFixed(1)} mg` : `${totalMass_g.toFixed(2)} g`}
                          {totalMoles > 1e-7 ? ` · ${(totalMoles * 1000).toFixed(2)} mmol` : ''}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 block truncate">
                        {chem.defaultConcentration !== undefined && <>{t('Stock', 'Kho')} · </>}
                        {language === 'en' ? chem.name_en : chem.name_vi}
                      </span>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Lab Interaction Fast Actions */}
      <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
        {/* AI Query Button for In-Depth Reaction Analysis & Operational Guidance */}
        <button
          onClick={() => setIsAIModalOpen(true)}
          disabled={formulas.length === 0}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-40 disabled:pointer-events-none group"
          title={t('Query AI for specific thermodynamic parameters, kinetics, and operational steps', 'Truy vấn chi tiết AI từng thông số cụ thể và thao tác')}
        >
          <Bot size={14} className="text-blue-200 group-hover:scale-110 transition-transform" />
          <span>{t('Query AI Details (Kinetics & Steps)', 'Truy vấn AI (Thông số & Thao tác)')}</span>
        </button>

        {/* Primary Lab Tools: Litmus, Stir & Burner Heating */}
        <div className="flex gap-2">
          <button
            onClick={() => useAppStore.getState().setActiveLitmusVesselId(vessel.id)}
            disabled={vessel.volume_ml <= 0}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-all disabled:opacity-40 disabled:pointer-events-none shadow-2xs"
            title={t('Dip litmus paper to test pH', 'Nhúng giấy quỳ tím để thử độ pH')}
          >
            <span className="w-2 h-3.5 bg-amber-200 border border-amber-400 rounded-2xs inline-block" />
            <span>{t('Litmus', 'Quỳ tím')}</span>
          </button>

          <button
            data-testid="sample-stir"
            onClick={() => useAppStore.getState().stirVessel(vessel.id)}
            disabled={!canStirVessel(vessel) || paused}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-all disabled:opacity-40 disabled:pointer-events-none shadow-2xs"
            title={t('Stir with glass rod', 'Khuấy đều bằng đũa thủy tinh')}
          >
            <RotateCw size={13} className="text-blue-500" />
            <span>{t('Stir Rod', 'Khuấy đều')}</span>
          </button>
        </div>

        {['beaker', 'flask', 'test_tube', 'crucible', 'evaporating_dish', 'watch_glass'].includes(vessel.type) && !vessel.isShattered && (() => {
          const st = useAppStore.getState();
          const bId = (selectedBurnerId && st.burners[selectedBurnerId] ? selectedBurnerId : burnerIds[0]) ?? undefined;
          const b = bId ? st.burners[bId] : undefined;
          const isOnBurner = Boolean(b && Math.hypot(vessel.position[0] - b.position[0], vessel.position[2] - b.position[2]) < 0.4 && vessel.position[1] - b.position[1] > 1.5);
          return (
            <button
              type="button"
              disabled={!b || vessel.isLocked}
              onClick={() => useAppStore.getState().placeVesselOnBurner(vessel.id, bId)}
              className={`w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-40 cursor-pointer ${
                isOnBurner
                  ? 'bg-orange-500 text-white border-orange-600 hover:bg-orange-600'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
              }`}
              title={t('Place vessel onto or take off alcohol burner tripod', uiText('Đặt bình lên kiềng đèn cồn để đun hoặc hạ xuống bàn'))}
            >
              <Flame size={13} className={isOnBurner ? 'text-amber-100' : 'text-orange-500'} />
              <span>{isOnBurner ? t('Remove from Alcohol Burner', uiText('Hạ bình khỏi kiềng đèn cồn')) : t('Place on Alcohol Burner', uiText('Đặt lên kiềng đèn cồn đun nóng'))}</span>
            </button>
          );
        })()}

        <label className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span>{t('Stirring strength', 'Mức khuấy')}</span>
          <select aria-label={t('Stirring strength', 'Mức khuấy')}
            value={vessel.stirringIntensity ?? 0.65}
            onChange={event => setVesselState(vessel.id, { stirringIntensity: Number(event.target.value) })}
            disabled={vessel.volume_ml <= 0}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-800 disabled:opacity-40">
            <option value={0.3}>{t('Gentle', 'Nhẹ')}</option>
            <option value={0.65}>{t('Moderate', 'Vừa')}</option>
            <option value={0.95}>{t('Vigorous', 'Mạnh')}</option>
          </select>
        </label>

        {/* Secondary Vessel Controls */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          <button 
            onClick={() => emptyVessel(vessel.id)}
            className="col-span-1 flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-1.5 rounded-lg font-semibold text-[11px] transition-colors"
            title={t('Collect contents into waste and empty vessel', 'Thu gom mẫu vào chất thải và làm rỗng bình')}
          >
            <Trash2 size={13} />
            <span>{t('Empty', 'Làm rỗng')}</span>
          </button>

          <button 
            onClick={() => duplicateVessel(vessel.id)}
            className="col-span-1 flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-1.5 rounded-lg font-semibold text-[11px] transition-colors"
            title={t('Duplicate Vessel', 'Nhân bản bình')}
          >
            <Copy size={13} />
            <span>{t('Copy', 'Sao')}</span>
          </button>

          <button 
            onClick={() => toggleLockVessel(vessel.id)}
            className={`col-span-1 flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg font-semibold text-[11px] transition-colors ${
              vessel.isLocked ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
            title={vessel.isLocked ? t('Unlock position', 'Mở khóa vị trí') : t('Lock position', 'Khóa vị trí')}
          >
            {vessel.isLocked ? <Lock size={13} /> : <Unlock size={13} />}
            <span>{vessel.isLocked ? t('Locked', 'Khóa') : t('Lock', 'Khóa')}</span>
          </button>

          <button 
            onClick={() => removeVessel(vessel.id)}
            className="col-span-1 flex items-center justify-center gap-1 bg-red-50 hover:bg-red-100 text-red-600 py-2 px-1.5 rounded-lg font-semibold text-[11px] transition-colors"
            title={t('Delete Vessel', 'Xóa bình')}
          >
            <Trash2 size={13} />
            <span>{t('Del', 'Xóa')}</span>
          </button>
        </div>
      </div>

      {/* AI Reaction & Operational Details Modal */}
      <AIReactionQueryModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        vesselId={vessel.id}
      />
    </div>
  );
}
