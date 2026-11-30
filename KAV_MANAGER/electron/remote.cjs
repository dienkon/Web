const https=require('node:https');
const crypto=require('node:crypto');
const forge=require('node-forge');
const {now}=require('./store.cjs');

function createIdentity() {
  const keys=forge.pki.rsa.generateKeyPair(2048);const cert=forge.pki.createCertificate();cert.publicKey=keys.publicKey;
  cert.serialNumber='01'+crypto.randomBytes(15).toString('hex');cert.validity.notBefore=new Date(Date.now()-86400000);cert.validity.notAfter=new Date(Date.now()+5*365*86400000);
  const attrs=[{name:'commonName',value:'KAV Manager Local RDP Worker'}];cert.setSubject(attrs);cert.setIssuer(attrs);
  cert.setExtensions([{name:'basicConstraints',cA:true},{name:'keyUsage',keyCertSign:true,digitalSignature:true,keyEncipherment:true},{name:'extKeyUsage',serverAuth:true},{name:'subjectAltName',altNames:[{type:7,ip:'127.0.0.1'},{type:2,value:'localhost'}]}]);cert.sign(keys.privateKey,forge.md.sha256.create());
  return {key:forge.pki.privateKeyToPem(keys.privateKey),cert:forge.pki.certificateToPem(cert),token:crypto.randomBytes(32).toString('base64url')};
}
function parsePairing(code) {
  let p;try{p=JSON.parse(Buffer.from(String(code).trim(),'base64url').toString('utf8'));}catch(_){throw new Error('Mã ghép nối không hợp lệ');}
  if(p.version!==1||!p.cert?.includes('BEGIN CERTIFICATE')||!/^[\w-]{40,100}$/.test(p.token||''))throw new Error('Mã ghép nối không hợp lệ');
  const url=new URL(p.url);if(url.protocol!=='https:'||!['127.0.0.1','localhost'].includes(url.hostname)||url.port!=='47831')throw new Error('Bản này chỉ ghép worker RDP trên cùng máy');
  return p;
}
function requestWorker(pairing,route,body) {
  return new Promise((resolve,reject)=>{
    const data=body===undefined?null:Buffer.from(JSON.stringify(body));
    const request=https.request(new URL(route,pairing.url),{method:data?'POST':'GET',ca:pairing.cert,rejectUnauthorized:true,agent:false,headers:{Authorization:`Bearer ${pairing.token}`,...(data?{'Content-Type':'application/json','Content-Length':data.length}:{})},timeout:15000},response=>{
      let chunks=[];let size=0;response.on('data',chunk=>{size+=chunk.length;if(size>10e6){request.destroy(new Error('Worker trả quá nhiều dữ liệu'));return;}chunks.push(chunk);});
      response.on('end',()=>{try{const out=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(response.statusCode!==200)reject(new Error(out.error||'Worker từ chối yêu cầu'));else resolve(out);}catch(e){reject(e);}});
    });
    request.on('timeout',()=>request.destroy(new Error('Không kết nối được worker RDP. Mở worker trong phiên RDP trước.')));request.on('error',reject);if(data)request.write(data);request.end();
  });
}
class WorkerServer {
  constructor({store,runner,encrypt,decrypt,onChange}){Object.assign(this,{store,runner,encrypt,decrypt,onChange});}
  async start(){
    const stored=this.store.secret('worker-identity');this.identity=stored?JSON.parse(this.decrypt(stored)):createIdentity();
    if(!stored)this.store.transaction(()=>this.store.secret('worker-identity',this.encrypt(JSON.stringify(this.identity))));
    this.runner.external=true;
    this.server=https.createServer({key:this.identity.key,cert:this.identity.cert},async(req,res)=>{
      const reply=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
      const actual=Buffer.from(req.headers.authorization||'');const expected=Buffer.from('Bearer '+this.identity.token);
      if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected)){reply(401,{error:'Ghép nối không hợp lệ'});return;}
      try{
        if(req.method==='GET'&&req.url==='/status'){reply(200,{jobs:this.store.all('jobs'),orders:this.store.all('orders').map(o=>({id:o.id,status:o.status,completedAt:o.completedAt})),session:process.env.SESSIONNAME||'Windows',pid:process.pid});return;}
        if(req.method!=='POST')throw new Error('Không có lệnh này');
        let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>2e6)throw new Error('Yêu cầu quá lớn');}const body=JSON.parse(raw);
        if(req.url==='/dispatch'){
          const {order,account,customer,jobs,password}=body;
          if(!order?.id||!account?.id||!customer?.id||!Array.isArray(jobs)||jobs.length>50||typeof password!=='string')throw new Error('Dữ liệu tác vụ không hợp lệ');
          if(order.accountId!==account.id||account.customerId!==customer.id||order.customerId!==customer.id)throw new Error('Tài khoản không khớp đơn');
          if(jobs.some(j=>j.orderId!==order.id||j.accountId!==account.id||!['video','exercise','time','manual'].includes(j.service?.type)))throw new Error('Cấu hình tác vụ không khớp');
          this.store.transaction(()=>{
            const existingOrder=this.store.get('orders',order.id);const existingAccount=this.store.get('accounts',account.id);
            if(existingAccount?.kaid&&account.kaid&&existingAccount.kaid!==account.kaid)throw new Error('Định danh tài khoản không khớp worker');
            this.store.put('orders',existingOrder?{...order,status:existingOrder.status,completedAt:existingOrder.completedAt}:order);this.store.put('customers',customer);this.store.put('accounts',{...account,kaid:existingAccount?.kaid||account.kaid});this.store.secret(account.id,this.encrypt(password));
            for(const j of jobs)if(!this.store.get('jobs',j.id))this.store.put('jobs',{...j,status:j.status==='completed'?'completed':'queued',remote:true});
          });
          this.onChange?.();await this.runner.tick();reply(200,{ok:true});return;
        }
        if(req.url==='/action'){await this.runner.action(body.id,body.action,body.note);reply(200,{ok:true});return;}
        if(req.url==='/settings'){this.store.updateSettings({concurrency:body.concurrency});reply(200,{ok:true});return;}
        throw new Error('Không có lệnh này');
      }catch(e){reply(400,{error:String(e.message).slice(0,400)});}
    });
    this.server.requestTimeout=20000;this.server.headersTimeout=10000;
    await new Promise((resolve,reject)=>{this.server.once('error',reject);this.server.listen(47831,'127.0.0.1',resolve);});
  }
  pairing(){return Buffer.from(JSON.stringify({version:1,url:'https://127.0.0.1:47831',cert:this.identity.cert,token:this.identity.token})).toString('base64url');}
  async close(){if(this.server)await new Promise(r=>this.server.close(r));}
}
class RemoteCoordinator {
  constructor({store,encrypt,decrypt,onChange}) {Object.assign(this,{store,encrypt,decrypt,onChange});this.busy=false;this.health={connected:false,message:'Chưa ghép nối worker'};this.timer=setInterval(()=>this.tick().catch(()=>{}),5000);}
  pair(code){const p=parsePairing(code);this.store.transaction(()=>this.store.secret('pairing',this.encrypt(JSON.stringify(p))));return this.tick();}
  getPairing(){const p=this.store.secret('pairing');if(!p)throw new Error('Mở worker trong RDP rồi dán mã ghép nối vào Cài đặt');return JSON.parse(this.decrypt(p));}
  async tick(){
    if(this.busy||this.store.settings().execution!=='rdp')return;this.busy=true;
    try{
      const pairing=this.getPairing();const status=await requestWorker(pairing,'/status');this.health={connected:true,message:'Worker RDP đã kết nối',session:status.session};
      this.store.transaction(()=>{
        for(const remote of status.jobs){const local=this.store.get('jobs',remote.id);if(local?.dispatched)this.store.put('jobs',{...local,...remote,dispatched:true});}
        for(const remote of status.orders){const local=this.store.get('orders',remote.id);if(local&&this.store.all('jobs').some(j=>j.orderId===local.id&&j.dispatched))this.store.put('orders',{...local,status:remote.status,completedAt:remote.completedAt});}
      });
      const pending=this.store.all('jobs').filter(j=>j.status==='queued'&&!j.dispatched);
      const orders=[...new Set(pending.map(j=>j.orderId))];
      if(orders.length)await requestWorker(pairing,'/settings',{concurrency:this.store.settings().concurrency});
      for(const orderId of orders){
        const order=this.store.get('orders',orderId);const account=this.store.get('accounts',order.accountId);const customer=this.store.get('customers',order.customerId);
        const jobs=this.store.all('jobs').filter(j=>j.orderId===orderId);
        await requestWorker(pairing,'/dispatch',{order,account,customer,jobs,password:this.decrypt(this.store.secret(account.id))});
        this.store.transaction(()=>{for(const j of jobs)this.store.put('jobs',{...j,dispatched:true,message:'Đã gửi sang worker RDP'});this.store.put('orders',{...order,status:'running'});});
      }
      this.onChange?.();
    }catch(e){this.health={connected:false,message:e.code==='ECONNREFUSED'?'Worker RDP chưa mở. Bấm Mở RDP và chạy worker.':e.message};this.onChange?.();}finally{this.busy=false;}
  }
  async action(id,action,note){const pairing=this.getPairing();await requestWorker(pairing,'/action',{id,action,note});await this.tick();}
  close(){clearInterval(this.timer);}
}
module.exports={WorkerServer,RemoteCoordinator,parsePairing,requestWorker,createIdentity};
