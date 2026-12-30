import { gallerySaturation } from '../../science/gallerySaturation';
import { ProbeControls } from '../../components/GasProbeControls';
import { probeBlock } from '../../engine/gasProbe';
import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Film, FlaskConical, Maximize, Pause, Play, RotateCcw, Search, SkipForward, X } from 'lucide-react';
import { MovieButton } from './AutoMovie';
import { CompareButton } from './PhotoComparison';
import { ObservationPhotos } from './observationPhotos';
import { AutoExperiment, AUTO_EXPERIMENTS } from './AutoExperiment';
import { AutoExperimentCatalog } from './AutoExperimentMode';
import { AutoExperimentScene } from './AutoExperimentScene';
import { ResizableSidebar } from '../../components/ResizableSidebar';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { useAppStore } from '../../store/useAppStore';
import { getLessonDefinition } from '../../lesson/catalog';
import { CopperAmmoniaReadout } from '../../components/CopperAmmoniaReadout';
import { LandoltClockReadout } from '../../components/LandoltClockReadout';
import { ChemicalEquationCard, ChemicalFormula } from '../../components/ChemicalEquationView';

const PracticeGas = React.lazy(() => import('../observations/PracticeGas'));
const ObservationPlayer = React.lazy(() => import('../observations/ObservationPlayer'));

// Only the small readouts refresh. The catalog and canvas remain outside this clock.
function useReadout() {
  const [, update] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => { if (!document.hidden) update(n => n + 1); }, 150);
    return () => clearInterval(timer);
  }, []);
}
function MaterialCurve({ experiment: e }: { experiment: AutoExperiment }) {
  const m = e.material;
  if (!m) return null;
  const points = m.points;
  const last = points.at(-1);
  const top = Math.max(m.supplied, m.theoretical);
  const fmt = (v: number) => Number(v.toPrecision(3)).toString().replace('.', ',');
  const x = (time: number) => 42 + 210 * time / Math.max(last?.time ?? 0, .2);
  const y = (n: number) => 96 - 80 * n / top;
  return <section data-testid="material-curve" className="space-y-2 rounded-xl border border-slate-200 p-3 text-slate-700">
    <h3 className="font-semibold">Lượng chất trong bình · mmol</h3>
    {!last ? <p>Chờ chất theo dõi vào bình.</p> : <>
      <div className="text-[11px] font-semibold tabular-nums">
        <p className="text-amber-800">┄ {m.inputText}</p>
        <p className="text-teal-700">━ {m.outputText}</p>
      </div>
      <svg viewBox="0 0 264 119" className="w-full" role="img" aria-label={m.description}>
        {[0,.5,1].map(f => <g key={f}>
          <line x1={42} x2={252} y1={y(top*f)} y2={y(top*f)} stroke="#dbe5ee"/>
          <text x={36} y={y(top*f)+4} textAnchor="end" fontSize={10} fill="#475569">{fmt(top*f)}</text>
          <text x={x(last.time*f)} y={113} textAnchor={f === 1 ? 'end' : 'start'} fontSize={10} fill="#475569">{fmt(last.time*f)} s</text>
        </g>)}
        {(['remaining','formed'] as const).map(key => <g key={key} stroke={key === 'remaining' ? '#a45109' : '#087b76'}>
          <polyline points={points.map(p => x(p.time)+','+y(p[key])).join(' ')} fill="none" strokeWidth={2.3} strokeDasharray={key === 'remaining' ? '5 3' : undefined}/>
          <circle cx={x(last.time)} cy={y(last[key])} r={3} fill="white" strokeWidth={2}/>
        </g>)}
      </svg>
      <p className="text-[11px] leading-relaxed">Thời gian mô phỏng từ đầu bài. Đường nét đứt có thể tăng khi thêm mẫu. Chỉ tính lượng đã vào bình.</p>
    </>}
  </section>;
}

