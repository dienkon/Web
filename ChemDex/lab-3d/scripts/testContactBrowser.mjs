import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const out = process.env.LAB_AUDIT_OUTPUT ?? 'artifacts/prep';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const errors=[];
try {
  const page = await browser.newPage({ hasTouch:true, viewport:{width:1366,height:820} });
  await prepareLabAuditSession(page);
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(5000));
  page.setDefaultTimeout(120000);
  page.on('console',m=>{if(m.type()==='error'||/shader error|shader warning/i.test(m.text()))errors.push(m.text().slice(0,220));});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:5262/',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#manual-lab canvas');
  await page.evaluate(async()=>{
    const urls=performance.getEntriesByType('resource').map(r=>r.name);
    const {useAppStore}=await import(urls.findLast(s=>/useAppStore\.ts/.test(s)));
    const {_roots}=await import(urls.find(s=>/@react-three_fiber\.js/.test(s)));
    window.canvas=document.querySelector('#manual-lab canvas');
    window.sceneStore=_roots.get(window.canvas).store;
    window.lab=useAppStore.getState;
    useAppStore.setState({leftSidebarOpen:false,rightSidebarOpen:false,language:'vi'});
    window.project=pt=>{
      const {camera}=sceneStore.getState();
      const v=camera.position.clone().set(...pt).project(camera);
      const r=canvas.getBoundingClientRect();
      return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];
    };
  });
  await page.waitForFunction(()=>window.sceneStore.getState().controls);
  const shot=async name=>page.screenshot({path:out+'/'+name+'.png'});

  await page.setViewportSize({width:1120,height:720});
  const prepare = async doses => page.evaluate(async doses=>{
    lab().resetWorkbench();
    const id='beaker_1';
    lab().setCameraFocusPosition([...lab().vessels[id].position]);
    for(const [formula,amount] of doses)await lab().mixSubstances(id,formula,amount);
  },doses);
  const read = ()=>page.evaluate(()=>{
    const v=lab().vessels.beaker_1;
    const meshes=[];
    sceneStore.getState().scene.traverseVisible(m=>{
      if(/sodium-metal|spill-sodium|stock_conformal/.test(m.name))meshes.push(m.name);
    });
    return {pose:v.stockMotion?.grains?.[0]?.position_m,shattered:v.isShattered,rows:v.contents.map(r=>[r.formula,r.mass_g]),meshes,
      progress:lab().activeKinetics.beaker_1?.progress};
  });
  await prepare([['H2O',45],['Na',.8]]);
  await page.waitForFunction(()=>lab().vessels.beaker_1.isShattered,null,{timeout:20000});
  await page.waitForTimeout(1000);
  console.log('Sodium',await read());
  assert.deepEqual((await read()).meshes,[]);
  await shot('sodium-end');
  await page.getByText('Bình đã vỡ',{exact:true}).first().waitFor({timeout:10000});
  await prepare([['CuSO4',45],['Fe (nail)',1]]);
  await page.waitForFunction(()=>lab().vessels.beaker_1.contents.some(r=>r.formula==='Cu'&&r.mass_g>0));
  const start = await read();
  await page.waitForTimeout(2800);
  await shot('fe-early');
  await page.waitForTimeout(7500);
  const later = await read();
  assert.ok(later.meshes.some(m=>m.includes('sheath_clipped_Fe (nail)_Cu')));
  assert.ok(later.rows.find(r=>r[0]==='Fe (nail)')[1]<start.rows.find(r=>r[0]==='Fe (nail)')[1]);
  await shot('fe-late');
  await prepare([['Pb(NO3)2',20],['KI',25]]);
  await page.waitForFunction(()=>lab().vessels.beaker_1.hasPrecipitate);
  console.log('Lead',await read());
  await page.waitForTimeout(3000);
  await shot('pbi-early');
  const toggle=page.getByRole('button',{name:/Tua lắng|Speed up settling/});
  if(!await toggle.count()){
    await page.evaluate(()=>lab().focusVessel('beaker_1',true));
    await page.waitForTimeout(1200);
  }
  if(!await toggle.count())await page.getByText(/THÔNG TIN BÌNH|Thông tin bình|Vessel info/i).first().click({timeout:4000}).catch(()=>{});
  await shot('pbi-panel');
  await toggle.first().click({timeout:5000});
  await page.waitForTimeout(7000);
  await shot('pbi-late');
  assert.ok(await page.evaluate(()=>lab().vessels.beaker_1.settlingPreview));
  assert.deepEqual(errors,[]);
  console.log('PASS');
}finally{console.log('Errors',errors);await browser.close();}
