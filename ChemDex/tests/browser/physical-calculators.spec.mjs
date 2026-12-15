import { test, expect } from '@playwright/test';

const cases = [
  ['dien-hoa-hoc', 'ne', { e0: .4, n: 2, q: 1 }, 'E = 0.40000', 'n', '.2', 'calcNernst'],
  ['can-bang-hoa-hoc', 'cb', { ca: 1, cb: 1, cc: 1, cd: 1 }, 'Kc = 1.0000', 'ca', '0', 'calcK'],
  ['nhiet-dong-luc-hoc', 'nd', { h: 30, s: 100, t: 300 }, 'ΔG = 0', 't', '-5'],
  ['dong-hoa-hoc', 'dh', { A: 10, ea: 0, t: 300 }, ['k', 10], 't', '0'],
  ['quang-pho', 'bl', { a: 1 }, ['t', 10], 'a', '-1'],
];
async function check(page, [slug, prefix, inputs, expected, key, invalid, action]) {
    await page.goto('/tien-ich/hoa-ly/' + slug + '/');
    const field = name => page.locator('#' + prefix + '-' + name);
    const status = field('result');
    const calculate = async () => { if (action) await page.locator('[data-action="' + action + '"]').click(); };
    const verify = async () => {
      await calculate();
      if (Array.isArray(expected)) await expect(field(expected[0])).toHaveValue(expected[1].toPrecision(5));
      else await expect(status).toContainText(expected);
    };
    for (const [name, value] of Object.entries(inputs)) await field(name).fill(String(value));
    await verify();
    await field(key).fill(invalid);
    await calculate();
    await expect(status).toBeVisible();
    await expect(status).not.toContainText(/NaN|Infinity|E =|Kc =|ΔG =/);
    if (Array.isArray(expected)) await expect(field(expected[0])).toHaveValue('');
    await field(key).fill(String(inputs[key]));
    await verify();
    await field(key).fill('');
    await expect(status).toBeHidden();
    if (Array.isArray(expected)) await expect(field(expected[0])).toHaveValue('');
}
for (const scenario of cases) {
  test(scenario[0] + ' validates, clears and recovers after input errors', async ({page}) => check(page, scenario));
}

test('offline physical calculators reject invalid data and recover', async ({page,context}) => {
  test.setTimeout(240000);
  await page.goto('/tien-ich/');
  await page.getByRole('button',{name:'Tải gói ngoại tuyến'}).click();
  await expect(page.getByText(/Sẵn sàng ngoại tuyến/)).toBeVisible({timeout:120000});
  await context.setOffline(true);
  for (const scenario of cases) await check(page,scenario);
});
