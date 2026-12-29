import { resolveCatalogAuto } from '../../../shared/chemistry/auto-links.mjs';
import React, { useEffect, useMemo, useState } from 'react';
import { createCatalogIndex, searchReactions, analyzeChain, findChain,
  type CatalogIndex, type ChainResult, type ReactionEntry } from '../../../shared/chemistry/reaction-catalog.mjs';
import { loadSharedReactionCatalog } from '../../../shared/chemistry/catalog-loader.mjs';
import { ReactionPreview } from './ReactionPreview';
import { reactionGuide } from '../../../shared/chemistry/reaction-guide.mjs';
import { ChemicalEquationCard, ChemicalFormula } from './ChemicalEquationView';
import { useAppStore } from '../store/useAppStore';
import { catalogStock, findChemical } from '../data/chemicals';

const savedKey = 'chemdex.lab.saved-reactions.v1';
const filters = ['Tất cả','Dung dịch','Thoát khí','Tạo chất rắn','Cần đun','Có bàn tự động','Theo quy tắc','★ Đã lưu'] as const;
const aqueous = (e: ReactionEntry) => e.reactants.some(r => r.phase === 'aq');
const heated = (e: ReactionEntry) => e.conditions.activation === 'heating' || ['thermal','combustion'].includes(e.family);