function NeutralizationCurve({ experiment: e }: { experiment: AutoExperiment }) {
  const points = e.trace.phCurve;
  const last = points.at(-1);
  if (!last) return null;
  const base = e.donors.at(-1)!;
  const x = (f: number) => 26 + 220 * f;
  const y = (ph: number) => 124 - 8 * ph;
  return <section data-testid="ph-curve" className="space-y-2 rounded-xl border border-slate-200 p-3 text-slate-700">
    <h3 className="font-semibold">pH theo thể tích <ChemicalFormula formula={base.row.formula} /> đã thêm</h3>
    <p className="text-[11px] tabular-nums">{last.volume_ml.toFixed(3)} mL · pH ước tính <strong>{last.ph.toFixed(2)}</strong> ở 25 °C</p>
    <svg viewBox="0 0 264 148" className="w-full" role="img" aria-label={'pH từ ' + points[0].ph.toFixed(2) + ' đến ' + last.ph.toFixed(2)}>
      {[0, 7, 14].map(p => <g key={p}>
        <line x1={26} x2={246} y1={y(p)} y2={y(p)} stroke={p === 7 ? '#94a3b8' : '#dbe5ee'} strokeDasharray={p === 7 ? '3 3' : undefined}/>
        <text x={20} y={y(p)+4} textAnchor="end" fill="#475569" fontSize="11">{p}</text>
      </g>)}
      {[0, .5, 1].map(f => <text key={f} x={x(f)} y={140} fontSize="11" textAnchor="middle" fill="#475569">{(f*base.solutionVolume_ml).toFixed(2)}</text>)}
      <polyline points={points.map(p => x(p.fraction) + ',' + y(p.ph)).join(' ')} fill="none" stroke="#087b89" strokeWidth={2.5}/>
      <circle cx={x(last.fraction)} cy={y(last.ph)} r={4} fill="#087b89"/>
    </svg>
    <p className="text-[11px] leading-relaxed">Đường nét đứt đánh dấu pH 7. Mỗi điểm tính từ lượng chất đã vào bình, giả thiết trộn đều và dung dịch lý tưởng.</p>
  </section>;
}
function IonComparison({ experiment: e }: { experiment: AutoExperiment }) {
  const pair = e.program.chemistry.ionPair;
  if (!e.assay) return null;
  const solid = e.program.chemistry.species.find(s=>s.phase==='s' && s.role==='product')!.formula;
  const { firstContact, firstDoseMass_g } = e.trace;
  const state = pair ? gallerySaturation(e.program, e.sample.contents, e.sample.volume_ml) : null;
  const ratio = (q: number, ksp: number) => (q / ksp).toPrecision(3);
  return <section className="space-y-2 rounded-xl border border-slate-200 p-3 leading-relaxed" data-testid="ion-comparison">
    <h3 className="font-semibold text-slate-900">Theo dõi <ChemicalFormula formula={solid} /></h3>
    {pair && <><p><ChemicalFormula formula={pair.cation} /> và <ChemicalFormula formula={pair.anion} /> tạo pha rắn theo tỉ lệ mol {pair.cationCount} ∶ {pair.anionCount}.</p>
    <p>Ion khán giả theo phương trình gồm <ChemicalFormula formula={pair.spectatorCation} /> và <ChemicalFormula formula={pair.spectatorAnion} />.</p></>}
    <dl className="space-y-1 rounded-lg bg-slate-50 p-2 text-[11px] tabular-nums">
      <div className="flex justify-between gap-2"><dt>Sau phần nhỏ giọt</dt><dd>{firstDoseMass_g === undefined ? '—' : (firstDoseMass_g * 1000).toPrecision(3) + ' mg'}</dd></div>
      <div className="flex justify-between gap-2"><dt>Khối lượng rắn hiện tại</dt><dd>{((e.sample.precipitateAmount_g ?? 0) * 1000).toPrecision(3)} mg</dd></div>
      {state && <>
        <div className="flex justify-between gap-2"><dt>K<sub>sp</sub> ở 25 °C</dt><dd>{state.ksp.toExponential(1)}</dd></div>
        <div className="flex justify-between gap-2"><dt>Q/K<sub>sp</sub> lúc tiếp xúc</dt><dd>{firstContact ? ratio(firstContact.q, firstContact.ksp) : '—'}</dd></div>
        <div className="flex justify-between gap-2"><dt>Q/K<sub>sp</sub> hiện tại</dt><dd>{!firstContact ? '—' : state.belowResolution ? 'Dưới độ phân giải' : ratio(state.q, state.ksp)}</dd></div>
        {state.ph !== null && <>
          <div className="flex justify-between gap-2"><dt>pH ước tính ở 25 °C</dt><dd>{state.ph.toFixed(2)}</dd></div>
          <div className="flex justify-between gap-2"><dt><ChemicalFormula formula={pair.cation} /> tự do</dt><dd>{state.belowResolution && firstContact ? '—' : state.cation_M.toExponential(2) + ' M'}</dd></div>
          <div className="flex justify-between gap-2"><dt><ChemicalFormula formula={pair.anion} /> tự do</dt><dd>{state.belowResolution && firstContact ? '—' : state.anion_M.toExponential(2) + ' M'}</dd></div>
        </>}
      </>}
    </dl>
    {state && state.ph !== null && <p className="text-[11px] text-slate-600">
      Q dùng nồng độ ion tự do sau khi tính thủy phân và cân bằng axit–bazơ. Bỏ qua phức với phối tử khác và trao đổi khí.
    </p>}
    {e.trace.drops.length > 0 && <table className="w-full text-right text-[11px] tabular-nums" data-testid="ion-drops">
      <caption className="mb-1 text-left font-medium">Từng giọt · thể tích đã thêm</caption>
      <thead className="text-slate-600"><tr><th className="text-left">Giọt</th><th>mL</th>
        {state && <th>Q/K<sub>sp</sub></th>}<th>Rắn (mg)</th></tr></thead>
      <tbody>{e.trace.drops.map((drop, i) => <tr key={drop.time} className="border-t border-slate-100">
        <th scope="row" className="text-left font-medium">{i + 1}</th>
        <td>{drop.volume_ml.toFixed(2)}</td>
        {state && <td className={(drop.ratio ?? 0) > 1 ? 'font-medium text-cyan-800' : ''}>{drop.ratio?.toPrecision(3)}</td>}
        <td>{drop.solid_g === undefined ? '…' : (drop.solid_g * 1000).toPrecision(3)}</td>
      </tr>)}</tbody>
    </table>}
    {e.trace.drops.length > 0 && <p className="text-[11px] text-slate-600">
      {state && 'Q tính ngay khi giọt chạm mẫu. '}Khối lượng rắn đo sau mỗi giọt 0,5 giây mô phỏng.
    </p>}
    <p className="text-[11px] text-slate-600">{!e.sample.volume_ml ? 'Chờ dung dịch vào bình.' : state
      ? 'Khi Q/Ksp lớn hơn 1, dung dịch quá bão hòa. Mô hình lý tưởng dùng nồng độ ở thể tích hiện tại và Ksp tham chiếu 25 °C, chỉ xét chiều tạo kết tủa.'
      : 'Dự đoán theo phương trình. Bài này chưa tính cân bằng độ tan từ Ksp.'}</p>
  </section>;
}

