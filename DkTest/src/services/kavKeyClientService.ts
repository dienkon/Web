import { api } from "./apiClient";
import type {
  KavKeyAdminSummary,
  KavKeyCatalogInfo,
  KavKeyPurchaseResponse,
  KavLicenseKeyRecord,
} from "../types/kavKey";

export function makeKavIdempotencyKey(prefix = "kav"): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function fetchKavKeyCatalogApi(): Promise<KavKeyCatalogInfo> {
  const res = await api.get<KavKeyCatalogInfo & { success?: boolean }>("/api/kav-keys/catalog");
  return {
    productName: res.productName,
    version: res.version,
    priceVnd: res.priceVnd ?? 15000,
    deviceLimit: 1,
    durationLabel: res.durationLabel,
    highlights: Array.isArray(res.highlights) ? res.highlights : [],
    walletBalanceVnd: Number(res.walletBalanceVnd) || 0,
    myKeys: Array.isArray(res.myKeys) ? res.myKeys : [],
  };
}

export async function purchaseKavKeysApi(payload: {
  quantity: number;
  deviceId?: string;
  note?: string;
  voucherCode?: string;
  idempotencyKey?: string;
}): Promise<KavKeyPurchaseResponse> {
  return await api.post<KavKeyPurchaseResponse>("/api/kav-keys/purchase", payload);
}

export async function adminFetchKavKeysApi(): Promise<KavKeyAdminSummary> {
  return await api.get<KavKeyAdminSummary>("/api/kav-keys/admin/list");
}

export async function adminGenerateKavKeysApi(payload: {
  count: number;
  deviceId?: string;
  note?: string;
  ownerEmail?: string;
  ownerName?: string;
}): Promise<{ success: boolean; keys: KavLicenseKeyRecord[] }> {
  return await api.post<{ success: boolean; keys: KavLicenseKeyRecord[] }>("/api/kav-keys/admin/generate", payload);
}

export async function adminResetKavKeyDeviceApi(key: string): Promise<{ success: boolean; item: KavLicenseKeyRecord }> {
  return await api.post<{ success: boolean; item: KavLicenseKeyRecord }>(
    `/api/kav-keys/admin/${encodeURIComponent(key)}/reset-device`
  );
}

export async function adminRevokeKavKeyApi(key: string): Promise<{ success: boolean; item: KavLicenseKeyRecord }> {
  return await api.post<{ success: boolean; item: KavLicenseKeyRecord }>(
    `/api/kav-keys/admin/${encodeURIComponent(key)}/revoke`
  );
}

export async function adminRestoreKavKeyApi(key: string): Promise<{ success: boolean; item: KavLicenseKeyRecord }> {
  return await api.post<{ success: boolean; item: KavLicenseKeyRecord }>(
    `/api/kav-keys/admin/${encodeURIComponent(key)}/restore`
  );
}
