import React, { useEffect, useMemo, useState } from 'react';
import { Wind, Link2, Power, Trash2, X, Plus, Gauge } from 'lucide-react';
import { useAppStore, CHEMICALS } from '../store/useAppStore';
import { uiText } from '../utils/uiText';

export const GasTubeControlPanel = React.memo(function GasTubeControlPanel() {
  const isOpen = useAppStore(state => state.gasTubePanelOpen);
  if (!isOpen) return null;
  return <GasTubeControlPanelInner />;
});

const GasTubeControlPanelInner = React.memo(function GasTubeControlPanelInner() {
  const setOpen = useAppStore(state => state.setGasTubePanelOpen);
  const vessels = useAppStore(state => state.vessels);
  const vesselIds = useAppStore(state => state.vesselIds);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);
  const gasTubes = useAppStore(state => state.gasTubes);
  const gasTubeIds = useAppStore(state => state.gasTubeIds);
  const connectGasTube = useAppStore(state => state.connectGasTube);
  const disconnectGasTube = useAppStore(state => state.disconnectGasTube);
  const toggleGasTubeValve = useAppStore(state => state.toggleGasTubeValve);
  const setGasTubeFlowRate = useAppStore(state => state.setGasTubeFlowRate);
  const language = useAppStore(state => state.language);

  const [mode, setMode] = useState<'vessel' | 'cylinder'>('vessel');
  const [sourceVesselId, setSourceVesselId] = useState<string>('');
  const [targetVesselId, setTargetVesselId] = useState<string>('');
  const [cylinderGas, setCylinderGas] = useState<string>('CO2');
  const [flowRate, setFlowRate] = useState<number>(14);

  const validVessels = useMemo(
    () => vesselIds
      .map(id => vessels[id])
      .filter(v => v && !v.isShattered && !v.id.startsWith('lesson_vessel_') && v.type !== 'hot_plate'),
    [vesselIds, vessels],
  );

  const gasChemicals = useMemo(
    () => CHEMICALS.filter(c => c.type === 'gas'),
    [],
  );

  useEffect(() => {
    if (validVessels.length === 0) return;
    if (!sourceVesselId || !validVessels.some(v => v.id === sourceVesselId)) {
      setSourceVesselId(validVessels[0].id);
    }
    const defaultTarget = (selectedVesselId && validVessels.some(v => v.id === selectedVesselId))
      ? selectedVesselId
      : (validVessels[1]?.id ?? validVessels[0].id);
    if (!targetVesselId || !validVessels.some(v => v.id === targetVesselId) || (mode === 'vessel' && targetVesselId === sourceVesselId)) {
      const alt = validVessels.find(v => v.id !== sourceVesselId)?.id ?? defaultTarget;
      setTargetVesselId(mode === 'vessel' ? alt : defaultTarget);
    }
  }, [validVessels, selectedVesselId, sourceVesselId, targetVesselId, mode]);

  const isEn = language === 'en';
  const canConnect = mode === 'cylinder'
    ? Boolean(targetVesselId && cylinderGas)
    : Boolean(sourceVesselId && targetVesselId && sourceVesselId !== targetVesselId);

  const handleConnect = () => {
    if (!canConnect) return;
    connectGasTube({
      sourceKind: mode,
      sourceVesselId: mode === 'vessel' ? sourceVesselId : undefined,
      cylinderGas: mode === 'cylinder' ? cylinderGas : undefined,
      targetVesselId,
      flowRate_ml_s: flowRate,
      cylinderCapacity_ml: 600,
    });
  };

  return (
    <div
      data-testid="gas-tube-control-panel"
      className="absolute top-3 left-1/2 -translate-x-1/2 z-40 w-[380px] max-w-[calc(100%-1.5rem)] max-h-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-slate-200/95 bg-white/95 backdrop-blur-xl shadow-[0_14px_38px_rgba(15,23,42,0.12)] text-slate-800 p-3.5 space-y-2.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-cyan-50 border border-cyan-200/80 text-cyan-600">
            <Wind className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isEn ? '3D Gas Delivery Tubes' : uiText('Hệ thống ống dẫn khí 3D')}
            </h3>
            <p className="text-[11px] text-slate-500">
              {isEn ? 'Pipe gas between vessels or from a pressurized cylinder' : uiText('Dẫn khí giữa 2 bình hoặc sục trực tiếp từ bình nén khí')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 border border-slate-200/70 p-1">
        <button
          type="button"
          data-testid="gas-mode-vessel"
          onClick={() => setMode('vessel')}
          className={`rounded-lg py-1.5 px-2 text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'vessel'
              ? 'bg-white text-cyan-700 shadow-sm ring-1 ring-slate-200/90'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isEn ? 'Vessel → Vessel' : uiText('Nối 2 bình thí nghiệm')}
        </button>
        <button
          type="button"
          data-testid="gas-mode-cylinder"
          onClick={() => setMode('cylinder')}
          className={`rounded-lg py-1.5 px-2 text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'cylinder'
              ? 'bg-white text-cyan-700 shadow-sm ring-1 ring-slate-200/90'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isEn ? 'Gas Cylinder → Vessel' : uiText('Bình nén khí → Bình')}
        </button>
      </div>

      {/* Connection Form */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-slate-50/85 p-3">
        {mode === 'vessel' ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                {isEn ? 'Gas Generator Vessel' : uiText('Bình sinh khí (có nút)')}
              </label>
              <select
                data-testid="gas-source-vessel-select"
                value={sourceVesselId}
                onChange={e => setSourceVesselId(e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
              >
                {validVessels.map(v => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                {isEn ? 'Receiver Vessel' : uiText('Bình nhận khí')}
              </label>
              <select
                data-testid="gas-target-vessel-select"
                value={targetVesselId}
                onChange={e => setTargetVesselId(e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
              >
                {validVessels.map(v => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                  {isEn ? 'Gas Species' : uiText('Loại khí trong bình nén')}
                </label>
                <select
                  data-testid="gas-cylinder-species-select"
                  value={cylinderGas}
                  onChange={e => setCylinderGas(e.target.value)}
                  className="w-full rounded-lg border border-slate-300/90 bg-white px-2 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
                >
                  {gasChemicals.map(g => (
                    <option key={g.formula} value={g.formula}>
                      {g.formula} — {isEn ? g.name_en.split('(')[0].trim() : g.name_vi.split('(')[0].trim()}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                  {isEn ? 'Receiver Vessel' : uiText('Bình nhận khí')}
                </label>
                <select
                  data-testid="gas-target-vessel-select"
                  value={targetVesselId}
                  onChange={e => setTargetVesselId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300/90 bg-white px-2 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
                >
                  {validVessels.map(v => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Gauge className="h-3.5 w-3.5 text-cyan-600 shrink-0" />
              <span className="text-[11px] text-slate-600 whitespace-nowrap font-medium">
                {isEn ? 'Flow Rate' : uiText('Lưu lượng sục khí')}
              </span>
              <input
                type="range"
                min={4}
                max={36}
                step={2}
                value={flowRate}
                onChange={e => setFlowRate(parseInt(e.target.value, 10))}
                className="w-full accent-cyan-600 h-1.5"
              />
              <span className="font-mono text-[11px] font-semibold text-cyan-700 w-14 text-right">{flowRate} mL/s</span>
            </div>
          </div>
        )}

        <button
          type="button"
          data-testid="gas-tube-connect-btn"
          disabled={!canConnect}
          onClick={handleConnect}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 disabled:cursor-not-allowed py-2 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Connect 3D Delivery Tube' : uiText('Gắn ống dẫn khí vào bàn 3D')}
        </button>

        <p className="text-[10.5px] leading-snug text-slate-500">
          {mode === 'vessel'
            ? (isEn
                ? 'Example: React CaCO₃ + HCl in Vessel 1 to pipe real CO₂ into Ca(OH)₂ in Vessel 2 (cloudy → clears in excess).'
                : uiText('Gợi ý: Nối Bình 1 (CaCO₃ + HCl sinh CO₂) → Bình 2 (Ca(OH)₂) để quan sát sục khí đục nước vôi trong rồi tan khi dư!'))
            : (isEn
                ? 'Click the 3D valve wheel on the cylinder anytime to open/close gas sparging.'
                : uiText('Nhấp trực tiếp vào bánh xe van 3D trên bình nén hoặc nút bên dưới để đóng/mở dòng khí.'))}
        </p>
      </div>

      {/* Active Connected Gas Tubes */}
      {gasTubeIds.length > 0 && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Link2 className="h-3.5 w-3.5 text-cyan-600" />
              {isEn ? `Active Tubes (${gasTubeIds.length})` : uiText(`Ống đang kết nối (${gasTubeIds.length})`)}
            </span>
          </div>
          {gasTubeIds.map(id => {
            const tube = gasTubes[id];
            if (!tube) return null;
            const srcName = tube.sourceKind === 'vessel'
              ? (vessels[tube.sourceVesselId!]?.name ?? tube.sourceVesselId)
              : `${tube.cylinderGas} (${Math.round(tube.cylinderRemaining_ml ?? 0)} mL)`;
            const tgtName = vessels[tube.targetVesselId]?.name ?? tube.targetVesselId;
            return (
              <div
                key={id}
                className="rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 space-y-1.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {srcName} → {tgtName}
                    </div>
                    <div className="text-[10.5px] text-slate-500 font-mono">
                      {tube.activeGasFormula ? `${tube.activeGasFormula} · ` : ''}
                      {tube.delivered_ml.toFixed(1)} mL ({(tube.delivered_mol * 1000).toFixed(2)} mmol)
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleGasTubeValve(id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        tube.valveOpen
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {tube.valveOpen ? (isEn ? 'OPEN' : 'MỞ') : (isEn ? 'CLOSED' : 'KHÓA')}
                    </button>
                    <button
                      type="button"
                      onClick={() => disconnectGasTube(id)}
                      title={isEn ? 'Disconnect tube' : uiText('Tháo ống dẫn khí')}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {tube.sourceKind === 'cylinder' && (
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={2}
                      max={40}
                      step={2}
                      value={tube.flowRate_ml_s}
                      onChange={e => setGasTubeFlowRate(id, parseInt(e.target.value, 10))}
                      className="w-full accent-cyan-600 h-1"
                    />
                    <span className="font-mono text-[10px] font-semibold text-cyan-700 w-12 text-right">
                      {tube.flowRate_ml_s} mL/s
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
