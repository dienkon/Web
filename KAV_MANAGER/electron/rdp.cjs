const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const USER_PATTERN = /^KAV([1-9]\d{0,1})$/;
function workerPort(username) {
  const match = USER_PATTERN.exec(username);
  if (!match) throw new Error('Tên phiên phải có dạng KAV1 đến KAV99');
  return 47840 + Number(match[1]);
}
function rdpContents({ host, username, light = true }) {
  if (!/^(127\.\d{1,3}\.\d{1,3}\.\d{1,3}|localhost)$/.test(host)) throw new Error('Chỉ tạo kết nối RDP trên máy này');
  if (username && !USER_PATTERN.test(username)) throw new Error('Tên tài khoản RDP không hợp lệ');
  return '\uFEFF' + [
    `full address:s:${host}`, username ? `username:s:${username}` : '',
    'screen mode id:i:1', `desktopwidth:i:${light ? 960 : 1280}`, `desktopheight:i:${light ? 640 : 800}`,
    'session bpp:i:16', 'smart sizing:i:1', 'use multimon:i:0', 'audiomode:i:2',
    'redirectprinters:i:0', 'redirectcomports:i:0', 'redirectsmartcards:i:0',
    'redirectclipboard:i:1', 'drivestoredirect:s:', 'disable wallpaper:i:1',
    'allow font smoothing:i:0', 'allow desktop composition:i:0', 'disable full window drag:i:1',
    'disable menu anims:i:1', 'disable themes:i:1', 'bitmapcachepersistenable:i:1',
    'prompt for credentials:i:0', 'authentication level:i:2', 'enablecredsspsupport:i:1',
    'autoreconnection enabled:i:1', 'connection type:i:2', ''
  ].filter(Boolean).join('\r\n') + '\r\n';
}
function runJsonScript(script, input, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', error = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('Windows phản hồi quá lâu')); }, timeoutMs);
    child.stdout.on('data', value => { out += value.toString('utf8'); });
    child.stderr.on('data', value => { error += value.toString('utf8'); });
    child.on('error', reject);
    child.on('close', code => { clearTimeout(timer); if (code) return reject(new Error(error.trim().slice(-600) || 'Không thực hiện được thao tác Windows')); try { resolve(JSON.parse(out.replace(/^\uFEFF/, ''))); } catch (_) { reject(new Error('Windows trả dữ liệu không hợp lệ')); } });
    child.stdin.end(JSON.stringify(input));
  });
}
class RdpManager {
  constructor({ store, dataDir, scriptDir, runtimeSource, encrypt, onChange, testMode }) {
    Object.assign(this, { store, dataDir, scriptDir, runtimeSource, encrypt, onChange, testMode });
    this.provisioning = null;
    this.opened = new Map();
    const pending = store.get('provision', 'current');
    if (pending && !testMode) {
      try { const input = JSON.parse(fs.readFileSync(path.join(pending.directory, 'request.json'), 'utf8')); this.provisioning = { status: 'Đang nhận lại kết quả tạo phiên RDP…', active:true, directory: pending.directory }; this.watch(input, pending.directory); }
      catch (_) { store.transaction(() => store.remove('provision', 'current')); }
    }
  }
  async create(count = 1, administrator = false) {
    if (this.testMode) throw new Error('Không tạo tài khoản Windows trong kiểm thử');
    if (this.provisioning?.active || this.store.get('provision','current')) throw new Error('Windows đang tạo phiên RDP. Kiểm tra hộp thoại UAC đang chờ.');
    count = Math.max(1, Math.min(4, Math.floor(Number(count) || 1)));
    let directory = path.join(this.dataDir, 'provisioning', crypto.randomUUID());
    fs.mkdirSync(directory, { recursive: true });
    directory = fs.realpathSync.native(directory);
    const inputFile = path.join(directory, 'request.json');
    const resultFile = path.join(directory, 'result.json');
    const sidResult = await runJsonScript(path.join(this.scriptDir, 'windows-session.ps1'), { action: 'identity' });
    const input = { count, administrator:administrator===true, controllerSid: sidResult.sid, runtimeSource: this.runtimeSource, version: '0.3.0', resultFile, tokens: Array.from({ length: count }, () => crypto.randomBytes(32).toString('base64url')) };
    fs.writeFileSync(inputFile, JSON.stringify(input));
    this.store.transaction(() => this.store.put('provision', { id: 'current', directory }));
    this.provisioning = { status: 'Đang chờ Windows xác nhận quyền quản trị…', active:true, count, directory, startedAt: Date.now() };
    this.onChange?.();
    const script = path.join(this.scriptDir, 'provision-rdp.ps1');
    const launchFile = path.join(directory, 'elevate.ps1');
    const quote = value => "'" + value.replace(/'/g, "''") + "'";
    fs.writeFileSync(launchFile, '\uFEFF' + `$ErrorActionPreference='Stop'\ntry { Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',${quote('"' + script + '"')},'-RequestFile',${quote('"' + inputFile + '"')}) -Wait } catch { @{error=$_.Exception.Message;workers=@()} | ConvertTo-Json | Set-Content -LiteralPath ${quote(resultFile)} -Encoding UTF8 }`);
    const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', launchFile], { windowsHide: true, stdio: 'ignore' });
    child.on('error', error => { this.provisioning = { status: error.message, failed: true }; this.store.transaction(()=>this.store.remove('provision','current'));this.onChange?.(); });
    this.watch(input, directory);
    return { started: true };
  }
  async repairAccess(administrator = false) {
    if(this.testMode)throw new Error('Không đổi quyền Windows trong kiểm thử');
    if(this.provisioning?.active||this.store.get('provision','current'))throw new Error('Windows đang xử lý một thao tác RDP');
    const users=this.store.all('workers').map(worker=>worker.username).filter(name=>USER_PATTERN.test(name));
    if(!users.length)throw new Error('Chưa có tài khoản KAV để sửa quyền');
    let directory=path.join(this.dataDir,'provisioning',crypto.randomUUID());fs.mkdirSync(directory,{recursive:true});directory=fs.realpathSync.native(directory);
    const requestFile=path.join(directory,'request.json'),resultFile=path.join(directory,'result.json');
    const input={operation:'repair',users,administrator:administrator===true,resultFile};fs.writeFileSync(requestFile,JSON.stringify(input));
    this.store.transaction(()=>this.store.put('provision',{id:'current',directory}));
    this.provisioning={active:true,status:'Đang chờ Windows xác nhận quyền quản trị để sửa RDP…'};this.onChange?.();
    const script=path.join(this.scriptDir,'repair-rdp.ps1'),launcher=path.join(directory,'elevate.ps1');
    const quote=value=>"'"+value.replace(/'/g,"''")+"'";
    fs.writeFileSync(launcher,'\uFEFF'+`$ErrorActionPreference='Stop'\ntry { Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',${quote('"'+script+'"')},'-RequestFile',${quote('"'+requestFile+'"')}) -Wait } catch { @{error=$_.Exception.Message;workers=@()} | ConvertTo-Json | Set-Content -LiteralPath ${quote(resultFile)} -Encoding UTF8 }`);
    const child=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',launcher],{windowsHide:true,stdio:'ignore'});child.on('error',error=>{this.provisioning={failed:true,status:error.message};this.store.transaction(()=>this.store.remove('provision','current'));this.onChange?.();});
    this.watch(input,directory);return {started:true};
  }
  async updateWorkers(){
    if(this.testMode)throw new Error('Không cập nhật Windows worker trong kiểm thử');
    if(this.provisioning?.active||this.store.get('provision','current'))throw new Error('Windows đang xử lý một thao tác RDP');
    if(this.store.all('jobs').some(j=>j.dispatched&&!['completed','cancelled','stopped'].includes(j.status)))throw new Error('Dừng các đơn RDP trước khi cập nhật worker');
    const users=this.store.all('workers').map(w=>w.username).filter(n=>USER_PATTERN.test(n));if(!users.length)throw new Error('Chưa có worker được app tạo');
    let directory=path.join(this.dataDir,'provisioning',crypto.randomUUID());fs.mkdirSync(directory,{recursive:true});directory=fs.realpathSync.native(directory);
    const requestFile=path.join(directory,'request.json'),resultFile=path.join(directory,'result.json');
    const input={operation:'update',users,runtimeSource:this.runtimeSource,version:require('../package.json').version,resultFile};fs.writeFileSync(requestFile,JSON.stringify(input));
    this.store.transaction(()=>this.store.put('provision',{id:'current',directory}));this.provisioning={active:true,status:'Đang cập nhật worker; Windows sẽ yêu cầu quyền quản trị…'};this.onChange?.();
    const quote=v=>"'"+v.replace(/'/g,"''")+"'";const script=path.join(this.scriptDir,'update-workers.ps1'),launcher=path.join(directory,'elevate.ps1');
    fs.writeFileSync(launcher,'\uFEFF'+`try { Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',${quote('"'+script+'"')},'-RequestFile',${quote('"'+requestFile+'"')}) -Wait } catch { @{error=$_.Exception.Message;workers=@()} | ConvertTo-Json | Set-Content -LiteralPath ${quote(resultFile)} -Encoding UTF8 }`);
    const child=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',launcher],{windowsHide:true,stdio:'ignore'});child.on('error',error=>{this.provisioning={failed:true,status:error.message};this.store.transaction(()=>this.store.remove('provision','current'));this.onChange?.();});this.watch(input,directory);return {started:true};
  }
  watch(input, directory) {
    const resultFile = path.join(directory, 'result.json');
    const started = Date.now();
    const timer = setInterval(async () => {
      if (!fs.existsSync(resultFile)) {
        if (Date.now() - started > 300000) { clearInterval(timer); this.provisioning = { status: 'Chưa nhận được kết quả Windows. Kiểm tra hộp thoại UAC.', failed: true }; this.onChange?.(); }
        return;
      }
      clearInterval(timer);
      try {
        const result = JSON.parse(fs.readFileSync(resultFile, 'utf8').replace(/^\uFEFF/, ''));
        for (const worker of result.workers || []) {
          const token = input.tokens[worker.tokenIndex];
          this.store.transaction(() => {
            this.store.put('workers', { id: worker.id, username: worker.id, port: worker.port, host: worker.host, directory: worker.directory, createdAt: new Date().toISOString() });
            this.store.secret('worker-bootstrap:' + worker.id, this.encrypt(token));
            this.store.event('Đã chuẩn bị phiên RDP ' + worker.id);
          });
        }
        this.store.transaction(() => this.store.remove('provision', 'current'));
        this.provisioning = { active:!result.error,status: result.error || (input.operation==='repair'?`Đã sửa quyền đăng nhập cho ${(result.repairedUsers||[]).join(', ')}. Đang kết nối lại…`:`Đã tạo ${result.workers.length} phiên RDP. Đang mở đăng nhập…`), failed: !!result.error };
        if(input.operation==='update'&&!result.error)this.provisioning.status='Đã cập nhật worker '+(result.updatedUsers||[]).join(', ')+'. Worker sẽ chạy khi đăng nhập RDP.';
        if(!result.error){for (const worker of result.workers || []) await this.open(worker.id);for(const id of result.repairedUsers||[])await this.open(id);}
        this.provisioning.active=false;
      } catch (error) { this.provisioning = { status: error.message, failed: true }; }
      this.onChange?.();
    }, 1500);
  }
  async open(id, { automatic = false } = {}) {
    const worker = this.store.get('workers', id);
    if (!worker) throw new Error('Chưa có phiên RDP này');
    if (automatic && this.opened.has(id)) return;
    await runJsonScript(path.join(this.scriptDir, 'windows-session.ps1'), { action: 'credential', target: 'TERMSRV/' + worker.host, username: `${process.env.COMPUTERNAME}\\${worker.username}`, password: 'kav' });
    const file = path.join(this.dataDir, worker.id + '.rdp');
    fs.writeFileSync(file, rdpContents({ host: worker.host, username: `${worker.username}`, light: this.store.settings().ramProfile !== 'balanced' }), 'utf16le');
    if (!this.testMode) {
      const child = spawn(path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'mstsc.exe'), [fs.realpathSync.native(file)], { detached: true, windowsHide: false, stdio: 'ignore' });
      child.on('error', () => {}); child.unref();
    }
    this.opened.set(id, Date.now());
    return { opened: true };
  }
}
module.exports = { RdpManager, rdpContents, workerPort, runJsonScript, USER_PATTERN };
