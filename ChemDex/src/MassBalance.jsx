import {useRef, useState} from "react";
import "./mass-balance.css";
const label = g => g>=1000 ? (g/1000).toLocaleString("vi")+" kg" : g+" g";
export default function MassBalance(){
  const [pans,set]=useState([[1000,1000],[1000]]);
  const [weight,pick]=useState(500);
  const drag=useRef();
  const [left,right]=pans.map(values=>values.reduce((a,b)=>a+b,0));
  const tilt=Math.max(-1,Math.min(1,(right-left)/1000));
  function place(side,g){
    set(prev=>prev.map((items,i)=>i!==side?items:g?items.length<6?[...items,g]:items:items.slice(0,-1)));
  }
  function start(e,g){
    const b=e.currentTarget;
    b.setPointerCapture(e.pointerId);
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,g};
    pick(g);
  }
  function move(e){
    const d=drag.current;
    if (e.pointerId!==d?.id) return;
    e.currentTarget.style.transform="translate("+(e.clientX-d.x)+"px,"+(e.clientY-d.y)+"px)";
  }
  function release(e){
    e.currentTarget.style.transform="";
    const d=drag.current;
    drag.current=null;
    if (e.pointerId!==d?.id || e.type!=="pointerup")return;
    const side=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.hasAttribute("data-pan"))?.dataset.pan;
    if(side!=null)place(Number(side),d.g);
  }
  return <section className="mass-demo">
    <header><strong>Cân khối lượng</strong><button onClick={()=>set([[],[]])}>Đặt lại</button></header>
    <div className="beam-scene" style={{"--tilt":tilt}}>
      <div className="beam-axis"/><div className="beam-arm"/>
      {pans.map((items,i)=><button type="button" data-pan={i} key={i} aria-label={"Thêm "+label(weight)+" vào đĩa "+(i?"phải":"trái")} disabled={items.length>=6}
        style={{"--side":i?1:-1}} onClick={()=>place(i,weight)}>
        <span className="weights">{items.map((g,n)=><i key={n} style={{height:14+g/80}}>{g}</i>)}</span>
        <b>{label(i?right:left)}</b>
      </button>)}
    </div>
    <div className="beam-result"><button disabled={!left} onClick={()=>place(0)}>− Trái</button>
      <output>{left===right?"Cân bằng":(left>right?"Trái":"Phải")+" hơn "+label(Math.abs(left-right))}</output>
      <button disabled={!right} onClick={()=>place(1)}>− Phải</button></div>
    <p>Kéo quả cân lên đĩa hoặc chọn rồi chạm đĩa. Mỗi đĩa tối đa 6 quả.</p>
    <div className="beam-controls">{[100,200,500,1000].map(g=><button key={g} aria-pressed={weight===g}
      onClick={()=>pick(g)} onPointerDown={e=>start(e,g)} onPointerMove={move} onPointerUp={release} onPointerCancel={release}>{g} g</button>)}</div>
    <button className="mass-apply" onClick={()=>{
      const el=document.getElementById("mass");
      el.value=String(left);
      el.dispatchEvent(new Event("input",{bubbles:true}));
      el.focus();
    }}>Dùng {left} g ở đĩa trái để tính số mol ↓</button>
  </section>
}
