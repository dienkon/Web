import {watchInterruption} from './watchInterruption';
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
      if(!r.width||!r.height)continue;
      const d=Math.hypot(ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2);
      if(d<best){best=d;found=btn}
    }
    if(hot!==found){hot?.classList.remove('is-near');hot=found;hot?.classList.add('is-near')}
  }
  let active=true;
  function clear(){
    if(!active)return;
    active=false;
    hot?.classList.remove('is-near');hand.drag=null;
    window.removeEventListener('pointermove',move,{capture:true});
    window.removeEventListener('pointerup',release,{capture:true});
    unsubscribe();
    onEnd();
  }
  function release(ev:PointerEvent){
    if(!active||ev.pointerId!==pointer)return;
    move(ev);
    const id=hot?.getAttribute(attribute);
    clear();
    if(id)insert(id);
  }
  window.addEventListener('pointermove',move,{capture:true});
  window.addEventListener('pointerup',release,{capture:true});
  const unsubscribe=watchInterruption(clear,e.pointerId);
  return clear;
}
