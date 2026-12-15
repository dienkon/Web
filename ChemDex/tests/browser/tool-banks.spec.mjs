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
  await checkNames(page);
  await checkReferences(page);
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

test("nomenclature distinguishes elements, isomers and unknown formulas online", async ({page}) => {
  await checkNames(page);
});

async function checkNames(page) {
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
}

const references = [
  ['tinh-tan', 'AgCl', ['AgCl(s)', 'Ag^+(aq)', 'Cl^-(aq)']],
  ['day-dien-hoa', 'Zn(s) CuSO4(aq)', ['ZnSO4(aq)', 'Cu(s)']],
  ['mau-sac-nhan-biet', 'AgCl trắng', ['AgCl', 'trắng']],
  ['danh-phap-huu-co', 'C3H4', ['prop-1-yne', 'cyclopropene']],
  ['dieu-kien-phan-ung', 'CaCO3(s) CaO(s) CO2(g)', ['CaCO3(s)', 'nóng']],
];

async function checkReferences(page) {
  for (const [slug, query, evidence] of references) {
    await test.step(slug, async () => {
      await page.goto('/tien-ich/tra-cuu/' + slug + '/');
      if (slug === 'tinh-tan') {
        await expect(page.locator('#rules li').filter({hasText:'Cl⁻'})).toContainText('Ag⁺');
        await expect(page.locator('#rules li').first()).toContainText('Na⁺');
      }
      if (slug === 'day-dien-hoa') {
        await page.locator('[data-target="electro"]').click();
        const rows = page.locator('#electro tbody tr');
        await expect(rows.filter({hasText:'Zn²⁺'})).toContainText('-0.76 V');
        await expect(rows.filter({hasText:'Cu²⁺'})).toContainText('+0.34 V');
      }
      if (slug === 'danh-phap-huu-co') {
        await expect(page.locator('#m-carbon')).toContainText('Meth-');
        await page.locator('[data-target="group"]').click();
        await expect(page.locator('#group')).toBeVisible();
        await page.locator('[data-target="m-carbon"]').click();
        await expect(page.locator('#m-carbon')).toContainText('Eth-');
      }
      await page.locator('.bank-open').click();
      const bank = page.getByRole('dialog', {name:'Kho dữ liệu công cụ'});
      const input = bank.getByRole('searchbox');
      const results = bank.locator('.bank-rows');
      for (const term of [query, 'no_such_chemical_9317', query]) {
        await input.fill(term);
        if (term === query) {
          for (const text of evidence) await expect(results).toContainText(text);
        } else {
          await expect(results.locator('article')).toHaveCount(0);
          await expect(results).toContainText('Không có kết quả');
        }
      }
      // Native search inputs consume Escape to clear a nonempty query.
      await input.press('Shift+Tab');
      await expect(bank.getByRole('button',{name:/Đóng/})).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(bank).not.toBeVisible();
    });
  }
}

test('five reference banks clear absent results and recover online', async ({page}) => {
  test.setTimeout(120000);
  await checkReferences(page);
});
