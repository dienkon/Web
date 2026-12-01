const {_electron:electron}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const artifacts=path.join(root,'artifacts');fs.mkdirSync(artifacts,{recursive:true});
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let app,worker;
const errors=[];
async function launch(name,args=[]){return electron.launch({executablePath:process.env.KAV_TEST_PACKAGED_EXE||require('electron'),args:[...(process.env.KAV_TEST_PACKAGED_EXE?[]:[root]),`--test-data=${path.join(artifacts,name+'-'+Date.now())}`,...args],env,timeout:45000});}
async function invoke(page,action,payload={}){const result=await page.evaluate(({action,payload})=>window.kav.invoke(action,payload),{action,payload});assert.equal(result.ok,true,result.error);return result.data;}
async function until(fn,message){for(let i=0;i<30;i++){if(await fn())return;await new Promise(r=>setTimeout(r,500));}throw new Error(message);}
(async()=>{
 app=await launch('ui-smoke');const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));await page.getByRole('heading',{name:'Tổng quan',exact:true}).waitFor();
 await page.screenshot({path:path.join(artifacts,'dashboard.png'),fullPage:true});
 await page.getByRole('button',{name:'Tạo đơn mới',exact:true}).first().click();
 const dialog=page.getByRole('dialog');await dialog.locator('input[name="username"]').fill('smoke_test_customer');await dialog.locator('input[name="password"]').fill('TEST-PASSWORD-ONLY');await dialog.locator('input[name="name"]').fill('Khách kiểm thử');
 await dialog.getByRole('button',{name:/Full video lớp 12/}).click();await dialog.getByRole('button',{name:'Lưu đơn',exact:true}).click();await dialog.waitFor({state:'hidden'});
 const snapshot=await invoke(page,'snapshot');assert.equal(snapshot.orders.length,1);assert.equal(snapshot.orders[0].total,19000);assert.equal(snapshot.accounts[0].password,undefined);
 const orderId=snapshot.orders[0].id;
 await invoke(page,'payment',{id:orderId,amount:9000});assert.equal((await invoke(page,'snapshot')).payments[0].amount,9000);
 await page.getByRole('button',{name:'Đơn dịch vụ',exact:true}).click();await page.getByRole('heading',{name:/Tất cả đơn dịch vụ/}).waitFor();await page.screenshot({path:path.join(artifacts,'orders.png'),fullPage:true});
 for(const [label,heading]of [['Khách hàng','Danh sách khách hàng'],['Trung tâm chạy','Trung tâm chạy'],['Dịch vụ & giá','Dịch vụ & giá'],['Thu chi & chia sẻ','Thu chi & chia sẻ'],['Đồng bộ Excel','Đồng bộ Excel'],['Cài đặt','Cài đặt']]){await page.getByRole('button',{name:label,exact:true}).click();await page.getByRole('heading',{name:heading,exact:!heading.startsWith('Danh sách')}).first().waitFor();}
 await page.setViewportSize({width:1100,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 await page.screenshot({path:path.join(artifacts,'settings-1100.png'),fullPage:true});
 // A worker test in the same desktop validates transport. It does not claim a real RDP session.
 worker=await launch('worker-smoke',['--worker','--worker-port=47938']);const workerPage=await worker.firstWindow();workerPage.on('pageerror',e=>errors.push(e.message));await workerPage.getByRole('heading',{name:'Worker trong phiên RDP',exact:true}).waitFor();
 await invoke(workerPage,'copyPairing');const code=await worker.evaluate(({clipboard})=>clipboard.readText());await invoke(page,'pair',{code});
 const manualOrder=await invoke(page,'createOrder',{username:'worker_smoke_customer',password:'REMOTE-TEST-ONLY',name:'Khách thử worker',services:['Khac'],run:true});
 await until(async()=>{const s=await invoke(page,'snapshot');return s.jobs.some(j=>j.orderId===manualOrder.id&&j.dispatched&&j.status==='needs_attention');},'Worker did not receive manual job');
 const s=await invoke(page,'snapshot');const job=s.jobs.find(j=>j.orderId===manualOrder.id);await invoke(page,'jobAction',{id:job.id,action:'manualComplete',note:'Đối chiếu thủ công trên dữ liệu kiểm thử'});
 await until(async()=>(await invoke(page,'snapshot')).orders.find(o=>o.id===manualOrder.id).status==='completed','Completion was not mirrored');
 assert.equal(errors.length,0,errors.join('\n'));
 console.log(JSON.stringify({passed:true,ui:true,viewport1100:true,workerTls:true,remoteDispatch:true,remoteCompletion:true,errors}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await worker?.close().catch(()=>{});await app?.close().catch(()=>{});});
