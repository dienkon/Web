import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  KeyRound,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Smartphone,
  Sparkles,
  Lock,
  Unlock,
  Plus,
  RotateCcw,
  Ban,
  ShoppingCart,
  Cpu,
  Clock,
  Tag,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import type { KavKeyAdminSummary, KavKeyCatalogInfo, KavLicenseKeyRecord } from "../../types/kavKey";
import {
  adminFetchKavKeysApi,
  adminGenerateKavKeysApi,
  adminResetKavKeyDeviceApi,
  adminRestoreKavKeyApi,
  adminRevokeKavKeyApi,
  fetchKavKeyCatalogApi,
  makeKavIdempotencyKey,
  purchaseKavKeysApi,
} from "../../services/kavKeyClientService";

const UNIT_PRICE_VND = 15000;

function formatVnd(n: number): string {
  return `${Math.max(0, Math.round(Number(n) || 0)).toLocaleString("vi-VN")}đ`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function StudentKavKeyShop() {
  const { user, userProfile, role } = useAuth();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin/");
  const isAdmin =
    role === "admin" ||
    role === "super_admin" ||
    userProfile?.role === "admin" ||
    userProfile?.role === "super_admin";

  const [activeTab, setActiveTab] = useState<"buy" | "my_keys" | "admin">(
    isAdminRoute && isAdmin ? "admin" : "buy"
  );
  const [catalog, setCatalog] = useState<KavKeyCatalogInfo | null>(null);
  const [adminData, setAdminData] = useState<KavKeyAdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Purchase form state (auto-reads ?deviceId=KAVD-... when opened from KAV Pro Tool!)
  const [quantity, setQuantity] = useState(1);
  const [deviceIdInput, setDeviceIdInput] = useState(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      return (sp.get("deviceId") || "").trim().toUpperCase();
    } catch {
      return "";
    }
  });
  const [voucherCode, setVoucherCode] = useState("");
  const [note, setNote] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeKavIdempotencyKey("kav_buy"));
  const [purchasing, setPurchasing] = useState(false);
  const [justBoughtKeys, setJustBoughtKeys] = useState<KavLicenseKeyRecord[]>([]);
  const [copiedKey, setCopiedKey] = useState<string>("");

  // Admin generate form state
  const [adminGenCount, setAdminGenCount] = useState(1);
  const [adminGenDeviceId, setAdminGenDeviceId] = useState("");
  const [adminGenNote, setAdminGenNote] = useState("");
  const [adminGenOwner, setAdminGenOwner] = useState("");
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminFilter, setAdminFilter] = useState<"all" | "bound" | "unbound" | "revoked">("all");
  const [adminSearch, setAdminSearch] = useState("");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const cat = await fetchKavKeyCatalogApi();
      setCatalog(cat);
      if (isAdmin) {
        try {
          const adm = await adminFetchKavKeysApi();
          setAdminData(adm);
        } catch {
          // ignore if admin API unavailable
        }
      }
    } catch (err: any) {
      setToast({
        type: "error",
        message: err?.message || "Không tải được dữ liệu cửa hàng Key KAV.",
      });
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(text);
      setTimeout(() => setCopiedKey((prev) => (prev === text ? "" : prev)), 2000);
    } catch {
      setToast({ type: "error", message: "Không thể tự copy — hãy bôi đen và copy thủ công." });
    }
  };

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setToast({ type: "error", message: "Vui lòng đăng nhập tài khoản DkTEST trước khi mua Key." });
      return;
    }
    setPurchasing(true);
    try {
      const cleanDev = deviceIdInput.trim().toUpperCase();
      const res = await purchaseKavKeysApi({
        quantity,
        deviceId: cleanDev || undefined,
        voucherCode: voucherCode.trim() || undefined,
        note: note.trim() || undefined,
        idempotencyKey,
      });
      setJustBoughtKeys(res.keys || []);
      setIdempotencyKey(makeKavIdempotencyKey("kav_buy"));
      setVoucherCode("");
      setNote("");
      setToast({
        type: "success",
        message: cleanDev
          ? `🎉 Mua thành công Key Tĩnh 0-Read gắn cứng máy ${cleanDev} (${formatVnd(res.totalPaidVnd)})! Copy dán vào Tool là mở ngay lập tức.`
          : `🎉 Mua thành công ${res.keys.length} Key KAV Pro (${formatVnd(res.totalPaidVnd)})! Key đã sẵn sàng kích hoạt.`,
      });
      await loadData();
    } catch (err: any) {
      setToast({
        type: "error",
        message: err?.message || "Mua Key thất bại. Vui lòng kiểm tra số dư Ví DkTEST.",
      });
    } finally {
      setPurchasing(false);
    }
  };

  const handleAdminGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminBusy(true);
    try {
      const cleanAdmDev = adminGenDeviceId.trim().toUpperCase();
      const res = await adminGenerateKavKeysApi({
        count: adminGenCount,
        deviceId: cleanAdmDev || undefined,
        note: adminGenNote.trim() || "Admin cấp phát",
        ownerName: adminGenOwner.trim() || undefined,
      });
      setToast({
        type: "success",
        message: cleanAdmDev
          ? `✅ Đã tạo Key Tĩnh 0-Read cho thiết bị ${cleanAdmDev} & lưu lịch sử Admin!`
          : `✅ Đã tạo thành công ${res.keys.length} Key mới trên Firestore!`,
      });
      setAdminGenDeviceId("");
      setAdminGenNote("");
      setAdminGenOwner("");
      await loadData();
    } catch (err: any) {
      setToast({ type: "error", message: err?.message || "Không thể tạo Key mới." });
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminAction = async (
    action: "reset" | "revoke" | "restore",
    keyCode: string
  ) => {
    setAdminBusy(true);
    try {
      if (action === "reset") {
        await adminResetKavKeyDeviceApi(keyCode);
        setToast({ type: "success", message: `🔓 Đã gỡ khóa thiết bị cho Key ${keyCode}.` });
      } else if (action === "revoke") {
        await adminRevokeKavKeyApi(keyCode);
        setToast({ type: "success", message: `⛔ Đã thu hồi Key ${keyCode}.` });
      } else {
        await adminRestoreKavKeyApi(keyCode);
        setToast({ type: "success", message: `✅ Đã khôi phục Key ${keyCode}.` });
      }
      await loadData();
    } catch (err: any) {
      setToast({ type: "error", message: err?.message || "Thao tác thất bại." });
    } finally {
      setAdminBusy(false);
    }
  };

  const unitPrice = catalog?.priceVnd ?? UNIT_PRICE_VND;
  const totalPrice = unitPrice * quantity;
  const balance = catalog?.walletBalanceVnd ?? 0;
  const missingVnd = Math.max(0, totalPrice - balance);
  const myKeys = catalog?.myKeys || [];

  const filteredAdminItems = (adminData?.items || []).filter((it) => {
    if (adminFilter === "bound" && (!it.boundDeviceId || it.status === "revoked")) return false;
    if (adminFilter === "unbound" && (it.boundDeviceId || it.status === "revoked")) return false;
    if (adminFilter === "revoked" && it.status !== "revoked") return false;
    const q = adminSearch.trim().toLowerCase();
    if (q) {
      const hay = `${it.key} ${it.ownerName || ""} ${it.ownerEmail || ""} ${it.boundDeviceId || ""} ${it.note || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto p-4 sm:p-8">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
            Cửa hàng Key KAV Pro — 15.000đ
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Đăng nhập tài khoản DkTEST để mua Key tự động bằng Ví DkTEST, quản lý mã kích hoạt chuẩn 1 thiết bị / 1 key trên Firestore.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-colors"
          >
            Đăng nhập DkTEST ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 max-w-md rounded-2xl px-4 py-3 shadow-xl border flex items-start gap-2.5 text-sm font-semibold ${
            toast.type === "success"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-rose-600 text-white border-rose-500"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-sky-950 text-white p-5 sm:p-7 shadow-lg border border-emerald-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>KAV Pro v7.4 • Key Tĩnh 0-Read &amp; Đa Luồng Song Song</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Mua Key KAV Auto Toán 12 —{" "}
              <span className="text-emerald-300">{formatVnd(unitPrice)}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Giải đúng 100% toàn bộ 25/25 bài tập Toán 12 (0 AI • 0 Gợi ý), Auto Cày Thời Gian, Auto Đăng nhập / Đổi Acc, tối ưu riêng giao diện Mobile &amp; PC. Mỗi Key khóa chuẩn 100% cho 1 thiết bị trên Firestore.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-4 py-3 text-left md:text-right">
              <div className="text-[11px] uppercase tracking-wider text-emerald-200 font-bold flex items-center gap-1.5 md:justify-end">
                <Wallet className="w-3.5 h-3.5" />
                Số dư Ví DkTEST
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {formatVnd(balance)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/student/wallet"
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-colors"
              >
                + Nạp Ví ngay
              </Link>
              <button
                type="button"
                onClick={() => void loadData()}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                title="Làm mới dữ liệu"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab("buy")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "buy"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Mua Key ({formatVnd(unitPrice)})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("my_keys")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "my_keys"
              ? "bg-sky-600 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Key của tôi</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
              activeTab === "my_keys"
                ? "bg-white/20 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            }`}
          >
            {myKeys.length}
          </span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab("admin")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === "admin"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Quản trị Key ({adminData?.totalKeys ?? 0})</span>
          </button>
        )}
      </div>

      {/* TAB 1: BUY KEY */}
      {activeTab === "buy" && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Left: Checkout Card */}
          <form
            onSubmit={handlePurchase}
            className="lg:col-span-3 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-emerald-600" />
                  Đặt mua Key KAV Pro v7.4
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Cấp mã tức thì bằng Ví DkTEST • Hỗ trợ Key Tĩnh 0-Read gắn cứng theo Mã thiết bị
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatVnd(unitPrice)}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  / 1 Key • 1 Thiết bị
                </div>
              </div>
            </div>

            {/* Quantity selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Số lượng Key (mỗi thiết bị sử dụng riêng 1 Key)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 5].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuantity(q)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      quantity === q
                        ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {q} Key
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                  className="w-20 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-center text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Device ID input for Static Zero-Read Offline Key */}
            <div className="space-y-1.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Mã thiết bị KAV (khuyên nhập để nhận Key Tĩnh 0-Read)
                </label>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    /^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(deviceIdInput.trim().toUpperCase())
                      ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(deviceIdInput.trim().toUpperCase())
                    ? "⚡ Key Tĩnh KAVS (0 Read Firestore)"
                    : "🌐 Key Linh hoạt KAVP (1 Read kích hoạt)"}
                </span>
              </div>
              <input
                type="text"
                value={deviceIdInput}
                onChange={(e) => setDeviceIdInput(e.target.value.toUpperCase())}
                placeholder="VD: KAVD-THE7-2EJV (Copy trong khung kích hoạt Tool KAV Pro)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 text-sm font-mono font-bold text-slate-900 dark:text-white uppercase tracking-wider"
              />
              <p className="text-[11px] text-sky-800/80 dark:text-sky-300/80 leading-snug">
                Nhập đúng Mã thiết bị để sinh <b>Key Tĩnh (KAVS-...)</b> mở khóa tức thì không tốn lượt đọc Firestore (chỉ lưu lịch sử giao dịch Admin). Để trống nếu muốn mua Key linh hoạt dùng cho máy bất kỳ.
              </p>
            </div>

            {/* Optional Voucher & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-amber-500" />
                  Mã Voucher (nếu có)
                </label>
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="VD: GIAM5K"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ghi chú thiết bị (tùy chọn)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Máy tính ở nhà / Điện thoại Android"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Summary Box */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Đơn giá Key KAV Pro</span>
                <span className="font-bold tabular-nums">{formatVnd(unitPrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Số lượng</span>
                <span className="font-bold tabular-nums">× {quantity}</span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center">
                <span className="font-bold text-slate-900 dark:text-white">Tổng thanh toán</span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatVnd(totalPrice)}
                </span>
              </div>
            </div>

            {missingVnd > 0 && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
                <span>
                  Ví DkTEST còn thiếu <b>{formatVnd(missingVnd)}</b> để mua {quantity} Key (hiện có {formatVnd(balance)}).
                </span>
                <Link
                  to="/student/wallet"
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-center shrink-0"
                >
                  Nạp Ví DkTEST →
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={purchasing || missingVnd > 0}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {purchasing
                  ? "Đang khởi tạo Key trên Firestore..."
                  : `Mua ngay ${quantity} Key — ${formatVnd(totalPrice)}`}
              </span>
            </button>

            {/* Instant Bought Keys Showcase */}
            {justBoughtKeys.length > 0 && (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-700 p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-black text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Key mới mua đã sẵn sàng — Copy dán thẳng vào Tool KAV Pro v7.3!</span>
                </div>
                <div className="space-y-2">
                  {justBoughtKeys.map((k) => (
                    <div
                      key={k.key}
                      className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2.5 border border-emerald-200 dark:border-emerald-800"
                    >
                      <code className="text-sm sm:text-base font-black tracking-wider text-emerald-700 dark:text-emerald-300 select-all">
                        {k.key}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(k.key)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedKey === k.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === k.key ? "Đã copy" : "Copy Key"}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Right: Feature Highlights & Activation Guide */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Quyền lợi Key KAV Pro v7.3
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {(catalog?.highlights || [
                  "Giải 100% toàn bộ 25/25 bài tập Toán 12 cục bộ (0 AI, 0 Gợi ý)",
                  "Hỗ trợ PC Extension, Android APK tối ưu mobile & iOS Userscript",
                  "Auto đăng nhập / đổi tài khoản KAV & tự đồng bộ tiến độ theo acc",
                  "Chế độ Auto Cày Thời Gian + mốc chỉnh nhanh 0–1s / 5–15s / 15–30s / 30–60s",
                  "Khóa cứng 1 Key = 1 Thiết bị trên Firestore DkTEST",
                ]).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-sky-500" />
                Hướng dẫn kích hoạt (3 bước)
              </h3>
              <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  Bấm <b>Mua ngay</b> ở bên trái (15.000đ/key) để nhận mã dạng <code className="font-bold text-emerald-600 dark:text-emerald-400">KAVP-XXXX-XXXX-XXXX</code>.
                </li>
                <li>
                  Mở <b>KAV Pro v7.3</b> trên PC (Chrome/Edge Extension) hoặc điện thoại (App Android APK / Userscript).
                </li>
                <li>
                  Dán Key vào khung kích hoạt và bấm <b>🔓 Kích hoạt Key</b>. Hệ thống sẽ gắn cứng 100% thiết bị đó lên Firestore DkTEST.
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY KEYS */}
      {activeTab === "my_keys" && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Danh sách Key KAV Pro của bạn ({myKeys.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đồng bộ trực tiếp từ Firestore DkTEST — mỗi Key gắn duy nhất 1 thiết bị.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("buy")}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Mua thêm Key</span>
            </button>
          </div>

          {myKeys.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <KeyRound className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Bạn chưa sở hữu Key KAV Pro nào.
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("buy")}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Mua ngay chỉ 15.000đ →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myKeys.map((k) => {
                const isRevoked = k.status === "revoked";
                const isBound = Boolean(k.boundDeviceId);
                return (
                  <div
                    key={k.key}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="text-sm sm:text-base font-black tracking-wider text-slate-900 dark:text-white select-all">
                          {k.key}
                        </code>
                        {isRevoked ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                            ⛔ Đã thu hồi
                          </span>
                        ) : isBound ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Đã gắn thiết bị
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                            <Unlock className="w-3 h-3" /> Chưa kích hoạt
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Mua lúc: {formatDateTime(k.createdAt)}
                        </span>
                        {isBound && (
                          <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                            <Cpu className="w-3 h-3" /> Thiết bị: <b>{k.boundDeviceId}</b> ({formatDateTime(k.boundAt)})
                          </span>
                        )}
                        {k.note && <span>Ghi chú: {k.note}</span>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy(k.key)}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-90 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedKey === k.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === k.key ? "Đã copy" : "Copy Key"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADMIN KEY MANAGEMENT */}
      {activeTab === "admin" && isAdmin && (
        <div className="space-y-5">
          {/* Admin KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-[11px] text-slate-500 font-bold">Tổng Key</div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {adminData?.totalKeys ?? 0}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-[11px] text-sky-600 font-bold">Đã gắn máy</div>
              <div className="text-xl font-black text-sky-600 mt-1 tabular-nums">
                {adminData?.activeBoundKeys ?? 0}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-[11px] text-emerald-600 font-bold">Chưa gắn máy</div>
              <div className="text-xl font-black text-emerald-600 mt-1 tabular-nums">
                {adminData?.activeUnboundKeys ?? 0}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-[11px] text-rose-600 font-bold">Đã thu hồi</div>
              <div className="text-xl font-black text-rose-600 mt-1 tabular-nums">
                {adminData?.revokedKeys ?? 0}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-[11px] text-amber-600 font-bold">Doanh thu Ví</div>
              <div className="text-lg font-black text-amber-600 mt-1 tabular-nums">
                {formatVnd(adminData?.totalRevenueVnd ?? 0)}
              </div>
            </div>
          </div>

          {/* Admin Quick Generate Form */}
          <form
            onSubmit={handleAdminGenerate}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col sm:flex-row gap-3 items-end"
          >
            <div className="w-full sm:w-28 space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Số lượng</label>
              <input
                type="number"
                min={1}
                max={50}
                value={adminGenCount}
                onChange={(e) => setAdminGenCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold"
              />
            </div>
            <div className="w-full sm:flex-1 space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Mã thiết bị (tùy chọn → Key Tĩnh 0-Read)</label>
              <input
                type="text"
                value={adminGenDeviceId}
                onChange={(e) => setAdminGenDeviceId(e.target.value.toUpperCase())}
                placeholder="KAVD-XXXX-XXXX (trống = KAVP)"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase"
              />
            </div>
            <div className="w-full sm:flex-1 space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Tên người nhận (tùy chọn)</label>
              <input
                type="text"
                value={adminGenOwner}
                onChange={(e) => setAdminGenOwner(e.target.value)}
                placeholder="VD: Nguyễn Văn A"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div className="w-full sm:flex-1 space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Ghi chú</label>
              <input
                type="text"
                value={adminGenNote}
                onChange={(e) => setAdminGenNote(e.target.value)}
                placeholder="VD: Chuyển khoản trực tiếp 15k"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={adminBusy}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Key Firestore</span>
            </button>
          </form>

          {/* Admin List */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(["all", "bound", "unbound", "revoked"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAdminFilter(f)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      adminFilter === f
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {f === "all" ? "Tất cả" : f === "bound" ? "Đã gắn máy" : f === "unbound" ? "Chưa dùng" : "Thu hồi"}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="🔍 Tìm mã Key, thiết bị, người mua..."
                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs w-full sm:w-64"
              />
            </div>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredAdminItems.map((it) => (
                <div
                  key={it.key}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-black text-slate-900 dark:text-white select-all">{it.key}</code>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          it.status === "revoked"
                            ? "bg-rose-100 text-rose-700"
                            : it.boundDeviceId
                              ? "bg-sky-100 text-sky-700"
                              : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {it.status === "revoked"
                          ? "Thu hồi"
                          : it.boundDeviceId
                            ? `🔒 ${it.boundDeviceId}`
                            : "Chưa gắn máy"}
                      </span>
                      <span className="text-slate-500">
                        {it.ownerName || it.ownerEmail || it.ownerUid}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tạo: {formatDateTime(it.createdAt)}
                      {it.boundAt ? ` • Kích hoạt: ${formatDateTime(it.boundAt)}` : ""}
                      {it.note ? ` • ${it.note}` : ""}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopy(it.key)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
                    >
                      {copiedKey === it.key ? "✓" : "Copy"}
                    </button>
                    {it.boundDeviceId && (
                      <button
                        type="button"
                        disabled={adminBusy}
                        onClick={() => void handleAdminAction("reset", it.key)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Gỡ khóa thiết bị để chuyển sang máy mới"
                      >
                        <RotateCcw className="w-3 h-3" /> Gỡ máy
                      </button>
                    )}
                    {it.status === "active" ? (
                      <button
                        type="button"
                        disabled={adminBusy}
                        onClick={() => void handleAdminAction("revoke", it.key)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" /> Khóa
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={adminBusy}
                        onClick={() => void handleAdminAction("restore", it.key)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold cursor-pointer"
                      >
                        Mở lại
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {filteredAdminItems.length === 0 && (
                <div className="text-center py-6 text-slate-400">Không có Key nào khớp bộ lọc.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
