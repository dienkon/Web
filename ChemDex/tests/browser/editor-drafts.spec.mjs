import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('editor can restore and export a local draft when cloud imports fail', async ({page}) => {
  const local = JSON.parse(await readFile('data/elements/004_Be.json','utf8'));
  const data = {...local, nameVi:'Bản nháp cần giữ'};
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(draft => {
    localStorage.setItem('chemdex_draft_BE', JSON.stringify(draft));
  }, {symbol:'BE',timestamp:1,data});
  await page.goto('/data-editor.html?element=Be');
  await page.locator('#draft-restore-btn').click();
  const toggle = page.getByRole('button',{name:'Xuất',exact:true});
  await toggle.click();
  await expect(page.locator('#export-selected-btn')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.press('Enter');
  const download = page.waitForEvent('download');
  await page.locator('#export-selected-btn').click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('004_Be.json');
  expect(JSON.parse(await readFile(await file.path(),'utf8'))).toEqual(data);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chemdex_draft_BE')).data)).toEqual(data);
  expect(errors).toEqual([]);
});
