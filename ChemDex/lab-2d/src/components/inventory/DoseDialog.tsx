import React, { useEffect, useState } from 'react';
import { X, Droplets, Scale, AlertTriangle, FlaskConical } from 'lucide-react';
import { CHEMICAL_CATALOG } from '../../data/chemicals';
import { useLabStore } from '../../store/useLabStore';

export function DoseDialog({
  chemicalId,
  onClose,
}: {
  chemicalId: string;
  onClose: () => void;
}) {
  const chemical = CHEMICAL_CATALOG.find((c) => c.id === chemicalId);
  const liquid = chemical ? ['aqueous', 'liquid'].includes(chemical.phase_STP) : true;
  const language = useLabStore((s) => s.language);
  const equipment = useLabStore((s) => s.equipment);
  const selectedEquipmentId = useLabStore((s) => s.selectedEquipmentId);
  const vi = language === 'vi';

  const [amount, setAmount] = useState(liquid ? '20' : '2');
  const [targetId, setTargetId] = useState<string>(() => {
    if (selectedEquipmentId && equipment[selectedEquipmentId]?.isContainer) {
      return selectedEquipmentId;
    }
    return '__new_beaker__';
  });
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!chemical) return null;

  const containers = Object.values(equipment).filter((e) => e.isContainer && !e.isShattered);
  const presets = liquid ? [1, 5, 10, 25, 50] : [0.5, 1, 2, 5, 10];
  const unit = liquid ? 'mL' : 'g';
  const maxAllowed = liquid ? 250 : 100;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > maxAllowed) {
      setError(
        vi
          ? `Nhập lượng lớn hơn 0 và không quá ${maxAllowed} ${unit}.`
          : `Enter an amount > 0 and <= ${maxAllowed} ${unit}.`
      );
      return;
    }
    const state = useLabStore.getState();
    let id = targetId === '__new_beaker__' ? null : targetId;
    const vessel = id ? state.equipment[id] : null;
    if (!vessel?.isContainer) id = state.addEquipment('beaker');

    const latestTarget = useLabStore.getState().equipment[id!];
    if (liquid && latestTarget && latestTarget.volume_ml + value > latestTarget.capacity_ml) {
      setError(
        vi
          ? `Bình không đủ dung tích (còn trống ${(latestTarget.capacity_ml - latestTarget.volume_ml).toFixed(1)} mL).`
          : `Insufficient vessel headroom (${(latestTarget.capacity_ml - latestTarget.volume_ml).toFixed(1)} mL free).`
      );
      return;
    }
    state.triggerExternalChemicalPour(id!, chemicalId, liquid ? value : 0, liquid ? 0 : value, 0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={vi ? 'Định lượng hóa chất' : 'Chemical Dosing'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-700/80 bg-gradient-to-r from-sky-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-4 h-4 rounded-full border border-slate-300 shrink-0 shadow-xs"
              style={{ backgroundColor: chemical.colorHex || '#e2e8f0' }}
            />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                {chemical.formula} · {vi ? chemical.name_vi : chemical.name_en}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                M = {chemical.molarMass_g_mol.toFixed(2)} g/mol
                {chemical.defaultConcentration_M ? ` · ${chemical.defaultConcentration_M} M` : ''}
                {chemical.ph_default !== undefined ? ` · pH ~${chemical.ph_default}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={vi ? 'Đóng' : 'Close'}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          {/* Target Vessel Picker */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              <FlaskConical size={12} className="inline mr-1 text-blue-500" />
              {vi ? 'Bình đích nhận hóa chất' : 'Destination Vessel'}
            </label>
            <select
              value={targetId}
              onChange={(e) => {
                setTargetId(e.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="__new_beaker__">
                {vi ? '+ Tạo cốc thủy tinh 250 mL mới' : '+ Spawn new 250 mL Beaker'}
              </option>
              {containers.map((v) => (
                <option key={v.id} value={v.id}>
                  {vi ? v.name_vi : v.name} ({v.volume_ml.toFixed(1)}/{v.capacity_ml} mL)
                </option>
              ))}
            </select>
          </div>

          {/* Preset Quick-Dose Chips */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {liquid ? <Droplets size={12} className="inline mr-1 text-sky-500" /> : <Scale size={12} className="inline mr-1 text-amber-500" />}
                {vi ? `Lượng chất (${unit})` : `Dose Amount (${unit})`}
              </label>
              <span className="text-[10px] text-slate-400">
                {vi ? `Tối đa ${maxAllowed} ${unit}` : `Max ${maxAllowed} ${unit}`}
              </span>
            </div>
            <div className="flex gap-1.5 mb-2">
              {presets.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setAmount(String(val));
                    setError('');
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                    Number(amount) === val
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {val} {unit}
                </button>
              ))}
            </div>
            <input
              autoFocus
              type="number"
              step="any"
              min="0.001"
              max={maxAllowed}
              required
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {chemical.hazards && chemical.hazards.length > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                {vi ? 'Cảnh báo an toàn: ' : 'Safety: '}
                {chemical.hazards.join(', ')}
              </span>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {vi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm cursor-pointer"
            >
              {vi ? 'Thêm vào bàn thí nghiệm' : 'Dispense to Workbench'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
