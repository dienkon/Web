import {test,expect} from '@playwright/test';
import {prepareOfflineTools} from './offline-journey.mjs';

test('practice without login survives offline reload and keeps answers local',async({page,context})=>{
  test.setTimeout(240000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  await prepareOfflineTools(page);
  await context.setOffline(true);
  await page.goto('/dau-truong/practice/');
  await page.locator('h3').filter({hasText:'Cân Bằng PTHH'}).first().click();
  await page.getByLabel(/^Hệ số 1 ·/).fill('99999');
  await page.getByRole('button',{name:'Nộp đáp án'}).click();
  await expect(page.getByText('Cần xem lại',{exact:false})).toBeVisible();
  await page.reload();
  await expect(page.getByText('Cần xem lại',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Câu tiếp theo'}).click();
  await expect(page.getByLabel(/^Hệ số 1 ·/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test('arena navigation stays vertical and long answer choices fit a phone', async ({page}) => {
  await page.setViewportSize({width:1280,height:800});
  await page.goto('/dau-truong/practice/');
  const nav = page.getByRole('navigation',{name:'Điều hướng đấu trường'});
  await expect(nav).toBeVisible();
  const links = nav.getByRole('link');
  const first = await links.nth(0).boundingBox();
  const second = await links.nth(1).boundingBox();
  expect(second.y).toBeGreaterThan(first.y);
  expect(second.x).toBe(first.x);
  await page.setViewportSize({width:320,height:740});
  await page.getByLabel('Mở điều hướng đấu trường').click();
  await expect(page.getByRole('dialog',{name:'Đấu trường'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await page.getByLabel('Chọn thời gian làm bài mỗi câu').selectOption('-1');
  await page.getByText('Khó',{exact:true}).click();
  await page.locator('h3').filter({hasText:'Thí Nghiệm'}).first().click();
  await expect(page.locator('form button')).toHaveCount(4);
  await expect(page.getByRole('progressbar',{name:'Thời gian còn lại'})).toBeVisible();
  expect(await page.locator('.round-board, .round-board *').evaluateAll(nodes =>
    nodes.filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+2).map(el=>el.tagName)
  )).toEqual([]);
});
