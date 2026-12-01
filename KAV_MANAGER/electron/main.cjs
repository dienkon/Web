const {app,BrowserWindow,ipcMain,dialog,Tray,Menu,nativeImage,safeStorage,shell,powerSaveBlocker,screen,clipboard}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const {Store}=require('./store.cjs');
const {Runner}=require('./runner.cjs');
const {WorkerServer,RemoteCoordinator}=require('./remote.cjs');
const {ExcelSync}=require('./excel.cjs');
const {RdpManager,rdpContents}=require('./rdp.cjs');
const {uid,now,money}=require('./store.cjs');
const workerMode=process.argv.includes('--worker');
const backgroundMode=process.argv.includes('--background');
const workerId=process.argv.find(a=>a.startsWith('--worker-id='))?.slice(12)||'legacy';
const workerPort=Number(process.argv.find(a=>a.startsWith('--worker-port='))?.slice(14)||47831);
const bootstrapPath=process.argv.find(a=>a.startsWith('--bootstrap='))?.slice(12);
const testMode=process.argv.find(a=>a.startsWith('--test-data='));
if(testMode)app.setPath('userData',testMode.slice('--test-data='.length));
else if(workerMode)app.setPath('userData',path.join(app.getPath('appData'),'KAV Manager Worker'+(workerId==='legacy'?'':' '+workerId)));
if(!app.requestSingleInstanceLock()){app.quit();}else{
  let window,tray,store,runner,remote,worker,excel,rdp,quitting=false,sleepBlock;
  const base=app.isPackaged?process.resourcesPath:path.resolve(__dirname,'..','resources');
  const changed=()=>{if(window&&!window.isDestroyed())window.webContents.send('kav:changed');};
  const encrypt=value=>{if(!safeStorage.isEncryptionAvailable())throw new Error('Windows chưa sẵn sàng mã hóa mật khẩu');return safeStorage.encryptString(String(value)).toString('base64');};
  const decrypt=value=>{if(!value)throw new Error('Chưa lưu mật khẩu tài khoản');return safeStorage.decryptString(Buffer.from(value,'base64'));};
  async function openRdp(id){
    const profile=id?store.get('workers',id):store.all('workers')[0];
    if(profile)return rdp.open(profile.id);
    const host=store.settings().rdpHost;const dataDir=app.getPath('userData');const rdpPath=path.join(dataDir,'KAV-Worker.rdp');
    const executable=process.execPath;const alternate=app.isPackaged?`"${executable}" --worker`:`"${executable}" "${path.resolve(__dirname,'..')}" --worker`;
    fs.writeFileSync(rdpPath,rdpContents({host,light:store.settings().ramProfile==='light'})+`alternate shell:s:${alternate}\r\nshell working directory:s:${path.dirname(executable)}\r\n`,{encoding:'utf16le'});
    const mstsc=path.join(process.env.WINDIR||'C:\\Windows','System32','mstsc.exe');
    const child=spawn(mstsc,[fs.realpathSync.native(rdpPath)],{detached:true,stdio:'ignore',windowsHide:false});child.on('error',()=>{});child.unref();
  }
  async function ensureRdp(){
    if(testMode||workerMode||store.settings().execution!=='rdp'||remote?.health.connected)return;
    const profile=store.all('workers')[0];
    if(profile)return rdp.open(profile.id,{automatic:true});
    if(remote.discover().length)return openRdp();
    if(rdp.provisioning?.active)return;
    return rdp.create(1);
  }
  function browserPath(){
    const root=path.join(base,'browser');
    if(fs.existsSync(root))for(const folder of fs.readdirSync(root).filter(n=>/^chromium-/.test(n))){for(const rel of ['chrome-win64/chrome.exe','chrome-win/chrome.exe']){const file=path.join(root,folder,rel);if(fs.existsSync(file))return file;}}
    return path.join(root,'not-installed','chrome.exe');
  }
  function openWindow(){
    window=new BrowserWindow({width:1440,height:940,minWidth:1000,minHeight:700,title:workerMode?'KAV Worker · RDP':'KAV Manager',backgroundColor:'#f4f6fb',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false}});
    window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('file://')&&!url.startsWith('http://127.0.0.1:5173'))event.preventDefault();});
    const dev=process.argv.includes('--dev');if(dev)window.loadURL('http://127.0.0.1:5173');else window.loadFile(path.join(__dirname,'../dist-ui/index.html'));
    window.on('close',event=>{if(!quitting&&tray){event.preventDefault();window.hide();}});
  }
  app.on('second-instance',()=>{if(window){window.show();window.focus();}});
  app.whenReady().then(async()=>{
    app.setAppUserModelId('vn.kav.manager');
    const dataDir=app.getPath('userData');
    store=await Store.open(path.join(dataDir,'manager.sqlite'),app.isPackaged?path.join(base,'sql-wasm.wasm'):undefined);
    runner=new Runner({store,dataDir,extension:path.join(base,'extension'),browserPath:browserPath(),decrypt,onChange:changed,screenBounds:()=>screen.getPrimaryDisplay().workArea});
    const scriptDir=app.isPackaged?base:path.resolve(__dirname,'../scripts');
    rdp=new RdpManager({store,dataDir,scriptDir,runtimeSource:app.isPackaged?path.dirname(process.execPath):path.resolve(__dirname,'../release-0.3.0/win-unpacked'),encrypt,onChange:changed,testMode:!!testMode});
    if(workerMode){
      const bootstrap=bootstrapPath?JSON.parse(fs.readFileSync(bootstrapPath,'utf8').replace(/^\uFEFF/,'')):null;
      if(bootstrap&&(bootstrap.id!==workerId||bootstrap.port!==workerPort))throw new Error('Cấu hình worker RDP không khớp');
      const publishFile=bootstrap?path.join(bootstrap.directory,'ready.json'):path.join(dataDir,'worker-ready.json');
      worker=new WorkerServer({store,runner,encrypt,decrypt,onChange:changed,port:workerPort,workerId,bootstrap,publishFile});await worker.start();
    }
    else remote=new RemoteCoordinator({store,encrypt,decrypt,onChange:changed,onWake:id=>{if(id!=='legacy'&&!testMode)rdp.open(id,{automatic:true}).catch(()=>{});},legacyReadyFile:path.join(app.getPath('appData'),'KAV Manager Worker','worker-ready.json')});
    excel=new ExcelSync({store,dataDir,onChange:changed,script:app.isPackaged?path.join(base,'excel-bridge.ps1'):path.resolve(__dirname,'../scripts/excel-bridge.ps1')});
    sleepBlock=powerSaveBlocker.start('prevent-app-suspension');
    ipcMain.handle('kav:request',async(event,action,payload={})=>{
      if(event.sender!==window?.webContents)throw new Error('Nguồn yêu cầu không hợp lệ');
      try{
        let result;
        switch(action){
          case 'snapshot':return {ok:true,data:{...store.snapshot(),runtime:{workerMode,workerId,version:app.getVersion(),provisioning:rdp.provisioning,session:process.env.SESSIONNAME||'Windows',browserReady:fs.existsSync(browserPath()),workerHealth:remote?.health||{connected:true,message:'Worker đang lắng nghe trên máy này',workers:[]},cpu:Math.round(os.loadavg()[0]),ram:Math.round((1-os.freemem()/os.totalmem())*100),paired:!!store.secret('pairing'),dataDir}}};
          case 'createOrder':{const order=store.createOrder(payload,encrypt);if(payload.run){store.enqueue(order.id);await ensureRdp().catch(error=>{rdp.provisioning={failed:true,status:error.message};});runner.tick().catch(()=>{});remote?.tick();}result=order;break;}
          case 'enqueue':if(store.all('jobs').some(j=>j.orderId===payload.id&&j.dispatched)&&!workerMode)await remote.orderAction(payload.id,'resume');else await runner.orderAction(payload.id,'resume');await ensureRdp().catch(error=>{rdp.provisioning={failed:true,status:error.message};});runner.tick().catch(()=>{});remote?.tick();break;
          case 'jobAction':{const job=store.get('jobs',payload.id);if(!job)throw new Error('Không có tác vụ');if(job.dispatched&&!workerMode)await remote.action(payload.id,payload.action,payload.note);else await runner.action(payload.id,payload.action,payload.note);break;}
          case 'orderAction':{
            if(store.all('jobs').some(j=>j.orderId===payload.id&&j.dispatched)&&!workerMode)result=await remote.orderAction(payload.id,payload.action,payload.input||{});
            else result=await runner.orderAction(payload.id,payload.action,payload.input||{});
            if(payload.action==='resume'){await ensureRdp().catch(()=>{});remote?.tick();}break;
          }
          case 'orderDetail':{
            let syncError='';if(store.all('jobs').some(j=>j.orderId===payload.id&&j.dispatched)&&!workerMode)try{await remote.detail(payload.id);}catch(error){syncError=error.message;}
            result={...store.orderDetail(payload.id),syncError};break;
          }
          case 'reviewNote':{const note=store.get('notes',payload.id);if(!note)throw new Error('Không có ghi chú');store.transaction(()=>store.put('notes',{...note,reviewed:payload.reviewed===true}));break;}
          case 'bindAccount':result=store.bindAccount(payload.id,payload,encrypt);break;
          case 'payment':store.payment(payload.id,payload.amount,payload.note);break;
          case 'payout':store.payout(payload.id,payload.type,payload.amount);break;
          case 'expense':{
            const amount=money(payload.amount);if(!amount)throw new Error('Số tiền phải lớn hơn 0');
            store.transaction(()=>store.put('expenses',{id:uid(),amount,note:String(payload.note||'Chi phí vận hành').slice(0,500),at:now()}));break;
          }
          case 'exportFinance':{
            const {financeSummary,csvCell}=await import(pathToFileURL(path.join(__dirname,'finance.mjs')).href);
            const report=financeSummary(store.snapshot(),['7','30','all'].includes(payload.period)?payload.period:'30');
            const rows=[['Ngày','Loại giao dịch','Mã đơn','Khách hàng','Tiền vào / ra (VND)','Ghi chú'],...report.ledger.map(row=>{const order=store.get('orders',row.orderId);return [row.at,row.label,order?.code||'',store.get('customers',order?.customerId)?.name||'',row.cash,row.note||''];})];
            const chosen=await dialog.showSaveDialog(window,{title:'Xuất sổ giao dịch thu chi',defaultPath:'KAV-Thu-Chi-'+new Date().toISOString().slice(0,10)+'.csv',filters:[{name:'CSV',extensions:['csv']}]});
            if(!chosen.canceled)fs.writeFileSync(chosen.filePath,'\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'),'utf8');break;
          }
          case 'saveService':result=store.saveService(payload);break;
          case 'settings':{
            if(payload.execution&&payload.execution!==store.settings().execution&&store.all('jobs').some(j=>['running','starting','verifying'].includes(j.status)||(j.dispatched&&!['completed','cancelled','stopped'].includes(j.status))))throw new Error('Dừng hoặc hoàn tất các tác vụ đã gửi trước khi đổi nơi chạy');
            result=store.updateSettings(payload);break;
          }
          case 'pair':if(!remote)throw new Error('Ghép nối trong app quản lý, không phải worker');await remote.pair(payload.code);break;
          case 'copyPairing':if(!worker)throw new Error('Mở bản worker trong RDP trước');clipboard.writeText(worker.pairing());result={copied:true};break;
          case 'openRdp':await openRdp(payload.id);break;
          case 'createRdp':result=await rdp.create(payload.count,payload.administrator===true);break;
          case 'repairRdpAccess':result=await rdp.repairAccess(payload.administrator===true);break;
          case 'updateWorkers':result=await rdp.updateWorkers();break;
          case 'repairRdp':result=await remote?.repair();break;
          case 'startWorker':{
            const args=app.isPackaged?['--worker']:[path.resolve(__dirname,'..'),'--worker'];
            const child=spawn(process.execPath,args,{detached:true,stdio:'ignore',windowsHide:false});child.unref();break;
          }
          case 'startup':{const args=workerMode?['--worker']:[];if(!app.isPackaged)args.unshift(path.resolve(__dirname,'..'));app.setLoginItemSettings({openAtLogin:!!payload.enabled,path:process.execPath,args});result=app.getLoginItemSettings();break;}
          case 'previewExcel':result=await excel.preview();break;
          case 'syncExcel':result=await excel.sync();break;
          case 'resolveConflict':await excel.resolve(payload.id,payload.side);break;
          case 'pickExcel':{const selected=await dialog.showOpenDialog(window,{title:'Chọn sổ kinh doanh',properties:['openFile'],filters:[{name:'Excel',extensions:['xlsx']}]});if(!selected.canceled)result=store.updateSettings({excelPath:selected.filePaths[0]});break;}
          case 'openFolder':await shell.openPath(payload.which==='app'?path.resolve(__dirname,'..'):path.dirname(store.file));break;
          case 'backup':{const chosen=await dialog.showSaveDialog(window,{title:'Sao lưu dữ liệu',defaultPath:`KAV-Manager-${new Date().toISOString().slice(0,10)}.sqlite`});if(!chosen.canceled){store.flush();fs.copyFileSync(store.file,chosen.filePath);}break;}
          case 'tile':await runner.tile();break;
          default:throw new Error('Chức năng không tồn tại');
        }
        changed();return {ok:true,data:result};
      }catch(e){return {ok:false,error:String(e.message||e).slice(0,600)};}
    });
    if(!backgroundMode)openWindow();
    const iconPath=path.join(base,'extension','icons','icon48.png');tray=new Tray(fs.existsSync(iconPath)?nativeImage.createFromPath(iconPath):nativeImage.createEmpty());
    const showWindow=()=>{if(!window||window.isDestroyed())openWindow();else window.show();};
    tray.setToolTip(workerMode?'KAV Worker đang chạy trong phiên này':'KAV Manager');tray.setContextMenu(Menu.buildFromTemplate([{label:'Mở KAV Manager',click:showWindow},{label:'Thoát hoàn toàn',click:()=>app.quit()}]));tray.on('double-click',showWindow);
  }).catch(e=>{try{fs.writeFileSync(path.join(app.getPath('userData'),'startup-error.log'),new Date().toISOString()+' '+e.message);}catch(_){}dialog.showErrorBox('Không mở được KAV Manager',e.message);app.exit(1);});
  app.on('before-quit',event=>{
    if(quitting)return;event.preventDefault();quitting=true;
    Promise.resolve().then(async()=>{remote?.close();excel?.close();await worker?.close();await runner?.shutdown();store?.close();if(sleepBlock!==undefined)powerSaveBlocker.stop(sleepBlock);tray?.destroy();app.exit(0);}).catch(()=>app.exit(1));
  });
}
