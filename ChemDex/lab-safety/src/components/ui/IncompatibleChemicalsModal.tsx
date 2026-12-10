import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  FlaskConical,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CHEMICAL_SAFETY_GUIDE,
  INCOMPATIBLE_PAIRS,
  IncompatiblePair,
} from '../../data/incompatibleChemicals';

const CHECKER_CHEMICALS = [
  { id: 'bleach', label: 'Nước tẩy Javel (NaClO)' },
  { id: 'hcl', label: 'Hydrochloric acid / Tẩy bồn cầu acid (HCl)' },
  { id: 'ammonia', label: 'Ammonia / Nước lau kính (NH₃)' },
  { id: 'vinegar', label: 'Giấm ăn (CH₃COOH)' },
  { id: 'h2so4', label: 'Sulfuric acid đặc (H₂SO₄ 98%)' },
  { id: 'water', label: 'Nước (H₂O)' },
  { id: 'na', label: 'Kim loại kiềm (Na, K)' },
  { id: 'naoh', label: 'Base mạnh (NaOH, KOH)' },
  { id: 'kmno4', label: 'Thuốc tím rắn (KMnO₄)' },
  { id: 'organics', label: 'Chất hữu cơ / Dung môi (Ethanol, Glycerol)' },
  { id: 'h2o2', label: 'Oxy già (H₂O₂)' },
  { id: 'hg', label: 'Thủy ngân (Hg)' },
  { id: 'al', label: 'Nhôm (Aluminium, Al)' },
];

const CHECKER_MATRIX: Record<string, string> = {
  'bleach+hcl': 'bleach-hcl',
  'bleach+ammonia': 'bleach-ammonia',
  'bleach+vinegar': 'bleach-vinegar',
  'h2so4+water': 'water-into-h2so4',
  'na+water': 'alkali-metal-water',
  'hcl+na': 'alkali-metal-water',
  'h2so4+na': 'alkali-metal-water',
  'h2so4+naoh': 'concentrated-acid-strong-base',
  'hcl+naoh': 'concentrated-acid-strong-base',
  'kmno4+organics': 'kmno4-glycerin-organics',
  'h2o2+vinegar': 'h2o2-vinegar',
  'al+hg': 'mercury-aluminum',
};

function findCompatibilityPair(a: string, b: string): IncompatiblePair | null {
  if (!a || !b || a === b) return null;
  const key = [a, b].sort().join('+');
  const pairId = CHECKER_MATRIX[key];
  if (!pairId) return null;
  return INCOMPATIBLE_PAIRS.find((p) => p.id === pairId) ?? null;
}

