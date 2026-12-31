import ToolBack from "./ToolBack";
import { useEffect, useMemo, useRef, useState } from "react";
import "./bank.css";
import { indexBank, searchBank } from "./bank-search.mjs";
const modules = import.meta.glob("../tien-ich/*/*/bank.mjs");
function apply({ values, tab, action, radio }) {
  if ("qd-mass" in values) document.getElementById("tab-quy-doi").click();
  if (tab) document.querySelector('[data-target="' + tab + '"]').click();
  if (radio)
    document
      .querySelectorAll('input[name="' + radio[0] + '"]')
      .forEach((el) => (el.checked = el.value === radio[1]));
  let last;
  for (const [id, value] of Object.entries(values)) {
    const el = document.getElementById(id);
    el.value = value;
    if (value !== "") last = el;
  }
  if ("qd-mass" in values) document.getElementById("qd-form").requestSubmit();
  else if (action)
    document.querySelector('[data-action="' + action + '"]').click();
  else if (last) last.dispatchEvent(new Event("input", { bubbles: true }));
  last?.scrollIntoView({ block: "center" });
}
export default function ToolBank({ title, subtitle }) {
  const modal = useRef(null);
  const [bank, set] = useState(null),
    [error, fail] = useState(false);
  const [practice, setPractice] = useState(false);
  const [query, search] = useState(() => (new URLSearchParams(location.search).get("bank") ?? "").slice(0,80)),
    [group, filter] = useState(""),
    [page, jump] = useState(0);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("bank")) void open();
  }, []);
  async function open() {
    modal.current.showModal();
    if (bank) return;
    fail(false);
    try {
      const path = location.pathname.replace(/index\.html$/, "");
      const { title, rows, description } =
        await modules[".." + path + "bank.mjs"]();
      set({
        title,
        rows,
        index: indexBank(rows),
        description,
        groups: [...new Set(rows.map((x) => x.group))].sort(),
      });
    } catch (e) {
      fail(true);
      console.error(e);
    }
  }
  const matches = useMemo(
    () => bank ? searchBank(bank.index, query, group) : [],
    [bank, query, group],
  );
  return (
    <div className="cd-tool-bank">
      <div className="cd-tool-head">
        <ToolBack />
        <div className="cd-tool-title-group">
          <strong>{title}</strong>
          {subtitle && <span className="cd-tool-subtitle">{subtitle}</span>}
        </div>
        <button type="button" className="bank-open" onClick={open}>
          Tra cứu ví dụ
        </button>
      </div>
      <dialog ref={modal} aria-label="Kho dữ liệu công cụ">
        <div className="bank-head">
          <button type="button" onClick={() => modal.current.close()}>
            Đóng ×
          </button>
          <h2>
            {bank?.title ||
              (error
                ? "Chưa mở được ví dụ. Vui lòng thử lại."
                : "Đang mở kho…")}
          </h2>
        </div>
        {bank && (
          <>
            <p>{bank.description}</p>
            <div className="bank-fields">
              <input
                type="search"
                aria-label="Tìm trong kho"
                placeholder="Từ khóa, công thức…"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  jump(0);
                }}
              />
              <select
                aria-label="Nhóm dữ liệu"
                value={group}
                onChange={(e) => {
                  filter(e.target.value);
                  jump(0);
                }}
              >
                <option value="">Tất cả nhóm</option>
                {bank.groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="bank-options">
              <label><input type="checkbox" checked={practice}
                onChange={e=>setPractice(e.target.checked)} /> Tự luyện · ẩn lời giải</label>
              {(query || group) && <button type="button" onClick={()=>{search("");filter("");jump(0);}}>Xóa lọc</button>}
            </div>
            <div className="bank-nav">
              <button
                type="button"
                disabled={!page}
                onClick={() => jump(page - 6)}
              >
                ← Trước
              </button>
              <span role="status">
                {matches.length ? page + 1 : 0}–
                {Math.min(page + 6, matches.length)} / {matches.length}
              </span>
              <button
                type="button"
                disabled={page + 6 >= matches.length}
                onClick={() => jump(page + 6)}
              >
                Tiếp →
              </button>
            </div>
            <div className="bank-rows" key={query + ":" + group + ":" + page}>
              {matches.slice(page, page + 6).map((r, i) => (
                <article key={i}>
                  <small>{r.group}</small>
                  <h3>{r.title}</h3>
                  {practice ? <details><summary>Xem lời giải</summary><p>{r.detail}</p></details> : <p>{r.detail}</p>}
                  {r.values && (
                    <button
                      type="button"
                      onClick={() => {
                        modal.current.close();
                        apply(r);
                      }}
                    >
                      Dùng mẫu này →
                    </button>
                  )}
                  {r.link && <a href={r.link}>Xem hồ sơ →</a>}
                </article>
              ))}
              {!matches.length && (
                <p>Không có kết quả. Hãy thử từ khóa khác hoặc đổi nhóm.</p>
              )}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