function Timeline({ experiment: e }: { experiment: AutoExperiment }) {
  useReadout();
  const lesson = getLessonDefinition(e.program.id);
  return <div className="space-y-5 p-4 text-xs" data-testid="auto-timeline">
    <section className="space-y-2 rounded-xl border border-cyan-200 bg-cyan-50/70 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">Phương trình phản ứng</p>
      {e.program.chemistry.warning_vi && <p className="rounded-lg bg-amber-50 p-2 text-amber-900">
        <strong>Chỉ mô phỏng. </strong>{e.program.chemistry.warning_vi}
      </p>}
      <ChemicalEquationCard
        equation={e.program.chemistry.equation}
        ionicEquation={e.program.chemistry.ionic}
        deltaH_kJ={e.program.chemistry.deltaH_kJ_per_mol}
        vessel={e.sample}
        language="vi"
        theme="light"
      />
      <p className="leading-relaxed text-slate-600">{e.conditionText}</p>
    </section>
    <section className="space-y-2 rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-700">
      <h3 className="font-semibold text-slate-900">Hiện tượng dự kiến</h3>
      <p>{e.program.explain.observation_vi}</p>
      <details>
        <summary className="cursor-pointer font-semibold text-cyan-800">Vì sao xảy ra?</summary>
        <p className="mt-2">{lesson?.explanation_vi || e.program.explain.why_vi}</p>
      </details>
    </section>
    {!!e.trace.indicatorSamples.length && <section data-testid="indicator-samples" className="rounded-xl border border-slate-200 p-3">
      <h3 className="mb-2 font-semibold">Màu chỉ thị theo pH</h3>
      {e.trace.indicatorSamples.map(row => <div key={row.label} className="flex items-center gap-2 border-t border-slate-100 py-1.5 text-[11px]">
        <span className="h-4 w-4 shrink-0 rounded-full border border-slate-300" style={{ backgroundColor: row.color }} />
        <span className="flex-1">{row.label} · {row.appearance}</span>
        <span className="tabular-nums">pH {row.ph.toFixed(2)}</span>
      </div>)}
      <p className="mt-1 text-[11px] text-slate-600">Màu minh họa cho lượng vết chỉ thị trong dung dịch đã trộn đều.</p>
    </section>}
    {e.recovery && <section data-testid="copper-recovery" className="space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
      <h3 className="font-semibold">Kết tinh CuSO₄·5H₂O</h3>
      <p>{e.sample.temperature_c.toFixed(1)} °C · {(100*e.recovery.saturation).toFixed(1)}% bão hòa</p>
      <p>{e.recovery.summary}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-1 tabular-nums">
        <dt>Nước bay hơi khi cô</dt><dd>{e.recovery.evaporated.toFixed(3)} g</dd>
        <dt>Nước trong dung dịch mẹ</dt><dd>{e.recovery.waterLeft.toFixed(3)} g</dd>
        <dt>Nước trong tinh thể</dt><dd>{(e.recovery.boundWater*1000).toFixed(1)} mg</dd>
      </dl>
      <p className="text-[11px]">Mô hình cân bằng ở 25–60 °C. Thời gian được rút ngắn. Biểu đồ bên dưới tính tổng CuSO₄ trong cả hai pha.</p>
    </section>}
    <MaterialCurve experiment={e} />
    <NeutralizationCurve experiment={e} />
    <IonComparison experiment={e} />
    <section data-testid="auto-trace" className="rounded-xl border border-cyan-100 bg-cyan-50/50 p-3">
      <h3 className="font-semibold text-cyan-900">Mốc quan sát · giây mô phỏng</h3>
      <ol className="mt-2 space-y-1.5 text-[11px]">
        {e.trace.events.map((event, i) => <li key={i} className="flex gap-2">
          <span className="shrink-0 font-mono text-cyan-800">{event.time.toFixed(2)} s</span>
          <span>{event.text}</span>
        </li>)}
      </ol>
      {!e.trace.events.length && <p>Chờ mẫu đầu tiên vào bình.</p>}
    </section>
    <section><h3 className="mb-3 font-semibold text-slate-800">Trình tự tự động</h3>
      <ol className="space-y-3">{e.steps.map((step, i) => <li key={i} aria-current={i === e.stepIndex ? 'step' : undefined}
        className={`flex items-start gap-2.5 ${i === e.stepIndex ? 'text-cyan-700' : i < e.stepIndex ? 'text-slate-500' : 'text-slate-400'}`}>
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${i === e.stepIndex ? 'bg-cyan-600 text-white' : 'bg-slate-100'}`}>
          {i < e.stepIndex || e.phase === 'complete' ? <Check size={12} /> : i + 1}</span><span className="min-w-0 break-words pt-0.5 leading-relaxed">{step}
          {e.procedure?.measurements[i] && <span data-testid="step-reading" className="mt-0.5 block text-[11px] font-normal tabular-nums text-slate-600">
            {e.procedure.measurements[i].time.toFixed(1)} s · {e.procedure.measurements[i].text}
          </span>}
        </span>
      </li>)}</ol>
    </section>
    <section className="grid grid-cols-2 gap-2 font-mono">
      {[['Thể tích', `${e.sample.volume_ml.toFixed(1)} mL`], ['Nhiệt độ', `${e.sample.temperature_c.toFixed(1)} °C`],
        [e.reactionReadout.label, e.reactionReadout.value], ['Thời gian', `${e.elapsed.toFixed(1)} s`]].map(([label, value]) =>
        <div key={label} className="rounded-lg border border-slate-200 p-2"><p className="font-sans text-[10px] text-slate-400">{label}</p><p className="mt-1 text-slate-800">{value}</p></div>)}
    </section>
    <CopperAmmoniaReadout vessel={e.sample} />
    <LandoltClockReadout vessel={e.sample} />
    <section><h3 className="mb-2 font-semibold">{e.program.id === 'cuso4_nh3' ? 'Lượng thành phần quy đổi' : 'Chất đã tiếp xúc bình nhận'}</h3>
      <div className="space-y-1.5">{e.sample.contents.filter(c => c.mass_g > 1e-8).map((c, i) => <p key={i} className="flex justify-between gap-2 text-[11px]">
        <span><ChemicalFormula formula={c.formula} /> <span className="text-slate-400">({c.phase})</span></span><span className="font-mono">{c.mass_g.toPrecision(3)} g · {(c.moles * 1000).toPrecision(3)} mmol</span></p>)}
        {!e.sample.mass_g && <p className="text-slate-400">Bình nhận đang rỗng.</p>}</div>
    </section>

    <p className="text-[10px] leading-relaxed text-slate-400">Mô phỏng với lượng chất hữu hạn; thời gian và chuyển động dùng để minh họa.</p>
  </div>;
}

function Playback({ experiment: e, photos, restart, next, playlist, setPlaylist }: {
  photos: ObservationPhotos;
  experiment: AutoExperiment; restart: () => void; next: () => void;
  playlist: boolean; setPlaylist: (value: boolean) => void;
}) {
  useReadout();
  return <div className="lab-auto-playback pointer-events-none relative z-10 shrink-0 bg-[#eef4fa] px-3 pb-3 pt-2 sm:px-5 sm:pb-4 border-t border-slate-200/80"
    data-auto-phase={e.phase} data-auto-program={e.id} data-auto-paused={String(e.paused)} data-auto-elapsed={e.elapsed.toFixed(3)} data-auto-donor={e.donorIndex}
    data-auto-clouds={[...e.clouds.clouds.values()].reduce((n, c) => n + c.system.particles.length, 0)}>
    <div className="mx-auto max-w-3xl space-y-2">
      {e.program.id === 'pbno32_ki' && <p className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-medium text-amber-950">
        Chỉ mô phỏng · Hợp chất Pb độc. Không thực hiện tại nhà.
      </p>}
      {e.acidDilution && <p className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-medium text-amber-950" data-testid="dilution-warning">
        Chỉ mô phỏng · Thêm từ từ axit vào H₂O và khuấy nhẹ. Không đổ H₂O vào axit đặc.
      </p>}
      <div tabIndex={0} aria-label="Thông báo thí nghiệm" className="lab-auto-caption pointer-events-auto max-h-[min(6rem,20dvh)] overflow-y-auto overscroll-contain break-words rounded-xl border border-slate-200/95 bg-white/95 p-3 text-slate-800 shadow-xs">
        <p className="text-[10px] font-bold uppercase tracking-widest text-sky-700">{e.paused ? 'Đã tạm dừng' : e.phase === 'complete' ? 'Hoàn tất' : `Bước ${e.stepIndex + 1} / ${e.steps.length}`} <span className="float-right font-mono text-slate-500">{e.elapsed.toFixed(1)} s</span></p>
        <p role={e.error ? 'alert' : undefined} aria-live="polite" className={`mt-1 text-xs leading-relaxed ${e.error ? 'text-rose-700 font-medium' : 'text-slate-800'}`} data-testid="auto-caption">{e.caption}</p>
      </div>
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/95 bg-white/95 p-2 text-slate-700 shadow-xs">
        <div className="flex items-center gap-1">
          <button data-tour="auto-pause" aria-label={e.paused ? 'Tiếp tục tự động' : 'Tạm dừng tự động'} className="rounded-lg bg-sky-600 p-2.5 text-white hover:bg-sky-700 shadow-xs cursor-pointer" onClick={() => { e.paused = !e.paused; }}>{e.paused ? <Play size={17} /> : <Pause size={17} />}</button>
          <button aria-label="Làm lại thí nghiệm" title="Dọn bàn và làm lại" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer" onClick={restart}><RotateCcw size={16} /></button>
          <button aria-label="Thí nghiệm tiếp theo" title="Dọn bàn và chạy bài kế tiếp" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer" onClick={next}><SkipForward size={17} /></button>
          <select aria-label="Tốc độ tự động" className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs font-medium text-slate-800" value={e.speed} onChange={event => { e.speed = Number(event.target.value); }}>
            {[0.5, 1, 2, 4].map(speed => <option key={speed} value={speed}>{speed}×</option>)}
          </select>
        </div>
        <CompareButton experiment={e} photos={photos}/>
        <MovieButton experiment={e} />
        <ProbeControls p={e.sample.gasProbe} paused={e.paused}
          blocked={probeBlock(e.sample, e.hasGasSupply || e.streamActive) || (!['react','observe','complete','settle','cool'].includes(e.phase) ? 'Đợi bàn chuẩn bị xong.' : '')}
          set={gasProbe=>{e.sample={...e.sample,gasProbe};}} />
        <label className="flex items-center gap-1.5 px-1 text-[10px] font-medium text-slate-600"><input type="checkbox" checked={playlist} onChange={event => setPlaylist(event.target.checked)} />Liên tục</label>
        {e.canStir && <label className="flex items-center gap-1 text-[10px] font-medium text-slate-600">Khuấy
          <select disabled={e.acidDilution} aria-label="Mức khuấy tự động" value={e.stirringIntensity} className="rounded border border-slate-200 bg-slate-50 p-1 text-slate-800" onChange={event => { e.stirringIntensity = Number(event.target.value); }}>
            <option value={0}>Tắt</option><option value={0.3}>Nhẹ</option><option value={0.65}>Vừa</option><option value={0.95}>Mạnh</option>
          </select>
        </label>}
        <div className="flex flex-wrap items-center gap-1">{(['wide', 'transfer', 'close', 'surface'] as const).map((view, i) => <button key={view}
          data-tour={view === 'close' ? 'auto-closeup' : undefined} aria-pressed={e.camera === view && e.automaticCamera}
          aria-label={['Góc toàn cảnh', 'Góc rót chất', 'Góc cận cảnh', 'Góc mặt dịch'][i]}
          className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold cursor-pointer ${e.camera === view && e.automaticCamera ? 'bg-sky-100 text-sky-800' : 'text-slate-600 hover:bg-slate-100'}`}
          onClick={() => { e.camera = view; e.automaticCamera = true; }}>{['Toàn cảnh', 'Rót chất', 'Cận cảnh', 'Mặt dịch'][i]}</button>)}
          <button aria-label="Tự xoay camera" title="Tự xoay camera" className={`rounded-lg p-1.5 cursor-pointer ${!e.automaticCamera ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`} onClick={() => { e.automaticCamera = !e.automaticCamera; }}><Camera size={15} /></button>
        </div>
      </div>
    </div>
  </div>;
}

