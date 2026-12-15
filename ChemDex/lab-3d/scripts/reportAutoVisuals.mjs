// Run after auditAutoVisuals.mjs. Keep the offline report portable, even on file://.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir = process.env.AUDIT_DIR || 'artifacts/auto-visual';
const read = file => fs.readFileSync(path.join(dir,file));
const catalog = JSON.parse(read('catalog.json'));
assert.equal(new Set(catalog.map(item => item.id)).size, catalog.length);
const output=path.join(dir,'ChemDex-'+catalog.length+'.html');
const rows=catalog.map(({id,title,category,eq,after})=>{
  const record=JSON.parse(read(id+'.json'));
  assert.equal(record.length,4,id);
  const frames=record.map(({phase,t},i)=>{
    const jpeg=read(id+'-'+i+'.jpg');
    assert.equal(jpeg.readUInt16BE(),0xffd8,id);
    assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9,id);
    return [phase,Number(t.toFixed(1)),jpeg.toString('base64')];
  });
  return {id,title,category:category.replace('Ngậm water','Ngậm nước'),eq,solid:after.precipitate?.substance,frames};
});
fs.writeFileSync(output,`<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ChemDex · Nhật ký quan sát 3D</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1823;color:#eaf4fa;font:16px/1.5 system-ui,sans-serif}
main{max-width:1480px;margin:auto;padding:24px clamp(12px,3vw,52px)}
h1,h2,p,figure{margin:0}h1{font-size:clamp(24px,3vw,42px);line-height:1.3;margin:6px 0}
h2{font-size:19px}header{padding:16px 0}p,figcaption{color:#b0c4d8}strong{color:#68e5c5}
nav,footer{display:flex;gap:10px;flex-wrap:wrap;align-items:center;background:#0c1823;padding:12px 0}
nav{position:sticky;top:0;z-index:2;border-bottom:1px solid #284155}
input,select,button{color:inherit;border-radius:9px;border:1px solid #416179;background:#1d3549;padding:10px 13px;font:inherit}
input{flex:1;min-width:180px}button,select{cursor:pointer}button:hover{border-color:#68e5c5}button:disabled{opacity:.45}
article{padding:18px 0;border-bottom:1px solid #284155}section{display:grid;gap:10px;grid-template-columns:repeat(4,1fr);margin-top:12px}
figure button{display:block;width:100%;padding:0;overflow:hidden;background:#304356}img{display:block;width:100%;aspect-ratio:16/9}
figcaption,article p{font-size:14px;margin-top:5px}article p{overflow-wrap:anywhere}small{color:#86b3cc}
dialog{padding:12px;background:#101f30;color:white;border:1px solid #588097;border-radius:14px;width:min(94vw,980px)}
dialog::backdrop{background:#020a12dc}dialog button{float:right;margin-top:8px}
@media(max-width:820px){section{grid-template-columns:repeat(2,1fr)}nav{position:static}}
</style><main>
<header><strong>CHEMDEX　/　PHÒNG THÍ NGHIỆM 3D</strong>
<h1>Nhật ký quan sát · ${rows.length} thí nghiệm</h1>
<p>${rows.length*4} ảnh chụp trong quá trình hiệu chỉnh. Một số ảnh còn cảnh bàn cũ. Bấm vào ảnh để xem lớn.</p>
<p>Thời gian tính theo đồng hồ mô phỏng. Các phản ứng nhanh có thể đã kết thúc ở nhiều mốc liên tiếp.</p></header>
<nav><input type="search" placeholder="Tìm tên, công thức hoặc mã thí nghiệm" aria-label="Tìm thí nghiệm">
<select aria-label="Nhóm thí nghiệm"><option value="">Tất cả các nhóm</option></select><strong id="total"></strong></nav>
<div id="results"></div><footer><button id="prev">← Trước</button><span></span><button id="next">Tiếp →</button></footer>
<dialog><img alt=""><button>Đóng</button><p></p></dialog></main>
<script>
const data=${JSON.stringify(rows).replaceAll('<','\\u003c')};
const $=key=>document.querySelector(key), dialog=$('dialog'), input=$('input'), select=$('select');
const stages={prepare:'Chuẩn bị',dose:'Thêm chất',return:'Đặt lại dụng cụ',react:'Phản ứng',condition:'Tạo điều kiện',observe:'Quan sát',settle:'Lắng',cool:'Làm nguội',complete:'Kết thúc'};
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f\\s]/g,'').replaceAll('đ','d');
const add=(parent,tag,text='')=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
for(const group of new Set(data.map(item=>item.category)))add(select,'option',group);
const size=10;
let page=0;
function render(){
 const found=data.filter(x=>(!select.value||select.value===x.category)&&norm([x.id,x.title,x.eq,x.solid].join(' ')).includes(norm(input.value)));
 $('#total').textContent=found.length+' / '+data.length;
 const results=$('#results'); results.replaceChildren();
 const count=Math.max(1,Math.ceil(found.length/size));
 $('footer span').textContent='Trang '+(page+1)+' / '+count;
 $('#prev').disabled=!page; $('#next').disabled=page+1>=count;
 if(!found.length)add(results,'p','Không có thí nghiệm phù hợp.');
 for(const row of found.slice(page*size,page*size+size)){
   const card=add(results,'article');
   add(card,'small',row.category+'　·　'+row.id);
   add(card,'h2',row.title);
   if(row.eq)add(card,'p',row.eq.replaceAll('->','→'));
   const section=add(card,'section');
   row.frames.forEach(([phase,t,src],i)=>{
     const fig=add(section,'figure'),button=add(fig,'button'),img=add(button,'img');
     const caption=(i+1)+' · '+(stages[phase]||phase)+' · '+t+' s';
     add(fig,'figcaption',caption);
     img.alt=row.title+' · '+caption;img.loading='lazy';img.src='data:image/jpeg;base64,'+src;
     button.onclick=()=>{$('dialog img').src=img.src;$('dialog p').textContent=img.alt;dialog.showModal()};
   });
 }
}
$('dialog button').onclick=()=>dialog.close();
function turn(n){page=n;render();scrollTo(0,0)}
input.oninput=select.onchange=()=>turn(0);
$('#next').onclick=()=>turn(page+1);$('#prev').onclick=()=>turn(page-1);render();
</script></html>`);
console.log(output,rows.length,'experiments',fs.statSync(output).size,'bytes');
