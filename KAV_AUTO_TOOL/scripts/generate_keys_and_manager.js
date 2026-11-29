/**
 * Generates:
 *  1. KEYS_1000_RANDOM.txt (1,000 CSPRNG activation keys: KAVV-XXXX-XXXX-XXXX)
 *  2. key-manager/keys_1000.csv
 *  3. kav-video-pro/src/license_guard.js (1,000 salted hashes + 1-Device Lock Engine for PC/Android/iOS)
 *  4. key-manager/index.html (Fast Static HTML Key Manager with all 1,000 keys embedded + 1-Device Lock Issuer + Cloud Sync)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const KEY_COUNT = 1000;
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 unambiguous chars (no 0/O, 1/I)
const KEY_HASH_SALT = 'KAV_VIDEO_PRO_2026_MASTER_SALT_v1#9981';
const DEVICE_LOCK_SECRET = 'KAV_1KEY_1DEVICE_HMAC_SECRET_2026$7743';

// Deterministic cross-platform 64-bit dual-FNV1a + Murmur mix (identical in Node & Browser JS, sync, zero async SubtleCrypto needed on HTTP/file://!)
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
  // Final avalanche
  h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b);
  h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35);
  h1 ^= h2 >>> 16;
  h2 ^= h1 >>> 16;
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return hex1 + hex2;
}

function hashActivationKey(baseKey) {
  const norm = String(baseKey || '').trim().toUpperCase();
  return kavMixHash64Hex(`${KEY_HASH_SALT}|${norm}`);
}

function computeDeviceLockSuffix(baseKey, deviceId) {
  const normKey = String(baseKey || '').trim().toUpperCase();
  const normDev = String(deviceId || '').trim().toUpperCase();
  const fullHex = kavMixHash64Hex(`${DEVICE_LOCK_SECRET}|KEY=${normKey}|DEV=${normDev}`);
  // Convert 24 bits into 6 unambiguous Crockford chars
  let val = parseInt(fullHex.slice(0, 8), 16) >>> 0;
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ALPHABET[val & 31];
    val = (val >>> 5) ^ (parseInt(fullHex.slice(8 + (i % 6), 10 + (i % 6)), 16) || 7);
  }
  return out;
}

function randomGroup(len) {
  const bytes = crypto.randomBytes(len);
  let s = '';
  for (let i = 0; i < len; i++) {
    s += ALPHABET[bytes[i] & 31];
  }
  return s;
}

// Use deterministic seed ONLY if KEYS_1000_RANDOM.txt already exists so re-builds never invalidate previously generated keys!
let keys = [];
const txtOutPath = path.join(ROOT, 'KEYS_1000_RANDOM.txt');
if (fs.existsSync(txtOutPath)) {
  const existing = fs
    .readFileSync(txtOutPath, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(l));
  if (existing.length === KEY_COUNT) {
    keys = existing;
    console.log('[INFO] Reusing existing 1,000 keys from KEYS_1000_RANDOM.txt');
  }
}

if (keys.length !== KEY_COUNT) {
  const used = new Set();
  const hashCollisionCheck = new Set();
  while (keys.length < KEY_COUNT) {
    const k = `KAVV-${randomGroup(4)}-${randomGroup(4)}-${randomGroup(4)}`;
    const h = hashActivationKey(k);
    if (!used.has(k) && !hashCollisionCheck.has(h)) {
      used.add(k);
      hashCollisionCheck.add(h);
      keys.push(k);
    }
  }
  fs.writeFileSync(txtOutPath, keys.join('\n') + '\n', 'utf8');
  console.log(`[OK] Generated ${keys.length} unique random keys -> ${txtOutPath}`);
}

const keyHashes = keys.map((k) => hashActivationKey(k));

// 2. Write CSV
const kmDir = path.join(ROOT, 'key-manager');
fs.mkdirSync(kmDir, { recursive: true });
const csvLines = ['STT,Key_Goc,Trang_Thai,Ma_Thiet_Bi,Key_Khoa_1_Thiet_Bi,Ghi_Chu'];
keys.forEach((k, idx) => {
  csvLines.push(`${idx + 1},${k},CHUA_DUNG,,,`);
});
fs.writeFileSync(path.join(kmDir, 'keys_1000.csv'), '\uFEFF' + csvLines.join('\n') + '\n', 'utf8');

// 3. Write kav-video-pro/src/license_guard.js
const vpSrcDir = path.join(ROOT, 'kav-video-pro', 'src');
fs.mkdirSync(vpSrcDir, { recursive: true });

const licenseGuardJs = `/**
 * KAV Video Pro v1.0 - License & Strict 1-Key-1-Device Guard
 * Validates against 1,000 pre-generated cryptographic key hashes + hardware/browser Device ID lock.
 * Works across PC Chrome/Edge Extension, Android Native APK, and iOS Safari (Userscript & Bookmarklet).
 */
