import { describe, it, expect } from "vitest";
import {
  KAV_KEY_UNIT_PRICE_VND,
  computeServerLeaseToken,
  generateRandomKavKeyCode,
  isValidKavKeyFormat,
  normalizeDeviceId,
  normalizeKavKeyCode,
} from "../server/services/kavKeyService";

describe("DkTEST KAV Pro Key License Engine (15,000đ • 1-Key-1-Device)", () => {
  it("enforces exact 15,000đ unit price", () => {
    expect(KAV_KEY_UNIT_PRICE_VND).toBe(15000);
  });

  it("generates valid cryptographically random KAVP keys without ambiguous chars", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const k = generateRandomKavKeyCode();
      expect(isValidKavKeyFormat(k)).toBe(true);
      expect(k.startsWith("KAVP-")).toBe(true);
      expect(k).not.toMatch(/[01IO]/);
      seen.add(k);
    }
    expect(seen.size).toBe(40);
  });

  it("normalizes pasted keys with spaces, lowercase, missing dashes, or legacy 6-char device suffix", () => {
    expect(normalizeKavKeyCode("  kavp-ab23-cd45-ef67  ")).toBe("KAVP-AB23-CD45-EF67");
    expect(normalizeKavKeyCode("kavpab23cd45ef67")).toBe("KAVP-AB23-CD45-EF67");
    expect(normalizeKavKeyCode("KAVV-AB23-CD45-EF67-99AABB")).toBe("KAVV-AB23-CD45-EF67");
    expect(isValidKavKeyFormat(normalizeKavKeyCode("kavpab23cd45ef67"))).toBe(true);
    expect(isValidKavKeyFormat("INVALID-KEY")).toBe(false);
  });

  it("produces deterministic device-bound HMAC lease tokens unique per (key, deviceId) pair", () => {
    const devA = normalizeDeviceId("kavd-1111-aaaa");
    const devB = normalizeDeviceId("kavd-2222-bbbb");
    const tA1 = computeServerLeaseToken("KAVP-AB23-CD45-EF67", devA);
    const tA2 = computeServerLeaseToken("KAVP-AB23-CD45-EF67", devA);
    const tB = computeServerLeaseToken("KAVP-AB23-CD45-EF67", devB);
    expect(tA1).toHaveLength(32);
    expect(tA1).toBe(tA2);
    expect(tA1).not.toBe(tB);
  });
});
