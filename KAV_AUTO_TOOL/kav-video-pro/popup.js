(async function () {
  const FIRST_VID =
    'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-increasing-interval-given-derivative';
  const COURSE_URL = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam';

  const statusEl = document.getElementById('lic-status');
  if (window.KAVLicenseGuard) {
    const info = await window.KAVLicenseGuard.checkSavedLicense();
    if (info.activated) {
      statusEl.innerHTML = `✅ <b>Đã kích hoạt Key #${info.keyNumber}</b><br/>Mã thiết bị: <code>${info.deviceId}</code>`;
    } else {
      statusEl.innerHTML = `🔒 <b>Chưa kích hoạt</b> — Mở tab Khan Academy để nhập Key.<br/>Mã thiết bị: <code>${info.deviceId}</code>`;
    }
  }

  async function navTo(url) {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs[0] && tabs[0].url && tabs[0].url.includes('khanacademy.org')) {
      await chrome.tabs.update(tabs[0].id, { url });
    } else {
      await chrome.tabs.create({ url });
    }
    window.close();
  }

  document.getElementById('open-first-vid').addEventListener('click', () => navTo(FIRST_VID));
  document.getElementById('open-course').addEventListener('click', () => navTo(COURSE_URL));
})();
