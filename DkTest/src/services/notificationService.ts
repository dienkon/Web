/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { api } from "./apiClient";
import { FirestoreCache } from "./firebase/firestoreCache";
import type { SystemNotification } from "../types";

const READ_NOTIF_IDS_STORAGE_KEY = "dktest_read_notif_ids_v1";

function loadReadNotifIds(): Set<string> {
  if (typeof localStorage === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(READ_NOTIF_IDS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? new Set(parsed.map(String).slice(-200)) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadNotifId(id: string): void {
  if (typeof localStorage === "undefined" || !id) return;
  try {
    const set = loadReadNotifIds();
    set.add(id);
    localStorage.setItem(READ_NOTIF_IDS_STORAGE_KEY, JSON.stringify(Array.from(set).slice(-200)));
  } catch {}
}

/**
 * Fetches recent system notifications strictly via `/api/notifications/feed`
 * (backed by Firebase RTDB + RAM cache = ZERO Firestore reads!).
 */
export async function fetchUserNotifications(
  uid: string,
  forceRefresh: boolean = false,
  isAdmin: boolean = false,
  maxLimit: number = 5
): Promise<SystemNotification[]> {
  const safeLimit = Math.max(1, Math.min(maxLimit, 10));
  const targetUid = uid || (isAdmin ? "admin_master" : "");
  const key = `notifications:${targetUid || "guest"}:${isAdmin ? "admin" : "user"}:${safeLimit}`;

  return FirestoreCache.getOrFetch<SystemNotification[]>(
    key,
    async () => {
      try {
        const res = await api.get<{
          success: boolean;
          notifications: Array<{
            id: string;
            recipientUid?: string;
            type?: string;
            title: string;
            message?: string;
            route?: string;
            read?: boolean;
            createdAt?: string;
          }>;
        }>(`/api/notifications/feed?limit=${safeLimit}`, {
          requiresAuth: Boolean(uid),
          timeoutMs: 8000,
        });
        const readSet = loadReadNotifIds();
        const rawList = Array.isArray(res?.notifications) ? res.notifications : [];
        return rawList.slice(0, safeLimit).map((item) => ({
          id: item.id,
          recipientUid: item.recipientUid || "all",
          title: item.title,
          content: item.message || "",
          type: (item.type || "info") as SystemNotification["type"],
          link: item.route && item.route !== "/" ? item.route : undefined,
          read: Boolean(item.read) || readSet.has(item.id),
          createdAt: item.createdAt || new Date().toISOString(),
        }));
      } catch {
        return [];
      }
    },
    5 * 60 * 1000, // 5 min TTL
    forceRefresh
  );
}

/**
 * Marks a notification as read locally (0 Firestore writes!).
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  saveReadNotifId(notificationId);
  FirestoreCache.invalidate(/^notifications:/);
}

/**
 * Publishes a notification through the RTDB-backed admin broadcast endpoint (0 Firestore writes!).
 */
export async function createSystemNotification(
  notif: Omit<SystemNotification, "id">
): Promise<string> {
  try {
    const res = await api.post<{ success: boolean; notification?: { id: string } }>(
      "/api/admin/notifications/broadcast",
      {
        title: notif.title || "Thông báo DkTEST",
        message: notif.content || "",
        route: notif.link || "/",
        type: "system",
        recipientUid: notif.recipientUid || "all",
      }
    );
    FirestoreCache.invalidate(/^notifications:/);
    return res?.notification?.id || `notif_${Date.now()}`;
  } catch {
    return `notif_${Date.now()}`;
  }
}
