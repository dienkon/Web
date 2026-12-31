import React from 'react';
import { create } from 'zustand';
import { Focus, X } from 'lucide-react';
import { benchExperiments, type BenchExperiment, type Portion } from '../data/knttBench';
import { findChemical } from '../data/chemicals';
import { useAppStore } from '../store/useAppStore';
import { KnttCatalog } from './KnttCatalog';

const useTray = create<{ row: BenchExperiment | null; id: string }>(() => ({ row: null, id: '' }));
const get = useAppStore.getState;

function openSample(row: BenchExperiment) {
  const state = get();
  if (state.pouringChemical || state.isMixing || state.draggingVesselId) {
    state.showToast('Chờ thao tác hiện tại kết thúc.', 'warning');
    return;
  }
  const empty = Object.values(state.vessels).find(
    (v) =>
      v.type === 'beaker' &&
      !v.isShattered &&
      !v.isLocked &&
      !v.isSealed &&
      !v.contents.length &&
      v.volume_ml === 0 &&
      !v.studioProgramId &&
      !v.heldByTongsId &&
      !v.id.startsWith('lesson_vessel_') &&
      v.capacity_ml >= 50 &&
      Math.abs(v.temperature_c - 25) < 1 &&
      !state.vessels['study_plate_' + v.id],
  );
  if (!empty) state.addVessel('beaker', 'SGK · ' + row.title, undefined, 50);
  const id = empty?.id ?? get().selectedVesselId;
  if (!id || (!empty && state.vessels[id])) {
    state.showToast('Cần thêm chỗ trống để đặt cốc mới.', 'warning');
    return;
  }
  useTray.setState({ row, id });
  useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false, moveMode: false, mixError: null });
  get().setSimulationPaused(false);
  get().focusVessel(id, true);
}

export function useTrayVessel() {
  const id = useTray((s) => s.id);
  return useAppStore((s) => (id && s.vessels[id] && !s.vessels[id].isShattered ? id : null));
}

export function KnttBenchCatalog() {
  return <KnttCatalog manual entries={benchExperiments} onChoose={openSample} />;
}

function pour(id: string, [formula, amount]: Portion) {
  const state = get();
  const v = state.vessels[id];
  if (
    !v ||
    v.isLocked ||
    v.isShattered ||
    v.isSealed ||
    state.isMixing ||
    state.isSimulationPaused ||
    state.pouringChemical ||
    state.moveMode ||
    state.draggingVesselId
  )
    return;
  if (findChemical(formula).type === 'liquid' && v.volume_ml + amount > v.capacity_ml) {
    state.showToast('Cốc không còn đủ chỗ.', 'warning');
    return;
  }
  if (state.selectedVesselId !== id) state.focusVessel(id, true);
  state.triggerPour(formula, id, amount, true);
}