export default function AutoLabWorkspace({ onExit }: { onExit: () => void }) {
  const [testing, setTesting] = useState(()=>new URLSearchParams(location.search).get('view')==='gas');
  const [observing, setObserving] = useState(()=>testing || new URLSearchParams(location.search).get('view')==='observations');
  const [run, setRun] = useState<{ experiment: AutoExperiment; photos: ObservationPhotos; key: number } | null>(null);
  const [error, setError] = useState(''), [playlist, setPlaylist] = useState(false);
  const leftOpen = useAppStore(s => s.leftSidebarOpen), rightOpen = useAppStore(s => s.rightSidebarOpen);
  const root = useRef<HTMLDivElement>(null), serial = useRef(0);
  const e = run?.experiment;
  useEffect(() => {
    const { isSimulationPaused: paused, leftSidebarOpen, rightSidebarOpen } = useAppStore.getState();
    useAppStore.getState().setSimulationPaused(true);
    // The automatic bench is a full-width stage. Panels stay closed until the
    // compact corner launcher is used, so they never cover the reaction view.
    useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false });
    const narrow = window.matchMedia('(max-width: 1023px)');
    const resize = () => {
      if (narrow.matches && !document.querySelector('dialog[open][data-textbook]'))
        useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false });
    };
    narrow.addEventListener('change', resize);
    return () => {
      narrow.removeEventListener('change', resize);
      useAppStore.setState({ leftSidebarOpen, rightSidebarOpen });
      useAppStore.getState().setSimulationPaused(paused);
    };
  }, []);
  const start = (id: string) => {
    try {
      const experiment = new AutoExperiment(id);
      if (e) { experiment.speed = e.speed; if (id === e.id) experiment.stirringIntensity = e.stirringIntensity; }
      const url = new URL(location.href);
      url.searchParams.set('reaction', id);
      url.searchParams.delete('view');
      history.replaceState(history.state, '', url);
      setObserving(false);
      setRun({ experiment, photos: new ObservationPhotos(), key: ++serial.current }); setError('');
      useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false });
    } catch (error) { setError(error instanceof Error ? error.message : 'Không thể mở thí nghiệm.'); }
  };
  const linked = useRef(false);
  useEffect(() => {
    if (linked.current) return;
    linked.current = true;
    const id = new URLSearchParams(location.search).get('reaction');
    if (!id) return;
    if (AUTO_EXPERIMENTS.some(item => item.id === id)) start(id);
    else {
      setError('Không tìm thấy thí nghiệm này. Hãy chọn lại trong danh mục.');
      useAppStore.setState({ leftSidebarOpen: true });
    }
  }, []);
  const next = () => start(AUTO_EXPERIMENTS[(AUTO_EXPERIMENTS.findIndex(item => item.id === e?.id) + 1) % AUTO_EXPERIMENTS.length].id);
  useEffect(() => {
    if (observing || !playlist || !e) return;
    const timer = window.setInterval(() => { if (!document.hidden && !e.paused && e.phase === 'complete' && e.phaseTime > 3) next(); }, 300);
    return () => clearInterval(timer);
  }, [observing, playlist, e]);
  const toggleLeft = () => useAppStore.setState({ leftSidebarOpen: !leftOpen, ...(window.innerWidth < 1024 ? { rightSidebarOpen: false } : {}) });
  const toggleRight = () => useAppStore.setState({ rightSidebarOpen: !rightOpen, ...(window.innerWidth < 1024 ? { leftSidebarOpen: false } : {}) });
  const observe = () => {
    setTesting(false);
    useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false });
    setObserving(true);
  };
  const practice = () => { observe(); setTesting(true); };
  if (observing) return <div id="automatic-lab" role="tabpanel" className="flex min-h-0 min-w-0 flex-1">
    <ErrorBoundary fallbackTitle="Không thể mở cảnh quan sát" onReset={() => setObserving(false)}>
      <React.Suspense fallback={<p className="p-4 text-sm">Đang mở cảnh 3D…</p>}>
        {testing ? <PracticeGas close={()=>{setTesting(false);setObserving(false)}}/> :
        <ObservationPlayer close={() => setObserving(false)} start={start} />}
      </React.Suspense>
    </ErrorBoundary>
    {error && <button className="absolute top-14 left-5 z-20 bg-white p-3 text-rose-800" onClick={() => setError('')}>{error} ×</button>}
  </div>;
  return <div ref={root} className="relative flex min-h-0 flex-1 overflow-hidden" role="tabpanel" id="automatic-lab" aria-label="Bàn thí nghiệm tự động"
    onKeyDown={event => {
      if (event.key === 'Escape' && document.fullscreenElement === root.current) {
        event.preventDefault(); void document.exitFullscreen().catch(() => {});
      }
      if (event.code === 'Space' && e && !(event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, [role="separator"]'))) {
        event.preventDefault(); e.paused = !e.paused;
      }
    }}>
    {(leftOpen || rightOpen) && <button className="lab-sidebar-backdrop" aria-label="Đóng các bảng tự động" onClick={() => useAppStore.setState({ leftSidebarOpen: false, rightSidebarOpen: false })} />}
    {leftOpen && <ResizableSidebar side="left" className="border-r border-slate-200 bg-white">
      <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="flex items-center gap-2 text-xs font-bold"><Film size={15} className="text-cyan-600" />Danh mục tự động</h2><button aria-label="Đóng danh mục tự động" onClick={toggleLeft} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button></header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
        <button onClick={observe} className="mb-3 w-full cursor-pointer rounded-lg bg-cyan-50 p-3 font-semibold text-cyan-900 hover:bg-cyan-100">Quan sát phản ứng · Tua chậm 3D</button>
        <button onClick={practice} className="mb-3 w-full cursor-pointer rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-900">Thử khí</button>
        <AutoExperimentCatalog onStart={start} activeId={e?.id} />
      </div>
    </ResizableSidebar>}
    <main tabIndex={0} className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-[#eef4fa] outline-none" aria-label="Sân khấu phản ứng tự động">
      {error && <p role="alert" className="absolute inset-x-12 top-20 z-20 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800 shadow-sm">{error}</p>}
      {e && run ? <>
        <header className="lab-auto-header pointer-events-none shrink-0 pl-4 pr-36 pb-2.5 pt-3 border-b border-slate-200/80 bg-white/90 text-slate-900">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-sky-700">ChemDex · Auto Lab</p>
          <h2 className="mt-0.5 truncate text-sm font-bold text-slate-900">{AUTO_EXPERIMENTS.find(item => item.id === e.id)?.title}</h2>
          <p className="mt-0.5 break-words text-[11px] text-slate-600">{e.program.chemistry.equation.replace('->','→')}</p>
        </header>
        <div className="relative min-h-0 flex-1" data-testid="auto-experiment-scene"><ErrorBoundary fallbackTitle="Không thể vẽ bàn tự động" onReset={() => start(e.id)}><AutoExperimentScene experiment={e} runKey={run.key} photos={run.photos} /></ErrorBoundary></div>
        <Playback key={run.key} experiment={e} photos={run.photos} restart={() => start(e.id)} next={next} playlist={playlist} setPlaylist={setPlaylist} />
      </> : <div className="absolute inset-0 flex items-center justify-center p-12 text-center text-slate-800">
        <div className="max-w-sm rounded-3xl border border-slate-200/90 bg-white/95 p-8 shadow-[0_14px_40px_rgba(15,23,42,0.08)]">
          <span className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-sky-200 bg-sky-50 text-sky-600"><FlaskConical size={38} strokeWidth={1.3} /></span>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-700">Bàn tự động đã sẵn sàng</p>
          <h2 className="text-xl font-bold text-slate-900">Bạn muốn làm gì?</h2>
          <p className="mt-3 text-xs leading-6 text-slate-500">Thử với mẫu khí, tua từng giai đoạn hoặc chạy một thí nghiệm trọn vẹn.</p>
          {!leftOpen && <button onClick={practice} className="mt-4 mr-2 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100">Thử khí</button>}
          {!leftOpen && <button onClick={observe} className="mt-4 mr-2 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-50 px-4 py-2.5 text-xs font-semibold text-cyan-900 hover:bg-cyan-100"><Film size={14}/>Quan sát 3D</button>}
          {!leftOpen && <button onClick={toggleLeft} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer"><Search size={14} />Chọn phản ứng</button>}
        </div>
      </div>}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-xl border border-slate-200/95 bg-white/95 p-1 text-slate-600 shadow-sm backdrop-blur-md">
        <button data-tour="auto-catalog-toggle" aria-expanded={leftOpen} aria-controls="lab-left-panel" aria-label={leftOpen ? 'Ẩn danh mục tự động' : 'Hiện danh mục tự động'} title={leftOpen ? 'Ẩn kho phản ứng' : 'Mở kho phản ứng'} onClick={toggleLeft} className={`rounded-lg p-2 hover:bg-slate-100 cursor-pointer ${leftOpen ? 'bg-sky-100 text-sky-700' : ''}`}>
          {leftOpen ? <ChevronLeft size={16} /> : <Search size={16} />}
        </button>
        <button data-tour="auto-timeline-toggle" aria-expanded={rightOpen} aria-controls="lab-right-panel" aria-label={rightOpen ? 'Ẩn trình tự tự động' : 'Hiện trình tự tự động'} title={rightOpen ? 'Ẩn trình tự & quan sát' : 'Mở trình tự & quan sát'} onClick={toggleRight} className={`rounded-lg p-2 hover:bg-slate-100 cursor-pointer ${rightOpen ? 'bg-sky-100 text-sky-700' : ''}`}>
          {rightOpen ? <ChevronRight size={16} /> : <Film size={16} />}
        </button>
        <button aria-label="Toàn màn hình bàn tự động" title="Toàn màn hình" className="rounded-lg p-2 hover:bg-slate-100 cursor-pointer" onClick={() => {
          if (document.fullscreenElement === root.current) void document.exitFullscreen().catch(() => {});
          else void root.current?.requestFullscreen?.().catch(() => {});
        }}><Maximize size={15} /></button>
      </div>
    </main>
    {rightOpen && <ResizableSidebar side="right" className="border-l border-slate-200 bg-white">
      <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="text-xs font-bold">Trình tự & quan sát</h2><button aria-label="Đóng trình tự tự động" className="rounded p-1 text-slate-400 hover:bg-slate-100" onClick={toggleRight}><X size={14} /></button></header>
      <div className="min-h-0 flex-1 overflow-y-auto">{e ? <Timeline experiment={e} /> : <p className="p-4 text-xs leading-relaxed text-slate-400">Chọn phản ứng để xem từng thao tác, lượng chất và hiện tượng.</p>}</div>
      <button onClick={onExit} className="border-t border-slate-100 p-3 text-xs text-slate-500 hover:bg-slate-50">Về bàn thao tác</button>
    </ResizableSidebar>}
  </div>;
}
