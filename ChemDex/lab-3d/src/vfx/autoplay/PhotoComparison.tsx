import React, { useLayoutEffect, useRef, useState } from 'react';
import { Download, Images, MoveHorizontal, X } from 'lucide-react';
import type { AutoExperiment } from './AutoExperiment';
import { details, initialPair, photoLabels, settlingLabel, timeLabel, type ObservationPhotos, type Photo } from './observationPhotos';

function timingNote(photos: Photo[]) {
  const speed = Math.max(1, ...photos.map(f => f.acceleration));
  return 'Thời gian mô phỏng' + (speed > 1 ? ' · Giai đoạn lắng tua nhanh ×' + speed : '');
}

async function savePair(e: AutoExperiment, pair: Photo[], note: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 924;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b2030';
  ctx.fillRect(0, 0, 2048, 924);
  ctx.fillStyle = '#75e7cf';
  ctx.font = 'bold 26px Arial';
  ctx.fillText('CHEMDEX    /    QUAN SÁT 3D', 48, 55);
  ctx.fillStyle = '#f2f8fc';
  ctx.font = 'bold 42px Arial';
  ctx.fillText(e.program.chemistry.equation.replaceAll('->', '→'), 48, 118, 1952);
  const images = await Promise.all(pair.map(async f => {
    const image = new Image();
    image.src = f.image;
    await image.decode();
    return image;
  }));
  pair.forEach((frame, i) => {
    const x = 48 + i * 992;
    ctx.drawImage(images[i], x, 158, 960, 540);
    ctx.fillStyle = '#f2f8fc';
    ctx.font = 'bold 32px Arial';
    ctx.fillText((i ? 'B' : 'A') + '    ' + timeLabel(frame), x, 754, 940);
    ctx.fillStyle = '#b6d0e2';
    ctx.font = '28px Arial';
    ctx.fillText([details(frame), settlingLabel(frame)].filter(Boolean).join('   ·   '), x, 807, 954);
  });
  ctx.font = '24px Arial';
  ctx.fillStyle = '#75e7cf';
  ctx.fillText(note, 48, 879);
  ctx.textAlign = 'right';
  ctx.fillText(e.id, 2000, 879);
  const file = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!file) throw new Error('PNG');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'ChemDex-' + e.id + '-' + pair.map(f => f.time.toFixed(1)).join('-') + 's.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 15_000);
}

