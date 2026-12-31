import { useRef, useState } from "react";
import { tools } from "../platform/catalog.js";
import { indexBank, searchBank } from "./bank-search.mjs";
import "./bank-directory.css";

const banks = import.meta.glob("../tien-ich/*/*/bank.mjs");
const entries = tools.flatMap(tool => {
  const load = banks[".." + tool.href + "bank.mjs"];
  return load ? [{ tool, load }] : [];
});
const number = value => value.toLocaleString("vi");

export default function BankDirectory() {
  const input = useRef(null);
  const run = useRef(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function search(event) {
    event.preventDefault();
    const id = ++run.current;
    const query = input.current.value.trim();
    setBusy(true);
    const items = [];
    // Large equation banks are loaded only on explicit search. Index one at
    // a time so that a phone never retains all normalized catalogs together.
    for (const { tool, load } of entries) {
      if (id !== run.current) return;
      try {
        const { rows } = await load();
        const matches = query ? searchBank(indexBank(rows), query) : rows;
        if (matches.length) items.push({ tool, count: matches.length, title: matches[0].title });
      } catch {
        items.push({ tool, count: 0, unavailable: true });
      }
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    if (id !== run.current) return;
    setResult({ query, items });
    setBusy(false);
  }

  return <section className="panel bank-directory" aria-label="Tìm trong các kho">
    <div>
      <h2>Kho ví dụ và bài tập</h2>
      <p className="muted">Tra cùng lúc {entries.length} kho. Để trống để xem toàn bộ.</p>
    </div>
    <form onSubmit={search}>
      <input ref={input} type="search" aria-label="Tìm ví dụ trong các kho" maxLength={80}
        placeholder="AgCl, pha loãng, ΔG…" />
      <button className="button primary">{busy ? "Đang tìm…" : "Tra kho"}</button>
    </form>
    {result && <div className="bank-hits" aria-busy={busy}>
      <div className="bank-summary">
        <strong role="status">{number(result.items.reduce((n, item) => n + item.count, 0))} kết quả
          {result.query && " cho “" + result.query + "”"}</strong>
        <button className="text-button" onClick={() => { run.current++; setBusy(false); setResult(null); }}>Thu gọn</button>
      </div>
      {!result.items.length && <p>Thử công thức, tên chất hoặc chủ đề khác.</p>}
      {result.items.map(({ tool, count, title, unavailable }) =>
        <a key={tool.href} href={tool.href + "?bank=" + encodeURIComponent(result.query)}>
          <b>{tool.title}</b>
          <span>{unavailable ? "Chưa tải được kho" : number(count) + " mẫu →"}</span>
          {title && <small>{title}</small>}
        </a>
      )}
    </div>}
  </section>;
}
