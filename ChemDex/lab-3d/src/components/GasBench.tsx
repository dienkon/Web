import React from 'react';
import { create } from 'zustand';
import {
  advanceGas,
  initialSamples,
  nitrogenTotal,
  iodineTotal,
  type GasMode,
  type GasSample,
} from '../engine/gasEquilibrium';
import { useAppStore } from '../store/useAppStore';
import type { BenchExperiment } from '../data/knttBench';

type Rig = { id: string; mode: GasMode; samples: GasSample[]; running: boolean };
export const useGasRig = create<Rig>(() => ({ id: '', mode: 'thermal', samples: [], running: false }));
export function mountGasRig(id: string, mode?: GasMode) {
  if (!mode) return useGasRig.setState({ id: '', samples: [], running: false });
  useGasRig.setState({ id, mode, samples: initialSamples(mode), running: mode !== 'iodine' });
}
export function tickRig(dt: number) {
  const { running, mode, samples } = useGasRig.getState();
  if (!running) return;
  const next = samples.map((s) => advanceGas(mode, s, dt));
  if (next.some((s, i) => s !== samples[i])) useGasRig.setState({ samples: next });
}
const btn =
  'rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 font-bold text-teal-950 disabled:opacity-50';
export function GasControls({ row, close }: { row: BenchExperiment; close: () => void }) {
  const { id, mode, samples, running } = useGasRig();
  const paused = useAppStore((s) => s.isSimulationPaused);
  const first = samples[0];
  if (!first) return null;
  function adjust(index: number, value: number) {
    useGasRig.setState((state) => ({
      samples: state.samples.map((s, i) =>
        i !== index ? s : mode === 'compression' ? { ...s, volume: value } : { ...s, target: value },
      ),
    }));
  }
  const iodine = mode === 'iodine';
  return (
    <section
      data-testid="sgk-tray"
      data-gas={mode}
      className="relative shrink-0 max-h-[32dvh] overflow-auto bg-white px-3 py-2 text-xs text-slate-800 border-t border-teal-200 space-y-1"
    >
      <div className="flex items-center gap-2">
        <button
          className="mr-auto text-teal-800 font-bold text-left"
          onClick={() => useAppStore.getState().focusVessel(id, true)}
        >
          Hóa 11 · tr. {row.page} · {row.title}
        </button>
        <button aria-label="Đóng khay SGK" className="px-2 text-base" onClick={close}>
          ×
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {mode === 'thermal' && (
          <>
            <button
              className={btn}
              onClick={() => {
                adjust(0, 5);
                adjust(2, 65);
              }}
            >
              Làm lạnh và hâm nóng
            </button>
            {[0, 2].map((i) => (
              <label key={i} className="inline-flex gap-1 items-center font-medium">
                {i === 0 ? 'Xanh' : 'Cam'}
                <input
                  aria-label={i === 0 ? 'Nhiệt độ bên trái' : 'Nhiệt độ bên phải'}
                  type="range"
                  min={5}
                  max={65}
                  className="w-24 accent-teal-700 touch-none"
                  value={samples[i].target}
                  onChange={(e) => adjust(i, e.currentTarget.valueAsNumber)}
                />
                {samples[i].target} °C
              </label>
            ))}
          </>
        )}
        {mode === 'compression' && (
          <>
            <button className={btn} onClick={() => adjust(0, 25)}>
              Nén nhanh
            </button>
            <label className="inline-flex items-center gap-1">
              <input
                aria-label="Thể tích khí"
                className="w-32 accent-teal-700 touch-none"
                type="range"
                min={20}
                max={50}
                step={1}
                value={first.volume}
                onChange={(e) => adjust(0, e.currentTarget.valueAsNumber)}
              />
              {first.volume} mL
            </label>
            <button className={btn} onClick={() => adjust(0, 50)}>
              Kéo ra
            </button>
          </>
        )}
        <button
          className="rounded-lg px-3 py-2 text-white bg-teal-700 font-bold"
          onClick={() => {
            if (paused) useAppStore.getState().setSimulationPaused(false);
            useGasRig.setState({ running: paused || !running });
          }}
        >
          {running && !paused ? 'Tạm dừng khí' : 'Chạy phản ứng'}
        </button>
        <button className={btn} onClick={() => mountGasRig(id, mode)}>
          Đặt lại
        </button>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
        {samples.map((s, i) => (
          <span key={i} data-colored={s.colored / s.volume} data-temperature={s.temperature}>
            {samples.length > 1 && <b>{iodine ? (i === 0 ? 'A' : 'B') : ['Xanh', 'Giữa', 'Cam'][i]} · </b>}
            {s.temperature.toFixed(0)} °C · {iodine ? 'I₂' : 'NO₂'}{' '}
            {((s.colored * 1000) / s.volume).toFixed(2)}
            {mode !== 'thermal' &&
              (iodine
                ? ' · HI ' + ((2 * (iodineTotal - s.colored) * 1000) / s.volume).toFixed(2)
                : ' · N₂O₄ ' + (((nitrogenTotal - s.colored) * 500) / s.volume).toFixed(2))}{' '}
            mmol/L
          </span>
        ))}
      </div>
      <p>
        <strong>{row.equation}</strong> · {row.observe}{' '}
        <span className="text-slate-500">Hệ kín ảo. Màu và thời gian minh họa.</span>
      </p>
    </section>
  );
}
