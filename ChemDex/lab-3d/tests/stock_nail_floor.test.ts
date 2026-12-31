import { afterEach, expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three';
import { platedNailScale } from '../src/science/metalSurfaceAppearance';
import { StockWorld } from '../src/physical/StockWorld';
import { stockContainer, stockGeometry } from '../src/physical/stockAdapter';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { vesselInterior } from '../src/science/vesselDimensions';
import { scenePointToSI } from '../src/science/sceneUnits';
import type { VesselState } from '../src/types/chemistry';

const worlds: StockWorld[] = [];
afterEach(() => worlds.splice(0).forEach(world => world.free()));


it.each([true,false])('keeps a slowly shrinking nail supported at the floor, plated=%s', async plated => {
  const formula = 'Fe (nail)';
  const vessel = { id:'nail', type:'beaker', capacity_ml:100, position:[0,1.04,0],
    volume_ml:30, mass_g:31, contents:[{formula,phase:'s',mass_g:1,moles:1/55.845},
      {formula:'H2O',phase:'l',mass_g:30,moles:30/18.015}], substances:[formula,'H2O'] } as VesselState;
  const world = await StockWorld.create();
  worlds.push(world);
  const container = stockContainer(vessel,false)!;
  const floor = scenePointToSI(vesselLocalToWorld(vessel,[0,vesselInterior(vessel.type).floorY,0]))[1];
  const vertices = stockGeometry(formula).getAttribute('position');
  let carrier = '';
  for (let frame=0; frame<480; frame++) {
    const mass = Math.pow(.998, Math.min(300,Math.max(0,frame-90)));
    vessel.contents[0] = {...vessel.contents[0], mass_g:mass, moles:mass/55.845};
    container.groups[0].mass_g = mass;
    const copper = plated ? (1-mass) * 63.546 / 55.845 : 0;
    if (carrier) container.groups[0].carrierCoatings = {[carrier]:{mass_g:copper,volume_ml:copper/8.96}};
    world.sync({containers:[container], contacts:[], spills:[]});
    const snapshot = world.advance(1/60,false);
    carrier = snapshot.grains[0].pose.id;
    expect(snapshot.escapes).toHaveLength(0);
    if (frame < 410) continue;
    const pose = snapshot.grains[0].pose;
    const rotation = new Quaternion(...pose.rotation);
    const gap = Math.min(...Array.from({length:vertices.count},(_,i)=>
      new Vector3().fromBufferAttribute(vertices,i).multiplyScalar(pose.scale_m * platedNailScale(mass,copper)).applyQuaternion(rotation).y
      + pose.position_m[1] - floor));
    expect(Math.abs(gap)).toBeLessThan(.0002);
  }
});
