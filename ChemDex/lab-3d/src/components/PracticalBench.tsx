import React from 'react';
import { create } from 'zustand';
import { Focus, X, RotateCcw, Pause, Play } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { practicals, type PracticalKey } from '../data/schoolPracticals';
import {
  advanceRun,
  observe,
  playRun,
  seekRun,
  startRun,
  switchRun,
  type BenchRun,
} from '../engine/schoolPractical';

export const usePractical = create<{ id: string; run: BenchRun | null }>(() => ({ id: '', run: null }));
export function mountPractical(id: string, key?: PracticalKey) {
  usePractical.setState({ id: key ? id : '', run: key ? startRun(key) : null });
}
export function tickPractical(dt: number) {
  const { run } = usePractical.getState();
  if (!run || dt <= 0) return;
  const next = advanceRun(run, dt);
  if (next !== run) usePractical.setState({ run: next });
}
const button =
  'inline-flex items-center justify-center gap-1 px-3 min-h-9 rounded-lg font-semibold border border-teal-200 bg-white hover:bg-teal-50 text-teal-900 disabled:opacity-50';
export function PracticalControls({ close }: { close: () => void }) {
  const { id, run } = usePractical();
  const paused = useAppStore((s) => s.isSimulationPaused);
  if (!run) return null;
  const { key, cursor, option, goal } = run;
  const { actions, variable, grade, page, title, equation, observe: explanation, closed } = practicals[key];
  const { samples, reading } = observe(run);
  const active = goal > cursor && !paused;
  const show = (r: BenchRun) => usePractical.setState({ run: r });
  const play = (all: boolean) => {
    if (paused) useAppStore.getState().setSimulationPaused(false);
    show(playRun(run, all));
  };
  const step = Math.floor(cursor),
    n = actions.length;
  const lead = cursor >= n ? 'Làm lại' : actions[step];
  return (
    <section
      data-testid="sgk-tray"
      data-practical={key}
      data-cursor={cursor}
      data-goal={goal}
      className="relative shrink-0 max-h-[36dvh] overflow-y-auto bg-white border-t border-teal-200 text-slate-800 text-xs px-3 py-2 space-y-1.5"
    >
      <div className="flex items-center gap-2">
        <button
          className="mr-auto text-left text-teal-800 font-bold inline-flex items-center gap-1"
          onClick={() => useAppStore.getState().focusVessel(id, true)}
        >
          <Focus size={15} /> Hóa {grade} · tr. {page} · {title}
        </button>
        <button aria-label="Đặt lại thí nghiệm" className="p-1" onClick={() => show(startRun(key, option))}>
          <RotateCcw size={16} />
        </button>
        <button aria-label="Đóng khay SGK" className="p-1" onClick={close}>
          <X size={17} />
        </button>
      </div>
      <div className="flex gap-1.5 items-center flex-wrap">
        <button
          data-action="step"
          className="bg-teal-700 hover:bg-teal-800 min-h-9 px-3 rounded-lg text-white font-bold inline-flex items-center gap-1"
          onClick={() =>
            active ? show(seekRun(run, cursor)) : cursor === n ? show(startRun(key, option)) : play(false)
          }
        >
          {active ? (
            <>
              <Pause size={14} />
              Tạm dừng
            </>
          ) : (
            lead
          )}
        </button>
        <button className={button} data-action="all" disabled={active} onClick={() => play(true)}>
          <Play size={13} />
          {cursor === n ? 'Xem lại' : 'Chạy liên tục'}
        </button>
        {variable && (
          <label className="inline-flex items-center gap-1.5 font-medium">
            {variable[0]}
            <select
              data-setting={key}
              className="min-h-9 px-2 rounded-md border border-slate-300"
              value={Number(option)}
              onChange={(event) => show(switchRun(run, event.target.value === '1'))}
            >
              <option value="0">{variable[1]}</option>
              <option value="1">{variable[2]}</option>
            </select>
          </label>
        )}
      </div>
      <label className="flex gap-2 items-center font-medium text-slate-700">
        <span className="tabular-nums">
          {Math.min(n, step + 1)}/{n}
        </span>
        <input
          type="range"
          aria-label="Tiến trình thao tác"
          min={0}
          max={n}
          step={0.01}
          className="flex-1 min-w-16 h-5 touch-none accent-teal-700"
          value={cursor}
          onChange={(e) => show(seekRun(run, e.currentTarget.valueAsNumber))}
        />
        <span className="text-teal-800">{cursor >= n ? 'Hoàn tất' : actions[step]}</span>
      </label>
      <p className="text-slate-600 text-[11px]">
        Chạm dụng cụ để chạy một bước. Kéo xuống để tiến, kéo lên để xem lại.
      </p>
      <div className="flex gap-x-2 flex-wrap">
        <strong data-reading className="text-teal-800">
          {reading}
        </strong>
        {samples.length > 1 && <span>{samples.map((s) => s.name).join(' · ')}</span>}
      </div>
      <p className="leading-relaxed break-words">
        <b>{equation}</b> · {explanation}{' '}
        {closed && <span className="font-semibold text-amber-800">Chỉ mô phỏng.</span>}
      </p>
    </section>
  );
}
