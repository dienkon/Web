const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const initSqlJs = require('sql.js');
const {toolConfig}=require('./tool-config.cjs');

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const money = (v) => { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 1e12) throw new Error('Số tiền không hợp lệ'); return Math.round(n); };
const text = (v, max = 500) => String(v ?? '').trim().slice(0, max);
const defaults = () => [
  ...[6,7,8,9,10,11,12].map(grade => ({ id: `FVD${grade}`, name: `Full video lớp ${grade}`, type: 'video', grade, price: [6,8,9].includes(grade) ? 29000 : [7,10].includes(grade) ? 39000 : grade === 11 ? 49000 : 19000, minutes: 0, chapter: 0 })),
  ...[10,11,12].map(grade => ({ id: `F${grade}`, name: `Full bài tập lớp ${grade}`, type: 'exercise', grade, price: grade === 12 ? 15000 : 20000, minutes: 0, chapter: 0 })),
  { id: 'Time', name: 'Thời gian KAV', type: 'time', grade: 12, price: 2000, minutes: 15, chapter: 0 },
  { id: 'Khac', name: 'Dịch vụ tùy chỉnh / thủ công', type: 'manual', grade: 12, price: 0, minutes: 0, chapter: 0 }
];

class Store {
  static async open(file, wasmPath) {
    const SQL = await initSqlJs({ locateFile: f => wasmPath || require.resolve(`sql.js/dist/${f}`) });
    return new Store(file, SQL);
  }
  constructor(file, SQL) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.file = path.join(fs.realpathSync.native(path.dirname(file)),path.basename(file));
    this.db = fs.existsSync(this.file) ? new SQL.Database(fs.readFileSync(this.file)) : new SQL.Database();
    this.db.run('CREATE TABLE IF NOT EXISTS docs (kind TEXT NOT NULL,id TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(kind,id)); CREATE TABLE IF NOT EXISTS secrets (id TEXT PRIMARY KEY,value TEXT NOT NULL);');
    if (!this.get('settings', 'main')) {
      this.put('settings', { id: 'main', execution: 'rdp', concurrency: 1, ramProfile:'light', minFreeRamMB:512, settingsVersion:2, rdpHost: '127.0.0.2', workerUrl: 'https://127.0.0.1:47831', excelPath: 'C:\\Users\\Duong Thanh Dien\\OneDrive\\Excel\\Kinh Doanh.xlsx', referralRate: 14, teamRate: 50, autoSync: false });
      for (const s of defaults()) this.put('services', s);
    }
    const settings=this.settings();
    if(!settings.settingsVersion)this.put('settings',{...settings,ramProfile:'light',minFreeRamMB:512,concurrency:1,settingsVersion:2});
    this.flush();
  }
  all(kind) { const s = this.db.prepare('SELECT body FROM docs WHERE kind=? ORDER BY rowid'); s.bind([kind]); const rows=[]; while(s.step()) rows.push(JSON.parse(s.getAsObject().body)); s.free(); return rows; }
  get(kind, id) { return this.all(kind).find(r => r.id === id) || null; }
  put(kind, doc) { this.db.run('INSERT OR REPLACE INTO docs VALUES(?,?,?)', [kind, doc.id, JSON.stringify(doc)]); return doc; }
  remove(kind, id) { this.db.run('DELETE FROM docs WHERE kind=? AND id=?', [kind,id]); }
  transaction(fn) { this.db.run('BEGIN'); let committed=false; try { const out=fn(); this.db.run('COMMIT'); committed=true; this.flush(); return out; } catch(e) { if(!committed)this.db.run('ROLLBACK'); throw e; } }
  flush() {
    const temp=this.file+'.tmp'; const fd=fs.openSync(temp,'w');
    try { fs.writeFileSync(fd,Buffer.from(this.db.export())); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    try { fs.renameSync(temp,this.file); }
    catch(error) {
      if(error.code!=='EXDEV')throw error;
      // Desktop Bridge can redirect a newly created file while leaving its
      // existing parent path unchanged. Keep the atomic rename on that volume.
      const realTemp=fs.realpathSync.native(temp);
      const destination=path.join(path.dirname(realTemp),path.basename(this.file));
      fs.renameSync(realTemp,destination);this.file=destination;
    }
  }
  secret(id, value) { if(value !== undefined) { this.db.run('INSERT OR REPLACE INTO secrets VALUES(?,?)',[id,value]); return; } const s=this.db.prepare('SELECT value FROM secrets WHERE id=?'); s.bind([id]); const out=s.step()?s.getAsObject().value:null; s.free(); return out; }
  event(message, orderId = '') { this.put('events',{id:uid(),at:now(),message:text(message,700),orderId}); const rows=this.all('events'); if(rows.length>1200) for(const e of rows.slice(0,rows.length-1200))this.remove('events',e.id); }
  telemetry(kind,row){const seq=(this.get('telemetry','main')?.seq||0)+1;this.put(kind,{...row,_seq:seq});this.put('telemetry',{id:'main',seq});}
  settings() { return this.get('settings','main'); }
  updateSettings(input) {
    const allowed=['execution','concurrency','ramProfile','minFreeRamMB','rdpHost','workerUrl','excelPath','referralRate','teamRate','autoSync','toolDefaults'];
    const next={...this.settings()}; for(const k of allowed)if(input[k]!==undefined)next[k]=input[k];
    if(!['rdp','local'].includes(next.execution))throw new Error('Chế độ chạy không hợp lệ');
    next.concurrency=Math.max(1,Math.min(10,Math.floor(Number(next.concurrency)||2)));
    if(!['light','balanced'].includes(next.ramProfile))throw new Error('Cấu hình RAM không hợp lệ');
    next.minFreeRamMB=Math.max(256,Math.min(4096,Math.floor(Number(next.minFreeRamMB)||512)));
    for(const k of ['referralRate','teamRate']) { next[k]=Number(next[k]); if(!Number.isFinite(next[k])||next[k]<0||next[k]>100)throw new Error('Tỷ lệ phải từ 0 đến 100'); }
    next.toolDefaults=toolConfig(next.toolDefaults);
    if(!/^[a-zA-Z0-9.:[\]-]+$/.test(next.rdpHost))throw new Error('Địa chỉ RDP không hợp lệ');
    return this.transaction(()=>this.put('settings',next));
  }
  snapshot() {
    return Object.fromEntries(['customers','accounts','services','orders','jobs','payments','payouts','expenses','events','conflicts','workers'].map(k=>[k,this.all(k)]).concat([['settings',this.settings()],['sync',this.get('sync','state')||{id:'state',status:'Chưa đồng bộ'}]]));
  }
  createOrder(input, encrypt) {
    const username=text(input.username,150);
    if(!username)throw new Error('Nhập tài khoản KAV');
    let account=this.all('accounts').find(a=>a.username.toLowerCase()===username.toLowerCase());
    if(!account&&!input.password)throw new Error('Nhập mật khẩu cho tài khoản mới');
    const picks=(input.services||[]).map(x=>typeof x==='string'?{id:x}:x);
    if(!picks.length)throw new Error('Chọn ít nhất một dịch vụ');
    if(new Set(picks.map(x=>x.id)).size!==picks.length)throw new Error('Dịch vụ bị trùng');
    const lines=picks.map(p=>{
      const s=this.get('services',p.id);if(!s)throw new Error('Dịch vụ không tồn tại');
      const minutes=s.type==='time'?Number(p.minutes||s.minutes):0;
      if(s.type==='time'&&(!Number.isFinite(minutes)||minutes<=0||minutes>10080))throw new Error('Số phút không hợp lệ');
      return {...s,minutes,amount:money(s.type==='time'?s.price*minutes/s.minutes:s.price)};
    }).sort((a,b)=>['video','exercise','time','manual'].indexOf(a.type)-['video','exercise','time','manual'].indexOf(b.type));
    const total=money(input.customPrice!==''&&input.customPrice!=null?input.customPrice:lines.reduce((s,l)=>s+l.amount,0));
    const paid=money(input.paid||0);if(paid>total)throw new Error('Tiền đã thu vượt giá trị đơn');
    return this.transaction(()=>{
      let customer=account?this.get('customers',account.customerId):null;
      if(!customer){customer={id:uid(),code:`KH-${Date.now().toString(36).toUpperCase()}`,name:text(input.name||username,150),contact:text(input.contact,200),createdAt:now()};this.put('customers',customer);}
      if(!account){account={id:uid(),customerId:customer.id,username,createdAt:now()};this.put('accounts',account);}
      if(input.password)this.secret(account.id,encrypt(String(input.password)));
      const settings=this.settings();
      const order={id:uid(),code:`KAV-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,customerId:customer.id,accountId:account.id,lines,total,referrer:text(input.referrer,150),team:text(input.team,150),referralRate:settings.referralRate,teamRate:settings.teamRate,note:text(input.note,1000),toolConfig:toolConfig(input.toolConfig,settings.toolDefaults),requirements:[],revision:1,createdAt:now(),status:'new',completedAt:null};
      this.put('orders',order);
      if(paid)this.put('payments',{id:uid(),orderId:order.id,amount:paid,at:now(),note:'Thu khi tạo đơn'});
      this.event('Tạo đơn '+order.code,order.id);return order;
    });
  }
  saveService(input) {
    const id=text(input.id,40); if(!/^[\p{L}\p{N}_-]+$/u.test(id))throw new Error('Mã dịch vụ chỉ chứa chữ, số, _ và -');
    if(!['video','exercise','time','manual'].includes(input.type))throw new Error('Loại dịch vụ không hợp lệ');
    const grade=Number(input.grade);if(!Number.isInteger(grade)||grade<6||grade>12||(input.type==='exercise'&&grade<10))throw new Error('Video hỗ trợ lớp 6–12, bài tập lớp 10–12');
    const minutes=Number(input.minutes||15);if(input.type==='time'&&(!Number.isFinite(minutes)||minutes<=0))throw new Error('Số phút phải lớn hơn 0');
    return this.transaction(()=>this.put('services',{id,name:text(input.name,150)||id,type:input.type,grade,price:money(input.price),minutes:input.type==='time'?minutes:0,chapter:Math.max(0,Math.floor(Number(input.chapter)||0))}));
  }
  paid(orderId) { return this.all('payments').filter(p=>p.orderId===orderId).reduce((s,p)=>s+p.amount,0); }
  payment(orderId, amount, note) {
    const order=this.get('orders',orderId);if(!order)throw new Error('Không có đơn');
    const value=money(amount);if(!value)throw new Error('Số tiền phải lớn hơn 0');if(this.paid(orderId)+value>order.total)throw new Error('Thu vượt giá trị đơn');
    return this.transaction(()=>{this.put('payments',{id:uid(),orderId,amount:value,note:text(note),at:now()});this.event('Ghi nhận thanh toán',orderId);});
  }
  payout(orderId, type, amount) {
    const o=this.get('orders',orderId);if(!o||!['team','referral'].includes(type))throw new Error('Khoản chi không hợp lệ');
    const due=Math.round(o.total*(type==='team'?(o.team?o.teamRate:0):(o.referrer?o.referralRate:0))/100);
    const paid=this.all('payouts').filter(p=>p.orderId===orderId&&p.type===type).reduce((s,p)=>s+p.amount,0);const value=money(amount);
    if(!value||value+paid>due)throw new Error('Khoản chi vượt số còn phải trả');
    return this.transaction(()=>this.put('payouts',{id:uid(),orderId,type,amount:value,at:now()}));
  }
  enqueue(orderId) {
    const o=this.get('orders',orderId);if(!o)throw new Error('Đơn không tồn tại');
    if(o.deletedAt)throw new Error('Đơn đã xóa');
    if(o.status==='completed')throw new Error('Đơn đã hoàn tất');
    if(!o.accountId)throw new Error('Đơn nhập từ Excel chưa có tài khoản. Gắn tài khoản trước khi chạy.');
    return this.transaction(()=>{
      const jobs=this.all('jobs').filter(j=>j.orderId===orderId);
      o.lines.forEach((service,lineIndex)=>{
        const matching=jobs.filter(j=>j.lineIndex===lineIndex);if(matching.some(j=>j.status==='completed'))return;
        const previous=matching.sort((a,b)=>(a.createdAt||'').localeCompare(b.createdAt||'')).at(-1);
        if(previous){if(['paused','stopped','cancelled','needs_attention'].includes(previous.status))this.put('jobs',{...previous,status:'queued',attempts:0,retryAt:null,message:'Tiếp tục từ checkpoint đã lưu',updatedAt:now()});}
        else this.put('jobs',{id:uid(),orderId,accountId:o.accountId,service,lineIndex,status:'queued',progress:0,createdAt:now(),message:'Đang chờ',checkpoint:{},attempts:0});
      });
      this.put('orders',{...o,status:jobs.some(j=>['starting','running','verifying'].includes(j.status))?'running':'queued'});this.event('Đưa vào hàng đợi / tiếp tục từ checkpoint',orderId);
    });
  }
  editOrder(orderId,input){
    const o=this.get('orders',orderId);if(!o||o.deletedAt)throw new Error('Đơn không tồn tại');
    const config=toolConfig(input.toolConfig||{},o.toolConfig||this.settings().toolDefaults);
    const requirement=text(input.requirement,4000);
    if((input.serviceIds||[]).length&&o.status==='completed')throw new Error('Tạo đơn mới để bổ sung dịch vụ sau khi hoàn tất');
    const ids=input.serviceIds||[];if(!Array.isArray(ids)||ids.length>20||new Set(ids).size!==ids.length)throw new Error('Danh sách dịch vụ không hợp lệ');
    const extra=ids.map(id=>{const s=this.get('services',id);if(!s)throw new Error('Dịch vụ không tồn tại');return {...s,amount:money(s.price)};});
    const extraPrice=input.extraPrice==null||input.extraPrice===''?extra.reduce((sum,l)=>sum+l.amount,0):money(input.extraPrice);
    if(!extra.length&&extraPrice)throw new Error('Chọn dịch vụ trước khi thêm phí');
    return this.transaction(()=>{
      const entry=requirement?{id:uid(),at:now(),text:requirement}:null;
      const next={...o,toolConfig:config,lines:[...o.lines,...extra],total:money(o.total+extraPrice),requirements:[...(o.requirements||[]),...(entry?[entry]:[])].slice(-200),revision:(o.revision||0)+1,updatedAt:now()};
      this.put('orders',next);this.event('Cập nhật yêu cầu / cấu hình'+(extra.length?' và thêm '+extra.length+' dịch vụ':''),orderId);return next;
    });
  }
  deleteOrder(orderId){
    const o=this.get('orders',orderId);if(!o)throw new Error('Không có đơn');
    return this.transaction(()=>{this.put('orders',{...o,status:'deleted',deletedAt:o.deletedAt||now(),revision:(o.revision||0)+1});for(const j of this.all('jobs').filter(j=>j.orderId===orderId&&j.status!=='completed'))this.put('jobs',{...j,status:'stopped',message:'Đơn đã xóa'});this.event('Xóa đơn khỏi danh sách; giữ sổ thu chi và lịch sử',orderId);});
  }
  orderDetail(orderId){return {logs:this.all('logs').filter(x=>x.orderId===orderId).sort((a,b)=>a.at.localeCompare(b.at)).slice(-500),notes:this.all('notes').filter(x=>x.orderId===orderId),events:this.all('events').filter(x=>x.orderId===orderId)};}
  bindAccount(orderId, input, encrypt) {
    const o=this.get('orders',orderId);if(!o)throw new Error('Không có đơn');
    const username=text(input.username,150);if(!username||!input.password)throw new Error('Nhập tài khoản và mật khẩu');
    return this.transaction(()=>{let a=this.all('accounts').find(a=>a.username.toLowerCase()===username.toLowerCase());if(a&&a.customerId!==o.customerId)throw new Error('Tài khoản đã thuộc một khách khác');if(!a){a={id:uid(),username,customerId:o.customerId,createdAt:now()};this.put('accounts',a);}this.secret(a.id,encrypt(input.password));this.put('orders',{...o,accountId:a.id});});
  }
  close() {this.flush();this.db.close();}
}
module.exports={Store,uid,now,money,defaults};
