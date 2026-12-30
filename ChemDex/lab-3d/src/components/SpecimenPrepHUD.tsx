import { useShallow } from 'zustand/react/shallow';
import { stockReceiverProblem } from '../handling/stockDoseTarget';
import React, { useEffect, useMemo, useState } from 'react';
import { Scissors, Wrench, Hand, ArrowDownToLine, X, Trash2, Sparkles, Undo2, Focus } from 'lucide-react';
import { useAppStore, getChemical } from '../store/useAppStore';
import {
  computeFreshCutSheen,
  getSolidMechanicalProfile,
  type SpecimenBendShape,
} from '../science/solidMechanicalProfile';
import { uiText } from '../utils/uiText';

const SHAPE_LABELS: Record<SpecimenBendShape, { vi: string; en: string }> = {
  block: { vi: 'Khối', en: 'Block' },
  straight: { vi: 'Thẳng', en: 'Straight' },
  l_bend: { vi: 'Gập góc L', en: 'L-Bend' },
  hook: { vi: 'Móc chữ U', en: 'U-Hook' },
  coil: { vi: 'Lò xo', en: 'Coil' },
  zigzag: { vi: 'Gấp khúc', en: 'Zigzag' },
};

export const SpecimenPrepHUD = React.memo(function SpecimenPrepHUD() {
  const isOpen = useAppStore(state => Boolean(state.benchPrep && state.benchPrepHudOpen && state.benchPrep.pieces.length > 0));
  if (!isOpen) return null;
  return <SpecimenPrepHUDInner />;
});

