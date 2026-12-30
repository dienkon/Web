import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { send, evaluate, check, wait, click, shot, mouse, perform, errors, checks,
  socket, target, cdp, app } from './practical-browser-driver.mjs';

// Read fixture coordinates in Node. The browser only sees the published bundle.
async function scenarios() {
  const { outputFiles } = await build({
    stdin: {
      contents: `import { LAB_SCENARIOS } from './scenarios/catalog';
        import { getPostPhaseWork } from './data/postPhaseWork';
        export default LAB_SCENARIOS.map(({id}) => [id, getPostPhaseWork(id)]);`,
      resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
    },
    platform: 'node', format: 'esm', bundle: true, write: false,
  });
  const url = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64');
  return (await import(url)).default;
}

const catalog = "document.querySelector('[data-advanced-practice]')";
const panel = "document.querySelector('[data-practical-simulation]')";
const key = 'chemdex-advanced-practice-v2';
const results = {};
async function openCatalog() {
  await send('Page.navigate', { url: app });
  await wait(`[...document.querySelectorAll('.start-shell button')].some(button =>
    button.textContent.trim() === 'Tiếp tục' && !button.disabled && button.getClientRects().length)`,
    'continue button after saved-game detection');
  await click('Tiếp tục');
  await wait("document.querySelector('[aria-controls=lab-quick-menu]')", 'resume');
  await evaluate("document.querySelector('[aria-controls=lab-quick-menu]').click()");
  await wait("document.querySelector('#lab-quick-menu')", 'menu');
  await click('Xưởng luyện nâng cao');
  await wait(catalog, 'practice library');
}

async function select(title) {
  const found = await evaluate(`(() => {
    const card = [...document.querySelectorAll('.advanced-practice-grid article')]
      .find(el => el.querySelector('h3').textContent === ${JSON.stringify(title)});
    if (!card) return false;
    card.querySelector('.advanced-practice-card-actions button').click();
    return true;
  })()`);
  check(found, 'entry ' + title);
  await wait(panel, title);
}

async function exercise(id, work) {
  await select(work.title);
  const wrong = work.steps.findIndex(s => s.mode === 'drag' || s.mode === 'arrange');
  check(wrong > 0, 'has a placement after inspection ' + id);
  await perform(work, { to: wrong });
  const step = work.steps[wrong];
  const object = step.placements?.[0].object ?? step.object;
  let origin = work.objects.find(o => o.id === object).at;
  for (const prior of work.steps.slice(0, wrong)) {
    if (prior.mode === 'trace' && prior.object === object) origin = prior.path.at(-1);
  }
  await mouse('mouseMoved', origin);
  await mouse('mousePressed', origin, true);
  await mouse('mouseMoved', [12,12], true);
  await mouse('mouseReleased', [12,12]);
  await wait("document.querySelector('.practical-session-meta')?.textContent.includes('cần sửa: 1')", 'wrong action ' + id, 5000);
  check(await evaluate(`/Chưa đặt trọn|Chưa tới đích|chưa phù hợp/.test(document.querySelector('.practical-feedback').innerText)`),
    'explains incorrect placement ' + id);
  check(await evaluate(`document.querySelector('.practical-progress').getAttribute('aria-valuenow') === '${wrong}'`),
    'mistake does not advance ' + id);
  await click('Làm lại bước này');
  if (id === 'unknown-bottle') {
    await evaluate("document.querySelector('[aria-label=\"Đóng thực hành\"]').click()");
    await wait(catalog, 'close and save draft');
    await openCatalog();
    await select(work.title);
    check(await evaluate(`document.querySelector('.practical-progress').getAttribute('aria-valuenow') === '${wrong}'`),
      'resume draft at the same step after reload');
  }
  const touch = id === 'crowded-bench';
  if (touch) {
    await send('Emulation.setTouchEmulationEnabled', {enabled:true, maxTouchPoints:1});
    await send('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:1,mobile:true});
    await wait("document.querySelector('.orientation-gate')", 'portrait pause');
    await send('Emulation.setDeviceMetricsOverride', {width:844,height:390,deviceScaleFactor:1,mobile:true});
    await wait("document.querySelector('.orientation-gate')?.innerText.includes('Mở toàn màn hình')", 'landscape prompt');
    await click('Mở toàn màn hình');
    await wait("!document.querySelector('.orientation-gate')", 'resume in landscape');
    check(await evaluate(`document.querySelector('.practical-progress').getAttribute('aria-valuenow') === '${wrong}'`),
      'rotation preserves the active step');
  }
  try {
    await perform(work, { from: wrong, touch });
  } finally {
    if (touch) {
      await send('Emulation.setTouchEmulationEnabled', {enabled:false});
      await send('Emulation.setDeviceMetricsOverride', {width:1366,height:900,deviceScaleFactor:1,mobile:false});
    }
  }
  await click('Ghi nhận kết quả');
  await wait(catalog, 'return to catalog');
  const record = await evaluate(`JSON.parse(localStorage.getItem('${key}'))[${JSON.stringify(id)}]`);
  check(record.runs === 1 && record.last.completedSteps === work.steps.length && record.last.mistakes === 1,
    'completed after correction ' + id);
  results[id] = record.last;
}

try {
  const fixtures = await scenarios();
  check(new Set(fixtures.map(([id]) => id)).size === 15, '15 unique scenarios');
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width:1366,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate', {url:app});
  await wait("document.querySelector('.start-shell')", 'initial page');
  // A phase-four checkpoint unlocks the practice library. No recorded attempts.
  await evaluate("localStorage.setItem('labSafetySave', JSON.stringify({currentPhase:4, tasks:[]}))");
  await openCatalog();
  for (const [id,work] of fixtures) await exercise(id,work);
  await openCatalog();
  check(await evaluate("document.querySelectorAll('.advanced-practice-history').length") === fixtures.length,
    'all records restored after reload');
  check(!errors.length, 'no runtime exceptions');
  await shot('completed');
} catch (error) {
  await shot('failure').catch(() => {});
  throw error;
} finally {
  await writeFile('integrated.json', JSON.stringify({results,checks,errors}, null, 2));
  socket.close();
  await fetch(cdp + '/json/close/' + target.id);
}
