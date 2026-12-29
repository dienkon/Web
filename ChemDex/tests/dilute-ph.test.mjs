import { test } from "node:test";
import assert from "node:assert/strict";
import { dominantIon } from "../tien-ich/hoa-ly/tinh-ph/ion.mjs";

test("single-step ionization conserves charge at 25 °C across dilution", () => {
  for (const c of [1, 0.001, 1e-7, 1e-8, 1e-14]) {
    for (const k of [Infinity, 1e-5, 1e-10, 1e-20]) {
      const x = dominantIon(c, k);
      assert.ok(x >= 1e-7 && x <= c + 1e-7);
      assert.ok(Math.abs(x - 1e-14 / x - c / (1 + x / k)) < x * 1e-12);
    }
  }
  assert.ok(Math.abs(dominantIon(1e-8) - 1.0512492197250393e-7) < 1e-20);
});
