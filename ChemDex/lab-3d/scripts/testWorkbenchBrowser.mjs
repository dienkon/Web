import { chromium } from '@playwright/test';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.LAB_AUDIT_OUTPUT??'../tmp/verify-lab';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.LAB_CHROME_CHANNEL,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1210,height:804}});
page.setDefaultTimeout(60000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error'||/shader warning/i.test(m.text())) errors.push(m.text())});
try{
 await page.addInitScript(()=>{
   performance.setResourceTimingBufferSize(5000);
   localStorage.setItem('chemlab_vfx_quality_preference','potato');
   localStorage.setItem('chemdex_lab_interactive_tour_v2',JSON.stringify({index:0,completed:true,done:[],vesselId:null}));
 });
 await page.goto(process.env.LAB_AUDIT_ORIGIN??'http://127.0.0.1:6767/',{waitUntil:'domcontentloaded'});
 await page.locator('canvas').first().waitFor();
 await page.evaluate(async()=>{
   const resource=re=>performance.getEntriesByType('resource').map(p=>p.name).find(s=>re.test(s));
   const {useAppStore}=await import(resource(/\/useAppStore\.ts(\?|$)/));
   const {_roots}=await import(resource(/@react-three_fiber\.js/));
   for(let i=0;i<300&&!_roots.size;i++) await new Promise(r=>setTimeout(r,100));
   window.root=[..._roots.values()][0].store;
   window.app=useAppStore;
   window.s=useAppStore.getState;
   s().resetWorkbench();

   document.documentElement.dataset.theme='dark';
   app.setState({language:'vi',leftSidebarOpen:true,rightSidebarOpen:true,selectedVesselId:'beaker_1'});
 });
 const keep=()=>page.evaluate(()=>{const d=document.querySelector('dialog[open]');if(d)d.close();});
 const shot=async name=>{ await page.waitForTimeout(900);if(name!=='alert')await keep();await page.screenshot({path:out+'/'+name+'.png'});};
 await page.locator('.lab-inventory-tabs button').nth(1).click();
 await shot('dark');
 await page.getByRole('button',{name:'Chuẩn độ',exact:true}).click();
 await page.locator('[data-titration-plot-count]').waitFor(); await shot('plot');
 await page.evaluate(async()=>{
   app.setState({leftSidebarOpen:false,rightSidebarOpen:false});
   await s().mixSubstances('beaker_1','H2O',55);
   s().setRightSidebarOpen(false);
   s().placeSpecimenOnPrepBench('Na');
   s().setTimeScale(.25);
   window.toss=async()=>{await s().dropBenchSpecimenToVessel(s().benchPrep.pieces[0].id,'beaker_1',{animated:true})};
   await toss();
 });
 await page.waitForFunction(()=>s().activeKinetics.beaker_1?.progress>.03);
 await page.evaluate(async()=>{s().placeSpecimenOnPrepBench('Na'); await toss();});
 await page.waitForFunction(()=>!s().pendingBenchDrops.length);
 await page.evaluate(()=>s().focusVessel('beaker_1',true));
 await page.waitForTimeout(1800);
 await shot('two');
 const positions=await page.evaluate(()=>{
  let p=[];root.getState().scene.traverse(o=>{if(o.name.startsWith('sodium-metal')&&o.visible)p.push([o.name,...o.position.toArray()])});return p;
 });
 console.log('positions',positions);
 assert.equal(positions.length,2);
 assert.notDeepEqual(positions[0],positions[1]);
 await page.evaluate(async()=>{
   s().resetWorkbench();
   s().setTimeScale(1);
   await s().mixSubstances('beaker_1','AgNO3',55);
   s().setRightSidebarOpen(false);
   s().placeSpecimenOnPrepBench('Cu',1.5);
 });
 await shot('cu');
 await page.evaluate(()=>toss());
 await page.waitForFunction(()=>s().activeKinetics.beaker_1?.progress>.06,null,{timeout:40000});
 await page.evaluate(()=>s().focusVessel('beaker_1',true));
 await page.waitForFunction(()=>s().vessels.beaker_1.stockMotion?.grains.length>0,null,{timeout:45000});
 await page.waitForTimeout(2200);
 await shot('silver');
 const silver=await page.evaluate(()=>{
  const v=s().vessels.beaker_1, e=root.getState().scene.getObjectByName('stock_conformal_sheath_Cu_Ag');
  return { attached:e?.count, opacity:e?.material.opacity, copper:v.stockMotion?.grains.filter(p=>p.formula==='Cu').length };
 });
 assert.equal(silver.copper,1);
 assert.equal(silver.attached,1);
 assert.ok(silver.opacity>0);
 await page.evaluate(()=>app.setState({rightSidebarOpen:true}));
 await keep(); await page.getByTestId('sidebar-tab-reaction').click();
 await shot('journal');
 await page.getByRole('button',{name:'Thông tin bình',exact:true}).click();
 await page.mouse.move(40,80);
 await page.locator('.lab-thermodynamics').scrollIntoViewIfNeeded();
 await shot('thermal');
 await page.evaluate(()=>{document.querySelector('#manual-lab canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))});
 await page.getByRole('alertdialog').waitFor({timeout:15000});
 assert.match(await page.getByRole('alertdialog').innerText(),/Mất kết nối đồ họa 3D/);
 await shot('alert');
 await page.getByRole('button',{name:'Giữ phiên này'}).click();
 await page.getByRole('button',{name:'Đặt lại bàn thí nghiệm',exact:true}).first().click();
 await page.getByRole('alertdialog').getByRole('button',{name:'Đặt lại bàn thí nghiệm'}).click();
 assert.equal(await page.evaluate(()=>s().vessels.beaker_1.contents.length),0);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#manual-lab canvas').first().waitFor();
 assert.equal(await page.evaluate(async()=>{
   const resource=performance.getEntriesByType('resource').map(p=>p.name).find(s=>/\/useAppStore\.ts(\?|$)/.test(s));
   const {useAppStore}=await import(resource);
   return useAppStore.getState().vessels.beaker_1.contents.length;
 }),0);
 assert.deepEqual(errors,[]);
 console.log('PASS');
} finally {console.log(errors);await browser.close()}
