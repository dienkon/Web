import React, { useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Thermometer, Gauge, Scale, Pipette, Wand2, ChevronDown, Wrench } from 'lucide-react';
import { formatTemperature, formatPH, formatMass } from '../utils/units';
import { readSample } from '../handling/instrumentReadings';
import { calculateVesselMass } from '../engine/interactionEngine';
import { solutionAcidity } from '../science/aqueousTemperature';

export const MeasurementHUD = React.memo(function MeasurementHUD() {
  const vessel = useAppStore(state => (state.selectedVesselId ? state.vessels[state.selectedVesselId] : null));
  const language = useAppStore(state => state.language);
  const activeTool = useAppStore(state => state.activeTool);
  const palette = useRef<HTMLDetailsElement>(null);
  const setActiveTool = (tool: ReturnType<typeof useAppStore.getState>['activeTool']) => {
    useAppStore.getState().setActiveTool(tool);
    if (palette.current) {
      palette.current.open = false;
      palette.current.querySelector('summary')?.focus({preventScroll:true});
    }
  };
  const spillCount = useAppStore(state => Object.keys(state.spills || {}).length);
  const timeScale = useAppStore(state => state.timeScale);

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  const observation = readSample(vessel), temp = observation.temperature_c ?? NaN, ph = observation.ph ?? NaN;
  const mass = vessel && !vessel.isShattered ? calculateVesselMass(vessel) : NaN;
  const acidity = observation.ph !== null && observation.referenceTemperature_c !== null
    ? solutionAcidity(observation.ph, observation.referenceTemperature_c) : null;

  const sampleName = vessel && !vessel.isShattered ? vessel.name : t('No intact vessel selected', 'Chưa chọn bình nguyên vẹn');
  const sampleId = React.useId();
  const medium = acidity === 'acidic' ? t('Acidic','Axit') : acidity === 'basic' ? t('Basic','Bazơ')
    : acidity === 'neutral' ? t('Neutral','Trung tính') : '';
  const valueOrMissing = (n:number, label:string) => Number.isFinite(n) ? label : t('Unavailable','Chưa có số đo');

  return (
    <details ref={palette} className="lab-measurement-palette pointer-events-auto" onKeyDown={event => {
      if (event.key === 'Escape' && palette.current) { palette.current.open = false; palette.current.querySelector('summary')?.focus(); }
    }}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-slate-200/90 bg-white/88 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-white transition-colors">
        <Wrench size={14} className="text-slate-500" />
        <span>{t('Tools & readings', 'Dụng cụ & số đo')}</span>
        {vessel && Number.isFinite(temp) && (
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
            {formatTemperature(temp, 'C')}
            {Number.isFinite(ph) && <span className="text-slate-600">· pH {formatPH(ph)}</span>}
          </span>
        )}
        {activeTool !== 'none' && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
        <ChevronDown size={12} className="text-slate-400" />
      </summary>
      <div className="lab-measurement-grid">
      <div id={sampleId} className="col-span-2 min-w-0 break-words text-xs font-semibold text-slate-700">
        {sampleName}
        {medium && <span className="block font-normal">{medium} · {t('pH reference','pH tham chiếu')} {formatTemperature(observation.referenceTemperature_c ?? NaN, 'C')}</span>}
      </div>
      {/* Interactive Pipette / Dropper */}
      <button
        onClick={() => setActiveTool(activeTool === 'pipette' ? 'none' : 'pipette')} aria-pressed={activeTool === 'pipette'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'pipette' ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={t('Pipette / Dropper (Squeeze to draw/dispense)', 'Ống hút nhỏ giọt (Bóp để hút/nhỏ)')}
      >
        <Pipette size={14} />
        <span>{t('Pipette', 'Ống hút')}</span>
      </button>

      {/* Interactive Glass Stirring Rod */}
      <button
        onClick={() => setActiveTool(activeTool === 'stirring_rod' ? 'none' : 'stirring_rod')} aria-pressed={activeTool === 'stirring_rod'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'stirring_rod' ? 'bg-cyan-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={t('Glass Stirring Rod (Move in circle to stir)', 'Đũa thủy tinh (Khuấy vòng tròn)')}
      >
        <Wand2 size={14} />
        <span>{t('Stir Rod', 'Đũa khuấy')}</span>
      </button>

      {/* Interactive Solid Spatula */}
      <button
        onClick={() => setActiveTool(activeTool === 'spatula' ? 'none' : 'spatula')} aria-pressed={activeTool === 'spatula'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'spatula' ? 'bg-violet-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={t('Micro-Spatula (Scoop & transfer solid powder/crystals)', 'Muỗng thìa xúc hóa chất rắn')}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 2l4 4-14 14H4v-4L18 2z" />
          <path d="M14 6l4 4" />
        </svg>
        <span>{t('Spatula', 'Thìa xúc')}</span>
      </button>

      {/* Interactive Sponge / Cleaning Wiper */}
      <button
        onClick={() => setActiveTool(activeTool === 'sponge' ? 'none' : 'sponge')} aria-pressed={activeTool === 'sponge'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'sponge' ? 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={t('Lab Cleaning Sponge (Wipe chemical spills & acid stains)', 'Khăn lau phòng thí nghiệm (Lau sạch vết đổ & axit trên bàn)')}
      >
        <span className="text-xs">🧽</span>
        <span>{t('Sponge', 'Khăn lau')}</span>
        {spillCount > 0 && (
          <span className="px-1.5 py-0.2 bg-rose-500 text-white text-[9px] font-bold rounded-full">
            {spillCount}
          </span>
        )}
      </button>

      {/* Thermometer Tool */}
      <button
        onClick={() => setActiveTool(activeTool === 'thermometer' ? 'none' : 'thermometer')} aria-pressed={activeTool === 'thermometer'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'thermometer' ? 'bg-red-500 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={observation.thermometerPoint ? t('Sample temperature; probe has a response delay', 'Nhiệt độ mẫu; đầu đo có độ trễ')
          : t('Vessel state temperature; probe is not immersed', 'Nhiệt độ trạng thái bình; đầu đo chưa ngập trong dung dịch')}
        data-reading="temperature" aria-describedby={sampleId}
        aria-label={t('Sample temperature', 'Nhiệt độ mẫu') + ' ' + valueOrMissing(temp,formatTemperature(temp,'C'))}
      >
        <Thermometer size={14} className={temp > 50 ? 'text-red-300 animate-pulse' : ''} />
        <span>{formatTemperature(temp, 'C')}</span>
      </button>

      {/* pH Meter Tool */}
      <button
        onClick={() => setActiveTool(activeTool === 'ph_meter' ? 'none' : 'ph_meter')} aria-pressed={activeTool === 'ph_meter'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'ph_meter' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={observation.ph !== null ? t('pH from the current aqueous model', 'pH theo mô hình của dung dịch hiện tại') : observation.reason}
        data-reading="ph" aria-describedby={sampleId}
        aria-label={t('Sample pH', 'pH của mẫu') + ' ' + valueOrMissing(ph,formatPH(ph))}
      >
        <Gauge size={14} />
        <span>pH {formatPH(ph)}</span>
        <span
          className="w-2 h-2 rounded-full border border-white/50"
          style={{ backgroundColor: acidity === 'acidic' ? '#ef4444' : acidity === 'basic' ? '#3b82f6'
            : acidity === 'neutral' ? '#22c55e' : '#94a3b8' }}
        />
      </button>

      {/* Analytical Balance Tool */}
      <button
        onClick={() => setActiveTool(activeTool === 'balance' ? 'none' : 'balance')} aria-pressed={activeTool === 'balance'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
          activeTool === 'balance' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
        title={t('Analytical Balance', 'Cân phân tích')}
        data-reading="mass" aria-describedby={sampleId}
        aria-label={t('Sample gross mass', 'Tổng khối lượng bình và mẫu') + ' ' + valueOrMissing(mass,formatMass(mass,'g'))}
      >
        <Scale size={14} />
        <span>{formatMass(mass, 'g')}</span>
      </button>

      {Number.isFinite(timeScale) && timeScale > 0 && timeScale !== 1 && (
        <div
          className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 shadow-sm animate-pulse select-none"
          title={t('Selected simulation clock speed.', 'Tốc độ đồng hồ mô phỏng đang chọn.')}
        >
          <span>⏩</span>
          <span>{t(`simulation ×${timeScale}`, `mô phỏng ×${timeScale}`)}</span>
        </div>
      )}
      </div>
    </details>
  );
});
