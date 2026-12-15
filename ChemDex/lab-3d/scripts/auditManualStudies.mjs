import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const origin = process.env.LAB_AUDIT_ORIGIN || 'http://127.0.0.1:6796';
const out = process.env.LAB_AUDIT_OUTPUT || 'artifacts/manual-studies';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
page.setDefaultTimeout(45000);
const issues = [];
page.on('pageerror', (e) => {
  issues.push(e.message);
  console.error(e.stack);
});
page.on('console', (m) => {
  if (m.type() === 'error' && /shader|WebGL|TypeError/i.test(m.text())) issues.push(m.text());
});
const btn = (name) => page.getByRole('button', { name, exact: true });
const click = async (name) => btn(name).click();
const snap = async (name) => {
  await page.waitForTimeout(340);
  const bytes = await page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 });
  console.log(name);
  if (name === 'hydrate-plate' || name === 'hydrate-changing' || name === 'pale' || name === 'hydrate-final') {
    // Interior of the base at 1280 × 820, excluding the blue selection ring.
    const blue = await page.evaluate(async data => {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 236;
      canvas.height = 181;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, -359, -435);
      const px = ctx.getImageData(0, 0, 236, 181).data;
      let n = 0;
      for (let i = 0; i < px.length; i += 4)
        if (px[i + 1] - px[i] > 25 && px[i + 2] - px[i] > 55 && px[i + 2] > 130) n++;
      return n;
    }, bytes.toString('base64'));
    console.log('blue pixels', blue);
    if (name === 'hydrate-plate' || name === 'hydrate-final') assert.ok(blue > 800, 'Hydrated crystals missing from base');
    if (name === 'pale') assert.ok(blue < 5000, 'Hydrate failed to fade');
  }
  assert.deepEqual(issues, []);
};
const panel = page.getByTestId('bench-study');
const tap = async (id) => {
  console.log('tap', id);
  await page.getByTestId(id).click({ timeout: 70000 });
};
const waitForTemperature = async (minimum) =>
  page.waitForFunction(
    min => parseFloat(document.querySelector('[data-testid="study-temperature"]')?.textContent ?? '') >= min,
    minimum,
    { timeout: 180000 },
  );
const waitValue = async (min, max, intermediate = false) =>
  page.waitForFunction(
    ([a, b, observeReaction]) => {
      const n = parseFloat(document.querySelector('[data-testid="study-value"]')?.textContent ?? '');
      const status = document.querySelector('[data-testid="bench-study"]')?.textContent ?? '';
      return n >= a && n <= b && !/Đang thao tác|Handling…/.test(status)
        && (observeReaction || !/Đang phản ứng|Reacting…/.test(status));
    },
    [min, max, intermediate],
    { timeout: 155000 },
  );
