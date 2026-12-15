import React, { useState } from 'react';
import { Flame, X, ArrowDownToLine, ArrowUpFromLine, RotateCcw } from 'lucide-react';
import { freshProbe, probeBlock, probeTypes, type Probe, type Tool } from '../engine/gasProbe';
import type { VesselState } from '../types/chemistry';
import { useAppStore } from '../store/useAppStore';

const tools: Record<Tool, string> = { match: 'Diêm cháy', ember: 'Que đóm còn tàn', lime: 'Giọt Ca(OH)₂' };
const labels: Record<Probe['result'], string> = {
  ready: 'Đưa đầu thử qua miệng bình để quan sát.',
  steady: 'Ngọn lửa vẫn cháy.',
  dim: 'Ánh đỏ đang yếu dần.',
  out: 'Que đã tắt. Riêng dấu hiệu này chưa đủ để nhận diện khí.',
  bright: 'Ngọn lửa sáng mạnh hơn.',
  relit: 'Que đóm đã bùng cháy trở lại.',
  spent: 'Que đã cháy hết. Hãy lấy que mới.',
  clear: 'Giọt thử vẫn trong.',
  cloudy: 'Giọt thử vẩn đục trắng.',
  clearing: 'Sau khi đục, giọt thử trong dần.',
};
const btn =
  'inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2 font-semibold hover:bg-slate-50 disabled:opacity-40';
export function ProbeControls({
  p,
  set,
  blocked = '',
  inline = false,
  paused = false,
}: {
  p?: Probe;
  set: (p?: Probe) => void;
  blocked?: string;
  inline?: boolean;
  paused?: boolean;
}) {
  const [open, show] = useState(false);
  const close = () => {
    set(undefined);
    show(false);
  };
  if (!open && !p && !inline)
    return (
      <button className={btn + ' text-xs text-sky-800'} onClick={() => show(true)}>
        <Flame size={14} />
        Thử khí
      </button>
    );
  return (
    <section className="min-w-0 space-y-2 rounded-xl bg-sky-50 p-2 text-xs text-slate-800" data-testid="gas-tools">
      <div className="flex flex-wrap items-center gap-1">
        {(Object.keys(tools) as Tool[]).map((key) => (
          <button
            key={key}
            aria-pressed={p?.tool === key}
            disabled={!!blocked}
            onClick={() => set(freshProbe(key))}
            className={btn + ' aria-pressed:bg-sky-700 aria-pressed:text-white'}
          >
            {tools[key]}
          </button>
        ))}
        {!inline && (
          <button aria-label="Cất dụng cụ thử" className="ml-auto cursor-pointer p-1" onClick={close}>
            <X size={15} />
          </button>
        )}
      </div>
      {p && !blocked && (
        <div className="flex items-center gap-2">
          <button onClick={() => set({ ...p, target: p.target > 0.27 ? 0 : 0.85 })} className={btn}>
            {p.target > 0.27 ? (
              <>
                <ArrowUpFromLine size={14} />
                Rút ra
              </>
            ) : (
              <>
                <ArrowDownToLine size={14} />
                Đưa vào
              </>
            )}
          </button>
          <input
            type="range"
            aria-label="Độ sâu đầu thử"
            min="0"
            max="100"
            value={Math.round(p.target * 100)}
            className="min-w-0 flex-1 accent-sky-700"
            onChange={(e) => set({ ...p, target: Number(e.currentTarget.value) / 100 })}
          />
          <button
            aria-label="Lấy mẫu thử mới"
            title="Lấy mẫu thử mới"
            className={btn}
            onClick={() => set(freshProbe(p.tool))}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      )}
      <p role="status" className="text-left leading-5">
        {blocked ||
          (paused
            ? 'Mô phỏng đang dừng. Tiếp tục để quan sát.'
            : !p
              ? 'Chọn dụng cụ thử trong mô phỏng.'
              : p.tool === 'ember' && p.result === 'steady'
                ? 'Đầu que còn đỏ, chưa bùng cháy.'
                : labels[p.result])}
      </p>
    </section>
  );
}
export function ManualGasTest({ v }: { v: VesselState }) {
  const occupied = useAppStore((s) =>
    s.gasTubeIds.some((key) => s.gasTubes[key]?.sourceVesselId === v.id || s.gasTubes[key]?.targetVesselId === v.id),
  );
  const paused = useAppStore((s) => s.isSimulationPaused);
  if (!probeTypes.includes(v.type) || v.isShattered || v.id.startsWith('lesson_vessel_')) return null;
  return (
    <ProbeControls
      p={v.gasProbe}
      blocked={probeBlock(v, occupied)}
      paused={paused}
      set={(gasProbe) => useAppStore.getState().setVesselState(v.id, { gasProbe })}
    />
  );
}
