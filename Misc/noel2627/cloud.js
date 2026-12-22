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

export const treeLink=params.get('tree');
const settingsKey='atelier-settings:'+new URL('.',location.href).pathname;
export function personalStyle(){
 try{return JSON.parse(localStorage.getItem(settingsKey))||{}}catch{return {}}
}
export function saveStyle(settings){localStorage.setItem(settingsKey,JSON.stringify(settings))}
async function bundleKey(raw){
 return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
}
async function compressPhoto(url){
 if(!url)return '';
 const img=new Image();img.src=url;await img.decode();
 const c=document.createElement('canvas');
 for(const max of [1050,800,600,420]){
  const scale=Math.min(1,max/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const data=c.toDataURL('image/jpeg',.78);
  if(data.length<260000)return data
 }
 throw Error('photo')
}
export async function publishTree(style,items){
 const cards=[];
 for(const {title,wish,photo} of items)cards.push({title,wish,photo:await compressPhoto(photo)});
 const data=new TextEncoder().encode(JSON.stringify({style,cards}));
 const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await bundleKey(raw),data);
 const payload_text=await new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;
  reader.readAsDataURL(new Blob([iv,cipher]))
 });
 const id=await rpc('publish',{payload_text});
 return new URL('./#tree='+id+'.'+Array.from(raw,x=>x.toString(16).padStart(2,'0')).join(''),location.href).href
}
export async function openTree(token=treeLink){
 const [tree_id,hex]=token.split('.');
 if(!/^[a-f0-9]{64}$/.test(hex))throw Error('link');
 const raw=Uint8Array.from(hex.match(/../g),v=>parseInt(v,16));
 const bytes=Uint8Array.from(atob(await rpc('open',{tree_id})),x=>x.charCodeAt(0));
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await bundleKey(raw),bytes.slice(12));
 const data=JSON.parse(new TextDecoder().decode(plain));
 if(data.cards.length!==5||data.cards.some(x=>typeof x.title!=='string'||typeof x.wish!=='string'||typeof x.photo!=='string'||(x.photo&&!x.photo.startsWith('data:image/jpeg;base64,'))))throw Error('invalid');
 return data
}