export const IncompatibleChemicalsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<'pairs' | 'guide'>('pairs');
  const [query, setQuery] = useState('');
  const [contextFilter, setContextFilter] = useState<'all' | 'lab' | 'home'>('all');
  const [chemA, setChemA] = useState('bleach');
  const [chemB, setChemB] = useState('hcl');

  const checkedPair = useMemo(() => findCompatibilityPair(chemA, chemB), [chemA, chemB]);

  const filteredPairs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INCOMPATIBLE_PAIRS.filter((pair) => {
      if (contextFilter === 'lab' && pair.context === 'Đời sống & Gia đình') return false;
      if (contextFilter === 'home' && pair.context === 'Phòng thí nghiệm') return false;
      if (!q) return true;
      const haystack = `${pair.chemA} ${pair.formulaA} ${pair.chemB} ${pair.formulaB} ${pair.hazardSummary} ${pair.reactionMechanism}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, contextFilter]);

  return (
    <div
      className="fixed inset-0 z-[9600] flex items-center justify-center bg-slate-950/80 p-2 sm:p-4 backdrop-blur-md pointer-events-auto"
      data-ui
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu các cặp hóa chất kỵ nhau và phân loại an toàn"
    >
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-lg">
              <AlertOctagon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base sm:text-lg font-black text-white">
                Tra Cứu Hóa Chất Kỵ Nhau &amp; Phân Loại An Toàn
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Phòng tránh trộn nhầm hóa chất nguy hiểm trong phòng thí nghiệm và tẩy rửa gia đình
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
            aria-label="Đóng bảng tra cứu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => setTab('pairs')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              tab === 'pairs'
                ? 'bg-rose-500 text-white shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" /> Các cặp hóa chất kỵ nhau ({INCOMPATIBLE_PAIRS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              tab === 'guide'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Phân loại An toàn vs Nguy hiểm
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {tab === 'pairs' ? (
            <>
              {/* Quick 2-chemical compatibility checker */}
              <div className="rounded-2xl border border-cyan-500/30 bg-slate-950/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300">
                  <FlaskConical className="h-4 w-4" /> Kiểm tra nhanh khả năng tương kỵ của 2 hóa chất
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">Hóa chất thứ nhất</span>
                    <select
                      value={chemA}
                      onChange={(e) => setChemA(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs sm:text-sm text-white outline-none focus:border-cyan-400"
                    >
                      {CHECKER_CHEMICALS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">Hóa chất thứ hai</span>
                    <select
                      value={chemB}
                      onChange={(e) => setChemB(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs sm:text-sm text-white outline-none focus:border-cyan-400"
                    >
                      {CHECKER_CHEMICALS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {chemA === chemB ? (
                  <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-3 text-xs text-slate-300">
                    Hãy chọn 2 hóa chất khác nhau để kiểm tra cảnh báo tương kỵ.
                  </div>
                ) : checkedPair ? (
                  <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm text-rose-200">
                        ⚠️ TƯƠNG KỴ — {checkedPair.severity.toUpperCase()}
                      </strong>
                      <span className="rounded bg-rose-950/80 px-2 py-0.5 text-[11px] font-mono text-rose-200">
                        {checkedPair.formulaA} + {checkedPair.formulaB}
                      </span>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">{checkedPair.hazardSummary}</p>
                    <p className="text-xs text-emerald-300">
                      <strong>Quy tắc phòng ngừa: </strong>
                      {checkedPair.preventionRule}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Cặp này không nằm trong danh sách phản ứng nguy hiểm cấp tính nổi bật ở trên, nhưng vẫn luôn đọc kỹ nhãn GHS và không tự ý trộn hóa chất khi chưa có hướng dẫn của giáo viên.
                    </span>
                  </div>
                )}
              </div>

              {/* Search & filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm tên chất, công thức (Javel, HCl, H2SO4, Na, Hg...)"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-2 pl-9 pr-3 text-xs sm:text-sm text-white outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="flex gap-1.5">
                  {([
                    ['all', 'Tất cả'],
                    ['lab', 'Phòng Lab'],
                    ['home', 'Đời sống'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setContextFilter(key)}
                      className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                        contextFilter === key
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pairs list */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredPairs.map((pair) => (
                  <article
                    key={pair.id}
                    className="rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                          pair.severity === 'Cực kỳ nguy hiểm'
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                        }`}
                      >
                        {pair.severity}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">{pair.context}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-white">
                      <span className="rounded-lg bg-slate-900 px-2 py-1 border border-slate-700">
                        {pair.chemA} <span className="text-cyan-300 font-mono">({pair.formulaA})</span>
                      </span>
                      <span className="text-rose-400 font-black">✕</span>
                      <span className="rounded-lg bg-slate-900 px-2 py-1 border border-slate-700">
                        {pair.chemB} <span className="text-amber-300 font-mono">({pair.formulaB})</span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">{pair.hazardSummary}</p>
                    <div className="rounded-lg bg-slate-950/70 px-2.5 py-1.5 font-mono text-[11px] text-cyan-200">
                      {pair.reactionMechanism}
                    </div>
                    <p className="text-[11px] text-emerald-300 leading-relaxed">
                      <strong>An toàn: </strong>
                      {pair.preventionRule}
                    </p>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs sm:text-sm text-emerald-100 leading-relaxed">
                <strong>Nguyên tắc học hóa học an toàn: </strong>
                Phân biệt rõ nhóm hóa chất phổ thông lành tính (được thực hành quen thuộc), nhóm cần bảo hộ đầy đủ, và nhóm nguy hiểm cao chỉ thao tác dưới sự giám sát trực tiếp của giáo viên trong tủ hút.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CHEMICAL_SAFETY_GUIDE.map((item) => {
                  const badgeStyle =
                    item.tier === 'safe-common'
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                      : item.tier === 'caution-lab'
                        ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                        : 'bg-rose-500/20 text-rose-200 border-rose-500/40';
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-white">{item.name}</h4>
                          <span className="font-mono text-xs text-cyan-300">{item.formula}</span>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle}`}>
                          {item.tierLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        <strong className="text-slate-200">Thường gặp: </strong>
                        {item.whereFound}
                      </p>
                      <p className="text-xs text-slate-200 leading-relaxed">{item.keyNote}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
