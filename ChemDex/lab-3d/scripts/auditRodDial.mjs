import {chromium,expect} from '@playwright/test';
import {prepareLabAuditSession} from './fixtures/labAuditSession.mjs';
import {mkdirSync} from 'node:fs';
const output='../.cache/rod-dial';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle='+(process.env.LAB_ANGLE||'swiftshader')]});
try{
for(const touch of [false,true]){
 const page=await browser.newPage({deviceScaleFactor:process.env.LAB_ANGLE?1:.65,hasTouch:touch,viewport:touch?{width:844,height:390}:{width:1280,height:800}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('requestfailed',r=>console.log('Failed',r.url().slice(0,125)));
 page.on('console',m=>{if(m.type()==='error'||/THREE.WebGLProgram|shader (error|warning)/i.test(m.text()))errors.push(m.text().slice(0,300))});
 await prepareLabAuditSession(page);
 await page.goto(process.env.LAB_AUDIT_ORIGIN||'http://127.0.0.1:6794/',{timeout:120000});
 await page.locator('#manual-lab canvas').first().waitFor({timeout:120000});
 await page.waitForTimeout(1600);
 await page.evaluate(async()=>{
 const loaded=path=>performance.getEntriesByType('resource').findLast(x=>x.name.includes(path)).name;
 const {useAppStore:app}=await import(loaded('/useAppStore.ts'));
 const {vesselAgitation}=await import(loaded('/science/stirring.ts'));
 window.app=app;
 window.drive=()=>vesselAgitation(app.getState().vessels.sample,app.getState());
 app.getState().resetWorkbench();
 const sample={id:'sample',name:'A',type:'beaker',capacity_ml:100,volume_ml:60,mass_g:60,substances:['H2O'],contents:[{formula:'H2O',phase:'l',moles:60/18.015,mass_g:60}],position:[0,-.135,0],rotationY:0,isLocked:false,volume:60,temperature_c:25,ph:7,hasGas:false,hasPrecipitate:false,isBoiling:false};
 app.setState({vessels:{sample},vesselIds:['sample'],selectedVesselId:'sample',leftSidebarOpen:false,rightSidebarOpen:false,isSimulationPaused:false,timeScale:1});
 });
 await page.getByRole('button',{name:'Điều khiển dụng cụ',exact:true}).click();
 await page.getByLabel('Chọn dụng cụ',{exact:true}).selectOption('stirring_rod');
 await page.getByRole('button',{name:'Cầm đũa và xoay'}).click();
 await page.waitForTimeout(900);
 const shot=name=>page.screenshot({path:output+'/'+name+Number(touch)+'.png'});
 await shot('before');
 const center=async sel=>{const box=await page.locator(sel).boundingBox({timeout:6000});return [box.x+box.width/2,box.y+box.height/2]};
 const cdp=await page.context().newCDPSession(page);
 const point=async(type,x,y)=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]}):type==='Move'?page.mouse.move(x,y):type==='End'?page.mouse.up():(await page.mouse.move(x,y),page.mouse.down());
 const from=await center('[data-rod-handle]'),to=await center('[data-rod-target]');
 await point('Start',...from);await point('Move',...to);await point('End');
 await page.waitForTimeout(2000);
 await shot('dial');
 const dial=page.locator('[data-rod-dial]');
 await expect(dial).toBeEnabled({timeout:20000});
 expect(await page.evaluate(()=>window.drive())).toBe(0);
 for(const direction of [1,-1]){
 const [x,y]=await center('[data-rod-dial]');
 await page.evaluate(()=>{window.peak=0;window.measure=()=>{window.peak=Math.max(window.peak,window.drive())};document.addEventListener('pointermove',window.measure)});
 await point('Start',x+43,y);
 for(let i=1;i<=32;i++){
 const t=i*Math.PI/12*direction;
 await point('Move',x+43*Math.cos(t),y+43*Math.sin(t));
 await page.waitForTimeout(12);
 }
 const sample=await page.evaluate(()=>{
   document.removeEventListener('pointermove',window.measure);
   return [Math.max(window.peak,window.drive()),window.app.getState().vessels.sample.stirringDirection];
 });
 console.log({touch,direction,sample});
 expect(sample[0]).toBeGreaterThan(0);expect(sample[1]).toBe(direction);
 await point('End');
 await page.waitForTimeout(300);
 expect(await page.evaluate(()=>window.drive())).toBe(0);
 }
 await page.getByText('↑ Rút đũa',{exact:true}).click();
 await expect(page.locator('[data-rod-target]')).toBeVisible();
 await page.getByRole('button',{name:'Cất đũa'}).click();
 await expect(dial).toHaveCount(0);
 if(!touch){
   await page.evaluate(()=>window.app.setState({leftSidebarOpen:true}));
   const button=name=>page.getByRole('button',{name,exact:true}).first();
   await button('Bài học').click();
   await button('Kho mở rộng & chuỗi').click();
   await button('Dung dịch').click();
   await page.getByLabel('Tìm trong kho phản ứng').fill('NaCl + AgNO3');
   const row=page.locator('button').filter({hasText:/AgNO3.*NaCl|NaCl.*AgNO3/}).first();
   await shot('filter');
   await row.click();
   await button('☆ Lưu phản ứng').click();
   await button('← Kết quả tra cứu').click();
   await button('★ Đã lưu (1)').click();
   await row.click();
   await button('Thử và cầm đũa').click();
   await expect(page.locator('[data-rod-handle]')).toBeVisible({timeout:10000});
   await page.waitForTimeout(1300);
   await shot('catalog');
   const target=await page.evaluate(()=>window.app.getState().selectedVesselId);
   expect(target).not.toBe('sample');
   const contents=await page.evaluate(id=>window.app.getState().vessels[id].contents,target);
   console.log(contents.map(({formula,phase,moles})=>({formula,phase,moles})));
   expect(contents.some(c=>c.formula==='NaCl'&&c.phase==='s')).toBe(false);
   expect(contents.find(c=>c.formula==='AgCl'&&c.phase==='s')?.moles).toBeCloseTo(.0015,5);
   await page.locator('[data-rod-target="'+target+'"]').click();
   await expect(dial).toBeEnabled({timeout:20000});
   await shot('sample');
 }
 expect(errors).toEqual([]);
 await page.close();
}
}finally{await browser.close()}
