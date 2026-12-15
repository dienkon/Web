import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { SimulationEngine } from '../core/SimulationEngine';
import { PourController } from '../../pour/controller/PourController';
import { PourSessionState } from '../../pour/controller/modes';
import { kineticsEngine, ReactionProgressState } from '../chemistry/KineticsEngine';
import { useSimulationDebugStore } from '../core/debugStore';
import { effects } from '../../vfx/vesselEffects';
import { runBasicPhysicalScenario } from '../../vfx/dev/basicScenarios';
import { useFrameStats } from '../../render/FrameTelemetry';
import { CENTIMETERS_PER_SCENE_UNIT } from '../../science/sceneUnits';
import { suspensionFluidProperties } from '../../science/suspensionFluid';

export const SimulationDebugPanel = React.memo(function SimulationDebugPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const vessels = useAppStore(state => state.vessels);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);
  const [notice, setNotice] = useState('');
  const activeTool = useAppStore(state => state.activeTool);
  const setActiveTool = useAppStore(state => state.setActiveTool);

  const vessel = vessels[selectedVesselId];
  const mgr = selectedVesselId ? SimulationEngine.findManager(selectedVesselId) : null;
  const fluid = vessel ? suspensionFluidProperties(vessel.contents, vessel.volume_ml, vessel.temperature_c) : null;

  // Debug Gizmos Store
  const showGravity = useSimulationDebugStore(s => s.showGravity);
  const showLiquidPlane = useSimulationDebugStore(s => s.showLiquidPlane);
  const showPourTrajectory = useSimulationDebugStore(s => s.showPourTrajectory);
  const showMixingZone = useSimulationDebugStore(s => s.showMixingZone);
  const showSedimentBounds = useSimulationDebugStore(s => s.showSedimentBounds);
  const toggleDebug = useSimulationDebugStore(s => s.toggleDebug);

  // Live pour session state
  const [session, setSession] = useState<PourSessionState | null>(null);
  const [activeRxns, setActiveRxns] = useState<ReactionProgressState[]>([]);

  const frameStats = useFrameStats(state => isOpen ? state : null) ?? useFrameStats.getState();
  const fps = frameStats.fps;
  const frameTimeMs = frameStats.samples > 0 ? frameStats.ms.toFixed(1) : '—';

  // Poll telemetry at 10Hz
  useEffect(() => {
    const unsub = PourController.subscribe(s => setSession(s));
    const interval = setInterval(() => {
      if (selectedVesselId) {
        setActiveRxns([...kineticsEngine.getVesselReactions(selectedVesselId)]);
      }
    }, 100);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [selectedVesselId]);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-20 right-4 z-40 bg-white/95 hover:bg-slate-50 text-sky-700 border border-slate-200/95 rounded-xl px-3 py-2 text-xs font-mono shadow-md backdrop-blur-md flex items-center gap-2 transition-all hover:scale-105 cursor-pointer"
        title="Open Simulation Physics & Thermodynamics Debug Panel"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse" />
        <span className="font-semibold tracking-wider text-slate-800">SIM LAB ENGINE</span>
        <span className="text-[10px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200">
          {fps} FPS ({frameTimeMs}ms)
        </span>
      </button>
    );
  }

  const applyScenario = (scenario: number) => {
    setNotice(runBasicPhysicalScenario(selectedVesselId ?? '', scenario).message);
  };

  return (
    <div className="fixed top-20 right-4 z-40 w-96 bg-white/96 backdrop-blur-xl border border-slate-200 rounded-2xl shadow-xl p-4 text-xs font-mono text-slate-700 select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold text-sm tracking-wide text-slate-900">PHYSICS & TELEMETRY</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] px-2 py-0.5 rounded border font-bold ${
            fps >= 50 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}>
            {fps} FPS ({frameTimeMs}ms)
          </span>
          <button
            onClick={() => setIsOpen(false)}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>

      {vessel ? (
        <div className="space-y-3 max-h-[78vh] overflow-y-auto pr-1">
          {/* Target Vessel Info */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1">
            <div className="flex justify-between text-slate-500 text-[10px] uppercase">
              <span>Bình: <strong className="text-slate-900">{vessel.name}</strong></span>
              <span>Dạng: <strong className="text-sky-700">{vessel.type}</strong></span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div>Nhiệt độ: <span className="text-amber-700 font-bold">{vessel.temperature_c}°C</span></div>
              <div>Thể tích: <span className="text-sky-700 font-bold">{vessel.volume_ml.toFixed(1)} mL</span></div>
              <div>Sôi: <span className={vessel.isBoiling ? 'text-rose-600 font-bold' : 'text-slate-500'}>{vessel.isBoiling ? 'Đang sôi' : 'Bình thường'}</span></div>
              <div>Kết tủa: <span className={vessel.hasPrecipitate ? 'text-amber-700 font-bold' : 'text-slate-500'}>{vessel.hasPrecipitate ? `${(vessel.precipitateAmount_g || 0).toFixed(2)}g` : 'Không'}</span></div>
            </div>
          </div>

          {/* Real-time Pouring & Transfer Telemetry */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-sky-700 font-bold block border-b border-slate-200 pb-1">
              Rót Dung Dịch (Continuous Pouring Pipeline)
            </span>
            {session ? (
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Trạng thái:</span>
                  <span className="text-emerald-700 font-bold uppercase">{session.phase}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tốc độ dòng (Flow Rate):</span>
                  <span className="text-sky-700 font-bold">{session.flow_ml_s.toFixed(2)} mL/s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ΔV dung dịch trong bình:</span>
                  <span className="text-amber-700 font-bold">{session.transferred_ml.toFixed(1)} mL</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Góc nghiêng / Spill:</span>
                  <span>{((session.tilt * 180) / Math.PI).toFixed(1)}° | {session.spilled_ml > 0 ? `${session.spilled_ml.toFixed(1)}mL đổ` : '0 mL'}</span>
                </div>
                {session.wallClinging && (
                  <div className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    ⚠ Wall-clinging: Góc rót quá nông gây chảy bám thành bình!
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500 text-[11px] py-0.5">
                Chưa có phiên rót đang hoạt động. Kéo thả bình để bắt đầu rót thực tế.
              </div>
            )}
          </div>

          {/* Chemical Kinetics Engine Telemetry */}
          {activeRxns.length > 0 && (
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-2">
              <span className="text-[10px] uppercase tracking-wider text-rose-700 font-bold block border-b border-slate-200 pb-1">
                Động Học Phản Ứng (Continuous Kinetics)
              </span>
              {activeRxns.map(rxn => (
                <div key={rxn.reactionId} className="space-y-1 text-[11px]">
                  <div className="font-bold text-slate-900 flex justify-between">
                    <span>{rxn.reaction.summary_vi || rxn.reaction.summary_en || rxn.reaction.equation}</span>
                    <span className="text-emerald-700">{Math.round(rxn.progress * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-emerald-500 h-full transition-all duration-100"
                      style={{ width: `${Math.round(rxn.progress * 100)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 text-[10px] text-slate-500 pt-0.5">
                    <div>Khí sinh: <span className="text-sky-700 font-bold">{rxn.gasGenerationRate_ml_s.toFixed(2)} mL/s</span></div>
                    <div>Tủa sinh: <span className="text-amber-700 font-bold">{rxn.precipitateGenerationRate_g_s.toFixed(3)} g/s</span></div>
                    <div>Tỏa nhiệt: <span className="text-rose-700 font-bold">{rxn.heatReleaseRate_W.toFixed(1)} W</span></div>
                    <div>Vùng trộn: <span className="text-indigo-700 font-bold">r = {rxn.localMixingPlume.radius.toFixed(2)}m</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Real-time Physical Telemetry */}
          {mgr && (
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block border-b border-slate-200 pb-1">
                Mô Phỏng Vật Lý & Nhiệt Động Học
              </span>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                <div>Bọt hiển thị: <span className="text-rose-700 font-bold">{mgr.boilingSystem.bubbles.length} bọt khí</span></div>
                <div>Hơi nước ra ngoài: <span className="text-sky-700 font-bold">{(mgr.evaporationSystem.currentRate_g_s * 60).toFixed(2)} g/phút</span></div>
                <div>Độ đục dung dịch: <span className="text-indigo-700 font-bold">{Math.round(mgr.precipitationSystem.cloudiness * 100)}%</span></div>
                <div>Cặn đáy bình: <span className="text-amber-700 font-bold">{mgr.sedimentBed.amount_g.toFixed(2)}g ({(mgr.sedimentBed.thickness * CENTIMETERS_PER_SCENE_UNIT).toFixed(2)}cm)</span></div>
                <div>Độ nhớt: <span className="text-emerald-700 font-bold">{fluid?.viscosity_mPa_s.toFixed(2) ?? '—'} mPa·s</span></div>
                <div>Khuấy cơ học: <span className={activeTool === 'stirring_rod' ? 'text-sky-700 font-bold' : 'text-slate-500'}>{activeTool === 'stirring_rod' ? 'Đang khuấy' : 'Tĩnh'}</span></div>
              </div>
            </div>
          )}

          {/* Debug Visualization 3D Gizmo Toggles */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-2">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block border-b border-slate-200 pb-1">
              Hiển Thị Trực Quan Debug (3D Gizmos)
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <button
                onClick={() => toggleDebug('showGravity')}
                className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors cursor-pointer ${
                  showGravity ? 'bg-sky-50 text-sky-700 border-sky-300 font-semibold' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <span>Vector Gravity</span>
                <span>{showGravity ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={() => toggleDebug('showLiquidPlane')}
                className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors cursor-pointer ${
                  showLiquidPlane ? 'bg-sky-50 text-sky-700 border-sky-300 font-semibold' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <span>Mặt Phẳng Ngang</span>
                <span>{showLiquidPlane ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={() => toggleDebug('showPourTrajectory')}
                className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors cursor-pointer ${
                  showPourTrajectory ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <span>Quỹ Đạo Rót Parabol</span>
                <span>{showPourTrajectory ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={() => toggleDebug('showMixingZone')}
                className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors cursor-pointer ${
                  showMixingZone ? 'bg-pink-50 text-pink-700 border-pink-300 font-semibold' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <span>Vùng Trộn Cục Bộ</span>
                <span>{showMixingZone ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={() => toggleDebug('showSedimentBounds')}
                className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors col-span-2 cursor-pointer ${
                  showSedimentBounds ? 'bg-amber-50 text-amber-800 border-amber-300 font-semibold' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <span>Giới Hạn Lớp Cặn Lắng (Sediment Bed Bounds)</span>
                <span>{showSedimentBounds ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Real-time Physics Sliders */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-2">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
              Điều Khiển Mô Phỏng Trực Tiếp
            </span>
            
            <p role="status" className="text-[10px] text-sky-700 font-medium">{notice}</p>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span>Nguồn nhiệt ảo:</span>
                <span className="text-amber-700 font-bold">{vessel.effectHeatInput_W ?? 0} W</span>
              </div>
              <input aria-label="Debug heat input" type="range" min="0" max="500" step="10"
                value={vessel.effectHeatInput_W ?? 0} onChange={e => {
                  setNotice(effects.forVessel(selectedVesselId).setHeatInput(Number(e.target.value)).message);
                }} className="w-full accent-amber-500 h-1.5 bg-slate-200 rounded-lg cursor-pointer" />
              <p className="text-[10px] text-slate-500">Nhiệt độ và trạng thái sôi được engine tính từ năng lượng cấp.</p>
            </div>
            <div className="text-[11px]">Khối lượng kết tủa trong kho: {(vessel.precipitateAmount_g ?? 0).toFixed(4)} g</div>

            {/* Stirring Button */}
            <div className="pt-1">
              <button
                onClick={() => setActiveTool(activeTool === 'stirring_rod' ? 'none' : 'stirring_rod')}
                className={`w-full py-1.5 rounded-lg font-bold text-center transition-all cursor-pointer ${
                  activeTool === 'stirring_rod'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {activeTool === 'stirring_rod' ? 'Dừng khuấy (Sediment lắng lại)' : 'Dùng đũa khuấy (Khuấy cặn đáy lên)'}
              </button>
            </div>
          </div>

          {/* Test Scenarios Quick Run */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block border-b border-slate-200 pb-1">
              Kịch Bản Kiểm Thử Chuẩn (Test Scenarios)
            </span>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                onClick={() => applyScenario(1)}
                className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 px-2 py-1 rounded text-[10px] text-left transition-colors cursor-pointer"
              >
                1. Thay mẫu nước 25°C
              </button>
              <button
                onClick={() => applyScenario(2)}
                className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 px-2 py-1 rounded text-[10px] text-left transition-colors cursor-pointer"
              >
                2. Cấp nhiệt 80 W
              </button>
              <button
                onClick={() => applyScenario(3)}
                className="bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 px-2 py-1 rounded text-[10px] text-left transition-colors font-bold cursor-pointer"
              >
                3. Cấp nhiệt 300 W
              </button>
              <button
                onClick={() => applyScenario(4)}
                className="bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 px-2 py-1 rounded text-[10px] text-left transition-colors font-bold cursor-pointer"
              >
                4. Thay mẫu và phản ứng PbI₂
              </button>
              <button
                onClick={() => applyScenario(5)}
                className="bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 px-2 py-1 rounded text-[10px] text-left transition-colors cursor-pointer"
              >
                5. Gợn mặt thoáng
              </button>
              <button
                onClick={() => applyScenario(6)}
                className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 px-2 py-1 rounded text-[10px] text-left transition-colors cursor-pointer"
              >
                6. Thay mẫu nước 5°C
              </button>
              <button
                onClick={() => applyScenario(7)}
                className="bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 px-2 py-1 rounded text-[10px] text-left transition-colors cursor-pointer"
              >
                7. Ngắt nguồn nhiệt ảo
              </button>
              <button
                onClick={() => applyScenario(8)}
                className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 px-2 py-1 rounded text-[10px] text-left transition-colors cursor-pointer"
              >
                8. Gió 0,8 m/s tại bình
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-slate-500 py-6 text-center">
          Vui lòng chọn hoặc đặt một bình lên bàn thí nghiệm.
        </div>
      )}
    </div>
  );
});
