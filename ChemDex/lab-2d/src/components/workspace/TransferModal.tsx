import React, { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useLabStore } from '../../store/useLabStore';
import { X, ArrowRight, Droplets, AlertTriangle } from 'lucide-react';

export const TransferModal: React.FC = () => {
  const {
    isTransferModalOpen,
    closeTransferModal,
    transferSourceId,
    transferTargetId,
    equipment,
    triggerDirectPour,
    language,
  } = useLabStore(
    useShallow((s) => ({
      isTransferModalOpen: s.isTransferModalOpen,
      closeTransferModal: s.closeTransferModal,
      transferSourceId: s.transferSourceId,
      transferTargetId: s.transferTargetId,
      equipment: s.equipment,
      triggerDirectPour: s.triggerDirectPour,
      language: s.language,
    }))
  );

  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<number>(25);

  const source = transferSourceId ? equipment[transferSourceId] : null;
  const validTargets = Object.values(equipment).filter(
    e => e.id !== transferSourceId && e.isContainer
  );

  const totalSolid_g = source
    ? source.contents.filter(c => c.state === 's').reduce((s, c) => s + Math.max(0, c.mass_g), 0)
    : 0;
  const isSolidOnly = Boolean(source && source.volume_ml <= 0.05 && totalSolid_g > 0.005);
  const maxAvailable = source ? (isSolidOnly ? totalSolid_g : source.volume_ml) : 0;

  // Reset target & sensible default amount every time the modal opens for a source vessel
  useEffect(() => {
    if (!isTransferModalOpen || !transferSourceId) return;
    const validIds = new Set(
      Object.values(useLabStore.getState().equipment)
        .filter(e => e.id !== transferSourceId && e.isContainer)
        .map(e => e.id)
    );
    const nextTarget =
      transferTargetId && validIds.has(transferTargetId)
        ? transferTargetId
        : Array.from(validIds)[0] || '';
    setSelectedTargetId(nextTarget);

    const src = useLabStore.getState().equipment[transferSourceId];
    if (src) {
      const solidG = src.contents.filter(c => c.state === 's').reduce((s, c) => s + c.mass_g, 0);
      if (src.volume_ml <= 0.05 && solidG > 0.005) {
        setTransferAmount(Math.round(Math.min(solidG, 1.0) * 100) / 100);
      } else {
        setTransferAmount(Math.round(Math.min(src.volume_ml, 25) * 10) / 10);
      }
    }
  }, [isTransferModalOpen, transferSourceId, transferTargetId]);

  if (!isTransferModalOpen || !transferSourceId || !source) return null;

  const activeTargetId =
    selectedTargetId && validTargets.some(v => v.id === selectedTargetId)
      ? selectedTargetId
      : validTargets.length > 0
        ? validTargets[0].id
        : '';
  const target = activeTargetId ? equipment[activeTargetId] : null;

  const sourceName = language === 'vi' ? source.name_vi : source.name;
  const targetName = target ? (language === 'vi' ? target.name_vi : target.name) : '---';

  const isOverfill = Boolean(!isSolidOnly && target && target.volume_ml + transferAmount > target.capacity_ml);
  const unit = isSolidOnly ? 'g' : 'mL';

  const handleConfirm = (transferAll = false) => {
    if (!activeTargetId || maxAvailable <= 0) return;
    triggerDirectPour(transferSourceId, activeTargetId, transferAmount, transferAll);
    closeTransferModal();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {language === 'vi'
                  ? isSolidOnly ? 'Đổ / Chuyển chất rắn chính xác' : 'Rót / Chuyển chất lỏng chính xác'
                  : isSolidOnly ? 'Precision Solid Transfer' : 'Precision Liquid Transfer'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {language === 'vi' ? 'Bảo toàn số mol chất tan, nhiệt lượng và thể tích' : 'Conserves solute moles, enthalpy, and volume'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeTransferModal}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Transfer Visual Route */}
        <div className="p-4 bg-slate-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="text-left min-w-0">
            <span className="text-[10px] font-semibold text-slate-400 uppercase">
              {language === 'vi' ? 'Nguồn rót' : 'Source'}
            </span>
            <p className="text-sm font-bold text-slate-800 truncate">{sourceName}</p>
            <p className="text-xs font-mono text-blue-600 font-semibold">
              {isSolidOnly ? `${totalSolid_g.toFixed(2)} g` : `${source.volume_ml.toFixed(1)} mL`}
            </p>
          </div>

          <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />

          <div className="text-right min-w-0">
            <span className="text-[10px] font-semibold text-slate-400 uppercase">
              {language === 'vi' ? 'Đích nhận' : 'Destination'}
            </span>
            {validTargets.length > 0 ? (
              <select
                value={activeTargetId}
                onChange={e => setSelectedTargetId(e.target.value)}
                className="block text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg p-1.5 mt-0.5 focus:ring-2 focus:ring-blue-500 max-w-[190px]"
              >
                {validTargets.map(t => (
                  <option key={t.id} value={t.id}>
                    {language === 'vi' ? t.name_vi : t.name} ({t.volume_ml.toFixed(0)}/{t.capacity_ml} mL)
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-rose-500 font-semibold mt-1">
                {language === 'vi' ? 'Chưa có bình đích trên bàn' : 'No target vessel on bench'}
              </p>
            )}
          </div>
        </div>

        {/* Amount Select & Presets */}
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              {language === 'vi'
                ? isSolidOnly ? 'Khối lượng chất rắn muốn đổ (g)' : 'Lượng dung dịch muốn rót (mL)'
                : isSolidOnly ? 'Transfer Mass (g)' : 'Transfer Volume (mL)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0.05"
                step={isSolidOnly ? '0.1' : '0.5'}
                max={maxAvailable}
                value={transferAmount}
                onChange={e => setTransferAmount(Math.max(0, Math.min(maxAvailable, Number(e.target.value))))}
                className="flex-1 text-base font-mono font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              <span className="text-sm font-semibold text-slate-500">{unit}</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {(isSolidOnly ? [0.5, 1, 2, 5] : [5, 10, 25, 50]).map(amt => (
              <button
                key={amt}
                type="button"
                onClick={() => setTransferAmount(Math.round(Math.min(maxAvailable, amt) * 100) / 100)}
                className="py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
              >
                {amt} {unit}
              </button>
            ))}
          </div>

          {isOverfill && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {language === 'vi'
                  ? `Cảnh báo: Lượng rót (${transferAmount} mL) sẽ vượt quá dung tích tối đa của ${targetName} (${target?.capacity_ml} mL)!`
                  : `Warning: This transfer will exceed the maximum capacity of ${targetName}!`}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => handleConfirm(true)}
            disabled={!activeTargetId || maxAvailable <= 0}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-45 border border-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            {language === 'vi' ? 'Rót hết toàn bộ' : 'Pour All'}
          </button>
          <button
            type="button"
            onClick={() => handleConfirm(false)}
            disabled={transferAmount <= 0 || !activeTargetId || maxAvailable <= 0}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            {language === 'vi' ? `Rót ${transferAmount} ${unit}` : `Transfer ${transferAmount} ${unit}`}
          </button>
        </div>
      </div>
    </div>
  );
};
