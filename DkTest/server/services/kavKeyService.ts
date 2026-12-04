import crypto from "crypto";
import { z } from "zod";
import {
  adminDb,
  getFirestoreRestDoc,
  getFirestoreRestDocs,
  queryFirestoreRestDocs,
  setFirestoreRestDoc,
} from "../firebaseAdmin.js";
import {
  getOrCreateWallet,
  sanitizeVnd,
  invalidateWalletOverviewCache,
  invalidateStudentDetailsCache,
} from "./walletService.js";
import {
  validateVoucher,
  invalidateVouchersCache,
  invalidateVoucherUsagesCache,
} from "./voucherService.js";
import type {
  KavBoundDeviceInfo,
  KavKeyAdminSummary,
  KavKeyCatalogInfo,
  KavKeyPurchaseResponse,
  KavKeyStatus,
  KavLicenseKeyRecord,
} from "../../src/types/kavKey.js";
import type { StudentWallet, Voucher, VoucherUsage, WalletTransaction } from "../../src/types/index.js";

export const KAV_KEYS_COLLECTION = "kav_license_keys";
export const KAV_KEY_ORDERS_COLLECTION = "kav_key_orders";
export const KAV_KEY_UNIT_PRICE_VND = 15000;
export const KAV_KEY_TOOL_VERSION = "7.4.0";

const KEY_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const STATIC_KEY_PEPPER = "KAV_STATIC_2026_DKTEST_1KEY_1DEV_V74_9F3A";
const LEASE_HMAC_SECRET =
  process.env.KAV_KEY_LEASE_SECRET || "DKTEST_KAV_PRO_1KEY_1DEVICE_FIRESTORE_SECRET_2026";

export const kavPurchaseSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(10).default(1),
  deviceId: z.string().trim().max(64).optional().default(""),
  note: z.string().trim().max(120).optional().default(""),
  voucherCode: z.string().trim().max(40).optional().default(""),
  idempotencyKey: z.string().trim().max(120).optional().default(""),
});

export const kavActivateSchema = z.object({
  key: z.string().trim().min(10).max(64),
  deviceId: z.string().trim().min(6).max(64),
  deviceInfo: z
    .object({
      platform: z.string().max(80).optional(),
      ua: z.string().max(220).optional(),
      appKind: z.string().max(40).optional(),
    })
    .optional(),
});

export const kavVerifySchema = z.object({
  key: z.string().trim().min(10).max(64),
  deviceId: z.string().trim().min(6).max(64),
});

export const kavAdminGenerateSchema = z.object({
  count: z.coerce.number().int().min(1).max(50).default(1),
  deviceId: z.string().trim().max(64).optional().default(""),
  note: z.string().trim().max(160).optional().default("Admin cấp phát"),
  ownerEmail: z.string().trim().max(120).optional().default(""),
  ownerName: z.string().trim().max(120).optional().default(""),
});

class KavKeyServiceError extends Error {
  statusCode: number;
  code: string;
  missingVnd?: number;

  constructor(message: string, statusCode = 400, code = "kav_key_error", missingVnd?: number) {
    super(message);
    this.name = "KavKeyServiceError";
    this.statusCode = statusCode;
    this.code = code;
    this.missingVnd = missingVnd;
  }
}

export function kavMixHash64Hex(inputStr: string): string {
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
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

function hexToBase32Pairs(hex: string): string {
  let v1 = parseInt(hex.slice(0, 8), 16) >>> 0;
  let v2 = parseInt(hex.slice(8, 16), 16) >>> 0;
  let s1 = "";
  let s2 = "";
  for (let i = 0; i < 4; i++) {
    s1 += KEY_ALPHABET[v1 & 31];
    v1 >>>= 5;
    s2 += KEY_ALPHABET[v2 & 31];
    v2 >>>= 5;
  }
  return `${s1}-${s2}`;
}

export function normalizeKavKeyCode(raw: string): string {
  const cleaned = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  // Static offline device-locked key: KAVS-XXXX-XXXX-XXXX-XXXX
  const staticMatch = cleaned.match(/^(KAVS-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/);
  if (staticMatch) return staticMatch[1];
  const alnum = cleaned.replace(/-/g, "");
  if (/^KAVS[A-Z0-9]{16}$/.test(alnum)) {
    return `${alnum.slice(0, 4)}-${alnum.slice(4, 8)}-${alnum.slice(8, 12)}-${alnum.slice(12, 16)}-${alnum.slice(16, 20)}`;
  }
  // Standard 1-read online key: KAVP-XXXX-XXXX-XXXX
  const prefixed = cleaned.match(/^(KAV[PV]-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})(?:-[A-Z0-9]{6})?$/);
  if (prefixed) return prefixed[1];
  if (/^KAV[PV][A-Z0-9]{12}$/.test(alnum)) {
    return `${alnum.slice(0, 4)}-${alnum.slice(4, 8)}-${alnum.slice(8, 12)}-${alnum.slice(12, 16)}`;
  }
  return cleaned;
}

export function isStaticDeviceKeyFormat(normalizedKey: string): boolean {
  return /^KAVS-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(
    normalizedKey
  );
}

export function isValidKavKeyFormat(normalizedKey: string): boolean {
  if (isStaticDeviceKeyFormat(normalizedKey)) return true;
  return /^KAV[PV]-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(
    normalizedKey
  );
}

export function normalizeDeviceId(raw: string): string {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 64);
}

