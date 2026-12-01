const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Store}=require('../electron/store.cjs');
const {Runner}=require('../electron/runner.cjs');
const {WorkerServer,RemoteCoordinator}=require('../electron/remote.cjs');
const {ingest,clean}=require('../electron/telemetry.cjs');
async function fixture(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kav-orders-'));const store=await Store.open(path.join(dir,'db.sqlite'));t.after(()=>store.close());return store;}
const create=s=>s.createOrder({username:'managed_customer',password:'secret-only',services:['FVD12','F12'],paid:1000},x=>x);
const runtime=s=>({store:s,sessions:new Map(),tick:async()=>{},onChange:()=>{}});
test('stopped and legacy cancelled orders resume the same checkpoint without repeating completed services',async t=>{
 const s=await fixture(t),o=create(s);s.enqueue(o.id);const [a,b]=s.all('jobs');
 s.transaction(()=>{s.put('jobs',{...a,status:'completed',progress:100});s.put('jobs',{...b,status:'cancelled',progress:43,checkpoint:{index:12,kaid:'kaid_1',evidence:{abc:{pct:100}}}});s.put('orders',{...o,status:'cancelled'});});
 s.enqueue(o.id);s.enqueue(o.id);const jobs=s.all('jobs');assert.equal(jobs.length,2);assert.equal(s.get('jobs',a.id).status,'completed');assert.equal(s.get('jobs',b.id).status,'queued');assert.equal(s.get('jobs',b.id).checkpoint.index,12);assert.equal(s.get('jobs',b.id).progress,43);
});
test('stop cancels in-flight sessions before closing and delete preserves payments and prevents restart',async t=>{
 const s=await fixture(t),o=create(s);s.enqueue(o.id);const j=s.all('jobs')[0];s.put('jobs',{...j,status:'starting',checkpoint:{index:7}});
 const r=runtime(s);let closed=false;const session={jobId:j.id,context:{close:async()=>{assert.equal(session.cancelled,true);assert.equal(s.get('jobs',j.id).status,'stopped');closed=true;}}};r.sessions.set(j.id,session);
 await Runner.prototype.orderAction.call(r,o.id,'stop');assert.equal(closed,true);assert.equal(r.sessions.size,0);assert.equal(s.get('jobs',j.id).checkpoint.index,7);
 assert.throws(()=>Runner.prototype.alive.call(r,session),{code:'KAV_CANCELLED'});
 await Runner.prototype.orderAction.call(r,o.id,'delete');assert.ok(s.get('orders',o.id).deletedAt);assert.equal(s.paid(o.id),1000);assert.throws(()=>s.enqueue(o.id),/đã xóa/);
});
test('requirements append with stable running indices and explicit fees; invalid settings are atomic',async t=>{
 const s=await fixture(t),o=create(s);s.enqueue(o.id);const j=s.all('jobs')[0];s.put('jobs',{...j,status:'running'});
 const r=runtime(s);await Runner.prototype.orderAction.call(r,o.id,'edit',{requirement:'Bổ sung video lớp 11',serviceIds:['FVD11'],extraPrice:5000});
 const edited=s.get('orders',o.id);assert.equal(edited.total,o.total+5000);assert.equal(edited.requirements.length,1);assert.equal(edited.lines[2].id,'FVD11');assert.equal(s.get('jobs',j.id).status,'running');assert.equal(s.all('jobs').filter(x=>x.lineIndex===2).length,1);
 assert.throws(()=>s.editOrder(o.id,{requirement:'Không được lưu',toolConfig:{minThinkSec:60,maxThinkSec:1}}),/Thời gian/);assert.equal(s.get('orders',o.id).requirements.length,1);
});
test('tool notes and logs deduplicate, redact secrets, and preserve reviewed state',async t=>{
 const s=await fixture(t),o=create(s);s.enqueue(o.id);const j=s.all('jobs')[0];const live={logs:[{ts:123456789,tag:'ERR',msg:'password=DO-NOT-LOG token=HIDDEN cookie=session'}],failedNotes:[{id:'note-1',question:'2 + 2?',answer:'4',password:'NEVER',nested:{geminiApiKey:'KEY',reason:'try again'}}]};
 ingest(s,j,live);ingest(s,j,live);assert.equal(s.all('logs').length,1);assert.equal(s.all('notes').length,1);const note=s.all('notes')[0];s.put('notes',{...note,reviewed:true});ingest(s,j,live);assert.equal(s.get('notes',note.id).reviewed,true);
 const payload=JSON.stringify(s.orderDetail(o.id));for(const secret of ['DO-NOT-LOG','HIDDEN','NEVER','KEY'])assert.ok(!payload.includes(secret));assert.ok(payload.includes('2 + 2?'));assert.equal(clean('Bearer secret123'),'Bearer [ẩn]');
 const seq=s.get('telemetry','main').seq;ingest(s,j,live);assert.equal(s.get('telemetry','main').seq,seq,'unchanged telemetry must not be rewritten');
});
test('transient navigation retries preserve the checkpoint; credential errors require attention',async t=>{
 const s=await fixture(t),o=create(s);s.enqueue(o.id);const job=s.all('jobs')[0];s.put('jobs',{...job,status:'running',checkpoint:{index:9}});
 const r=runtime(s);r.setJob=(...args)=>Runner.prototype.setJob.call(r,...args);r.command=async()=>{};
 const session={context:{close:async()=>{}},jobId:job.id};r.sessions.set(job.id,session);
 await Runner.prototype.fail.call(r,job.id,new Error('page.goto: net::ERR_CONNECTION_RESET'));
 let j=s.get('jobs',job.id);assert.equal(j.status,'queued');assert.equal(j.attempts,1);assert.equal(j.checkpoint.index,9);assert.ok(Date.parse(j.retryAt)>Date.now());assert.equal(session.cancelled,true);
 await Runner.prototype.fail.call(r,job.id,new Error('Đăng nhập chưa xong: kiểm tra mật khẩu, CAPTCHA hoặc OTP'));j=s.get('jobs',job.id);assert.equal(j.status,'needs_attention');assert.equal(j.attempts,1);
});
test('remote order edits, stop/resume and delete are acknowledged before local mutation; stale worker status cannot resurrect deletion',async t=>{
 const workerStore=await fixture(t),controller=await fixture(t);const order=create(controller);controller.enqueue(order.id);
 const wr=runtime(workerStore);wr.orderAction=(...args)=>Runner.prototype.orderAction.call(wr,...args);wr.external=false;
 const server=new WorkerServer({store:workerStore,runner:wr,encrypt:x=>x,decrypt:x=>x,port:47935});await server.start();t.after(()=>server.close());
 const remote=new RemoteCoordinator({store:controller,encrypt:x=>x,decrypt:x=>x,legacyReadyFile:'missing'});t.after(()=>remote.close());
 await remote.pair(server.pairing());assert.ok(controller.all('jobs').every(j=>j.dispatched));
 workerStore.transaction(()=>workerStore.telemetry('notes',{id:'auto-note',orderId:order.id,jobId:workerStore.all('jobs')[0].id,at:new Date().toISOString(),payload:{question:'Ghi chú tự đồng bộ'},reviewed:false}));await remote.tick();assert.ok(controller.get('notes','auto-note'));
 await remote.orderAction(order.id,'edit',{requirement:'Yêu cầu mới từ quản lý'});assert.equal(controller.get('orders',order.id).requirements.length,1);assert.equal(workerStore.get('orders',order.id).requirements.length,1);
 controller.saveService({id:'CustomVideo',name:'Video tùy chỉnh',type:'video',grade:11,chapter:2,price:12345});await remote.orderAction(order.id,'edit',{serviceIds:['CustomVideo']});assert.equal(workerStore.get('orders',order.id).lines.at(-1).amount,12345);assert.equal(controller.get('orders',order.id).total,order.total+12345);
 const job=workerStore.all('jobs')[0];workerStore.put('jobs',{...job,checkpoint:{index:8}});
 await remote.orderAction(order.id,'stop');assert.equal(controller.get('orders',order.id).status,'stopped');
 await remote.orderAction(order.id,'resume');assert.equal(workerStore.get('jobs',job.id).checkpoint.index,8);assert.equal(workerStore.all('jobs').length,3);
 await remote.orderAction(order.id,'delete');const deletedAt=controller.get('orders',order.id).deletedAt;assert.ok(deletedAt);
 workerStore.put('orders',{...workerStore.get('orders',order.id),status:'running'});workerStore.put('jobs',{...workerStore.get('jobs',job.id),status:'running'});
 await remote.tick();assert.equal(controller.get('orders',order.id).status,'deleted');assert.equal(controller.get('jobs',job.id).status,'stopped');assert.equal(controller.paid(order.id),1000);
});
