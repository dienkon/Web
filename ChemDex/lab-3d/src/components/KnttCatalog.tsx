import React, { useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import type { Grade } from '../data/knttBench';

type Experiment = { grade: Grade; page: number; title: string; equation: string; practical?:string; keywords?: string };
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

export function KnttCatalog<T extends Experiment>({
  entries,
  onChoose,
  manual = false,
}: {
  entries: readonly T[];
  onChoose: (row: T, button: HTMLButtonElement) => void;
  manual?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [grade, setGrade] = useState<number>(0);
  const [query, setQuery] = useState('');
  const terms = normalize(query.trim()).split(/\s+/);
  const matches = entries.filter(
    (row) =>
      (!grade || grade === row.grade) &&
      terms.every((term) => normalize([row.title, row.equation, row.keywords, row.page].join(' ')).includes(term)),
  );
  return (
    <section className="space-y-2 text-xs" aria-label={manual ? 'SGK thao tác' : 'SGK tự động'}>
      <button
        type="button"
        className="flex items-center w-full gap-2 rounded-xl bg-teal-700 px-3 py-2.5 text-left font-bold text-white hover:bg-teal-800"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <BookOpen size={16} /> SGK Kết nối tri thức <span className="ml-auto">{open ? 'Thu gọn' : '10–12'}</span>
      </button>
      {open && (
        <>
          <div className="flex gap-1" role="group" aria-label="Lọc theo lớp">
            {[0, 10, 11, 12].map((g) => (
              <button
                key={g}
                aria-pressed={grade === g}
                onClick={() => setGrade(g)}
                className={
                  'flex-1 rounded-lg py-2 font-semibold ' +
                  (grade === g ? 'bg-teal-100 text-teal-900' : 'bg-slate-100 text-slate-600')
                }
              >
                {g ? 'Lớp ' + g : 'Tất cả'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 border border-slate-200 bg-white p-2 rounded-lg">
            <Search size={15} />
            <input
              type="search"
              aria-label="Tìm thí nghiệm SGK"
              placeholder="Tên, công thức, số trang…"
              className="min-w-0 flex-1"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <p className="text-slate-600" role="status">
            {matches.length} mục · {manual ? 'Chọn bài để đặt dụng cụ lên bàn' : 'Chọn phản ứng để chạy tự động'}
          </p>
          <div className="max-h-[48dvh] overflow-y-auto space-y-1.5">
            {matches.map((row) => (
              <button
                key={[row.grade, row.page, row.title, row.equation].join('/')}
                data-practical-key={row.practical}
                data-sgk-page={row.grade + '-' + row.page}
                className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:border-teal-600 hover:bg-teal-50"
                onClick={(e) => onChoose(row, e.currentTarget)}
              >
                <span className="text-[10px] font-bold uppercase tracking-wide text-teal-700">
                  Hóa {row.grade} · tr. {row.page}
                </span>
                <strong className="block my-1 text-slate-900">{row.title}</strong>
                <span className="block break-words leading-relaxed text-slate-600">{row.equation}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
