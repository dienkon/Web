const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const vm=require('node:vm');
const {chromium}=require('playwright');
const {now}=require('./store.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ACTIVE=['starting','running','verifying'];
const FLAGS=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--autoplay-policy=no-user-gesture-required'];
function browserOptions(settings={}) { return settings.ramProfile==='balanced'?[]:['--window-size=960,640','--renderer-process-limit=2','--disk-cache-size=33554432','--media-cache-size=16777216','--disable-breakpad']; }

function readCatalog(extension) {
  const context=vm.createContext({console,URL,setTimeout,clearTimeout});
  for(const file of ['src/video_curriculum.js','src/curriculum.js'])vm.runInContext(fs.readFileSync(path.join(extension,file),'utf8'),context,{timeout:10000});
  return {videos:context.KAVVideoCurriculum,course:context.KAVCurriculum};
}
function itemsFor(service,catalog) {
  let items=service.type==='video'?catalog.videos.getVideosForGrade(service.grade):service.type==='exercise'?catalog.course.getPlaylistForScope(`mastery_full_toan${service.grade}`):[];
  if(service.chapter)items=items.filter(i=>Number(i.chapter)===Number(service.chapter));
  return JSON.parse(JSON.stringify(items));
}
function officialDone(record) {
  return !!record && record.completed===true && Number(record.pct)>=100 && /^(graphql|kav-gql|sidebar-dom|sidebar-fiber)/.test(record.source||'');
}
function identityMatches(account,live,pinnedKaid) {
  if(!live?.isLoggedIn||!live.kaid)return false;
  if(pinnedKaid)return live.kaid===pinnedKaid;
  return String(live.username||'').toLowerCase()===account.username.toLowerCase();
}

class Runner {
  constructor({store,dataDir,extension,browserPath,decrypt,onChange,screenBounds}) {
    Object.assign(this,{store,dataDir,extension,browserPath,decrypt,onChange,screenBounds});
    this.sessions=new Map();this.busy=false;this.stopping=false;this.catalog=readCatalog(extension);this.external=false;
    this.store.transaction(()=>{for(const j of store.all('jobs'))if(ACTIVE.includes(j.status))store.put('jobs',{...j,status:'paused',message:'Phiên trước đã ngắt. Bấm Tiếp tục để đối soát và chạy lại.'});});
    this.timer=setInterval(()=>this.tick().catch(()=>{}),3000);
  }
  setJob(id,patch) { const j=this.store.get('jobs',id);if(!j)return;this.store.transaction(()=>this.store.put('jobs',{...j,...patch,updatedAt:now()}));this.onChange?.(); }
  async tick() {
    if(this.busy||this.stopping)return;this.busy=true;
    try {
      for(const [id,s]of this.sessions) {
        if(s.polling)continue;
        const j=this.store.get('jobs',id);if(!j||!ACTIVE.includes(j.status))continue;
        s.polling=true;this.poll(id,s).catch(e=>this.fail(id,e)).finally(()=>{s.polling=false;});
      }
      if(this.store.settings().execution!=='local'&&!this.external)return;
      if(os.freemem()/1048576<this.store.settings().minFreeRamMB){for(const j of this.store.all('jobs').filter(j=>j.status==='queued'))if(j.message!=='Đang chờ RAM trống: đóng bớt ứng dụng để tiếp tục.')this.setJob(j.id,{message:'Đang chờ RAM trống: đóng bớt ứng dụng để tiếp tục.'});return;}
      const max=this.store.settings().concurrency;
      if(this.sessions.size>=max)return;
      const locked=new Set(this.store.all('jobs').filter(j=>ACTIVE.includes(j.status)||j.status==='paused'||j.status==='needs_attention').map(j=>j.accountId));
      const queued=this.store.all('jobs').filter(j=>j.status==='queued').sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.lineIndex-b.lineIndex);
      for(const j of queued){
        if(this.sessions.size>=max)break;
        if(locked.has(j.accountId))continue;
        const before=this.store.all('jobs').some(x=>x.orderId===j.orderId&&x.lineIndex<j.lineIndex&&!['completed','cancelled'].includes(x.status));if(before)continue;
        if(j.service.type==='manual') {this.setJob(j.id,{status:'needs_attention',message:'Dịch vụ thủ công: chờ xử lý và xác nhận.'});locked.add(j.accountId);continue;}
        locked.add(j.accountId);await this.launch(j);
      }
    }finally{this.busy=false;}
  }
  async launch(job) {
    this.setJob(job.id,{status:'starting',message:'Đang mở trình duyệt và nạp tool…'});
    this.store.transaction(()=>{const o=this.store.get('orders',job.orderId);this.store.put('orders',{...o,status:'running'});});
    const session={context:null,polling:false,jobId:job.id};this.sessions.set(job.id,session);
    try {
      if(!fs.existsSync(this.browserPath))throw new Error('Chưa có Chromium. Cài lại bản đầy đủ hoặc dùng nút Chuẩn bị trình duyệt.');
      const context=await chromium.launchPersistentContext(path.join(this.dataDir,'profiles',job.accountId),{
        executablePath:this.browserPath,headless:false,viewport:null,ignoreDefaultArgs:['--disable-extensions'],
        args:[...FLAGS,...browserOptions(this.store.settings()),`--disable-extensions-except=${this.extension}`,`--load-extension=${this.extension}`,'--no-first-run','--no-default-browser-check'],timeout:45000
      });
      session.context=context;
      context.on('close',()=>{if(this.sessions.get(job.id)===session){this.sessions.delete(job.id);const j=this.store.get('jobs',job.id);if(j&&ACTIVE.includes(j.status))this.setJob(job.id,{status:'needs_attention',message:'Cửa sổ trình duyệt đã đóng. Bấm Tiếp tục để khôi phục.'});}});
      const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:20000});
      session.extensionId=new URL(worker.url()).host;
      session.bridge=await context.newPage();await session.bridge.goto(`chrome-extension://${session.extensionId}/manager.html`);
      await session.bridge.waitForFunction(()=>typeof window.managerBridge==='function');
      await this.command(session,{action:'initialize',patch:{isRunning:false,managerControlled:true,geminiMode:'off',playlistScope:'single_current',stopMode:'none',minThinkSec:5,maxThinkSec:15}});
      session.page=context.pages().find(p=>p!==session.bridge)||await context.newPage();
      session.cdp=await context.newCDPSession(session.page);
      await session.cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
      await this.tile();
      const account=this.store.get('accounts',job.accountId);if(!account)throw new Error('Không tìm thấy tài khoản');
      const items=job.service.type==='time'?[{url:this.catalog.course.DEFAULT_INTEGRATION_URL,slug:'manager-time-session',title:'Tác vụ thời lượng'}]:itemsFor(job.service,this.catalog);if(!items.length)throw new Error('Gói không có nội dung trong lớp/chương đã chọn');
      session.items=items;session.account=account;session.index=Number(job.checkpoint?.index)||0;session.evidence=job.checkpoint?.evidence||{};
      if(session.index>=items.length)session.index=0;
      const target=items[session.index].url;
      await session.page.goto(target,{waitUntil:'domcontentloaded',timeout:45000});
      await session.page.bringToFront();
      await sleep(3000);let status=await this.status(session);
      if(!status.live?.account?.isLoggedIn) {
        await session.page.goto('https://vi.khanacademy.org/login',{waitUntil:'domcontentloaded',timeout:45000});
        const password=this.decrypt(this.store.secret(account.id));
        const u=session.page.locator('input[name="username"], input[name="identifier"], input[type="email"], input[data-testid*="username"]').first();
        await u.waitFor({state:'visible',timeout:15000});await u.fill(account.username);
        await session.page.locator('input[type="password"]').first().fill(password);
        await session.page.locator('button[type="submit"], button[data-testid="log-in-submit-button"]').first().click();
        await session.page.waitForURL(url=>!url.pathname.startsWith('/login'),{timeout:25000}).catch(()=>{throw new Error('Đăng nhập chưa xong: kiểm tra mật khẩu, CAPTCHA hoặc OTP trong cửa sổ KAV.');});
        await session.page.goto(target,{waitUntil:'domcontentloaded',timeout:45000});await sleep(3000);status=await this.status(session);
      }
      const pinned=account.kaid||job.checkpoint?.kaid;
      if(!identityMatches(account,status.live?.account,pinned))throw new Error('Chưa xác minh được đúng tài khoản KAV. Với email đăng nhập, bấm Xác nhận tài khoản sau khi kiểm tra cửa sổ KAV.');
      session.kaid=status.live.account.kaid;
      session.activeMs=Number(job.checkpoint?.activeMs)||0;session.lastTimePoll=Date.now();
      this.store.transaction(()=>this.store.put('accounts',{...account,kaid:session.kaid}));
      await this.configure(session,job);
      this.setJob(job.id,{status:'running',startedAt:job.startedAt||now(),message:'Đang chạy '+items[session.index].title,checkpoint:{...job.checkpoint,index:session.index,kaid:session.kaid,evidence:session.evidence}});
    }catch(e){await this.fail(job.id,e);}
  }
  async command(s,payload) {return s.bridge.evaluate(p=>window.managerBridge(p),payload);}
  async status(s) {const tabs=await this.command(s,{action:'tabs'});const tab=tabs.find(t=>t.url===s.page.url())||tabs[0];s.tabId=tab?.id;return this.command(s,{action:'status',tabId:s.tabId});}
  async configure(s,j) {
    await this.status(s);
    await this.command(s,{action:'configure',patch:{isRunning:false,playlistScope:j.service.type==='time'?'time_farm_integral':'single_current',mode:j.service.type==='video'?'video_auto_100':j.service.type==='time'?'time_farm_integral':'solve_100_mastery',videoSpeed:2,alwaysOpenSidebar:true,keepAwake:true,require100Percent:true,neverUseHints:true,stopOnUnknownQuestion:true,lockedUrl:s.items[s.index].url,managerControlled:true}});
    await this.command(s,{action:'start',tabId:s.tabId});
  }
  async poll(id,s) {
    const j=this.store.get('jobs',id);if(!j||!['running','verifying'].includes(j.status))return;
    await s.cdp.send('Page.setWebLifecycleState',{state:'active'}).catch(()=>{});
    const status=await this.status(s);if(!status.live){s.misses=(s.misses||0)+1;if(s.misses>12)throw new Error('Tool không phản hồi hơn 60 giây. Kiểm tra trang KAV.');return;}s.misses=0;
    if(!identityMatches(s.account,status.live.account,s.kaid))throw new Error('Tài khoản đăng nhập đã thay đổi hoặc hết phiên. Đã dừng để tránh chạy nhầm khách.');
    if(j.service.type==='time'){
      const at=Date.now();const delta=at-(s.lastTimePoll||at);s.lastTimePoll=at;
      if(status.live.state?.isRunning&&delta<15000)s.activeMs=(s.activeMs||0)+delta;
      const target=j.service.minutes*60000;
      this.setJob(id,{progress:Math.min(95,Math.floor(s.activeMs/target*95)),checkpoint:{...j.checkpoint,activeMs:s.activeMs,kaid:s.kaid},message:`Tool đang hoạt động: ${Math.floor(s.activeMs/60000)} / ${j.service.minutes} phút. Chưa xác minh thời gian KAV.`});
      if(s.activeMs>=target){await this.command(s,{action:'pause',tabId:s.tabId});this.setJob(id,{status:'needs_attention',message:'Đã dừng sau thời lượng vận hành yêu cầu. Kiểm tra số phút KAV ghi nhận rồi đối chiếu thủ công; app chưa tự xác nhận hoàn tất.'});}
      return;
    }
    const item=s.items[s.index];
    const record=status.progress?.items?.[item.slug];
    const progress=Math.round((s.index+Math.max(0,Math.min(99,Number(record?.pct)||0))/100)/s.items.length*100);
    if(officialDone(record)){
      s.verificationSince=null;s.lastVerifyReload=null;s.evidence[item.slug]={...record,verifiedAt:now(),kaid:s.kaid};s.index++;
      this.setJob(id,{status:'running',progress:Math.floor(s.index/s.items.length*100),checkpoint:{index:s.index,kaid:s.kaid,evidence:s.evidence},message:`KAV đã xác nhận ${s.index}/${s.items.length}`});
      await this.command(s,{action:'pause',tabId:s.tabId});
      if(s.index>=s.items.length){await this.complete(id,s);return;}
      await s.page.goto(s.items[s.index].url,{waitUntil:'domcontentloaded',timeout:45000});await sleep(1800);await this.configure(s,this.store.get('jobs',id));
    }else if((record?.completed&&Number(record.pct)>=100)||j.status==='verifying'){
      s.verificationSince=s.verificationSince||Date.now();
      await this.command(s,{action:'pause',tabId:s.tabId});
      this.setJob(id,{status:'verifying',progress,message:'Tool đã kết thúc nội dung. Đang tải lại và chờ tiến độ KAV xác nhận.'});
      if(Date.now()-s.verificationSince>30*60000)throw new Error('KAV chưa xác nhận sau 30 phút. Kiểm tra tiến độ trực tiếp trước khi đối chiếu thủ công.');
      if(!s.lastVerifyReload||Date.now()-s.lastVerifyReload>30000){s.lastVerifyReload=Date.now();await s.page.reload({waitUntil:'domcontentloaded',timeout:45000});}
    }else{
      this.setJob(id,{progress,message:status.live.currentStatus||`Đang chạy ${item.title}`,lastSeenAt:now()});
      // Restore the managed item if the extension's UI or site navigated elsewhere.
      if(s.page.url().split(/[?#]/)[0]!==item.url.split(/[?#]/)[0]){await s.page.goto(item.url,{waitUntil:'domcontentloaded',timeout:45000});await sleep(1500);await this.configure(s,j);}
    }
  }
  async complete(id,s) {
    this.setJob(id,{status:'completed',progress:100,message:'Hoàn tất — đã đối chiếu tiến độ KAV',completedAt:now()});
    const j=this.store.get('jobs',id);const jobs=this.store.all('jobs').filter(x=>x.orderId===j.orderId);const order=this.store.get('orders',j.orderId);
    if(order.lines.every((_,index)=>jobs.some(x=>x.lineIndex===index&&x.status==='completed')))this.store.transaction(()=>{const o=this.store.get('orders',j.orderId);this.store.put('orders',{...o,status:'completed',completedAt:now()});this.store.event('Hoàn tất và xác minh đơn '+o.code,o.id);});
    this.sessions.delete(id);await s.context.close();this.onChange?.();
  }
  async fail(id,error) {
    const s=this.sessions.get(id);if(s?.bridge)await this.command(s,{action:'pause',tabId:s.tabId}).catch(()=>{});
    this.setJob(id,{status:'needs_attention',message:String(error.message||'Lỗi trình duyệt').replace(/https?:\/\/[^\s]+/g,'[trang KAV]').slice(0,350)});
    this.onChange?.();
  }
  async action(id,action,note) {
    const j=this.store.get('jobs',id);if(!j)throw new Error('Không có tác vụ');
    const s=this.sessions.get(id);
    if(action==='show'){if(!s?.page)throw new Error('Phiên chưa mở');await s.page.bringToFront();return;}
    if(action==='confirmIdentity'){
      if(!s?.page)throw new Error('Mở phiên chạy trước');const status=await this.status(s);const a=status.live?.account;
      if(!a?.isLoggedIn||!a.kaid)throw new Error('KAV chưa trả về danh tính đăng nhập');
      const account=this.store.get('accounts',j.accountId);this.store.transaction(()=>this.store.put('accounts',{...account,kaid:a.kaid}));
      await this.action(id,'resume');return;
    }
    if(action==='manualComplete'){
      if(!note||String(note).trim().length<8)throw new Error('Nhập ghi chú đối chiếu ít nhất 8 ký tự');
      const fake=s||{context:{close:async()=>{}}};
      this.setJob(id,{verification:'manual',verificationNote:String(note).slice(0,1000)});await this.complete(id,fake);return;
    }
    if(action==='pause'){if(s)await this.command(s,{action:'pause',tabId:s.tabId});this.setJob(id,{status:'paused',message:'Đã tạm dừng'});return;}
    if(action==='resume'){
      if(j.status==='completed'||j.status==='cancelled')throw new Error('Tác vụ đã kết thúc');
      if(s){this.sessions.delete(id);await s.context?.close();}
      this.setJob(id,{status:'queued',message:'Chờ tiếp tục từ checkpoint'});await this.tick();return;
    }
    if(action==='stop'){
      if(s){await this.command(s,{action:'pause',tabId:s.tabId}).catch(()=>{});this.sessions.delete(id);await s.context?.close();}
      this.store.transaction(()=>{
        for(const other of this.store.all('jobs').filter(x=>x.orderId===j.orderId&&!['completed','cancelled'].includes(x.status)))this.store.put('jobs',{...other,status:'cancelled',message:'Đã dừng đơn theo yêu cầu',updatedAt:now()});
        const o=this.store.get('orders',j.orderId);this.store.put('orders',{...o,status:'cancelled'});
      });this.onChange?.();return;
    }
    throw new Error('Lệnh tác vụ không hợp lệ');
  }
  async tile() {
    const sessions=[...this.sessions.values()].filter(s=>s.cdp);const bounds=this.screenBounds?.()||{x:0,y:0,width:1920,height:1040};
    const cols=sessions.length===1?1:sessions.length<=4?2:3;const rows=Math.ceil(sessions.length/cols);
    for(let i=0;i<sessions.length;i++){const s=sessions[i];try{const {windowId}=await s.cdp.send('Browser.getWindowForTarget');await s.cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal',left:bounds.x+Math.floor(i%cols*bounds.width/cols),top:bounds.y+Math.floor(Math.floor(i/cols)*bounds.height/rows),width:Math.max(500,Math.floor(bounds.width/cols)),height:Math.max(420,Math.floor(bounds.height/rows))}});}catch(_){}}
  }
  async shutdown(){this.stopping=true;clearInterval(this.timer);for(const [id,s]of this.sessions){await this.command(s,{action:'pause',tabId:s.tabId}).catch(()=>{});this.setJob(id,{status:'paused',message:'Đã lưu trước khi thoát'});this.sessions.delete(id);await s.context?.close().catch(()=>{});}}
}
module.exports={Runner,readCatalog,itemsFor,officialDone,identityMatches,FLAGS,ACTIVE,browserOptions};