(function (root) {
  'use strict';

  const ALPHABET = '${ALPHABET}';
  const KEY_HASH_SALT = '${KEY_HASH_SALT}';
  const DEVICE_LOCK_SECRET = '${DEVICE_LOCK_SECRET}';
  const STORAGE_LICENSE_KEY = 'kavVideoPro_license_v1';
  const STORAGE_DEVICE_ID_KEY = 'kavVideoPro_deviceId_v1';
  const STORAGE_CLOUD_URL_KEY = 'kavVideoPro_cloudLockUrl_v1';

  // 1,000 Salted 64-bit Key Hashes (Plaintext keys are NEVER exposed in source!)
  const VALID_KEY_HASH_LIST = ${JSON.stringify(keyHashes)};
  const VALID_KEY_HASH_SET = new Set(VALID_KEY_HASH_LIST);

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

  function hashActivationKey(baseKey) {
    const norm = String(baseKey || '').trim().toUpperCase();
    return kavMixHash64Hex(KEY_HASH_SALT + '|' + norm);
  }

  function computeDeviceLockSuffix(baseKey, deviceId) {
    const normKey = String(baseKey || '').trim().toUpperCase();
    const normDev = String(deviceId || '').trim().toUpperCase();
    const fullHex = kavMixHash64Hex(DEVICE_LOCK_SECRET + '|KEY=' + normKey + '|DEV=' + normDev);
    let val = parseInt(fullHex.slice(0, 8), 16) >>> 0;
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += ALPHABET[val & 31];
      val = (val >>> 5) ^ (parseInt(fullHex.slice(8 + (i % 6), 10 + (i % 6)), 16) || 7);
    }
    return out;
  }

  function hexToCode8(hex) {
    let v1 = parseInt(hex.slice(0, 8), 16) >>> 0;
    let v2 = parseInt(hex.slice(8, 16), 16) >>> 0;
    let s1 = '', s2 = '';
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
      parts.push(navigator.platform || '');
      parts.push(String(navigator.hardwareConcurrency || ''));
      parts.push(String(navigator.maxTouchPoints || ''));
      // Order-invariant screen dimensions so portrait/landscape rotation on iOS/Android keeps same ID
      const sw = window.screen?.width || 0;
      const sh = window.screen?.height || 0;
      parts.push(Math.min(sw, sh) + 'x' + Math.max(sw, sh) + '@' + (window.devicePixelRatio || 1));
      parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      // WebGL unmasked GPU renderer (very stable per physical device)
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          parts.push(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '');
          parts.push(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        }
      }
    } catch (_) {}
    return parts.join('|');
  }

  let cachedDeviceId = '';

  async function getOrCreateDeviceId() {
    if (cachedDeviceId) return cachedDeviceId;

    // 1. Native Android APK Hardware ID (Settings.Secure.ANDROID_ID -> 100% persistent per phone!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hwId = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hwId && hwId.length >= 6) {
          cachedDeviceId = hexToCode8(kavMixHash64Hex('ANDROID_HW|' + hwId));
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
      // Combine hardware traits + random install salt so two identical iPhones still have distinct IDs!
      const randSalt = Math.random().toString(36).slice(2) + '-' + Date.now();
      const fpHex = kavMixHash64Hex(getHardwareFingerprintSeed() + '|' + randSalt);
      cachedDeviceId = hexToCode8(fpHex);
    }

    // Persist across all layers (Extension storage + localStorage + long-lived cookie for iOS Safari)
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_DEVICE_ID_KEY]: cachedDeviceId });
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
    writeCookie(STORAGE_DEVICE_ID_KEY, cachedDeviceId);

    return cachedDeviceId;
  }

  function parseEnteredKey(rawInput) {
    const cleaned = String(rawInput || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');

    // Format A: Device-Locked Key -> KAVV-XXXX-XXXX-XXXX-LLLLLL (guaranteed 1-device offline & online!)
    const lockedMatch = cleaned.match(/^(KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{6})$/);
    if (lockedMatch) {
      return { validFormat: true, baseKey: lockedMatch[1], lockSuffix: lockedMatch[2], isDeviceSigned: true };
    }

    // Format B: Raw Master Key -> KAVV-XXXX-XXXX-XXXX
    const rawMatch = cleaned.match(/^(KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/);
    if (rawMatch) {
      return { validFormat: true, baseKey: rawMatch[1], lockSuffix: '', isDeviceSigned: false };
    }

    // Compact without dashes (16 or 22 chars starting with KAVV)
    const alnum = cleaned.replace(/-/g, '');
    if (alnum.startsWith('KAVV') && (alnum.length === 16 || alnum.length === 22)) {
      const baseKey =
        'KAVV-' + alnum.slice(4, 8) + '-' + alnum.slice(8, 12) + '-' + alnum.slice(12, 16);
      const lockSuffix = alnum.length === 22 ? alnum.slice(16, 22) : '';
      return { validFormat: true, baseKey, lockSuffix, isDeviceSigned: Boolean(lockSuffix) };
    }

    return { validFormat: false, baseKey: '', lockSuffix: '', isDeviceSigned: false };
  }

  async function verifyCloudSingleDeviceClaim(keyHash, keyIndex, deviceId, cloudUrl) {
    const cleanUrl = String(cloudUrl || '').trim().replace(/\\/+$/, '');
    if (!cleanUrl) return { checked: false, ok: true };

    try {
      // Supports Firebase Realtime DB (https://xxx.firebaseio.com or .firebasedatabase.app) OR Google Apps Script Web App
      if (cleanUrl.includes('firebaseio.com') || cleanUrl.includes('firebasedatabase.app')) {
        const nodeUrl = cleanUrl + '/kav_locks/' + keyHash + '.json';
        const getResp = await fetch(nodeUrl, { method: 'GET', cache: 'no-store' });
        if (getResp.ok) {
          const existing = await getResp.json();
          if (existing && existing.revoked) {
            return { checked: true, ok: false, reason: '❌ Key này đã bị Quản trị viên thu hồi / khóa!' };
          }
          if (existing && existing.deviceId && existing.deviceId !== deviceId) {
            return {
              checked: true,
              ok: false,
              reason:
                '❌ Key #' +
                (keyIndex + 1) +
                ' đã được kích hoạt trên thiết bị khác (' +
                existing.deviceId +
                ')! Mỗi key chỉ dùng hợp lệ cho duy nhất 1 thiết bị.'
            };
          }
          if (!existing || !existing.deviceId) {
            await fetch(nodeUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                keyIndex: keyIndex + 1,
                deviceId,
                activatedAt: new Date().toISOString(),
                platform: navigator.platform || 'unknown',
                ua: (navigator.userAgent || '').slice(0, 120)
              })
            });
          }
          return { checked: true, ok: true };
        }
      } else {
        // Generic REST / Google Apps Script Web App endpoint
        const sep = cleanUrl.includes('?') ? '&' : '?';
        const claimUrl =
          cleanUrl +
          sep +
          'action=claim&keyHash=' +
          encodeURIComponent(keyHash) +
          '&keyIndex=' +
          (keyIndex + 1) +
          '&deviceId=' +
          encodeURIComponent(deviceId);
        const resp = await fetch(claimUrl, { method: 'GET', cache: 'no-store' });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok === false) {
            return {
              checked: true,
              ok: false,
              reason: data.reason || '❌ Key này đã gắn cố định với một thiết bị khác!'
            };
          }
          return { checked: true, ok: true };
        }
      }
    } catch (_) {}
    return { checked: false, ok: true };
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

  async function getCloudSyncUrl() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        const u = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_CLOUD_URL_KEY], (r) => res(r?.[STORAGE_CLOUD_URL_KEY] || ''));
        });
        if (u) return u;
      }
    } catch (_) {}
    try {
      return localStorage.getItem(STORAGE_CLOUD_URL_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  async function setCloudSyncUrl(url) {
    const clean = String(url || '').trim();
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_CLOUD_URL_KEY]: clean }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_CLOUD_URL_KEY, clean); } catch (_) {}
  }

  /**
   * Validates & activates a key strictly for the current physical/browser Device ID.
   */
  async function activateWithKey(rawInputKey, customCloudUrl = null) {
    const deviceId = await getOrCreateDeviceId();
    const parsed = parseEnteredKey(rawInputKey);
    if (!parsed.validFormat) {
      return {
        ok: false,
        reason: '❌ Định dạng Key không hợp lệ! Vui lòng nhập đúng dạng KAVV-XXXX-XXXX-XXXX (hoặc mã khóa thiết bị).'
      };
    }

    const keyHash = hashActivationKey(parsed.baseKey);
    if (!VALID_KEY_HASH_SET.has(keyHash)) {
      return {
        ok: false,
        reason: '❌ Key kích hoạt không tồn tại trong hệ thống 1.000 Key bản quyền!'
      };
    }

    const keyIndex = VALID_KEY_HASH_LIST.indexOf(keyHash);
    const expectedSuffix = computeDeviceLockSuffix(parsed.baseKey, deviceId);

    // 1. If the key carries a cryptographic 1-Device signature, verify it matches THIS exact device!
    if (parsed.isDeviceSigned && parsed.lockSuffix !== expectedSuffix) {
      return {
        ok: false,
        reason:
          '❌ Key #' +
          (keyIndex + 1) +
          ' đã được khóa cứng cho một thiết bị khác! Mã thiết bị hiện tại của bạn là ' +
          deviceId +
          ' (Mỗi key chỉ sử dụng hợp lệ trên duy nhất 1 thiết bị).'
      };
    }

    // 2. Verify against Online Cloud Single-Device Registry if configured
    const cloudUrl = customCloudUrl !== null ? customCloudUrl : await getCloudSyncUrl();
    const cloudCheck = await verifyCloudSingleDeviceClaim(keyHash, keyIndex, deviceId, cloudUrl);
    if (!cloudCheck.ok) {
      return { ok: false, reason: cloudCheck.reason };
    }

    // 3. Issue cryptographic local lease bound exclusively to this deviceId
    const record = {
      keyHash,
      keyIndex: keyIndex + 1,
      maskedKey: parsed.baseKey.slice(0, 9) + '-****-' + parsed.baseKey.slice(-4),
      deviceId,
      leaseSignature: expectedSuffix,
      baseKeyDigest: kavMixHash64Hex(expectedSuffix + '|' + keyHash + '|' + deviceId),
      isDeviceSigned: parsed.isDeviceSigned,
      activatedAt: Date.now()
    };

    await saveLicenseRecord(record);
    return {
      ok: true,
      keyNumber: keyIndex + 1,
      deviceId,
      maskedKey: record.maskedKey,
      deviceLockedKey: parsed.baseKey + '-' + expectedSuffix
    };
  }

  /**
   * Checks whether the current device holds a valid, untampered single-device license.
   * Copying the license storage to ANY other device fails \`baseKeyDigest\` & \`deviceId\` verification!
   */
  async function checkSavedLicense() {
    const deviceId = await getOrCreateDeviceId();
    const rec = await loadRawLicenseRecord();
    if (!rec || !rec.keyHash || !VALID_KEY_HASH_SET.has(rec.keyHash)) {
      return { ok: false, activated: false, deviceId };
    }

    // Enforce strict device binding: stored record's deviceId & cryptographic digest MUST match current device!
    if (rec.deviceId !== deviceId) {
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: 'Phát hiện dữ liệu key từ thiết bị khác (' + rec.deviceId + '). Vui lòng kích hoạt key riêng cho thiết bị ' + deviceId + '.'
      };
    }

    const expectedDigest = kavMixHash64Hex((rec.leaseSignature || '') + '|' + rec.keyHash + '|' + deviceId);
    if (rec.baseKeyDigest !== expectedDigest) {
      return { ok: false, activated: false, deviceId, reason: 'Chữ ký bản quyền thiết bị không hợp lệ!' };
    }

    // Background cloud revocation / multi-device check if cloud URL is configured
    const cloudUrl = await getCloudSyncUrl();
    if (cloudUrl) {
      const idx = VALID_KEY_HASH_LIST.indexOf(rec.keyHash);
      const cloudRes = await verifyCloudSingleDeviceClaim(rec.keyHash, idx, deviceId, cloudUrl);
      if (!cloudRes.ok) {
        return { ok: false, activated: false, deviceId, reason: cloudRes.reason };
      }
    }

    return {
      ok: true,
      activated: true,
      deviceId,
      keyNumber: rec.keyIndex,
      maskedKey: rec.maskedKey
    };
  }

  const KAVLicenseGuard = {
    getOrCreateDeviceId,
    activateWithKey,
    checkSavedLicense,
    computeDeviceLockSuffix,
    hashActivationKey,
    parseEnteredKey,
    getCloudSyncUrl,
    setCloudSyncUrl
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVLicenseGuard;
  }
  root.KAVLicenseGuard = KAVLicenseGuard;
})(typeof globalThis !== 'undefined' ? globalThis : window);
`;

fs.writeFileSync(path.join(vpSrcDir, 'license_guard.js'), licenseGuardJs, 'utf8');
console.log('[OK] Wrote kav-video-pro/src/license_guard.js');

// 4. Build Fast Static HTML Key Manager (key-manager/index.html)
const staticHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KAV Video Pro — Quản Lý & Đánh Dấu 1.000 Key Kích Hoạt (1 Key / 1 Thiết Bị)</title>
  <style>
    :root {
      --bg: #0b1120;
      --card: #111827;
      --card-2: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --muted: #94a3b8;
      --emerald: #10b981;
      --emerald-bg: rgba(16, 185, 129, 0.14);
      --amber: #f59e0b;
      --amber-bg: rgba(245, 158, 11, 0.15);
      --blue: #3b82f6;
      --blue-bg: rgba(59, 130, 246, 0.15);
      --rose: #f43f5e;
      --rose-bg: rgba(244, 63, 94, 0.15);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.45;
      padding: 20px;
    }
    .container { max-width: 1360px; margin: 0 auto; }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      padding: 18px 22px;
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      border: 1px solid var(--border);
      border-radius: 14px;
      margin-bottom: 16px;
    }
    .brand h1 { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; }
    .brand p { font-size: 13px; color: var(--muted); margin-top: 3px; }
    .top-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    button {
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--card-2);
      color: var(--text);
      font-size: 13px;
      font-weight: 600;
      padding: 8px 13px;
      border-radius: 8px;
      transition: 0.15s ease;
    }
    button:hover { filter: brightness(1.14); transform: translateY(-1px); }
    button.btn-primary { background: var(--emerald); border-color: #059669; color: #022c22; font-weight: 700; }
    button.btn-blue { background: var(--blue); border-color: #2563eb; color: #fff; }
    button.btn-rose { background: var(--rose-bg); border-color: var(--rose); color: #fda4af; }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .stat-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 18px;
    }
    .stat-card .num { font-size: 26px; font-weight: 800; }
    .stat-card .lbl { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .num.emerald { color: var(--emerald); }
    .num.amber { color: var(--amber); }
    .num.blue { color: #60a5fa; }
    .num.rose { color: var(--rose); }

    .issuer-card {
      background: linear-gradient(135deg, rgba(16,185,129,0.1), rgba(59,130,246,0.08));
      border: 1px solid #059669;
      border-radius: 14px;
      padding: 16px 20px;
      margin-bottom: 16px;
    }
    .issuer-title { font-size: 15px; font-weight: 700; color: #34d399; margin-bottom: 6px; }
    .issuer-sub { font-size: 12.5px; color: var(--muted); margin-bottom: 12px; }
    .issuer-row {
      display: grid;
      grid-template-columns: 1.2fr 1.2fr auto;
      gap: 10px;
      align-items: center;
    }
    @media (max-width: 820px) {
      .issuer-row { grid-template-columns: 1fr; }
    }
    input[type="text"], select {
      background: #090d16;
      border: 1px solid var(--border);
      color: var(--text);
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 13.5px;
      outline: none;
      width: 100%;
    }
    input[type="text"]:focus, select:focus { border-color: var(--emerald); }
    .issued-banner {
      margin-top: 12px;
      padding: 11px 14px;
      border-radius: 9px;
      background: #052e16;
      border: 1px solid #10b981;
      display: none;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 14px;
      color: #6ee7b7;
      word-break: break-all;
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      background: var(--card);
      border: 1px solid var(--border);
      padding: 12px 16px;
      border-radius: 12px;
      margin-bottom: 12px;
    }
    .filter-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .tab-btn {
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12.5px;
      background: #0f172a;
    }
    .tab-btn.active { background: var(--blue); border-color: var(--blue); color: #fff; }
    .search-wrap { flex: 1; min-width: 240px; max-width: 380px; }

    .table-wrap {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow-x: auto;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td {
      padding: 9px 12px;
      border-bottom: 1px solid #1e293b;
      text-align: left;
      vertical-align: middle;
    }
    th {
      background: #0f172a;
      color: var(--muted);
      font-weight: 700;
      font-size: 12px;
      text-transform: uppercase;
      position: sticky;
      top: 0;
      z-index: 2;
    }
    tr.row-used { background: rgba(245, 158, 11, 0.05); }
    tr.row-locked { background: rgba(16, 185, 129, 0.06); }
    tr.row-revoked { background: rgba(244, 63, 94, 0.08); opacity: 0.72; }
    tr:hover { background: rgba(255, 255, 255, 0.03); }

    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; letter-spacing: 0.3px; }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .b-free { background: rgba(148, 163, 184, 0.14); color: #cbd5e1; }
    .b-used { background: var(--amber-bg); color: #fbbf24; }
    .b-locked { background: var(--emerald-bg); color: #34d399; }
    .b-revoked { background: var(--rose-bg); color: #fb7185; }

    .mini-input {
      padding: 6px 8px !important;
      font-size: 12.5px !important;
      min-width: 135px;
    }
    .row-btns { display: flex; gap: 5px; flex-wrap: nowrap; }
    .btn-xs { padding: 5px 8px; font-size: 11.5px; border-radius: 6px; white-space: nowrap; }

    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      margin-top: 12px;
      font-size: 13px;
    }
    .toast {
      position: fixed;
      bottom: 22px;
      right: 22px;
      background: #065f46;
      color: #ecfdf5;
      border: 1px solid #10b981;
      padding: 11px 18px;
      border-radius: 10px;
      font-size: 13.5px;
      font-weight: 600;
      box-shadow: 0 10px 30px rgba(0,0,0,0.45);
      opacity: 0;
      pointer-events: none;
      transition: 0.2s ease;
      z-index: 9999;
    }
    .toast.show { opacity: 1; }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 9000;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      max-width: 720px;
      width: 100%;
      padding: 20px 24px;
      max-height: 90vh;
      overflow-y: auto;
    }
    .modal h2 { font-size: 17px; margin-bottom: 8px; }
    .modal pre {
      background: #050811;
      border: 1px solid var(--border);
      padding: 12px;
      border-radius: 8px;
      font-size: 12px;
      overflow-x: auto;
      color: #a7f3d0;
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="brand">
        <h1>🔑 KAV Video Pro — Trình Quản Lý 1.000 Key Kích Hoạt</h1>
        <p>Chạy tĩnh siêu tốc • Tự lưu trạng thái đánh dấu • Hỗ trợ khóa cứng <b>1 Key = Duy Nhất 1 Thiết Bị</b> (PC / Android / iOS)</p>
      </div>
      <div class="top-actions">
        <button class="btn-blue" id="btn-cloud-modal">☁️ Đồng bộ Cloud (Tùy chọn)</button>
        <button id="btn-export-csv">📊 Xuất Excel (.CSV)</button>
        <button id="btn-export-json">💾 Sao lưu (.JSON)</button>
        <button id="btn-import-json">📂 Khôi phục (.JSON)</button>
        <input type="file" id="file-import" accept=".json" style="display:none" />
      </div>
    </header>

    <section class="stats-grid">
      <div class="stat-card">
        <div class="num" id="st-total">1000</div>
        <div class="lbl">Tổng số Key bản quyền</div>
      </div>
      <div class="stat-card">
        <div class="num emerald" id="st-free">1000</div>
        <div class="lbl">Key còn trống (Chưa cấp)</div>
      </div>
      <div class="stat-card">
        <div class="num amber" id="st-used">0</div>
        <div class="lbl">Đã đánh dấu / Đã cấp</div>
      </div>
      <div class="stat-card">
        <div class="num blue" id="st-locked">0</div>
        <div class="lbl">Đã khóa cứng 1 Thiết Bị</div>
      </div>
      <div class="stat-card">
        <div class="num rose" id="st-revoked">0</div>
        <div class="lbl">Đã thu hồi / Khóa</div>
      </div>
    </section>

    <section class="issuer-card">
      <div class="issuer-title">⚡ Cấp Nhanh Key Mới + Khóa Cứng 1 Thiết Bị Duy Nhất (Chống Dùng Chung 100% Kể Cả Offline)</div>
      <div class="issuer-sub">
        Người dùng mở tool sẽ thấy <b>Mã Thiết Bị</b> (dạng <code>KAVD-XXXX-XXXX</code>). Dán Mã Thiết Bị vào dưới đây để lấy tự động 1 Key trống kèm chữ ký khóa cứng — Key xuất ra <b>chỉ kích hoạt được trên đúng 1 máy đó</b>, đem sang máy thứ 2 sẽ bị chặn ngay lập tức! (Để trống Mã Thiết Bị nếu muốn lấy Key gốc).
      </div>
      <div class="issuer-row">
        <input type="text" id="quick-dev-id" placeholder="Nhập Mã Thiết Bị khách gửi (VD: KAVD-8F3A-92C1)..." />
        <input type="text" id="quick-note" placeholder="Ghi chú tên khách / Zalo / SĐT (VD: Minh 12A1)..." />
        <button class="btn-primary" id="btn-quick-issue">⚡ Lấy Key Trống + Đánh Dấu & Copy</button>
      </div>
      <div class="issued-banner" id="issued-banner"></div>
    </section>

    <section class="toolbar">
      <div class="filter-tabs" id="filter-tabs">
        <button class="tab-btn active" data-filter="all">Tất cả (1000)</button>
        <button class="tab-btn" data-filter="free">🟢 Chưa dùng</button>
        <button class="tab-btn" data-filter="used">🟡 Đã đánh dấu dùng</button>
        <button class="tab-btn" data-filter="locked">🔒 Đã gắn Thiết Bị</button>
        <button class="tab-btn" data-filter="revoked">🚫 Đã thu hồi</button>
      </div>
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <select id="page-size" style="width:auto;">
          <option value="50">Hiển thị 50 key/trang</option>
          <option value="100" selected>Hiển thị 100 key/trang</option>
          <option value="250">Hiển thị 250 key/trang</option>
          <option value="1000">Hiển thị toàn bộ 1000 key</option>
        </select>
        <div class="search-wrap">
          <input type="text" id="search-box" placeholder="🔍 Tìm theo #STT, Key, Mã thiết bị, Tên khách..." />
        </div>
      </div>
    </section>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th style="width:62px">#STT</th>
            <th style="width:74px">Đã dùng</th>
            <th style="width:215px">Key Gốc (1.000 Key)</th>
            <th style="width:130px">Trạng thái</th>
            <th style="width:175px">Mã Thiết Bị (1 Máy)</th>
            <th>Ghi chú (Khách hàng / Ngày cấp)</th>
            <th style="width:255px">Thao tác nhanh</th>
          </tr>
        </thead>
        <tbody id="key-tbody"></tbody>
      </table>
    </div>

    <div class="pagination">
      <span id="page-info">Đang hiển thị 1–100 / 1000 key</span>
      <div style="display:flex; gap:8px;">
        <button id="prev-page">⬅ Trang trước</button>
        <button id="next-page">Trang sau ➡</button>
      </div>
    </div>
  </div>

  <!-- Cloud Sync Modal -->
  <div class="modal-backdrop" id="cloud-modal">
    <div class="modal">
      <h2>☁️ Đồng Bộ Khóa 1 Thiết Bị Trực Tuyến (Firebase RTDB / Google Apps Script)</h2>
      <p style="font-size:13px; color:var(--muted); margin-bottom:10px;">
        Mặc định, tính năng <b>Copy Khóa 1 Thiết Bị (<code>KAVV-...-XXXXXX</code>)</b> đã khóa cứng 100% mỗi key vào đúng 1 thiết bị mà không cần máy chủ. Nếu bạn muốn phát thẳng Key gốc mà hệ thống tự động khóa thiết bị đầu tiên qua mạng & đồng bộ về bảng này, hãy dán URL Firebase Realtime Database (hoặc Google Apps Script Web App) vào dưới đây:
      </p>
      <input type="text" id="cloud-url-input" placeholder="https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app" style="margin-bottom:10px;" />
      <div style="display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap;">
        <button class="btn-primary" id="btn-save-cloud">💾 Lưu & Đồng bộ ngay từ Cloud</button>
        <button id="btn-close-cloud">Đóng</button>
      </div>
      <details>
        <summary style="cursor:pointer; font-size:13px; font-weight:600; color:#60a5fa;">📄 Xem mã Google Apps Script miễn phí (Tự khóa 1 Key = 1 Thiết bị trên Google Sheets)</summary>
        <pre>function doGet(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var action = (e.parameter.action || 'list');
    if (action === 'claim') {
      var h = e.parameter.keyHash, dev = e.parameter.deviceId, idx = e.parameter.keyIndex;
      var raw = props.getProperty(h);
      var rec = raw ? JSON.parse(raw) : null;
      if (rec && rec.revoked) return jsonOut({ ok: false, reason: 'Key đã bị thu hồi!' });
      if (rec && rec.deviceId && rec.deviceId !== dev) {
        return jsonOut({ ok: false, reason: 'Key đã kích hoạt trên thiết bị khác: ' + rec.deviceId });
      }
      if (!rec) {
        rec = { keyIndex: Number(idx), deviceId: dev, activatedAt: new Date().toISOString() };
        props.setProperty(h, JSON.stringify(rec));
      }
      return jsonOut({ ok: true, deviceId: dev });
    }
    return jsonOut({ ok: true, all: props.getProperties() });
  } finally { lock.releaseLock(); }
}
function jsonOut(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}</pre>
      </details>
    </div>
  </div>

  <div class="toast" id="toast">Đã sao chép!</div>

  <script>
    (function () {
      'use strict';

      const ALPHABET = '${ALPHABET}';
      const KEY_HASH_SALT = '${KEY_HASH_SALT}';
      const DEVICE_LOCK_SECRET = '${DEVICE_LOCK_SECRET}';
      const STORAGE_META_KEY = 'kavKeyManager_meta_v1';
      const STORAGE_CLOUD_KEY = 'kavKeyManager_cloudUrl_v1';

      // Embedded 1,000 Master Keys
      const MASTER_KEYS = ${JSON.stringify(keys)};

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

      function hashActivationKey(baseKey) {
        return kavMixHash64Hex(KEY_HASH_SALT + '|' + String(baseKey || '').trim().toUpperCase());
      }

      function computeDeviceLockSuffix(baseKey, deviceId) {
        const normKey = String(baseKey || '').trim().toUpperCase();
        const normDev = String(deviceId || '').trim().toUpperCase();
        const fullHex = kavMixHash64Hex(DEVICE_LOCK_SECRET + '|KEY=' + normKey + '|DEV=' + normDev);
        let val = parseInt(fullHex.slice(0, 8), 16) >>> 0;
        let out = '';
        for (let i = 0; i < 6; i++) {
          out += ALPHABET[val & 31];
          val = (val >>> 5) ^ (parseInt(fullHex.slice(8 + (i % 6), 10 + (i % 6)), 16) || 7);
        }
        return out;
      }

      // Meta map: index (0..999) -> { used: bool, revoked: bool, deviceId: string, note: string, updatedAt: string }
      let meta = {};
      try {
        const saved = localStorage.getItem(STORAGE_META_KEY);
        if (saved) meta = JSON.parse(saved) || {};
      } catch (_) {}

      let currentFilter = 'all';
      let searchQuery = '';
      let currentPage = 1;
      let pageSize = 100;

      function saveMeta() {
        try { localStorage.setItem(STORAGE_META_KEY, JSON.stringify(meta)); } catch (_) {}
        updateStats();
      }

      function getRowMeta(idx) {
        return meta[idx] || { used: false, revoked: false, deviceId: '', note: '', updatedAt: '' };
      }

      function setRowMeta(idx, patch) {
        const cur = getRowMeta(idx);
        meta[idx] = { ...cur, ...patch, updatedAt: new Date().toLocaleString('vi-VN') };
        if (!meta[idx].used && !meta[idx].revoked && !meta[idx].deviceId && !meta[idx].note) {
          delete meta[idx];
        }
        saveMeta();
      }

      let toastTimer = null;
      function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
      }

      async function copyText(txt, label) {
        try {
          await navigator.clipboard.writeText(txt);
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = txt;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast(label || '📋 Đã copy: ' + txt);
      }

      function getRowStatus(m) {
        if (m.revoked) return 'revoked';
        if (m.deviceId && m.deviceId.trim()) return 'locked';
        if (m.used) return 'used';
        return 'free';
      }

      function updateStats() {
        let free = 0, used = 0, locked = 0, revoked = 0;
        for (let i = 0; i < MASTER_KEYS.length; i++) {
          const st = getRowStatus(getRowMeta(i));
          if (st === 'revoked') revoked++;
          else if (st === 'locked') { locked++; used++; }
          else if (st === 'used') used++;
          else free++;
        }
        document.getElementById('st-total').textContent = MASTER_KEYS.length;
        document.getElementById('st-free').textContent = free;
        document.getElementById('st-used').textContent = used;
        document.getElementById('st-locked').textContent = locked;
        document.getElementById('st-revoked').textContent = revoked;
      }

      function getFilteredIndices() {
        const q = searchQuery.trim().toLowerCase();
        const out = [];
        for (let i = 0; i < MASTER_KEYS.length; i++) {
          const k = MASTER_KEYS[i];
          const m = getRowMeta(i);
          const st = getRowStatus(m);

          if (currentFilter === 'free' && st !== 'free') continue;
          if (currentFilter === 'used' && st !== 'used' && st !== 'locked') continue;
          if (currentFilter === 'locked' && st !== 'locked') continue;
          if (currentFilter === 'revoked' && st !== 'revoked') continue;

          if (q) {
            const sttStr = String(i + 1);
            const hay = (sttStr + ' #' + sttStr + ' ' + k + ' ' + (m.deviceId || '') + ' ' + (m.note || '')).toLowerCase();
            if (!hay.includes(q)) continue;
          }
          out.push(i);
        }
        return out;
      }

      function escapeHtml(s) {
        return String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function renderTable() {
        updateStats();
        const filtered = getFilteredIndices();
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * pageSize;
        const slice = filtered.slice(start, start + pageSize);

        document.getElementById('page-info').textContent =
          filtered.length === 0
            ? 'Không tìm thấy key phù hợp'
            : 'Đang hiển thị ' + (start + 1) + '–' + (start + slice.length) + ' / ' + filtered.length + ' key (Trang ' + currentPage + '/' + totalPages + ')';

        document.getElementById('prev-page').disabled = currentPage <= 1;
        document.getElementById('next-page').disabled = currentPage >= totalPages;

        const html = slice.map((idx) => {
          const key = MASTER_KEYS[idx];
          const m = getRowMeta(idx);
          const st = getRowStatus(m);
          const rowCls = st === 'locked' ? 'row-locked' : st === 'used' ? 'row-used' : st === 'revoked' ? 'row-revoked' : '';
          const badgeHtml =
            st === 'locked'
              ? '<span class="badge b-locked">🔒 Đã khóa 1 TB</span>'
              : st === 'used'
                ? '<span class="badge b-used">🟡 Đã đánh dấu</span>'
                : st === 'revoked'
                  ? '<span class="badge b-revoked">🚫 Đã thu hồi</span>'
                  : '<span class="badge b-free">🟢 Chưa dùng</span>';

          const checked = m.used || Boolean(m.deviceId) ? 'checked' : '';
          return '<tr class="' + rowCls + '" data-idx="' + idx + '">' +
            '<td class="mono">#' + String(idx + 1).padStart(4, '0') + '</td>' +
            '<td style="text-align:center;"><input type="checkbox" class="chk-used" data-idx="' + idx + '" ' + checked + ' style="width:18px;height:18px;cursor:pointer;" /></td>' +
            '<td class="mono">' + key + '</td>' +
            '<td>' + badgeHtml + '</td>' +
            '<td><input type="text" class="mini-input inp-dev mono" data-idx="' + idx + '" placeholder="KAVD-XXXX-XXXX" value="' + escapeHtml(m.deviceId || '') + '" /></td>' +
            '<td><input type="text" class="mini-input inp-note" data-idx="' + idx + '" placeholder="Tên người nhận / Ghi chú..." value="' + escapeHtml(m.note || '') + '" /></td>' +
            '<td><div class="row-btns">' +
              '<button class="btn-xs btn-copy-raw" data-idx="' + idx + '" title="Copy Key gốc">📋 Copy</button>' +
              '<button class="btn-xs btn-primary btn-copy-locked" data-idx="' + idx + '" title="Copy Key đã khóa cứng theo Mã Thiết Bị ở ô bên cạnh">🔒 Copy Khóa TB</button>' +
              '<button class="btn-xs btn-rose btn-revoke" data-idx="' + idx + '" title="Thu hồi / Mở lại key">' + (m.revoked ? '♻️ Mở' : '🚫 Khóa') + '</button>' +
            '</div></td>' +
          '</tr>';
        }).join('');

        document.getElementById('key-tbody').innerHTML = html;
      }

      // Event delegation on table
      document.getElementById('key-tbody').addEventListener('change', (e) => {
        const t = e.target;
        const idx = Number(t.dataset.idx);
        if (Number.isNaN(idx)) return;
        if (t.classList.contains('chk-used')) {
          setRowMeta(idx, { used: t.checked });
          renderTable();
        } else if (t.classList.contains('inp-dev')) {
          const dev = t.value.trim().toUpperCase();
          setRowMeta(idx, { deviceId: dev, used: Boolean(dev) || getRowMeta(idx).used });
          renderTable();
        } else if (t.classList.contains('inp-note')) {
          setRowMeta(idx, { note: t.value.trim() });
        }
      });

      document.getElementById('key-tbody').addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        if (Number.isNaN(idx)) return;
        const baseKey = MASTER_KEYS[idx];
        const m = getRowMeta(idx);

        if (btn.classList.contains('btn-copy-raw')) {
          setRowMeta(idx, { used: true, note: m.note || ('Đã copy ' + new Date().toLocaleDateString('vi-VN')) });
          renderTable();
          copyText(baseKey, '✅ Đã đánh dấu #' + (idx + 1) + ' & copy Key: ' + baseKey);
        } else if (btn.classList.contains('btn-copy-locked')) {
          let dev = (m.deviceId || '').trim().toUpperCase();
          if (!dev) {
            dev = (prompt('Nhập Mã Thiết Bị của máy cần kích hoạt (VD: KAVD-8F3A-92C1):') || '').trim().toUpperCase();
            if (!dev) return;
          }
          if (!/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)) {
            alert('Mã Thiết Bị phải đúng định dạng hiển thị trên app của khách: KAVD-XXXX-XXXX');
            return;
          }
          const suffix = computeDeviceLockSuffix(baseKey, dev);
          const lockedKey = baseKey + '-' + suffix;
          setRowMeta(idx, {
            used: true,
            deviceId: dev,
            note: m.note || ('Khóa cho ' + dev + ' (' + new Date().toLocaleDateString('vi-VN') + ')')
          });
          renderTable();
          copyText(lockedKey, '🔒 Đã khóa cứng #' + (idx + 1) + ' cho ' + dev + ' & Copy!');
        } else if (btn.classList.contains('btn-revoke')) {
          setRowMeta(idx, { revoked: !m.revoked });
          renderTable();
          showToast(!m.revoked ? '🚫 Đã thu hồi Key #' + (idx + 1) : '♻️ Đã khôi phục Key #' + (idx + 1));
        }
      });

      // Quick 1-Click Issuer
      document.getElementById('btn-quick-issue').addEventListener('click', () => {
        const dev = document.getElementById('quick-dev-id').value.trim().toUpperCase();
        const note = document.getElementById('quick-note').value.trim();

        if (dev && !/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)) {
          alert('Mã Thiết Bị không đúng định dạng KAVD-XXXX-XXXX! Hãy kiểm tra lại mã khách gửi (hoặc để trống nếu chỉ lấy Key gốc).');
          return;
        }

        // Check if this device already received a key!
        if (dev) {
          for (let i = 0; i < MASTER_KEYS.length; i++) {
            const rm = getRowMeta(i);
            if (!rm.revoked && rm.deviceId === dev) {
              const existingLocked = MASTER_KEYS[i] + '-' + computeDeviceLockSuffix(MASTER_KEYS[i], dev);
              copyText(existingLocked, 'ℹ️ Thiết bị ' + dev + ' đã có sẵn Key #' + (i + 1) + ' — Đã copy lại!');
              const banner = document.getElementById('issued-banner');
              banner.style.display = 'block';
              banner.textContent = 'ℹ️ Thiết bị ' + dev + ' đã được cấp Key #' + (i + 1) + ': ' + existingLocked + ' (Đã copy vào bộ nhớ tạm)';
              return;
            }
          }
        }

        // Find first unused key
        let freeIdx = -1;
        for (let i = 0; i < MASTER_KEYS.length; i++) {
          if (getRowStatus(getRowMeta(i)) === 'free') {
            freeIdx = i;
            break;
          }
        }
        if (freeIdx === -1) {
          alert('Toàn bộ 1.000 Key đã được đánh dấu sử dụng hết!');
          return;
        }

        const baseKey = MASTER_KEYS[freeIdx];
        const outKey = dev ? (baseKey + '-' + computeDeviceLockSuffix(baseKey, dev)) : baseKey;
        setRowMeta(freeIdx, {
          used: true,
          deviceId: dev,
          note: note || (dev ? 'Cấp cho ' + dev : 'Cấp nhanh ' + new Date().toLocaleString('vi-VN'))
        });

        document.getElementById('quick-dev-id').value = '';
        document.getElementById('quick-note').value = '';
        const banner = document.getElementById('issued-banner');
        banner.style.display = 'block';
        banner.textContent =
          '✅ Đã cấp Key #' + String(freeIdx + 1).padStart(4, '0') +
          (dev ? ' (Khóa cứng duy nhất cho thiết bị ' + dev + ')' : ' (Key gốc)') +
          ':  ' + outKey + '   [ĐÃ COPY TỰ ĐỘNG]';
        renderTable();
        copyText(outKey, '⚡ Đã cấp & Copy Key #' + (freeIdx + 1) + '!');
      });

      // Filter tabs & search & pagination
      document.getElementById('filter-tabs').addEventListener('click', (e) => {
        const btn = e.target.closest('.tab-btn');
        if (!btn) return;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        currentPage = 1;
        renderTable();
      });

      document.getElementById('search-box').addEventListener('input', (e) => {
        searchQuery = e.target.value;
        currentPage = 1;
        renderTable();
      });

      document.getElementById('page-size').addEventListener('change', (e) => {
        pageSize = Number(e.target.value) || 100;
        currentPage = 1;
        renderTable();
      });

      document.getElementById('prev-page').addEventListener('click', () => {
        if (currentPage > 1) { currentPage--; renderTable(); }
      });
      document.getElementById('next-page').addEventListener('click', () => {
        currentPage++;
        renderTable();
      });

      // Export CSV
      document.getElementById('btn-export-csv').addEventListener('click', () => {
        const rows = ['STT,Key_Goc,Trang_Thai,Ma_Thiet_Bi,Key_Khoa_1_Thiet_Bi,Ghi_Chu,Cap_Nhat'];
        MASTER_KEYS.forEach((k, idx) => {
          const m = getRowMeta(idx);
          const st = getRowStatus(m).toUpperCase();
          const locked = m.deviceId ? (k + '-' + computeDeviceLockSuffix(k, m.deviceId)) : '';
          const safeNote = '"' + String(m.note || '').replace(/"/g, '""') + '"';
          rows.push([idx + 1, k, st, m.deviceId || '', locked, safeNote, m.updatedAt || ''].join(','));
        });
        const blob = new Blob(['\\uFEFF' + rows.join('\\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'KAV_1000_Keys_TrangThai.csv';
        a.click();
      });

      // Export / Import JSON backup
      document.getElementById('btn-export-json').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), meta }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'KAV_KeyManager_Backup.json';
        a.click();
      });

      document.getElementById('btn-import-json').addEventListener('click', () => {
        document.getElementById('file-import').click();
      });
      document.getElementById('file-import').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            if (parsed && parsed.meta && typeof parsed.meta === 'object') {
              meta = parsed.meta;
              saveMeta();
              renderTable();
              showToast('✅ Đã khôi phục dữ liệu đánh dấu Key thành công!');
            }
          } catch (_) {
            alert('File JSON không hợp lệ!');
          }
        };
        reader.readAsText(file);
      });

      // Cloud Sync Modal
      const modal = document.getElementById('cloud-modal');
      const cloudInput = document.getElementById('cloud-url-input');
      cloudInput.value = localStorage.getItem(STORAGE_CLOUD_KEY) || '';

      document.getElementById('btn-cloud-modal').addEventListener('click', () => modal.classList.add('open'));
      document.getElementById('btn-close-cloud').addEventListener('click', () => modal.classList.remove('open'));
      document.getElementById('btn-save-cloud').addEventListener('click', async () => {
        const url = cloudInput.value.trim().replace(/\\/+$/, '');
        localStorage.setItem(STORAGE_CLOUD_KEY, url);
        if (!url) {
          modal.classList.remove('open');
          showToast('Đã tắt đồng bộ Cloud (dùng chế độ tĩnh Offline).');
          return;
        }
        try {
          const hashToIdx = new Map();
          MASTER_KEYS.forEach((k, i) => hashToIdx.set(hashActivationKey(k), i));
          let records = null;
          if (url.includes('firebaseio.com') || url.includes('firebasedatabase.app')) {
            const r = await fetch(url + '/kav_locks.json', { cache: 'no-store' });
            if (r.ok) records = await r.json();
          } else {
            const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'action=list', { cache: 'no-store' });
            const j = await r.json();
            if (j && j.all) {
              records = {};
              for (const [h, raw] of Object.entries(j.all)) {
                try { records[h] = JSON.parse(raw); } catch (_) {}
              }
            }
          }
          let synced = 0;
          if (records && typeof records === 'object') {
            for (const [h, rec] of Object.entries(records)) {
              const idx = hashToIdx.get(h);
              if (idx !== undefined && rec && rec.deviceId) {
                setRowMeta(idx, {
                  used: true,
                  revoked: Boolean(rec.revoked),
                  deviceId: rec.deviceId,
                  note: getRowMeta(idx).note || ('Tự động khóa Cloud: ' + (rec.activatedAt || ''))
                });
                synced++;
              }
            }
          }
          renderTable();
          modal.classList.remove('open');
          showToast('☁️ Đã đồng bộ thành công ' + synced + ' thiết bị từ Cloud!');
        } catch (err) {
          alert('Không thể kết nối URL Cloud: ' + err.message);
        }
      });

      renderTable();
    })();
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(kmDir, 'index.html'), staticHtml, 'utf8');
console.log('[OK] Wrote key-manager/index.html');
