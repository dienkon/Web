import { lazy, Suspense, useEffect, useState } from "react";
import { composition } from "./composition.mjs";
const LocalIndex = lazy(() => import("./LocalIndex"));
function Download() {
  const [message, set] = useState("Đang kiểm tra bộ nhớ…");
  const [downloading, setDownloading] = useState(false);
  const [busy, lock] = useState(true);
  async function send(action) {
    if (import.meta.env.DEV || !navigator.serviceWorker) {
      set("Tải gói trên bản build qua HTTPS hoặc localhost.");
      return;
    }
    lock(true);
    setDownloading(action === "tools-download");
    const channel = new MessageChannel();
    const timer = setTimeout(
      () => {
        channel.port1.close();
        set("Chưa nhận được phản hồi. Thử tải lại trang.");
        lock(false);
      },
      action === "tools-status" ? 12000 : 240000,
    );
    channel.port1.onmessage = ({ data }) => {
      if (data.progress) {
        set("Đã kiểm tra " + data.progress + "/" + data.total + " tệp");
        return;
      }
      clearTimeout(timer);
      channel.port1.close();
      lock(false);
      set(
        data.cancelled ? "Đã hủy tải." : data.error
          ? "Không tải được gói. Kiểm tra mạng và dung lượng trống rồi thử lại."
          : (data.incomplete ? "Gói thiếu tệp. Tải lại để sửa" : data.update ? "Đang dùng gói cũ. Có bản cập nhật" : data.ready ? "Sẵn sàng ngoại tuyến" : "Chưa tải") +
              " · " +
              (data.bytes / 1e6).toFixed(1) +
              " MB",
      );
    };
    try {
      const registration = await navigator.serviceWorker.ready;
      registration.active.postMessage(action, [channel.port2]);
    } catch {
      clearTimeout(timer);
      lock(false);
      set("Trình duyệt chưa cho phép lưu ngoại tuyến.");
    }
  }
  useEffect(() => {
    send("tools-status");
  }, []);
  return (
    <div>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() => {
          set("Đang tải…");
          send("tools-download");
        }}
      >
        Tải gói ngoại tuyến
      </button>{" "}
      {busy && downloading && (
        <button type="button" className="button" onClick={async () => {
          (await navigator.serviceWorker.ready).active?.postMessage("tools-cancel");
        }}>Hủy tải</button>
      )}
      <span role="status">{message}</span>
      <p>
        Gồm 22 tiện ích, tra cứu và cấu trúc cục bộ. Xác minh Gemini, PubChem và
        các ứng dụng lab cần kết nối riêng.
      </p>
    </div>
  );
}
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
      <h2>Kho hóa học ngoại tuyến</h2>
      <Download />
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
