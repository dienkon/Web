import React, { useState, useEffect } from 'react';
import { PourController } from '../controller/PourController';
import { PourSessionState } from '../controller/modes';
import { useAppStore } from '../../store/useAppStore';

export const PourHUD = React.memo(function PourHUD() {
  const [session, setSession] = useState<PourSessionState | null>(null);
  const lang = useAppStore(state => state.language);

  useEffect(() => {
    return PourController.subscribe(s => setSession(s));
  }, []);

  if (!session || (session.phase === 'idle' && session.flow_ml_s <= 0)) {
    return null;
  }

  const deg = Math.round((session.tilt * 180) / Math.PI);
  const transferred = Math.round(session.transferred_ml * 10) / 10;
  const flow = Math.round(session.flow_ml_s * 10) / 10;
  const inFlight = Math.round(session.inFlight_ml * 10) / 10;
  const onWall = Math.round(session.onWall_ml * 10) / 10;

  const targetVessel = session.targetId ? useAppStore.getState().vessels[session.targetId] : null;
  const targetName = targetVessel?.name || (lang === 'vi' ? 'Bình nhận' : 'Target Vessel');

  return (
    <div data-pour-hud className="lab-pour-hud">
      <div className="bg-white/95 backdrop-blur-xl border border-slate-200/95 rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] text-slate-800 lab-pour-readouts">
        {/* Vessel Target & Aim Indicator */}
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full animate-pulse ${
            session.aim.kind === 'inside' ? 'bg-emerald-500' :
            session.aim.kind === 'rim' ? 'bg-amber-500' : 'bg-rose-500'
          }`} />
          <span className="font-semibold text-slate-800">
            {targetName}
          </span>
        </div>

        {/* Volume Transferred */}
        <div className="flex flex-col items-center border-l border-slate-200 pl-4">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            {lang === 'vi' ? 'ΔV trong bình' : 'Tank ΔV'}
          </span>
          <span className="text-base font-bold font-mono text-sky-700">
            {transferred} <span className="text-xs font-normal text-slate-500">mL</span>
          </span>
        </div>

        {inFlight > 0 && <div className="flex flex-col items-center border-l border-slate-200 pl-4">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">{lang === 'vi' ? 'Đang rơi' : 'In flight'}</span>
          <span className="text-base font-bold font-mono text-sky-600">{inFlight} <span className="text-xs font-normal text-slate-500">mL</span></span>
        </div>}

        {onWall > 0 && <div className="flex flex-col items-center border-l border-slate-200 pl-4">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">{lang === 'vi' ? 'Trên thành bình' : 'On glass'}</span>
          <span className="text-base font-bold font-mono text-sky-600">{onWall} <span className="text-xs font-normal text-slate-500">mL</span></span>
        </div>}

        {/* Flow Rate */}
        <div className="flex flex-col items-center border-l border-slate-200 pl-4">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            {lang === 'vi' ? 'Lưu lượng' : 'Flow Rate'}
          </span>
          <span className="text-base font-bold font-mono text-emerald-700">
            {flow} <span className="text-xs font-normal text-slate-500">mL/s</span>
          </span>
        </div>

        {/* Tilt Angle */}
        <div className="flex flex-col items-center border-l border-slate-200 pl-4">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            {lang === 'vi' ? 'Góc nghiêng' : 'Tilt'}
          </span>
          <span className="text-base font-bold font-mono text-amber-600">
            {deg}°
          </span>
        </div>
      </div>
    </div>
  );
});
