import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await prepareLabAuditSession(page);
  await page.routeWebSocket('**', route => route.close());
  await page.addInitScript(() => {
    localStorage.setItem('chemlab_vfx_quality_preference', 'potato');
    performance.setResourceTimingBufferSize(6000);
  });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  await page.evaluate(async () => {
    const resource = part => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { useInstrumentStore: instruments }, { _roots }, { assessMassConservation }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/src/handling/instrumentState.ts')),
      import(resource('/@react-three_fiber.js')), import(resource('/src/engine/massConservationPractice.ts')),
    ]);
    app.setState({ language: 'vi', isSimulationPaused: true, timeScale: .1 });
    window.conservationBalanceAudit = { app, instruments, assessMassConservation,
      read: () => ({ text: _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene.getObjectByName('balance-reading')?.text,
        observation: instruments.getState().balanceObservation }) };
  });
  const catalog = page.locator('#lab-left-panel');
  await page.getByRole('button', { name: 'Kho hóa chất và dụng cụ', exact: true }).tap();
  await catalog.getByRole('button', { name: 'Bài học', exact: true }).tap();
  await catalog.getByRole('button', { name: 'Thi thử', exact: true }).tap();
  await catalog.getByText('Kiểm chứng Định luật Bảo toàn Khối lượng (BaCl2 + Na2SO4)', { exact: true }).tap();
  await catalog.getByRole('button', { name: 'Tự động bày bàn thí nghiệm' }).tap();
  const next = catalog.getByRole('button', { name: 'Bước tiếp', exact: true });
  const record = catalog.getByRole('button', { name: 'Ghi số cân cốc đang trên đĩa', exact: true });
  await expect(record).toBeDisabled();
  assert.equal(await page.evaluate(() => window.conservationBalanceAudit.app.getState().recordConservationWeighing('before')), false);
  const reports = [];
  for (const stage of ['before', 'after']) {
    for (const [cup, name] of [['beaker_1', 'Đặt cốc nhận lên cân'], ['beaker_2', 'Đặt cốc nguồn lên cân']]) {
      await page.evaluate(() => window.conservationBalanceAudit.app.setState({ isSimulationPaused: true }));
      await catalog.getByRole('button', { name, exact: true }).tap();
      await expect(record).toBeDisabled();
      assert.equal(await page.evaluate(stage => window.conservationBalanceAudit.app.getState().recordConservationWeighing(stage), stage), false);
      await page.waitForFunction(cup => {
        const reading = window.conservationBalanceAudit.read().observation;
        return reading?.vesselId === cup && !reading.settled;
      }, cup);
      await page.evaluate(() => window.conservationBalanceAudit.app.setState({ isSimulationPaused: false, timeScale: 8 }));
      await expect(record).toBeEnabled({ timeout: 45000 });
      await page.evaluate(() => window.conservationBalanceAudit.app.setState({ isSimulationPaused: true }));
      const lcd = await page.evaluate(() => window.conservationBalanceAudit.read());
      assert.equal(lcd.observation.settled, true);
      assert.equal(Number.parseFloat(lcd.text), lcd.observation.value_g);
      await record.tap();
      await page.waitForFunction(({ stage, cup }) => !!window.conservationBalanceAudit.app.getState().vessels[cup].massConservationPractice?.[stage], { stage, cup });
      const receipt = await page.evaluate(({ stage, cup }) => window.conservationBalanceAudit.app.getState().vessels[cup].massConservationPractice[stage], { stage, cup });
      assert.equal(receipt.displayed_g, Number.parseFloat(lcd.text));
      reports.push({ stage, cup, lcd: lcd.text, receipt });
    }
    if (stage === 'before') {
      await expect(next).toBeEnabled();
      await next.tap();
      await page.evaluate(() => window.conservationBalanceAudit.app.setState({ isSimulationPaused: false, timeScale: 8 }));
      await catalog.getByRole('button', { name: 'Rót từ cốc nguồn vào cốc nhận', exact: true }).tap();
      await expect(next).toBeEnabled({ timeout: 60000 });
      await next.tap();
    }
  }
  const assessment = await page.evaluate(() => {
    const a = window.conservationBalanceAudit;
    return a.assessMassConservation(a.app.getState().vessels, 'exam');
  });
  assert.deepEqual(assessment.steps.map(step => step.isValid), [true, true, true]);
  assert.equal(assessment.tolerance, .02);
  assert.ok(assessment.metrics.conservationError_g <= .02);
  await expect(catalog.getByText('Độ chia: 0.01 g · Dung sai đối chiếu: 0.02 g', { exact: true })).toBeVisible();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await catalog.getByRole('button', { name: 'Hoàn tất & Chấm điểm', exact: true }).tap();
  const report = page.getByRole('dialog', { name: 'Báo Cáo Điểm Thi Thực Hành' });
  await expect(report.getByText('40 / 40', { exact: true })).toBeVisible();
  await report.getByRole('button', { name: 'Đóng báo cáo điểm' }).tap();
  await record.scrollIntoViewIfNeeded();
  if (process.env.CONSERVATION_AUDIT_SCREENSHOT) await page.screenshot({ path: process.env.CONSERVATION_AUDIT_SCREENSHOT });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ reports, metrics: assessment.metrics, tolerance: assessment.tolerance, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
}