export function isValidKavDeviceId(deviceId: string): boolean {
  return /^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(deviceId);
}

export function computeStaticDeviceMac(p1: string, p2: string, normalizedDeviceId: string): string {
  const sig1 = kavMixHash64Hex(`${STATIC_KEY_PEPPER}|KAVS|${p1}-${p2}|${normalizedDeviceId}`);
  const sig2 = kavMixHash64Hex(`${sig1}|${normalizedDeviceId}|${p2}${p1}|${STATIC_KEY_PEPPER}`);
  return hexToBase32Pairs(sig2);
}

export function generateStaticDeviceKavKey(rawDeviceId: string): string {
  const dev = normalizeDeviceId(rawDeviceId);
  if (!isValidKavDeviceId(dev)) {
    throw new KavKeyServiceError(
      "Mã thiết bị không đúng định dạng KAVD-XXXX-XXXX (copy từ khung kích hoạt trong Tool KAV Pro).",
      400,
      "invalid_device_id"
    );
  }
  const bytes = crypto.randomBytes(8);
  let p = "";
  for (let i = 0; i < 8; i++) {
    p += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  const p1 = p.slice(0, 4);
  const p2 = p.slice(4, 8);
  const mac = computeStaticDeviceMac(p1, p2, dev);
  return `KAVS-${p1}-${p2}-${mac}`;
}

export function verifyStaticDeviceKavKey(rawKey: string, rawDeviceId: string): boolean {
  const key = normalizeKavKeyCode(rawKey);
  const dev = normalizeDeviceId(rawDeviceId);
  if (!isStaticDeviceKeyFormat(key) || !isValidKavDeviceId(dev)) return false;
  const parts = key.split("-");
  const expectedMac = computeStaticDeviceMac(parts[1], parts[2], dev);
  return `${parts[3]}-${parts[4]}` === expectedMac;
}

export function generateRandomKavKeyCode(): string {
  const bytes = crypto.randomBytes(12);
  let chars = "";
  for (let i = 0; i < 12; i++) {
    chars += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return `KAVP-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

export function computeServerLeaseToken(normalizedKey: string, normalizedDeviceId: string): string {
  return crypto
    .createHmac("sha256", LEASE_HMAC_SECRET)
    .update(`KAV_LEASE|${normalizedKey}|${normalizedDeviceId}`)
    .digest("hex")
    .slice(0, 32);
}

function normalizeRecord(raw: any, docId?: string): KavLicenseKeyRecord {
  const key = normalizeKavKeyCode(raw?.key || docId || "");
  return {
    id: docId || key,
    key,
    keyMode:
      raw?.keyMode === "static_device" || key.startsWith("KAVS-") ? "static_device" : "online_once",
    status: raw?.status === "revoked" ? "revoked" : "active",
    toolType: "kav_pro_toan12",
    priceVnd: sanitizeVnd(raw?.priceVnd ?? KAV_KEY_UNIT_PRICE_VND),
    originalPriceVnd: raw?.originalPriceVnd !== undefined ? sanitizeVnd(raw.originalPriceVnd) : undefined,
    discountVnd: raw?.discountVnd !== undefined ? sanitizeVnd(raw.discountVnd) : undefined,
    voucherCode: raw?.voucherCode ? String(raw.voucherCode) : undefined,
    ownerUid: String(raw?.ownerUid || ""),
    ownerEmail: raw?.ownerEmail ? String(raw.ownerEmail) : undefined,
    ownerName: raw?.ownerName ? String(raw.ownerName) : undefined,
    boundDeviceId: raw?.boundDeviceId ? String(raw.boundDeviceId) : null,
    boundDeviceInfo: raw?.boundDeviceInfo || null,
    boundAt: raw?.boundAt ? String(raw.boundAt) : null,
    lastVerifiedAt: raw?.lastVerifiedAt ? String(raw.lastVerifiedAt) : null,
    activationCount: Number(raw?.activationCount) || 0,
    transactionId: raw?.transactionId ? String(raw.transactionId) : undefined,
    orderId: raw?.orderId ? String(raw.orderId) : undefined,
    note: raw?.note ? String(raw.note) : undefined,
    createdAt: String(raw?.createdAt || new Date().toISOString()),
    updatedAt: String(raw?.updatedAt || new Date().toISOString()),
    revokedAt: raw?.revokedAt ? String(raw.revokedAt) : null,
    revokedBy: raw?.revokedBy ? String(raw.revokedBy) : null,
  };
}

const STUDENT_KAV_KEYS_CACHE_TTL_MS = 3 * 60 * 1000;
const ADMIN_KAV_KEYS_CACHE_TTL_MS = 2 * 60 * 1000;
const studentKavKeysCache = new Map<string, { items: KavLicenseKeyRecord[]; ts: number }>();
let adminKavKeysCache: { summary: KavKeyAdminSummary; limit: number; ts: number } | null = null;

export function invalidateKavKeysCache(uid?: string): void {
  adminKavKeysCache = null;
  if (uid) {
    studentKavKeysCache.delete(uid);
  } else {
    studentKavKeysCache.clear();
  }
}

export async function getMyKavKeys(uid: string, force = false): Promise<KavLicenseKeyRecord[]> {
  if (!uid) return [];
  const cached = studentKavKeysCache.get(uid);
  if (!force && cached && Date.now() - cached.ts < STUDENT_KAV_KEYS_CACHE_TTL_MS) {
    return cached.items;
  }
  let items: KavLicenseKeyRecord[] = [];
  if (adminDb) {
    const snap = await adminDb
      .collection(KAV_KEYS_COLLECTION)
      .where("ownerUid", "==", uid)
      .limit(30)
      .get();
    items = snap.docs
      .map((d) => normalizeRecord(d.data(), d.id))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } else {
    const docs = await queryFirestoreRestDocs(KAV_KEYS_COLLECTION, "ownerUid", uid, 30);
    items = docs
      .map((d: any) => normalizeRecord(d, d.id))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  studentKavKeysCache.set(uid, { items, ts: Date.now() });
  return items;
}

export async function getStudentKavKeyCatalog(
  uid: string,
  displayName?: string
): Promise<KavKeyCatalogInfo> {
  const [wallet, myKeys] = await Promise.all([
    getOrCreateWallet(uid, { fullName: displayName }),
    getMyKavKeys(uid),
  ]);
  return {
    productName: "Key KAV Pro v7.3 — Auto Toán 12 Toàn Khóa",
    version: KAV_KEY_TOOL_VERSION,
    priceVnd: KAV_KEY_UNIT_PRICE_VND,
    deviceLimit: 1,
    durationLabel: "Vĩnh viễn • Khóa chuẩn 1 thiết bị trên Firestore",
    highlights: [
      "Giải 100% toàn bộ 25/25 bài tập Toán 12 cục bộ (151/151 câu thực tế — 0 AI, 0 Gợi ý)",
      "Hỗ trợ đầy đủ PC Chrome/Edge Extension, Android APK tối ưu màn hình mobile & iOS Userscript",
      "Auto đăng nhập / đăng xuất đổi tài khoản KAV & tự tải lại tiến độ riêng theo từng acc",
      "Chế độ Auto Cày Thời Gian lặp vô hạn Nguyên hàm gốc + chỉnh nhanh mốc 0–1s / 5–15s / 15–30s / 30–60s",
      "Liên kết trực tiếp Firestore DkTEST — cấp key tức thì, khóa cứng 1 key / 1 thiết bị chuẩn 100%",
    ],
    walletBalanceVnd: sanitizeVnd(wallet.balanceVnd),
    myKeys,
  };
}

export async function purchaseKavKeysWithWallet(
  user: { uid: string; email?: string; displayName?: string },
  rawBody: unknown
): Promise<KavKeyPurchaseResponse> {
  const parsed = kavPurchaseSchema.parse(rawBody || {});
  const quantity = parsed.quantity;
  const uid = String(user.uid || "").trim();
  if (!uid) throw new KavKeyServiceError("Vui lòng đăng nhập để mua Key.", 401, "unauthorized");

  const originalTotalVnd = KAV_KEY_UNIT_PRICE_VND * quantity;
  let discountVnd = 0;
  let appliedVoucher: Voucher | null = null;
  const cleanVoucher = parsed.voucherCode.trim().toUpperCase();

  if (cleanVoucher) {
    const vCheck = await validateVoucher({
      code: cleanVoucher,
      uid,
      context: "document_unlock",
      amountVnd: originalTotalVnd,
    });
    if (!vCheck.valid || !vCheck.voucher) {
      throw new KavKeyServiceError(vCheck.message || "Mã giảm giá không hợp lệ.", 400, "invalid_voucher");
    }
    discountVnd = Math.min(originalTotalVnd, sanitizeVnd(vCheck.discountVnd));
    appliedVoucher = vCheck.voucher;
  }

  const totalToPayVnd = Math.max(0, originalTotalVnd - discountVnd);
  const cleanIdem = parsed.idempotencyKey
    ? parsed.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)
    : `kav_${uid}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const orderId = cleanIdem;
  const txId = `tx_kav_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const now = new Date().toISOString();

  const cleanDeviceId = parsed.deviceId ? normalizeDeviceId(parsed.deviceId) : "";
  if (cleanDeviceId && !isValidKavDeviceId(cleanDeviceId)) {
    throw new KavKeyServiceError(
      "Mã thiết bị không đúng định dạng KAVD-XXXX-XXXX (hãy copy đúng từ khung kích hoạt trong Tool KAV Pro).",
      400,
      "invalid_device_id"
    );
  }

  // Ensure wallet exists before purchase
  const initialWallet = await getOrCreateWallet(uid, { fullName: user.displayName });

  const buildGeneratedRecord = (
    keyCode: string,
    isStaticForDevice: boolean,
    ownerNameFallback: string
  ): KavLicenseKeyRecord => ({
    id: keyCode,
    key: keyCode,
    keyMode: isStaticForDevice ? "static_device" : "online_once",
    status: "active",
    toolType: "kav_pro_toan12",
    priceVnd: KAV_KEY_UNIT_PRICE_VND,
    originalPriceVnd: KAV_KEY_UNIT_PRICE_VND,
    discountVnd: Math.floor(discountVnd / quantity),
    ...(appliedVoucher ? { voucherCode: appliedVoucher.code } : {}),
    ownerUid: uid,
    ownerEmail: user.email || "",
    ownerName: user.displayName || ownerNameFallback || user.email || "Học sinh",
    boundDeviceId: isStaticForDevice ? cleanDeviceId : null,
    boundDeviceInfo: isStaticForDevice ? { platform: "static_bound", appKind: "kav_pro_v74" } : null,
    boundAt: isStaticForDevice ? now : null,
    lastVerifiedAt: isStaticForDevice ? now : null,
    activationCount: isStaticForDevice ? 1 : 0,
    transactionId: txId,
    orderId,
    note:
      parsed.note ||
      (isStaticForDevice
        ? `Key Tĩnh 0-Read gắn cứng ${cleanDeviceId} (Ví DkTEST)`
        : `Mua qua Ví DkTEST (${quantity} key)`),
    createdAt: now,
    updatedAt: now,
    revokedAt: null,
    revokedBy: null,
  });

  if (adminDb) {
    const result = await adminDb.runTransaction(async (transaction) => {
      const orderRef = adminDb.collection(KAV_KEY_ORDERS_COLLECTION).doc(orderId);
      const existingOrder = await transaction.get(orderRef);
      if (existingOrder.exists) {
        const od = existingOrder.data() as any;
        if (od.uid === uid && Array.isArray(od.keys)) {
          const wSnap = await transaction.get(adminDb.collection("wallets").doc(uid));
          const bal = wSnap.exists ? sanitizeVnd(wSnap.data()?.balanceVnd) : 0;
          return {
            success: true,
            keys: od.keys as KavLicenseKeyRecord[],
            newBalanceVnd: bal,
            totalPaidVnd: sanitizeVnd(od.totalPaidVnd),
            discountVnd: sanitizeVnd(od.discountVnd),
            transactionId: String(od.transactionId || ""),
            alreadyProcessed: true,
          };
        }
      }

      const walletRef = adminDb.collection("wallets").doc(uid);
      const walletSnap = await transaction.get(walletRef);
      const walletData = (walletSnap.exists ? walletSnap.data() : {}) as Partial<StudentWallet>;
      const currentBal = sanitizeVnd(walletData.balanceVnd);
      if (currentBal < totalToPayVnd) {
        const missing = totalToPayVnd - currentBal;
        throw new KavKeyServiceError(
          `Số dư Ví DkTEST không đủ (cần ${totalToPayVnd.toLocaleString("vi-VN")}đ, hiện có ${currentBal.toLocaleString("vi-VN")}đ, còn thiếu ${missing.toLocaleString("vi-VN")}đ). Vui lòng nạp thêm vào Ví DkTEST!`,
          400,
          "insufficient_balance",
          missing
        );
      }

      const generatedRecords: KavLicenseKeyRecord[] = [];
      const seenKeys = new Set<string>();
      for (let i = 0; i < quantity; i++) {
        const makeStatic = Boolean(cleanDeviceId && i === 0);
        let candidate = "";
        for (let guard = 0; guard < 12; guard++) {
          const c = makeStatic ? generateStaticDeviceKavKey(cleanDeviceId) : generateRandomKavKeyCode();
          if (seenKeys.has(c)) continue;
          const kSnap = await transaction.get(adminDb.collection(KAV_KEYS_COLLECTION).doc(c));
          if (!kSnap.exists) {
            candidate = c;
            break;
          }
        }
        if (!candidate) {
          throw new KavKeyServiceError("Không thể sinh mã Key duy nhất, vui lòng thử lại.", 500, "key_gen_collision");
        }
        seenKeys.add(candidate);
        generatedRecords.push(buildGeneratedRecord(candidate, makeStatic, walletData.fullName || ""));
      }

      const newBalanceVnd = currentBal - totalToPayVnd;
      const newSpentVnd = sanitizeVnd(walletData.totalSpentVnd) + totalToPayVnd;

      transaction.set(
        walletRef,
        {
          uid,
          balanceVnd: newBalanceVnd,
          totalSpentVnd: newSpentVnd,
          updatedAt: now,
        },
        { merge: true }
      );

      const walletTx: WalletTransaction = {
        id: txId,
        uid,
        type: "spend",
        amountVnd: -totalToPayVnd,
        balanceBeforeVnd: currentBal,
        balanceAfterVnd: newBalanceVnd,
        reason: `Mua ${quantity} Key KAV Pro v7.4 (${KAV_KEY_UNIT_PRICE_VND.toLocaleString("vi-VN")}đ/key)${cleanDeviceId ? ` • Máy ${cleanDeviceId}` : ""}${appliedVoucher ? ` • Voucher ${appliedVoucher.code}` : ""}`,
        referenceId: orderId,
        createdAt: now,
      } as any;
      transaction.set(adminDb.collection("wallet_transactions").doc(txId), walletTx);

      for (const rec of generatedRecords) {
        transaction.set(adminDb.collection(KAV_KEYS_COLLECTION).doc(rec.key), rec);
      }

      transaction.set(orderRef, {
        id: orderId,
        uid,
        quantity,
        deviceId: cleanDeviceId || null,
        unitPriceVnd: KAV_KEY_UNIT_PRICE_VND,
        originalTotalVnd,
        discountVnd,
        totalPaidVnd: totalToPayVnd,
        transactionId: txId,
        keys: generatedRecords,
        createdAt: now,
      });

      if (appliedVoucher) {
        const vRef = adminDb.collection("vouchers").doc(appliedVoucher.id);
        const vDoc = await transaction.get(vRef);
        if (vDoc.exists) {
          const vd = vDoc.data() as Voucher;
          transaction.set(
            vRef,
            { usedCount: (Number(vd.usedCount) || 0) + 1, updatedAt: now },
            { merge: true }
          );
        }
        const usageId = `vu_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
        const usageRec: VoucherUsage = {
          id: usageId,
          voucherId: appliedVoucher.id,
          voucherCode: appliedVoucher.code,
          uid,
          discountAmountVnd: discountVnd,
          orderAmountVnd: originalTotalVnd,
          usedAt: now,
        } as any;
        transaction.set(adminDb.collection("voucher_usages").doc(usageId), usageRec);
      }

      return {
        success: true,
        keys: generatedRecords,
        newBalanceVnd,
        totalPaidVnd: totalToPayVnd,
        discountVnd,
        transactionId: txId,
      };
    });

    invalidateWalletOverviewCache();
    invalidateStudentDetailsCache(uid);
    invalidateKavKeysCache(uid);
    if (appliedVoucher) {
      invalidateVouchersCache();
      invalidateVoucherUsagesCache();
    }
    return result;
  }

  // REST API Fallback Mode (matches aiShopService / courseService / walletService when running on Vercel without Admin SDK cert)
  const existingOrder = await getFirestoreRestDoc(KAV_KEY_ORDERS_COLLECTION, orderId, false);
  if (existingOrder && existingOrder.uid === uid && Array.isArray(existingOrder.keys)) {
    const wRest = (await getFirestoreRestDoc("wallets", uid, false)) || initialWallet;
    return {
      success: true,
      keys: existingOrder.keys as KavLicenseKeyRecord[],
      newBalanceVnd: sanitizeVnd(wRest.balanceVnd),
      totalPaidVnd: sanitizeVnd(existingOrder.totalPaidVnd),
      discountVnd: sanitizeVnd(existingOrder.discountVnd),
      transactionId: String(existingOrder.transactionId || ""),
      alreadyProcessed: true,
    };
  }

  const currentWallet = (await getFirestoreRestDoc("wallets", uid, false)) || initialWallet;
  const currentBal = sanitizeVnd(currentWallet.balanceVnd);
  if (currentBal < totalToPayVnd) {
    const missing = totalToPayVnd - currentBal;
    throw new KavKeyServiceError(
      `Số dư Ví DkTEST không đủ (cần ${totalToPayVnd.toLocaleString("vi-VN")}đ, hiện có ${currentBal.toLocaleString("vi-VN")}đ, còn thiếu ${missing.toLocaleString("vi-VN")}đ). Vui lòng nạp thêm vào Ví DkTEST!`,
      400,
      "insufficient_balance",
      missing
    );
  }

  const generatedRecords: KavLicenseKeyRecord[] = [];
  const seenKeys = new Set<string>();
  for (let i = 0; i < quantity; i++) {
    const makeStatic = Boolean(cleanDeviceId && i === 0);
    let candidate = "";
    for (let guard = 0; guard < 8; guard++) {
      const c = makeStatic ? generateStaticDeviceKavKey(cleanDeviceId) : generateRandomKavKeyCode();
      if (!seenKeys.has(c)) {
        candidate = c;
        break;
      }
    }
    seenKeys.add(candidate);
    generatedRecords.push(buildGeneratedRecord(candidate, makeStatic, currentWallet.fullName || ""));
  }

  const newBalanceVnd = currentBal - totalToPayVnd;
  const newSpentVnd = sanitizeVnd(currentWallet.totalSpentVnd) + totalToPayVnd;

  const walletUpdated = await setFirestoreRestDoc("wallets", uid, {
    ...currentWallet,
    uid,
    balanceVnd: newBalanceVnd,
    totalSpentVnd: newSpentVnd,
    updatedAt: now,
  });
  if (!walletUpdated) {
    throw new KavKeyServiceError(
      "Không thể trừ tiền Ví DkTEST trên Firestore (kiểm tra quyền ghi Firestore hoặc cấu hình Service Account).",
      503,
      "firestore_write_denied"
    );
  }

  const walletTx: WalletTransaction = {
    id: txId,
    uid,
    type: "spend",
    amountVnd: -totalToPayVnd,
    balanceBeforeVnd: currentBal,
    balanceAfterVnd: newBalanceVnd,
    reason: `Mua ${quantity} Key KAV Pro v7.4 (${KAV_KEY_UNIT_PRICE_VND.toLocaleString("vi-VN")}đ/key)${cleanDeviceId ? ` • Máy ${cleanDeviceId}` : ""}${appliedVoucher ? ` • Voucher ${appliedVoucher.code}` : ""}`,
    referenceId: orderId,
    createdAt: now,
  } as any;

  // Write admin transaction history, order record, and key records cleanly
  const writeJobs: Promise<any>[] = [
    setFirestoreRestDoc("wallet_transactions", txId, walletTx),
    setFirestoreRestDoc(KAV_KEY_ORDERS_COLLECTION, orderId, {
      id: orderId,
      uid,
      quantity,
      deviceId: cleanDeviceId || null,
      unitPriceVnd: KAV_KEY_UNIT_PRICE_VND,
      originalTotalVnd,
      discountVnd,
      totalPaidVnd: totalToPayVnd,
      transactionId: txId,
      keys: generatedRecords,
      createdAt: now,
    }),
    ...generatedRecords.map((rec) => setFirestoreRestDoc(KAV_KEYS_COLLECTION, rec.key, rec)),
  ];

  if (appliedVoucher) {
    const usageId = `vu_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
    writeJobs.push(
      setFirestoreRestDoc("vouchers", appliedVoucher.id, {
        ...appliedVoucher,
        usedCount: (Number(appliedVoucher.usedCount) || 0) + 1,
        updatedAt: now,
      }),
      setFirestoreRestDoc("voucher_usages", usageId, {
        id: usageId,
        voucherId: appliedVoucher.id,
        voucherCode: appliedVoucher.code,
        uid,
        discountAmountVnd: discountVnd,
        orderAmountVnd: originalTotalVnd,
        usedAt: now,
      })
    );
  }
  await Promise.all(writeJobs);

  invalidateWalletOverviewCache();
  invalidateStudentDetailsCache(uid);
  invalidateKavKeysCache(uid);
  if (appliedVoucher) {
    invalidateVouchersCache();
    invalidateVoucherUsagesCache();
  }

  return {
    success: true,
    keys: generatedRecords,
    newBalanceVnd,
    totalPaidVnd: totalToPayVnd,
    discountVnd,
    transactionId: txId,
  };
}

/**
 * STRICT 1-KEY-1-DEVICE ACTIVATION (Firestore Atomic Transaction)
 * Guarantees at most ONE physical/browser `deviceId` can EVER claim a key!
 */
export async function activateKavKeyForDevice(rawBody: unknown): Promise<{
  ok: boolean;
  key?: string;
  deviceId?: string;
  ownerName?: string;
  boundAt?: string;
  leaseToken?: string;
  alreadyBoundToThisDevice?: boolean;
  reason?: string;
  code?: string;
  statusCode?: number;
}> {
  const parsed = kavActivateSchema.parse(rawBody || {});
  const key = normalizeKavKeyCode(parsed.key);
  const deviceId = normalizeDeviceId(parsed.deviceId);

  if (!isValidKavKeyFormat(key)) {
    return {
      ok: false,
      statusCode: 400,
      code: "invalid_key_format",
      reason: "Định dạng Key không hợp lệ! Key chuẩn có dạng KAVP-XXXX-XXXX-XXXX.",
    };
  }
  if (deviceId.length < 6) {
    return {
      ok: false,
      statusCode: 400,
      code: "invalid_device_id",
      reason: "Mã định danh thiết bị không hợp lệ.",
    };
  }

  const now = new Date().toISOString();
  const safeDeviceInfo: KavBoundDeviceInfo = {
    platform: String(parsed.deviceInfo?.platform || "").slice(0, 80),
    ua: String(parsed.deviceInfo?.ua || "").slice(0, 220),
    appKind: String(parsed.deviceInfo?.appKind || "").slice(0, 40),
  };

  // Static zero-read offline device-bound key (KAVS-XXXX-XXXX-XXXX-XXXX)
  if (isStaticDeviceKeyFormat(key)) {
    if (!verifyStaticDeviceKavKey(key, deviceId)) {
      return {
        ok: false,
        statusCode: 403,
        code: "device_mismatch",
        reason: `Key tĩnh ${key} không khớp với thiết bị ${deviceId}! Mỗi máy chỉ dùng đúng Key sinh cho mã máy của mình.`,
      };
    }
    return {
      ok: true,
      key,
      deviceId,
      ownerName: "Thành viên DkTEST (Static 0-Read)",
      boundAt: now,
      leaseToken: computeServerLeaseToken(key, deviceId),
      alreadyBoundToThisDevice: true,
    };
  }

  if (adminDb) {
    const keyRef = adminDb.collection(KAV_KEYS_COLLECTION).doc(key);
    return await adminDb.runTransaction(async (transaction) => {
      const snap = await transaction.get(keyRef);
      if (!snap.exists) {
        return {
          ok: false,
          statusCode: 404,
          code: "key_not_found",
          reason: "Key không tồn tại trên hệ thống Firestore DkTEST! Hãy mua key chính chủ (15.000đ) tại DkTEST.",
        };
      }

      const data = normalizeRecord(snap.data(), snap.id);
      if (data.status === "revoked") {
        return {
          ok: false,
          statusCode: 403,
          code: "key_revoked",
          reason: "Key này đã bị Quản trị viên thu hồi / khóa!",
        };
      }

      // STRICT 1-KEY-1-DEVICE LOCK!
      if (data.boundDeviceId && data.boundDeviceId !== deviceId) {
        return {
          ok: false,
          statusCode: 403,
          code: "device_mismatch",
          reason: `Key ${key} đã được kích hoạt trên thiết bị khác (${data.boundDeviceId})! Mỗi Key chỉ dùng hợp lệ cho duy nhất 1 thiết bị.`,
        };
      }

      const alreadyBound = data.boundDeviceId === deviceId;
      const boundAt = data.boundAt || now;
      transaction.set(
        keyRef,
        {
          boundDeviceId: deviceId,
          boundDeviceInfo: alreadyBound ? data.boundDeviceInfo || safeDeviceInfo : safeDeviceInfo,
          boundAt,
          lastVerifiedAt: now,
          activationCount: (data.activationCount || 0) + 1,
          updatedAt: now,
        },
        { merge: true }
      );

      return {
        ok: true,
        key,
        deviceId,
        ownerName: data.ownerName || "Thành viên DkTEST",
        boundAt,
        leaseToken: computeServerLeaseToken(key, deviceId),
        alreadyBoundToThisDevice: alreadyBound,
      };
    });
  }

  // REST Fallback (dev only without Admin SDK credentials)
  const doc = await getFirestoreRestDoc(KAV_KEYS_COLLECTION, key);
  if (!doc) {
    return {
      ok: false,
      statusCode: 404,
      code: "key_not_found",
      reason: "Key không tồn tại trên Firestore DkTEST.",
    };
  }
  const data = normalizeRecord(doc, key);
  if (data.status === "revoked") {
    return { ok: false, statusCode: 403, code: "key_revoked", reason: "Key đã bị thu hồi." };
  }
  if (data.boundDeviceId && data.boundDeviceId !== deviceId) {
    return {
      ok: false,
      statusCode: 403,
      code: "device_mismatch",
      reason: `Key ${key} đã gắn cứng với thiết bị ${data.boundDeviceId}.`,
    };
  }
  await setFirestoreRestDoc(KAV_KEYS_COLLECTION, key, {
    ...data,
    boundDeviceId: deviceId,
    boundDeviceInfo: data.boundDeviceInfo || safeDeviceInfo,
    boundAt: data.boundAt || now,
    lastVerifiedAt: now,
    activationCount: (data.activationCount || 0) + 1,
    updatedAt: now,
  });
  return {
    ok: true,
    key,
    deviceId,
    ownerName: data.ownerName || "Thành viên DkTEST",
    boundAt: data.boundAt || now,
    leaseToken: computeServerLeaseToken(key, deviceId),
    alreadyBoundToThisDevice: data.boundDeviceId === deviceId,
  };
}

/**
 * Online verification check for an already activated device.
 */
export async function verifyKavKeyForDevice(rawBody: unknown): Promise<{
  ok: boolean;
  key?: string;
  deviceId?: string;
  ownerName?: string;
  leaseToken?: string;
  reason?: string;
  code?: string;
  statusCode?: number;
}> {
  const parsed = kavVerifySchema.parse(rawBody || {});
  const key = normalizeKavKeyCode(parsed.key);
  const deviceId = normalizeDeviceId(parsed.deviceId);

  if (!isValidKavKeyFormat(key)) {
    return { ok: false, statusCode: 400, code: "invalid_key_format", reason: "Key không hợp lệ." };
  }

  if (isStaticDeviceKeyFormat(key)) {
    if (!verifyStaticDeviceKavKey(key, deviceId)) {
      return {
        ok: false,
        statusCode: 403,
        code: "device_mismatch",
        reason: `Key tĩnh ${key} không thuộc thiết bị ${deviceId}!`,
      };
    }
    return {
      ok: true,
      key,
      deviceId,
      ownerName: "Thành viên DkTEST (Static 0-Read)",
      leaseToken: computeServerLeaseToken(key, deviceId),
    };
  }

  let rawDoc: any = null;
  if (adminDb) {
    const snap = await adminDb.collection(KAV_KEYS_COLLECTION).doc(key).get();
    if (snap.exists) rawDoc = snap.data();
  } else {
    rawDoc = await getFirestoreRestDoc(KAV_KEYS_COLLECTION, key);
  }

  if (!rawDoc) {
    return { ok: false, statusCode: 404, code: "key_not_found", reason: "Key không tồn tại trên hệ thống." };
  }
  const data = normalizeRecord(rawDoc, key);
  if (data.status === "revoked") {
    return { ok: false, statusCode: 403, code: "key_revoked", reason: "Key này đã bị Quản trị viên thu hồi!" };
  }
  if (!data.boundDeviceId) {
    return {
      ok: false,
      statusCode: 403,
      code: "not_bound",
      reason: "Key chưa được kích hoạt hoặc đã được gỡ khóa thiết bị. Vui lòng bấm kích hoạt lại.",
    };
  }
  if (data.boundDeviceId !== deviceId) {
    return {
      ok: false,
      statusCode: 403,
      code: "device_mismatch",
      reason: `Key ${key} thuộc thiết bị khác (${data.boundDeviceId}). Mỗi thiết bị cần 1 Key riêng!`,
    };
  }

  return {
    ok: true,
    key,
    deviceId,
    ownerName: data.ownerName || "Thành viên DkTEST",
    leaseToken: computeServerLeaseToken(key, deviceId),
  };
}

// =========================================================================
// Admin Management Helpers
// =========================================================================
export async function adminListKavKeys(limitCount = 100, force = false): Promise<KavKeyAdminSummary> {
  const safeLimit = Math.min(200, Math.max(10, limitCount));
  if (!force && adminKavKeysCache && adminKavKeysCache.limit >= safeLimit && Date.now() - adminKavKeysCache.ts < ADMIN_KAV_KEYS_CACHE_TTL_MS) {
    return adminKavKeysCache.summary;
  }
  let items: KavLicenseKeyRecord[] = [];
  if (adminDb) {
    const snap = await adminDb.collection(KAV_KEYS_COLLECTION).limit(safeLimit).get();
    items = snap.docs
      .map((d) => normalizeRecord(d.data(), d.id))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } else {
    const raw = await getFirestoreRestDocs(KAV_KEYS_COLLECTION, safeLimit);
    items = raw
      .map((d: any) => normalizeRecord(d, d.id))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  let activeBoundKeys = 0;
  let activeUnboundKeys = 0;
  let revokedKeys = 0;
  let totalRevenueVnd = 0;

  for (const it of items) {
    if (it.status === "revoked") {
      revokedKeys++;
    } else if (it.boundDeviceId) {
      activeBoundKeys++;
    } else {
      activeUnboundKeys++;
    }
    if (it.transactionId) {
      totalRevenueVnd += Math.max(0, sanitizeVnd(it.priceVnd) - sanitizeVnd(it.discountVnd || 0));
    }
  }

  const summary: KavKeyAdminSummary = {
    totalKeys: items.length,
    activeBoundKeys,
    activeUnboundKeys,
    revokedKeys,
    totalRevenueVnd,
    items,
  };
  adminKavKeysCache = { summary, limit: safeLimit, ts: Date.now() };
  return summary;
}

export async function adminGenerateKavKeys(
  actor: { uid: string; email?: string; displayName?: string },
  rawBody: unknown
): Promise<KavLicenseKeyRecord[]> {
  const parsed = kavAdminGenerateSchema.parse(rawBody || {});
  const cleanDeviceId = parsed.deviceId ? normalizeDeviceId(parsed.deviceId) : "";
  if (cleanDeviceId && !isValidKavDeviceId(cleanDeviceId)) {
    throw new KavKeyServiceError(
      "Mã thiết bị không đúng định dạng KAVD-XXXX-XXXX.",
      400,
      "invalid_device_id"
    );
  }
  const now = new Date().toISOString();
  const created: KavLicenseKeyRecord[] = [];
  const totalCount = cleanDeviceId ? 1 : parsed.count;

  for (let i = 0; i < totalCount; i++) {
    const isStatic = Boolean(cleanDeviceId);
    let key = "";
    for (let guard = 0; guard < 10; guard++) {
      const candidate = isStatic ? generateStaticDeviceKavKey(cleanDeviceId) : generateRandomKavKeyCode();
      const exists = adminDb
        ? (await adminDb.collection(KAV_KEYS_COLLECTION).doc(candidate).get()).exists
        : Boolean(await getFirestoreRestDoc(KAV_KEYS_COLLECTION, candidate));
      if (!exists) {
        key = candidate;
        break;
      }
    }
    if (!key) throw new KavKeyServiceError("Không thể sinh mã Key mới.", 500, "gen_failed");

    const rec: KavLicenseKeyRecord = {
      id: key,
      key,
      keyMode: isStatic ? "static_device" : "online_once",
      status: "active",
      toolType: "kav_pro_toan12",
      priceVnd: KAV_KEY_UNIT_PRICE_VND,
      ownerUid: actor.uid,
      ownerEmail: parsed.ownerEmail || actor.email || "",
      ownerName: parsed.ownerName || actor.displayName || "Admin cấp phát",
      boundDeviceId: isStatic ? cleanDeviceId : null,
      boundDeviceInfo: isStatic ? { platform: "static_bound", appKind: "admin_static" } : null,
      boundAt: isStatic ? now : null,
      lastVerifiedAt: isStatic ? now : null,
      activationCount: isStatic ? 1 : 0,
      note: parsed.note || (isStatic ? `Admin cấp Key Tĩnh 0-Read cho ${cleanDeviceId}` : "Admin tạo thủ công"),
      createdAt: now,
      updatedAt: now,
      revokedAt: null,
      revokedBy: null,
    };

    if (adminDb) {
      await adminDb.collection(KAV_KEYS_COLLECTION).doc(key).set(rec);
    } else {
      await setFirestoreRestDoc(KAV_KEYS_COLLECTION, key, rec);
    }
    created.push(rec);
  }
  invalidateKavKeysCache();
  return created;
}

export async function adminResetKavKeyDevice(rawKey: string): Promise<KavLicenseKeyRecord> {
  const key = normalizeKavKeyCode(rawKey);
  const now = new Date().toISOString();
  if (adminDb) {
    const ref = adminDb.collection(KAV_KEYS_COLLECTION).doc(key);
    const snap = await ref.get();
    if (!snap.exists) throw new KavKeyServiceError("Không tìm thấy Key.", 404, "key_not_found");
    const patch = { boundDeviceId: null, boundDeviceInfo: null, boundAt: null, updatedAt: now };
    await ref.set(patch, { merge: true });
    invalidateKavKeysCache();
    return normalizeRecord({ ...snap.data(), ...patch }, key);
  }
  const existing = await getFirestoreRestDoc(KAV_KEYS_COLLECTION, key);
  if (!existing) throw new KavKeyServiceError("Không tìm thấy Key.", 404, "key_not_found");
  const updated = { ...existing, boundDeviceId: null, boundDeviceInfo: null, boundAt: null, updatedAt: now };
  await setFirestoreRestDoc(KAV_KEYS_COLLECTION, key, updated);
  invalidateKavKeysCache();
  return normalizeRecord(updated, key);
}

export async function adminSetKavKeyStatus(
  rawKey: string,
  status: KavKeyStatus,
  actorUid: string
): Promise<KavLicenseKeyRecord> {
  const key = normalizeKavKeyCode(rawKey);
  const now = new Date().toISOString();
  const patch = {
    status,
    revokedAt: status === "revoked" ? now : null,
    revokedBy: status === "revoked" ? actorUid : null,
    updatedAt: now,
  };
  if (adminDb) {
    const ref = adminDb.collection(KAV_KEYS_COLLECTION).doc(key);
    const snap = await ref.get();
    if (!snap.exists) throw new KavKeyServiceError("Không tìm thấy Key.", 404, "key_not_found");
    await ref.set(patch, { merge: true });
    invalidateKavKeysCache();
    return normalizeRecord({ ...snap.data(), ...patch }, key);
  }
  const existing = await getFirestoreRestDoc(KAV_KEYS_COLLECTION, key);
  if (!existing) throw new KavKeyServiceError("Không tìm thấy Key.", 404, "key_not_found");
  const updated = { ...existing, ...patch };
  await setFirestoreRestDoc(KAV_KEYS_COLLECTION, key, updated);
  invalidateKavKeysCache();
  return normalizeRecord(updated, key);
}