export function KnttTray() {
  const { row, id } = useTray();
  const available = useAppStore((s) => !!id && !!s.vessels[id] && !s.vessels[id].isShattered);
  const busy = useAppStore(
    (s) => !!id && (s.isMixing || !!s.pouringChemical || !!s.draggingVesselId || s.moveMode),
  );
  const paused = useAppStore((s) => s.isSimulationPaused);
  const heating = useAppStore((s) => !!s.vessels['study_plate_' + id]?.hotPlate?.isOn);
  const sealed = useAppStore((s) => !!s.vessels[id]?.isSealed);
  const temp = useAppStore((s) => s.vessels[id]?.temperature_c.toFixed(1));
  const error = useAppStore((s) => s.mixError);
  const progress = useAppStore((s) =>
    s.activeKinetics[id] ? Math.round(100 * s.activeKinetics[id].progress) : null,
  );
  const precipitate = useAppStore((s) => s.vessels[id]?.precipitateSubstance);
  const last = useAppStore((s) => s.vessels[id]?.lastReactionId);
  const ph = useAppStore((s) => (s.vessels[id]?.volume_ml > 0 ? s.vessels[id].ph.toFixed(1) : null));
  if (!row || !available) return null;
  const blocked = paused || busy;
  return (
    <section
      data-testid="sgk-tray"
      data-reaction={last}
      data-solid={precipitate}
      className="relative shrink-0 max-h-[32dvh] overflow-auto border-t border-teal-200 bg-white px-3 py-2 text-xs text-slate-800"
    >
      <div className="flex items-center gap-x-3 gap-y-1 flex-wrap">
        <button
          className="inline-flex items-center gap-1 font-bold text-teal-800"
          onClick={() => get().focusVessel(id, true)}
        >
          <Focus size={15} /> Hóa {row.grade} · tr. {row.page} · {row.title}
        </button>
        <span className="ml-auto tabular-nums">
          {ph && 'pH ' + ph + ' · '}
          {temp} °C
        </span>
        <button
          className="rounded p-1 hover:bg-slate-100"
          aria-label="Đóng khay SGK"
          onClick={() => useTray.setState({ row: null, id: '' })}
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 py-1">
        {row.portions.map(([f, n], i) => {
          const stock = findChemical(f);
          return (
            <button
              key={i}
              data-stock={f}
              draggable={!blocked}
              disabled={blocked}
              title={stock.name_vi + ' · Bấm để thêm vào cốc SGK hoặc kéo vào cốc trên bàn'}
              className="flex items-center gap-1.5 cursor-grab rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-2 font-semibold text-teal-950 hover:bg-teal-100 disabled:opacity-50"
              onClick={() => pour(id, [f, n])}
              onDragStart={(event) => {
                event.dataTransfer.setData('chemical', f);
                event.dataTransfer.effectAllowed = 'copy';
                get().setIsDraggingChemical(f, n);
              }}
              onDragEnd={() => {
                get().setIsDraggingChemical(null);
                get().setHoveredBurnerId(null);
              }}
            >
              <span
                className="rounded-full border border-slate-300 size-3"
                style={{ backgroundColor: stock.color }}
              />
              {f}{' '}
              <span className="font-normal">
                {n} {stock.type === 'solid' ? 'g' : 'mL'}
              </span>
            </button>
          );
        })}
        {row.activation === 's_oxygen' && (
          <button
            disabled={blocked}
            className="rounded-lg px-3 py-2 font-semibold bg-sky-100 text-sky-950"
            onClick={() => {
              if (!sealed) get().sealVessel(id);
              const message = get().operateBench(id, { kind: 'gas', formula: 'O2', volume_ml: 30 });
              if (message) get().showToast(message, 'warning');
              else get().showToast('Đã cấp 30 mL O₂ vào buồng khí ảo.', 'success');
            }}
          >
            Cấp O₂ · 30 mL
          </button>
        )}
        {row.activation && (
          <button
            disabled={blocked}
            className="rounded-lg px-3 py-2 font-semibold bg-amber-100 text-amber-950"
            onClick={() => {
              const message = get().operateBench(id, {
                kind: 'activate',
                id: row.activation!,
                temperature_c: row.activation === 'kmno4_thermal' ? 220 : undefined,
              });
              if (message) get().showToast(message, 'warning');
            }}
          >
            {row.activation === 'kmno4_thermal' ? 'Chạy lò ảo' : 'Kích hoạt'}
          </button>
        )}
        {row.heat && (
          <button
            disabled={blocked}
            className="rounded-lg px-3 py-2 font-semibold bg-amber-100 text-amber-950 disabled:opacity-50"
            onClick={() => {
              if (get().setStudyHeat(id, heating ? null : row.heat!)) get().focusVessel(id, true);
              else get().showToast('Kiểm tra cốc và khoảng trống đặt bếp.', 'warning');
            }}
          >
            {heating ? 'Tắt bếp' : 'Bật bếp · ' + row.heat + ' °C'}
          </button>
        )}
        {paused && (
          <button className="px-2 text-teal-800" onClick={() => get().setSimulationPaused(false)}>
            Tiếp tục
          </button>
        )}
      </div>
      <p className="leading-relaxed break-words">
        <strong>{row.equation}</strong> · {row.observe}
      </p>
      <p className="text-[11px] text-slate-500">
        {progress !== null
          ? 'Đang phản ứng · ' + progress + '%'
          : 'Bấm từng chất từ trái sang phải hoặc kéo vào cốc. Lượng dùng cho mô phỏng.'}
        {precipitate && <strong className="ml-2 text-teal-800">Chất rắn · {precipitate}</strong>}
      </p>
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
}
