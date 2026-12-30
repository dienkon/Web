import { chromium } from '@playwright/test';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.LAB_AUDIT_OUTPUT??'../tmp/prep';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.LAB_CHROME_CHANNEL,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const touch=process.argv.includes('--touch');
const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1280,height:840}});
const cdp=await page.context().newCDPSession(page);
async function drag(a,b,cancel=false){
 if(!touch){
   await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b);await page.mouse.up();
   return;
 }
 const send=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{x:point[0],y:point[1],id:1}]:[]});
 await send('touchStart',a);
 await send('touchMove',b);
 await send(cancel?'touchCancel':'touchEnd');
}
page.setDefaultTimeout(90000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error'||/shader warning/i.test(m.text())) errors.push(m.text())});
try{
 await page.addInitScript(()=>{
   performance.setResourceTimingBufferSize(5000);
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
   await s().mixSubstances('beaker_1','CuSO4',50);
   s().setRightSidebarOpen(false);
   s().placeSpecimenOnPrepBench('Fe',.5);
   s().setBenchPrepTool('scalpel');
   window.project=([x,y,z])=>{
     const {camera,gl}=root.getState(),r=gl.domElement.getBoundingClientRect();
     const p=camera.position.clone().set(x,y,z).project(camera);
     return [r.left+.5*(1+p.x)*r.width,r.top+.5*(1-p.y)*r.height];
   };
 });
 await page.waitForFunction(()=>root.getState().scene.getObjectByName('specimen_prep_slice_catcher')!==undefined);
 await page.waitForTimeout(1500);
 await page.screenshot({path:out+'/tray.jpg'});
 const points=await page.evaluate(()=>{
   const [x,y,z]=s().benchPrep.position;
   return [-.36,.36].map(a=>project([x+a,y+.06,z+a*.8]));
 });
 console.log('slice',points);
 if(touch){
   await drag(...points,true);
   assert.deepEqual(await page.evaluate(()=>[s().isPrepInteracting,s().benchPrep.pieces.length]),[false,1]);
 }
 await drag(...points);
 const count=await page.evaluate(()=>s().benchPrep.pieces.length);
 console.log('pieces',count);
 assert.equal(count,2);
 await page.evaluate(()=>{s().setBenchPrepTool('forceps');s().setBenchPrepHudOpen(false)});
 await page.waitForTimeout(900);
 const [start,end]=await page.evaluate(()=>{
   const p=s().benchPrep,[x,y,z]=p.position,[a,b]=p.pieces[0].localOffset;
   const v=s().vessels.beaker_1;
   return [project([x+a,y+.13,z+b]),project([v.position[0],y+1.15,v.position[2]])];
 });
 console.log('drag',start,end);
 await drag(start,end);
 console.log(await page.evaluate(()=>[s().pendingBenchDrops.length,s().benchPrep?.pieces.length]));
 await page.waitForFunction(()=>s().activeKinetics.beaker_1?.reactionId==='fe_cuso4',null,{timeout:15000});
 await page.waitForFunction(()=>root.getState().scene.getObjectByName('stock_solid_beaker_1_Fe')?.visible,null,{timeout:12000});
 console.log(await page.evaluate(()=>{const v=s().vessels.beaker_1;return [v.contents.find(x=>x.formula==='Fe')?.mass_g,v.stockMotion?.grains.length]}));
 if(process.argv.includes('--double')){
   const second=await page.evaluate(()=>{
     const p=s().benchPrep,[x,y,z]=p.position,[a,b]=p.pieces[0].localOffset;
     return project([x+a,y+.13,z+b]);
   });
   await drag(second,end);
   await page.waitForFunction(()=>!s().benchPrep && !s().pendingBenchDrops.length,null,{timeout:12000});
   await page.waitForFunction(()=>s().vessels.beaker_1.stockMotion?.grains.filter(p=>p.formula==='Fe' && p.mass_g>0).length===2,null,{timeout:18000});
   console.log('two grains',await page.evaluate(()=>s().vessels.beaker_1.stockMotion.grains.map(p=>[p.id,p.mass_g])));
 }
 await page.getByTestId('prep-focus-solid').click({timeout:16000});
 await page.waitForFunction(()=>s().vessels.beaker_1.stockMotion?.grains.some(p=>p.formula==='Fe' && p.mass_g>0),null,{timeout:18000});
 await page.waitForTimeout(2200);
 await page.screenshot({path:out+'/react.jpg'});
 assert.deepEqual(errors,[]);
} finally {console.log(errors);await browser.close()}