try {
  for (const study of (
    process.env.STUDIES || 'traffic,iron,pink,litmus,orange,btb,glucose,fluoride,agcl,fe,cu,hydrate,agbr,agi'
  ).split(',')) {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await click('Tạm dừng hướng dẫn');
    await page.locator('canvas').first().waitFor();
    await page.waitForTimeout(4500);
    await page.mouse.click(504, 482);
    await tap('study-open');
    await page.getByTestId('study-select').selectOption(study === 'shelf' ? 'litmus' : study);
    const speed = page.getByLabel('Tốc độ mô phỏng', { exact: true });
    if (await speed.count()) await speed.first().selectOption('5');
    await tap('study-focus');
    if (study === 'shelf') {
      const catalog = page.locator('[data-tour="catalog-toggle"]');
      if ((await catalog.getAttribute('aria-expanded')) !== 'true') await catalog.click();
      await page.locator('[data-tour="chemicals-tab"]').click();
      const search = page.locator('[data-tour="chemical-search"]');
      const stock = async (formula) => {
        await search.fill(formula);
        await page
          .locator('[data-tour="chemical-' + formula + '"] button[aria-label^="Cho nhanh"]')
          .first()
          .click({ timeout: 60000 });
        console.log('catalog', formula);
      };
      await stock('H2O');
      await stock('Litmus');
      await stock('NaOH');
      await catalog.click();
      const inspector = page.locator('[data-tour="inspect-toggle"]');
      if ((await inspector.getAttribute('aria-expanded')) !== 'true') await inspector.click();
      if ((await page.getByTestId('study-open').getAttribute('aria-expanded')) !== 'true') await tap('study-open');
      await page.getByTestId('study-select').selectOption('litmus');
      await waitValue(12, 15);
      await page.waitForFunction(
        () => document.querySelector('[data-testid="study-swatch"]')?.style.backgroundColor === 'rgb(34, 93, 204)',
      );
    } else if (study === 'traffic') {
      await tap('dose-C6H12O6 (aq)-15');
      await tap('dose-NaOH-2');
      await tap('dose-C16H8N2Na2O8S2-1');
      const colour = page.getByTestId('study-value');
      await colour.filter({ hasText: 'Đỏ' }).waitFor({ timeout: 80000 });
      await snap('traffic-red');
      await colour.filter({ hasText: /vàng|yellow/i }).waitFor({ timeout: 80000 });
      await snap('traffic-yellow');
      await tap('dose-stir-1');
      await colour.filter({ hasText: 'Xanh lục' }).waitFor({ timeout: 80000 });
      // Wait for a saturated green swatch and the liquid material to catch up to it.
      await page.waitForFunction(() => {
        const swatch = document.querySelector('[data-testid="study-swatch"]')?.style.backgroundColor;
        const [r, g, b] = (swatch?.match(/\d+/g) ?? []).map(Number);
        return g > r + 50 && g > b + 50;
      });
      await page.evaluate(() => new Promise((done) => {
        let count = 0;
        const tick = () => ++count >= 14 ? done() : requestAnimationFrame(tick);
        requestAnimationFrame(tick);
      }));
      await snap('traffic-stir');
      await tap('dose-stir-1');
    } else if (study === 'iron') {
      await tap('dose-H2O-20');
      await tap('dose-FeCl3-0.5');
      await tap('dose-KSCN-0.5');
      await waitValue(0.42, 0.58);
      await snap('iron-complex');
      await tap('dose-H2O-20');
      await waitValue(0.13, 0.19);
      await snap('iron-diluted');
      await tap('dose-KSCN-0.5');
      await waitValue(0.26, 0.29);
    } else if (['pink', 'litmus', 'orange', 'btb'].includes(study)) {
      await tap('dose-H2O-20');
      const dye = { pink: 'Phenolphthalein', litmus: 'Litmus', orange: 'Methyl_Orange', btb: 'Bromothymol_Blue' }[
        study
      ];
      await tap('dose-' + dye + '-0.1');
      await tap('dose-HCl-0.5');
      await waitValue(1.4, 1.9);
      await snap(study + '-acid');
      await tap('dose-NaOH-0.5');
      await waitValue(6.8, 7.2);
      await snap(study + '-neutral');
      await tap('dose-NaOH-0.05');
      await waitValue(10, 12.5);
    } else if (study === 'fe' || study === 'cu') {
      await tap(study === 'fe' ? 'dose-CuSO4-10' : 'dose-AgNO3-15');
      await tap(study === 'fe' ? 'dose-Fe (nail)-0.5' : 'dose-Cu (turnings)-0.3');
      await waitValue(0.01, study === 'fe' ? 4.85 : 1.44, true);
      await snap(study + '-early');
      await waitValue(study === 'fe' ? 4.9 : 1.45, 6);
    } else if (study === 'fluoride') {
      await tap('dose-AgNO3-10');
      await tap('dose-NaF-2');
      await panel.getByText(/AgF tan/).waitFor();
      await waitValue(0, 0);
    } else if (study === 'glucose') {
      await tap('dose-C6H12O6 (aq)-12');
      await tap('dose-Cu(OH)2-0.08');
      await tap('dose-NaOH-2');
      await page.getByTestId('dose-heat-85').waitFor({ timeout: 75000 });
      await waitValue(0, 0);
      await snap('cold-complex');
      await tap('dose-heat-85');
      await page.getByTestId('study-plate').waitFor();
      assert.ok(parseFloat(await page.getByTestId('study-temperature').innerText()) < 65);
      await waitForTemperature(37);
      await snap('glucose-plate');
      await waitValue(0.025, 0.35, true);
      await snap('warming');
      await waitValue(0.398, 0.413);
      await snap('glucose-heated');
      await tap('study-power-off');
      await tap('study-lift');
    } else if (study === 'hydrate') {
      await tap('dose-CuSO4·5H2O-1');
      await waitValue(99, 100);
      await snap('crystals');
      await tap('dose-heat-136');
      await waitForTemperature(78);
      assert.ok(parseFloat(await page.getByTestId('study-value').innerText()) >= 99);
      await snap('hydrate-plate');
      await waitValue(22, 85, true);
      await snap('hydrate-changing');
      await waitValue(0, 12);
      await snap('pale');
      await tap('study-lift');
      assert.equal(await page.getByTestId('study-plate').count(), 0);
      assert.ok(parseFloat(await page.getByTestId('study-temperature').innerText()) > 35);
      await page.getByTestId('dose-H2O-0.3').waitFor({ timeout: 480000 });
      await tap('dose-H2O-0.3');
      await waitValue(80, 100);
    } else {
      await tap('dose-AgNO3-10');
      await tap(study === 'agcl' ? 'dose-KCl-1' : study === 'agbr' ? 'dose-KBr-2' : 'dose-KI-2');
      await waitValue(0.94, 1.05);
      await snap(study + '-cloud');
      if (study === 'agcl') {
        await tap('dose-NH3 (aq)-2.5');
        await waitValue(0.736, 0.766);
        await snap('partial');
      }
      await tap('dose-NH3 (aq)-12');
      if (study === 'agcl') await waitValue(0, 0.001);
      else {
        await page.waitForTimeout(6000);
        await waitValue(0.94, 1.05);
      }
    }
    console.log(await panel.innerText());
    await snap(study + '-final');
  }
  console.log('PASS');
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-1200));
  await snap('study-error');
  throw e;
} finally {
  await browser.close();
}
