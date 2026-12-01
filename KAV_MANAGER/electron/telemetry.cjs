const crypto=require('node:crypto');
const {now}=require('./store.cjs');
function clean(value,max=2000){return String(value??'').replace(/\b(password|passwd|pass|token|authorization|cookie|geminiApiKey|api[_ -]?key)\s*[:=]\s*(?:"[^"]*"|'[^']*'|\S+)/gi,'$1=[ẩn]').replace(/Bearer\s+[\w.\-]+/gi,'Bearer [ẩn]').slice(0,max);}
function safeObject(value,depth=0){
 if(depth>5)return '[giới hạn]';if(value==null||typeof value==='boolean'||typeof value==='number')return value;
 if(typeof value==='string')return clean(value,6000);
 if(Array.isArray(value))return value.slice(0,60).map(v=>safeObject(v,depth+1));
 if(typeof value==='object')return Object.fromEntries(Object.entries(value).slice(0,60).filter(([k])=>!/password|passwd|token|cookie|apikey|savedKavAccounts|kavAccountPass/i.test(k)).map(([k,v])=>[k,safeObject(v,depth+1)]));
 return null;
}
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0,32);
function timestamp(value){const n=Number(value);if(Number.isFinite(n)&&n>0&&n<8.64e15)return new Date(n).toISOString();const match=/^(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(String(value));if(match){const d=new Date();d.setHours(+match[1],+match[2],+match[3],+match[4]);if(d.getTime()>Date.now()+120000)d.setDate(d.getDate()-1);return d.toISOString();}return now();}
function ingest(store,job,live){
 if(!live)return;const entries=[];
 for(const log of (Array.isArray(live.logs)?live.logs:[]).slice(-100)){
  const message=clean(log.msg);if(!message)continue;
  const id=hash([job.id,log.ts,log.tag,message]);
  const row={id,orderId:job.orderId,jobId:job.id,at:store.get('logs',id)?.at||timestamp(log.ts),source:'tool',level:/err|fail|lỗi/i.test(log.tag||'')?'error':'info',tag:clean(log.tag,80),message};
  entries.push(['logs',row]);
 }
 for(const note of (Array.isArray(live.failedNotes)?live.failedNotes:[]).slice(0,150)){
  let payload=safeObject(note);const serialized=JSON.stringify(payload);if(serialized.length>32000)payload={id:note.id,summary:serialized.slice(0,30000),truncated:true};const id=hash([job.accountId,note.id||note.noteId||payload]);
  const previous=store.get('notes',id);
  entries.push(['notes',{...previous,id,orderId:previous?.orderId||job.orderId,jobId:previous?.jobId||job.id,accountId:job.accountId,at:previous?.at||now(),payload,reviewed:previous?.reviewed||false}]);
 }
 const changed=entries.filter(([kind,row])=>{const previous=store.get(kind,row.id);if(!previous)return true;const strip=v=>{const {_seq,...rest}=v;return rest;};return JSON.stringify(strip(previous))!==JSON.stringify(strip(row));});
 if(!changed.length)return;
 store.transaction(()=>{for(const [kind,row]of changed)store.telemetry(kind,row);for(const kind of ['logs','notes']){const rows=store.all(kind).sort((a,b)=>(a._seq||0)-(b._seq||0));for(const row of rows.slice(0,Math.max(0,rows.length-(kind==='logs'?4000:1500))))store.remove(kind,row.id);}});
}
module.exports={clean,safeObject,ingest};
