import { useState, useMemo } from "react";
import { loadLocalCatalog } from "./localCatalog";
import {
  loadSharedReactionChains,
  type SharedChainRecord,
} from "../../../../shared/chemistry/catalog-loader.mjs";
import type { CatalogIndex } from "../../../../shared/chemistry/reaction-catalog.mjs";

const normalize = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, "")
    .replace(/[₀-₉]/g, (c) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(c)));
const matchFormula = (actual: string, query: string) => {
  const q = normalize(query);
  if (!q) return true;
  return actual === q || actual.toLowerCase() === q.toLowerCase();
};
const size = 5;
export default function ChainBank({ choose }: { choose: (s: string) => void }) {
  const [index, setIndex] = useState<CatalogIndex>();
  const [chains, setChains] = useState<SharedChainRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState({
    start: "",
    middle: "",
    end: "",
    topic: "",
  });
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () =>
      index
        ? chains.filter((c) =>
            c.reactionIds.every((id) => index.byId.has(id)),
          )
        : [],
    [index, chains],
  );
  const topics = useMemo(
    () =>
      [
        ...new Set(
          rows.flatMap((c) =>
            c.reactionIds.map((id) => index!.byId.get(id)!.topic_vi),
          ),
        ),
      ].sort(),
    [rows, index],
  );
  const matches = useMemo(
    () =>
      rows.filter((c) => {
        const [a, b, d, e] = c.substances;
        return (
          matchFormula(a, filter.start) &&
          matchFormula(e, filter.end) &&
          (!filter.middle ||
            matchFormula(b, filter.middle) ||
            matchFormula(d, filter.middle)) &&
          (!filter.topic ||
            c.reactionIds.some(
              (id) => index!.byId.get(id)!.topic_vi === filter.topic,
            ))
        );
      }),
    [filter, rows, index],
  );
  function change(key: string, value: string) {
    setFilter({ ...filter, [key]: value });
    setPage(0);
  }
  const input =
    "w-full rounded-lg border border-slate-300 p-2 bg-white text-slate-800 text-sm";
  return (
    <div className="space-y-3 text-sm">
      <p>
        Chọn một chuỗi ba bước. Các giai đoạn có thể cần tách chất hoặc đổi môi
        trường. Đây là sơ đồ học tập.
      </p>
      {!index ? (
        <button
          className={input}
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setError(false);
            Promise.all([loadLocalCatalog(), loadSharedReactionChains()])
              .then(([idx, chainData]) => {
                setChains(chainData.chains || []);
                setIndex(idx);
              })
              .catch(() => setError(true))
              .finally(() => setLoading(false));
          }}
        >
          {loading ? "Đang tải 15.000 chuỗi & 11.000+ phản ứng…" : error ? "Thử lại" : "Mở chỉ mục chuỗi"}
        </button>
      ) : (
        <>
          {(
            [
              ["start", "Chất đầu", 0],
              ["middle", "Chất trung gian", 1],
              ["end", "Chất cuối", 3],
            ] as const
          ).map(([key, label, i]) => (
            <label key={key} className="block">
              {label}
              <input
                className={input}
                list={"bank-" + key}
                value={filter[key]}
                placeholder="Tất cả"
                onChange={(e) => change(key, e.target.value)}
              />
              <datalist id={"bank-" + key}>
                {[
                  ...new Set(
                    rows.flatMap((c) =>
                      i === 1 ? c.substances.slice(1, 3) : [c.substances[i]],
                    ),
                  ),
                ]
                  .sort()
                  .map((x) => (
                    <option key={x} value={x} />
                  ))}
              </datalist>
            </label>
          ))}
          <select
            aria-label="Chủ đề trong chuỗi"
            className={input}
            value={filter.topic}
            onChange={(e) => change("topic", e.target.value)}
          >
            <option value="">Mọi chủ đề</option>
            {topics.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <div role="status">
            {matches.length.toLocaleString("vi")} / {rows.length.toLocaleString("vi")} chuỗi ·{" "}
            <button
              className="underline"
              onClick={() => {
                setFilter({ start: "", middle: "", end: "", topic: "" });
                setPage(0);
              }}
            >
              Đặt lại
            </button>
          </div>
          {!matches.length && (
            <p>
              Thử bỏ một bộ lọc hoặc dùng tab tạo chuỗi để tìm đường đi dài
              khác.
            </p>
          )}
          {matches.slice(page, page + size).map((c, idx) => (
            <details
              key={c.id ?? `${c.substances.join("-")}-${idx}`}
              className="rounded-xl border p-3 space-y-3"
              data-chain-row=""
            >
              <summary className="cursor-pointer font-bold break-words">
                {c.substances.join(" → ")}
              </summary>
              {c.reactionIds.map((id, i) => {
                const r = index.byId.get(id)!;
                const edge = r.transfers.find(
                  (t) =>
                    t.from === c.substances[i] && t.to === c.substances[i + 1],
                );
                return (
                  <article key={i} className="space-y-1">
                    <strong>
                      {i + 1}. {r.topic_vi}
                    </strong>
                    <p className="font-mono break-words">{r.equation}</p>
                    <p>{r.conditions.description_vi}</p>
                    <p>{r.observation_vi}</p>
                    <p>{r.explanation_vi}</p>
                    <p>{edge?.workup}</p>
                  </article>
                );
              })}
              <button
                type="button"
                className="rounded-lg bg-indigo-600 text-white p-2"
                onClick={() => choose(c.substances.join(" → "))}
              >
                Phân tích chuỗi này
              </button>
            </details>
          ))}
          <div className="flex justify-between">
            <button disabled={!page} onClick={() => setPage(page - size)}>
              ← Trước
            </button>
            <button
              disabled={page + size >= matches.length}
              onClick={() => setPage(page + size)}
            >
              Tiếp →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
