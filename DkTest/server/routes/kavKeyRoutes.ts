import { Router, type Response } from "express";
import { ZodError } from "zod";
import { requireAdmin, requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  activateKavKeyForDevice,
  adminGenerateKavKeys,
  adminListKavKeys,
  adminResetKavKeyDevice,
  adminSetKavKeyStatus,
  getMyKavKeys,
  getStudentKavKeyCatalog,
  purchaseKavKeysWithWallet,
  verifyKavKeyForDevice,
} from "../services/kavKeyService.js";

export const kavKeyRouter = Router();

function formatKavError(err: any): { status: number; error: string; message: string; missingVnd?: number } {
  if (err instanceof ZodError) {
    return {
      status: 400,
      error: "validation_error",
      message: err.issues[0]?.message || "Dữ liệu không hợp lệ.",
    };
  }
  return {
    status: Number(err?.statusCode) || 400,
    error: err?.code || "kav_key_error",
    message: err?.message || "Đã xảy ra lỗi khi xử lý Key KAV.",
    missingVnd: typeof err?.missingVnd === "number" ? err.missingVnd : undefined,
  };
}

// =========================================================================
// PUBLIC TOOL ENDPOINTS (Called by KAV Pro Extension / Userscript / APK)
// Strictly atomic 1-Key-1-Device binding directly against DkTEST Firestore!
// =========================================================================

// POST /api/kav-keys/activate
kavKeyRouter.post("/activate", async (req, res: Response) => {
  try {
    const result = await activateKavKeyForDevice(req.body);
    if (!result.ok) {
      return res.status(result.statusCode || 403).json({
        ok: false,
        error: result.code || "activation_failed",
        reason: result.reason,
        message: result.reason,
      });
    }
    return res.json(result);
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({ ok: false, error: e.error, reason: e.message, message: e.message });
  }
});

// POST /api/kav-keys/verify
kavKeyRouter.post("/verify", async (req, res: Response) => {
  try {
    const result = await verifyKavKeyForDevice(req.body);
    if (!result.ok) {
      return res.status(result.statusCode || 403).json({
        ok: false,
        error: result.code || "verify_failed",
        reason: result.reason,
        message: result.reason,
      });
    }
    return res.json(result);
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({ ok: false, error: e.error, reason: e.message, message: e.message });
  }
});

// =========================================================================
// STUDENT STORE ENDPOINTS (Require Firebase Auth Bearer Token)
// =========================================================================

// GET /api/kav-keys/catalog
kavKeyRouter.get("/catalog", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await getStudentKavKeyCatalog(req.user!.uid, req.user!.displayName);
    return res.json({ success: true, ...data });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(500).json({ error: e.error, message: e.message });
  }
});

// GET /api/kav-keys/my-keys
kavKeyRouter.get("/my-keys", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const items = await getMyKavKeys(req.user!.uid);
    return res.json({ success: true, items });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(500).json({ error: e.error, message: e.message });
  }
});

// POST /api/kav-keys/purchase (Deducts 15,000đ/key from Ví DkTEST & mints Firestore key atomically)
kavKeyRouter.post("/purchase", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await purchaseKavKeysWithWallet(
      {
        uid: req.user!.uid,
        email: req.user!.email,
        displayName: req.user!.displayName,
      },
      req.body
    );
    return res.status(201).json(result);
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({
      error: e.error,
      message: e.message,
      ...(e.missingVnd !== undefined ? { missingVnd: e.missingVnd } : {}),
    });
  }
});

// =========================================================================
// ADMIN MANAGEMENT ENDPOINTS (Require Admin Role)
// =========================================================================

// GET /api/kav-keys/admin/list
kavKeyRouter.get("/admin/list", requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const summary = await adminListKavKeys(300);
    return res.json({ success: true, ...summary });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(500).json({ error: e.error, message: e.message });
  }
});

// POST /api/kav-keys/admin/generate
kavKeyRouter.post("/admin/generate", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const keys = await adminGenerateKavKeys(
      {
        uid: req.user!.uid,
        email: req.user!.email,
        displayName: req.user!.displayName,
      },
      req.body
    );
    return res.status(201).json({ success: true, keys });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({ error: e.error, message: e.message });
  }
});

// POST /api/kav-keys/admin/:key/reset-device
kavKeyRouter.post("/admin/:key/reset-device", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await adminResetKavKeyDevice(req.params.key);
    return res.json({ success: true, item: updated });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({ error: e.error, message: e.message });
  }
});

// POST /api/kav-keys/admin/:key/revoke
kavKeyRouter.post("/admin/:key/revoke", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await adminSetKavKeyStatus(req.params.key, "revoked", req.user!.uid);
    return res.json({ success: true, item: updated });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({ error: e.error, message: e.message });
  }
});

// POST /api/kav-keys/admin/:key/restore
kavKeyRouter.post("/admin/:key/restore", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await adminSetKavKeyStatus(req.params.key, "active", req.user!.uid);
    return res.json({ success: true, item: updated });
  } catch (err: any) {
    const e = formatKavError(err);
    return res.status(e.status).json({ error: e.error, message: e.message });
  }
});
