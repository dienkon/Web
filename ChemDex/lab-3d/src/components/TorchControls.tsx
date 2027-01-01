import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Flame, X, Crosshair, Plus } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { canApplyTorch, torchReceiver, TORCH_WATTS, type TorchLevel } from '../engine/benchTorch';
import { useShallow } from 'zustand/react/shallow';

export function TorchControls({ button }: { button: string }) {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<TorchLevel>(2);
  const [chosen, setChosen] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const en = useAppStore((s) => s.language === 'en');
  const state = useAppStore.getState;
  const activeId = useAppStore((s) => s.torch?.targetId);
  const t = (vi: string, english: string) => (en ? english : vi);
  const ids = useAppStore(
    useShallow((s) => (open ? s.vesselIds.filter((id) => torchReceiver(s.vessels[id])) : [])),
  );
  const id = activeId ?? (chosen && ids.includes(chosen) ? chosen : ids[0]);
  const vessel = useAppStore((s) => (open && id ? s.vessels[id] : undefined));
  const torch = useAppStore((s) => (open ? s.torch : null));
  const paused = useAppStore((s) => s.isSimulationPaused);
  const busy = useAppStore((s) => s.isMixing || !!s.pouringChemical || s.moveMode);
  const show = (id: string) => {
    setChosen(id);
    const s = state();
    useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false, selectedVesselId: id });
    s.focusVessel(id, true);
  };
  const create = async () => {
    const prior = state().vesselIds;
    state().addVessel('crucible', t('Chén nung · cát', 'Crucible · sand'));
    const next = state().vesselIds.find((id) => !prior.includes(id));
    if (!next) return;
    setLoading(true);
    try {
      await state().mixSubstances(next, 'SiO2', 1);
      show(next);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <button
        type="button"
        data-testid="torch-menu"
        aria-expanded={open}
        title={t('Đèn khò ảo', 'Virtual torch')}
        aria-label={t('Đèn khò ảo', 'Virtual torch')}
        style={activeId ? { backgroundColor: '#0369a1', color: '#ffffff' } : undefined}
        className={button + (activeId ? ' bg-sky-700 text-white' : '')}
        onClick={() => {
          const v = state().selectedVesselId;
          if (!open && v && torchReceiver(state().vessels[v])) setChosen(v);
          setOpen(!open);
        }}
      >
        <Flame size={15} className={activeId ? 'text-white' : 'text-sky-600'} />
        <span>{activeId ? t('Đang khò', 'Torch on') : t('Đèn khò', 'Torch')}</span>
      </button>
      {open &&
        createPortal(
          <section
            role="region"
            aria-label={t('Đèn khò ảo', 'Virtual torch')}
            data-testid="torch-panel"
            className="fixed right-3 top-[112px] max-sm:top-auto max-sm:bottom-14 z-[90] w-[min(320px,calc(100vw-24px))] max-h-[70dvh] overflow-y-auto rounded-2xl border border-sky-200 shadow-xl bg-white p-3.5 text-xs text-slate-700 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-sky-900 font-bold text-sm">
              <Flame size={17} />
              {t('Đèn khò ảo', 'Virtual torch')}
              <button
                type="button"
                aria-label={t('Đóng', 'Close')}
                className="ml-auto p-1"
                onClick={() => setOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
            {vessel && (
              <div className="flex gap-1.5">
                <select
                  aria-label={t('Dụng cụ nhận nhiệt', 'Heat receiver')}
                  className="min-w-0 flex-1 border rounded-lg p-2"
                  value={id}
                  disabled={!!torch}
                  onChange={(e) => show(e.target.value)}
                >
                  {ids.map((i) => (
                    <option key={i} value={i}>
                      {state().vessels[i]?.name}
                    </option>
                  ))}
                </select>
                <button
                  className="p-2 rounded-lg bg-slate-100"
                  aria-label={t('Nhìn gần', 'Focus')}
                  onClick={() => show(id)}
                >
                  <Crosshair size={16} />
                </button>
              </div>
            )}
            {!torch && (
              <button
                type="button"
                data-testid="torch-sample"
                className="flex w-full justify-center items-center gap-1 py-2 rounded-lg bg-sky-50 text-sky-900 font-medium disabled:opacity-40"
                disabled={busy || loading || paused}
                onClick={create}
              >
                <Plus size={14} />
                {t('Thêm chén nung có cát', 'Add a crucible with sand')}
              </button>
            )}
            {vessel && (
              <>
                <div className="flex items-center justify-between tabular-nums">
                  <strong data-testid="torch-temp" className="text-xl text-slate-900">
                    {vessel.temperature_c.toFixed(1)} °C
                  </strong>
                  <span>
                    {torch
                      ? (torch.delivered_J / 1000).toFixed(2) + ' kJ · ' + Math.round(torch.power_W) + ' W'
                      : t('Đã tắt', 'Off')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as const).map((l) => (
                    <button
                      type="button"
                      key={l}
                      data-testid={'torch-level-' + l}
                      aria-pressed={(torch?.level ?? level) === l}
                      className="rounded-lg py-2 font-semibold bg-slate-100 aria-pressed:bg-sky-700 aria-pressed:text-white"
                      onClick={() => {
                        setLevel(l);
                        if (torch) state().setTorch(id, l);
                      }}
                    >
                      {TORCH_WATTS[l]} W
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="torch-toggle"
                  disabled={!torch && (!canApplyTorch(vessel) || busy || paused)}
                  className={
                    'w-full rounded-xl py-2.5 font-semibold text-white disabled:opacity-40 ' +
                    (torch ? 'bg-rose-700' : 'bg-sky-700')
                  }
                  onClick={() => {
                    if (!torch) show(id);
                    state().setTorch(torch ? null : id, level);
                  }}
                >
                  {torch ? t('Tắt đèn khò', 'Turn off') : t('Bật đèn khò', 'Turn on')}
                </button>
              </>
            )}
            <p className="text-[11px] text-slate-600 leading-relaxed">
              {paused
                ? t('Mô phỏng đang tạm dừng.', 'Simulation paused.')
                : busy
                  ? t('Kết thúc di chuyển hoặc rót trước khi bật.', 'Finish moving or pouring first.')
                  : t(
                      'Chọn chén nung hoặc bát sứ có mẫu. Công suất là nhiệt cấp cho mẫu trong mô phỏng. Nước cần hấp thụ nhiệt để hóa hơi.',
                      'Select a loaded crucible or dish. Power is simulated heat delivery. Water absorbs energy as it evaporates.',
                    )}
            </p>
          </section>,
          document.body,
        )}
    </>
  );
}
