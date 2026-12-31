import { PracticalControls, mountPractical } from './PracticalBench';
import { GasControls, mountGasRig } from './GasBench';
import { connectCell, indicatorLamp } from '../engine/schoolCell';
import { holdNail } from './NailControl';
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
  const previous = state.vessels[useTray.getState().id];
  if (previous?.schoolCell?.current_A) {
    state.showToast('Ngắt điện trước khi đổi thí nghiệm.', 'warning');
    return;
  }
  if (state.pouringChemical || state.isMixing || state.draggingVesselId) {
    state.showToast('Chờ thao tác hiện tại kết thúc.', 'warning');
    return;
  }
  if (
    previous?.nailTravel !== undefined &&
    previous.contents.some((c) => c.formula === 'Fe (nail)' && c.mass_g > 1e-9)
  ) {
    state.showToast('Thả đinh trước khi đổi thí nghiệm.', 'warning');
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
      !v.schoolCell &&
      !v.conductivityProbe &&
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
  mountGasRig(id, row.gasMode);
  mountPractical(id, row.practical);
  useTray.setState({ row, id });
  useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false, moveMode: false, mixError: null });
  get().setSimulationPaused(false);
  get().focusVessel(id, true);
}

export function useTrayVessel() {
  const id = useTray((s) => s.id);
  return useAppStore((s) => (id && s.vessels[id] && !s.vessels[id].isShattered ? id : null));
}

