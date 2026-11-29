/**
 * KAV Pro v7.3 — Firestore-Linked Strict 1-Key-1-Device License Guard
 * Connects directly to DkTEST Firestore API (https://dk-test-v3.vercel.app/api/kav-keys/*)
 * Enforces 100% 1-Key = 1-Device across PC Extension, Userscript, and Native Android APK.
 */
(function (root) {
  'use strict';

  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const STORAGE_LICENSE_KEY = 'kavPro_firestoreLicense_v73';
  const STORAGE_DEVICE_ID_KEY = 'kavPro_deviceId_v73';
  const STORAGE_API_BASE_KEY = 'kavPro_dktestApiBase_v73';
  const DEFAULT_DKTEST_ORIGIN = 'https://dk-test-v3.vercel.app';
  const BUY_KEY_PATH = '/student/kav-keys';
  const REVERIFY_INTERVAL_MS = 10 * 60 * 1000; // Re-verify live with Firestore every 10 minutes

  function kavMixHash64Hex(inputStr) {
    let h1 = 0x811c9dc5;
    let h2 = 0xcbf29ce4;
    for (let i = 0; i < inputStr.length; i++) {
      const c = inputStr.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + ((i * 0x9e3779b9) | 0);
      h2 = Math.imul(h2, 0x85ebca6b);
      h1 ^= h2 >>> 13;
      h2 ^= h1 >>> 15;
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b);
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35);
    h1 ^= h2 >>> 16;
    h2 ^= h1 >>> 16;
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function hexToDeviceCode(hex) {
    let v1 = parseInt(hex.slice(0, 8), 16) >>> 0;
    let v2 = parseInt(hex.slice(8, 16), 16) >>> 0;
    let s1 = '';
    let s2 = '';
    for (let i = 0; i < 4; i++) {
      s1 += ALPHABET[v1 & 31];
      v1 >>>= 5;
      s2 += ALPHABET[v2 & 31];
      v2 >>>= 5;
    }
    return 'KAVD-' + s1 + '-' + s2;
  }

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) {
      return '';
    }
  }

  function writeCookie(name, val) {
    try {
      document.cookie = name + '=' + encodeURIComponent(val) + '; path=/; max-age=315360000; SameSite=Lax';
    } catch (_) {}
  }

  function getHardwareFingerprintSeed() {
    const parts = [];
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hw = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hw && hw.length >= 6) return 'ANDROID_HW|' + hw;
      }
    } catch (_) {}

    try {
      parts.push(navigator.platform || '');
      parts.push(String(navigator.hardwareConcurrency || ''));
      parts.push(String(navigator.maxTouchPoints || ''));
      const sw = (root.screen && root.screen.width) || 0;
      const sh = (root.screen && root.screen.height) || 0;
      parts.push(Math.min(sw, sh) + 'x' + Math.max(sw, sh) + '@' + (root.devicePixelRatio || 1));
      parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const canvas = document.createElement('canvas');
        const gl = canvas && typeof canvas.getContext === 'function'
          ? (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
          : null;
        if (gl) {
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          if (dbg) {
            parts.push(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '');
            parts.push(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          }
        }
      }
    } catch (_) {}
    return parts.join('|');
  }

  function computeCurrentHwDigest() {
    return kavMixHash64Hex('KAV_HW_DIGEST_v73|' + getHardwareFingerprintSeed());
  }

  function detectAppKind() {
    try {
      if (root.KAVNativeAndroid) return 'android_apk';
      if (typeof chrome !== 'undefined' && chrome?.runtime?.id) return 'chrome_extension';
      if (typeof GM_xmlhttpRequest === 'function') return 'userscript';
    } catch (_) {}
    return 'web';
  }

  function getApiBase() {
    try {
      const override = root.__KAV_DKTEST_API_BASE__ || localStorage.getItem(STORAGE_API_BASE_KEY) || '';
      if (override && /^https?:\/\//i.test(override)) return override.replace(/\/+$/, '');
    } catch (_) {}
    return DEFAULT_DKTEST_ORIGIN;
  }

  function getBuyKeyUrl() {
    return getApiBase() + BUY_KEY_PATH;
  }

  let cachedDeviceId = '';

  async function getOrCreateDeviceId() {
    if (cachedDeviceId) return cachedDeviceId;

    // 1. Native Android APK Hardware ID (Settings.Secure.ANDROID_ID -> 100% persistent per phone!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hwId = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hwId && hwId.length >= 6) {
          cachedDeviceId = hexToDeviceCode(kavMixHash64Hex('ANDROID_HW_v73|' + hwId));
          try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
          return cachedDeviceId;
        }
      }
    } catch (_) {}

    // 2. Check chrome.storage.local -> localStorage -> cookie
    let existing = '';
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        existing = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_DEVICE_ID_KEY], (r) => res(r?.[STORAGE_DEVICE_ID_KEY] || ''));
        });
      }
    } catch (_) {}

    if (!existing) {
      try { existing = localStorage.getItem(STORAGE_DEVICE_ID_KEY) || ''; } catch (_) {}
    }
    if (!existing) {
      existing = readCookie(STORAGE_DEVICE_ID_KEY);
    }

    if (/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) {
      cachedDeviceId = existing;
    } else {
      const randSalt = Math.random().toString(36).slice(2) + '-' + Date.now();
      const fpHex = kavMixHash64Hex(getHardwareFingerprintSeed() + '|' + randSalt);
      cachedDeviceId = hexToDeviceCode(fpHex);
    }

    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_DEVICE_ID_KEY]: cachedDeviceId });
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
    writeCookie(STORAGE_DEVICE_ID_KEY, cachedDeviceId);

    return cachedDeviceId;
  }

  function normalizeKeyCode(rawInput) {
    const cleaned = String(rawInput || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    const prefixed = cleaned.match(/^(KAV[PV]-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})(?:-[A-Z0-9]{6})?$/);
    if (prefixed) return prefixed[1];
    const alnum = cleaned.replace(/-/g, '');
    if (/^KAV[PV][A-Z0-9]{12}$/.test(alnum)) {
      return alnum.slice(0, 4) + '-' + alnum.slice(4, 8) + '-' + alnum.slice(8, 12) + '-' + alnum.slice(12, 16);
    }
    return cleaned;
  }

  function isValidKeyFormat(key) {
    return /^KAV[PV]-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(
      key
    );
  }

  async function postDkTestJson(path, payload) {
    const url = getApiBase() + path;
    const bodyStr = JSON.stringify(payload || {});

    // 1. Chrome Extension background proxy (zero CSP/CORS blocks on Khan Academy!)
    try {
      if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage && chrome?.runtime?.id) {
        const bgRes = await new Promise((resolve) => {
          chrome.runtime.sendMessage(
            { type: 'KAV_DKTEST_FETCH', url, method: 'POST', body: bodyStr },
            (resp) => {
              if (chrome.runtime.lastError) return resolve(null);
              resolve(resp || null);
            }
          );
        });
        if (bgRes && typeof bgRes.status === 'number') {
          return bgRes;
        }
      }
    } catch (_) {}

    // 2. Native Android APK Java HttpURLConnection bridge (100% bypasses WebView CSP/CORS!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.nativePostJson === 'function') {
        const rawResp = root.KAVNativeAndroid.nativePostJson(url, bodyStr);
        if (rawResp && typeof rawResp === 'string') {
          const parsed = JSON.parse(rawResp);
          if (parsed && typeof parsed.status === 'number') {
            return parsed;
          }
        }
      }
    } catch (_) {}

    // 3. Userscript GM_xmlhttpRequest (bypasses site CSP in Tampermonkey/Violentmonkey/Safari)
    if (typeof GM_xmlhttpRequest === 'function') {
      return await new Promise((resolve) => {
        try {
          GM_xmlhttpRequest({
            method: 'POST',
            url,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            data: bodyStr,
            timeout: 15000,
            onload: (r) => {
              let data = null;
              try { data = JSON.parse(r.responseText || '{}'); } catch (_) {}
              resolve({ ok: r.status >= 200 && r.status < 300, status: r.status, data });
            },
            onerror: () => resolve({ ok: false, status: 0, networkError: true, data: null }),
            ontimeout: () => resolve({ ok: false, status: 0, networkError: true, data: null })
          });
        } catch (_) {
          resolve({ ok: false, status: 0, networkError: true, data: null });
        }
      });
    }

    // 3. Direct fetch (Android APK WebView, Popup, Tests)
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: bodyStr,
        cache: 'no-store'
      });
      const data = await resp.json().catch(() => null);
      return { ok: resp.ok, status: resp.status, data };
    } catch (_) {
      return { ok: false, status: 0, networkError: true, data: null };
    }
  }

  async function saveLicenseRecord(rec) {
    const raw = JSON.stringify(rec);
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_LICENSE_KEY]: rec }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_LICENSE_KEY, raw); } catch (_) {}
    writeCookie(STORAGE_LICENSE_KEY, raw);
  }

  async function clearSavedLicense() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.remove([STORAGE_LICENSE_KEY], r));
      }
    } catch (_) {}
    try { localStorage.removeItem(STORAGE_LICENSE_KEY); } catch (_) {}
    try { document.cookie = STORAGE_LICENSE_KEY + '=; path=/; max-age=0; SameSite=Lax'; } catch (_) {}
  }

  async function loadRawLicenseRecord() {
    let rec = null;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        rec = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_LICENSE_KEY], (r) => res(r?.[STORAGE_LICENSE_KEY] || null));
        });
      }
    } catch (_) {}
    if (!rec) {
      try {
        const s = localStorage.getItem(STORAGE_LICENSE_KEY) || readCookie(STORAGE_LICENSE_KEY);
        if (s) rec = JSON.parse(s);
      } catch (_) {}
    }
    return rec;
  }

  function maskKey(k) {
    const s = String(k || '');
    return s.length >= 19 ? s.slice(0, 9) + '-****-' + s.slice(-4) : s;
  }

  /**
   * Activates a key directly against DkTEST Firestore API (atomic 1-Key = 1-Device bind).
   */
  async function activateWithKey(rawInputKey) {
    const deviceId = await getOrCreateDeviceId();
    const key = normalizeKeyCode(rawInputKey);
    if (!isValidKeyFormat(key)) {
      return {
        ok: false,
        deviceId,
        reason: '❌ Định dạng Key không đúng! Nhập đúng dạng KAVP-XXXX-XXXX-XXXX mua tại DkTEST (15.000đ).'
      };
    }

    const res = await postDkTestJson('/api/kav-keys/activate', {
      key,
      deviceId,
      deviceInfo: {
        platform: (typeof navigator !== 'undefined' && navigator.platform) || 'unknown',
        ua: (typeof navigator !== 'undefined' && String(navigator.userAgent || '').slice(0, 180)) || '',
        appKind: detectAppKind()
      }
    });

    if (res.networkError || res.status === 0) {
      return {
        ok: false,
        deviceId,
        reason: '❌ Không kết nối được tới máy chủ Firestore DkTEST. Vui lòng kiểm tra mạng Internet và thử lại!'
      };
    }

    if (!res.ok || !res.data || res.data.ok !== true) {
      const msg =
        res.data?.reason ||
        res.data?.message ||
        '❌ Key không hợp lệ hoặc đã được kích hoạt trên thiết bị khác!';
      return { ok: false, deviceId, code: res.data?.error || 'activation_failed', reason: msg };
    }

    const now = Date.now();
    const record = {
      key,
      maskedKey: maskKey(key),
      deviceId,
      hwDigest: computeCurrentHwDigest(),
      leaseToken: String(res.data.leaseToken || ''),
      ownerName: String(res.data.ownerName || 'Thành viên DkTEST'),
      boundAt: String(res.data.boundAt || new Date().toISOString()),
      activatedAt: now,
      lastVerifiedAt: now
    };
    await saveLicenseRecord(record);

    return {
      ok: true,
      activated: true,
      key,
      maskedKey: record.maskedKey,
      deviceId,
      ownerName: record.ownerName,
      boundAt: record.boundAt
    };
  }

  /**
   * Verifies current device's saved license against hardware digest AND live DkTEST Firestore API.
   * Rejects immediately if storage was copied to another device OR key was revoked/rebound in Firestore!
   */
  async function checkSavedLicense({ forceOnline = false } = {}) {
    const deviceId = await getOrCreateDeviceId();
    const rec = await loadRawLicenseRecord();
    if (!rec || !rec.key || !rec.leaseToken) {
      return { ok: false, activated: false, deviceId };
    }

    if (rec.deviceId !== deviceId) {
      await clearSavedLicense();
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: '❌ Phát hiện dữ liệu Key từ thiết bị khác (' + rec.deviceId + '). Mỗi thiết bị cần 1 Key riêng!'
      };
    }

    const curHw = computeCurrentHwDigest();
    if (rec.hwDigest && rec.hwDigest !== curHw) {
      await clearSavedLicense();
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: '❌ Phát hiện thay đổi phần cứng / sao chép dữ liệu sang máy khác! Vui lòng kích hoạt lại Key.'
      };
    }

    const needsOnlineCheck =
      forceOnline || !rec.lastVerifiedAt || Date.now() - Number(rec.lastVerifiedAt) >= REVERIFY_INTERVAL_MS;

    if (needsOnlineCheck) {
      const res = await postDkTestJson('/api/kav-keys/verify', {
        key: rec.key,
        deviceId
      });

      if (!res.networkError && res.status > 0) {
        if (!res.ok || !res.data || res.data.ok !== true) {
          await clearSavedLicense();
          return {
            ok: false,
            activated: false,
            deviceId,
            code: res.data?.error || 'verify_failed',
            reason:
              res.data?.reason ||
              res.data?.message ||
              '❌ Key đã bị thu hồi hoặc gắn cho thiết bị khác trên Firestore DkTEST!'
          };
        }
        rec.lastVerifiedAt = Date.now();
        if (res.data.leaseToken) rec.leaseToken = String(res.data.leaseToken);
        if (res.data.ownerName) rec.ownerName = String(res.data.ownerName);
        await saveLicenseRecord(rec);
      }
    }

    return {
      ok: true,
      activated: true,
      deviceId,
      key: rec.key,
      maskedKey: rec.maskedKey || maskKey(rec.key),
      ownerName: rec.ownerName || 'Thành viên DkTEST',
      boundAt: rec.boundAt || ''
    };
  }

  const KAVLicenseGuard = {
    getOrCreateDeviceId,
    activateWithKey,
    checkSavedLicense,
    clearSavedLicense,
    normalizeKeyCode,
    isValidKeyFormat,
    getApiBase,
    getBuyKeyUrl,
    STORAGE_LICENSE_KEY,
    STORAGE_DEVICE_ID_KEY
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVLicenseGuard;
  }
  root.KAVLicenseGuard = KAVLicenseGuard;
})(typeof globalThis !== 'undefined' ? globalThis : window);
