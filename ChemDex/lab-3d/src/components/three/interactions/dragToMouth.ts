export function dragToMouth(e:PointerEvent,hand:{drag:{x:number;y:number}|null},
  attribute:string,insert:(id:string)=>void,onEnd:()=>void){
  const selector='['+attribute+']';
  const pointer=e.pointerId;
  hand.drag={x:e.clientX,y:e.clientY};
  let hot:HTMLElement|undefined;
  function move(ev:PointerEvent){
    if(ev.pointerId!==pointer||!hand.drag)return;
    hand.drag.x=ev.clientX;hand.drag.y=ev.clientY;
    let best=53;
    let found:HTMLElement|undefined;
    for(const btn of document.querySelectorAll<HTMLElement>(selector)){
      const r=btn.getBoundingClientRect();
      if(!r.width)continue;
      const d=Math.hypot(ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2);
      if(d<best){best=d;found=btn}
    }
    if(hot!==found){hot?.classList.remove('is-near');hot=found;hot?.classList.add('is-near')}
  }
  function clear(){
    hot?.classList.remove('is-near');hand.drag=null;onEnd();
    window.removeEventListener('pointermove',move,true);
    window.removeEventListener('pointerup',release,true);
    window.removeEventListener('pointercancel',clear,true);
    window.removeEventListener('blur',clear);
  }
  function release(ev:PointerEvent){
    if(ev.pointerId!==pointer)return;
    move(ev);
    const id=hot?.getAttribute(attribute);
    clear();
    if(id)insert(id);
  }
  window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',release,true);
  window.addEventListener('pointercancel',clear,true);
  window.addEventListener('blur',clear);
  return clear;
}