const SpecimenPrepHUDInner = React.memo(function SpecimenPrepHUDInner() {
  const benchPrep = useAppStore(state => state.benchPrep);
  const benchPrepHudOpen = useAppStore(state => state.benchPrepHudOpen);

  const selectedVesselId = useAppStore(state => state.selectedVesselId);
  const language = useAppStore(state => state.language);
  const selectPrepPiece = useAppStore(state => state.selectPrepPiece);
  const setBenchPrepTool = useAppStore(state => state.setBenchPrepTool);
  const cutBenchSpecimen = useAppStore(state => state.cutBenchSpecimen);
  const shapeBenchSpecimen = useAppStore(state => state.shapeBenchSpecimen);
  const undoBenchPrep = useAppStore(state => state.undoBenchPrep);
  const dropBenchSpecimenToVessel = useAppStore(state => state.dropBenchSpecimenToVessel);
  const removePrepPiece = useAppStore(state => state.removePrepPiece);
  const closeBenchPrep = useAppStore(state => state.closeBenchPrep);
  const clearBenchPrepTray = useAppStore(state => state.clearBenchPrepTray);
  const setCameraFocusPosition = useAppStore(state => state.setCameraFocusPosition);

  const [targetId, setTargetId] = useState<string>('');
  const [sheenPct, setSheenPct] = useState<number>(0);

  // Changes to a grain's position or reaction progress must not rebuild the entire prep panel.
  const targets = useAppStore(useShallow(state=>state.vesselIds.flatMap(id=>{
    const v=state.vessels[id];
    return v && !stockReceiverProblem(v,'solid') ? [id,v.name] : [];
  })));
  const openVessels=useMemo(()=>Array.from({length:targets.length/2},(_,i)=>({
    id:targets[2*i],name:targets[2*i+1],
  })),[targets]);

  useEffect(() => {
    if (selectedVesselId && openVessels.some(v => v.id === selectedVesselId)) {
      setTargetId(selectedVesselId);
    } else if (!targetId || !openVessels.some(v => v.id === targetId)) {
      setTargetId(openVessels[0]?.id ?? '');
    }
  }, [selectedVesselId, openVessels, targetId]);

  const activePiece = useMemo(() => {
    if (!benchPrep || benchPrep.pieces.length === 0) return null;
    return benchPrep.pieces.find(p => p.id === benchPrep.selectedPieceId) ?? benchPrep.pieces[0];
  }, [benchPrep]);

  const profile = useMemo(
    () => (activePiece ? getSolidMechanicalProfile(activePiece.formula) : null),
    [activePiece],
  );
  const chemical = useMemo(
    () => (activePiece ? getChemical(activePiece.formula) : null),
    [activePiece],
  );

  // Studio keyboard shortcuts (K = Cut, B = Bend, H = Hand/Move, Ctrl+Z = Undo)
  useEffect(() => {
    if (!benchPrep || !benchPrepHudOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if ((useAppStore.getState().benchPrep?.undoStack?.length ?? 0) > 0) {
          e.preventDefault();
          undoBenchPrep();
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'k') setBenchPrepTool('scalpel');
      else if (k === 'b') setBenchPrepTool('bender');
      else if (k === 'h') setBenchPrepTool('forceps');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [benchPrep, benchPrepHudOpen, setBenchPrepTool, undoBenchPrep]);

  // Live tarnish sheen readout (4 Hz UI tick while fresh-cut face is still gleaming)
  useEffect(() => {
    if (!activePiece?.freshCutAt_ms || !profile || profile.tarnishHalfLife_s <= 0) {
      setSheenPct(0);
      return;
    }
    const update = () => {
      const s = computeFreshCutSheen(activePiece.freshCutAt_ms, Date.now(), profile.tarnishHalfLife_s);
      setSheenPct(Math.round(s * 100));
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [activePiece?.freshCutAt_ms, profile]);

  if (!benchPrep || !benchPrepHudOpen || !activePiece || !profile) return null;

  const isEn = language === 'en';
  const canCutNow = (profile.canCut || profile.canCleave) && activePiece.mass_g >= profile.minPieceMass_g * 2 - 1e-6;
  const canUndoPrep = (benchPrep.undoStack?.length ?? 0) > 0;

  const toolTipText = benchPrep.activeTool === 'scalpel'
    ? (isEn
        ? 'Drag a line directly across any 3D piece on the porcelain tile to slice along that exact angle.'
        : uiText('Kéo một đường trực tiếp xuyên qua mảnh 3D trên khay sứ để cắt đúng góc & tỉ lệ.'))
    : benchPrep.activeTool === 'bender'
      ? (profile.canBend
          ? (isEn
              ? 'Drag up/down directly on the metal piece to bend live, or pick a preset shape.'
              : uiText('Kéo lên/xuống trực tiếp trên kim loại để uốn theo thời gian thực, hoặc chọn dáng uốn.'))
          : (isEn
              ? 'This solid is soft/brittle — switch to Cut (K) to slice cleanly.'
              : uiText('Chất rắn này mềm/giòn — hãy chuyển sang Dao cắt (K) để cắt lát chuẩn xác.')))
      : (isEn
          ? 'Drag a piece to arrange on the tile, or drag it directly over any vessel to drop in.'
          : uiText('Kéo mảnh để bày trên khay sứ quan sát mặt cắt, hoặc kéo thả thẳng vào bình.'));

  return (
    <div
      data-testid="specimen-prep-hud"
      className="absolute top-14 left-3 z-30 w-[324px] max-w-[calc(100%-1.5rem)] max-h-[32%] md:max-h-[calc(100%-4.5rem)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_14px_40px_rgba(15,23,42,0.12)] text-slate-800 p-3.5 space-y-2.5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-sky-50 border border-sky-200/80 text-sky-600">
              {benchPrep.activeTool === 'bender'
                ? <Wrench className="h-3.5 w-3.5" />
                : benchPrep.activeTool === 'forceps'
                  ? <Hand className="h-3.5 w-3.5" />
                  : <Scissors className="h-3.5 w-3.5" />}
            </span>
            <h3 className="text-[13px] font-bold tracking-tight text-slate-900">
              {isEn ? '3D Specimen Studio' : uiText('Khay cắt & uốn mẫu 3D')}
            </h3>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            <span className="font-mono font-bold text-sky-700">{activePiece.formula}</span>
            {' · '}
            {activePiece.formula==='Fe' ? (isEn?'Iron wire':'Dây sắt') : isEn ? chemical?.name_en : chemical?.name_vi}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCameraFocusPosition([benchPrep.position[0], benchPrep.position[1] - 0.1, benchPrep.position[2]])}
            title={isEn ? 'Zoom to cutting tile' : uiText('Phóng gần khay cắt')}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-sky-600 transition-colors"
          >
            <Focus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canUndoPrep}
            onClick={undoBenchPrep}
            title={isEn ? 'Undo cut/bend (Ctrl+Z)' : uiText('Hoàn tác thao tác (Ctrl+Z)')}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-testid="prep-clear-tray-btn"
            onClick={clearBenchPrepTray}
            title={isEn ? 'Clear entire tray off bench' : uiText('Dọn sạch khay mẫu khỏi bàn')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-testid="prep-hide-hud-btn"
            onClick={closeBenchPrep}
            title={isEn ? 'Hide panel (keep specimens on bench)' : uiText('Ẩn bảng điều khiển (giữ nguyên mẫu trên bàn)')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Tool Mode Switcher (Fruit-Jelly-Studio style!) */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100/90 p-1 border border-slate-200/80">
        {([
          { id: 'scalpel' as const, icon: Scissors, vi: 'Dao cắt', en: 'Slice', keyHint: 'K' },
          { id: 'bender' as const, icon: Wrench, vi: 'Kìm uốn', en: 'Bend', keyHint: 'B' },
          { id: 'forceps' as const, icon: Hand, vi: 'Kéo / Thả', en: 'Move', keyHint: 'H' },
        ]).map(tool => {
          const active = benchPrep.activeTool === tool.id;
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              data-testid={`prep-tool-${tool.id}`}
              onClick={() => setBenchPrepTool(tool.id)}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 px-2 text-[11px] font-semibold transition-all ${
                active
                  ? 'bg-white text-sky-700 shadow-sm ring-1 ring-slate-200/90'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{isEn ? tool.en : uiText(tool.vi)}</span>
              <span className="ml-0.5 text-[9px] font-mono opacity-55">{tool.keyHint}</span>
            </button>
          );
        })}
      </div>

      {/* Contextual micro-instruction banner */}
      <div className="rounded-xl bg-sky-50/75 border border-sky-200/70 px-2.5 py-1.5 text-[10.5px] leading-snug text-sky-900">
        {toolTipText}
      </div>

      {/* Physical / structural metadata bar */}
      <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-[11px] space-y-1">
        <div className="flex items-center justify-between text-slate-700 font-medium">
          <span>{isEn ? profile.crystalSystem_en : profile.crystalSystem_vi}</span>
          <span className="font-mono text-[10.5px] rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-amber-800">
            Mohs {profile.mohsHardness}
          </span>
        </div>
        <p className="text-[10.5px] leading-snug text-slate-500">
          {isEn ? profile.ductilityNote_en : profile.ductilityNote_vi}
        </p>
        {profile.tarnishHalfLife_s > 0 && activePiece.freshCutAt_ms !== null && (
          <div className="pt-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1 font-medium text-sky-700">
                <Sparkles className="h-3 w-3" />
                {isEn ? 'Fresh-cut metallic sheen' : uiText('Ánh bạc mặt cắt mới (oxi hóa thực)')}
              </span>
              <span className="font-mono font-semibold text-slate-700">{sheenPct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-200"
                style={{ width: `${sheenPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Piece selector pills */}
      <div className="flex flex-wrap gap-1.5">
        {benchPrep.pieces.map((p, idx) => {
          const selected = p.id === activePiece.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPrepPiece(p.id)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium border transition-colors ${
                selected
                  ? 'border-sky-400 bg-sky-50 text-sky-800 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="font-mono text-[10px] text-slate-400">#{idx + 1}</span>
              <span className="font-semibold">{p.formula}</span>
              <span className="font-mono text-[10px] text-slate-500">{p.mass_g.toFixed(2)}g</span>
            </button>
          );
        })}
      </div>

      {/* Quick Cut / Cleave buttons */}
      {(profile.canCut || profile.canCleave) && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="prep-cut-half-btn"
            disabled={!canCutNow}
            onClick={() => cutBenchSpecimen(activePiece.id, 0.5)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
          >
            <Scissors className="h-3.5 w-3.5" />
            {profile.canCut
              ? (isEn ? 'Cut Half (1/2)' : uiText('Cắt đôi (1/2)'))
              : (isEn ? 'Cleave Crystal' : uiText('Tách mảnh tinh thể'))}
          </button>
          {profile.canCut && (
            <button
              type="button"
              data-testid="prep-cut-quarter-btn"
              disabled={activePiece.mass_g * 0.25 < profile.minPieceMass_g - 1e-6}
              onClick={() => cutBenchSpecimen(activePiece.id, 0.25)}
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
            >
              {isEn ? 'Slice 1/4' : uiText('Cắt lát 1/4')}
            </button>
          )}
        </div>
      )}

      {/* Bend / Shape controls for ductile metals */}
      {profile.canBend && (
        <div className="space-y-2 rounded-xl border border-teal-200/80 bg-teal-50/50 p-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-teal-900">
            <span>{isEn ? 'Bend & Shape Metal' : uiText('Uốn tạo hình kim loại dẻo')}</span>
            <span className="font-mono text-[10px] rounded bg-white border border-teal-200 px-1.5 py-0.5 text-teal-700">
              {isEn ? SHAPE_LABELS[activePiece.shape].en : SHAPE_LABELS[activePiece.shape].vi}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {profile.availableShapes.map(shape => (
              <button
                key={shape}
                type="button"
                data-testid={`prep-shape-${shape}`}
                onClick={() => shapeBenchSpecimen(activePiece.id, shape, shape === 'straight' ? 0 : Math.max(0.75, activePiece.bendAmount))}
                className={`rounded-lg py-1.5 px-1 text-[10px] font-semibold border transition-colors ${
                  activePiece.shape === shape
                    ? 'border-teal-500 bg-teal-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50'
                }`}
              >
                {isEn ? SHAPE_LABELS[shape].en : SHAPE_LABELS[shape].vi}
              </button>
            ))}
          </div>
          {activePiece.shape !== 'straight' && activePiece.shape !== 'block' && (
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[10.5px] font-medium text-teal-800 whitespace-nowrap">
                {isEn ? 'Bend' : uiText('Độ uốn')}
              </span>
              <input
                type="range"
                min={0.2}
                max={1.0}
                step={0.05}
                value={activePiece.bendAmount}
                onChange={e => shapeBenchSpecimen(activePiece.id, activePiece.shape, parseFloat(e.target.value), false)}
                className="w-full accent-teal-600 h-1.5"
              />
              <span className="font-mono text-[10.5px] font-semibold text-teal-800 w-8 text-right">
                {Math.round(activePiece.bendAmount * 100)}%
              </span>
            </div>
          )}
        </div>
      )}

      {/* Drop to vessel row — launches smooth zero-stutter 3D parabolic forceps drop-in! */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <select
          value={targetId}
          onChange={e => setTargetId(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
        >
          {openVessels.map(v => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
        <button
          type="button"
          data-testid="prep-drop-vessel-btn"
          disabled={!targetId}
          onClick={() => targetId && void dropBenchSpecimenToVessel(activePiece.id, targetId, { animated: true })}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors whitespace-nowrap"
        >
          <ArrowDownToLine className="h-3.5 w-3.5" />
          {isEn ? 'Drop In' : uiText('Thả vào bình')}
        </button>
        <button
          type="button"
          onClick={() => removePrepPiece(activePiece.id)}
          title={isEn ? 'Discard piece' : uiText('Bỏ mảnh này')}
          className="rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 p-2 text-slate-400 hover:text-rose-600 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
});
