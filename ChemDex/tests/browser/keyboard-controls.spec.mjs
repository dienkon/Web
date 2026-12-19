import { test, expect } from '@playwright/test';

const tools = {
  'dai-cuong/tinh-toan-dung-dich': {
    'cp-mct': /Khối lượng chất tan.*\(g\)/,
    'cp-mdd': /Khối lượng dung dịch.*\(g\)/,
    'cp-c': /Nồng độ phần trăm.*%/,
  },
  'hoa-ly/nhiet-dong-luc-hoc': {
    'nd-h': /Enthalpy.*kJ\/mol/,
    'nd-s': /Entropy.*J\/K·mol/,
    'nd-g': /Gibbs.*kJ\/mol/,
  },
  'hoa-ly/dong-hoa-hoc': {
    'dh-k': /Hằng số tốc độ/,
    'dh-A': /Thừa số tiền mũ/,
    'dh-ea': /Năng lượng hoạt hóa.*J\/mol/,
    'dh-t': /Nhiệt độ.*\(K\)/,
  },
  'hoa-ly/dien-hoa-hoc': {
    'ne-e0': /Sức điện động chuẩn.*\(V\)/,
    'ne-n': /Số electron trao đổi/,
    'ne-q': /Thương số phản ứng/,
  },
  'hoa-ly/quang-pho': {
    'bl-a': /Độ hấp thụ/,
    'bl-e': /Hệ số hấp thụ.*mol·cm/,
    'bl-c': /Nồng độ.*mol\/L/,
    'bl-t': /Độ truyền qua.*%/,
  },
};

async function keyboardEntry(page, id, name) {
  const control = page.locator('#' + id);
  await expect(control).toHaveAccessibleName(name);
  await expect(control).toBeVisible();
  await control.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(control).not.toBeFocused();
  await page.keyboard.press('Tab');
  await expect(control).toBeFocused();
  await expect(control).toBeInViewport();
  return control;
}

test.use({viewport:{width:320,height:720}});
for (const [slug, fields] of Object.entries(tools)) {
  test('keyboard and accessible names ' + slug, async ({page}) => {
    await page.goto('/tien-ich/' + slug + '/');
    if (slug.startsWith('dai-cuong')) await page.locator('[data-target="c-percent"]').click();
    for (const [id, name] of Object.entries(fields)) {
      const input = await keyboardEntry(page, id, name);
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('7');
      await expect(input).toHaveValue('7');
      await page.keyboard.press('Backspace');
      await expect(input).toHaveValue('');
    }
  });
}

test('separate keyboard controls for both copper videos', async ({page}) => {
  const gates = new Map();
  await page.route('**/029_Cu/*.mp4', async route => {
    const url = route.request().url();
    if (!gates.has(url)) gates.set(url, Promise.withResolvers());
    await gates.get(url).promise;
    await route.continue();
  });
  await page.goto('/nguyen-to.html?element=Cu', {waitUntil:'domcontentloaded'});
  for (const index of [2,3]) {
    const seek = await keyboardEntry(page, 'video-seek-Cu-' + index, 'Tua video Cu · ' + index);
    const video = page.locator('#video-host-Cu-' + index + ' video');
    await expect(video).toBeAttached();
    const url = await video.evaluate(el => el.src);
    await expect.poll(() => gates.has(url)).toBe(true);
    await expect(video).toHaveJSProperty('readyState', 0);
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await expect(seek).toHaveValue('1');
    const speed = await keyboardEntry(page, 'video-speed-Cu-' + index, 'Tốc độ phát video Cu · ' + index);
    await page.keyboard.press('ArrowDown');
    await expect(speed).toHaveValue('1.25');
    gates.get(url).resolve();
    await expect.poll(() => video.evaluate(el => Math.round(1000 * el.currentTime / el.duration))).toBe(1);
    await expect(video).toHaveJSProperty('playbackRate', 1.25);
    await expect(seek).toHaveValue('1');
    await seek.press('PageUp');
    await expect.poll(() => video.evaluate(el => Math.round(1000 * el.currentTime / el.duration))).toBe(101);
    if (index === 2) await expect(page.locator('#video-speed-Cu-3')).toHaveValue('1');
  }
});
