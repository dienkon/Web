import { test, expect } from "@playwright/test";

test("recover chat input, retry once per click and ignore a late answer", async ({ page }) => {
  const requests = [];
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  await page.route("**/api/gemini/chat/", async route => {
    requests.push(route.request().postDataJSON());
    switch (requests.length) {
      case 1: return route.fulfill({ status: 429, body: "" });
      case 2: return route.fulfill({ status: 503, body: "outage" });
      case 3: return route.fulfill({ json: { text: " " } });
      case 5:
        await wait;
        return route.fulfill({ json: { text: "STALE_RESPONSE" } });
      default: return route.fulfill({ json: { text: "AI_RESPONSE" } });
    }
  });
  await page.goto("/?element=H");
  await page.locator("#chat-fab").click();
  const input = page.locator("#chat-input");
  const send = page.locator("#chat-send-btn");
  const question = "Vì sao phản ứng tạo nước tỏa nhiệt?";
  await input.fill(question);
  for (const error of ["Đã đạt giới hạn", "Chưa nhận được", "Chưa nhận được"]) {
    await send.click();
    await expect(send).toBeEnabled();
    await expect(input).toHaveValue(question);
    await expect(page.locator("#chat-messages")).toContainText(error);
  }
  await send.click();
  await expect(page.locator("#chat-messages")).toContainText("AI_RESPONSE");
  await expect(page.locator(".chat-bubble-user")).toHaveCount(1);
  expect(requests.every(r => r.history.length === 0)).toBe(true);
  await input.fill("Nêu tiếp một ví dụ.");
  await send.click();
  await expect.poll(() => requests.length).toBe(5);
  expect(requests[4].history).toHaveLength(2);
  await page.evaluate(() => history.pushState({}, "", "/?element=O"));
  release();
  await expect(send).toBeEnabled();
  await expect(page.locator("#chat-messages")).not.toContainText("STALE_RESPONSE");
  await input.fill(question);
  await send.click();
  await expect.poll(() => requests.length).toBe(6);
  expect(requests[5].history).toEqual([]);
});

test('chat timeout restores input and retries without duplicating the message', async ({page}) => {
  const calls = [];
  await page.route('**/api/gemini/chat/', async route => {
    calls.push(route.request().postDataJSON());
    const expired = calls.length === 1;
    if (expired) await new Promise(resolve => setTimeout(resolve, 500));
    await route.fulfill({json:{text:expired ? 'TOO_LATE' : 'RETRY_OK'}});
  });
  await page.goto('/?element=H');
  await page.locator('#chat-fab').click();
  await page.evaluate(() => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    let shorten = true;
    AbortSignal.timeout = ms => {
      if (shorten && ms === 60000) {
        shorten = false;
        return timeout(150);
      }
      return timeout(ms);
    };
  });
  const input = page.locator('#chat-input');
  const send = page.locator('#chat-send-btn');
  const question = 'So sánh hai đồng vị của hydrogen.';
  await input.fill(question);
  await send.click();
  await expect(page.locator('#chat-messages')).toContainText('AI phản hồi quá lâu');
  await expect(input).toHaveValue(question);
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.locator('#chat-messages')).toContainText('RETRY_OK');
  await expect(page.locator('#chat-messages')).not.toContainText('TOO_LATE');
  await expect(page.locator('#chat-messages').getByText(question,{exact:true})).toHaveCount(1);
  expect(calls.map(call => call.history)).toEqual([[],[]]);
});
