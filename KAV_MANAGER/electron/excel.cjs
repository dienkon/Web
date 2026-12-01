const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {uid,now}=require('./store.cjs');
const equal=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
function mergeFields(base,app,sheet){
  const result={...app};const conflicts=[];
  for(const key of new Set([...Object.keys(app),...Object.keys(sheet)])){
    const av=app[key],ev=sheet[key],bv=base?.[key];
    if(equal(av,ev)){result[key]=av;continue;}
    if(base&&equal(av,bv)){result[key]=ev;continue;}
    if(base&&equal(ev,bv)){result[key]=av;continue;}
    conflicts.push({field:key,app:av,excel:ev,base:bv});
  }
  return {result,conflicts};
}
function runBridge(script,payload){return new Promise((resolve,reject)=>{
  const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script],{windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';
  const timeout=setTimeout(()=>{child.kill();reject(new Error('Excel phản hồi quá lâu. Đã hủy lượt đồng bộ.'));},120000);
  child.stdout.on('data',d=>{out+=d.toString('utf8');});child.stderr.on('data',d=>{err+=d.toString('utf8');});child.on('error',e=>{clearTimeout(timeout);reject(e);});
  child.on('close',code=>{clearTimeout(timeout);if(code!==0){reject(new Error(err.trim().slice(-500)||'Không đọc được Excel'));return;}try{const result=JSON.parse(out.replace(/^\uFEFF/,''));if(result.error)reject(new Error(result.error));else resolve(result);}catch(_){reject(new Error('Excel trả dữ liệu không hợp lệ'));}});
  child.stdin.end(JSON.stringify(payload));
});}
class ExcelSync{
  constructor({store,script,dataDir,onChange}){Object.assign(this,{store,script,dataDir,onChange});this.busy=false;this.previewData=null;this.timer=setInterval(()=>{if(this.store.settings().autoSync)this.sync().catch(()=>{});},30000);}
  status(message){this.store.transaction(()=>this.store.put('sync',{id:'state',status:message,at:now()}));this.onChange?.();}
  async read(){const file=this.store.settings().excelPath;if(!fs.existsSync(file))throw new Error('Không tìm thấy file Excel. Chọn lại đường dẫn trong Cài đặt.');return runBridge(this.script,{action:'read',file});}
  async preview(){const data=await this.read();this.previewData=data;return {rows:data.rows.length,services:data.services.length,hash:data.hash,sample:data.rows.slice(0,6).map(r=>({code:r.code,name:r.name,serviceCodes:r.serviceCodes,total:r.total})),warnings:data.rows.filter(r=>r.total==null||!r.name).map(r=>'Kiểm tra đơn '+r.code)};}
  orderView(o){const customer=this.store.get('customers',o.customerId);const payouts=this.store.all('payouts').filter(p=>p.orderId===o.id);return {
    id:o.id,code:o.code,customerId:o.customerId,customerCode:customer?.code||o.customerId,name:customer?.name||'',contact:customer?.contact||'',received:o.createdAt.slice(0,10),serviceCodes:o.lines.map(l=>l.id).join(';'),minutes:o.lines.filter(l=>l.type==='time').reduce((n,l)=>n+l.minutes,0),total:o.total,paid:this.store.paid(o.id),referrer:o.referrer||'',referralRate:o.referralRate||0,team:o.team||'',teamRate:o.teamRate||0,teamPaid:payouts.filter(p=>p.type==='team').reduce((n,p)=>n+p.amount,0),referralPaid:payouts.filter(p=>p.type==='referral').reduce((n,p)=>n+p.amount,0),completed:o.completedAt?.slice(0,10)||'',note:o.note||''
  };}
  signature(){return crypto.createHash('sha256').update(JSON.stringify({orders:this.store.all('orders').map(o=>this.orderView(o)).sort((a,b)=>a.id.localeCompare(b.id)),services:this.store.all('services').sort((a,b)=>a.id.localeCompare(b.id))})).digest('hex');}
  importRow(r){
    const id=r.id||uid();const existing=this.store.get('orders',id);
    const customerId=existing?.customerId||r.customerId||uid();
    const services=r.serviceCodes.split(';').map(c=>c.trim()).filter(Boolean);
    const lines=services.map(code=>{const service=this.store.get('services',code)||{id:code,name:code,type:'manual',price:0,grade:12};return {...service,minutes:service.type==='time'?Number(r.minutes||service.minutes||15):0,amount:service.price};});
    if(!Number.isFinite(r.total)||r.total<0||r.paid<0||r.paid>r.total)throw new Error('Tiền không hợp lệ ở đơn '+r.code);
    const active=this.store.all('jobs').some(j=>j.orderId===id&&!['completed','cancelled','stopped'].includes(j.status));
    const sameServices=existing&&existing.lines.map(l=>l.id).join(';')===r.serviceCodes&&existing.lines.filter(l=>l.type==='time').reduce((n,l)=>n+l.minutes,0)===r.minutes;
    if(active&&existing&&!sameServices)throw new Error('Đơn đang có tác vụ: dừng tác vụ trước khi đổi dịch vụ '+r.code);
    this.store.put('customers',{...(this.store.get('customers',customerId)||{}),id:customerId,code:r.customerCode||customerId,name:r.name,contact:r.contact,createdAt:existing?.createdAt||r.received||now()});
    const order={...existing,id,code:r.code,customerId,accountId:existing?.accountId||null,lines:sameServices?existing.lines:lines,total:r.total,referrer:r.referrer,referralRate:r.referralRate,team:r.team,teamRate:r.teamRate,note:r.note,createdAt:r.received||now(),status:existing?.deletedAt?'deleted':active?existing.status:r.completed?'completed':existing?.status==='completed'?'new':existing?.status||'new',completedAt:r.completed||null,imported:existing?.imported??true};
    this.store.put('orders',order);
    const delta=r.paid-this.store.paid(id);if(delta)this.store.put('payments',{id:uid(),orderId:id,amount:delta,at:now(),note:'Điều chỉnh từ Excel'});
    for(const type of ['team','referral']){const current=this.store.all('payouts').filter(p=>p.orderId===id&&p.type===type).reduce((s,p)=>s+p.amount,0);const target=r[type+'Paid'];if(target!==current)this.store.put('payouts',{id:uid(),orderId:id,type,amount:target-current,at:now(),note:'Điều chỉnh từ Excel'});}
    return order;
  }
  async sync(){
    if(this.busy)return;this.busy=true;
    try{
      const previous=this.store.get('syncMeta','last');const file=this.store.settings().excelPath;
      if(previous&&previous.file===file&&fs.existsSync(file)&&!this.store.all('conflicts').some(c=>!c.resolved)){
        const hash=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
        if(hash===previous.fileHash&&this.signature()===previous.appHash)return {ok:true,unchanged:true};
      }
      this.status('Đang kiểm tra Excel…');const sheet=await this.read();
      if(this.store.all('conflicts').some(c=>!c.resolved)){this.status('Có xung đột cần xử lý');return;}
      const prepared=[];const conflicts=[];const seen=new Set();
      const customerIds=new Map(this.store.all('customers').filter(c=>c.code).map(c=>[c.code,c.id]));
      for(const row of sheet.rows){
        let local=row.id?this.store.get('orders',row.id):this.store.all('orders').find(o=>o.code===row.code);
        if(local){if(seen.has(local.id))throw new Error('Mã đơn bị trùng trong Excel: '+row.code);seen.add(local.id);row.id=local.id;row.customerId=local.customerId;
          const base=this.store.get('syncBase',local.id)?.value;const merged=mergeFields(base,this.orderView(local),row);
          if(merged.conflicts.length)conflicts.push({id:uid(),orderId:local.id,code:local.code,app:this.orderView(local),excel:row,fields:merged.conflicts,resolved:false});else prepared.push(merged.result);
        }else{row.id=row.id||uid();row.customerId=row.customerId||customerIds.get(row.customerCode)||uid();if(row.customerCode)customerIds.set(row.customerCode,row.customerId);seen.add(row.id);prepared.push(row);}
      }
      for(const local of this.store.all('orders'))if(!seen.has(local.id)){
        if(this.store.get('syncBase',local.id))conflicts.push({id:uid(),orderId:local.id,code:local.code,app:this.orderView(local),excel:null,fields:[{field:'Dòng bị xóa khỏi Excel'}],resolved:false});
        else prepared.push(this.orderView(local));
      }
      if(conflicts.length){this.store.transaction(()=>{for(const c of conflicts)this.store.put('conflicts',c);});this.status(`Có ${conflicts.length} đơn xung đột`);return;}
      const settings=this.store.settings();
      // Price edits use the same three-way comparison as orders.
      const serviceChanges=[];const serviceMap=new Map(this.store.all('services').map(s=>[s.id,s]));
      for(const s of sheet.services){const local=serviceMap.get(s.id);if(!local)continue;const base=this.store.get('priceBase',s.id)?.price;
        if(base===undefined||local.price===base)serviceChanges.push({...local,price:s.price});else if(s.price!==base&&s.price!==local.price)throw new Error('Giá dịch vụ '+s.id+' đổi ở cả app và Excel. Chốt cùng một giá trước khi đồng bộ.');
      }
      for(const s of serviceChanges)serviceMap.set(s.id,s);
      const journal={id:'pending',at:now(),file:settings.excelPath,hash:sheet.hash,rows:prepared,services:[...serviceMap.values()]};
      this.store.transaction(()=>this.store.put('syncJournal',journal));
      const output=await runBridge(this.script,{action:'write',file:settings.excelPath,expectedHash:sheet.hash,rows:prepared,services:[...serviceMap.values()],backupDir:path.join(this.dataDir,'excel-backups')});
      this.store.transaction(()=>{for(const s of serviceChanges)this.store.put('services',s);for(const row of prepared){const o=this.importRow(row);this.store.put('syncBase',{id:o.id,value:this.orderView(o)});}for(const s of serviceMap.values())this.store.put('priceBase',{id:s.id,price:s.price});this.store.remove('syncJournal','pending');this.store.put('syncMeta',{id:'last',file:settings.excelPath,fileHash:output.hash,appHash:this.signature()});});
      this.status(`Đã đồng bộ ${prepared.length} đơn · ${new Date().toLocaleTimeString('vi-VN')}`);return output;
    }catch(e){this.status(e.message);throw e;}finally{this.busy=false;}
  }
  async resolve(id,side){
    const c=this.store.get('conflicts',id);if(!c||c.resolved)throw new Error('Xung đột không còn tồn tại');
    this.store.transaction(()=>{
      if(side==='excel'&&c.excel){this.importRow(c.excel);this.store.put('syncBase',{id:c.orderId,value:c.excel});}
      else if(side==='app'){if(c.excel)this.store.put('syncBase',{id:c.orderId,value:c.excel});else this.store.remove('syncBase',c.orderId);}
      else throw new Error('Dòng bị xóa: chọn giữ bản app để khôi phục');
      this.store.put('conflicts',{...c,resolved:true});
    });this.onChange?.();
  }
  close(){clearInterval(this.timer);}
}
module.exports={ExcelSync,mergeFields,runBridge};
