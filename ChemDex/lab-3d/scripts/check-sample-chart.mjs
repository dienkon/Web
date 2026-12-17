// Real recorder, chart and downloads. Drive the simulation clock independently of browser speed.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const bundle = await build({
  stdin: { resolveDir:root, loader:'jsx', contents:`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import Panel from './src/components/SampleRecorderPanel';
    import { useAppStore } from './src/store/useAppStore';
    import { useSampleRecorder } from './src/handling/sampleRecorder';
    const get = useSampleRecorder.getState;
    const v = {
      id:'probe', name:'Water', type:'beaker', position:[0,0,0], rotationY:0,
      volume_ml:40, volume:.4, mass_g:40, capacity_ml:100, temperature_c:25, ph:7,
      substances:['H2O'], contents:[{formula:'H2O',phase:'l',mass_g:40,moles:40/18.015}],
    };
    const frame = {pourEpoch:1, timeScale:2, isSimulationPaused:false, vessels:{probe:v}};
    useAppStore.setState({language:'en'});
    get().start(v,1);
    for(let i=0;i<4;i++) get().advance(.1,frame);
    get().advance(100,{...frame,isSimulationPaused:true});
    const dry = {...v,temperature_c:52,contents:[],substances:[],mass_g:0,volume:0,volume_ml:0};
    get().advance(.5,{...frame,vessels:{probe:dry}});
    for(let i=0;i<6;i++) get().advance(.1,{...frame,timeScale:.5});
    get().stop({...frame,vessels:{probe:{...v,temperature_c:38}}});
    createRoot(document.querySelector('main')).render(<Panel/>);
  `},
  define:{'import.meta.env.DEV':'false','import.meta.hot':'undefined','process.env.NODE_ENV':'"production"'},
  write:false, bundle:true, format:'esm', platform:'browser', logLevel:'silent',
  alias:{'@shared':resolve(root,'../shared')},
});
const browser = await chromium.launch({channel:process.argv[2] ?? 'msedge'});
const errors = [];
const server = createServer((req,res) => {
  if (req.url === '/chart.js') {
    res.setHeader('Content-Type','text/javascript');
    return res.end(bundle.outputFiles[0].contents);
  }
  res.setHeader('Content-Type','text/html');
  res.end('<meta charset="utf-8"><style>.h-44{height:176px}</style><main></main><script type="module" src="/chart.js"></script>');
}).listen(0,'127.0.0.1');
await once(server,'listening');
try {
  for(const width of [1100,360]) {
    const page = await browser.newPage({viewport:{width,height:800}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if (m.type()==='error' || /shader.*warning/i.test(m.text())) errors.push(m.text());});
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    const dots = page.locator('.recharts-line-dot');
    await dots.nth(3).waitFor({timeout:15000}).catch(e=>{throw Error(errors.join(',') || e.message)});
    const xs = await dots.evaluateAll(nodes=>nodes.map(n=>Number(n.getAttribute('cx'))));
    assert.equal(xs.length,4);
    const times = [0,1.8,2,2.1];
    times.forEach((t,i)=>assert.ok(Math.abs((xs[i]-xs[0])/(xs[3]-xs[0])-t/2.1)<.001,JSON.stringify(xs)));
    const downloadText = async name => {
      const [download] = await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).click()]);
      return readFile(await download.path(),'utf8');
    };
    const csv = await downloadText('Download CSV');
    const rows = csv.trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
    assert.deepEqual(rows.map(row=>Number(row[2])),times);
    assert.equal(rows[1][3], '');
    assert.deepEqual(rows.map(row=>Number(row[4])),[25,52,25,38]);
    await page.locator('summary').filter({hasText:'Share a run'}).click();
    const json = JSON.parse(await downloadText('Download run file'));
    assert.deepEqual(json.recording.readings.map(row=>row.seconds),times);
    assert.deepEqual(json.recording.readings.map(row=>row.temperature_c),[25,52,25,38]);
    await dots.nth(1).hover({force:true});
    await page.locator('.recharts-tooltip-wrapper').filter({hasText:'1.8 s'}).waitFor({timeout:4000});
    assert.match(await page.locator('.recharts-tooltip-wrapper').innerText(),/52/);
    assert.equal(json.recording.readings[1].ph, null);
    await page.locator('select').selectOption('ph');
    await page.waitForFunction(() => document.querySelectorAll('.recharts-line-dot').length === 3);
    const d = await page.locator('path.recharts-line-curve').getAttribute('d');
    assert.equal(d.match(/M/g)?.length, 2, 'missing pH should break the line: '+d);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,xs,times);
    await page.close();
  }
} finally {
  server.close();
  await browser.close();
}
