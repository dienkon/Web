import {shared,readCloud,saveCloud} from './cloud.js';
export const defaults=[
 {title:'Đèn nhà còn sáng',photo:'',wish:'Chúc bạn một mùa Noel thật ấm. Đi xa đến đâu, mong bạn luôn có một ô cửa sáng đèn và một người đợi bạn về.'},
 {title:'Dưới trời cực quang',photo:'',wish:'Đêm Giáng sinh này, mong điều bạn vẫn lặng lẽ ước mỗi khi nhìn lên trời sẽ sớm thành sự thật.'},
 {title:'Chuyến đi mùa đông',photo:'',wish:'Chúc bạn một Giáng sinh đầy háo hức, một năm mới có thêm những chuyến đi và thật nhiều ảnh chụp chung.'},
 {title:'Đôi bạn người tuyết',photo:'',wish:'Mong Noel năm nay chúng mình vẫn được cười đến đỏ cả má vì những câu chuyện chỉ hai đứa mới hiểu.'},
 {title:'Hẹn mùa sao tới',photo:'',wish:'Chúc bạn đón Giáng sinh thật bình yên. Mong năm tới có nhiều đêm đẹp đến mức bạn muốn giữ lại như khoảnh khắc này.'}
];

const {sin,cos,random:R}=Math,tau=Math.PI*2;
function canvas(width,height=width){
 const c=document.createElement('canvas');c.width=width;c.height=height;return c.getContext('2d',{willReadFrequently:true})
}
function gradient(c,y,end,...colors){
 const g=c.createLinearGradient(0,y,0,end);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function mist(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'transparent');dot(c,x,y,r,g)
}
function pine(c,x,y,s,color,snow){
 c.fillStyle=color;c.fillRect(x-s*.012,y-s,s*.024,s);
 for(let j=0;j<31;j++){
  const a=j/31,b=y-s+s*a*.89,l=(.03+.22*a)*s*(.6+.45*R());
  for(let k of [-1,1]){
   c.beginPath();c.moveTo(x,b-s*.06);
   for(let i=1;i<=10;i++)c.lineTo(x+k*l*i/10,b+s*(i*.009+R()*.04));
   c.lineTo(x,b+s*.145);c.fillStyle=color;c.fill();
   if(snow){c.fillStyle=snow;for(let i=0;i<9;i++)c.fillRect(x+k*l*i/10,b+s*(i*.009+R()*.025),l*.18,s*.012)}
  }
 }
}

