import { GRAVITY_M_S2, SCENE_GRAVITY } from './sceneUnits';

export type SurfaceTilt = {x:number; z:number; vx:number; vz:number};

// First lateral mode of an upright circular cylinder. For tapered vessels the
// free-surface radius gives a local approximation. No capillary modes or CFD.
// https://repo.lib.tut.ac.jp/record/1920/files/k717.pdf#page=68 (5.1)
export function sloshFrequency(radiusM:number, depthM:number) {
  if (!(radiusM>0 && depthM>0) || !Number.isFinite(radiusM+depthM)) return 0;
  const k=1.84118378/radiusM;
  return Math.sqrt(GRAVITY_M_S2*k*Math.tanh(k*depthM));
}

// Integrate two horizontal components together. The steady free surface is
// perpendicular to apparent gravity. Damping and the slope limit are visual
// safeguards for rapid pointer input, not calibrated material properties.
export function advanceSurfaceTilt(s:SurfaceTilt, dt:number, ax:number, az:number, radiusM:number, depthM:number) {
  if (!(dt>0) || !Number.isFinite(dt)) return;
  if (!(radiusM>0 && depthM>0) || !Number.isFinite(radiusM+depthM+ax+az)) {
    s.x=s.z=s.vx=s.vz=0;
    return;
  }
  if (!(ax||az||s.x||s.z||s.vx||s.vz)) return;
  const omega=sloshFrequency(radiusM,depthM);
  const alpha=omega*.24, w=omega*Math.sqrt(1-.24*.24);
  const decay=Math.exp(-alpha*dt), a=decay*Math.cos(w*dt), b=decay*Math.sin(w*dt)/w;
  const factor=-1/Math.max(SCENE_GRAVITY,Math.hypot(ax,az)/.32);
  const tx=ax*factor, tz=az*factor, x=s.x-tx, z=s.z-tz;
  s.x=tx+(a+alpha*b)*x+b*s.vx;
  s.z=tz+(a+alpha*b)*z+b*s.vz;
  s.vx=(a-alpha*b)*s.vx-omega*omega*b*x;
  s.vz=(a-alpha*b)*s.vz-omega*omega*b*z;
  const slope=Math.hypot(s.x,s.z);
  if (slope>.45) {
    s.x*=.45/slope;
    s.z*=.45/slope;
    const outward=Math.max(0,s.vx*s.x+s.vz*s.z)/(.45*.45);
    s.vx-=outward*s.x;
    s.vz-=outward*s.z;
  } else if (!ax && !az && slope<1e-5 && Math.hypot(s.vx,s.vz)<1e-4) {
    // Snap only subpixel residual motion so the liquid-plane cache is reusable.
    s.x=s.z=s.vx=s.vz=0;
  }
}

// The disk centre is offset along its normal. Projection onto the horizontal
// plane contracts in one direction by |normal.y|. Near horizontal normals,
// use the bounding sphere instead, since the centre is the closest plane
// point to the vessel origin.
export function surfaceDiskRadius(radius:number, halfExtent:number, normalY:number, offset:number, wave:number) {
  const sphere=Math.hypot(radius,halfExtent);
  const c=Math.min(1,Math.abs(normalY));
  if(c<1e-6)return sphere;
  const shift=Math.sqrt(1-c*c)*(Math.abs(offset)+wave);
  return Math.min(sphere,(radius+shift)/c);
}
