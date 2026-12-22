// Private links use fragments so credentials aren't part of Pages requests.
const params=new URLSearchParams(location.hash.slice(1));
const [owner,reader,preset]=(params.get('manage')||'').split('.');
export const viewer=reader||params.get('view');
export const admin=!!(owner&&reader&&preset);
export const shared=admin||params.has('view')||params.has('manage');
export function shareLink(){
 return new URL('./#view='+viewer,location.href).href
}
async function rpc(name,params){
 const res=await fetch('https://yfujzgntvafnallqmtvs.supabase.co/rest/v1/rpc/atelier_'+name,{
  method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_oIaAktQKL7NwrtzaR6SuWA_PuzNvKul'},
  body:JSON.stringify(params),signal:AbortSignal.timeout(16000)
 });
 if(!res.ok)throw Error('Không thể kết nối kho kỷ niệm');
 return res.json()
}
async function key(){
 if(!/^[a-f0-9]{64}$/.test(viewer))throw Error('Link không hợp lệ');
 const bytes=Uint8Array.from(viewer.match(/../g),n=>parseInt(n,16));
 return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
}
async function upload(data){
 const src=await (await fetch(data)).arrayBuffer();
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),src);
 const form=new FormData();
 const payload=await new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result.split(',')[1]);
  reader.onerror=reject;
  reader.readAsDataURL(new Blob([iv,cipher]))
 });
 form.append('file',new Blob([JSON.stringify({version:1,payload})],{type:'application/json'}),'memory.json');
 form.append('upload_preset',preset);
 const res=await fetch('https://api.cloudinary.com/v1_1/wmhlc35i/raw/upload',{method:'POST',body:form,signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error('Tải ảnh thất bại');
 return (await res.json()).secure_url
}
async function decrypt(url){
 if(!url.startsWith('https://res.cloudinary.com/wmhlc35i/raw/upload/'))throw Error('Ảnh không hợp lệ');
 const res=await fetch(url,{signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('Ảnh không khả dụng');
 const {payload}=await res.json();
 const data=Uint8Array.from(atob(payload),c=>c.charCodeAt(0)).buffer;
 const jpeg=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},await key(),data.slice(12));
 return URL.createObjectURL(new Blob([jpeg],{type:'image/jpeg'}))
}
export async function readCloud(defaults){
 const cards=structuredClone(defaults);
 const result=await rpc('read',{pass:admin?owner:viewer});
 await Promise.all(Object.entries(result).map(async ([id,item])=>{
  cards[id]={...item,remote:item.photo,photo:item.photo?await decrypt(item.photo):''}
 }));
 return cards
}
export async function saveCloud(idx,item){
 if(!admin)throw Error('Chỉ chủ trang được sửa');
 const {title,wish}=item;
 const photo=item.photo.startsWith('data:')?await upload(item.photo):item.photo?item.remote:'';
 if(photo&&photo!==item.remote)URL.revokeObjectURL(await decrypt(photo));
 await rpc('save',{pass:owner,idx,item:{title,wish,photo}});
 item.remote=photo
}
