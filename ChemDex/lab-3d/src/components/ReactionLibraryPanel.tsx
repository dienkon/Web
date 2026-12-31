import { KnttBenchCatalog } from './KnttBench';
import { acidPeroxideCopper } from '../engine/benchPrograms';
import { schoolDisplacements } from '../science/schoolDisplacements';
import { resolveAutoExperiment } from '../../../shared/chemistry/auto-links.mjs';
import React, { useEffect, useMemo, useState } from 'react';
import { LibraryProgramLauncher, ReactionQuickStartPanel } from './ReactionQuickStartPanel';
import { ChemicalEquationCard } from './ChemicalEquationView';
import type { ReactionObservationGuide } from '../science/reactionObservationGuide';
const DynamicLessonPanel = React.lazy(() => import('../lesson/LessonPanel').then(module => ({ default: module.LessonPanel })));
const ReactionCatalogPanel = React.lazy(() => import('./ReactionCatalogPanel'));

type ReactionEntry = {
  id: string;
  title_vi: string;
  topic_vi: string;
  equation: string;
  runtime: string;
  programId?: string;
  protocolStatus: string;
  observation_vi: string;
  explanation_vi: string;
  safety_vi: string;
  quantityPolicy: string;
  observationGuide?: ReactionObservationGuide;
  scientificReview?: {
    finding_vi: string;
    evidence: 'specific_observation' | 'family_context' | 'model_caveat';
    references: { title: string; url: string }[];
  };
  conditions: { description_vi?: string; minTemp_c?: number; catalyst?: string; medium?: string };
  steps: { order: number; instruction_vi: string; checkpoint: string }[];
  effects: { timeWarp?: { physical_s: number; note_vi?: string }; duration_s?: number; after?: {
    precipitate?: { substance: string; color: string; morphology: string };
    gasesOffgassed?: { species: string }[];
  } | null };
};

// Bench-only programs have no prerecorded demo or lesson protocol.
const manualEntries: ReactionEntry[] = [acidPeroxideCopper, ...schoolDisplacements].map(program => {
  const { chemistry, explain } = program;
  return {
    id: program.id,
    title_vi: chemistry.species.filter(s => s.role === 'reactant').map(s => s.formula).join(' + '),
    topic_vi: 'Kim loại · Tự thao tác',
    equation: chemistry.equation,
    runtime: 'bench',
    protocolStatus: 'manual',
    observation_vi: explain.observation_vi,
    explanation_vi: explain.why_vi,
    safety_vi: chemistry.warning_vi ?? 'Chỉ quan sát trên màn hình.',
    quantityPolicy: 'Màu và tốc độ được minh họa định tính.',
    conditions: { description_vi: program.id === 'cu_acid_peroxide'
      ? 'Mô hình tỏa nhiệt, tốc độ phụ thuộc nhiệt độ và diện tích tiếp xúc. Chưa mô phỏng đầy đủ các khí và phản ứng phụ.'
      : 'Giả định bề mặt kim loại sạch. Mô hình chưa dự báo mức tăng nhiệt.' },
    steps: [], effects: {},
  };
});

function searchText(value: string) {
  return value.trim().toLocaleLowerCase('vi').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s*\+\s*/g, '+').replace(/\s+/g, ' ');
}

