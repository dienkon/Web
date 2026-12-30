import ToolBack from "./ToolBack";

export default function Workspace({ title, children }) {
  return (
    <>
      <a className="skip" href="#main">
        Chuyển đến nội dung
      </a>
      <header id="site-header">
        <span className="shell-breadcrumb">
          {title === "Cấu trúc 3D" ? <ToolBack /> : "ChemDex"}{" "}
          <span>/</span> {title}
        </span>
        <a className="shell-home" href="/">
          Bảng tuần hoàn ↗
        </a>
      </header>
      <main className="page" id="main">
        <div id="app">{children}</div>
      </main>
      <footer>
        <span>CHEMDEX · KHÁM PHÁ HÓA HỌC QUA TƯƠNG TÁC</span>
        <span>Dữ liệu có nguồn · Học tập mở</span>
      </footer>
    </>
  );
}
