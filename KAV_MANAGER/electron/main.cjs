const {app,BrowserWindow,ipcMain,dialog,Tray,Menu,nativeImage,safeStorage,shell,powerSaveBlocker,screen,clipboard}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawn}=require('node:child_process');
const {Store}=require('./store.cjs');
const {Runner}=require('./runner.cjs');
const {WorkerServer,RemoteCoordinator}=require('./remote.cjs');
const {ExcelSync}=require('./excel.cjs');
const workerMode=process.argv.includes('--worker');
const testMode=process.argv.find(a=>a.startsWith('--test-data='));
if(testMode)app.setPath('userData',testMode.slice('--test-data='.length));
else if(workerMode)app.setPath('userData',path.join(app.getPath('appData'),'KAV Manager Worker'));
if(!app.requestSingleInstanceLock()){app.quit();}else{
  let window,tray,store,runner,remote,worker,excel,quitting=false,sleepBlock;
  const base=app.isPackaged?process.resourcesPath:path.resolve(__dirname,'..','resources');
  const changed=()=>{if(window&&!window.isDestroyed())window.webContents.send('kav:changed');};
  const encrypt=value=>{if(!safeStorage.isEncryptionAvailable())throw new Error('Windows chưa sẵn sàng mã hóa mật khẩu');return safeStorage.encryptString(String(value)).toString('base64');};
  const decrypt=value=>{if(!value)throw new Error('Chưa lưu mật khẩu tài khoản');return safeStorage.decryptString(Buffer.from(value,'base64'));};
  function openRdp(){
    const host=store.settings().rdpHost;const dataDir=app.getPath('userData');const rdpPath=path.join(dataDir,'KAV-Worker.rdp');
    const executable=process.execPath;const alternate=app.isPackaged?`"${executable}" --worker`:`"${executable}" "${path.resolve(__dirname,'..')}" --worker`;
    fs.writeFileSync(rdpPath,`\uFEFFfull address:s:${host}\r\nprompt for credentials:i:1\r\nscreen mode id:i:2\r\naudiomode:i:1\r\nredirectclipboard:i:1\r\nalternate shell:s:${alternate}\r\nshell working directory:s:${path.dirname(executable)}\r\n`,{encoding:'utf16le'});
    const mstsc=path.join(process.env.WINDIR||'C:\\Windows','System32','mstsc.exe');
    const child=spawn(mstsc,[rdpPath],{detached:true,stdio:'ignore',windowsHide:false});child.on('error',()=>{});child.unref();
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
    if(workerMode){worker=new WorkerServer({store,runner,encrypt,decrypt,onChange:changed});await worker.start();}
    else remote=new RemoteCoordinator({store,encrypt,decrypt,onChange:changed});
    excel=new ExcelSync({store,dataDir,onChange:changed,script:app.isPackaged?path.join(base,'excel-bridge.ps1'):path.resolve(__dirname,'../scripts/excel-bridge.ps1')});
    sleepBlock=powerSaveBlocker.start('prevent-app-suspension');
    ipcMain.handle('kav:request',async(event,action,payload={})=>{
      if(event.sender!==window?.webContents)throw new Error('Nguồn yêu cầu không hợp lệ');
      try{
        let result;
        switch(action){
          case 'snapshot':return {ok:true,data:{...store.snapshot(),runtime:{workerMode,session:process.env.SESSIONNAME||'Windows',browserReady:fs.existsSync(browserPath()),workerHealth:remote?.health||{connected:true,message:'Worker đang lắng nghe trên máy này'},cpu:Math.round(os.loadavg()[0]),ram:Math.round((1-os.freemem()/os.totalmem())*100),paired:!!store.secret('pairing'),dataDir}}};
          case 'createOrder':{const order=store.createOrder(payload,encrypt);if(payload.run){store.enqueue(order.id);if(!testMode&&store.settings().execution==='rdp'&&!remote?.health.connected&&!workerMode)openRdp();await runner.tick();remote?.tick();}result=order;break;}
          case 'enqueue':store.enqueue(payload.id);if(!testMode&&store.settings().execution==='rdp'&&!remote?.health.connected&&!workerMode)openRdp();await runner.tick();remote?.tick();break;
          case 'jobAction':{const job=store.get('jobs',payload.id);if(!job)throw new Error('Không có tác vụ');if(job.dispatched&&!workerMode)await remote.action(payload.id,payload.action,payload.note);else await runner.action(payload.id,payload.action,payload.note);break;}
          case 'bindAccount':result=store.bindAccount(payload.id,payload,encrypt);break;
          case 'payment':store.payment(payload.id,payload.amount,payload.note);break;
          case 'payout':store.payout(payload.id,payload.type,payload.amount);break;
          case 'saveService':result=store.saveService(payload);break;
          case 'settings':{
            if(payload.execution&&payload.execution!==store.settings().execution&&store.all('jobs').some(j=>['running','starting','verifying','queued','paused','needs_attention'].includes(j.status)))throw new Error('Dừng hoặc hoàn tất các tác vụ trước khi đổi nơi chạy');
            result=store.updateSettings(payload);break;
          }
          case 'pair':if(!remote)throw new Error('Ghép nối trong app quản lý, không phải worker');await remote.pair(payload.code);break;
          case 'copyPairing':if(!worker)throw new Error('Mở bản worker trong RDP trước');clipboard.writeText(worker.pairing());result={copied:true};break;
          case 'openRdp':openRdp();break;
          case 'startWorker':{
            const args=app.isPackaged?['--worker']:[path.resolve(__dirname,'..'),'--worker'];
            const child=spawn(process.execPath,args,{detached:true,stdio:'ignore',windowsHide:false});child.unref();break;
          }
          case 'startup':{const args=workerMode?['--worker']:[];if(!app.isPackaged)args.unshift(path.resolve(__dirname,'..'));app.setLoginItemSettings({openAtLogin:!!payload.enabled,path:process.execPath,args});result=app.getLoginItemSettings();break;}
          case 'previewExcel':result=await excel.preview();break;
          case 'syncExcel':result=await excel.sync();break;
          case 'resolveConflict':await excel.resolve(payload.id,payload.side);break;
          case 'pickExcel':{const selected=await dialog.showOpenDialog(window,{title:'Chọn sổ kinh doanh',properties:['openFile'],filters:[{name:'Excel',extensions:['xlsx']}]});if(!selected.canceled)result=store.updateSettings({excelPath:selected.filePaths[0]});break;}
          case 'openFolder':await shell.openPath(payload.which==='app'?path.resolve(__dirname,'..'):dataDir);break;
          case 'backup':{const chosen=await dialog.showSaveDialog(window,{title:'Sao lưu dữ liệu',defaultPath:`KAV-Manager-${new Date().toISOString().slice(0,10)}.sqlite`});if(!chosen.canceled){store.flush();fs.copyFileSync(store.file,chosen.filePath);}break;}
          case 'tile':await runner.tile();break;
          default:throw new Error('Chức năng không tồn tại');
        }
        changed();return {ok:true,data:result};
      }catch(e){return {ok:false,error:String(e.message||e).slice(0,600)};}
    });
    openWindow();
    const iconPath=path.join(base,'extension','icons','icon48.png');tray=new Tray(fs.existsSync(iconPath)?nativeImage.createFromPath(iconPath):nativeImage.createEmpty());
    tray.setToolTip(workerMode?'KAV Worker đang chạy trong phiên này':'KAV Manager');tray.setContextMenu(Menu.buildFromTemplate([{label:'Mở KAV Manager',click:()=>window.show()},{label:'Thoát hoàn toàn',click:()=>app.quit()}]));tray.on('double-click',()=>window.show());
  }).catch(e=>{dialog.showErrorBox('Không mở được KAV Manager',e.message);app.exit(1);});
  app.on('before-quit',event=>{
    if(quitting)return;event.preventDefault();quitting=true;
    Promise.resolve().then(async()=>{remote?.close();excel?.close();await worker?.close();await runner?.shutdown();store?.close();if(sleepBlock!==undefined)powerSaveBlocker.stop(sleepBlock);tray?.destroy();app.exit(0);}).catch(()=>app.exit(1));
  });
}
