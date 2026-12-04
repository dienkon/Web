import crypto from "node:crypto";
import { z } from "zod";
import { getAdminRtdb } from "../firebaseAdmin.js";

export interface PushNotificationItem {
  id: string;
  recipientUid: string; // "all" | specific user UID | "admin"
  type: "minigame_event" | "minigame_reward" | "ai_order_delivered" | "feature_release" | "system";
  title: string;
  message: string;
  route: string;
  read: boolean;
  createdAt: string;
  createdAtMs: number;
  actorName?: string;
}

/**
 * ZERO-FIRESTORE-READ notification feed backed by Firebase Admin Realtime Database
 * (`system_notifications/feed`) + 60-second in-memory cache ring buffer (max 20 items).
 * Completely eliminates the `/notifications` Firestore read spike even for older clients/APKs.
 */
const RTDB_NOTIF_FEED_PATH = "system_notifications/feed";
const MAX_FEED_ITEMS = 20;
const FEED_CACHE_TTL_MS = 60_000;

let feedCache: { items: PushNotificationItem[]; ts: number } | null = null;
let fallbackMemoryRing: PushNotificationItem[] = [];

export function invalidateNotificationFeedCache() {
  feedCache = null;
}

export const broadcastNotificationSchema = z.object({
  title: z.string().trim().min(2, "Vui lòng nhập tiêu đề thông báo.").max(140),
  message: z.string().trim().min(2, "Vui lòng nhập nội dung thông báo.").max(600),
  route: z.string().trim().max(240).optional().default("/"),
  type: z
    .enum(["minigame_event", "minigame_reward", "ai_order_delivered", "feature_release", "system"])
    .optional()
    .default("feature_release"),
  recipientUid: z.string().trim().max(128).optional().default("all"),
});

function toMillis(val: any): number {
  if (!val) return 0;
  if (typeof val === "number") return val < 1e11 ? val * 1000 : val;
  if (typeof val?.toMillis === "function") return val.toMillis();
  if (typeof val?.seconds === "number") return val.seconds * 1000;
  const ms = new Date(val).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function normalizeNotificationItem(d: any, fallbackNow: number): PushNotificationItem | null {
  if (!d || typeof d !== "object") return null;
  const id = String(d.id || "").trim();
  const title = String(d.title || "").trim();
  if (!id || !title) return null;
  const ms = Number(d.createdAtMs) || toMillis(d.createdAt) || fallbackNow;
  return {
    id,
    recipientUid: String(d.recipientUid || "all"),
    type: (d.type || "system") as PushNotificationItem["type"],
    title,
    message: String(d.message || d.body || ""),
    route: typeof d.route === "string" && d.route.startsWith("/") ? d.route : "/",
    read: Boolean(d.read),
    createdAt: typeof d.createdAt === "string" ? d.createdAt : new Date(ms).toISOString(),
    createdAtMs: ms,
    actorName: d.actorName ? String(d.actorName) : "DkTEST",
  };
}

export async function publishDeviceNotification(params: {
  recipientUid: string;
  type: PushNotificationItem["type"];
  title: string;
  message: string;
  route?: string;
  actorName?: string;
}): Promise<PushNotificationItem> {
  const now = new Date();
  const invTs = String(Math.max(0, 9_999_999_999_999 - now.getTime())).padStart(13, "0");
  const id = `00_${invTs}_${crypto.randomBytes(3).toString("hex")}`;
  const item: PushNotificationItem = {
    id,
    recipientUid: params.recipientUid || "all",
    type: params.type,
    title: params.title.slice(0, 140),
    message: params.message.slice(0, 600),
    route: params.route && params.route.startsWith("/") ? params.route : "/",
    read: false,
    createdAt: now.toISOString(),
    createdAtMs: now.getTime(),
    actorName: params.actorName || "DkTEST",
  };

  // Update in-memory ring immediately (0 Firestore writes)
  fallbackMemoryRing = [item, ...fallbackMemoryRing.filter((x) => x.id !== id)].slice(
    0,
    MAX_FEED_ITEMS
  );

  // Persist to Firebase Admin Realtime Database (0 Firestore reads/writes)
  try {
    const rtdb = getAdminRtdb();
    if (rtdb) {
      const ref = rtdb.ref(RTDB_NOTIF_FEED_PATH);
      const snap = await ref.get();
      const raw = snap.exists() ? snap.val() : null;
      const existingList: PushNotificationItem[] = Array.isArray(raw)
        ? raw
            .map((r) => normalizeNotificationItem(r, now.getTime()))
            .filter((x): x is PushNotificationItem => x !== null)
        : raw && typeof raw === "object"
        ? Object.values(raw)
            .map((r) => normalizeNotificationItem(r, now.getTime()))
            .filter((x): x is PushNotificationItem => x !== null)
        : [];
      const merged = [item, ...existingList.filter((x) => x.id !== id)]
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
        .slice(0, MAX_FEED_ITEMS);
      await ref.set(merged);
      fallbackMemoryRing = merged;
    }
  } catch (err) {
    console.warn("[notificationPushService] RTDB notification persist fallback to RAM:", err);
  }

  feedCache = { items: [...fallbackMemoryRing], ts: Date.now() };
  return item;
}

/**
 * Fetches recent notifications addressed to `uid` (or `"all"` / `"admin"`)
 * strictly from RTDB + RAM cache — GUARANTEED 0 Firestore reads!
 */
export async function fetchNotificationFeed(params: {
  uid?: string | null;
  sinceMs?: number;
  limitCount?: number;
  includeAdmin?: boolean;
}): Promise<PushNotificationItem[]> {
  const now = Date.now();
  let allItems: PushNotificationItem[];

  if (feedCache && now - feedCache.ts < FEED_CACHE_TTL_MS) {
    allItems = feedCache.items;
  } else {
    let loaded: PushNotificationItem[] = [];
    try {
      const rtdb = getAdminRtdb();
      if (rtdb) {
        const snap = await rtdb.ref(RTDB_NOTIF_FEED_PATH).get();
        const raw = snap.exists() ? snap.val() : null;
        if (Array.isArray(raw)) {
          loaded = raw
            .map((r) => normalizeNotificationItem(r, now))
            .filter((x): x is PushNotificationItem => x !== null);
        } else if (raw && typeof raw === "object") {
          loaded = Object.values(raw)
            .map((r) => normalizeNotificationItem(r, now))
            .filter((x): x is PushNotificationItem => x !== null);
        }
      }
    } catch {
      loaded = [];
    }

    if (loaded.length === 0 && fallbackMemoryRing.length > 0) {
      loaded = [...fallbackMemoryRing];
    }

    allItems = loaded.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, MAX_FEED_ITEMS);
    feedCache = { items: allItems, ts: now };
  }

  const sinceMs = Number(params.sinceMs) || 0;
  const maxItems = Math.max(1, Math.min(10, Number(params.limitCount) || 5));
  const uid = params.uid || null;

  return allItems
    .filter((item) => {
      const targetOk =
        item.recipientUid === "all" ||
        (uid && item.recipientUid === uid) ||
        (params.includeAdmin && item.recipientUid === "admin");
      if (!targetOk) return false;
      if (sinceMs > 0 && item.createdAtMs <= sinceMs) return false;
      return true;
    })
    .slice(0, maxItems);
}
