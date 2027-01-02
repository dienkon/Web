import React, { useState } from 'react';
import { CHEMICAL_DATABASE } from '../data/chemicals';
import { benchCandidates, needsApparatus, reactorRanges, type BenchOperation } from '../engine/benchPrograms';
import { useAppStore } from '../store/useAppStore';
import type { VesselState } from '../types/chemistry';

const gases = CHEMICAL_DATABASE.filter((d) => d.type === 'gas');
const button =
  'rounded-lg bg-teal-700 px-3 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-50';
const field = 'min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-800';

export function BenchControls({ vessel: v, running }: { vessel: VesselState; running: boolean }) {
  const [gas, setGas] = useState('O2');
  const [volume, setVolume] = useState('5');
  const [message, setMessage] = useState('');
  const en = useAppStore((s) => s.language === 'en');
  const collector = useAppStore((s) =>
    Object.values(s.gasTubes).find(
      (t) => t.collect && (t.sourceVesselId === v.id || t.targetVesselId === v.id),
    ),
  );
  const t = (vi: string, eng: string) => (en ? eng : vi);
  if (
    v.isShattered ||
    v.studioProgramId ||
    v.id.startsWith('lesson_vessel_') ||
    !['beaker', 'flask', 'erlenmeyer', 'test_tube'].includes(v.type)
  )
    return null;
  const act = (op: BenchOperation) => {
    const store = useAppStore.getState();
    const error = store.operateBench(v.id, op);
    setMessage(
      error ||
        (op.kind === 'gas'
          ? t('Đã cấp khí', 'Gas added') + ' · ' + op.formula + ' · ' + op.volume_ml + ' mL'
          : ''),
    );
  };
  const candidates = running ? [] : benchCandidates(v);
  return (
    <section className="space-y-2 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-xs text-slate-800">
      <details>
        <summary className="cursor-pointer font-semibold text-teal-900">
          {t('Buồng khí ảo', 'Virtual gas chamber')}
        </summary>
        <p className="my-2">
          {t(
            'Muốn thu khí từ phản ứng, gắn bộ thu trước khi thả hóa chất. Đóng buồng sẽ chặn thao tác rót. Chỉ dùng trong Lab ảo.',
            'Attach a collector before adding stocks. Closing this chamber blocks pouring. Simulation only.',
          )}
        </p>
        {(!v.isSealed || collector) && (
          <button
            type="button"
            className={button + ' mr-1 mb-1'}
            onClick={() => useAppStore.getState().setGasTubePanelOpen(true)}
          >
            {collector ? t('Quản lý bộ thu', 'Manage collector') : t('Thu khí', 'Collect gas')}
          </button>
        )}
        <button
          className={button}
          disabled={running || v.isLocked || !!collector}
          onClick={() => {
            useAppStore.getState().sealVessel(v.id);
            setMessage('');
          }}
        >
          {v.isSealed ? t('Mở và xả khí', 'Open and vent') : t('Đóng buồng ảo', 'Close chamber')}
        </button>
        {v.isSealed && !collector && (
          <div className="mt-2 space-y-2">
            <div className="flex items-center gap-1">
              <select
                aria-label={t('Khí cấp', 'Gas')}
                className={field + ' flex-1'}
                value={gas}
                onChange={(e) => setGas(e.target.value)}
              >
                {gases.map((d) => (
                  <option key={d.formula}>{d.formula}</option>
                ))}
              </select>
              <input
                aria-label={t('Thể tích khí', 'Gas volume')}
                className={field + ' w-16'}
                type="number"
                min=".1"
                step=".1"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
              />{' '}
              mL
            </div>
            <button
              className={button}
              disabled={running || !(+volume > 0)}
              onClick={() => act({ kind: 'gas', formula: gas, volume_ml: +volume })}
            >
              {t('Cấp khí', 'Add gas')}
            </button>
          </div>
        )}
      </details>
      {collector?.sourceVesselId === v.id && (
        <button
          type="button"
          data-testid="collector-progress"
          onClick={() => useAppStore.getState().setGasTubePanelOpen(true)}
          className="rounded-lg w-full bg-white border border-teal-200 px-2 py-2 text-left font-semibold tabular-nums text-teal-800"
        >
          {collector.valveOpen ? t('Thu khí', 'Collecting') : t('Đã dừng thu', 'Collection stopped')}
          {' · '}
          {collector.activeGasFormula} {collector.delivered_ml.toFixed(2)} mL
        </button>
      )}
      {message && <p role="status">{message}</p>}
      {candidates.map((p) => {
        const range = reactorRanges[p.id],
          c = p.chemistry.conditions;
        const fermentation = p.id === 'glucose_fermentation';
        if (!needsApparatus(p) && !range)
          return c?.minTemp_c && v.temperature_c < c.minTemp_c ? (
            <p key={p.id}>
              {t('Nhiệt độ kích hoạt trong mô phỏng', 'Simulated activation temperature')} · {c.minTemp_c} °C
            </p>
          ) : null;
        const catalyst = c?.catalyst;
        return (
          <form
            data-program={p.id}
            key={p.id}
            className="space-y-2 border-t border-teal-200 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              act({
                kind: 'activate',
                id: p.id,
                temperature_c: range ? Number(data.get('temp')) : undefined,
                pressure_bar: p.id === 'ethene_water' ? Number(data.get('pressure')) : undefined,
              });
            }}
          >
            <p className="break-words font-mono text-[11px]">{p.chemistry.equation}</p>
            {catalyst && (
              <p>
                {t('Xúc tác cần có', 'Required catalyst')} · {catalyst}
              </p>
            )}

            {range && (
              <label className="block">
                {fermentation ? t('Tủ ủ ảo', 'Virtual incubator') : t('Lò ảo', 'Virtual reactor')} ·{' '}
                {range[0] === range[1] ? range[0] : range.join('–')} °C
                <input
                  required
                  className={field + ' ml-2 w-20'}
                  name="temp"
                  type="number"
                  readOnly={range[0] === range[1]}
                  min={range[0]}
                  max={range[1]}
                  defaultValue={fermentation ? 33 : range[0]}
                />
              </label>
            )}
            {p.id === 'ethene_water' && (
              <label className="block">
                {t('Áp suất ảo', 'Virtual pressure')} · 60–70 bar
                <input
                  required
                  className={field + ' ml-2 w-20'}
                  name="pressure"
                  type="number"
                  min="60"
                  max="70"
                  defaultValue="65"
                />
              </label>
            )}
            <button className={button}>
              {fermentation
                ? t('Thêm men ảo', 'Apply virtual yeast')
                : range
                  ? t('Chạy lò ảo', 'Start virtual reactor')
                  : t('Mồi cháy ảo', 'Virtual ignition')}
            </button>
          </form>
        );
      })}
    </section>
  );
}
