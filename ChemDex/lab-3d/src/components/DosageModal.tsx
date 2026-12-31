import { holdNail } from './NailControl';
import React, { useState, useEffect } from 'react';
import { useAppStore, getChemical } from '../store/useAppStore';
import { Scale, Droplet, Beaker, Check, X, TestTube, Wind, ArrowUp, ArrowDown } from 'lucide-react';
import { NOMINAL_DROP_ML } from '../handling/doseTiming';
import { liquidDosePlan } from '../handling/liquidDosePlan';
import { getGasCylinderMeta } from '../science/gasDensity';

interface InnerProps {
  guidedAmount?: number;
  pendingDispense: {
    chemical: string;
    targetVesselId: string;
  };
}

function DosageModalDialog({ pendingDispense, guidedAmount }: InnerProps) {
  const setPendingDispense = useAppStore(state => state.setPendingDispense);
  const targetVessel = useAppStore(state => state.vessels[pendingDispense.targetVesselId]);
  const triggerPour = useAppStore(state => state.triggerPour);
  const language = useAppStore(state => state.language);
  const activeTool = useAppStore(state => state.activeTool);

  const { chemical: initialStock, targetVesselId } = pendingDispense;
  const [chemical, chooseStock] = useState(initialStock === 'Cu' && !guidedAmount ? 'Cu (coil 1)' : initialStock);
  const options = initialStock.startsWith('Cu (coil ') || ['Cu','Cu (turnings)'].includes(initialStock)
    ? ['Cu (coil 1)','Cu (coil 2)','Cu (coil 3)','Cu (coil 4)','Cu (turnings)']
    : ['Fe','Fe (nail)','Fe (filings)'].includes(initialStock) ? ['Fe','Fe (nail)','Fe (filings)'] : [];
  const chemDef = React.useMemo(() => getChemical(chemical), [chemical]);

  const isSolid = chemDef.type === 'solid';
  const isGas = chemDef.type === 'gas';
  const isIndicator = chemDef.category === 'indicator' || chemical === 'Phenolphthalein';
  // Smart default measurement values based on chemical physical state (a real steel nail weighs ~4 g)
  const defaultAmount = chemical === 'Na' ? 0.1 : chemical === 'Fe (nail)' ? 4.0 : isSolid ? 2.0 : isGas ? 50 : (isIndicator ? 2 : 5);
  const [amount, setAmount] = useState<number>(guidedAmount ?? defaultAmount);
  const massMin = chemical === 'Na' ? .05 : .01;
  const massMax = chemical === 'Na' ? 2 : 10;
  const invalidMass = isSolid && !guidedAmount && (!Number.isFinite(amount) || amount < massMin || amount > massMax
    || Math.abs(amount*100-Math.round(amount*100))>1e-7);
  const plannedVolume_ml = isIndicator ? amount * NOMINAL_DROP_ML : amount;
  const dosePlan = liquidDosePlan(isSolid || isGas ? 0 : plannedVolume_ml);
  const gasMeta = React.useMemo(
    () => (isGas ? getGasCylinderMeta(chemical, chemDef.molarMass, targetVessel?.volume_ml ?? 0) : null),
    [isGas, chemical, chemDef.molarMass, targetVessel?.volume_ml],
  );

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  const [deliveryError, setDeliveryError] = useState('');
  const handleConfirm = React.useCallback(() => {
    if (invalidMass || !Number.isFinite(amount) || amount <= 0) return;
    const store = useAppStore.getState();
    const receiver = store.vessels[targetVesselId];
    if (receiver?.isSealed) {
      if (!isGas) {
        setDeliveryError(t('Open the chamber before adding liquids or solids.', 'Mở buồng trước khi thêm chất lỏng hoặc chất rắn.'));
        return;
      }
      const error = store.operateBench(targetVesselId, { kind: 'gas', formula: chemical, volume_ml: amount });
      if (error) {
        setDeliveryError(error);
        return;
      }
      setPendingDispense(null);
      return;
    }
    if (isSolid && activeTool === 'spatula') {
      useAppStore.getState().setSpatulaScoop(chemical, amount, chemDef.color);
      useAppStore.getState().touchToolChemical('spatula', chemical);
      setPendingDispense(null);
      return;
    }

    // Trigger pour animation (audio is synchronized precisely with spout exit & liquid impact)
    triggerPour(chemical, targetVesselId, isIndicator ? amount * NOMINAL_DROP_ML : amount);
    setPendingDispense(null);
  }, [invalidMass, isGas, language, isSolid, chemical, targetVesselId, isIndicator, amount, triggerPour, setPendingDispense, activeTool, chemDef.color]);

  const confirmRef = React.useRef(handleConfirm);
  confirmRef.current = handleConfirm;

  // Handle keyboard shortcuts (Enter to confirm, Escape to cancel)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-lab-tour-active]')) return;
      if (e.key === 'Escape') {
        setPendingDispense(null);
      } else if (e.key === 'Enter') {
        confirmRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setPendingDispense]);

  if (!targetVessel) {
    setPendingDispense(null);
    return null;
  }

  return (
    <div data-tour="dose-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={() => setPendingDispense(null)}
    >
      <div data-tour="dose-dialog" data-dose-amount={amount}
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92dvh] overflow-y-auto animate-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
      >
        {/* Header with Smart Mode Badge */}
        <div className="bg-slate-50/90 border-b border-slate-200 text-slate-900 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div 
              className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs shrink-0"
              style={{ backgroundColor: chemDef.color }}
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-tight text-slate-900">{chemDef.formula}</h3>
                <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wider ${
                  isSolid 
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : isGas
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : isIndicator
                    ? 'bg-pink-50 text-pink-700 border border-pink-200'
                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                }`}>
                  {isSolid
                    ? t('Solid • Mass (g)', 'Chất Rắn • Khối Lượng (g)')
                    : isGas
                    ? t('Gas • Cylinder (mL)', 'Chất Khí • Bình Khí (mL)')
                    : isIndicator
                    ? t('Indicator • Drops', 'Chỉ Thị • Giọt')
                    : t('Liquid • Volume (mL)', 'Dung Dịch • Thể Tích (mL)')}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium truncate max-w-[200px]">
                {language === 'en' ? chemDef.name_en : chemDef.name_vi}
              </p>
            </div>
          </div>
          <button 
            onClick={() => setPendingDispense(null)}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Target Vessel Info Banner */}
          <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Beaker size={14} className="text-blue-600" />
              {t('Dispense Into:', 'Rót vào bình:')}
            </span>
            <span className="font-bold text-slate-800 flex items-center gap-1">
              {targetVessel.name}
              <span className="text-[10px] text-slate-400 font-normal">
                ({targetVessel.volume_ml.toFixed(0)}/{targetVessel.capacity_ml} mL)
              </span>
            </span>
          </div>

          {/* SOLID: Automatic Analytical Balance Measurement in Grams */}
          {isSolid && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                  <Scale size={15} />
                  {t('Smart Analytical Balance', 'Cân Phân Tích Tự Động')}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{t('Unit: Grams (g)', 'Đơn vị: Gam (g)')}</span>
              </div>

              {!guidedAmount && options.length>0 && <label className="flex items-center gap-2 text-xs font-semibold">
                {t('Form','Hình dạng')}
                <select className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2" value={chemical}
                  onChange={e=>chooseStock(e.target.value)} data-testid="stock-form">
                  {options.map(f=><option key={f} value={f}>{f.startsWith('Cu (coil ') ? t('Copper · '+f[9]+' turns','Cu · '+f[9]+' vòng')
                    : f==='Fe (nail)' ? t('Iron nail','Đinh Fe')
                    : f==='Fe (filings)' ? t('Iron filings','Mạt Fe')
                    : f==='Fe' ? t('Iron powder','Bột Fe')
                    : f==='Cu (turnings)' ? t('6 turnings','6 mảnh đồng')
                    : t(getChemical(f).name_en,getChemical(f).name_vi)}</option>)}
                </select>
              </label>}
              {/* Digital Scale Readout Display */}
              <div className="bg-emerald-50/75 rounded-xl p-3.5 border border-emerald-200 text-center">
                <span className="text-[9px] uppercase tracking-wider font-bold text-emerald-700 block mb-0.5">
                  {t('Digital Scale Readout', 'Chỉ Số Cân Điện Tử')}
                </span>
                <div className="font-mono text-3xl font-black text-emerald-800 tracking-wider">
                  <input type="number" step={.01} min={massMin} max={massMax} inputMode="decimal"
                    aria-label={t('Mass (g)','Khối lượng (g)')} aria-invalid={invalidMass}
                    value={Number.isFinite(amount)?amount:''}
                    onChange={e=>setAmount(e.currentTarget.valueAsNumber)}
                    className="w-36 max-w-full border-b border-emerald-300 bg-transparent text-center" />
                  <span className="text-base text-emerald-600 font-normal"> g</span>
                  {invalidMass && <p role="alert" className="text-xs text-red-700">
                    {massMin}–{massMax} g · {t('Step','Bước')} 0.01 g
                  </p>}
                </div>
              </div>

              {chemical === 'Na' && (
                <div className="p-2.5 rounded-xl border text-[11px] leading-snug bg-amber-50 border-amber-200 text-amber-800">
                  <strong>{t('Sodium + water: ', 'Natri + nước: ')}</strong>
                  {t('Produces NaOH, hydrogen and heat. Flame depends on available hydrogen, oxygen and ignition; melting alone does not establish burning.',
                    'Tạo NaOH, H₂ và nhiệt. Ngọn lửa phụ thuộc lượng H₂, O₂ và mồi cháy; nóng chảy không đồng nghĩa với đang cháy.')}
                  <p className="mt-1">{t('The model does not predict a safe dose or glass rupture from metal mass alone.',
                    'Mô hình không suy ra liều an toàn hoặc vỡ bình chỉ từ khối lượng kim loại.')}</p>
                </div>
              )}

              {/* Mass Slider */}
              <div className="space-y-1">
                <input 
                  type="range" 
                  min={massMin} max={massMax} step={.01}
                  value={Number.isFinite(amount) ? amount : massMin}
                  onChange={e => setAmount(parseFloat(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-600 bg-slate-200"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>{chemical === 'Na' ? '0.05g' : '0.01g'}</span>
                  <span>{chemical === 'Na' ? '2.0g' : '10.0g'}</span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {(chemical === 'Na' ? [0.1, 0.2, 0.5, 1.0] : [0.5, 1.0, 2.0, 5.0]).map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      Math.abs(amount - val) < 0.01 
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {val.toFixed(1)}g

                  </button>
                ))}
              </div>
            </div>
          )}

          {/* GAS: Pressurized Cylinder Delivery with Density-Aware Tube */}
          {isGas && gasMeta && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700 flex items-center gap-1.5">
                  <Wind size={15} />
                  {t('Gas Delivery Cylinder', 'Bình Dẫn Khí Nén')}
                </span>
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  gasMeta.densityClass === 'light'
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {gasMeta.densityClass === 'light' ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
                  {t(`d/air = ${gasMeta.relativeDensity.toFixed(2)}`, `d/kk = ${gasMeta.relativeDensity.toFixed(2)}`)}
                </span>
              </div>

              <div className="bg-teal-50/70 rounded-xl p-3.5 border border-teal-200 text-center">
                <span className="text-[9px] uppercase tracking-wider font-bold text-teal-600 block mb-0.5">
                  {t('Gas Volume (25°C, 1 atm)', 'Thể Tích Khí Dẫn (25°C, 1 atm)')}
                </span>
                <div className="font-mono text-3xl font-black text-teal-700 tracking-wider">
                  {Math.round(amount)} <span className="text-base text-teal-500 font-normal">mL</span>
                </div>
                <span className="text-[10px] text-teal-600 block mt-0.5 font-mono">
                  M = {chemDef.molarMass.toFixed(1)} g/mol · ≈ {(amount / 24465.4 * 1000).toFixed(2)} mmol
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] leading-snug text-slate-700">
                <span className="font-bold text-slate-900 block mb-0.5">
                  {t('Apparatus Positioning:', 'Cách đặt ống dẫn khí:')}
                </span>
                {language === 'en' ? gasMeta.method_en : gasMeta.method_vi}
              </div>

              <div className="space-y-1">
                <input
                  type="range"
                  min="5"
                  max="250"
                  step="5"
                  value={amount}
                  onChange={e => setAmount(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>5 mL</span>
                  <span>125 mL</span>
                  <span>250 mL</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {[25, 50, 100, 200].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      Math.abs(amount - val) < 1
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {val} mL
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* INDICATOR: Drop-wise Measurement */}
          {!isSolid && !isGas && isIndicator && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-pink-700 flex items-center gap-1.5">
                  <Droplet size={15} />
                  {t('Dropper Pipette', 'Pipet nhỏ giọt')}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{t('Unit: Drops', 'Đơn vị: Giọt')}</span>
              </div>

              {/* Indicator Drop Counter Display */}
              <div className="bg-pink-50/70 rounded-xl p-3.5 border border-pink-200 text-center">
                <span className="text-[9px] uppercase tracking-wider font-bold text-pink-500 block mb-0.5">
                  {t('Pipette Drops', 'Số Lượng Giọt')}
                </span>
                <div className="font-mono text-3xl font-black text-pink-600 tracking-wider">
                  {amount} <span className="text-base text-pink-400 font-normal">{t('drops', 'giọt')}</span>
                </div>
                <span className="text-[10px] text-pink-400 block mt-0.5">
                  ≈ {(amount * NOMINAL_DROP_ML).toFixed(2)} mL
                </span>
              </div>

              {/* Quick Presets for Drops */}
              <div className="flex gap-1.5 pt-0.5">
                {[1, 2, 3, 5].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      amount === val 
                        ? 'bg-pink-600 text-white shadow-sm' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {val} {t('drop', 'giọt')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LIQUID: Automatic Volumetric Measurement in mL */}
          {!isSolid && !isGas && !isIndicator && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                  {dosePlan.mode === 'dropper' ? <Droplet size={15} /> : <TestTube size={15} />}
                  {dosePlan.mode === 'dropper' ? t('Pasteur pipette · dropwise', 'Pipet Pasteur · nhỏ giọt') : t('Volumetric pour', 'Rót định lượng')}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{dosePlan.mode === 'dropper' ? `${dosePlan.dropCount} ${t('drops', 'giọt')}` : t('Unit: Milliliters (mL)', 'Đơn vị: Mililit (mL)')}</span>
              </div>

              {/* Liquid Volume Readout Display */}
              <div className="bg-blue-50/70 rounded-xl p-3.5 border border-blue-200 text-center">
                <span className="text-[9px] uppercase tracking-wider font-bold text-blue-500 block mb-0.5">
                  {t('Dispense Volume', 'Thể Tích Đo Được')}
                </span>
                <div className="font-mono text-3xl font-black text-blue-600 tracking-wider">
                  {amount} <span className="text-base text-blue-400 font-normal">mL</span>
                </div>
                {/* Visual Graduated Level Meter */}
                <div className="w-full bg-blue-100 h-2 rounded-full overflow-hidden mt-2.5 border border-blue-200/80">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-150 rounded-full"
                    style={{ width: `${Math.min(100, (amount / 100) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Volume Slider */}
              <div className="space-y-1">
                <input
                  type="range"
                  min="0.05"
                  max="100"
                  step="0.05"
                  value={amount}
                  onChange={e => setAmount(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>0.05 mL</span>
                  <span>50 mL</span>
                  <span>100 mL</span>
                </div>
              </div>

              {/* Quick Volume Preset Buttons */}
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {[0.25, 0.5, 1, 2, 5, 10, 20].map(val => (
                  <button
                    key={val}
                    data-tour={val === 10 ? 'dose-10ml' : undefined}
                    aria-pressed={amount === val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      amount === val 
                        ? 'bg-blue-600 text-white shadow-sm' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {val} mL
                  </button>
                ))}
              </div>
            </div>
          )}

          {deliveryError && <p role="alert" className="text-xs text-red-700">{deliveryError}</p>}
          {/* Action Confirmation Buttons */}
          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setPendingDispense(null)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
            >
              {t('Cancel', 'Hủy')}
            </button>
            {chemical === 'Fe (nail)' && targetVessel.type === 'beaker' && targetVessel.volume_ml > 0 && !guidedAmount && activeTool !== 'spatula' && (
              <button type="button" disabled={invalidMass} className="rounded-xl bg-teal-700 text-xs px-2 text-white font-bold"
                onClick={() => { setPendingDispense(null); void holdNail(targetVesselId, amount); }}>
                {t('Lower slowly', 'Nhúng từ từ')}
              </button>
            )}
            <button
              type="button"
              onClick={handleConfirm}
              data-tour="dose-confirm" disabled={invalidMass}
              className={`flex-2 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-all ${
                isSolid 
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  : isGas
                  ? 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20'
                  : isIndicator
                  ? 'bg-pink-600 hover:bg-pink-700 shadow-pink-600/20'
                  : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
              }`}
            >
              <Check size={16} />
              <span>
                {isSolid 
                    ? invalidMass ? t('Check mass','Kiểm tra khối lượng') : (activeTool === 'spatula' ? t(`Load ${amount.toFixed(2)}g on spatula`, `Lấy ${amount.toFixed(2)}g lên thìa`) : t(`Add ${amount.toFixed(2)}g to Vessel`, `Cân & Thêm ${amount.toFixed(2)}g`))
                  : isGas
                  ? t(`Deliver ${Math.round(amount)} mL Gas`, `Dẫn ${Math.round(amount)} mL khí`)
                  : isIndicator
                  ? t(`Add ${amount} Drops`, `Nhỏ ${amount} giọt`)
                  : dosePlan.mode === 'dropper'
                  ? t(`Pipette ${amount.toFixed(2)} mL · ${dosePlan.dropCount} drops`, `Pipet ${amount.toFixed(2)} mL · ${dosePlan.dropCount} giọt`)
                  : t(`Pour ${amount.toFixed(2)} mL to Vessel`, `Đong & Rót ${amount.toFixed(2)} mL`)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DosageModal({ guidedAmount }: { guidedAmount?: number }) {
  const pendingDispense = useAppStore(state => state.pendingDispense);
  
  if (!pendingDispense) return null;

  return <DosageModalDialog key={pendingDispense.chemical+pendingDispense.targetVesselId} pendingDispense={pendingDispense} guidedAmount={guidedAmount} />;
}

