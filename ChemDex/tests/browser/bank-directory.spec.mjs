import { test, expect } from "@playwright/test";

test("directory searches across example banks and opens a usable exercise", async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", e=>errors.push(e.message));
  await page.goto("/tien-ich/");
  const directory = page.locator(".bank-directory");
  await directory.getByRole("button", { name:"Tra kho" }).click();
  await expect(directory.locator(".bank-hits a")).toHaveCount(19);
  await expect(directory.getByText("Chưa tải được kho")).toHaveCount(0);
  await directory.getByRole("searchbox").fill("the tich dung dich goc");
  await directory.getByRole("button", {name:"Tra kho"}).click();
  const link = directory.locator('a[href*="tinh-toan-dung-dich"]');
  await expect(link).toContainText("36 mẫu");
  await link.click();
  const bank = page.locator(".cd-tool-bank dialog");
  await expect(bank).toBeVisible();
  await expect(bank.getByRole("searchbox")).toHaveValue("the tich dung dich goc");
  await bank.getByRole("checkbox").check();
  const first = bank.locator("article").first();
  await expect(first.locator("p")).toBeHidden();
  await first.locator("summary").click();
  await expect(first.locator("p")).toContainText("50 mL");
  await first.getByRole("button").click();
  await expect(page.locator("#dl-v1")).toHaveValue(/^50(\.0+)?$/);
  expect(errors).toEqual([]);
});

test("inverse problems fill the unknown and replace prior computed values", async ({page}) => {
  test.setTimeout(120000);
  for (const [path, group, result, value] of [
    ["dai-cuong/hieu-suat-phan-ung","Tìm sản lượng thực tế","#y-actual",.5],
    ["hoa-ly/nhiet-dong-luc-hoc","Nhiệt độ cân bằng","#nd-t",1200],
    ["hoa-ly/dong-hoa-hoc","Tìm năng lượng hoạt hóa","#dh-ea",8.314*280*Math.log(1e10)],
    ["hoa-ly/quang-pho","Tìm nồng độ từ độ truyền qua","#bl-c",-Math.log10(.05)/50],
    ["hoa-ly/can-bang-hoa-hoc","Kc · 3 chất","#cb-result",50],
  ]) {
    await page.goto("/tien-ich/"+path+"/?bank=");
    const bank=page.locator(".cd-tool-bank dialog");
    await bank.locator("article button").first().click();
    await page.locator(".bank-open").click();
    await bank.getByRole("combobox").selectOption({label:group});
    await bank.locator("article button").first().click();
    const field=page.locator(result);
    if(result==="#cb-result") await expect(field).toContainText("Kc = 50");
    else {
      const actual=Number(await field.inputValue());
      expect(Math.abs(actual/value-1),path).toBeLessThan(.0001);
    }
  }
});

test("small screens keep search results and exercises inside the viewport", async ({page}) => {
  test.setTimeout(120000);
  await page.setViewportSize({width:320, height:640});
  await page.goto("/tien-ich/");
  const directory = page.locator(".bank-directory");
  const input = directory.getByRole("searchbox");
  await input.fill("x".repeat(80));
  await input.press("Enter");
  await expect(directory.getByRole("status")).toContainText("0 kết quả", {timeout:30000});
  const fits = async locator => {
    expect(await locator.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
      el.getBoundingClientRect().right <= innerWidth + 1)).toBe(true);
  };
  await fits(directory);
  await input.fill("the tich dung dich goc");
  await input.press("Enter");
  const link = directory.locator('a[href*="tinh-toan-dung-dich"]');
  await expect(link).toContainText("36 mẫu", {timeout:30000});
  await fits(directory);
  if (process.env.TOOLS_QA_DIR) await directory.screenshot({path:process.env.TOOLS_QA_DIR+"/directory.png"});
  await link.click();
  const bank = page.locator(".cd-tool-bank dialog");
  await bank.getByRole("checkbox").check();
  await fits(bank);
  if (process.env.TOOLS_QA_DIR) await page.screenshot({path:process.env.TOOLS_QA_DIR+"/exercise.png"});
  await bank.getByText("Xóa lọc").click();
  await expect(bank.getByRole("searchbox")).toHaveValue("");
  await bank.getByRole("button",{name:"Tiếp →"}).click();
  await expect(bank.getByRole("status")).toContainText("7–12");
  await fits(bank);
});
