import { test, expect } from '@playwright/test';

async function check(page, slug, tab, values, output, expected, invalid, bad) {
  await page.goto('/tien-ich/dai-cuong/' + slug + '/');
  if (tab) await page.locator('[data-target="' + tab + '"]').click();
  const field = id => page.locator('#' + id);
  for (const [id, value] of Object.entries(values)) await field(id).fill(String(value));
  const verify = () => expect.poll(async () => Number(await field(output).inputValue())).toBeCloseTo(expected);
  await verify();
  await field(invalid).fill(bad);
  await expect(field(output)).toHaveValue('');
  await field(invalid).fill(String(values[invalid]));
  await verify();
  await field(invalid).fill('');
  await expect(field(output)).toHaveValue('');
}

const solution = 'tinh-toan-dung-dich';
const efficiency = 'hieu-suat-phan-ung';
const scenarios = [
  ['chuyen-doi-luong-chat', null, {molarMass:18,mass:36}, 'mol',2,'molarMass','0'],
  [solution,'c-percent',{'cp-mct':10,'cp-mdd':100},'cp-c',10,'cp-mct','110'],
  [solution,'c-molar',{'cm-n':2,'cm-v':4},'cm-c',0.5,'cm-v','0'],
  [solution,'dilution',{'dl-c1':2,'dl-v1':100,'dl-c2':1},'dl-v2',200,'dl-c2','3'],
  [efficiency,'yield',{'y-actual':8,'y-theoretical':10},'y-h',80,'y-theoretical','0']
];
for (const scenario of scenarios) test('clear and recover ' + scenario[3], async ({page}) => check(page,...scenario));

test('limiting reagent handles ratios, invalid edits and excess yield', async ({page}) => {
  await page.goto('/tien-ich/dai-cuong/' + efficiency + '/');
  for (const [id,value] of Object.entries({a:3,na:0.3,b:1,nb:0.1}))
    await page.locator('#lm-' + id).fill(String(value));
  const solve = page.locator('[data-action="calcLimit"]');
  const result = page.locator('#lm-result');
  await solve.click();
  await expect(result).toContainText('Không có chất dư');
  await page.locator('#lm-a').fill('0');
  await expect(result).toBeEmpty();
  await solve.click();
  await expect(result).toContainText('hệ số dương');
  await page.locator('[data-target="yield"]').click();
  await page.locator('#y-actual').fill('11');
  await page.locator('#y-theoretical').fill('10');
  await expect(page.locator('#yield [role="status"]')).toContainText('vượt 100%');
  await expect(page.locator('#y-actual')).toHaveValue('11');
});

test('calculations and corrections still work offline', async ({page,context}) => {
  test.setTimeout(240000);
  await page.goto('/tien-ich/');
  await page.getByRole('button',{name:'Tải gói ngoại tuyến'}).click();
  await expect(page.getByText(/Sẵn sàng ngoại tuyến/)).toBeVisible({timeout:120000});
  await context.setOffline(true);
  for (const scenario of scenarios) await check(page,...scenario);
});
