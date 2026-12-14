import { useState } from "react";
import catalog from "../../../../shared/reaction-catalog.generated.json";
const topics = [...new Set(catalog.entries.map((x) => x.topic_vi))].sort();
export default function EquationBank({
  choose,
}: {
  choose: (s: string) => void;
}) {
  const [topic, select] = useState("");
  const [query, search] = useState("");
  const [offset, set] = useState(0);
  const rows = catalog.entries.filter(
    (r) =>
      (!topic || r.topic_vi === topic) &&
      (!query ||
        [...r.reactants, ...r.products].some(
          (p) => p.formula === query.trim(),
        )),
  );
  return (
    <div className="space-y-3 mt-3 text-sm">
      <p>
        Chọn một phương trình để so với văn bản nhận dạng. Khi nạp mẫu, các hệ
        số được bỏ để thử cân bằng lại.
      </p>
      <input
        className="border rounded p-2 w-full"
        placeholder="Lọc theo công thức"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          set(0);
        }}
      />
      <select
        className="border rounded p-2 w-full"
        aria-label="Lọc loại phương trình"
        value={topic}
        onChange={(e) => {
          select(e.target.value);
          set(0);
        }}
      >
        <option value="">Mọi chủ đề</option>
        {topics.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <p>{rows.length} phương trình</p>
      {rows.slice(offset, offset + 4).map((r) => (
        <div className="border-t py-2" key={r.id}>
          <b>{r.equation}</b>
          <p>
            {r.topic_vi} · {r.explanation_vi}
          </p>
          <button
            type="button"
            className="font-semibold text-indigo-600"
            onClick={() =>
              choose(
                [r.reactants, r.products]
                  .map((side) => side.map((x) => x.formula).join(" + "))
                  .join(" -> "),
              )
            }
          >
            Nạp mẫu chưa cân bằng
          </button>
        </div>
      ))}
      <button disabled={!offset} onClick={() => set(offset - 4)}>
        ← Trước
      </button>{" "}
      ·{" "}
      <button
        disabled={offset + 4 >= rows.length}
        onClick={() => set(offset + 4)}
      >
        Tiếp →
      </button>
    </div>
  );
}
