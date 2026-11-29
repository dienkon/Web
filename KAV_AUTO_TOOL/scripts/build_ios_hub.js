/**
 * Builds:
 *  1. dist/KAV_Video_Only_iOS_v1.0.user.js (Dedicated iOS Safari Stay/Userscripts + Desktop Userscript)
 *  2. kav-video-pro/android-app/assets/kav_video_bridge.js & kav_video_bundle.js (for Native Android Video APK)
 *  3. ios/index.html (Mobile-first iOS Quick Installer: Stay/Userscripts 2-tap + 1-Tap Safari Bookmarklet!)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const vpSrc = path.join(ROOT, 'kav-video-pro', 'src');
const distDir = path.join(ROOT, 'dist');
const iosDir = path.join(ROOT, 'ios');
const vpAssets = path.join(ROOT, 'kav-video-pro', 'android-app', 'assets');

fs.mkdirSync(distDir, { recursive: true });
fs.mkdirSync(iosDir, { recursive: true });
fs.mkdirSync(vpAssets, { recursive: true });

const cssRaw = fs.readFileSync(path.join(vpSrc, 'video_overlay.css'), 'utf8');
const licenseJs = fs.readFileSync(path.join(vpSrc, 'license_guard.js'), 'utf8');
const curJs = fs.readFileSync(path.join(vpSrc, 'video_curriculum.js'), 'utf8');
const bridgeJs = fs.readFileSync(path.join(vpSrc, 'video_bridge.js'), 'utf8');
const ctrlJs = fs.readFileSync(path.join(vpSrc, 'video_controller.js'), 'utf8');

const styleInjector = `
(function () {
  function injectVpStyle() {
    if (document.getElementById('kav-vidpro-style')) return;
    var target = document.head || document.documentElement;
    if (!target) {
      document.addEventListener('DOMContentLoaded', injectVpStyle, { once: true });
      return;
    }
    var st = document.createElement('style');
    st.id = 'kav-vidpro-style';
    st.textContent = ${JSON.stringify(cssRaw)};
    target.appendChild(st);
  }
  injectVpStyle();
})();
`;

// 1. Android APK assets
fs.writeFileSync(path.join(vpAssets, 'kav_video_bridge.js'), bridgeJs, 'utf8');
fs.writeFileSync(
  path.join(vpAssets, 'kav_video_bundle.js'),
  `${styleInjector}\n${licenseJs}\n${curJs}\n${ctrlJs}\n`,
  'utf8'
);

// 2. iOS Safari Userscript (supports Stay 2, Userscripts on iOS App Store, plus Tampermonkey)
const iosUserScriptHeader = `// ==UserScript==
// @name         KAV Video Pro v1.1 (iOS Safari & Mobile) - Auto Xem Video Lớp 6–12 Chuẩn 100% KAV
// @namespace    https://vi.khanacademy.org/
// @version      1.1.0
// @description  Phiên bản tối ưu riêng cho iPhone/iPad (Safari Stay/Userscripts): Tự ép Chế độ Máy tính 1360px + luôn mở Sidebar tiến độ KAV, hỗ trợ đủ 770 video Lớp 6–12, Console theo dõi từng giây, x2 tắt tiếng & bảo vệ 1 Key / 1 Thiết bị.
// @author       KAV Video Pro
// @match        https://vi.khanacademy.org/*
// @match        https://www.khanacademy.org/*
// @match        https://*.khanacademy.org/*
// @inject-into  page
// @run-at       document-start
// @grant        none
// ==/UserScript==
`;

const fullIosUserScript = `${iosUserScriptHeader}\n${bridgeJs}\n${styleInjector}\n${licenseJs}\n${curJs}\n${ctrlJs}\n`;
const oldIosFile = path.join(iosDir, 'KAV_Video_Only_iOS_v1.0.user.js');
if (fs.existsSync(oldIosFile)) fs.unlinkSync(oldIosFile);
const iosUserScriptPath = path.join(distDir, 'KAV_Video_Only_iOS_v1.1.user.js');
fs.writeFileSync(iosUserScriptPath, fullIosUserScript, 'utf8');
fs.writeFileSync(path.join(iosDir, 'KAV_Video_Only_iOS_v1.1.user.js'), fullIosUserScript, 'utf8');

// 3. Build inline self-contained Safari Bookmarklet (base64 UTF-8 decoded into page so CSP external script-src never blocks it!)
const runtimeBundle = `${bridgeJs}\n${styleInjector}\n${licenseJs}\n${curJs}\n${ctrlJs}`;
const b64Payload = Buffer.from(runtimeBundle, 'utf8').toString('base64');
const bookmarkletHref =
  `javascript:(function(){try{var s=document.createElement('script');s.textContent=decodeURIComponent(escape(atob('${b64Payload}')));(document.head||document.documentElement).appendChild(s);}catch(e){alert('Loi khoi chay KAV iOS: '+e);}})();`;

const iosHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>KAV Video Pro cho iOS (iPhone & iPad) — Cài Đặt Nhanh</title>
  <style>
    :root {
      --bg: #0b1120;
      --card: #111827;
      --border: #334155;
      --text: #f8fafc;
      --muted: #94a3b8;
      --emerald: #10b981;
      --blue: #3b82f6;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: max(18px, env(safe-area-inset-top)) 16px max(28px, env(safe-area-inset-bottom));
      line-height: 1.5;
    }
    .wrap { max-width: 680px; margin: 0 auto; }
    .hero {
      background: linear-gradient(135deg, #064e3b 0%, #0f172a 100%);
      border: 1px solid #10b981;
      border-radius: 18px;
      padding: 20px;
      margin-bottom: 16px;
    }
    .hero h1 { font-size: 20px; font-weight: 800; color: #ecfdf5; margin-bottom: 6px; }
    .hero p { font-size: 13.5px; color: #a7f3d0; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 18px;
      margin-bottom: 14px;
    }
    .badge {
      display: inline-block;
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
      font-size: 11.5px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      margin-bottom: 8px;
    }
    h2 { font-size: 16px; margin-bottom: 8px; }
    ol { padding-left: 19px; color: #cbd5e1; font-size: 13.5px; margin-bottom: 14px; }
    ol li { margin-bottom: 7px; }
    .btn {
      display: block;
      width: 100%;
      text-align: center;
      text-decoration: none;
      background: var(--emerald);
      color: #022c22;
      font-weight: 800;
      font-size: 14.5px;
      padding: 13px 16px;
      border-radius: 12px;
      border: none;
      cursor: pointer;
      margin-bottom: 8px;
    }
    .btn.blue { background: var(--blue); color: #fff; }
    .note { font-size: 12px; color: var(--muted); margin-top: 6px; }
    .toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: #065f46;
      border: 1px solid #34d399;
      color: #fff;
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
      display: none;
      z-index: 9999;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>🍎 KAV Video Pro v1.1 — Bản Chuẩn iOS (Lớp 6 → Lớp 12)</h1>
      <p>Tự động chuyển sang <b>Chế độ Máy tính + Mở Sidebar tiến độ KAV</b> • Đủ <b>770 Video Lớp 6–12</b> • Xem <b>x2 Tắt tiếng 🔇</b> chuẩn <b>100% KAV</b> • Bảng <b>DS Video Lớp</b> & <b>Console 1s</b> • Bảo mật <b>1 Key / 1 Thiết bị</b>.</p>
    </div>

    <div class="card">
      <span class="badge">⭐ KHUYÊN DÙNG TRÊN IPHONE / IPAD (TỰ CHẠY MỌI LÚC)</span>
      <h2>Cách 1: Cài vào Safari thông qua App miễn phí "Stay" (App Store)</h2>
      <ol>
        <li>Tải ứng dụng miễn phí <b>Stay – Userscript Manager</b> (hoặc <b>Userscripts</b>) trên App Store của iPhone/iPad.</li>
        <li>Vào <b>Cài đặt iOS → Safari → Phần mở rộng (Extensions) → Bật Stay</b> và cấp quyền <i>"Cho phép"</i> trên <code>khanacademy.org</code>.</li>
        <li>Chạm nút bên dưới để <b>Copy toàn bộ mã iOS Userscript v1.1</b> → Mở app <b>Stay</b> → Bấm dấu <b>+ → New from Clipboard (Dán từ bộ nhớ tạm) → Save</b>.</li>
        <li>Mở <code>vi.khanacademy.org</code> bằng Safari → Đăng nhập tài khoản → Gửi <b>Mã Thiết Bị (KAVD-...)</b> để nhận Key kích hoạt và treo máy!</li>
      </ol>
      <button class="btn" id="btn-copy-userscript">📋 Chạm Để Copy Mã Userscript iOS v1.1 (Stay / Userscripts)</button>
      <a class="btn blue" href="KAV_Video_Only_iOS_v1.1.user.js" download="KAV_Video_Only_iOS_v1.1.user.js">⬇️ Tải File KAV_Video_Only_iOS_v1.1.user.js</a>
    </div>

    <div class="card">
      <span class="badge" style="background:rgba(59,130,246,0.18); color:#60a5fa;">⚡ KHÔNG CẦN CÀI APP TỪ APP STORE</span>
      <h2>Cách 2: Dấu trang thông minh Safari (1-Tap Bookmarklet)</h2>
      <ol>
        <li>Chạm nút bên dưới để <b>Copy mã Dấu trang thông minh</b>.</li>
        <li>Trên Safari iPhone/iPad, lưu trang bất kỳ vào <b>Dấu trang (Bookmark)</b>, đặt tên là <code>▶ Chạy KAV x2</code>.</li>
        <li>Nhấn giữ dấu trang vừa tạo → chọn <b>Sửa (Edit)</b> → Xóa địa chỉ URL cũ và <b>Dán</b> đoạn mã vừa copy vào → Lưu.</li>
        <li>Mở khóa học bất kỳ từ Lớp 6 đến Lớp 12 trên <code>vi.khanacademy.org</code>, bấm vào dấu trang <code>▶ Chạy KAV x2</code> 1 lần duy nhất — công cụ sẽ tự ép Desktop, mở Sidebar và chạy xuyên suốt toàn bộ video trong lớp!</li>
      </ol>
      <button class="btn blue" id="btn-copy-bookmarklet">⚡ Copy Mã Bookmarklet Safari 1 Chạm</button>
      <p class="note">Mẹo treo đêm trên iPhone: Tool đã tích hợp sẵn bộ giữ sáng màn hình WebKit + chế độ Màn đêm OLED (🌙) giúp máy chạy êm, mát và không tự khóa màn hình.</p>
    </div>
  </div>

  <div class="toast" id="toast">✅ Đã sao chép vào bộ nhớ tạm!</div>

  <script>
    const USERSCRIPT_CODE = ${JSON.stringify(fullIosUserScript)};
    const BOOKMARKLET_CODE = ${JSON.stringify(bookmarkletHref)};

    function copyStr(str, msg) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(str).then(() => toast(msg)).catch(() => fallbackCopy(str, msg));
      } else {
        fallbackCopy(str, msg);
      }
    }
    function fallbackCopy(str, msg) {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast(msg);
    }
    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      setTimeout(() => { el.style.display = 'none'; }, 2500);
    }

    document.getElementById('btn-copy-userscript').addEventListener('click', () => {
      copyStr(USERSCRIPT_CODE, '✅ Đã Copy mã Userscript iOS! Mở app Stay → Dán & Lưu.');
    });
    document.getElementById('btn-copy-bookmarklet').addEventListener('click', () => {
      copyStr(BOOKMARKLET_CODE, '⚡ Đã Copy Bookmarklet Safari iOS!');
    });
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(iosDir, 'index.html'), iosHtml, 'utf8');
console.log('[OK] Built dist/KAV_Video_Only_iOS_v1.1.user.js, Android Video assets, and ios/index.html');
