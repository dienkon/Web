import { lazy, Suspense, useState } from "react";
import { composition } from "./composition.mjs";
const LocalIndex = lazy(() => import("./LocalIndex"));

export default function OfflineTools() {
  const [query, set] = useState(
    () =>
      new URLSearchParams(location.search).get("formula")?.slice(0, 160) || "",
  );
  const q = query.trim();
  const result = composition(q);
  return (
    <section
      className="panel"
      style={{
        padding: "1.25rem",
        marginBottom: "1rem",
        overflowWrap: "anywhere",
      }}
    >
      <h2>Tra cứu nhanh công thức &amp; kho phản ứng</h2>
      <form
        style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0" }}
        onSubmit={(e) => e.preventDefault()}
      >
        <input
          aria-label="Tra kho hóa học"
          style={{
            flex: "1 1 240px",
            minWidth: 0,
            padding: 10,
            borderRadius: 12,
            border: "1px solid #8494aa",
            color: "inherit",
            background: "transparent",
          }}
          value={query}
          maxLength={160}
          onChange={(e) => set(e.target.value)}
          placeholder="Công thức, tên chất hoặc chủ đề phản ứng"
        />
        {["NaCl", "CuSO4·5H2O", "C4H8O2"].map((x) => (
          <button
            key={x}
            type="button"
            className="text-button"
            onClick={() => set(x)}
          >
            {x}
          </button>
        ))}
      </form>
      {result && (
        <div>
          <b>{result.total} g/mol</b> · CIAAW 2024 ·{" "}
          {result.atoms
            .map(
              (x) =>
                x.symbol + " × " + x.count + " (" + x.percent.toFixed(2) + "%)",
            )
            .join(" · ")}{" "}
          <a
            className="text-button"
            href={
              "/tien-ich/dai-cuong/chuyen-doi-luong-chat/?formula=" +
              encodeURIComponent(result.formula)
            }
          >
            Dùng để tính số mol →
          </a>
        </div>
      )}
      {q && (
        <Suspense fallback={<p>Đang mở dữ liệu…</p>}>
          <LocalIndex key={q} query={q} choose={set} />
        </Suspense>
      )}
    </section>
  );
}
