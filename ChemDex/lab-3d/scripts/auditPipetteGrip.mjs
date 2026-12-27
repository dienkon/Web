import {chromium,expect} from '@playwright/test';
import {prepareLabAuditSession} from './fixtures/labAuditSession.mjs';
import {mkdirSync} from 'node:fs';
const output='../.cache/dropper'+(process.env.LAB_ANGLE?'-'+process.env.LAB_ANGLE:'');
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
 await page.evaluate(async()=>{
 const loaded=path=>performance.getEntriesByType('resource').findLast(x=>x.name.includes(path)).name;
 const {useAppStore:app}=await import(loaded('/useAppStore.ts'));
 window.app=app;
 app.getState().resetWorkbench();
 const sample={id:'sample',name:'A',type:'beaker',capacity_ml:100,volume_ml:60,mass_g:60,substances:['H2O'],contents:[{formula:'H2O',phase:'l',moles:60/18.015,mass_g:60}],position:[-1.6,-.135,0],liquidColor:'#0ea5e9',rotationY:0,isLocked:false,volume:60,temperature_c:25,ph:7,hasGas:false,hasPrecipitate:false,isBoiling:false};
 const receiver={...sample,id:'receiver',name:'B',position:[1.6,-.135,0],volume_ml:0,volume:0,mass_g:0,substances:[],contents:[],liquidColor:null};
 window.inventory=()=>{
   const {vessels,pipetteSample,pipetteFlights}=app.getState();
   return [vessels.sample.volume_ml,vessels.receiver.volume_ml,pipetteSample?.volume_ml??0,pipetteFlights.length];
 };
 app.setState({vessels:{sample,receiver},vesselIds:['sample','receiver'],selectedVesselId:'sample',leftSidebarOpen:false,rightSidebarOpen:false,isSimulationPaused:false,timeScale:1});
 });
 await page.getByRole('button',{name:'Điều khiển dụng cụ',exact:true}).click();
 await page.getByLabel('Chọn dụng cụ',{exact:true}).selectOption('pipette');
 await page.getByRole('button',{name:'Cầm ống nhỏ giọt'}).click();
 await page.waitForTimeout(900);
 const shot=name=>page.screenshot({path:output+'/'+name+Number(touch)+'.png'});
 await shot('before');
 const center=async sel=>{const box=await page.locator(sel).boundingBox({timeout:6000});return [box.x+box.width/2,box.y+box.height/2]};
 const cdp=await page.context().newCDPSession(page);
 const point=async(type,x,y)=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]}):type==='Move'?page.mouse.move(x,y):type==='End'?page.mouse.up():(await page.mouse.move(x,y),page.mouse.down());
 const bulb=page.locator('[data-pipette-bulb]');
 const handle=page.locator('[data-pipette-handle]');
 const inventory=()=>page.evaluate(()=>window.inventory());
 const moveTo=async id=>{
   await expect(handle).toBeEnabled({timeout:20000});
   const from=await center('[data-pipette-handle]');
   const to=id?await center('[data-pipette-target="'+id+'"]'):[340,280];
   await point('Start',...from);
   await point('Move',...to);
   await point('End');
   if(id)await expect(bulb).toBeEnabled({timeout:20000});
 };
 const press=async()=>{
   await expect(bulb).toBeEnabled({timeout:20000});
   await point('Start',...await center('[data-pipette-bulb]'));
   await expect(bulb).toHaveAttribute('aria-pressed','true');
 };
 await expect(page.locator('[data-pipette-target="receiver"]')).toHaveCount(0);
 await moveTo('sample');
 await press();
 await shot('squeeze');
 expect((await inventory()).slice(1)).toEqual([0,0,0]);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await point('End');
 expect((await inventory()).slice(1)).toEqual([0,0,0]);
 await press();await point('End');
 await expect(handle).toBeEnabled({timeout:20000});
 expect((await inventory()).slice(1)).toEqual([0,1,0]);
 expect((await inventory())[0]).toBeCloseTo(59,2);
 await moveTo(null);
 expect((await inventory()).slice(1)).toEqual([0,1,0]);
 expect((await inventory())[0]).toBeCloseTo(59,2);
 await moveTo('receiver');
 await shot('loaded');
 for(let i=1;i<=3;i++){
   await press();
   await page.waitForTimeout(350);
   if(i===1)await shot('bead');
   expect((await inventory())[2]).toBeCloseTo(1-(i-1)*.05,7);
   await point('End');
   await expect(bulb).toBeEnabled({timeout:20000});
   const [a,b,c,f]=await inventory();
   console.log({touch,i,a,b,c,f});
   expect(f).toBe(0);
   // Open vessels evaporate between frames. Check the metered aliquot exactly
   // and limit total loss to less than a tenth of a drop.
   expect(c).toBeCloseTo(1-i*.05,7);
   expect(b).toBeCloseTo(i*.05,2);
   expect(a+b+c).toBeCloseTo(60,2);
 }
 await shot('drops');
 await page.getByRole('button',{name:'Cất pipet'}).click();
 await expect(handle).toHaveCount(0);
 expect((await inventory())[2]).toBeCloseTo(.85,7);
 expect(errors).toEqual([]);
 await page.close();
}
expect([...shaderWarnings]).toEqual([]);
}finally{await browser.close()}
