const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kav',{
  invoke:(action,payload)=>ipcRenderer.invoke('kav:request',action,payload),
  subscribe:fn=>{const listener=()=>fn();ipcRenderer.on('kav:changed',listener);return()=>ipcRenderer.removeListener('kav:changed',listener);}
});
