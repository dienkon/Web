import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

// Run against a standalone Lab 3D dev server. The fixture accesses the scene
// via Vite so no debug hooks or test controls are shipped to production.
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:5398/');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type()==='error' || /shader error|shader warning|WebGL.*INVALID_/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(()=>localStorage.setItem('chemdex_lab_interactive_tour_v2',
    JSON.stringify({index:0,completed:false,done:[],vesselId:null})));
  await page.goto(new URL('?debugShaders&seed=42',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('[data-tour=catalog-toggle]').waitFor({timeout:90000});
  await page.evaluate(async()=>{
    const {useAppStore:store} = await import('/src/store/useAppStore.ts');
    const {useQualityStore} = await import('/src/vfx/quality.ts');
    const {_roots} = await import('/node_modules/.vite/deps/@react-three_fiber.js');
    useQualityStore.getState().setPreference('low');
    store.setState({isSimulationPaused:true,selectedVesselId:null,leftSidebarOpen:false,rightSidebarOpen:false});
    const [root] = _roots.values();
    const {camera,gl} = root.store.getState();
    const vessels = Object.values(store.getState().vessels);
    const cup = vessels.find(v=>v.type==='beaker');
    store.getState().setVesselState(cup.id,{volume_ml:50,volume:.5,mass_g:50,
      contents:[{formula:'H2O',phase:'l',mass_g:50,moles:50/18.015}],substances:['H2O']});
    window.fixture = {camera,gl,store,cup};
  });
  await page.waitForFunction(()=>window.fixture.camera.position.z>15.8);
  const pose = ()=>page.evaluate(()=>window.fixture.camera.position.toArray());
  await page.waitForTimeout(1200);
  const initial = await pose();
  await page.mouse.move(190,415);
  await page.mouse.wheel(0,-300);
  await page.waitForTimeout(1000);
  const zoom = await pose();
  assert.ok(zoom[2]<initial[2]);
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(1200);
  assert.ok(Math.abs((await pose())[2]-zoom[2])<.15);
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.fixture.store.getState().focusVessel(window.fixture.cup.id));
  await page.waitForFunction(()=>Math.abs(window.fixture.camera.position.z-5.5)<.08);

  const snapshot = ()=>page.evaluate(()=>{
    const {gl,store} = window.fixture;
    return {frame:gl.info.render.frame, lost:gl.getContext().isContextLost(),
      volumes:Object.values(store.getState().vessels).map(v=>v.volume_ml)};
  });
  const before = await snapshot();
  await page.evaluate(async()=>{
    const {gl} = window.fixture;
    const extension = gl.getContext().getExtension('WEBGL_lose_context');
    if(!extension)throw Error('WEBGL_lose_context unavailable');
    const once = name=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error(name)),20000);
      gl.domElement.addEventListener(name,()=>{clearTimeout(timer);resolve()},{once:true});
    });
    const lost=once('webglcontextlost');
    extension.loseContext();
    await lost;
    await new Promise(resolve=>setTimeout(resolve,200));
    const restored=once('webglcontextrestored');
    extension.restoreContext();
    await restored;
  });
  const restored = await snapshot();
  await page.waitForFunction(frame=>window.fixture.gl.info.render.frame>frame+10,restored.frame);
  const after = await snapshot();
  assert.equal(after.lost,false);
  assert.deepEqual(after.volumes,before.volumes);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({initial,zoom,before,restored,after,errors}));
} finally {
  await browser.close();
}
