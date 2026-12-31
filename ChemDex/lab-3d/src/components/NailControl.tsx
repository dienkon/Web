import React from 'react';
import { useAppStore } from '../store/useAppStore';
import type { VesselState } from '../types/chemistry';
import { stockLiquidContactFraction } from '../physical/stockLiquidContact';

const get = useAppStore.getState;
const hasNail = (v: VesselState) => v.contents.some((c) => c.formula === 'Fe (nail)' && c.mass_g > 1e-9);

function travel(id: string, value?: number) {
  useAppStore.setState((s) => {
    const v = s.vessels[id];
    if (!v) return s;
    return { vessels: { ...s.vessels, [id]: { ...v, nailTravel: value } } };
  });
}

export async function holdNail(id: string, grams: number) {
  const state = get();
  const v = state.vessels[id];
  const existing =
    v && hasNail(v) && v.stockMotion?.grains.filter((g) => g.formula === 'Fe (nail)').length === 1;
  if (
    !v ||
    v.type !== 'beaker' ||
    v.isLocked ||
    v.isSealed ||
    v.isShattered ||
    v.volume_ml <= 0 ||
    v.heldByTongsId ||
    state.pouringChemical ||
    state.isMixing ||
    state.draggingVesselId ||
    state.moveMode ||
    !Number.isFinite(grams) ||
    grams <= 0 ||
    v.contents.some(
      (c) =>
        c.phase === 's' && c.mass_g > 0 && (!existing || (c.formula !== 'Fe (nail)' && !c.depositCarrierId)),
    ) ||
    Object.values(state.vessels).some((other) => other.nailTravel !== undefined && hasNail(other))
  ) {
    state.showToast('Cần cốc mở có dung dịch, chưa có mẫu rắn và kẹp đang trống.', 'warning');
    return;
  }
  state.focusVessel(id, true);
  state.setSimulationPaused(false);
  useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false });
  travel(id, 0);
  if (existing) return;
  try {
    await get().mixSubstances(id, 'Fe (nail)', grams, undefined, { localOnly: true, revealInspector: false });
  } finally {
    const current = get().vessels[id];
    if (current && !hasNail(current)) {
      travel(id);
      get().showToast(get().mixError || 'Chưa đặt được đinh vào kẹp.', 'warning');
    }
  }
}

export function NailControl() {
  const id = useAppStore(
    (s) =>
      Object.values(s.vessels).find((v) => v.nailTravel !== undefined && !v.isShattered && hasNail(v))?.id,
  );
  const depth = useAppStore((s) => id && s.vessels[id]?.nailTravel);
  const ready = useAppStore(
    (s) =>
      !!id &&
      !s.isSimulationPaused &&
      !s.isMixing &&
      !s.draggingVesselId &&
      s.vessels[id]?.stockMotion?.grains.some((g) => g.formula === 'Fe (nail)'),
  );
  const sample = useAppStore((s) => (id ? s.vessels[id] : undefined));
  const wet = React.useMemo(
    () => (sample?.stockMotion ? Math.round(100 * stockLiquidContactFraction(sample, 'Fe (nail)')) : 0),
    [sample],
  );
  if (!id || typeof depth !== 'number') return null;
  return (
    <div className="absolute z-30 top-1/2 -translate-y-1/2 right-2 flex flex-col items-center gap-1 bg-white/95 border border-slate-200 rounded-xl shadow-md p-2 text-[11px] text-slate-800">
      <button className="text-left font-bold" onClick={() => get().focusVessel(id, true)}>
        Đinh Fe
        <br />
        <span className="font-normal" data-wet={wet}>
          Tiếp xúc {wet}%
        </span>
      </button>
      <label className="flex flex-col items-center gap-1">
        <span>Nâng lên</span>
        <input
          style={{ writingMode: 'vertical-lr', direction: 'ltr', height: 'clamp(64px,20dvh,180px)' }}
          className="w-8 accent-teal-700 block touch-none"
          type="range"
          aria-label="Độ hạ đinh Fe"
          min={0}
          max={100}
          step={1}
          value={Math.round(depth * 100)}
          disabled={!ready}
          onChange={(e) => travel(id, e.currentTarget.valueAsNumber / 100)}
        />
        <span>Hạ xuống</span>
      </label>
      <button
        type="button"
        disabled={!ready}
        onClick={() => travel(id)}
        className="rounded-lg bg-teal-700 px-3 py-2.5 font-semibold text-white disabled:opacity-50"
      >
        Thả đinh
      </button>
    </div>
  );
}
