import { test, expect } from "@playwright/test";
import fs from "node:fs";
test("every tool has its own usable offline bank", async ({
  page,
  context,
}) => {
  test.setTimeout(300000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/tien-ich/");
  await page.getByRole("button", { name: "Tải gói ngoại tuyến" }).click();
  await expect(page.getByText(/Sẵn sàng ngoại tuyến/)).toBeVisible({
    timeout: 100000,
  });
  await context.setOffline(true);
  await page.goto("/tien-ich/tra-cuu/doc-danh-phap/");
  const field = page.locator("#formulaInput");
  for (const [q, expected] of [
    ["thuoc tim", "KMnO4"],
    ["FeCl3", "iron(III) chloride"],
    ["C2H6O", "methoxymethane"],
    ["Co", "Cobalt"],
    ["CO", "carbon monoxide"],
    ["CuSO₄·5H₂O", "pentahydrate"],
  ]) {
    await field.fill(q);
    await expect(page.locator("#resultContent")).toContainText(expected);
  }
  await field.fill("Na2Cl");
  await expect(page.locator("#resultContent")).not.toContainText(
    "sodium chloride",
  );
  await field.fill("sat III clorua");
  await expect(page.locator("#resultContent")).toContainText("FeCl3");
  await page.goto("/tien-ich/phuong-trinh/chuoi-phan-ung/");
  await page.getByText("Kho chuỗi phản ứng", { exact: true }).click();
  await page.getByText("Mở chỉ mục chuỗi", { exact: true }).click();
  const rows = page.locator("[data-chain-row]");
  await expect(rows).toHaveCount(5);
  await page.locator('input[list="bank-start"]').fill("Cu");
  const row = rows.first();
  await expect(row.locator("summary")).toHaveText(/^Cu →/);
  await row.locator("summary").click();
  await expect(row.locator("article")).toHaveCount(3);
  await row.getByText("Phân tích chuỗi này").click();
  await expect(page.locator("#chain")).toHaveValue(/^Cu →/);
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("chem-history") || "[]").length,
      ),
    )
    .toBeGreaterThan(0);
  await page.goto("/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/");
  await page.getByText("Kho mẫu đối chiếu OCR").click();
  await page.getByPlaceholder("Lọc theo công thức").fill("NaCl");
  await page.getByText("Nạp mẫu chưa cân bằng").first().click();
  await expect(page.locator("#raw-ocr-textarea")).toHaveValue(/NaCl/);
  const paths = fs.globSync("tien-ich/*/*/bank.mjs");
  expect(paths.length).toBe(19);
  for (const f of paths) {
    const route = "/" + f.replaceAll("\\", "/").replace("bank.mjs", "");
    await page.goto(route);
    await page.locator(".bank-open").click();
    const bank = page.getByRole("dialog", { name: "Kho dữ liệu công cụ" });
    await expect(bank.locator("article").first(), route).toBeVisible();
    await expect(bank.locator("article").first()).not.toContainText(
      "undefined",
    );
    await bank.getByText("Tiếp →").click();
    await expect(bank.locator('[role="status"]')).toContainText("7–");
    await bank.getByText("← Trước").click();
    const use = bank.getByText("Dùng mẫu này").first();
    if (await use.count()) {
      await use.click();
      await expect(bank).not.toBeVisible();
    }
    if (route.includes("/tinh-ph/"))
      await expect(page.locator("#res-strong")).toContainText("1");
    if (route.includes("/nhiet-dong-luc-hoc/"))
      await expect(page.locator("#nd-g")).toHaveValue(/^-30/);
    if (route.includes("/chuyen-doi-luong-chat/"))
      await expect(page.locator("#molarMass")).toHaveValue(/\d/);
    expect(errors, route).toEqual([]);
  }
});