const PAGE_SIZE = 40;
const ReactionChainExamples = React.lazy(() => import('./ReactionChainExamples'));
export default function ReactionCatalogPanel() {
  const [attempt, retry] = useState(0);
  const results = React.useRef<HTMLDivElement>(null);
  const previous = React.useRef<{id:string; top:number} | null>(null);
  const back = React.useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState<CatalogIndex | null>(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'catalog' | 'chain'>('catalog');
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('all');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ReactionEntry | null>(null);
  const [chainInput, setChainInput] = useState('CaCO3 -> CaO -> Ca(OH)2 -> CaCl2 -> CaCO3');
  const [start, setStart] = useState('Cu');
  const [end, setEnd] = useState('Cu(OH)2');
  const [minSteps, setMinSteps] = useState(3);
  const [chain, setChain] = useState<ChainResult | null>(null);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [launchFeedback, setLaunchFeedback] = useState('');

  const [filter,setFilter] = useState<typeof filters[number]>('Tất cả');
  const [saved,setSaved] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(savedKey) || '[]')); }
    catch { return new Set(); }
  });
  function toggleSave(id:string) {
    const next = new Set(saved);
    if(next.has(id)) next.delete(id); else next.add(id);
    setSaved(next);
    if(filter === '★ Đã lưu') setPage(0);
    try { localStorage.setItem(savedKey,JSON.stringify([...next])); }
    catch { setLaunchFeedback('Trình duyệt chỉ cho phép lưu trong phiên này.'); }
  }
  const linked = selected && resolveCatalogAuto(selected);
  const filtered = useMemo(() => {
    if(!index || filter === 'Tất cả') return index;
    const entries = index.catalog.entries.filter(e => {
      switch(filter) {
        case 'Có bàn tự động': return !!resolveCatalogAuto(e);
        case 'Theo quy tắc': return e.evidence.type === 'family-rule';
        case 'Dung dịch': return aqueous(e);
        case 'Thoát khí': return e.effects.gases.length > 0;
        case 'Tạo chất rắn': return e.effects.solids.length > 0;
        case 'Cần đun': return heated(e);
        case '★ Đã lưu': return saved.has(e.id);
      }
    });
    return {...index,catalog:{...index.catalog,entries}};
  },[index,filter,saved]);
  const [busy,setBusy] = useState(false);
  const handleTryOn3DBench = async (entry: ReactionEntry, withRod = false) => {
    if (busy) return;
    setBusy(true);
    setLaunchFeedback('Đang chuẩn bị cốc mẫu…');
    try {
      await prepareSample(entry,withRod);
    } catch {
      setLaunchFeedback('Chưa chuẩn bị đủ mẫu. Kiểm tra cốc và lượng chất đã thêm trên bàn.');
    } finally { setBusy(false); }
  };
  async function prepareSample(entry:ReactionEntry,withRod:boolean) {
    const store = useAppStore.getState();
    const missing = entry.reactants.find(r=>!catalogStock(r.formula,r.phase));
    const catalyst = entry.conditions.catalyst;
    if (missing || (catalyst && !catalogStock(catalyst))) {
      setLaunchFeedback(`Bàn 3D chưa có ${missing ? missing.formula+' ('+missing.phase+')' : catalyst} đúng dạng. Bạn vẫn có thể xem diễn biến bên dưới.`);
      return;
    }
    const beforeIds = new Set(store.vesselIds);
    store.addVessel('beaker', `Cốc ${entry.reactants.map(r => r.formula).join(' + ')}`);
    const afterIds = useAppStore.getState().vesselIds;
    const vesselId = afterIds.find(id => !beforeIds.has(id));
    if (!vesselId) {
      setLaunchFeedback('Bàn thí nghiệm đã đầy; hãy dọn bớt bình rồi thử lại.');
      return;
    }
    const needsHeat = heated(entry);
    const hasAqueous = aqueous(entry);
    const add = async (formula:string,amount:number,catalogPhase?:'s'|'l'|'g'|'aq') => {
      let accepted = false;
      await useAppStore.getState().mixSubstances(vesselId,formula,amount,()=>{accepted=true}, {revealInspector:false,catalogPhase});
      if(!accepted) throw new Error('Dose rejected');
    };
    useAppStore.setState({isSimulationPaused:false});
    if (hasAqueous) {
      await add('H2O', 30);
    }
    const parts = entry.reactants.reduce((sum,r)=>sum+(['l','aq'].includes(r.phase)?r.coefficient:0),0);
    const unit = Math.min(15,50/Math.max(1,parts));
    for (const r of entry.reactants) {
      if (r.formula === 'H2O' && hasAqueous) continue;
      const amount = r.phase === 's' ? Math.max(0.5, r.coefficient * 0.8) : r.coefficient * unit;
      await add(r.formula, amount, r.phase);
    }
    if (entry.conditions?.catalyst) {
      const cat = findChemical(entry.conditions.catalyst);
      await add(cat.formula || entry.conditions.catalyst, 0.5);
    }
    if(withRod) {
      useAppStore.getState().setActiveTool('stirring_rod');
      if(useAppStore.getState().activeTool !== 'stirring_rod') {
        setLaunchFeedback('Đã có cốc mẫu. Hãy dọn chỗ hoặc rửa xong đũa rồi mở Dụng cụ.');
        return;
      }
    }
    useAppStore.getState().focusVessel(vesselId);
    useAppStore.setState({ selectedVesselId: vesselId, leftSidebarOpen: false, rightSidebarOpen:false, isSimulationPaused: false });
    setLaunchFeedback(
      needsHeat
        ? 'Đã chuẩn bị hóa chất trên bàn 3D! Hãy đặt bình lên đèn cồn hoặc bếp điện để đun nóng kích hoạt phản ứng.'
        : 'Đã đưa phản ứng lên bàn thí nghiệm 3D!'
    );
  };

  useEffect(() => {
    let mounted = true;
    loadSharedReactionCatalog().then(catalog => {
      if (mounted) setIndex(createCatalogIndex(catalog));
    }).catch(() => { if (mounted) setError('Không tải được kho phản ứng. Kiểm tra kết nối rồi thử lại.'); });
    return () => { mounted = false; };
  }, [attempt]);
  const matches = useMemo(() => filtered ? searchReactions(filtered, query, { family, limit: PAGE_SIZE, offset: page * PAGE_SIZE }) : { total: 0, entries: [] }, [filtered, query, family, page]);
  const families = useMemo(() => index ? [...new Map(index.catalog.entries.map(entry => [entry.family, entry.topic_vi])).entries()] : [], [index]);
  const guide = useMemo(() => selected ? reactionGuide(selected) : null, [selected]);

  React.useLayoutEffect(() => {
    if (mode !== 'catalog' || !previous.current) return;
    if (selected) {
      back.current?.focus();
      return;
    }
    const list = results.current;
    if (!list) return;
    const {id,top} = previous.current;
    previous.current = null;
    const row = Array.from(list.querySelectorAll('button')).find(item => item.dataset.reactionId === id);
    list.scrollTop = row ? top : 0;
    const target = row ?? list.querySelector('button') ?? list;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest'});
  }, [selected,mode]);

  if (!index) return <section className="rounded-xl border bg-white p-3 text-xs" role={error ? 'alert' : 'status'}>{error ? <>{error} <button className="rounded border p-2" onClick={()=>{setError('');retry(n=>n+1)}}>Thử tải lại kho phản ứng</button></> : 'Đang tải kho phản ứng có nguồn…'}</section>;
  const button = 'rounded border border-teal-300 bg-white px-3 py-2 text-left font-semibold text-teal-900 disabled:opacity-40';
  const field = 'w-full rounded border border-slate-300 bg-white p-2 text-slate-900';

  return <section className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs" aria-label="Kho phản ứng và chuỗi">
    <h3 className="font-bold text-teal-900">Kho mở rộng · {index.catalog.count.toLocaleString('vi-VN')} phương trình</h3>
    <p>{index.catalog.counts.netTransformations} phương trình ion rút gọn · {families.length} nhóm. Những phương trình khác ion đối được đếm riêng.</p>
    <p className="rounded bg-white p-2 text-slate-600">Tra cứu phương trình và điều kiện. Các bài mô phỏng riêng có thể chạy trên bàn; kho này không tự khẳng định mọi phản ứng đều đã có mô phỏng 3D.</p>
    <div className="flex gap-2" role="group" aria-label="Chế độ kho phản ứng">
      <button className={button} aria-pressed={mode === 'catalog'} onClick={() => setMode('catalog')}>Tra cứu</button>
      <button className={button} aria-pressed={mode === 'chain'} onClick={() => setMode('chain')}>Chuỗi phản ứng</button>
    </div>

    {mode === 'catalog' && (selected ? <article className="space-y-3 rounded border bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button ref={back} className={button} onClick={() => { setSelected(null); setLaunchFeedback(''); }}>← Kết quả tra cứu</button>
        <button className={button} aria-pressed={saved.has(selected.id)} onClick={()=>toggleSave(selected.id)}>
          {saved.has(selected.id)?'★ Bỏ lưu':'☆ Lưu phản ứng'}
        </button>
        {selected.family !== 'electrolysis' && aqueous(selected) &&
          <button className={button} disabled={busy} onClick={()=>handleTryOn3DBench(selected,true)}>Thử và cầm đũa</button>}
        {selected.family !== 'electrolysis' && (
          <button
            type="button"
            className="rounded border border-emerald-600 bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-700 transition-colors"
            disabled={busy} onClick={() => handleTryOn3DBench(selected)}
          >
            ⚗️ Thử trên bàn 3D
          </button>
        )}
      </div>
      {launchFeedback && <p role="status" className="rounded border border-emerald-200 bg-emerald-50 p-2 text-emerald-900 font-medium">{launchFeedback}</p>}
      <h4 className="font-bold">{selected.title_vi}</h4>
      <ChemicalEquationCard
        equation={selected.equation}
        family={selected.family}
        ionicEquation={selected.ionic.equation}
        language="vi"
        theme="light"
      />
      <p className="break-words font-mono text-[11px] text-slate-500" data-testid="catalog-equation">{selected.equation}</p>
      <p className="break-words font-mono text-[11px] text-slate-600">Ion rút gọn: {selected.ionic.equation}</p>
      <p className="rounded-lg bg-sky-50 p-2 text-sky-900">{selected.evidence.type === 'family-rule'
        ? 'Dự đoán theo quy tắc nhóm. Cần kiểm tra điều kiện và các phản ứng cạnh tranh trước khi kết luận.'
        : 'Phản ứng đã được mô tả. Hiện tượng còn phụ thuộc điều kiện cụ thể.'}</p>
      <p><strong>Điều kiện: </strong>{selected.conditions.description_vi}</p>
      <p><strong>Quan sát: </strong>{selected.observation_vi}</p>
      {linked && <a className="block rounded-lg bg-teal-700 p-2 text-center font-semibold text-white" href={linked.href}>▶ Xem thí nghiệm tự động</a>}
      <ReactionPreview key={selected.id} entry={selected} />

      {guide && <div className="space-y-3" data-testid="catalog-observation-guide">
        <p className="font-semibold">Diễn biến theo trình tự</p>
        <ol className="list-decimal space-y-2 pl-5">{guide.stages.map(stage => <li key={stage.id}><strong>{stage.title_vi}: </strong>{stage.explanation_vi}</li>)}</ol>
        <details><summary className="cursor-pointer font-semibold">Điều kiện của từng chất và kiểm kê</summary>
          <ul className="list-disc space-y-1 pl-5">{guide.requirements.map(requirement => <li key={requirement}>{requirement}</li>)}</ul>
          <p className="mt-2">{guide.stoichiometry_vi}</p>
        </details>
        <p><strong>Cơ chế</strong></p><p>{guide.mechanism_vi}</p>
        <p><strong>Tốc độ: </strong>{guide.rate.explanation_vi}</p>
        <p className="text-slate-600">Chưa có thời gian thực nghiệm riêng cho mục này. Không dùng số giây của hiệu ứng để thay dữ liệu động học.</p>
        <a className="text-teal-800 underline" href={index.catalog.sources['openstax-rates'].url} target="_blank" rel="noreferrer">{index.catalog.sources['openstax-rates'].title}</a>
      </div>}
      {selected.caveats.length > 0 && <ul className="list-disc space-y-1 pl-4">{selected.caveats.map(note => <li key={note}>{note}</li>)}</ul>}
      <p className="rounded bg-amber-50 p-2">{selected.safety_vi}</p>
      <p className="text-slate-600">Nguồn đối chiếu theo họ phản ứng; chưa hiệu chuẩn riêng tốc độ, nhiệt hoặc cường độ màu cho từng mẫu.</p>
      <ul className="space-y-1">{selected.evidence.sourceIds.map(id => <li key={id}><a className="text-teal-800 underline" href={index.catalog.sources[id].url} target="_blank" rel="noreferrer">{index.catalog.sources[id].title}</a></li>)}</ul>
    </article> : <>
      <label className="block space-y-1"><span>Tìm chất, cặp chất tham gia hoặc hiện tượng</span><input className={field} aria-label="Tìm trong kho phản ứng" value={query} placeholder="CuSO4, Fe + HCl, kết tủa…" onChange={event => { setQuery(event.target.value); setPage(0); results.current?.scrollTo(0,0); }} /></label>
      <label className="block space-y-1"><span>Nhóm phản ứng</span><select className={field} value={family} aria-label="Nhóm trong kho phản ứng" onChange={event => { setFamily(event.target.value); setPage(0); results.current?.scrollTo(0,0); }}>
        <option value="all">Tất cả nhóm</option>{families.map(([key, title]) => <option key={key} value={key}>{title} ({index.catalog.counts.families[key]})</option>)}
      </select></label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo hiện tượng">
        {filters.map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{setFilter(f);setPage(0);results.current?.scrollTo(0,0)}}
          className={`rounded-full border px-3 py-2 font-semibold transition-colors ${filter===f?'border-teal-800 bg-teal-800 text-white':'border-teal-200 bg-white text-teal-900 hover:border-teal-600'}`}>
          {f}{f==='★ Đã lưu'?` (${saved.size})`:''}
        </button>)}
      </div>
      <p role="status">{matches.total.toLocaleString('vi-VN')} kết quả · {matches.total ? `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, matches.total)}` : '0'}</p>
      <div ref={results} tabIndex={-1} aria-label="Kết quả tra cứu" role="group" className="max-h-96 space-y-2 overflow-y-auto">{matches.entries.map(entry => <button key={entry.id} data-reaction-id={entry.id} className="block w-full rounded border bg-white p-2 text-left hover:border-teal-600" onClick={() => { previous.current={id:entry.id,top:results.current?.scrollTop ?? 0}; setSelected(entry); }}>
        <span className="block break-words font-mono">{entry.equation}</span><span className="text-slate-500">{saved.has(entry.id)?'★ ':''}{entry.topic_vi} · {entry.evidence.type === 'family-rule' ? 'Theo quy tắc' : 'Đã mô tả'}</span>
        <span className="block text-teal-800">{[heated(entry)&&'Cần đun',entry.effects.gases.length>0&&'Thoát khí',entry.effects.solids.length>0&&'Tạo chất rắn'].filter(Boolean).join(' · ')}</span>
      </button>)}</div>
      <div className="flex justify-between gap-2"><button className={button} disabled={page === 0} onClick={() => { setPage(value => value - 1); results.current?.scrollTo(0,0); }}>Trang trước</button><button className={button} disabled={(page + 1) * PAGE_SIZE >= matches.total} onClick={() => { setPage(value => value + 1); results.current?.scrollTo(0,0); }}>Trang sau</button></div>
    </>)}

    {mode === 'chain' && <div className="space-y-3">
      <button className={button} aria-expanded={examplesOpen} onClick={() => setExamplesOpen(value => !value)}>{examplesOpen ? 'Ẩn chuỗi mẫu' : 'Mở kho chuỗi mẫu 3 bước'}</button>
      {examplesOpen && <React.Suspense fallback={<p>Đang mở chuỗi mẫu…</p>}><ReactionChainExamples onSelect={substances => {setChainInput(substances.join(' -> '));setChain(analyzeChain(index, substances));}} /></React.Suspense>}
      <form className="space-y-2 rounded border bg-white p-2" onChange={()=>setChain(null)} onSubmit={event => { event.preventDefault(); setChain(analyzeChain(index, chainInput)); }}>
        <label className="block space-y-1"><span className="font-semibold">Phân tích các bước đã biết</span><textarea className={field} aria-label="Chuỗi chất cần phân tích" rows={3} value={chainInput} onChange={event => setChainInput(event.target.value)} /></label>
        <button className={button} type="submit">Phân tích chuỗi</button>
      </form>
      <form className="space-y-2 rounded border bg-white p-2" onChange={()=>setChain(null)} onSubmit={event => { event.preventDefault(); setChain(findChain(index, start, end, { minSteps })); }}>
        <p className="font-semibold">Tìm chuỗi từ chất đầu đến chất cuối</p>
        <label className="block"><span>Chất đầu</span><input className={field} aria-label="Chất đầu của chuỗi" value={start} onChange={event => setStart(event.target.value)} /></label>
        <label className="block"><span>Chất cuối</span><input className={field} aria-label="Chất cuối của chuỗi" value={end} onChange={event => setEnd(event.target.value)} /></label>
        <label className="block"><span>Số bước tối thiểu</span><input className={field} aria-label="Số bước tối thiểu trong lab" type="number" required min={1} max={8} value={minSteps} onChange={event => setMinSteps(Number(event.target.value))} /></label>
        <button className={button} type="submit">Tìm chuỗi</button>
      </form>
      {chain && <div className="space-y-3" aria-live="polite">
        {chain.error ? <p role="alert" className="rounded border border-amber-300 bg-white p-2">{chain.error}</p> : <>
          <p className="flex flex-wrap items-center gap-1 font-semibold">
            {chain.substances?.map((sub, idx) => (
              <React.Fragment key={`${sub}-${idx}`}>
                {idx > 0 && <span className="text-teal-600">→</span>}
                <span className="rounded bg-white px-1.5 py-0.5 border border-teal-200"><ChemicalFormula formula={sub} /></span>
              </React.Fragment>
            ))}
          </p>
          <p>Các bước có thể cần tách, rửa và đổi môi trường; không mặc định trộn tất cả trong cùng một bình.</p>
          {chain.steps.map((step, position) => <article className="space-y-2 rounded border bg-white p-2.5" key={`${step.reactionId}:${position}`}>
            <strong>Bước {position + 1}: <ChemicalFormula formula={step.from} /> → <ChemicalFormula formula={step.to} /></strong>
            <ChemicalEquationCard equation={step.equation} condition={step.condition} compact language="vi" theme="light" />
            <p>{step.condition}</p><p>{step.explanation}</p>
            <ul className="space-y-1">{step.sourceReferences.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="text-teal-800 underline">{source.title}</a></li>)}</ul>
          </article>)}
        </>}
      </div>}
    </div>}
  </section>;
}