export function illustration(i){
 const c=canvas(512,596);
 c.fillStyle='#fff8e8';c.fillRect(0,0,512,596);c.beginPath();c.rect(22,22,468,458);c.clip();
 c.fillStyle=gradient(c,0,435,...[['#081a43','#375c8a','#ffba87'],['#021533','#006575','#98ecd4'],['#493455','#ef896f','#ffde94'],['#3e3579','#e78dbc','#ffccaa'],['#080b2b','#331e68','#fa658c']][i]);c.fillRect(0,0,512,512);
 if(i===1)for(let j=0;j<512;j++){
  let y=150+44*sin(j/76)+18*cos(j/42);
  c.fillStyle=gradient(c,y-180,y+10,'#0088ff00','#26efc959','#8dffbcbe','#a5fbcd00');c.fillRect(j,y-180,2,190)
 }
 const x=[350,166,365,132,395][i];
 mist(c,x,135,112,'#ffdf96aa');dot(c,x,135,i===2?56:35,'#fff3c0');
 for(let a=0;a<160;a++)dot(c,R()*512,R()*300,R()*2,'#fff');
 for(let k=0;k<3;k++){
  for(let j=0;j<6;j++){
   const x=j*105+R()*40,y=165+k*48+R()*85;
   c.fillStyle=['#708aa4','#385374','#183357'][k];c.beginPath();c.moveTo(x,y);c.lineTo(x-205,y+190);c.lineTo(x+205,y+190);c.fill();
   c.fillStyle='#e0efff';c.beginPath();c.moveTo(x,y);c.lineTo(x-67,y+62);c.lineTo(x-20,y+36);c.lineTo(x-6,y+50);c.lineTo(x+8,y+23);c.lineTo(x+48,y+44);c.fill()
  }
 }
 c.fillStyle=gradient(c,340,490,'#e0f3ff','#7398c0');c.fillRect(0,345,512,155);
 for(let j=0;j<40;j++)pine(c,R()*512,355+R()*28,35+R()*84,'#102945','#b2d9ee');
 if(i===0){
  c.fillStyle='#923632';c.fillRect(165,329,165,82);
  c.fillStyle='#581f26';c.beginPath();c.moveTo(143,339);c.lineTo(217,266);c.lineTo(306,266);c.lineTo(349,339);c.fill();
  c.fillStyle='#fff';c.beginPath();c.moveTo(143,339);c.lineTo(217,257);c.lineTo(306,257);c.lineTo(350,328);c.lineTo(260,328);c.lineTo(217,278);c.fill();
  for(let x of [189,261,295]){c.fillStyle='#ffdf78';c.fillRect(x,355,20,30);mist(c,x+10,370,46,'#ffa126cc')}
 }else if(i===1){
  c.fillStyle='#337593';c.beginPath();c.moveTo(233,360);c.bezierCurveTo(450,393,72,406,325,500);c.lineTo(110,500);c.bezierCurveTo(20,410,415,395,233,360);c.fill()
 }else if(i===3){
  for(const [x,y,s] of [[202,375,1],[330,394,.68]]){
   c.save();c.translate(x,y);c.scale(s,s);
   dot(c,0,0,72,'#e6f4ff');dot(c,0,-96,52,'#fff');
   c.fillStyle='#213150';c.fillRect(-56,-134,112,12);c.fillRect(-38,-188,76,60);
   c.fillStyle=x===202?'#d7284a':'#138995';c.fillRect(-47,-60,94,20);c.fillRect(17,-55,21,80);
   for(const a of [-17,17])dot(c,a,-103,5,'#162343');
   for(const b of [-19,9,37])dot(c,-4,b,6,'#2e3250');
   c.fillStyle='#f87924';c.beginPath();c.moveTo(0,-95);c.lineTo(33,-82);c.lineTo(0,-80);c.fill();c.restore()
  }
 }else if(i===4){
  for(const [x,y,color] of [[182,140,'#ffe28d'],[320,207,'#ff9fd3'],[95,264,'#6dfff4']]){
   mist(c,x,y,94,color+'55');
   for(let a=0;a<36;a++)for(let j=2;j<13;j++){
    const l=j*(5+2*sin(a*37));
    dot(c,x+l*cos(a*tau/36),y+l*sin(a*tau/36)+l*l*.002,2.2-j*.09,color)
   }
  }
  for(let x of [225,288]){
   dot(c,x,327,25,'#151328');c.fillStyle='#151328';c.beginPath();c.roundRect(x-32,345,64,111,27);c.fill();
   c.fillStyle=x===225?'#de3056':'#ffbd57';c.fillRect(x-25,346,50,10)
  }
 }else{
  c.save();c.translate(236,254);c.rotate(-.29);c.fillStyle='#1d2437';c.fillRect(-300,-85,650,6);c.fillRect(0,-85,7,91);c.rotate(.29);c.fillStyle='#ba2228';c.beginPath();c.roundRect(-62,0,124,104,22);c.fill();c.fillStyle='#192940';for(let a=-50;a<50;a+=37)c.fillRect(a,15,30,46);c.restore()
 }
 for(let j=0;j<12;j++)pine(c,j%2?R()*115:402+R()*100,420+R()*93,100+R()*205,'#091c36','#c5e4ff');
 for(let j=0;j<190;j++)dot(c,R()*512,R()*480,R()*3,'#fffc');
 const ctx=canvas(512,596);ctx.drawImage(c.canvas,0,0);ctx.font='italic 54px Georgia, serif';ctx.textAlign='center';ctx.fillStyle='#1d2c41';ctx.fillText(['Merry & Bright','Winter Wishes','Joy / 2026','Snow Friends','A New Beginning'][i],256,555);
 return ctx.canvas
}

function database(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('christmas-atelier:'+new URL('.',location.href).pathname,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('cards');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>resolve(req.result)
 })
}
export async function loadMemories(){
 if(shared)return readCloud(defaults);
 const db=await database();
 const tx=db.transaction('cards'),req=tx.objectStore('cards').getAll();
 return new Promise((resolve,reject)=>{
  tx.oncomplete=()=>{db.close();const items=structuredClone(defaults);for(const {id,...card} of req.result)items[id]=card;resolve(items)};
  tx.onabort=()=>reject(tx.error)
 })
}
export async function saveCard(id,card){
 if(shared)return saveCloud(id,card);
 return saveDraft([[id,card]])
}
export async function saveDraft(entries){
 const db=await database();
 const tx=db.transaction('cards','readwrite');
 for(const [id,card] of entries)tx.objectStore('cards').put({id,...card},id);
 return new Promise((resolve,reject)=>{
  tx.oncomplete=()=>{db.close();resolve()};
  tx.onabort=()=>reject(tx.error)
 })
}
