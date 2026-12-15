import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useQualityStore } from '../../vfx/quality';
import { Activity } from 'lucide-react';
import { useFrameStats } from '../../render/FrameTelemetry';

export const PerformanceHUD = React.memo(function PerformanceHUD() {
  const stats = useFrameStats();
  const [isActive, setIsActive] = useState(false);
  const lastActiveTimestamp = useRef(Date.now());

  const draggingVesselId = useAppStore(state => state.draggingVesselId);
  const isDraggingChemical = useAppStore(state => !!state.isDraggingChemical);
  const pouringChemical = useAppStore(state => !!state.pouringChemical);
  const moveMode = useAppStore(state => state.moveMode);
  const buretteDispensing = useAppStore(state => state.burette.isDispensing);
  const vesselCount = useAppStore(state => state.vesselIds.length);


  // Trigger activity on any lab interaction
  const triggerActive = () => {
    lastActiveTimestamp.current = Date.now();
    setIsActive(true);
  };

  useEffect(() => {
    if (draggingVesselId || isDraggingChemical || pouringChemical || buretteDispensing || moveMode) {
      triggerActive();
    }
  }, [draggingVesselId, isDraggingChemical, pouringChemical, buretteDispensing, moveMode]);

  // Handle pointer and keyboard interaction over window/canvas
  useEffect(() => {
    const onInteract = () => {
      lastActiveTimestamp.current = Date.now();
      if (!isActive) setIsActive(true);
    };

    window.addEventListener('pointermove', onInteract, { passive: true });
    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract, { passive: true });

    // Check every second to auto-dim when idle > 3.5s
    const interval = setInterval(() => {
      if (Date.now() - lastActiveTimestamp.current > 3500 && !draggingVesselId && !pouringChemical && !buretteDispensing) {
        setIsActive(false);
      }
    }, 800);

    return () => {
      window.removeEventListener('pointermove', onInteract);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
      clearInterval(interval);
    };
  }, [isActive, draggingVesselId, pouringChemical, buretteDispensing]);

  const preference = useQualityStore(state => state.preference);
  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const setPreference = useQualityStore(state => state.setPreference);

  // Quality feedback shares the complete-frame telemetry sampling window.


  const ready = stats.samples >= 3;
  const dotColor = !ready
    ? 'bg-slate-400'
    : stats.fps >= 50
      ? 'bg-emerald-500'
      : stats.fps >= 30
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <details
      className={`lab-performance-hud absolute top-3 right-3 z-20 pointer-events-auto transition-opacity duration-300 ${
        isActive
          ? 'opacity-95'
          : 'opacity-75 hover:opacity-100'
      }`}
    >
      <summary
        className="flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/88 backdrop-blur-md px-2.5 py-1.5 text-[11px] font-mono font-semibold text-slate-700 shadow-xs hover:bg-white transition-colors"
        aria-label="Hiệu năng và chất lượng đồ họa"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span>{ready ? stats.fps : '…'} FPS</span>
      </summary>
      <div className="lab-performance-details bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl flex items-center gap-2.5 text-slate-700">
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
          <span className="text-[11px] font-mono font-bold tracking-tight text-slate-900">
            {ready ? stats.fps : '…'} <span className="text-[9px] font-normal text-slate-500">FPS</span>
          </span>
        </div>

        <span className="w-px h-3 bg-slate-200" />

        <span className="text-[10px] font-mono text-slate-600" title={`P95: ${stats.p95_ms} ms · ${stats.drawCalls} draw calls · ${stats.triangles} triangles`}>
          {stats.ms} <span className="text-[8px] text-slate-400">ms</span>
        </span>

        <span className="w-px h-3 bg-slate-200" />

        <span className="text-[10px] font-medium text-slate-500 flex items-center gap-1">
          <Activity size={10} className="text-blue-500" />
          {vesselCount} {vesselCount === 1 ? 'bình' : 'bình'}
        </span>

        <span className="w-px h-3 bg-slate-200" />

        <select
          aria-label="Chất lượng đồ họa"
          value={preference}
          onChange={event=>setPreference(event.target.value as typeof preference)}
          className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 cursor-pointer"
        >
          <option value="auto">Tự động ({effectiveTier})</option>
          <option value="potato">Tiết kiệm</option><option value="low">Nhẹ</option>
          <option value="medium">Cân bằng</option><option value="high">Đẹp</option><option value="ultra">Rất đẹp</option>
        </select>
      </div>
    </details>
  );
});

