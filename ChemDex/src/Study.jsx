import bank from "../shared/study-questions.json";
import gdpt from "../shared/study-gdpt2018.json";
import Workspace from "./Workspace";
import { useLayoutEffect } from "react";
import { mountStudy } from "../platform/study.js";
export default function Study() {
  useLayoutEffect(mountStudy, []);
  return (
    <Workspace title="Ôn tập hóa học">
      <section className="hero">
        <div>
          <div className="eyebrow">ÔN TẬP &amp; THI THỬ CHUẨN GDPT 2018</div>
          <h1>Luyện chắc kiến thức, sẵn sàng mọi dạng đề mới.</h1>
          <p>
            Đầy đủ 3 định dạng đề Bộ GD&amp;ĐT (Trắc nghiệm 4 lựa chọn, Đúng/Sai
            4 ý, Trả lời ngắn), đấu tốc độ 1v1 và hệ thống tự động thống kê lỗ
            hổng kiến thức.
          </p>
        </div>
        <div className="hero-stat">
          <strong>
            {bank.length + gdpt.trueFalse.length + gdpt.shortAnswer.length}
          </strong>
          <span>CÂU HỎI CÓ LỜI GIẢI</span>
          <div className="hero-stat-sub">
            3 định dạng GDPT 2018 · Lưu tiến độ tự động
          </div>
        </div>
      </section>

      <div
        className="structure-mode-tabs"
        role="tablist"
        aria-label="Chế độ ôn tập"
      >
        <button
          type="button"
          className="mode-tab"
          role="tab"
          data-study-tab="mcq"
        >
          📘 Phần I · Trắc nghiệm ({bank.length})
        </button>
        <button
          type="button"
          className="mode-tab"
          role="tab"
          data-study-tab="tf"
        >
          ✅ Phần II · Đúng/Sai 4 ý ({gdpt.trueFalse.length}){" "}
          <span className="mode-tab-pill">GDPT 2018</span>
        </button>
        <button
          type="button"
          className="mode-tab"
          role="tab"
          data-study-tab="sa"
        >
          🔢 Phần III · Trả lời ngắn ({gdpt.shortAnswer.length})
        </button>
        <button
          type="button"
          className="mode-tab"
          role="tab"
          data-study-tab="duel"
        >
          ⚔️ Đấu 1v1 ChemBot
        </button>
        <button
          type="button"
          className="mode-tab"
          role="tab"
          data-study-tab="mock"
        >
          📝 Thi thử thang 10
        </button>
      </div>

      <div id="weakness-banner"></div>
      <div id="study-workspace"></div>
    </Workspace>
  );
}
