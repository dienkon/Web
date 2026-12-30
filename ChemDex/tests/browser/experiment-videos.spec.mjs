import { test, expect } from '@playwright/test';

test('curated experiment videos decode cleanly and open interactive timed quiz checkpoints', async ({ page }) => {
  test.setTimeout(165000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  for (const [symbol, expectedSnippet] of [
    ['Ti', 'Ti³⁺'],
    ['Cr', 'CrO₅'],
    ['Sr', 'Strontium'],
    ['Sm', 'Samarium'],
    ['Bi', 'BiONO₃'],
  ]) {
    await page.goto(`/?element=${symbol}`);
    const section = page.locator('#sec-reactions');
    const expShell = section.locator('.video-shell-experiment').first();
    await expShell.scrollIntoViewIfNeeded();
    const videoEl = expShell.locator('video');
    await expect(videoEl).toBeAttached({ timeout: 15000 });

    // Confirm the MP4 asset is served cleanly with video/mp4
    const src = await videoEl.getAttribute('src');
    expect(src).toMatch(/^\/assets\/periodic-table\/videos\/.*\.mp4$/);
    const head = await page.request.head(src);
    expect(head.status(), `${symbol} MP4 HTTP status`).toBe(200);
    expect(Number(head.headers()['content-length'] || 0), `${symbol} MP4 size`).toBeGreaterThan(20000);

    // When browser supports H.264 (e.g. Edge/Chrome), verify real video metadata & frame decode
    const supportsH264 = await videoEl.evaluate((v) =>
      Boolean(v.canPlayType('video/mp4; codecs="avc1.4D401F, mp4a.40.2"'))
    );
    if (supportsH264) {
      await expect
        .poll(
          () => videoEl.evaluate((v) => v.readyState),
          { timeout: 15000 }
        )
        .toBeGreaterThanOrEqual(1);

      const dims = await videoEl.evaluate((v) => ({
        ready: v.readyState,
        width: v.videoWidth,
        height: v.videoHeight,
        duration: v.duration,
      }));
      expect(dims.width, `${symbol} videoWidth`).toBeGreaterThan(0);
      expect(dims.height, `${symbol} videoHeight`).toBeGreaterThan(0);
      expect(dims.duration, `${symbol} duration`).toBeGreaterThan(5);
    }
    await expect(section).toContainText(expectedSnippet);
  }

  // Test full interactive quiz modal flow on Ti
  await page.goto('/?element=Ti');
  const tiSection = page.locator('#sec-reactions');
  await expect(tiSection.locator('[data-jump-cue],[data-curated-quiz]')).toHaveCount(0);
  const shell = tiSection.locator('.video-shell-experiment').first();
  await shell.scrollIntoViewIfNeeded();
  const clip = shell.locator("video");
  await expect.poll(()=>clip.evaluate(v=>v.readyState)).toBeGreaterThan(0);
  await clip.evaluate(v=>{v.currentTime=25.1; return v.play()});

  const modal = tiSection.locator('[id^="exp-video-modal-Ti-"]').first();
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('màu tím');
  await modal.locator('[data-option-index="1"]').click();
  await modal.getByRole('button', { name: 'Xác nhận trả lời', exact: true }).click();
  await expect(modal).toContainText('Chính xác');
  await modal.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await expect(modal).toBeHidden();

  expect(errors).toEqual([]);
});
