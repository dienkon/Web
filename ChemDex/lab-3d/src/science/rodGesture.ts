/** Shortest signed rotation in screen coordinates. Ignore centre crossings and jumps. */
export function rodStep(x:number,y:number,previous:number|null,elapsedMs:number) {
  const radius=Math.hypot(x,y);
  if(!Number.isFinite(radius)||radius<18||radius>116)return {angle:null,delta:0,drive:0};
  const angle=Math.atan2(y,x);
  if(previous===null||elapsedMs<=0||elapsedMs>240)return {angle,delta:0,drive:0};
  const d=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous));
  const delta=Math.abs(d)>Math.PI/2?0:d;
  return {angle,delta,drive:Math.min(1,Math.abs(delta)*1000/Math.max(8,elapsedMs)/9)};
}
