import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  fetchNotificationFeed,
  invalidateNotificationFeedCache,
  publishDeviceNotification,
} from "../server/services/notificationPushService";
import {
  advanceRaceTournamentIfReady,
  buildInitialRaceHeats,
  buildRaceTournamentBracketTree,
  simulateRaceHeat,
} from "../src/services/minigame/raceEngine";

describe("v2.1.7 — Zero-Firestore-Read Notifications & Racing Tournament Bracket Tree", () => {
  it("keeps notificationPushService completely free of Firestore imports and serves filtered feeds", async () => {
    const svcSrc = fs.readFileSync(
      path.join(process.cwd(), "server/services/notificationPushService.ts"),
      "utf8"
    );
    expect(svcSrc).not.toContain("adminDb");
    expect(svcSrc).not.toContain("getFirestoreRestDocs");
    expect(svcSrc).not.toContain("setFirestoreRestDoc");

    const ctrlSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/common/NotificationPermissionController.tsx"),
      "utf8"
    );
    expect(ctrlSrc).not.toContain("onSnapshot(");
    expect(ctrlSrc).not.toContain("setInterval(");

    invalidateNotificationFeedCache();
    const broadcast = await publishDeviceNotification({
      recipientUid: "all",
      type: "feature_release",
      title: "Broadcast Test v2.1.7",
      message: "0 Firestore reads!",
      route: "/",
    });
    const privateItem = await publishDeviceNotification({
      recipientUid: "stu_zero_read",
      type: "minigame_reward",
      title: "Private Reward",
      message: "Thưởng ví",
      route: "/student/wallet",
    });
    const adminItem = await publishDeviceNotification({
      recipientUid: "admin",
      type: "system",
      title: "Admin Deposit Alert",
      message: "Nạp ví mới",
      route: "/admin/wallets",
    });

    const studentFeed = await fetchNotificationFeed({
      uid: "stu_zero_read",
      limitCount: 10,
      includeAdmin: false,
    });
    expect(studentFeed.some((n) => n.id === broadcast.id)).toBe(true);
    expect(studentFeed.some((n) => n.id === privateItem.id)).toBe(true);
    expect(studentFeed.some((n) => n.id === adminItem.id)).toBe(false);

    const otherFeed = await fetchNotificationFeed({
      uid: "stu_other",
      limitCount: 10,
      includeAdmin: false,
    });
    expect(otherFeed.some((n) => n.id === privateItem.id)).toBe(false);

    const adminFeed = await fetchNotificationFeed({
      uid: null,
      limitCount: 10,
      includeAdmin: true,
    });
    expect(adminFeed.some((n) => n.id === adminItem.id)).toBe(true);
  });

  it("builds a complete projected multi-round bracket tree and cross-seeds qualifiers cleanly", () => {
    const racers = Array.from({ length: 16 }, (_, i) => `racer_${i + 1}`);
    const r0Heats = buildInitialRaceHeats(racers, 4, 20261204, 12000);
    expect(r0Heats).toHaveLength(4);
    expect(r0Heats[0].roundName).toContain("Bảng A");
    expect(r0Heats[3].roundName).toContain("Bảng D");

    // Before any heat starts, bracket tree already projects Tứ Kết -> Bán Kết (2) -> Chung Kết (1)
    const initialTree = buildRaceTournamentBracketTree(r0Heats, 4);
    expect(initialTree.map((r) => r.roundTitle)).toEqual(["Tứ Kết", "Bán Kết", "Chung Kết"]);
    expect(initialTree[0].nodes).toHaveLength(4);
    expect(initialTree[1].nodes).toHaveLength(2);
    expect(initialTree[1].nodes[0].status).toBe("upcoming");
    expect(initialTree[1].nodes[0].placeholderSlots.length).toBeGreaterThanOrEqual(4);
    expect(initialTree[2].nodes).toHaveLength(1);
    expect(initialTree[2].nodes[0].isFinal).toBe(true);

    // Complete all 4 Tứ Kết heats deterministically
    const completedR0 = r0Heats.map((h) => {
      const sim = simulateRaceHeat(h.laneUids, h.seed, h.durationMs);
      return {
        ...h,
        status: "completed" as const,
        finishOrder: sim.finishOrder,
        finishTimesMs: sim.finishTimesMs,
        speedProfiles: sim.speedProfiles,
      };
    });

    // Advance to Bán Kết -> verify cross-seeding splits #1 and #2 from Bảng A into DIFFERENT semis!
    const afterR0 = advanceRaceTournamentIfReady(completedR0, 4, 20261204, 12000);
    expect(afterR0.tournamentFinished).toBe(false);
    const semiHeats = afterR0.heats.filter((h) => h.roundIndex === 1);
    expect(semiHeats).toHaveLength(2);
    expect(semiHeats[0].roundName).toContain("Bán Kết");

    const groupAFirst = completedR0[0].finishOrder[0];
    const groupASecond = completedR0[0].finishOrder[1];
    const semi0HasFirst = semiHeats[0].laneUids.includes(groupAFirst);
    const semi0HasSecond = semiHeats[0].laneUids.includes(groupASecond);
    expect(semi0HasFirst).not.toBe(semi0HasSecond); // Cross-seeded into opposite branches!

    // Complete Bán Kết heats and advance to Chung Kết
    const withCompletedSemis = afterR0.heats.map((h) => {
      if (h.roundIndex !== 1) return h;
      const sim = simulateRaceHeat(h.laneUids, h.seed, h.durationMs);
      return {
        ...h,
        status: "completed" as const,
        finishOrder: sim.finishOrder,
        finishTimesMs: sim.finishTimesMs,
        speedProfiles: sim.speedProfiles,
      };
    });

    const afterSemis = advanceRaceTournamentIfReady(withCompletedSemis, 4, 20261204, 12000);
    expect(afterSemis.tournamentFinished).toBe(false);
    const finalHeat = afterSemis.heats.find((h) => h.isFinal);
    expect(finalHeat).toBeDefined();
    expect(finalHeat!.laneUids).toHaveLength(4);

    // Complete Chung Kết -> tournament finishes with full 16-player ranking
    const allCompleted = afterSemis.heats.map((h) => {
      if (!h.isFinal) return h;
      const sim = simulateRaceHeat(h.laneUids, h.seed, h.durationMs);
      return {
        ...h,
        status: "completed" as const,
        finishOrder: sim.finishOrder,
        finishTimesMs: sim.finishTimesMs,
        speedProfiles: sim.speedProfiles,
      };
    });

    const finished = advanceRaceTournamentIfReady(allCompleted, 4, 20261204, 12000);
    expect(finished.tournamentFinished).toBe(true);
    expect(finished.podiumUids).toHaveLength(3);
    expect(finished.rankedUids).toHaveLength(16);
  });
});
