// Model setting, not a calibrated valve. A quadratic curve gives the first
// quarter-turn finer control near the end point. Zero is a closed valve.
export const MIN_BURETTE_FLOW = .01;
export function stopcockFlow(degrees:number){
  if(!Number.isFinite(degrees)||degrees<=0)return 0;
  const fraction=Math.min(1,degrees/90);
  return Math.round((MIN_BURETTE_FLOW+(2-MIN_BURETTE_FLOW)*fraction*fraction)*1000)/1000;
}
export function stopcockAngle(flow:number){
  if(!Number.isFinite(flow)||flow<=0)return 0;
  return Math.max(1,90*Math.sqrt(Math.max(0,(Math.min(2,flow)-MIN_BURETTE_FLOW)/(2-MIN_BURETTE_FLOW))));
}

/** Metered drops on the simulation clock. This class owns timing only: the
 * receipt callback is the sole owner of liquid removal and acceptance. */
export class BuretteFlowClock {
  private pending_ml = 0;
  get formingVolume(){return Math.min(.05,this.pending_ml)}
  public step(dt: number, enabled: boolean, flow_ml_s: number, available_ml: number, dispense: (age_s: number) => number): number {
    if (!enabled || !Number.isFinite(flow_ml_s) || flow_ml_s <= 0 || !Number.isFinite(available_ml) || available_ml <= 0) {
      this.pending_ml = 0; return 0;
    }
    if (!Number.isFinite(dt) || dt <= 0) return 0;
    this.pending_ml += dt * flow_ml_s;
    let moved = 0;
    for (let n = 0; n < 64 && available_ml > 1e-12; n++) {
      const dose = Math.min(0.05, available_ml);
      if (this.pending_ml + 1e-12 < dose) break;
      // The volume crossed this event's interval earlier in the accepted frame.
      // Preserve that age so a slow frame does not stack every new drop at tip.
      const receipt = dispense(Math.max(0, (this.pending_ml - dose) / flow_ml_s));
      if (!Number.isFinite(receipt) || receipt <= 0) { this.pending_ml = 0; break; }
      this.pending_ml = Math.max(0, this.pending_ml - receipt);
      available_ml = Math.max(0, available_ml - receipt); moved += receipt;
    }
    if (available_ml <= 1e-12) this.pending_ml = 0;
    return moved;
  }
}
