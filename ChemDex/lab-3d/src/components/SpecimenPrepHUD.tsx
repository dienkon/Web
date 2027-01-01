import { useShallow } from 'zustand/react/shallow';
import { stockReceiverProblem } from '../handling/stockDoseTarget';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Scissors, Wrench, Hand, ArrowDownToLine, X, Trash2, Sparkles, Undo2, Focus } from 'lucide-react';
import { CHEMICALS, useAppStore } from '../store/useAppStore';
import {
  computeFreshCutSheen, normalizeBendPoints,
  getSolidMechanicalProfile,
  type SpecimenBendShape,
} from '../science/solidMechanicalProfile';
import { freeTrayOffset, onPrepTile, TRIPOD_TOP } from '../engine/benchPrepEngine';

const SHAPE_LABELS: Record<SpecimenBendShape, { vi: string; en: string }> = {
  free: { vi: 'Tự do', en: 'Free' },
  block: { vi: 'Khối', en: 'Block' },
  straight: { vi: 'Thẳng', en: 'Straight' },
  l_bend: { vi: 'Góc L', en: 'L-Bend' },
  hook: { vi: 'Móc U', en: 'U-Hook' },
  coil: { vi: 'Lò xo', en: 'Coil' },
  zigzag: { vi: 'Zíc zắc', en: 'Zigzag' },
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

  const samples = useMemo(()=>CHEMICALS.filter(c => c.type==='solid')
    .sort((a,b)=>Number(getSolidMechanicalProfile(b.formula).canBend)-Number(getSolidMechanicalProfile(a.formula).canBend)),[]);
  const [targetId, setTargetId] = useState<string>('');
  const [sheenPct, setSheenPct] = useState<number>(0);

  // Changes to a grain's position or reaction progress must not rebuild the entire prep panel.
  const targets = useAppStore(useShallow(state=>state.vesselIds.flatMap(id=>{
    const v=state.vessels[id];
    return v && id!==state.instrumentRinse?.bottleId && !stockReceiverProblem(v,'solid') ? [id,v.name] : [];
  })));
  const openVessels=useMemo(()=>Array.from({length:targets.length/2},(_,i)=>({
    id:targets[2*i],name:targets[2*i+1],
  })),[targets]);

  useEffect(() => {
    setTargetId(selectedVesselId ?? '');
  }, [selectedVesselId]);
  const receiver = openVessels.find(v => v.id === targetId)?.id ?? openVessels[0]?.id ?? '';
  useEffect(() => {
    const narrow = window.matchMedia('(max-width: 1023px)');
    const reveal = () => {
      if (narrow.matches) useAppStore.setState({leftSidebarOpen:false,rightSidebarOpen:false});
    };
    reveal();
    narrow.addEventListener('change', reveal);
    return () => narrow.removeEventListener('change', reveal);
  }, [benchPrep?.selectedPieceId]);
  const locked = useAppStore(s => s.isScreenLocked);
  const moving = useRef(false);
  const handle = useRef<number | null>(null);

  const activePiece = useMemo(() => {
    if (!benchPrep || benchPrep.pieces.length === 0) return null;
    return benchPrep.pieces.find(p => p.id === benchPrep.selectedPieceId) ?? benchPrep.pieces[0];
  }, [benchPrep]);

  const profile = useMemo(
    () => (activePiece ? getSolidMechanicalProfile(activePiece.formula) : null),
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
          e.preventDefault(); e.stopImmediatePropagation();
          undoBenchPrep();
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey || e.altKey || !['k','b','h'].includes(k)) return;
      e.stopImmediatePropagation();
      if (activePiece?.tripodId && k !== 'h') return;
      if (k === 'b' && !profile?.canBend) return;
      if (k === 'k') setBenchPrepTool('scalpel');
      else if (k === 'b') setBenchPrepTool('bender');
      else if (k === 'h') setBenchPrepTool('forceps');
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [benchPrep, benchPrepHudOpen, setBenchPrepTool, undoBenchPrep, activePiece, profile]);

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

  const t = (vi:string, en:string) => isEn ? en : vi;
  const piece = activePiece;
  const tool = benchPrep.activeTool;
  const points = normalizeBendPoints(piece.bendPoints);
  const adjustNode = (i:number, value:number, record:boolean) => {
    points[i] = Math.max(-1,Math.min(1,value));
    shapeBenchSpecimen(piece.id,'free',1,record,points);
  };
  const focus = () => {
    const stand = piece.tripodId && useAppStore.getState().burners[piece.tripodId];
    const [x,y,z] = benchPrep.position;
    setCameraFocusPosition(stand ? [stand.position[0],stand.position[1]+TRIPOD_TOP-.3,stand.position[2]]
      : [x+piece.localOffset[0],y-.28,z+piece.localOffset[1]]);
  };
  const place = piece.tripodId ? t('Kiềng','Stand') : onPrepTile(piece.localOffset) ? t('Khay','Tray') : t('Bàn','Bench');
  const stopDrag = () => { moving.current = false; handle.current = null; };

  return <section data-testid="specimen-prep-hud" className="prep-panel" aria-label={t('Xử lý mẫu','Specimen prep')}>
    <div className="prep-row">
      <select aria-label={t('Chọn mảnh','Select piece')} value={piece.id} onChange={e => selectPrepPiece(e.target.value)}>
        {benchPrep.pieces.map((p,i) => <option key={p.id} value={p.id}>#{i+1} {p.formula} · {+p.mass_g.toFixed(4)} g</option>)}
      </select>
      <select className="prep-add" aria-label={t('Thêm mẫu','Add sample')} title={t('Thêm mẫu','Add sample')} value=""
        onChange={e=>{if(e.target.value) useAppStore.getState().placeSpecimenOnPrepBench(e.target.value);}}>
        <option value="" disabled>＋</option>
        {samples.map(c=><option key={c.formula} value={c.formula}>
          {getSolidMechanicalProfile(c.formula).canBend ? t('Uốn','Bend') : t('Cắt','Cut')} · {c.formula} · {isEn?c.name_en:c.name_vi}
        </option>)}
      </select>
      <button title={locked ? t('Mở khóa góc để xem gần','Unlock view to focus') : t('Xem gần mẫu','Focus piece')} disabled={locked} onClick={focus}><Focus /></button>
      <button title={t('Hoàn tác','Undo')} disabled={!canUndoPrep} onClick={undoBenchPrep}><Undo2 /></button>
      <button title={t('Ẩn bảng','Hide')} data-testid="prep-hide-hud-btn" onClick={closeBenchPrep}><X /></button>
    </div>
    <div className="prep-row prep-modes">
      {([
        ['scalpel', Scissors, t('Cắt','Cut'), 'K', !piece.tripodId && (profile.canCut || profile.canCleave)],
        ['bender', Wrench, t('Uốn','Bend'), 'B', profile.canBend && !piece.tripodId],
        ['forceps', Hand, t('Kéo thả','Move'), 'H', true],
      ] as const).map(([id,Icon,label,key,enabled]) => <button key={id} title={label+' ('+key+')'}
        data-testid={'prep-tool-'+id} aria-pressed={tool===id} disabled={!enabled} onClick={()=>setBenchPrepTool(id)}>
        <Icon />{label}
      </button>)}
    </div>
    {tool==='forceps' && <div className="prep-row">
      <span>{t('Kéo mảnh vào bình hoặc đặt lại trên khay','Drag a piece into a vessel or back onto the tray')}</span>
    </div>}
    {tool==='scalpel' && <div className="prep-row">
      <span>{t('Kéo qua mẫu','Swipe across')}</span>
      <button data-testid="prep-cut-half-btn" disabled={!canCutNow} onClick={()=>cutBenchSpecimen(piece.id,.5)}>½</button>
      <button data-testid="prep-cut-quarter-btn" disabled={piece.mass_g*.25 < profile.minPieceMass_g-1e-6}
        onClick={()=>cutBenchSpecimen(piece.id,.25)}>¼</button>
      {sheenPct>0 && <span title={t('Độ sáng mặt cắt','Sheen')}><Sparkles /> {sheenPct}%</span>}
    </div>}
    {tool==='bender' && profile.canBend && <>
      <div className="prep-shapes">
        {profile.availableShapes.map(shape=><button key={shape} data-testid={'prep-shape-'+shape}
          aria-pressed={piece.shape===shape} onClick={()=>shapeBenchSpecimen(piece.id,shape,shape==='straight'?0:.8)}>
          {SHAPE_LABELS[shape][isEn?'en':'vi']}
        </button>)}
      </div>
      {piece.shape==='free' ? <svg data-testid="prep-nodes" className="prep-nodes" viewBox="0 0 240 74"
        aria-label={t('Kéo từng điểm để nắn','Drag each point to bend')}
        onPointerMove={e=>{
          if(handle.current===null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const matrix=e.currentTarget.getScreenCTM();
          if(!matrix) return;
          const y=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()).y;
          adjustNode(handle.current,(37-y)/26,!moving.current);
          moving.current=true;
        }} onLostPointerCapture={stopDrag} onPointerCancel={stopDrag} onPointerUp={stopDrag}>
        <path d="M12 37H228" stroke="#94a3b8" strokeDasharray="3 3" />
        <polyline points={points.map((v,i)=>(12+i*54)+','+(37-v*26)).join(' ')}
          stroke="#0891b2" strokeWidth="3" strokeLinejoin="round" fill="none" />
        {points.map((v,i)=><g key={i} role="slider" tabIndex={0} aria-label={t('Điểm ','Node ')+(i+1)}
          aria-orientation="vertical" aria-valuemin={-100} aria-valuemax={100} aria-valuenow={Math.round(v*100)}
          transform={'translate('+(12+54*i)+' '+(37-v*26)+')'}
          onKeyDown={e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();e.stopPropagation();
            adjustNode(i,v+(e.key==='ArrowUp'?.05:-.05),!e.repeat);}}}
          onPointerDown={e=>{
            if(e.button!==0 || handle.current!==null) return;
            handle.current=i; moving.current=false;
            e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId);
          }}>
          <circle r="15" fill="transparent"/><circle r="6" fill="white" stroke="#0e7490" strokeWidth="3"/>
        </g>)}
      </svg> : piece.shape!=='straight' ? <label className="prep-row">
        {t('Độ uốn','Bend')}
        <input type="range" min={.15} max={1} step={.01} value={piece.bendAmount}
          onPointerDown={stopDrag} onPointerUp={stopDrag} onBlur={stopDrag} onKeyUp={stopDrag}
          onChange={e=>{shapeBenchSpecimen(piece.id,piece.shape,+e.target.value,!moving.current);moving.current=true;}}/>
        {Math.round(piece.bendAmount*100)}%
      </label> : <span>{t('Kéo trên dây hoặc chọn dáng','Drag wire or pick shape')}</span>}
    </>}
    {tool==='forceps' && <div className="prep-row"><strong>{place}</strong>
      <button onClick={()=>useAppStore.getState().moveBenchSpecimen(piece.id,...freeTrayOffset(benchPrep.pieces,piece.id))}>{t('Về khay','To tray')}</button>
      <span>{t('Kéo để đặt','Drag to place')}</span>
    </div>}
    <div className="prep-row">
      <select aria-label={t('Bình nhận','Receiver')} value={receiver} disabled={!receiver} onChange={e=>setTargetId(e.target.value)}>
        {!receiver && <option value="">{t('Chưa có bình mở','No open vessel')}</option>}
        {openVessels.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}
      </select>
      <button className="prep-drop" data-testid="prep-drop-vessel-btn" disabled={!receiver}
        onClick={()=>void dropBenchSpecimenToVessel(piece.id,receiver,{animated:true})}>
        <ArrowDownToLine />{t('Thả','Drop')}
      </button>
      <button title={t('Bỏ mảnh','Discard piece')} onClick={()=>removePrepPiece(piece.id)}><Trash2 /></button>
    </div>
    <details><summary>{place} · {benchPrep.pieces.length} {t('mảnh','pcs')} · Mohs {profile.mohsHardness}</summary>
      <p>{isEn ? profile.ductilityNote_en : profile.ductilityNote_vi}</p>
      <button data-testid="prep-clear-tray-btn" onClick={clearBenchPrepTray}><Trash2 />{t('Dọn tất cả mẫu','Clear all pieces')}</button>
    </details>
  </section>;
});
