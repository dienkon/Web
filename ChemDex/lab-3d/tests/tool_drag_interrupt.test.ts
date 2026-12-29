import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {dragToMouth} from '../src/components/three/interactions/dragToMouth';

const pointer = (type:string, pointerId=1) => Object.assign(new Event(type), {
  pointerId, clientX:20, clientY:20,
}) as PointerEvent;
beforeEach(() => {
  const target = {
    getBoundingClientRect: () => ({left:0, top:0, width:40, height:40}),
    classList:{add:vi.fn(), remove:vi.fn()}, getAttribute:()=> 'flask'
  };
  vi.stubGlobal('window',new EventTarget());
  vi.stubGlobal('document',Object.assign(new EventTarget(),{
    hidden:false, querySelectorAll:()=>[target]
  }));
});
afterEach(()=>vi.unstubAllGlobals());

function drag() {
  const insert=vi.fn(), end=vi.fn(), hand={drag:null};
  const cancel=dragToMouth(pointer('pointerdown'),hand,'data-rod-target',insert,end);
  window.dispatchEvent(pointer('pointermove'));
  return {insert,end,hand,cancel};
}

test('a second touch cannot cancel or complete a tool placement',()=>{
  const {end,insert}=drag();
  window.dispatchEvent(pointer('pointercancel',2));
  window.dispatchEvent(pointer('pointerup',2));
  expect(end).not.toHaveBeenCalled();
  window.dispatchEvent(pointer('pointerup'));
  expect(insert).toHaveBeenCalledWith('flask');
  expect(end).toHaveBeenCalledTimes(1);
});

test.each(['Escape','lostpointercapture','pointercancel','blur','pagehide','hidden'])(
  '%s cancels placement and ignores late release', reason=>{
    const {end,insert,hand,cancel}=drag();
    if(reason==='hidden'){
      Object.assign(document,{hidden:true});
      document.dispatchEvent(new Event('visibilitychange'));
    } else if(reason==='Escape') window.dispatchEvent(Object.assign(new Event('keydown'),{key:reason}));
    else window.dispatchEvent(pointer(reason));
    expect(hand.drag).toBeNull();
    window.dispatchEvent(pointer('pointerup'));
    cancel();
    expect(insert).not.toHaveBeenCalled();
    expect(end).toHaveBeenCalledTimes(1);
  }
);
