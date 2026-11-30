const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');const crypto=require('node:crypto');
const {Store}=require('../electron/store.cjs');const {ExcelSync,runBridge}=require('../electron/excel.cjs');
const root=path.resolve(__dirname,'..');const dir=path.join(root,'artifacts','excel-'+Date.now());fs.mkdirSync(dir,{recursive:true});
const source='C:/Users/Duong Thanh Dien/OneDrive/Excel/Kinh Doanh.xlsx';const file=path.join(dir,'Kinh-Doanh-TEST-COPY.xlsx');const script=path.join(root,'scripts/excel-bridge.ps1');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
let store,sync;
(async()=>{
 const originalHash=hash(source);fs.copyFileSync(source,file);store=await Store.open(path.join(dir,'test.sqlite'));store.updateSettings({excelPath:file});sync=new ExcelSync({store,script,dataDir:dir});
 const before=await runBridge(script,{action:'read',file});assert.ok(before.rows.length>0);const total=before.rows.reduce((s,r)=>s+r.total,0),paid=before.rows.reduce((s,r)=>s+r.paid,0);const codes=before.rows.map(r=>r.code);const customerCodes=before.rows.map(r=>r.customerCode);
 await sync.sync();assert.equal(store.all('orders').length,before.rows.length);assert.equal(store.all('conflicts').filter(c=>!c.resolved).length,0);
 const after=await runBridge(script,{action:'read',file});assert.equal(after.rows.reduce((s,r)=>s+r.total,0),total);assert.equal(after.rows.reduce((s,r)=>s+r.paid,0),paid);assert.deepEqual(after.rows.map(r=>r.code),codes);assert.deepEqual(after.rows.map(r=>r.customerCode),customerCodes);assert.ok(after.rows.every(r=>r.id&&r.customerId));
 await sync.sync();assert.equal(store.all('conflicts').filter(c=>!c.resolved).length,0);assert.equal(store.all('orders').length,before.rows.length);assert.equal(hash(source),originalHash);
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({passed:true,rows:before.rows.length,totalsPreserved:true,customerCodesPreserved:true,stableIds:true,secondSyncIdempotent:true,originalUnchanged:true},null,2));
 console.log(fs.readFileSync(path.join(dir,'report.json'),'utf8'));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{sync?.close();store?.close();});
