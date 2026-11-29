export type KavKeyStatus = "active" | "revoked";
export type KavKeyMode = "static_device" | "online_once";

export interface KavBoundDeviceInfo {
  platform?: string;
  ua?: string;
  appKind?: string;
}

export interface KavLicenseKeyRecord {
  id: string;
  key: string;
  keyMode?: KavKeyMode;
  status: KavKeyStatus;
  toolType: "kav_pro_toan12";
  priceVnd: number;
  originalPriceVnd?: number;
  discountVnd?: number;
  voucherCode?: string;
  ownerUid: string;
  ownerEmail?: string;
  ownerName?: string;
  boundDeviceId: string | null;
  boundDeviceInfo?: KavBoundDeviceInfo | null;
  boundAt?: string | null;
  lastVerifiedAt?: string | null;
  activationCount: number;
  transactionId?: string;
  orderId?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
  revokedAt?: string | null;
  revokedBy?: string | null;
}

export interface KavKeyCatalogInfo {
  productName: string;
  version: string;
  priceVnd: number;
  deviceLimit: 1;
  durationLabel: string;
  highlights: string[];
  walletBalanceVnd: number;
  myKeys: KavLicenseKeyRecord[];
}

export interface KavKeyPurchaseResponse {
  success: boolean;
  keys: KavLicenseKeyRecord[];
  newBalanceVnd: number;
  totalPaidVnd: number;
  discountVnd: number;
  transactionId: string;
  alreadyProcessed?: boolean;
}

export interface KavKeyAdminSummary {
  totalKeys: number;
  activeBoundKeys: number;
  activeUnboundKeys: number;
  revokedKeys: number;
  totalRevenueVnd: number;
  items: KavLicenseKeyRecord[];
}