const ordered = [...benchExperiments].sort((a, b) => a.grade - b.grade || a.page - b.page);
export function KnttBenchCatalog() {
  return <KnttCatalog manual entries={ordered} onChoose={openSample} />;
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
  const probe = useAppStore((s) => s.vessels[id]?.conductivityProbe);
  const lamp = useAppStore((s) => (probe && s.vessels[id] ? indicatorLamp(s.vessels[id]) : null));
  const saltInWater = useAppStore((s) => {
    if (!row?.conductivity || row.portions[0][0] !== 'NaCl') return false;
    const v = s.vessels[id];
    return !!v && v.volume_ml > 0 && indicatorLamp(v) === true;
  });
  const cell = useAppStore((s) => s.vessels[id]?.schoolCell);
  const hasSample = useAppStore((s) =>
    s.vessels[id]?.contents.some((c) => c.formula === 'Fe (nail)' && c.mass_g > 0),
  );
  const holding = useAppStore((s) => s.vessels[id]?.nailTravel !== undefined) && hasSample;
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
  const displaced = useAppStore(
    (s) =>
      !!(row?.gasMode || row?.practical) &&
      (!!s.vessels[id]?.contents.length || !!s.vessels[id]?.isSealed || !!s.vessels[id]?.isLocked),
  );
  React.useEffect(() => {
    if ((row?.gasMode || row?.practical) && (!available || displaced)) {
      mountPractical('');
      mountGasRig('');
      useTray.setState({ row: null, id: '' });
    }
  }, [available, displaced, row]);
  if (!row || !available) return null;
  if (row.practical)
    return (
      <PracticalControls
        close={() => {
          mountPractical('');
          useTray.setState({ row: null, id: '' });
        }}
      />
    );
  if (row.gasMode)
    return (
      <GasControls
        row={row}
        close={() => {
          mountGasRig('');
          useTray.setState({ row: null, id: '' });
        }}
      />
    );
  const nail = row.portions.find(([f]) => f === 'Fe (nail)');
  const blocked = paused || busy || holding;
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
          <Focus size={15} /> Hóa {row.grade} · tr. {row.page} ·{' '}
          {saltInWater ? 'Dẫn điện · nước muối' : row.title}
        </button>
        <span className="ml-auto tabular-nums">
          {ph && !nail && !row.electrolyte && !row.conductivity && 'pH ' + ph + ' · '}
          {temp} °C
        </span>
        <button
          className="rounded p-1 hover:bg-slate-100"
          disabled={!!cell?.current_A}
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
              draggable={!blocked && !cell && !(f === 'Fe (nail)' && hasSample)}
              disabled={blocked || !!cell || (f === 'Fe (nail)' && hasSample)}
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
              {f === 'Fe (nail)' ? 'Thả đinh Fe' : f}{' '}
              <span className="font-normal">
                {n} {stock.type === 'solid' ? 'g' : 'mL'}
              </span>
            </button>
          );
        })}
        {row.conductivity && (
          <>
            <button
              className="rounded-lg bg-teal-700 px-3 py-2 text-white font-bold disabled:opacity-50"
              disabled={blocked}
              onClick={() => {
                const v = get().vessels[id];
                if (!probe && indicatorLamp(v) === null)
                  return get().showToast(
                    'Dùng mẫu nước, đường hoặc NaCl theo bài. Kiểm tra mức ngập đầu dò.',
                    'warning',
                  );
                useAppStore.setState((s) => ({
                  vessels: { ...s.vessels, [id]: { ...v, conductivityProbe: !probe } },
                }));
              }}
            >
              {probe ? 'Rút đầu dò' : 'Thử dẫn điện'}
            </button>
            {probe && row.portions[0][0] === 'NaCl' && (
              <button
                className="rounded-lg border border-teal-200 px-3 py-2 text-teal-900"
                disabled={blocked}
                onClick={() => pour(id, ['H2O', 20])}
              >
                Thêm 20 mL nước
              </button>
            )}
            {probe && (
              <span className="self-center font-bold" data-lamp={String(lamp)}>
                {lamp === null ? 'Kiểm tra mẫu' : lamp ? 'Đèn sáng' : 'Đèn tắt'}
              </span>
            )}
          </>
        )}
        {row.electrolyte && (
          <>
            <button
              disabled={busy || (paused && !cell?.current_A)}
              className="rounded-lg bg-teal-700 px-3 py-2 text-white font-bold disabled:opacity-50"
              onClick={() => {
                const v = get().vessels[id];
                const next = v.schoolCell?.current_A
                  ? { ...v, schoolCell: { ...v.schoolCell, current_A: 0 } }
                  : connectCell(v, row.electrolyte!);
                if (!next)
                  return get().showToast(
                    'Thêm đúng dung dịch, kiểm tra mức ngập và lượng Cu²⁺ còn lại.',
                    'warning',
                  );
                useAppStore.setState((s) => ({ vessels: { ...s.vessels, [id]: next } }));
              }}
            >
              {cell?.current_A ? 'Ngắt điện' : 'Cấp điện · 0,5 A'}
            </button>
            {cell && (
              <span className="self-center" data-charge={cell.charge_C}>
                (−) Cu {(cell.copper_g * 1000).toFixed(2)} mg · (+){' '}
                {cell.electrolyte === 'CuSO4' ? 'O₂' : 'Cl₂'} {(cell.gas_mol * 1e6).toFixed(1)} µmol
              </span>
            )}
          </>
        )}
        {nail && (
          <button
            type="button"
            disabled={blocked}
            onClick={() => void holdNail(id, nail[1])}
            className="rounded-lg px-3 py-2 font-bold text-white bg-teal-700 disabled:opacity-50"
          >
            {holding ? 'Đang kẹp' : hasSample ? 'Kẹp lại đinh' : 'Nhúng từ từ'}
          </button>
        )}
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
        {saltInWater ? (
          <>
            <strong>NaCl(s) → Na⁺(aq) + Cl⁻(aq)</strong> · Các ion chuyển động tự do trong dung dịch nên nước
            muối dẫn điện.
          </>
        ) : (
          <>
            <strong>{row.equation}</strong> · {row.observe}
          </>
        )}
      </p>
      <p className="text-[11px] text-slate-500">
        {progress !== null
          ? 'Đang phản ứng · ' + progress + '%'
          : nail
            ? 'Dùng nút Nhúng từ từ sau khi thêm dung dịch hoặc thả trực tiếp. Kéo thanh dọc để điều chỉnh.'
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
