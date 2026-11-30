const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {Store}=require('../electron/store.cjs');
const {mergeFields,ExcelSync}=require('../electron/excel.cjs');
const crypto=require('node:crypto');
const {officialDone,identityMatches,readCatalog,itemsFor}=require('../electron/runner.cjs');
const {Runner}=require('../electron/runner.cjs');
const {createIdentity,parsePairing,requestWorker}=require('../electron/remote.cjs');
const https=require('node:https');
const encrypt=v=>'encrypted:'+Buffer.from(v).toString('base64');
async function fixture(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kav-core-'));const store=await Store.open(path.join(dir,'test.sqlite'));t.after(()=>store.close());return store;}
test('combo pricing snapshots, pro-rata Time, zero custom price, encrypted secrets',async t=>{
 const s=await fixture(t);const o=s.createOrder({username:'customer1',password:'DO-NOT-STORE-PLAIN',services:[{id:'FVD6'},{id:'FVD8'},{id:'Time',minutes:22.5}],paid:10000,referrer:'A',team:'B'},encrypt);
 assert.equal(o.total,61000);assert.equal(s.paid(o.id),10000);assert.equal(o.referralRate,14);assert.equal(o.teamRate,50);
 assert.equal(s.snapshot().accounts[0].password,undefined);assert.ok(!JSON.stringify(s.snapshot()).includes('DO-NOT-STORE-PLAIN'));
 s.saveService({...s.get('services','FVD6'),price:40000});assert.equal(s.get('orders',o.id).total,61000);
 const free=s.createOrder({username:'customer1',services:['F12'],customPrice:0},encrypt);assert.equal(free.total,0);
 const SQL=require('sql.js'); const reopened=await Store.open(s.file);assert.equal(reopened.get('orders',o.id).total,61000);reopened.db.close();
});
test('money validation and partial payouts enforce outstanding balance',async t=>{
 const s=await fixture(t);const o=s.createOrder({username:'u',password:'p',services:['FVD11'],referrer:'r',team:'t'},encrypt);
 s.payment(o.id,20000,'first');s.payment(o.id,29000,'second');assert.equal(s.paid(o.id),49000);
 assert.throws(()=>s.payment(o.id,1),/vượt/);assert.throws(()=>s.payment(o.id,-1),/hợp lệ/);
 s.payout(o.id,'referral',3000);s.payout(o.id,'referral',3860);assert.throws(()=>s.payout(o.id,'referral',1),/vượt/);
 s.payout(o.id,'team',24500);assert.throws(()=>s.payout(o.id,'team',1),/vượt/);
});
test('transaction rollback and duplicate enqueue do not create duplicate jobs',async t=>{
 const s=await fixture(t);const o=s.createOrder({username:'u',password:'p',services:['FVD12','F12']},encrypt);
 s.enqueue(o.id);s.enqueue(o.id);assert.equal(s.all('jobs').length,2);
 const before=s.all('orders').length;assert.throws(()=>s.createOrder({username:'new',password:'p',services:['FVD12'],paid:20000},encrypt));assert.equal(s.all('orders').length,before);
 assert.throws(()=>s.transaction(()=>{s.put('customers',{id:'rolledback'});throw new Error('fail');}));assert.equal(s.get('customers','rolledback'),null);
});
test('merge keeps one-sided edits and reports overlapping financial conflicts',()=>{
 assert.deepEqual(mergeFields({total:100,note:'old'},{total:200,note:'old'},{total:100,note:'new'}),{result:{total:200,note:'new'},conflicts:[]});
 const conflict=mergeFields({paid:0},{paid:100},{paid:200});assert.equal(conflict.conflicts.length,1);assert.equal(conflict.conflicts[0].field,'paid');
 assert.equal(mergeFields(undefined,{total:100},{total:200}).conflicts.length,1);
 assert.equal(mergeFields({price:0},{price:0},{price:0}).conflicts.length,0);
});
test('unchanged app and workbook do not launch Excel or rewrite the workbook',async t=>{
 const s=await fixture(t);const file=path.join(path.dirname(s.file),'unchanged.xlsx');fs.writeFileSync(file,'test-only');s.updateSettings({excelPath:file});
 const sync=new ExcelSync({store:s,script:'script-must-not-run.ps1',dataDir:path.dirname(s.file)});t.after(()=>sync.close());
 s.transaction(()=>s.put('syncMeta',{id:'last',file,fileHash:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase(),appHash:sync.signature()}));
 assert.deepEqual(await sync.sync(),{ok:true,unchanged:true});assert.equal(fs.readFileSync(file,'utf8'),'test-only');
});
test('completion rejects player-ended, summary guesses, partial records, guest and wrong account',()=>{
 assert.equal(officialDone({completed:true,pct:100,source:'video-ended'}),false);
 assert.equal(officialDone({completed:true,pct:100,source:'summary-100'}),false);
 assert.equal(officialDone({completed:true,pct:99,source:'graphql-video'}),false);
 assert.equal(officialDone({completed:true,pct:100,source:'graphql-video'}),true);
 assert.equal(identityMatches({username:'a'},{isLoggedIn:true,kaid:'kaid_1',username:'b'}),false);
 assert.equal(identityMatches({username:'a'},{isLoggedIn:true,kaid:'kaid_2',username:'a'},'kaid_1'),false);
 assert.equal(identityMatches({username:'a'},{isLoggedIn:true,kaid:'kaid_1',username:'a'}),true);
});
test('Time pauses for KAV verification instead of automatically completing',async t=>{
 const s=await fixture(t);const o=s.createOrder({username:'time_user',password:'p',services:[{id:'Time',minutes:1}]},encrypt);s.enqueue(o.id);const j=s.all('jobs')[0];
 s.transaction(()=>s.put('jobs',{...j,status:'running'}));let paused=false;
 const runtime={store:s,status:async()=>({live:{account:{isLoggedIn:true,kaid:'kaid_time',username:'time_user'},state:{isRunning:true}}}),command:async(_,{action})=>{if(action==='pause')paused=true;},setJob:(id,patch)=>s.transaction(()=>s.put('jobs',{...s.get('jobs',id),...patch}))};
 const session={cdp:{send:async()=>{}},account:{username:'time_user'},kaid:'kaid_time',activeMs:59999,lastTimePoll:Date.now()-1000};
 await Runner.prototype.poll.call(runtime,j.id,session);
 assert.equal(paused,true);assert.equal(s.get('jobs',j.id).status,'needs_attention');assert.ok(s.get('jobs',j.id).progress<100);assert.notEqual(s.get('orders',o.id).status,'completed');
});
test('catalog contains every video grade and supported exercise course',()=>{
 const c=readCatalog(path.resolve(__dirname,'../resources/extension'));
 for(const grade of [6,7,8,9,10,11,12]){const items=itemsFor({type:'video',grade},c);assert.ok(items.length>0);assert.ok(items.every(i=>i.url.startsWith('https://vi.khanacademy.org/')));assert.ok(new Set(items.map(i=>i.slug)).size===items.length);}
 for(const grade of [10,11,12])assert.ok(itemsFor({type:'exercise',grade},c).length>20);
 assert.ok(itemsFor({type:'video',grade:11,chapter:1},c).every(i=>i.chapter===1));
});
test('worker TLS pairing validates certificate and rejects other endpoints',async t=>{
 const identity=createIdentity();const server=https.createServer({key:identity.key,cert:identity.cert},(req,res)=>{if(req.headers.authorization!=='Bearer '+identity.token){res.writeHead(401);res.end('{"error":"unauthorized"}');return;}res.end('{"ok":true}');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(r=>server.close(r)));
 const pairing={...identity,url:'https://127.0.0.1:'+server.address().port};assert.equal((await requestWorker(pairing,'/status')).ok,true);
 await assert.rejects(requestWorker({...pairing,cert:createIdentity().cert},'/status'));
 await assert.rejects(requestWorker({...pairing,token:'invalid'},'/status'),/unauthorized/);
 assert.throws(()=>parsePairing(Buffer.from(JSON.stringify({version:1,cert:identity.cert,token:identity.token,url:'http://example.com'})).toString('base64url')));
 assert.equal(parsePairing(Buffer.from(JSON.stringify({version:1,cert:identity.cert,token:identity.token,url:'https://127.0.0.1:47831'})).toString('base64url')).version,1);
});
