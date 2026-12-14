import { nav } from "../../js/periodic.js";
export default function Article() {
  return (
    <>
      <div
        id="view-nodata"
        className="hidden h-full flex items-center justify-center p-6 fade-in"
      >
        <div className="text-center glass p-10 rounded-2xl max-w-md border border-slate-700">
          <i className="fa-solid fa-eye-slash text-6xl text-slate-500 mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">
            Thông tin bị ẩn
          </h2>
          <p className="text-slate-400 mb-6">
            Dữ liệu chi tiết về nguyên tố
            <span
              id="nodata-name"
              className="font-bold text-blue-400 text-lg"
            />
            hiện chưa được cập nhật trong phiên bản này.
          </p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => nav("view-periodic")}
              className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg transition-colors"
            >
              <i className="fa-solid fa-arrow-left mr-2" /> Quay lại
            </button>
          </div>
        </div>
      </div>

      <div id="view-details" className="hidden min-h-full fade-in pb-10">
        <div
          id="detail-hero"
          className="relative pt-10 pb-16 px-6 md:px-12 border-b border-slate-700/50 overflow-hidden"
        ></div>

        <div className="max-w-7xl mx-auto px-4 md:px-6 mt-8 flex flex-col lg:flex-row gap-8 relative">
          <div className="element-contents-wrap lg:w-1/4 shrink-0 min-w-0">
            <details
              id="element-contents"
              className="glass p-4 rounded-2xl sticky top-6 border border-slate-700/80"
            >
              <summary className="text-base font-bold text-white cursor-pointer">
                <i className="fa-solid fa-list text-blue-400" /> Mục lục bài
                viết
              </summary>
              <ul
                className="space-y-1 text-sm text-slate-400"
                id="article-toc"
                style={{ marginTop: "12px" }}
              >
                <li>
                  <a
                    href="#sec-general"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    1. Thông tin chung
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-history"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    2. Lịch sử khám phá
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-structure"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    3. Cấu tạo
                  </a>
                </li>

                <li>
                  <a
                    href="#sec-properties"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    4. Tính chất
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-preparation"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    5. Điều chế
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-recognition"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    6. Nhận biết
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-reactions"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    7. Phương trình
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-applications"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    8. Ứng dụng thực tế
                  </a>
                </li>

                <li>
                  <a
                    href="#sec-overview"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    9. Tổng quan
                  </a>
                </li>
                <li>
                  <a
                    href="#sec-notes"
                    className="block py-2 px-3 rounded-lg toc-link border-l-2 border-transparent"
                  >
                    10. Ghi chú cá nhân
                  </a>
                </li>
              </ul>
              <button
                onClick={() => nav("view-periodic")}
                className="mt-6 w-full py-2 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
              >
                <i className="fa-solid fa-table-cells" /> Về bảng tuần hoàn
              </button>
            </details>
          </div>

          <div className="flex-1 min-w-0 flex flex-col">
            <div className="space-y-12" id="article-content"></div>

            <div
              className="mt-16 pt-8 border-t border-slate-700/50 flex justify-between items-center"
              id="nav-buttons-container"
            ></div>
          </div>
        </div>
      </div>
    </>
  );
}
