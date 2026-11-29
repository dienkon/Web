import { describe, it, expect } from "vitest";
import {
  KAV_KEY_UNIT_PRICE_VND,
  computeServerLeaseToken,
  generateRandomKavKeyCode,
  generateStaticDeviceKavKey,
  isStaticDeviceKeyFormat,
  isValidKavKeyFormat,
  normalizeDeviceId,
  normalizeKavKeyCode,
  verifyStaticDeviceKavKey,
} from "../server/services/kavKeyService";

describe("DkTEST KAV Pro Key License Engine (15,000đ • Static 0-Read & 1-Key-1-Device)", () => {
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

  it("generates & verifies Static Zero-Read Device-Locked KAVS keys (1-Device = 1-Key, 0 Firestore reads)", () => {
    const devA = "KAVD-THE7-2EJV";
    const devB = "KAVD-9999-AAAA";
    const staticKey = generateStaticDeviceKavKey(devA);

    expect(staticKey.startsWith("KAVS-")).toBe(true);
    expect(isStaticDeviceKeyFormat(staticKey)).toBe(true);
    expect(isValidKavKeyFormat(staticKey)).toBe(true);
    expect(verifyStaticDeviceKavKey(staticKey, devA)).toBe(true);
    expect(verifyStaticDeviceKavKey(staticKey.toLowerCase().replace(/-/g, ""), devA)).toBe(true);
    // Reject any other device immediately!
    expect(verifyStaticDeviceKavKey(staticKey, devB)).toBe(false);
    // Reject tampered key character immediately!
    const lastChar = staticKey.slice(-1);
    const tampered = staticKey.slice(0, -1) + (lastChar === "A" ? "B" : "A");
    expect(verifyStaticDeviceKavKey(tampered, devA)).toBe(false);
  });

  it("normalizes pasted KAVS and KAVP keys cleanly", () => {
    expect(normalizeKavKeyCode("  kavp-ab23-cd45-ef67  ")).toBe("KAVP-AB23-CD45-EF67");
    expect(normalizeKavKeyCode("kavpab23cd45ef67")).toBe("KAVP-AB23-CD45-EF67");
    expect(normalizeKavKeyCode("kavs23456789abcd2345")).toBe("KAVS-2345-6789-ABCD-2345");
    expect(isValidKavKeyFormat(normalizeKavKeyCode("kavs23456789abcd2345"))).toBe(true);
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
