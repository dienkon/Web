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
  const click=async name=>page.getByTestId(name).click();
  const shot=async name=>page.screenshot({path:out+'/'+name+'.png'});
  const camera=()=>page.evaluate(()=>{
    const {camera,controls}=sceneStore.getState();
    return {angle:camera.quaternion.toArray(),target:controls.target.toArray(),distance:camera.position.distanceTo(controls.target)};
  });
  const drag=async(a,b)=>{
    await page.mouse.move(...a);
    await page.mouse.down();
    await page.mouse.move(...b,{steps:6});
    await page.mouse.up();
    await page.waitForTimeout(450);
  };
  await page.waitForTimeout(1800);
  await click('view-lock');
  const initial=await camera();
  await drag([930,475],[1030,370]);
  await page.getByRole('button',{name:'Phóng to',exact:true}).click();
  await page.waitForTimeout(500);
  const zoomed=await camera();
  console.log('zoom',initial,zoomed);
  assert.ok(zoomed.distance<initial.distance);
  assert.deepEqual(zoomed.target,initial.target);
  assert.ok(initial.angle.every((v,i)=>Math.abs(v-zoomed.angle[i])<.0001));
  await page.mouse.move(820,400);
  await page.mouse.wheel(0,320);
  await page.waitForTimeout(500);
  assert.ok((await camera()).distance>zoomed.distance);
  await click('view-lock');
  await drag([930,475],[1030,370]);
  const rotated=await camera();
  assert.ok(initial.angle.some((v,i)=>Math.abs(v-rotated.angle[i])>.01));
  await page.evaluate(()=>lab().setCameraPreset('top'));
  await page.waitForFunction(()=>sceneStore.getState().camera.position.y>14.8);
  await click('view-lock');
  await click('toolbar-prep-btn');
  await click('prep-tool-scalpel');
  await shot('cutting');
  await click('prep-cut-half-btn');
  await click('prep-tool-forceps');
  await shot('cut');
  await page.evaluate(()=>{lab().clearBenchPrepTray();lab().placeSpecimenOnPrepBench('Cu',1.2);});
  await click('prep-tool-bender');
  await click('prep-shape-free');
  const node=await page.locator('[data-testid=prep-nodes] g').nth(2).boundingBox();
  await drag([node.x+node.width/2,node.y+node.height/2],[node.x+node.width/2,node.y+node.height/2-18]);
  const nodes=await page.evaluate(()=>lab().benchPrep.pieces[0].bendPoints);
  console.log('nodes',nodes);
  assert.ok(nodes[2]>.3);
  for(const [width,height] of [[1366,820],[390,844],[320,568],[740,360]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(800);
    const metrics=await page.evaluate(async()=>{
      const hud=document.querySelector('.prep-panel'), toolbar=document.querySelector('.lab-workbench-toolbar');
      const r=hud.getBoundingClientRect();
      const t=performance.now();
      for(let i=0;i<12;i++)await new Promise(requestAnimationFrame);
      return {left:r.left,right:r.right,height:r.height,width:r.width,bottom:r.bottom,
        overflow:hud.scrollWidth-hud.clientWidth,toolbar:toolbar.scrollWidth-toolbar.clientWidth,
        fps:Math.round(12000/(performance.now()-t))};
    });
    assert.equal(await page.locator('.lab-sidebar-backdrop').isVisible(),false);
    if(width===390) {
      const first=await page.locator('[data-testid=prep-nodes] g').first().boundingBox();
      const client=await page.context().newCDPSession(page);
      const pt={x:first.x+first.width/2,y:first.y+first.height/2};
      for(const [type,touchPoints] of [['touchStart',[pt]],['touchMove',[{...pt,y:pt.y-15}]],['touchEnd',[]]]) {
        await client.send('Input.dispatchTouchEvent',{type,touchPoints});
      }
      await client.detach();
      await page.waitForFunction(()=>lab().benchPrep.pieces[0].bendPoints[0]>.25);
      nodes[0]=await page.evaluate(()=>lab().benchPrep.pieces[0].bendPoints[0]);
    }
    console.log(width,metrics);
    await shot('bend-'+width);
    assert.ok(metrics.left>=0&&metrics.right<=width&&metrics.bottom<=height&&metrics.toolbar<=1&&metrics.overflow<=1);
  }
  await page.setViewportSize({width:1366,height:820});
  await click('prep-tool-forceps');
  await page.waitForTimeout(1000);
  const from=()=>page.evaluate(()=>{
    const p=lab().benchPrep.pieces[0];
    const g=sceneStore.getState().scene.getObjectByName('prep_piece_'+p.id);
    const mesh=g.children.find(m=>m.geometry?.userData.specimenPath);
    return project(mesh.localToWorld(mesh.geometry.userData.specimenPath[14].clone()).toArray());
  });
  const dest=await page.evaluate(()=>project([3,lab().benchPrep.position[1],3.5]));
  console.log('drag',await from(),dest);
  await drag(await from(),dest);
  const piece=await page.evaluate(()=>lab().benchPrep.pieces[0]);
  console.log('placed',piece.localOffset);
  await shot('placed');
  assert.ok(Math.abs(piece.localOffset[0]-3)<.12);
  const tripod=await page.evaluate(()=>{
    const [x,y,z]=lab().burners[lab().burnerIds[0]].position;
    return project([x,y+1.49,z]);
  });
  await drag(await from(),tripod);
  assert.ok(await page.evaluate(()=>lab().benchPrep.pieces[0].tripodId));
  await shot('tripod');
  const vessel=await page.evaluate(()=>project(lab().vessels.beaker_1.position));
  await drag(await from(),vessel);
  await page.waitForFunction(()=>!!lab().vessels.beaker_1.preparedSolidProfiles?.Cu,null,{timeout:20000});
  assert.deepEqual(await page.evaluate(()=>lab().vessels.beaker_1.preparedSolidProfiles.Cu.bendPoints),nodes);
  await shot('delivered');
  await page.evaluate(()=>{if(!lab().leftSidebarOpen)lab().toggleLeftSidebar()});
  await page.locator('[data-tour=chemical-search]').fill('thuoc tim');
  await page.locator('[data-tour="chemical-KMnO4"]').waitFor();
  await page.locator('[data-tour=equipment-tab]').click();
  await page.locator('select[aria-label*="Cốc mỏ"]').selectOption('250');
  await page.locator('[data-tour=add-beaker]').click();
  assert.equal(await page.evaluate(()=>lab().vessels[lab().selectedVesselId].capacity_ml),250);
  await page.getByTitle('Máy đo pH',{exact:true}).click();
  assert.equal(await page.evaluate(()=>lab().activeTool),'ph_meter');
  await shot('inventory');
  assert.deepEqual(errors,[]);
  console.log('PASS');
} finally {
  console.log('Errors',errors);
  await browser.close();
}
