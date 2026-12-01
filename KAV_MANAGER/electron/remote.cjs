const https = require('node:https');
const tls = require('node:tls');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const forge = require('node-forge');
const { now } = require('./store.cjs');

function createIdentity() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate(); cert.publicKey = keys.publicKey;
  cert.serialNumber = '01' + crypto.randomBytes(15).toString('hex');
  cert.validity.notBefore = new Date(Date.now() - 86400000); cert.validity.notAfter = new Date(Date.now() + 5 * 365 * 86400000);
  const attrs = [{ name: 'commonName', value: 'KAV Manager Local RDP Worker' }]; cert.setSubject(attrs); cert.setIssuer(attrs);
  cert.setExtensions([{ name: 'basicConstraints', cA: true }, { name: 'keyUsage', keyCertSign: true, digitalSignature: true, keyEncipherment: true }, { name: 'extKeyUsage', serverAuth: true }, { name: 'subjectAltName', altNames: [{ type: 7, ip: '127.0.0.1' }, { type: 2, value: 'localhost' }] }]);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  return { key: forge.pki.privateKeyToPem(keys.privateKey), cert: forge.pki.certificateToPem(cert), token: crypto.randomBytes(32).toString('base64url') };
}
function validateEndpoint(url) {
  const parsed = new URL(url); const port = Number(parsed.port);
  if (parsed.protocol !== 'https:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname) || !(port === 47831 || (port >= 47841 && port <= 47939)) || parsed.username || parsed.password) throw new Error('Worker phải nằm trên máy này');
  return parsed;
}
function parsePairing(code) {
  let pairing;
  try { pairing = JSON.parse(Buffer.from(String(code).trim(), 'base64url').toString('utf8')); } catch (_) { throw new Error('Mã ghép nối không hợp lệ'); }
  if (pairing.version !== 1 || !pairing.cert?.includes('BEGIN CERTIFICATE') || !/^[\w-]{40,100}$/.test(pairing.token || '')) throw new Error('Mã ghép nối không hợp lệ');
  validateEndpoint(pairing.url); new crypto.X509Certificate(pairing.cert); return pairing;
}
function requestWorker(pairing, route, body) {
  return new Promise((resolve, reject) => {
    // A private trust context also avoids inheriting the global proxy agent.
    // The TLS handshake verifies hostname and exact certificate before HTTP credentials.
    const certificate = new crypto.X509Certificate(pairing.cert);
    const agent = new https.Agent({ ca: pairing.cert, rejectUnauthorized: true, keepAlive: false,
      checkServerIdentity: (host, peer) => {
        const error = tls.checkServerIdentity(host, peer); if (error) return error;
        if (!peer.raw || !crypto.timingSafeEqual(crypto.createHash('sha256').update(peer.raw).digest(), crypto.createHash('sha256').update(certificate.raw).digest())) return new Error('Chứng chỉ worker không khớp mã ghép nối');
      }
    });
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const request = https.request(new URL(route, pairing.url), { method: data ? 'POST' : 'GET', agent,
      headers: { Authorization: `Bearer ${pairing.token}`, ...(data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {}) }, timeout: 15000
    }, response => {
      const chunks = []; let size = 0;
      response.on('data', chunk => { size += chunk.length; if (size > 10e6) { request.destroy(new Error('Worker trả quá nhiều dữ liệu')); return; } chunks.push(chunk); });
      response.on('error', reject);
      response.on('end', () => { agent.destroy(); try { const result = JSON.parse(Buffer.concat(chunks).toString('utf8')); if (response.statusCode !== 200) reject(new Error(result.error || 'Worker từ chối yêu cầu')); else resolve(result); } catch (error) { reject(error); } });
    });
    request.on('timeout', () => request.destroy(new Error('Worker chưa phản hồi. Kiểm tra phiên Windows đã đăng nhập.')));
    request.on('error', error => { agent.destroy(); reject(error); }); if (data) request.write(data); request.end();
  });
}
function friendlyConnectionError(error) {
  if (['DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'CERT_SIGNATURE_FAILURE', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'ERR_TLS_CERT_ALTNAME_INVALID'].includes(error.code)) return 'Chứng chỉ worker đã đổi hoặc chưa ghép đúng. Bấm Sửa kết nối để nhận lại chứng chỉ của phiên RDP.';
  if (error.code === 'ECONNREFUSED') return 'Đang chờ worker khởi động sau khi đăng nhập Windows trong RDP.';
  return error.message;
}
class WorkerServer {
  constructor({ store, runner, encrypt, decrypt, onChange, port = 47831, workerId = 'legacy', bootstrap = null, publishFile = null }) { Object.assign(this, { store, runner, encrypt, decrypt, onChange, port, workerId, bootstrap, publishFile }); }
  async start() {
    const stored = this.store.secret('worker-identity'); this.identity = stored ? JSON.parse(this.decrypt(stored)) : createIdentity();
    if (this.bootstrap?.token) this.identity.token = this.bootstrap.token;
    this.store.transaction(() => this.store.secret('worker-identity', this.encrypt(JSON.stringify(this.identity))));
    this.runner.external = true;
    this.server = https.createServer({ key: this.identity.key, cert: this.identity.cert }, async (request, response) => {
      const reply = (code, data) => { response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); response.end(JSON.stringify(data)); };
      const actual = Buffer.from(request.headers.authorization || ''), expected = Buffer.from('Bearer ' + this.identity.token);
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) { reply(401, { error: 'Ghép nối không hợp lệ' }); return; }
      try {
        if (request.method === 'GET' && request.url === '/status') { reply(200, { protocol:2, version:require('../package.json').version, jobs: this.store.all('jobs'), orders: this.store.all('orders').map(order => ({ id: order.id, status: order.status, completedAt: order.completedAt })), session: process.env.SESSIONNAME || 'Windows', username: os.userInfo().username, workerId: this.workerId, activeSessions: this.runner.sessions.size, pid: process.pid }); return; }
        if (request.method !== 'POST') throw new Error('Không có lệnh này');
        let raw = ''; for await (const chunk of request) { raw += chunk; if (Buffer.byteLength(raw) > 2e6) throw new Error('Yêu cầu quá lớn'); } const body = JSON.parse(raw);
        if (request.url === '/dispatch') {
          const { order, account, customer, jobs, password } = body;
          if (!order?.id || !account?.id || !customer?.id || !Array.isArray(jobs) || jobs.length > 50 || typeof password !== 'string') throw new Error('Dữ liệu tác vụ không hợp lệ');
          if (order.accountId !== account.id || account.customerId !== customer.id || order.customerId !== customer.id || jobs.some(job => job.orderId !== order.id || job.accountId !== account.id || !['video', 'exercise', 'time', 'manual'].includes(job.service?.type))) throw new Error('Tài khoản không khớp đơn');
          this.store.transaction(() => {
            const previous = this.store.get('orders', order.id), existingAccount = this.store.get('accounts', account.id);
            if (existingAccount?.kaid && account.kaid && existingAccount.kaid !== account.kaid) throw new Error('Định danh tài khoản không khớp worker');
            this.store.put('orders', previous ? { ...order, status: previous.status, completedAt: previous.completedAt } : order);
            this.store.put('customers', customer); this.store.put('accounts', { ...account, kaid: existingAccount?.kaid || account.kaid }); this.store.secret(account.id, this.encrypt(password));
            for (const job of jobs) if (!this.store.get('jobs', job.id)) this.store.put('jobs', { ...job, status: job.status === 'completed' ? 'completed' : 'queued', remote: true });
          });
          this.onChange?.(); this.runner.tick().catch(() => {}); reply(200, { ok: true }); return;
        }
        if (request.url === '/action') { await this.runner.action(body.id, body.action, body.note); reply(200, { ok: true }); return; }
        if (request.url === '/order/action') { if(body.action==='edit'){if(!Array.isArray(body.serviceDefinitions||[])||(body.serviceDefinitions||[]).length>20)throw new Error('Danh mục bổ sung không hợp lệ');for(const service of body.serviceDefinitions||[])this.store.saveService(service);}await this.runner.orderAction(body.id,body.action,body.input||{}); reply(200,{order:this.store.get('orders',body.id),jobs:this.store.all('jobs').filter(j=>j.orderId===body.id)});return; }
        if (request.url === '/detail') { reply(200,this.store.orderDetail(body.id));return; }
        if (request.url === '/telemetry') {
          const after=Math.max(0,Number(body.after)||0);const records=['logs','notes'].flatMap(kind=>this.store.all(kind).filter(row=>(row._seq||0)>after).map(row=>({kind,row}))).sort((a,b)=>a.row._seq-b.row._seq).slice(0,75);
          reply(200,{records,cursor:records.at(-1)?.row._seq||after});return;
        }
        if (request.url === '/settings') { this.store.updateSettings({ concurrency: body.concurrency, ramProfile: body.ramProfile, minFreeRamMB: body.minFreeRamMB }); reply(200, { ok: true }); return; }
        throw new Error('Không có lệnh này');
      } catch (error) { reply(400, { error: String(error.message).slice(0, 400) }); }
    });
    this.server.requestTimeout = 20000; this.server.headersTimeout = 10000;
    await new Promise((resolve, reject) => { this.server.once('error', reject); this.server.listen(this.port, '127.0.0.1', resolve); });
    if (this.publishFile) {
      const payload = { version: 1, workerId: this.workerId, url: `https://127.0.0.1:${this.port}`, cert: this.identity.cert, username: os.userInfo().username, pid: process.pid, at: now() };
      if (!this.bootstrap) payload.token = this.identity.token;
      fs.writeFileSync(this.publishFile, JSON.stringify(payload));
    }
  }
  pairing() { return Buffer.from(JSON.stringify({ version: 1, url: `https://127.0.0.1:${this.port}`, cert: this.identity.cert, token: this.identity.token })).toString('base64url'); }
  async close() { if (this.server) await new Promise(resolve => this.server.close(resolve)); }
}
class RemoteCoordinator {
  constructor({ store, encrypt, decrypt, onChange, onWake, legacyReadyFile }) {
    Object.assign(this, { store, encrypt, decrypt, onChange, onWake, legacyReadyFile });
    this.busy = false; this.health = { connected: false, message: 'Chưa có worker RDP. Tạo phiên KAV để tự khởi động.', workers: [] };
    this.commands=new Set();
    this.timer = setInterval(() => this.tick().catch(() => {}), 5000);
  }
  pair(code) { const pairing = parsePairing(code); this.store.transaction(() => this.store.secret('pairing', this.encrypt(JSON.stringify(pairing)))); return this.tick(); }
  getPairing() { const stored = this.store.secret('pairing'); if (!stored) throw new Error('Chưa ghép nối worker. Tạo phiên KAV hoặc ghép mã từ worker.'); return JSON.parse(this.decrypt(stored)); }
  discover() {
    const profiles = this.store.all('workers'), result = [];
    for (const worker of profiles) {
      let pairing = null;
      try {
        const ready = JSON.parse(fs.readFileSync(path.join(worker.directory, 'ready.json'), 'utf8').replace(/^\uFEFF/, ''));
        if (ready.workerId !== worker.id || new URL(ready.url).port !== String(worker.port)) throw new Error('Thông tin phiên không khớp');
        const token = this.decrypt(this.store.secret('worker-bootstrap:' + worker.id));
        pairing = parsePairing(Buffer.from(JSON.stringify({ ...ready, token })).toString('base64url'));
      } catch (_) { /* Initial login has not published a certificate yet. */ }
      result.push({ ...worker, pairing });
    }
    if (!profiles.length) {
      try { const ready = JSON.parse(fs.readFileSync(this.legacyReadyFile, 'utf8'));let pairing=parsePairing(Buffer.from(JSON.stringify(ready)).toString('base64url'));try{const explicit=this.getPairing();if(new URL(explicit.url).origin!==new URL(pairing.url).origin)pairing=explicit;}catch(_){}result.push({ id: 'legacy',pairing }); }
      catch (_) { try { result.push({ id: 'legacy', pairing: this.getPairing() }); } catch (_) {} }
    }
    return result;
  }
  async repair() {
    // Certificate discovery stays inside the provisioned ACL boundary. A legacy
    // worker must publish its own certificate; its vault cannot be decrypted by
    // the controller's separate Electron encryption context.
    await this.tick();
    if(!this.health.connected&&!this.store.all('workers').length&&!this.discover().length)
      this.health={connected:false,workers:[],message:'Mở lại worker bản 0.2 trong RDP, hoặc tạo phiên KAV mới để tự ghép chứng chỉ.'};
    return this.health;
  }
  async tick() {
    if (this.busy || this.store.settings().execution !== 'rdp') return;
    this.busy = true;
    try {
      const profiles = this.discover(), connected = [], health = [];
      for (const profile of profiles) {
        if (!profile.pairing) { health.push({ id: profile.id, connected: false, message: 'Chờ đăng nhập RDP và worker tự khởi động' }); continue; }
        try {
          const status = await requestWorker(profile.pairing, '/status'); connected.push({ ...profile, status });
          health.push({ id: profile.id, connected: true, message: 'Đã kết nối', username: status.username, session: status.session, activeSessions: status.activeSessions });
          this.store.transaction(() => {
            for (const remote of status.jobs) { const local = this.store.get('jobs', remote.id); if (local?.dispatched && !this.commands.has(local.orderId)&&!this.store.get('orders',local.orderId)?.deletedAt&&(local.workerId || 'legacy') === profile.id) this.store.put('jobs', { ...local, ...remote, dispatched: true, workerId: profile.id }); }
            for (const remote of status.orders) { const local = this.store.get('orders', remote.id); if (local && !local.deletedAt&&!this.commands.has(local.id)&&this.store.all('jobs').some(job => job.orderId === local.id && job.dispatched && (job.workerId || 'legacy') === profile.id)) this.store.put('orders', { ...local, status: remote.status, completedAt: remote.completedAt }); }
          });
          if(status.protocol===2){
            const cursorId=profile.id+':'+status.pid,after=this.store.get('workerTelemetry',cursorId)?.cursor||0;
            const telemetry=await requestWorker(profile.pairing,'/telemetry',{after});
            this.store.transaction(()=>{
              for(const {kind,row}of telemetry.records){if(!['logs','notes'].includes(kind))continue;const order=this.store.get('orders',row.orderId);if(!order||!this.store.all('jobs').some(j=>j.orderId===row.orderId&&j.dispatched&&(j.workerId||'legacy')===profile.id))continue;const previous=this.store.get(kind,row.id);this.store.put(kind,{...row,...(kind==='notes'?{reviewed:previous?.reviewed||false}:{})});}
              this.store.put('workerTelemetry',{id:cursorId,cursor:telemetry.cursor});
              for(const kind of ['logs','notes']){const rows=this.store.all(kind).sort((a,b)=>a.at.localeCompare(b.at));for(const row of rows.slice(0,Math.max(0,rows.length-(kind==='logs'?4000:1500))))this.store.remove(kind,row.id);}
            });
          }
        } catch (error) { health.push({ id: profile.id, connected: false, message: friendlyConnectionError(error) }); }
      }
      const pending = this.store.all('jobs').filter(job => job.status === 'queued' && !job.dispatched&&!this.commands.has(job.orderId)&&!this.store.get('orders',job.orderId)?.deletedAt);
      const activeAccounts = new Set(this.store.all('jobs').filter(job => job.dispatched && !['completed', 'cancelled','stopped'].includes(job.status)&&!this.store.get('orders',job.orderId)?.deletedAt).map(job => job.accountId));
      for (const orderId of new Set(pending.map(job => job.orderId))) {
        const order = this.store.get('orders', orderId);
        if (activeAccounts.size >= this.store.settings().concurrency && !activeAccounts.has(order.accountId)) break;
        const other = this.store.all('jobs').find(job => job.accountId === order.accountId && job.dispatched && !['completed', 'cancelled'].includes(job.status));
        const target = other ? connected.find(worker => worker.id === (other.workerId || 'legacy')) : connected.slice().sort((a, b) => (a.status.activeSessions || 0) - (b.status.activeSessions || 0))[0];
        if (!target) continue;
        const account = this.store.get('accounts', order.accountId), customer = this.store.get('customers', order.customerId), jobs = this.store.all('jobs').filter(job => job.orderId === orderId);
        await requestWorker(target.pairing, '/settings', { concurrency: this.store.settings().concurrency, ramProfile: this.store.settings().ramProfile, minFreeRamMB: this.store.settings().minFreeRamMB });
        await requestWorker(target.pairing, '/dispatch', { order, account, customer, jobs, password: this.decrypt(this.store.secret(account.id)) });
        this.store.transaction(() => { for (const job of jobs) this.store.put('jobs', { ...job, workerId: target.id, dispatched: true, message: `Đã gửi sang ${target.id === 'legacy' ? 'worker RDP' : target.id}` }); this.store.put('orders', { ...order, status: 'running' }); });
        activeAccounts.add(order.accountId); target.status.activeSessions = (target.status.activeSessions || 0) + 1;
      }
      if (pending.length && !connected.length && profiles.length) this.onWake?.(profiles[0].id);
      this.health = { connected: connected.length > 0, workers: health, message: connected.length ? `${connected.length} worker RDP đã kết nối` : health[0]?.message || 'Chưa có phiên KAV. Tạo phiên RDP để tự khởi động worker.' };
    } catch (error) { this.health = { connected: false, message: friendlyConnectionError(error), workers: [] }; }
    finally { this.busy = false; this.onChange?.(); }
  }
  async action(id, action, note) { const job = this.store.get('jobs', id); const target = this.discover().find(worker => worker.id === (job?.workerId || 'legacy')); if (!target?.pairing) throw new Error('Worker chưa đăng nhập hoặc chưa xuất chứng chỉ'); await requestWorker(target.pairing, '/action', { id, action, note }); await this.tick(); }
  target(orderId){const job=this.store.all('jobs').find(j=>j.orderId===orderId&&j.dispatched);return this.discover().find(w=>w.id===(job?.workerId||'legacy'));}
  async orderAction(id,action,input={}){
    if(this.commands.has(id))throw new Error('Đơn đang xử lý lệnh trước');
    const target=this.target(id);if(!target?.pairing)throw new Error('Kết nối lại worker trước khi điều khiển đơn đã gửi sang RDP');
    this.commands.add(id);
    try{
      // Ignore snapshots already in flight before the command starts.
      while(this.busy)await new Promise(resolve=>setTimeout(resolve,50));
      const version=await requestWorker(target.pairing,'/status');if(version.protocol!==2)throw new Error('Worker cũ: mở KAV Worker bản 0.3 trong phiên RDP để dùng quản lý đơn mới');
      const serviceDefinitions=(input.serviceIds||[]).map(id=>{const service=this.store.get('services',id);if(!service)throw new Error('Dịch vụ không tồn tại');return service;});
      const result=await requestWorker(target.pairing,'/order/action',{id,action,input,serviceDefinitions});
      this.store.transaction(()=>{this.store.put('orders',result.order);for(const job of result.jobs){const local=this.store.get('jobs',job.id);this.store.put('jobs',{...local,...job,workerId:target.id,dispatched:true});}this.store.event('Worker xác nhận lệnh '+action,id);});
      return result.order;
    }finally{this.commands.delete(id);this.onChange?.();}
  }
  async detail(id){
    const target=this.target(id);if(!target?.pairing)throw new Error('Worker chưa kết nối; đang hiển thị dữ liệu đã đồng bộ');
    const result=await requestWorker(target.pairing,'/detail',{id});
    this.store.transaction(()=>{for(const kind of ['logs','notes'])for(const row of result[kind]||[]){if(row.orderId!==id)continue;const previous=this.store.get(kind,row.id);this.store.put(kind,{...row,...(kind==='notes'?{reviewed:previous?.reviewed||false}:{})});}});
  }
  close() { clearInterval(this.timer); }
}
module.exports = { WorkerServer, RemoteCoordinator, parsePairing, requestWorker, createIdentity, friendlyConnectionError, validateEndpoint };