function Comparison({ experiment: e, frames, close }: {
  experiment: AutoExperiment; frames: Photo[]; close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [[a,b], setPair] = useState<readonly [number, number]>(() => initialPair(frames, e.id));
  const [split, setSplit] = useState(50);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const paused = e.paused;
    e.paused = true;
    el.showModal();
    return () => { el.close(); e.paused = paused; };
  }, [e]);
  const pair = [frames[a], frames[b]];
  const note = timingNote(frames.slice(a, b + 1));
  // Choosing a later A or earlier B keeps the selected frame and shifts
  // the other side just enough to keep a chronological pair.
  function choose(side: number, index: number) {
    setPair(side === 0 ? [index, Math.max(b, index + 1)] : [Math.min(a, index - 1), index]);
    setSplit(50);
    setError(false);
  }
  return <dialog ref={dialog} onCancel={close} onKeyDown={event => event.stopPropagation()}
    aria-label="So sánh hiện tượng" className="pointer-events-auto m-auto max-h-[94dvh] w-[min(96vw,900px)] overflow-y-auto rounded-2xl bg-white p-3 text-left text-slate-800 shadow-2xl backdrop:bg-slate-950/65 sm:p-5">
    <div className="mb-3 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-teal-700">So sánh hiện tượng · {frames.length} ảnh</p>
        <h2 className="mt-1 break-words text-sm font-semibold">{e.program.chemistry.equation.replaceAll('->','→')}</h2>
      </div>
      <button aria-label="Đóng so sánh" onClick={close} className="cursor-pointer rounded-lg p-2 hover:bg-slate-100"><X size={18}/></button>
    </div>
    <div className="relative mx-auto aspect-video w-full max-w-[88dvh] overflow-hidden rounded-xl bg-slate-100 select-none focus-within:ring-2 focus-within:ring-sky-500">
      <img src={pair[1].image} alt={timeLabel(pair[1])} className="absolute inset-0 w-full"/>
      <img src={pair[0].image} alt={timeLabel(pair[0])} style={{clipPath: 'inset(0 ' + (100-split) + '% 0 0)'}} className="absolute inset-0 w-full"/>
      <span className="absolute top-3 left-3 rounded-md bg-sky-800 px-2 py-1 text-xs font-bold text-white">A</span>
      <span className="absolute top-3 right-3 rounded-md bg-teal-800 px-2 py-1 text-xs font-bold text-white">B</span>
      <div style={{left:split+'%'}} className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-md">
        <MoveHorizontal size={32} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-1.5 text-slate-700 shadow-md"/>
      </div>
      <input type="range" aria-label="Vạch so sánh" min={0} max={100} value={split} onChange={ev=>setSplit(+ev.target.value)}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"/>
    </div>
    <p className="mt-2 text-center text-[11px] text-slate-500">Kéo vạch trên ảnh hoặc dùng phím ← → để so sánh.</p>
    <div className="my-3 grid grid-cols-2 gap-2 sm:gap-4">
      {pair.map((frame,side) => <div key={side} className={'min-w-0 rounded-xl p-2 sm:p-3 ' + (side ? 'bg-teal-50' : 'bg-sky-50')}>
        <label className="flex items-center gap-1 text-xs font-bold sm:gap-2">
          <span className={side ? 'text-teal-800' : 'text-sky-800'}>{side ? 'B' : 'A'}</span>
          <select aria-label={side ? 'Mốc B' : 'Mốc A'} className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-1 py-2"
            value={side ? b : a} onChange={ev=>choose(side,+ev.target.value)}>
            {frames.map((f,i)=><option key={f.moment} value={i} disabled={i === (side ? 0 : frames.length-1)}>{photoLabels[f.moment]}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs tabular-nums text-slate-700"><b>{frame.time.toFixed(1)} s</b> · {details(frame)}</p>
        {frame.fraction !== null && <>
          <p className="mt-1 text-xs font-semibold tabular-nums">{settlingLabel(frame)}</p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
            <div className={side ? 'h-full bg-teal-600' : 'h-full bg-sky-600'} style={{width:100*frame.fraction+'%'}}/>
          </div>
        </>}
      </div>)}
    </div>
    <footer className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-[11px] text-slate-500">{note}</p>
      <button disabled={saving} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-800"
        onClick={async () => {
          setError(false); setSaving(true);
          try { await savePair(e, pair, note); } catch { setError(true); } finally { setSaving(false); }
        }}><Download size={15}/>{saving ? 'Đang lưu…' : 'Lưu ảnh PNG'}</button>
      {error && <p role="alert" className="text-xs text-rose-700">Không thể lưu ảnh. Hãy thử lại.</p>}
    </footer>
  </dialog>;
}

export function CompareButton({ experiment, photos }: { experiment: AutoExperiment; photos: ObservationPhotos }) {
  const [open, setOpen] = useState(false);
  const count = photos.frames.length;
  const title = count >= 2 ? 'So sánh hai mốc của lượt này' : photos.failed ? 'Không đọc được ảnh 3D' : 'Đợi hai mốc quan sát đầu tiên';
  return <>
    <button aria-label="So sánh hiện tượng" title={title} disabled={count < 2} data-photo-count={count} onClick={() => setOpen(true)}
      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-teal-50 px-2 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:cursor-default disabled:text-slate-400">
      <Images size={15}/>So sánh{count > 0 && <span className="tabular-nums">({count})</span>}
    </button>
    {open && <Comparison experiment={experiment} frames={photos.frames} close={()=>setOpen(false)}/>}
  </>;
}
