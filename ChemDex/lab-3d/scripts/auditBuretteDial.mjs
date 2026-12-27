import {chromium,expect} from '@playwright/test';
import {prepareLabAuditSession} from './fixtures/labAuditSession.mjs';
import {mkdirSync} from 'node:fs';
const output='../.cache/burette-dial'+(process.env.LAB_ANGLE?'-'+process.env.LAB_ANGLE:'');
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle='+(process.env.LAB_ANGLE||'swiftshader')]});
const shaderWarnings=new Set();
try{
for(const touch of [true,false]){
 const page=await browser.newPage({deviceScaleFactor:process.env.LAB_ANGLE?1:.65,hasTouch:touch,viewport:touch?{width:844,height:390}:{width:1280,height:800}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('requestfailed',r=>console.log('Failed',r.url().slice(0,125)));
 page.on('console',m=>{if(m.type()==='error'||/shader error/i.test(m.text()))errors.push(m.text().slice(0,300));else if(/THREE.WebGLProgram|shader warning/i.test(m.text()))shaderWarnings.add(m.text().slice(0,100))});
 await prepareLabAuditSession(page);
 await page.goto(process.env.LAB_AUDIT_ORIGIN||'http://127.0.0.1:6794/',{timeout:120000});
 await page.locator('#manual-lab canvas').first().waitFor({timeout:120000});
 await page.waitForTimeout(1600);
 await page.evaluate(async touch=>{
 const loaded=path=>performance.getEntriesByType('resource').findLast(x=>x.name.includes(path)).name;
 const {useAppStore:app}=await import(loaded('/useAppStore.ts'));
 window.app=app;
 app.getState().resetWorkbench();
 const sample={id:'sample',name:'A',type:'beaker',capacity_ml:touch?100:500,volume_ml:60,mass_g:60,substances:['H2O'],contents:[{formula:'H2O',phase:'l',moles:60/18.015,mass_g:60}],position:[-3,-.135,0],liquidColor:'#0ea5e9',rotationY:0,isLocked:false,volume:60,temperature_c:25,ph:7,hasGas:false,hasPrecipitate:false,isBoiling:false};
 app.setState({vessels:{sample},vesselIds:['sample'],selectedVesselId:'sample',leftSidebarOpen:false,rightSidebarOpen:false,isSimulationPaused:false,timeScale:1});
 },touch);
 await page.getByRole('button',{name:'Điều khiển dụng cụ',exact:true}).click();
 await page.getByLabel('Chọn dụng cụ',{exact:true}).selectOption('burette');
 await page.getByRole('button',{name:'Xoay khóa trên bàn 3D'}).click();
 await page.waitForTimeout(900);
 const shot=name=>page.screenshot({path:output+'/'+name+Number(touch)+'.png'});
 await shot('before');
 const center=async sel=>{const box=await page.locator(sel).boundingBox({timeout:6000});return [box.x+box.width/2,box.y+box.height/2]};
 const cdp=await page.context().newCDPSession(page);
 const point=async(type,x,y)=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]}):type==='Move'?page.mouse.move(x,y):type==='End'?page.mouse.up():(await page.mouse.move(x,y),page.mouse.down());

 const drag=async to=>{
   const from=await center('[data-bur-grip]');
   await point('Start',...from);
   for(let i=1;i<=5;i++)await point('Move',from[0]+i*(to[0]-from[0])/5,from[1]+i*(to[1]-from[1])/5);
   await point('End');
 };
 const target=await center('[data-bur-target]');
 await drag(target);
 const dial=page.locator('.bur-dial');
 await expect(dial).toBeVisible({timeout:10000});
 const state=()=>page.evaluate(()=>{
   const {vessels,burette:b,buretteFlights}=app.getState();
   return {x:vessels.sample.position[0],z:vessels.sample.position[2],y:b.position[1],rate:b.flowRate_ml_s,
     left:b.currentVolume_ml,open:b.isDispensing,flights:buretteFlights.length,volume:vessels.sample.volume_ml};
 });
 const aligned=await state();
 expect(aligned.x).toBeCloseTo(0,5);
 expect(aligned.z).toBeCloseTo(0,5);
 console.log({aligned});
 expect(aligned.y).toBeGreaterThanOrEqual(1);
 if(!touch)expect(aligned.y).toBeGreaterThan(1);
 await shot('aligned');
 const rotate=async (a,b,physical=false)=>{
   const [x,y]=await center(physical?'.bur-valve':'.bur-dial');
   for(let i=0;i<=5;i++){
     const r=(a+(b-a)*i/5)*Math.PI/180;
     const radius=physical?(i===0?0:40):40;
     await point(i===0?'Start':'Move',x+radius*Math.sin(r),y-radius*Math.cos(r));
   }
   await point('End');
 };
 await rotate(0,14);
 const slow=await state();
 console.log({touch,slow});
 expect(slow.open).toBe(true);expect(slow.rate).toBeLessThan(.08);
 await page.waitForFunction(()=>app.getState().burette.currentVolume_ml<50,null,{timeout:20000});
 await shot('slow');
 await rotate(14,64);
 const fast=await state();
 console.log({fast});
 expect(fast.rate).toBeGreaterThan(.85);
 await page.waitForFunction(left=>app.getState().burette.currentVolume_ml<left-.15,fast.left,{timeout:20000});
 await shot('fast');
 await rotate(64,0);
 const closed=await state();
 expect(closed.open).toBe(false);
 await page.waitForTimeout(900);
 expect((await state()).left).toBe(closed.left);
 expect((await state()).volume).toBeGreaterThan(60);
 await expect(page.locator('.bur-delivered')).toContainText((50-closed.left).toFixed(2)+' mL');
 const left=closed.left;
 await page.getByRole('button',{name:'Nhả 1 giọt',exact:true}).click();
 expect((await state()).left).toBeCloseTo(left-.05,8);
 const beforeTurn=await center('.bur-valve');
 await rotate(0,30,true);
 const afterTurn=await center('.bur-valve');
 console.log({beforeTurn,afterTurn});
 expect(Math.hypot(afterTurn[0]-beforeTurn[0],afterTurn[1]-beforeTurn[1])).toBeLessThan(2);
 expect((await state()).open).toBe(true);
 expect((await state()).rate).toBeCloseTo(.23,1);
 await shot('physical');
 await page.getByRole('button',{name:'Kéo bình',exact:true}).click();
 expect((await state()).open).toBe(false);
 await drag([target[0]-130,target[1]]);
 await expect(dial).toHaveCount(0);
 expect((await state()).x).toBeLessThan(-1);
 await page.getByRole('button',{name:'Cất bảng buret'}).click();
 expect(errors).toEqual([]);
 await page.close();
}
expect([...shaderWarnings]).toEqual([]);
}finally{await browser.close()}
