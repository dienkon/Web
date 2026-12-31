import { KnttCatalog } from '../../components/KnttCatalog';
import { autoExperimentsByPage } from '../../data/knttAuto';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, X, Maximize, RotateCcw, SkipForward, Search, Film, Camera, Check, ChevronRight } from 'lucide-react';
import { MovieButton } from './AutoMovie';
import { AutoExperiment, AUTO_EXPERIMENTS } from './AutoExperiment';
import { AutoExperimentScene } from './AutoExperimentScene';
import { useAppStore } from '../../store/useAppStore';
import { getLessonDefinition } from '../../lesson/catalog';
import { setTheaterActive } from '../../render/theaterActivity';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { useLabTour } from '../../store/useLabTour';
import { LAB_TOUR_STEPS } from '../../data/labTour';

const aliases: Record<string, string> = {
  fe_cl2_burn: 'day sat khi clo iron chlorine',
  cuso4_hydration: 'bot cuso4 khan nuoc dong sunfat',
};
function searchable(value: string) {
  return value.replace(/[₀-₉]/g, c => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

const recommended = ['fe_cl2_burn', 'cuso4_hydration', 'flame_sr', 'ion_cocl2_na2c2o4', 'cu_hno3_conc', 'nh3_hcl', 'h2o2_mno2', 'cuso4_naoh', 'pbno32_ki', 'golden_rain', 'fe_cuso4', 'mg_o2_burn', 'thiosulfate_acid_clock'];
const priority = (id:string) => recommended.includes(id) ? recommended.indexOf(id) : recommended.length;
const ranked = [...AUTO_EXPERIMENTS].sort((a,b) => priority(a.id) - priority(b.id));
const schoolRuns = autoExperimentsByPage.map(ref => {
  const run = AUTO_EXPERIMENTS.find(item=>item.id === ref.id)!;
  return { ...ref, title:run.title, equation:run.program.chemistry.equation.replace('->','→'), keywords:run.program.explain.observation_vi };
});
export function AutoExperimentCatalog({ onStart, activeId }: { onStart: (id: string, button?: HTMLButtonElement) => void; activeId?: string }) {

  const [query, setQuery] = useState(''), [category, setCategory] = useState('all');
  const tourStep = useLabTour(state => state.active ? LAB_TOUR_STEPS[state.index].id : null);
  useEffect(() => {
    if (tourStep === 'auto-search') { setQuery(''); setCategory('all'); }
    if (tourStep === 'auto-reaction') { setQuery('CuSO4'); setCategory('all'); }
  }, [tourStep]);
  const start = onStart;
  const [limit, setLimit] = useState(24);
  useEffect(() => setLimit(24), [category, query]);
  const matches = React.useMemo(() => ranked.filter(e => (category === 'all' || e.category === category)
    && searchable(query).trim().split(/\s+/).every(term =>
      searchable(`${e.title} ${aliases[e.id] ?? ''} ${e.program.chemistry.equation} ${e.program.explain.observation_vi}`).includes(term))), [query, category]);
  return <section aria-label="Thí nghiệm tự động" className="space-y-3">
    <h3 className="flex items-center gap-2 font-bold text-slate-900"><Film size={16} className="text-cyan-700"/>Thí nghiệm tự động</h3>
    <KnttCatalog entries={schoolRuns} onChoose={(row,button) => onStart(row.id,button)} />
    <label className="flex items-center gap-2 rounded-lg border bg-white p-2"><Search size={14} /><input data-tour="auto-search" aria-label="Tìm thí nghiệm tự động" className="min-w-0 flex-1 outline-none" placeholder="Tên, công thức, hiện tượng…" value={query} onChange={e => setQuery(e.target.value)} /></label>
    <select aria-label="Nhóm thí nghiệm tự động" className="w-full rounded-lg border bg-white p-2" value={category} onChange={e => setCategory(e.target.value)}>
      <option value="all">Tất cả {AUTO_EXPERIMENTS.length} thí nghiệm của hệ thống</option>
      {[...new Set(AUTO_EXPERIMENTS.map(e => e.category))].map(c => <option key={c}>{c}</option>)}
    </select>
    <p className="text-[10px] text-slate-500">{matches.length} thí nghiệm · chọn một bài để bắt đầu</p>
    <div className="space-y-2">{matches.slice(0,limit).map(e => <button key={e.id} data-tour-reaction={e.id} onClick={event => start(e.id, event.currentTarget)} aria-pressed={activeId === e.id}
      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left hover:border-cyan-500 hover:bg-cyan-50 ${activeId === e.id ? 'border-cyan-500 bg-cyan-50' : 'border-slate-200 bg-white'}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-cyan-800"><Play size={14} /></span>
      <span className="min-w-0 flex-1"><strong className="block break-words">{e.title}</strong><span className="mt-1 block text-[10px] text-slate-500">{e.category} · {e.program.visual.after.precipitate?.substance ?? (e.program.chemistry.conditions?.catalyst ? `Xúc tác ${e.program.chemistry.conditions.catalyst}` : e.program.chemistry.conditions?.activation === 'ignition' ? 'Có mồi cháy ảo' : 'Tự thiết lập điều kiện')}</span></span>
      <ChevronRight size={14} className="shrink-0 text-slate-400" />
    </button>)}
    {matches.length > limit && <button className="w-full rounded-lg bg-cyan-50 p-2 text-cyan-800" onClick={() => setLimit(n => n + 24)}>Xem thêm · còn {matches.length - limit}</button>}
    {!matches.length && <p className="p-3 text-slate-500">Không có thí nghiệm phù hợp.</p>}</div>
  </section>;
}

export function AutoExperimentMode() {
  const [experiment, setExperiment] = useState<AutoExperiment | null>(null), [error, setError] = useState('');
  const opener = useRef<HTMLButtonElement | null>(null), ownsFullscreen = useRef(false);
  return <>
    {error && <p role="alert" className="p-3 text-red-800">{error}</p>}
    <AutoExperimentCatalog onStart={(id, button) => {
      try {
        setExperiment(new AutoExperiment(id)); setError(''); opener.current = button ?? null;
        ownsFullscreen.current = !document.fullscreenElement;
        if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
      } catch (e) { setError(e instanceof Error ? e.message : 'Không thể mở thí nghiệm.'); }
    }} />
    {experiment && createPortal(<Theater key={experiment.id} initial={experiment} ownsFullscreen={ownsFullscreen.current} returnFocus={opener.current} onClose={() => {
      setExperiment(null);
    }} />, document.body)}
  </>;
}

function Theater({ initial, ownsFullscreen, returnFocus, onClose }: { initial: AutoExperiment; ownsFullscreen: boolean; returnFocus: HTMLButtonElement | null; onClose: () => void }) {
  const [e, setExperiment] = useState(initial), [, refresh] = useState(0), [playlist, setPlaylist] = useState(false);
  const sceneEpoch = useRef(0);
  const root = useRef<HTMLDivElement>(null), [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  const fullscreenOwned = useRef(ownsFullscreen);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const paused = useAppStore.getState().isSimulationPaused;
    useAppStore.getState().setSimulationPaused(true);
    setTheaterActive(true);
    const appRoot = document.getElementById('root'), previouslyInert = appRoot?.inert ?? false;
    if (appRoot) appRoot.inert = true;
    root.current?.focus();
    const listener = () => {
      const active = !!document.fullscreenElement; setFullscreen(active);
      if (!active && fullscreenOwned.current) closeRef.current();
    };
    document.addEventListener('fullscreenchange', listener);
    const originalOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => {
      useAppStore.getState().setSimulationPaused(paused);
      setTheaterActive(false);
      if (appRoot) appRoot.inert = previouslyInert;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('fullscreenchange', listener);
      if (fullscreenOwned.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);
  useEffect(() => { const timer = setInterval(() => refresh(n => n + 1), 120); return () => clearInterval(timer); }, []);
  const change = (id: string) => { try { const next = new AutoExperiment(id); next.speed = e.speed; if (id === e.id) next.stirringIntensity = e.stirringIntensity; sceneEpoch.current++; setExperiment(next); }
    catch (error) { e.error = error instanceof Error ? error.message : 'Không thể mở bài.'; e.phase = 'error'; } };
  useEffect(() => {
    if (!playlist) return;
    const timer = setInterval(() => { if (!e.paused && e.phase === 'complete' && e.phaseTime > 3) {
      const index = AUTO_EXPERIMENTS.findIndex(p => p.id === e.id);
      change(AUTO_EXPERIMENTS[(index + 1) % AUTO_EXPERIMENTS.length].id);
    } }, 300);
    return () => clearInterval(timer);
  }, [playlist, e]);
  const entry = AUTO_EXPERIMENTS.find(p => p.id === e.id)!;
  const lesson = getLessonDefinition(e.program.id);
  return <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Rạp thí nghiệm tự động" data-auto-phase={e.phase} data-auto-program={e.id} data-auto-elapsed={e.elapsed.toFixed(3)} data-auto-clouds={[...e.clouds.clouds.values()].reduce((n, c) => n + c.system.particles.length, 0)} className="fixed inset-0 z-[200] bg-[#eef4fa] font-sans text-slate-900 outline-none"
    onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.code === 'Space' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLButtonElement)) { event.preventDefault(); e.paused = !e.paused; refresh(n => n + 1); } }}>
    <div className="absolute inset-0" data-testid="auto-experiment-scene"><ErrorBoundary fallbackTitle="Không thể vẽ sân khấu 3D" onReset={() => change(e.id)}>
      <React.Suspense fallback={null}><AutoExperimentScene experiment={e} runKey={sceneEpoch.current} /></React.Suspense>
    </ErrorBoundary></div>
    <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 md:p-6">
      <div className="min-w-0 rounded-2xl border border-slate-200/90 bg-white/88 px-4 py-2.5 shadow-sm backdrop-blur-md">
        <p className="mb-0.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-700"><Film size={13} /> ChemDex · Auto Lab</p>
        <h2 className="max-w-3xl truncate text-base font-bold text-slate-900 md:text-xl">{entry.title}</h2>
        <p className="mt-0.5 max-w-[72vw] break-words font-mono text-[10px] text-slate-600 md:text-xs">{e.program.chemistry.equation}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <MovieButton experiment={e} />
        <button aria-label="Toàn màn hình" title="Toàn màn hình" className="rounded-full border border-slate-200 bg-white/92 p-2 text-slate-700 shadow-sm hover:bg-slate-100 cursor-pointer" onClick={() => { if (document.fullscreenElement) return; fullscreenOwned.current = true; void document.documentElement.requestFullscreen?.().catch(() => {}); }}><Maximize size={18} /></button>
        <button aria-label="Thoát thí nghiệm tự động" className="rounded-full border border-slate-200 bg-white/92 p-2 text-slate-700 shadow-sm hover:bg-rose-50 hover:text-rose-700 cursor-pointer" onClick={onClose}><X size={18} /></button>
      </div>
    </header>
    <aside className="absolute left-4 top-28 hidden w-56 rounded-2xl border border-slate-200/90 bg-white/92 p-4 shadow-md backdrop-blur-md lg:block" aria-label="Trình tự thí nghiệm">
      <h3 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Trình tự tự động</h3>
      <ol className="max-h-[40vh] space-y-3 overflow-auto text-xs">{e.steps.map((step, i) => <li key={i} className={`flex gap-2 ${i === e.stepIndex ? 'font-semibold text-sky-700' : i < e.stepIndex ? 'text-slate-500' : 'text-slate-400'}`}>
        <span className="shrink-0">{i < e.stepIndex ? <Check size={14} className="text-emerald-600" /> : String(i + 1).padStart(2, '0')}</span>{step}</li>)}</ol>
      <p className="mt-4 border-t border-slate-200/80 pt-3 text-[10px] leading-relaxed text-slate-500">Mẫu ảo có lượng chất hữu hạn. Thời gian và chuyển động minh họa; không phải quy trình thực hành.</p>
    </aside>
    <aside className="absolute right-4 top-28 rounded-2xl border border-slate-200/90 bg-white/92 p-3 text-xs shadow-md backdrop-blur-md" aria-label="Thông số mẫu tự động">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Bình phản ứng</p>
      <p className="mt-1.5 font-mono font-semibold text-slate-900">{e.sample.volume_ml.toFixed(1)} mL · {e.sample.temperature_c.toFixed(1)} °C</p>
      <p className="mt-1 font-mono text-slate-600">{e.reactionReadout.label}: {e.reactionReadout.value} · {e.elapsed.toFixed(1)} s</p>
      <p className="mt-1.5 text-[10px] text-slate-500">{e.phase === 'dose' ? 'Đang thêm chất' : e.paused ? 'Đã tạm dừng' : 'Đồng hồ mô phỏng'}</p>
      <details className="mt-2 max-w-56 border-t border-slate-200/80 pt-2"><summary className="cursor-pointer text-[10px] font-semibold text-sky-700">Thành phần mẫu</summary>
        <div className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[10px] text-slate-700">{e.sample.contents.filter(c => c.mass_g > 1e-8).map((c, i) => <p key={i} className="flex justify-between gap-4"><span>{c.formula} ({c.phase})</span><span className="font-mono">{c.mass_g.toPrecision(3)} g</span></p>)}</div>
      </details>
    </aside>
    <footer className="absolute inset-x-0 bottom-0 mx-auto max-w-4xl space-y-2.5 px-4 pb-5 pt-10 md:pb-6">
      <div aria-live="polite" aria-atomic="true" className="rounded-2xl border border-slate-200/95 bg-white/95 p-4 shadow-md backdrop-blur-xl">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-sky-700">{e.phase === 'complete' ? 'Hoàn tất' : `Bước ${e.stepIndex + 1} / ${e.steps.length}`}</p>
        <p className="text-sm leading-relaxed text-slate-900 md:text-base" data-testid="auto-caption">{e.caption}</p>
        {e.phase === 'complete' && <p className="mt-2 text-xs leading-relaxed text-slate-600">{lesson?.explanation_vi ?? e.program.explain.why_vi}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/95 bg-white/95 p-2 shadow-md backdrop-blur-xl text-slate-700">
        <div className="flex items-center gap-1">
          <button aria-label={e.paused ? 'Tiếp tục tự động' : 'Tạm dừng tự động'} className="rounded-xl bg-sky-600 p-3 text-white hover:bg-sky-700 shadow-xs cursor-pointer" onClick={() => { e.paused = !e.paused; refresh(n => n + 1); }}>{e.paused ? <Play size={18} /> : <Pause size={18} />}</button>
          <button aria-label="Làm lại thí nghiệm" className="rounded-xl p-3 text-slate-600 hover:bg-slate-100 cursor-pointer" onClick={() => change(e.id)}><RotateCcw size={17} /></button>
          <button aria-label="Thí nghiệm tiếp theo" className="rounded-xl p-3 text-slate-600 hover:bg-slate-100 cursor-pointer" onClick={() => change(AUTO_EXPERIMENTS[(AUTO_EXPERIMENTS.findIndex(p => p.id === e.id) + 1) % AUTO_EXPERIMENTS.length].id)}><SkipForward size={18} /></button>
          <select aria-label="Tốc độ tự động" className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-medium text-slate-800" value={e.speed} onChange={event => { e.speed = Number(event.target.value); refresh(n => n + 1); }}><option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select>
        </div>
        <div className="flex items-center gap-1">{(['wide', 'transfer', 'close', 'surface'] as const).map((view, i) => <button key={view} aria-label={['Góc toàn cảnh', 'Góc rót chất', 'Góc cận cảnh', 'Góc mặt dịch'][i]}
          className={`rounded-lg px-2 py-2 text-[10px] font-semibold cursor-pointer ${e.camera === view ? 'bg-sky-100 text-sky-800' : 'text-slate-600 hover:bg-slate-100'}`}
          onClick={() => { e.camera = view; e.automaticCamera = true; refresh(n => n + 1); }}>{['Toàn cảnh', 'Rót chất', 'Cận cảnh', 'Mặt dịch'][i]}</button>)}
          <button aria-label="Tự xoay camera" title="Tự xoay camera" className={`rounded-lg p-2 cursor-pointer ${!e.automaticCamera ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`} onClick={() => { e.automaticCamera = !e.automaticCamera; refresh(n => n + 1); }}><Camera size={16} /></button></div>
        <label className="flex items-center gap-2 px-2 text-[10px] font-medium text-slate-600"><input type="checkbox" checked={playlist} onChange={event => setPlaylist(event.target.checked)} />Liên tục</label>
      </div>
      {!fullscreen && <p className="text-center text-[10px] text-slate-500">Đang xem toàn khung · nút ⛶ mở toàn màn hình trình duyệt</p>}
    </footer>
  </div>;
}