export default function ReactionLibraryPanel() {
  const [catalogOpened, setCatalogOpened] = useState(false);
  const [attempt, retry] = useState(0);
  const lastLesson = React.useRef<HTMLButtonElement | null>(null);
  const back = React.useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState(0);
  const [entries, setEntries] = useState<ReactionEntry[]>([]);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let mounted = true;
    import('../data/curriculum/reactions.vi.json').then(module => {
      if (mounted) setEntries([...manualEntries, ...module.default.reactions as ReactionEntry[]]);
    }).catch(() => { if (mounted) setError(true); });
    return () => { mounted = false; };
  }, [attempt]);

  const topics = useMemo(() => [...new Set(entries.map(entry => entry.topic_vi))], [entries]);
  const searchable = useMemo(() => entries.map(entry => ({
    entry, text: searchText([entry.title_vi,entry.equation,entry.observation_vi,entry.topic_vi].join(' '))
  })), [entries]);
  const matches = useMemo(() => {
    const normalized = searchText(query);
    return searchable.filter(({entry,text}) =>
      (topic === 'all' || entry.topic_vi === topic) && text.includes(normalized)
    ).map(({entry}) => entry);
  }, [searchable, query, topic]);
  React.useLayoutEffect(() => {
    if (selectedId) back.current?.focus();
    else if (lastLesson.current) {
      lastLesson.current.focus({preventScroll:true});
      lastLesson.current.scrollIntoView({block:'nearest'});
      lastLesson.current = null;
    }
  }, [selectedId]);
  const selected = entries.find(entry => entry.id === selectedId);

  const links = useMemo(() => new Map(entries.map(entry => [entry.id,entry.runtime === 'bench' ? undefined : resolveAutoExperiment(entry.equation)])),[entries]);
  const auto = selected && links.get(selected.id);
  return <>
    <KnttBenchCatalog />
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs" role="group" aria-label="Chọn thư viện phản ứng">
      {['Bài thực hành','Kho & chuỗi','Mẫu nhanh'].map((label,i) =>
        <button key={label} aria-label={i === 1 ? 'Kho mở rộng & chuỗi' : label} aria-pressed={tab === i} onClick={() => { if (i === 1) setCatalogOpened(true); setTab(i); }}
          className={`rounded-lg py-2 font-semibold transition-colors ${tab === i ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}>{label}</button>)}
    </div>
    {tab === 2 && <ReactionQuickStartPanel />}
    {catalogOpened && <React.Activity mode={tab === 1 ? 'visible' : 'hidden'}>
      <React.Suspense fallback={<p>Đang mở kho phản ứng…</p>}><ReactionCatalogPanel /></React.Suspense>
    </React.Activity>}
    <React.Activity mode={tab === 0 ? 'visible' : 'hidden'}>
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 text-xs">
    <h3 className="font-bold text-teal-900">Thư viện phản ứng THPT · {entries.length || '…'} mục</h3>

    {error && <p role="alert">Không tải được bài thực hành. <button className="rounded border p-2" onClick={()=>{setError(false);retry(n=>n+1)}}>Thử tải lại</button></p>}
    <React.Activity mode={selected ? 'hidden' : 'visible'}>
      <input aria-label="Tìm phản ứng" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="Tìm công thức, hiện tượng, chủ đề…" className="w-full rounded-lg border border-slate-200 p-2 bg-white focus:border-cyan-600" />
      <select aria-label="Lọc chủ đề" value={topic} onChange={event => setTopic(event.target.value)} className="w-full rounded-lg border border-slate-200 p-2 bg-white focus:border-cyan-600">
        <option value="all">Tất cả chủ đề ({matches.length})</option>
        {topics.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
      <div key={JSON.stringify([query,topic])} className="max-h-80 overflow-y-auto space-y-1.5">
        {matches.map(entry => <button key={entry.id} data-lesson-id={entry.id} onClick={event => { lastLesson.current=event.currentTarget; setSelectedId(entry.id); setStep(0); }}
          className="block w-full rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-left hover:border-teal-500 hover:bg-teal-50">
          <span className="flex items-center justify-between gap-1 font-semibold text-slate-900">
            <span className="min-w-0 break-words">{entry.title_vi}</span>
            {entry.runtime === 'bench' && <span className="shrink-0 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] text-teal-900">Thao tác</span>}
            {links.get(entry.id) && <span className="shrink-0 rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] text-cyan-900">▶ Tự động</span>}
          </span>
          <span className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">{entry.observation_vi || entry.topic_vi}</span>
        </button>)}
        {entries.length > 0 && matches.length === 0 && <p>Không có phản ứng phù hợp. <button className="rounded border p-2" onClick={()=>{setQuery('');setTopic('all')}}>Xóa bộ lọc</button></p>}
      </div>
    </React.Activity>
    {selected && <article className="space-y-3">
      <button ref={back} onClick={() => setSelectedId(null)} className="font-semibold text-teal-800">← Danh mục</button>
      <ChemicalEquationCard
        equation={selected.equation}
        condition={selected.conditions.catalyst || (selected.conditions.minTemp_c !== undefined ? `${selected.conditions.minTemp_c} °C` : undefined)}
        language="vi"
        theme="light"
      />
      {auto && <a className="block rounded-lg bg-cyan-700 p-2.5 text-center font-semibold text-white hover:bg-cyan-800" href={auto.href}>▶ Xem thí nghiệm tự động</a>}
      {selected.runtime === 'existing_program' && selected.programId && <LibraryProgramLauncher key={selected.id} programId={selected.programId} />}
      {selected.runtime === 'lesson_simulation' && <React.Suspense fallback={<p>Đang tải bài mô phỏng…</p>}>
        <DynamicLessonPanel key={selected.id} reactionId={selected.id} />
      </React.Suspense>}
      <p>{selected.conditions.description_vi ?? [selected.conditions.medium, selected.conditions.catalyst,
        selected.conditions.minTemp_c !== undefined ? `Nhiệt độ tối thiểu trong mô hình: ${selected.conditions.minTemp_c} °C` : null].filter(Boolean).join(' · ')}</p>
      <p className="rounded border border-amber-200 bg-amber-50 p-2">{selected.safety_vi} {selected.quantityPolicy}</p>
      {selected.runtime === 'bench' ? <p className="font-semibold text-teal-800">Thao tác trong phòng 3D · Chọn mẫu từ kho hóa chất.</p>
        : <p className="text-slate-600">{selected.protocolStatus === 'qualitative_outline' ? 'Đề cương định tính: cần quy trình cụ thể của giáo viên để thực hành.' : 'Trình tự quan sát riêng cho phản ứng.'}</p>}
      {selected.steps.length > 0 && <>
      <ol className="space-y-2">
        {selected.steps.map((item, index) => <li key={item.order} className={`rounded p-2 ${index === step ? 'bg-white ring-1 ring-teal-600' : 'bg-white/50'}`}>
          <button className="text-left" onClick={() => setStep(index)} aria-current={index === step ? 'step' : undefined}>
            <strong>Bước {item.order}. </strong>{item.instruction_vi}
          </button>
        </li>)}
      </ol>
      <div className="flex justify-between items-center">
        <button disabled={step === 0} onClick={() => setStep(value => value - 1)} className="rounded border bg-white px-2 py-1 disabled:opacity-40">Trước</button>
        <span>Bước đọc {step + 1}/{selected.steps.length}</span>
        <button disabled={step === selected.steps.length - 1} onClick={() => setStep(value => value + 1)} className="rounded border bg-white px-2 py-1 disabled:opacity-40">Tiếp</button>
      </div>
      </>}
      <p><strong>Quan sát: </strong>{selected.observation_vi}</p>
      <p><strong>Giải thích: </strong>{selected.explanation_vi}</p>
      {selected.observationGuide && <aside className="space-y-2 rounded border border-teal-200 bg-white p-3" aria-label="Diễn biến theo thời gian">
        <p className="font-semibold text-teal-900">Diễn biến theo thời gian</p>
        <p><strong>Khi tiếp xúc: </strong>{selected.observationGuide.contact_vi}</p>
        <p><strong>Trong phản ứng: </strong>{selected.observationGuide.evolution_vi}</p>
        <p><strong>Khi để yên: </strong>{selected.observationGuide.standing_vi}</p>
        <p><strong>Xúc tác: </strong>{selected.observationGuide.catalyst_vi}</p>
        <p className="text-slate-600">{selected.observationGuide.timing_vi}</p>
      </aside>}
      {selected.scientificReview && <aside className="space-y-2 rounded border bg-white p-2">
        <p><strong>Đối chiếu khoa học: </strong>{selected.scientificReview.finding_vi}</p>
        <p className="text-slate-600">{selected.scientificReview.evidence === 'specific_observation'
          ? 'Nguồn mô tả hiện tượng của thí nghiệm.'
          : selected.scientificReview.evidence === 'family_context'
            ? 'Nguồn tham khảo cho họ phản ứng; chưa xác nhận riêng toàn bộ điều kiện của mục này.'
            : 'Mô hình giản lược; xem giới hạn trước khi diễn giải kết quả.'}
          {' '}Thời gian, nhiệt và màu chưa được hiệu chuẩn thực nghiệm đầy đủ.</p>
        <ul className="list-disc pl-4">{selected.scientificReview.references.map(reference => <li key={reference.url}>
          <a href={reference.url} target="_blank" rel="noreferrer" className="text-teal-800 underline">{reference.title}</a>
        </li>)}</ul>
      </aside>}
      {selected.effects.after?.precipitate && <p>Kết tủa cuối: {selected.effects.after.precipitate.substance} <span
        aria-label={`Màu kết tủa ${selected.effects.after.precipitate.color}`} className="inline-block h-3 w-3 border border-slate-500"
        style={{ background: selected.effects.after.precipitate.color }} /></p>}
      {!!selected.effects.after?.gasesOffgassed?.length && <p>Khí: {selected.effects.after.gasesOffgassed.map(gas => gas.species).join(', ')}</p>}
      {selected.effects.timeWarp && <p className="text-amber-900">Giả định thời gian minh họa: {selected.effects.timeWarp.note_vi ?? `${selected.effects.timeWarp.physical_s} giây`}. Chưa hiệu chuẩn thực nghiệm; tốc độ đồng hồ được chọn trên thanh điều khiển.</p>}
    </article>}
  </section>
  </React.Activity>
  </>;
}
