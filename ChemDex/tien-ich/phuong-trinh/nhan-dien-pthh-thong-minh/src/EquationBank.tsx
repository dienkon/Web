import { useEffect, useMemo, useState } from "react";
import { loadSharedReactionCatalog } from "../../../../shared/chemistry/catalog-loader.mjs";
import type { ReactionCatalog } from "../../../../shared/chemistry/reaction-catalog.mjs";

export default function EquationBank({
  choose,
}: {
  choose: (s: string) => void;
}) {
  const [catalog, setCatalog] = useState<ReactionCatalog | null>(null);
  const [error, setError] = useState(false);
  const [topic, select] = useState("");
  const [query, search] = useState("");
  const [offset, set] = useState(0);

  useEffect(() => {
    let active = true;
    loadSharedReactionCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const topics = useMemo(
    () =>
      catalog
        ? [...new Set(catalog.entries.map((x) => x.topic_vi))].sort()
        : [],
    [catalog],
  );

  const rows = useMemo(() => {
    if (!catalog) return [];
    const q = query.trim();
    return catalog.entries.filter(
      (r) =>
        (!topic || r.topic_vi === topic) &&
        (!q ||
          [...r.reactants, ...r.products].some(
            (p) => p.formula === q || p.formula.toLowerCase().includes(q.toLowerCase()),
          )),
    );
  }, [catalog, topic, query]);

  if (error) {
    return <p className="text-sm text-rose-600 mt-3">Không thể tải kho phương trình đối chiếu.</p>;
  }
  if (!catalog) {
    return <p className="text-sm text-slate-500 mt-3">Đang tải kho 11.000+ phương trình chuẩn…</p>;
  }

  return (
    <div className="space-y-3 mt-3 text-sm">
      <p>
        Chọn một phương trình trong kho {catalog.entries.length.toLocaleString("vi")} phản ứng để so với văn bản nhận dạng. Khi nạp mẫu, các hệ
        số được bỏ để thử cân bằng lại.
      </p>
      <input
        className="border rounded p-2 w-full"
        placeholder="Lọc theo công thức (VD: KMnO4, Cu, FeCl3)"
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
      <p>{rows.length.toLocaleString("vi")} phương trình</p>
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
