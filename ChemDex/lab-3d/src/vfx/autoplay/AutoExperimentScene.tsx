import { BenchTools } from './BenchTools';
import { MeteredBurette, ContrastCard } from './WetApparatus';
import { CopperBasin } from './CopperBasin';
import type { MovieCapture } from './AutoMovie';
import type { ObservationPhotos } from './observationPhotos';
import { AutoLaboratory, ReceiverScale } from './AutoLaboratory';
import { AutoProductEffects, dryHeating } from './AutoProductEffects';
import { oxideAerosols } from '../solidAerosolVisuals';
import { liveBurns } from '../observations/observations';
import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { AutoExperiment, AUTO_TIMING, donorHome } from './AutoExperiment';
import { createVesselLatheGeometry, getGlassMaterials } from '../materials/glass';
import { liquidGeometry, vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { GasCloudLayer } from '../particles/GasPlume';
import { GAS_FUME_TABLE } from '../catalog/gasTable';
import { AutoSolidDonor, AutoSolidFlights, AutoSolidSpatulaDonor } from './AutoSolidContents';
import { getLessonDefinition } from '../../lesson/catalog';
import { useQualityStore } from '../quality';
import { useRenderDpr } from '../../render/renderResolution';
import { FrameTelemetry } from '../../render/FrameTelemetry';
import { ShaderPrewarmer } from '../../render/ShaderPrewarmer';
import { getSoftParticleTexture } from '../textures';
import { getVesselProfile } from '../../pour/physics/profiles';
import { solveLevel } from '../../pour/physics/retained';
import { AutoGasApparatus, AutoGasReceiver } from './AutoGasApparatus';
import { gasSourceHome, gasVolumeMl } from './gasDelivery';
import { dropFlightPosition, dropRadius, AUTO_DROPPER_TIP_LOCAL_Y, AUTO_DROPPER_SCALE } from '../../handling/dropFlight';
import { vesselBodyTransform } from '../../science/vesselScale';
import { receiverLipWorld, receiverSurfaceWorld } from './receiverFrame';
import { RealisticLiquid } from '../materials/liquid';
import { SolidContentsRenderer } from '../../components/three/SolidContentsRenderer';
import { VesselPhysicalEffects } from '../../components/three/Vessels';
import { SharedVesselTransientEffects } from '../SharedVesselTransientEffects';
import { PhysicalSimulationRenderer } from '../../simulation/render/PhysicalSimulationRenderer';
import { VesselVisualProvider, useVesselVisualState } from '../../simulation/render/VesselVisualContext';
import { createAutoVisualRuntime } from './autoVisualRuntime';
import { registerVesselBody } from '../../simulation/render/vesselBodyFrames';

const gasSpecies = [...Object.entries(GAS_FUME_TABLE).filter(([s, v]) => s !== 'H2O' && v.visible).map(([s]) => s), ...oxideAerosols];
const cameraPoses: Record<string, [[number, number, number], [number, number, number]]> = {
  wide: [[5.8, 4.3, 8.5], [-0.8, 1.1, 0]], transfer: [[4.2, 3.7, 6.1], [-0.5, 1.7, 0]],
  close: [[3.4, 2.7, 5.3], [0, 0.95, 0]], surface: [[3.1, 4.3, 4.6], [0, 1.5, 0]],
};
function ChemicalLabel({ text, position }: { text: string; position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 384; canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'; ctx.beginPath(); ctx.roundRect(2, 2, 380, 92, 18); ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.font = '700 30px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 192, 48, 350);
    const result = new THREE.CanvasTexture(canvas); result.colorSpace = THREE.SRGBColorSpace; return result;
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite position={position} scale={[1.25, 0.31, 1]} renderOrder={12}><spriteMaterial map={texture} transparent depthWrite={false} /></sprite>;
}
function Glass({ children, small = false }: { children?: React.ReactNode; small?: boolean }) {
  const tier = useQualityStore(s => s.effectiveTier);
  const segments = tier === 'potato' || tier === 'low' ? 24 : 48;
  const geometry = useMemo(() => createVesselLatheGeometry(small ? 'flask' : 'beaker', segments), [small, segments]);
  // The opaque low-tier glass hides the experiment; these cached materials
  // use a single transparent surface pass without refraction render targets.
  const glass = getGlassMaterials(tier === 'potato' || tier === 'low' ? 'medium' : tier);
  useEffect(() => () => { geometry.outer.dispose(); geometry.inner.dispose(); }, [geometry]);
  return <group><mesh geometry={geometry.inner} material={glass.back} renderOrder={8} dispose={null} />
    {children}<mesh geometry={geometry.outer} material={glass.front} renderOrder={9} dispose={null} /></group>;
}
function DonorLiquid({ experiment: e, index }: { experiment: AutoExperiment; index: number }) {
  const root = useRef<THREE.Group>(null), surface = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Mesh>(null), cache = useRef({ fraction: -1, tilt: -1, c: 0 });
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);
  const clips = useMemo(() => [plane], [plane]);
  const geometry = useMemo(() => {
    const profile = getVesselProfile('flask');
    return new THREE.LatheGeometry([...(profile.contour ?? []).map(([r, y]) => new THREE.Vector2(r, y)), new THREE.Vector2(0, 1.48)], 32);
  }, []);
  const scratch = useMemo(() => ({ normal: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1), origin: new THREE.Vector3() }), []);
  const water = e.donors[index].row.formula === 'H2O';
  const uniforms = useMemo(() => ({ uBody: { value: new THREE.Matrix4() }, uColor: { value: new THREE.Color(e.donors[index].color) }, uOpacity: { value: water ? 0.16 : 0.58 } }), [e, index, water]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    if (!root.current || !surface.current || !body.current) return;
    const d = e.donors[index], fraction = d.totalMass_g > 0 ? d.remaining / d.totalMass_g : 0;
    root.current.visible = fraction > 1e-5;
    if (!root.current.visible) return;
    const tilt = index === e.donorIndex ? e.donorPose.tilt : 0;
    if (cache.current.fraction !== fraction || cache.current.tilt !== tilt) {
      const profile = getVesselProfile('flask');
      cache.current = { fraction, tilt, c: solveLevel(profile, Math.abs(tilt),
        Math.min(profile.capacity_ml * 0.4, d.solutionVolume_ml * fraction)).c };
    }
    scratch.normal.set(Math.sin(tilt), Math.cos(tilt), 0);
    root.current.getWorldPosition(scratch.origin);
    plane.constant = scratch.origin.y + cache.current.c * 0.6;
    surface.current.position.copy(scratch.normal).multiplyScalar(cache.current.c);
    surface.current.quaternion.setFromUnitVectors(scratch.z, scratch.normal);
    surface.current.updateMatrix(); uniforms.uBody.value.copy(surface.current.matrix);
  });
  return <group ref={root}>
    <mesh ref={body} geometry={geometry} renderOrder={3}><meshStandardMaterial color={e.donors[index].color} clippingPlanes={clips} side={THREE.DoubleSide} transparent opacity={water ? 0.1 : 0.4} roughness={0.1} depthWrite={false} /></mesh>
    <mesh ref={surface} renderOrder={4}><planeGeometry args={[4, 4]} /><shaderMaterial uniforms={uniforms} transparent depthWrite={false} side={THREE.DoubleSide}
      vertexShader={`uniform mat4 uBody; varying vec3 vBody; void main() { vBody = (uBody * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`}
      fragmentShader={`uniform vec3 uColor; uniform float uOpacity; varying vec3 vBody; void main() { if (vBody.y < -.96 || vBody.y > 1.48) discard; float r = vBody.y < .7 ? mix(1.215, .35, (vBody.y + .96) / 1.66) : .35; if (dot(vBody.xz, vBody.xz) > r * r) discard; gl_FragColor = vec4(uColor, uOpacity);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }`} />
    </mesh>
  </group>;
}
function DropperDonor({ experiment: e, index }: { experiment: AutoExperiment; index: number }) {
  const liquid = useRef<THREE.Mesh>(null), color = e.donors[index].color;
  useFrame(() => {
    const donor = e.donors[index];
    if (!liquid.current || donor.totalMass_g <= 0) return;
    const fraction = Math.max(0, Math.min(1, donor.remaining / donor.totalMass_g));
    liquid.current.visible = fraction > 0;
    liquid.current.scale.y = Math.max(0.001, fraction);
    liquid.current.position.y = -.17 + .25 * fraction;
  });
  return <group name={`auto_dropper_${index}`}>
    <mesh position={[0, 0.48, 0]}><sphereGeometry args={[0.16, 32, 20]} /><meshStandardMaterial color="#136887" roughness={.55} /></mesh>
    <mesh position={[0, .10, 0]}><cylinderGeometry args={[.07, .07, .54, 32]} /><meshPhysicalMaterial color="#89bad0" ior={1.474} transparent opacity={.38} roughness={.08} clearcoat={1} depthWrite={false} /></mesh>
    {[0, 1, 2, 3, 4].map(i => <mesh key={i} position={[0, -.17 + .125 * i, 0]}>
      <cylinderGeometry args={[.071, .071, i % 2 ? .009 : .016, 24]} /><meshStandardMaterial color="#21485c" />
    </mesh>)}
    <mesh ref={liquid} position={[0, .08, 0]}><cylinderGeometry args={[0.045, 0.045, 0.5, 12]} /><meshBasicMaterial color={color} transparent opacity={0.78} depthWrite={false} /></mesh>
    <mesh position={[0, -0.34, 0]}><cylinderGeometry args={[.07, .014, .34, 24]} /><meshPhysicalMaterial color="#719ab3" ior={1.474} transparent opacity={0.55} roughness={0.08} clearcoat={0.8} depthWrite={false} /></mesh>
    <mesh name={`auto_dropper_outlet_${index}`} position={[0, AUTO_DROPPER_TIP_LOCAL_Y + 0.06, 0]}><cylinderGeometry args={[0.012, 0.012, 0.12, 8]} /><meshStandardMaterial color="#486d83" /></mesh>
  </group>;
}
function Donor({ experiment: e, index }: { experiment: AutoExperiment; index: number }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!group.current) return;
    const active = index === e.donorIndex;
    const pose = active ? e.donorPose : { position: donorHome(index), tilt: 0 };
    group.current.position.set(...pose.position); group.current.rotation.z = pose.tilt;
    // Park spent stock flasks clear of the water bath thermometer.
    if(e.procedure?.bench?.setup.tool==='bath' && index<e.donorIndex) {
      const u=Math.min(1,e.phaseTime/.55);
      const parking=index===e.donorIndex-1 && (e.phase==='carry'||(e.phase==='condition' && e.donorIndex===e.donors.length)) ? u*u*(3-2*u) : 1;
      group.current.position.x-=parking*1.3;
    }
    if (e.phase === 'prepare') {
      const t = Math.max(0, Math.min(1, (e.phaseTime - index * 0.1) / 0.7));
      group.current.position.x -= (1 - t) * 1.5;
      group.current.position.y += (1 - t) * 0.6;
    }
  });
  const donor = e.donors[index];
  if (donor.metering) return <MeteredBurette experiment={e} index={index}/>;
  if (donor.row.phase === 'g') return <AutoGasApparatus experiment={e} index={index}><ChemicalLabel text={`${donor.row.formula} · ${gasVolumeMl(donor.row.moles).toFixed(1)} mL`} position={[0, 0, 0]} /></AutoGasApparatus>;
  if (donor.row.phase === 's') return (
    <AutoSolidSpatulaDonor experiment={e} index={index}>
      <ChemicalLabel text={`${donor.row.formula} · ${donor.row.mass_g.toPrecision(3)} g`} position={[0, 0, 0]} />
    </AutoSolidSpatulaDonor>
  );
  return <group ref={group} scale={AUTO_DROPPER_SCALE} position={donorHome(index)} name={`auto_donor_${index}`}>
    {donor.doseMode === 'dropper' ? <DropperDonor experiment={e} index={index} />
      : <Glass small><DonorLiquid experiment={e} index={index} /></Glass>}
    <ChemicalLabel text={donor.doseMode === 'dropper' ? `${donor.row.formula} · ${donor.solutionVolume_ml.toFixed(2)} mL` : donor.row.formula} position={donor.doseMode === 'dropper' ? [.98, .02, 0] : [0, -.1, .65]} />
  </group>;
}

/** Every segment starts at the actual pouring edge. Flight time delays contact
 * and lets the final tail drain before the donor is righted and returned. */
function Transfer({ experiment: e }: { experiment: AutoExperiment }) {
  const stream = useRef<THREE.InstancedMesh>(null);
  const drops = useRef<THREE.InstancedMesh>(null);
  const dropSplashes = useRef<THREE.InstancedMesh>(null), dropRipples = useRef<THREE.InstancedMesh>(null);
  const splash = useRef<THREE.InstancedMesh>(null), ripples = useRef<THREE.InstancedMesh>(null);
  const maxDropCount = useMemo(() => Math.max(50, e.donors.length * 4), [e]);
  const maxSplashCount = maxDropCount * 8;
  const scratch = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), direction: new THREE.Vector3(),
    up: new THREE.Vector3(0, 1, 0), object: new THREE.Object3D(), color: new THREE.Color() }), []);
  const samplePath = (t: number, out: THREE.Vector3, lip: [number, number, number], surface: number) => {
    // The jet leaves tangentially, then accelerates down to the liquid surface.
    out.set(lip[0] + 0.12 * t, lip[1] + (surface - lip[1]) * t * t, lip[2]);
  };
  useFrame(() => {
    const donor = e.donors[e.donorIndex], phase = donor?.row.phase;
    const active = e.streamActive, lip = e.donorLip, surface = receiverSurfaceWorld(e.sample)[1];
    const contact = donor?.doseMode !== 'pour' ? false
      : e.phase === 'dose' && e.phaseTime >= AUTO_TIMING.tilt + AUTO_TIMING.flight && donor?.fraction < 1;
    // Match the derivative of the smoothstep delivery curve at the receiver.
    const u = THREE.MathUtils.clamp((e.phaseTime - AUTO_TIMING.tilt - AUTO_TIMING.flight) / AUTO_TIMING.flow, 0, 1);
    const impact = contact && phase !== 'g' && phase !== 's' ? 4 * u * (1 - u) : 0;
    const contactPoint: [number, number, number] = [lip[0] + 0.12, surface, lip[2]];
    const object = scratch.object;
    if (stream.current) {
      let count = 0;
      if (active && phase !== 's' && phase !== 'g') for (let i = 0; i < 16; i++) {
        // Clip the leading and trailing segments at the moving ends of the jet.
        const time = e.phaseTime - AUTO_TIMING.tilt;
        const lo = Math.max(i / 16, (time - AUTO_TIMING.flow) / AUTO_TIMING.flight);
        const hi = Math.min((i + 1) / 16, time / AUTO_TIMING.flight);
        if (hi <= lo) continue;
        const t = (lo + hi) / 2, age = time - AUTO_TIMING.flight * t;
        samplePath(lo, scratch.a, lip, surface); samplePath(hi, scratch.b, lip, surface);
        object.position.copy(scratch.a).add(scratch.b).multiplyScalar(0.5);
        scratch.direction.subVectors(scratch.b, scratch.a); const length = scratch.direction.length();
        object.quaternion.setFromUnitVectors(scratch.up, scratch.direction.normalize());
        const width = 0.019 * Math.sqrt(Math.max(0, Math.sin(Math.PI * age / AUTO_TIMING.flow))) / Math.sqrt(0.8 + t);
        object.scale.set(width, length * 1.06, width); object.updateMatrix(); stream.current.setMatrixAt(count++, object.matrix);
      }
      stream.current.count = count; stream.current.visible = count > 0;
      if (count) stream.current.instanceMatrix.needsUpdate = true;
      const material = stream.current.material as THREE.MeshStandardMaterial;
      material.color.set(donor?.color ?? '#dbeafe'); material.opacity = phase === 'g' ? 0.18 : 0.78;
    }
    if (drops.current) {
      let count = 0;
      for (const donor of e.donors) for (const drop of donor.liquidDrops ?? []) {
        const age = e.elapsed - drop.releaseAt;
        if (age < 0 || e.elapsed >= drop.arrivalAt || count >= maxDropCount) continue;
        const radius = dropRadius(drop.volume_ml);
        object.position.fromArray(dropFlightPosition(drop.flight, age));
        object.rotation.set(0, 0, 0); object.scale.setScalar(radius); object.updateMatrix();
        drops.current.setMatrixAt(count, object.matrix);
        scratch.color.set(drop.color); drops.current.setColorAt(count++, scratch.color);
      }
      drops.current.count = count; drops.current.visible = count > 0;
      if (count) drops.current.instanceMatrix.needsUpdate = true;
      if (drops.current.instanceColor) drops.current.instanceColor.needsUpdate = true;
    }
    if (dropSplashes.current) {
      let count = 0;
      for (const donor of e.donors) for (const drop of donor.liquidDrops ?? []) {
        const age = e.elapsed - drop.arrivalAt;
        if (age < 0 || age >= 0.28 || count + 8 > maxSplashCount) continue;
        const progress = age / 0.28, extent = 0.035 + progress * 0.12;
        for (let i = 0; i < 8; i++) {
          const angle = i * 2.399963;
          object.position.set(drop.flight.target[0] + Math.cos(angle) * extent,
            drop.flight.target[1] + Math.sin(progress * Math.PI) * 0.055 - progress * 0.025,
            drop.flight.target[2] + Math.sin(angle) * extent);
          object.scale.setScalar(0.012 * (1 - progress)); object.rotation.set(0, 0, 0); object.updateMatrix();
          dropSplashes.current.setMatrixAt(count, object.matrix);
          scratch.color.set(drop.color).multiplyScalar(1 - progress); dropSplashes.current.setColorAt(count++, scratch.color);
        }
      }
      dropSplashes.current.count = count; dropSplashes.current.visible = count > 0;
      if (count) dropSplashes.current.instanceMatrix.needsUpdate = true;
      if (dropSplashes.current.instanceColor) dropSplashes.current.instanceColor.needsUpdate = true;
    }
    if (dropRipples.current) {
      let count = 0;
      for (const donor of e.donors) for (const drop of donor.liquidDrops ?? []) {
        const age = e.elapsed - drop.arrivalAt;
        if (age < 0 || age >= 0.45 || count >= maxDropCount) continue;
        object.position.set(drop.flight.target[0], drop.flight.target[1] + 0.004, drop.flight.target[2]);
        object.rotation.set(-Math.PI / 2, 0, 0); object.scale.setScalar(0.025 + age * 0.24); object.updateMatrix();
        dropRipples.current.setMatrixAt(count, object.matrix);
        scratch.color.set(drop.color).multiplyScalar(1 - age / 0.45); dropRipples.current.setColorAt(count++, scratch.color);
      }
      dropRipples.current.count = count; dropRipples.current.visible = count > 0;
      if (count) dropRipples.current.instanceMatrix.needsUpdate = true;
      if (dropRipples.current.instanceColor) dropRipples.current.instanceColor.needsUpdate = true;
    }
    if (splash.current) {
      let count = 0;
      if (impact > 0) for (let i = 0; i < 16; i++) {
        const t = (e.elapsed * 2.2 + i / 16) % 1, angle = i * 2.399;
        object.position.set(contactPoint[0] + Math.cos(angle) * t * 0.18, contactPoint[1] + Math.sin(t * Math.PI) * 0.13 * impact,
          contactPoint[2] + Math.sin(angle) * t * 0.18);
        object.rotation.set(0, 0, 0); object.scale.set(0.009, 0.016, 0.009).multiplyScalar(impact * (1 - t));
        object.updateMatrix(); splash.current.setMatrixAt(count++, object.matrix);
      }
      splash.current.count = count; splash.current.visible = count > 0;
      if (count) splash.current.instanceMatrix.needsUpdate = true;
      (splash.current.material as THREE.MeshStandardMaterial).color.set(donor?.color ?? '#dbeafe');
    }
    if (ripples.current) {
      (ripples.current.material as THREE.MeshBasicMaterial).opacity = 0.23 * impact;
      ripples.current.visible = impact > 0 && e.sample.volume_ml > 0.01;
      if (ripples.current.visible) for (let i = 0; i < 3; i++) {
        const t = (e.elapsed * 1.5 + i / 3) % 1;
        object.position.set(contactPoint[0], contactPoint[1] + 0.006 + i * 0.001, contactPoint[2]); object.rotation.set(-Math.PI / 2, 0, 0);
        object.scale.setScalar(0.03 + t * 0.28 * impact); object.updateMatrix(); ripples.current.setMatrixAt(i, object.matrix);
      }
      ripples.current.instanceMatrix.needsUpdate = !!ripples.current.visible;
    }
  });
  return <>
    <instancedMesh ref={stream} args={[undefined, undefined, 16]} frustumCulled={false} visible={false} name="auto_transfer_stream"><cylinderGeometry args={[1, 1, 1, 8]} /><meshStandardMaterial transparent opacity={0.78} roughness={0.1} metalness={0.1} depthWrite={false} /></instancedMesh>
    <instancedMesh ref={drops} name="auto_transfer_drops" args={[undefined, undefined, maxDropCount]} count={0} frustumCulled={false} visible={false} renderOrder={7}><sphereGeometry args={[1, 12, 10]} /><meshPhysicalMaterial transparent opacity={0.78} roughness={0.08} clearcoat={0.8} depthWrite={false} /></instancedMesh>
    <instancedMesh ref={dropSplashes} name="auto_drop_impact_splashes" args={[undefined, undefined, maxSplashCount]} count={0} frustumCulled={false} visible={false} renderOrder={8}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial transparent opacity={0.55} depthWrite={false} vertexColors /></instancedMesh>
    <instancedMesh ref={dropRipples} name="auto_drop_impact_ripples" args={[undefined, undefined, maxDropCount]} count={0} frustumCulled={false} visible={false} renderOrder={8}><ringGeometry args={[0.92, 1, 32]} /><meshBasicMaterial transparent opacity={0.32} depthWrite={false} side={THREE.DoubleSide} vertexColors /></instancedMesh>
    {e.donors.map((donor, index) => donor.solid && <AutoSolidFlights key={index} experiment={e} index={index} />)}
    <instancedMesh ref={splash} args={[undefined, undefined, 16]} frustumCulled={false} visible={false}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial transparent opacity={0.55} depthWrite={false} /></instancedMesh>
    <instancedMesh ref={ripples} args={[undefined, undefined, 3]} count={3} frustumCulled={false} visible={false}><ringGeometry args={[0.92, 1, 32]} /><meshBasicMaterial color="#c4e9ef" transparent opacity={0.23} depthWrite={false} side={THREE.DoubleSide} /></instancedMesh>
  </>;
}
function ConditionTools({ experiment: e }: { experiment: AutoExperiment }) {
  const flame = useRef<THREE.Mesh>(null), heat = useRef<THREE.Mesh>(null), rod = useRef<THREE.Group>(null);
  const heating = e.oxalateTitration || e.copperSalt || e.protocol === 'golden-rain' || e.heatingRequested || (e.program.chemistry.conditions?.minTemp_c ?? 25) > 25
    || !!getLessonDefinition(e.program.id)?.conditions.some(c => c.kind === 'temperature' && (c.minimum ?? 25) > 25);
  const emission = e.flameTest;
  const combustion = e.id.endsWith('_combustion');
  const ignition = !emission && !combustion && e.id !== 'fe_cl2_burn' && e.program.chemistry.conditions?.activation === 'ignition';
  const stirring = e.canStir;
  const cone = e.program.visual.timeline.find(a => a.atom === 'flameCone')?.params;
  const flameColor = cone?.flameColor ?? cone?.color;
  useFrame(() => {
    if (flame.current) {
      flame.current.visible = e.id !== 'fe_cl2_burn' && e.flame && (ignition || heating)
        && !(e.phase === 'react' && liveBurns.has(e.program.id));
      flame.current.scale.y = 1 + Math.sin(e.elapsed * 17) * 0.06;
      (flame.current.material as THREE.MeshBasicMaterial).color.set(e.lessonVisuals?.flameColor
        ?? (ignition ? e.program.id === 'mg_o2_burn' ? '#fff4e1' : typeof flameColor === 'string' ? flameColor : '#57c9ff' : '#ff9b42'));
    }
    if (heat.current) {
      (heat.current.material as THREE.MeshBasicMaterial).opacity = e.flame ? 0.3 + 0.12 * Math.sin(e.elapsed * 5) : 0.05;
    }
    if (rod.current) {
      const f = e.stirringIntensity ? e.stirringDrive / e.stirringIntensity : 0;
      rod.current.visible = f > 0;
      if (f <= 0) return;
      const angle = e.physics.vortex.phase_rad;
      const { offsetY, scale } = vesselBodyTransform(e.sample);
      const floor = e.sample.position[1] + offsetY + scale * liquidGeometry(e.sample.type).floorY;
      const tip = floor + .4 * (receiverSurfaceWorld(e.sample)[1] - floor);
      // Enter vertically from above the rim. Leave the central drop path clear.
      const radius = e.acidDilution ? .065 : .16;
      const x = (e.acidDilution ? -.21 : 0) + Math.cos(angle) * radius;
      const tilt = e.acidDilution ? .065 : .12;
      const lip = receiverLipWorld(e.sample)[1];
      const lift = (1 - f) * (lip + .25 - tip);
      const length = Math.max(1.95, lip - floor + .65);
      rod.current.scale.y = length / 1.95;
      rod.current.position.set(x - length / 2 * Math.sin(tilt), tip + lift + length / 2 * Math.cos(tilt), Math.sin(angle) * radius);
      rod.current.rotation.set(0, 0, tilt);
    }
  });
  return <>
    {(emission || combustion) && <EmissionFlame experiment={e} color={String(flameColor ?? '#60a5fa')} standalone={emission}/>}
    {heating && e.procedure?.bench?.setup.tool!=='bath' && !emission && !combustion && <HeatingPlate experiment={e} />}
    {ignition && <mesh ref={heat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}><ringGeometry args={[0.29, 0.4, 48]} /><meshBasicMaterial color="#ff9b44" transparent opacity={0.05} depthWrite={false} /></mesh>}
    {ignition && <mesh ref={flame} name="auto_condition_flame" position={[ignition ? 0.5 : 0, ignition ? 0.38 : 0.72, 0]} visible={false}><coneGeometry args={[0.11, 0.42, 16]} /><meshBasicMaterial color={ignition ? '#38bdf8' : '#ff9b42'} transparent opacity={0.75} depthWrite={false} /></mesh>}
    {stirring && <group ref={rod}><mesh><cylinderGeometry args={[0.025, 0.025, 1.95, 12]} /><meshPhysicalMaterial color="#d9eff8" transparent opacity={0.55} roughness={0.05} depthWrite={false} /></mesh></group>}
  </>;
}
function EmissionFlame({ experiment: e, color, standalone }: { experiment: AutoExperiment; color: string; standalone:boolean }) {
  const root = useRef<THREE.Group>(null);
  const texture = useMemo(() => getSoftParticleTexture(128), []);
  const base = useMemo(() => new THREE.Color('#479cff'), []);
  const hue = useMemo(() => new THREE.Color(color), [color]);
  useFrame(() => {
    if (!root.current) return;
    if (standalone) {
      const signal = e.flameSignal;
      for (const [i, item] of root.current.children.entries()) {
        if (item instanceof THREE.PointLight) item.color.copy(base).lerp(hue, signal);
        else if (item instanceof THREE.Sprite && i >= 2 && i <= 7)
          item.material.color.copy(base).lerp(hue, signal);
      }
    }
    root.current.visible = standalone ? e.flame : e.phase === 'react' && e.progress > 0 && e.progress < 1;
    if (!standalone) root.current.position.y = Math.max(.22, receiverSurfaceWorld(e.sample)[1]);
    root.current.rotation.z = 0.04 * Math.sin(13 * e.elapsed);
    root.current.scale.y = (1 + 0.08 * Math.sin(19 * e.elapsed) + 0.05 * Math.cos(27 * e.elapsed))
      * (standalone ? 1 : Math.min(1.25, 14 * Math.sqrt(1-e.progress)));
  });
  return <>{standalone && <AlcoholBurner/>}<group ref={root} visible={false} position={[0,0.59,0]} name="emission_flame">
    <pointLight color={color} intensity={1.1} distance={2.5} position={[0,0.52,0]}/>
    {[0,1,2,3,4,5,6].map(i => <sprite key={i} position={[0,0.24 + i * 0.1,0]}
      scale={[0.68 - 0.073 * i, 0.68, 1]} renderOrder={5}>
      <spriteMaterial map={texture} color={i === 0 ? '#aadaff' : color} transparent depthWrite={false}
        opacity={0.83 - i * 0.085} toneMapped={false}/>
    </sprite>)}
    <sprite position={[0,0.26,0.04]} scale={[0.18,0.5,1]} renderOrder={6}>
      <spriteMaterial map={texture} color="#fffbdc" transparent depthWrite={false} opacity={0.76}/>
    </sprite>
  </group></>;
}
function HeatingPlate({ experiment }: { experiment: AutoExperiment }) {
  const indicator = useRef<THREE.Mesh>(null);
  useFrame(() => { if (indicator.current) indicator.current.visible = experiment.copperSalt || experiment.oxalateTitration ? (experiment.phase === 'warm' || (!!experiment.recovery && experiment.phase === 'concentrate')) && experiment.sourceEnabled : experiment.esterConversion !== undefined
    ? experiment.sourceEnabled && ['condition', 'react'].includes(experiment.phase) : experiment.flame; });
  // The outer glass bottom is at y=0.04; the thin electrical heating pad stays below it.
  return <group name="auto_hotplate">
    <mesh position={[0, 0.01, 0]}><boxGeometry args={[2.1, 0.02, 2.05]} /><meshStandardMaterial color="#374151" metalness={0.65} roughness={0.35} /></mesh>
    <mesh position={[0, 0.026, 0]}><cylinderGeometry args={[0.95, 0.95, 0.012, 48]} /><meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.6} /></mesh>
    <mesh ref={indicator} name="auto_heat_indicator" position={[0.75, 0.012, 1.03]} visible={false}><sphereGeometry args={[0.01, 10, 8]} /><meshBasicMaterial color="#fb923c" /></mesh>
    <mesh position={[-0.7, 0.012, 1.035]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.01, 0.01, 0.01, 12]} /><meshStandardMaterial color="#111827" roughness={0.7} /></mesh>
  </group>;
}
function AlcoholBurner() {
  return <group position={[0, 0.08, 0]} name="auto_alcohol_burner">
    <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.25, 0.32, 0.16, 24]} /><meshStandardMaterial color="#87949a" metalness={0.72} roughness={0.32} /></mesh>
    <mesh position={[0, 0.28, 0]}><cylinderGeometry args={[0.105, 0.15, 0.28, 20]} /><meshStandardMaterial color="#9ba6aa" metalness={0.7} roughness={0.27} /></mesh>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.045, 0.07, 0.12, 16]} /><meshStandardMaterial color="#47555b" metalness={0.72} roughness={0.24} /></mesh>
  </group>;
}
function BenchShadows({ experiment: e }: { experiment: AutoExperiment }) {
  const mesh = useRef<THREE.InstancedMesh>(null), scratch = useMemo(() => new THREE.Object3D(), []);
  const texture = useMemo(() => getSoftParticleTexture(64), []);
  useFrame(() => {
    if (!mesh.current) return;
    for (let i = 0; i <= e.donors.length; i++) {
      const position = i === e.donors.length ? [0, 1.04, 0] : i === e.donorIndex ? e.donorPose.position
        : e.donors[i].row.phase === 'g' ? gasSourceHome(e.gasOrdinal(i), e.donors[i].row.moles) : donorHome(i);
      scratch.position.set(position[0], 0.006, position[2]); scratch.rotation.set(-Math.PI / 2, 0, 0);
      scratch.scale.setScalar(i === e.donors.length ? 2.8 : 1.7); scratch.updateMatrix(); mesh.current.setMatrixAt(i, scratch.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[undefined, undefined, e.donors.length + 1]} count={e.donors.length + 1} frustumCulled={false}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={texture} color="#000000" transparent opacity={0.4} depthWrite={false} /></instancedMesh>;
}
function WireTest({ experiment: e }: { experiment: AutoExperiment }) {
  const wire = useRef<THREE.Group>(null), salt = useRef<THREE.Mesh>(null), trace = useRef<THREE.Mesh>(null);
  useFrame(() => {
    wire.current?.position.set(...e.loopTip);
    if (salt.current) salt.current.visible = e.donors[0].remaining > 0;
    if (trace.current) trace.current.visible = e.donors[0].fraction === 1;
  });
  const tint = e.id === 'flame_cu' ? '#84c5af' : '#fafafa';
  return <>
    <group position={[1.05,.08,.1]} name="flame_sample_dish">
      <mesh><cylinderGeometry args={[.29,.22,.075,40]} /><meshStandardMaterial color="#e9eef1" /></mesh>
      <mesh position-y={.04} rotation-x={Math.PI/2}><torusGeometry args={[.28,.018,10,40]} /><meshStandardMaterial color="#edf2f5" /></mesh>
      <mesh ref={salt} position-y={.066} scale={[1,.48,1]}><icosahedronGeometry args={[.088,1]}/><meshStandardMaterial color={tint}/></mesh>
    </group>
    <group ref={wire} name="nichrome_loop" rotation-z={.22}>
      <mesh><torusGeometry args={[.059,.009,10,36]}/><meshStandardMaterial color="#8a9399" metalness={.8} roughness={.28}/></mesh>
      <mesh ref={trace} position-y={-.035}><icosahedronGeometry args={[.025,1]}/><meshStandardMaterial color={tint}/></mesh>
      <mesh position-x={.58} rotation-z={Math.PI/2}><cylinderGeometry args={[.012,.012,1.05,10]}/><meshStandardMaterial color="#899297" metalness={.78}/></mesh>
      <mesh position-x={1.48} rotation-z={Math.PI/2}><cylinderGeometry args={[.053,.053,.79,20]}/><meshStandardMaterial color="#344955" roughness={.6}/></mesh>
    </group>
  </>;
}
// A gravity filter is a separate piece of apparatus. During the pour the
// ledger represents the complete batch until the dry cake is isolated.
function CopperFilter({ experiment: e }: { experiment: AutoExperiment }) {
  const root = useRef<THREE.Group>(null), source = useRef<THREE.Group>(null), glass = useRef<THREE.Group>(null);
  const support = useRef<THREE.Group>(null);
  const receiver = useRef<THREE.Group>(null), cake = useRef<THREE.Group>(null), wet = useRef<THREE.Mesh>(null);
  const suspension = useRef<THREE.Mesh>(null), collected = useRef<THREE.Mesh>(null);
  const flow = useRef<THREE.Mesh>(null), drain = useRef<THREE.Mesh>(null);
  const clip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0,-1,0), 0)], []);
  const profile = useMemo(() => getVesselProfile('beaker',250), []);
  const ease = (t: number) => { const v = Math.max(0,Math.min(1,t)); return v*v*(3-2*v); };
  useFrame(() => {
    root.current!.visible = e.filtering && !e.recovery;
    if (!root.current!.visible) return;
    const t = e.filterTime, lift = ease(t/1.8), tip = ease((t-1.8)/1.2);
    const pour = ease((t-3)/4), runoff = ease((t-3.45)/6.9);
    const leave = ease((t-7)/1.6);
    // Rotate about the lip. The initial pour angle follows the actual fill.
    const angle = tip*(1.26 + .31*pour)*(1-leave);
    source.current!.position.set(1-lift - 2.2*leave, 2.04+1.65*lift-.3*leave,0);
    source.current!.rotation.z = -angle;
    source.current!.visible = t < 8.6;
    const shift = ease((t-11.3)/1.15);
    glass.current!.position.set(2.12*shift, (1-ease((t-1.45)/1.25))*4 + .83*ease((t-10.4)/.9) - 1.98*ease((t-12.45)/1.35), 0);
    support.current!.visible = t >= 9;
    (collected.current!.material as THREE.MeshStandardMaterial).color.set(e.sample.liquidColor || '#8ed7fd');
    receiver.current!.position.x = 3.1*(1-ease((t-.7)/1.05));
    const left = 1-pour;
    suspension.current!.visible = left > 0;
    if (left > 0) clip[0].constant = source.current!.position.y + Math.sin(angle)-Math.cos(angle)
      + solveLevel(profile,angle,e.sample.volume_ml*left).c;
    const h = Math.max(.0001, e.sample.volume_ml/250*1.9*runoff);
    collected.current!.scale.y = h;
    collected.current!.position.y = -.95+h/2;
    collected.current!.visible = runoff > 0;
    cake.current!.visible = pour > 0;
    cake.current!.scale.setScalar(Math.sqrt(pour));
    wet.current!.visible = pour > runoff;
    wet.current!.position.y = .345*Math.cbrt(Math.max(0,pour-runoff));
    wet.current!.scale.setScalar(Math.cbrt(Math.max(0,pour-runoff)));
    flow.current!.visible = t>3 && t<7;
    drain.current!.visible = t>3.45 && t<10.35;
    flow.current!.scale.x = flow.current!.scale.z = Math.sin(Math.PI*pour)**.35;
    drain.current!.scale.x = drain.current!.scale.z = Math.sin(Math.PI*runoff)**.4;
    drain.current!.scale.y = 1.37-h;
    drain.current!.position.y = 1.46-(1.37-h)/2;
  });
  const liquid = <meshStandardMaterial color="#48b9ed" transparent opacity={.7} roughness={.18}/>;
  const clear = <meshStandardMaterial color="#9ad5ee" transparent opacity={.24} side={THREE.DoubleSide} depthWrite={false}/>;
  return <group ref={root} visible={false} name="copper_gravity_filter">
    <group ref={source}><group position={[-1,-1,0]}><Glass>
      <mesh ref={suspension}><cylinderGeometry args={[.95,.95,1.9,48]}/>
        <meshStandardMaterial color="#377a98" side={THREE.DoubleSide} clippingPlanes={clip} transparent opacity={.85}/></mesh>
    </Glass></group></group>
    <group ref={receiver} position={[0,1.04,0]}><Glass><ReceiverScale/>
      <mesh ref={collected}><cylinderGeometry args={[.95,.95,1,48]}/><meshStandardMaterial transparent opacity={.86} roughness={.18}/></mesh>
    </Glass></group>
    <group ref={support} position={[2.12,0,0]}>
      <mesh position={[0,.04,0]}><cylinderGeometry args={[.74,.8,.08,40]}/><meshStandardMaterial color="#526775"/></mesh>
      {[-1,1].map(sign => <mesh key={sign} position={[sign*.67,.49,0]}>
        <cylinderGeometry args={[.042,.042,.96,16]}/><meshStandardMaterial color="#526775"/></mesh>)}
      <mesh position={[0,.93,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.67,.04,12,48]}/><meshStandardMaterial color="#526775"/></mesh>
    </group>
    <group ref={glass}>
      <mesh position={[0,2.58,0]}><cylinderGeometry args={[.89,.07,.97,48,1,true]}/>{clear}</mesh>
      <mesh position={[0,1.78,0]}><cylinderGeometry args={[.068,.068,.64,24,1,true]}/>{clear}</mesh>
      <mesh position={[0,3.065,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.89,.026,10,48]}/>{clear}</mesh>
      <mesh position={[0,2.63,0]}><cylinderGeometry args={[.77,.026,.87,48,1,true]}/>
        <meshStandardMaterial color="#fffaf1" side={THREE.DoubleSide} roughness={.94}/></mesh>
      <group ref={cake} position={[0,2.55,0]}>
        <mesh><cylinderGeometry args={[.275,.13,.14,24]}/><meshStandardMaterial color="#14191c" roughness={.96}/></mesh>
        <instancedMesh args={[undefined,undefined,120]} ref={mesh => {
          if (!mesh) return;
          const pose = new THREE.Object3D();
          for (let i=0;i<120;i++) {
            const r = .278*Math.sqrt(i/120), a = 2.399963*i;
            const s = .026 + .014*Math.sin(i*27);
            pose.position.set(r*Math.cos(a),.066 + .042*(1-r/.28) + .012*Math.sin(i*4),r*Math.sin(a));
            pose.scale.set(s*1.46,s*.72,s);
            pose.rotation.set(a,a*3,a*.15);
            pose.updateMatrix();
            mesh.setMatrixAt(i,pose.matrix);
          }
          mesh.instanceMatrix.needsUpdate=true;
        }}>
          <icosahedronGeometry args={[1,0]}/><meshStandardMaterial color="#202126" flatShading roughness={.91}/>
        </instancedMesh>
      </group>
      <group position={[0,2.235,0]}><mesh ref={wet}><cylinderGeometry args={[.57,.03,.69,40,1,false]} />
        <meshStandardMaterial color="#61bce6" transparent opacity={.64} side={THREE.DoubleSide}/></mesh></group>
      <mesh position={[0,2.115,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[1,.042,10,48]}/><meshStandardMaterial color="#526775"/></mesh>
      {[-1,1].map(sign => <mesh key={sign} position={[sign*.53,2.12,0]}><boxGeometry args={[.95,.05,.07]}/><meshStandardMaterial color="#526775"/></mesh>)}
    </group>
    <mesh ref={flow} position={[0,3.19,0]}><cylinderGeometry args={[.034,.022,1,16]}/>{liquid}</mesh>
    <mesh ref={drain}><cylinderGeometry args={[.023,.014,1,16]}/>{liquid}</mesh>
  </group>;
}

function Choreography({ experiment: e }: { experiment: AutoExperiment }) {
  if (e.flameTest) return <><WireTest experiment={e}/><EmissionFlame experiment={e} color={e.flameAppearance.color} standalone/></>;
  return <>
    {e.donors.map((d, i) => <Donor key={`${d.row.formula}:${i}`} experiment={e} index={i} />)}
    {e.procedure?.bench && <BenchTools e={e}/>}
    {e.assay && <ContrastCard experiment={e}/>}
    {e.copperSalt && <><CopperFilter experiment={e} /><CopperBasin experiment={e}/></>}
    <Transfer experiment={e} /><ConditionTools experiment={e} /><BenchShadows experiment={e} />
    {e.hasGasSupply && <AutoGasReceiver experiment={e} />}
  </>;
}
function Receiver({ experiment: e }: { experiment: AutoExperiment }) {
  const root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null);
  const sample = useVesselVisualState(state => state.vessels[e.sample.id]);
  const transform = vesselBodyTransform(sample);
  useEffect(() => body.current ? registerVesselBody(e.sample.id, body.current) : undefined, [e]);
  useFrame(() => {
    if (root.current) root.current.visible = !e.filtering;
    if (root.current) root.current.position.set(sample.position[0], sample.position[1]
      + (e.phase === 'prepare' ? Math.max(0, 1 - e.phaseTime / 1.2) ** 2 * 0.6 : 0), sample.position[2]);
  }, -2.75);
  return <group ref={root} position={sample.position}><group ref={body} name={`auto_shared_body_${sample.id}`}
    scale={transform.scale} position={[0, transform.offsetY, 0]}>
    <Glass>
      <ReceiverScale/>
      <AutoProductEffects experiment={e}/>
      <RealisticLiquid vesselId={sample.id} vesselType={sample.type} capacity_ml={sample.capacity_ml} />
      {!dryHeating.has(e.id) && <SolidContentsRenderer vesselId={sample.id} radius={0.82} baseY={-0.95} />}
      <VesselPhysicalEffects externalCap={e.hasGasSupply} vessel={sample} fogRadius={0.96} fogHeight={1.1} fogY={0.4}
        stainRadius={0.95} stainBaseY={-0.95} stainHeightRange={1.8} fumeY={1.1} surgeRadius={0.65} surgeY={-0.3} />
      <PhysicalSimulationRenderer vesselId={sample.id} baseY={-0.96} mouthY={1} radius={0.965} mouthRadius={0.98} />
      <SharedVesselTransientEffects vesselId={sample.id} frame="body" />
    </Glass>
  </group></group>;
}
// Take a second view only at a milestone. Keep one projection for the whole
// run, including after a resize or a manual orbit. Read the completed scene
// before the director advances, after React committed the new materials.
function PhotoCamera({ experiment: e, photos }: { experiment: AutoExperiment; photos: ObservationPhotos }) {
  const camera = useMemo(() => {
    const view = new THREE.PerspectiveCamera(38, 16 / 9, .05, 70);
    const full = e.hasGasSupply || e.id.endsWith('_combustion') || e.id === 'carbon_snake_sucrose'
      || e.id === 'elephant_toothpaste_3d' || e.id === 'i2_sublimation';
    const volume = e.donors.reduce((n, d) => n + (d.solutionVolume_ml || 0), 0);
    if (e.flameTest || full) {
      view.position.set(1.4, 1.8, 3.48);
      view.lookAt(0, .98, 0);
    } else if (dryHeating.has(e.id) || e.id === 'cuso4_hydration') {
      view.position.set(.42, 1.55, 1.25);
      view.lookAt(0, .1, 0);
    } else {
      const y = Math.max(.3, Math.min(1, .15 + volume / 230));
      view.position.set(1.3, y + 1.12, 2.64);
      view.lookAt(0, y, 0);
    }
    return view;
  }, [e]);
  const buffer = useRef<HTMLCanvasElement | null>(null);
  useFrame(({ gl, scene }) => {
    if (!document.hidden && !gl.getContext().isContextLost() && gl.domElement.width && gl.domElement.height) {
      photos.sample(e, () => {
        if (!buffer.current) {
          buffer.current = document.createElement('canvas');
          buffer.current.width = 960;
          buffer.current.height = 540;
        }
        const canvas = buffer.current;
        if (e.copperSalt && e.filterCake) {
          if (!e.recovery) {
            camera.position.set(1.3,5.6,2.5); camera.lookAt(1,1.22,0);
          } else if (e.phase === 'concentrate') {
            camera.position.set(.72,3.15,2.6); camera.lookAt(0,.58,0);
          } else {
            camera.position.set(.22,1.53,.57); camera.lookAt(0,.61,0);
          }
        }
        gl.render(scene, camera);
        canvas.getContext('2d', { alpha: false })!.drawImage(gl.domElement, 0, 0, 960, 540);
        return canvas.toDataURL('image/jpeg', .94);
      });
    }
  }, -4);
  return null;
}
function MovieFrames({ capture }: { capture: MovieCapture }) {
  const gl = useThree(state => state.gl);
  useEffect(() => {
    const lost = () => capture.fail(new Error('Mất kết nối GPU trong khi dựng video.'));
    gl.domElement.addEventListener('webglcontextlost', lost);
    return () => gl.domElement.removeEventListener('webglcontextlost', lost);
  }, [capture, gl]);
  // Capture before the browser clears the default WebGL drawing buffer.
  useFrame(({ scene, camera }) => {
    if (!capture.ready || document.hidden) return;
    try {
      gl.render(scene, camera);
      capture.frame(gl.domElement);
    } catch (error) { capture.fail(error); }
  }, 1);
  return null;
}
function Director({ experiment: e, publish, capture, photos }: { experiment: AutoExperiment; publish: () => void; capture?: MovieCapture; photos?: ObservationPhotos }) {
  const controls = useRef<any>(null);
  const invalidate = useThree(s => s.invalidate);
  const position = useMemo(() => new THREE.Vector3(), []), target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }, delta) => {
    if (capture) {
      if (!capture.ready || document.hidden) return;
      delta = 1 / 30;
      try { capture.advance(); } catch (err) { capture.ready = false; capture.fail(err); return; }
    } else if (!document.hidden) e.tick(delta, photos ? () => photos.needsFrame(e) : undefined);
    publish();
    if (controls.current) controls.current.enabled = !e.automaticCamera;
    if (e.automaticCamera) {
      const pose = cameraPoses[e.camera]; position.set(...pose[0]); target.set(...pose[1]);
      if (e.flameTest) {
        const wide = ['carry','dose','condition'].includes(e.phase);
        target.set(wide ? .54 : .16, wide ? .68 : .83, 0);
        const distance = Math.max(1, .95 * size.height / size.width);
        position.set(.7, 1.32, (wide ? 3.65 : 2.85) * distance);
      } else if (e.camera !== 'wide' && e.camera !== 'transfer' && ['carbon_snake_sucrose','nh42cr2o7_volcano'].includes(e.id)) {
        target.set(0, e.id === 'carbon_snake_sucrose' ? .81 : .43, 0);
        position.set(1.28, 1.74, 3.44);
      } else if (e.camera === 'close' && e.id === 'fe_cl2_burn') {
        target.set(0, 0.85, 0);
        position.set(1.6, 1.85, 3.6);
      } else if (dryHeating.has(e.id) && (e.camera === 'surface' || e.camera === 'close')) {
        target.set(0,.09,0);
        position.set(.4,1.43,1.09);
      } else if (e.id === 'cuso4_hydration' && e.donorIndex >= 1 && (e.camera !== 'wide' || e.phase === 'return')) {
        target.set(0, 0.22, 0);
        position.set(0.82, 2.35, 2.18);
      } else if (e.camera !== 'wide' && e.camera !== 'transfer' && e.sample.volume_ml > .05 && !e.flame) {
        const surface = receiverSurfaceWorld(e.sample)[1];
        const settling = e.phase === 'settle' || e.physics.sedimentBed.amount_g > 0;
        // Keep the meniscus AND the floor in the shot, even at a 30 mL fill.
        target.set(0, Math.max(.29, surface * .62), 0);
        position.set(1.35, target.y + (settling ? .86 : 1.35), settling ? 2.66 : 3.12);
      }
      const portrait = size.width < size.height * 0.85;
      const pipetting = e.camera === 'transfer' && e.dropperActive;
      if (pipetting) {
        // Frame the tip, falling drops and receiver floor in the same shot.
        const height = receiverLipWorld(e.sample)[1] + 1.28;
        target.set(0, height * .5, 0);
        position.set(1.55, target.y + 1.05, Math.max(height * 1.65, 2.9 * size.height / Math.max(1, size.width)));
      } else if (portrait && e.camera === 'close' && !e.flame && e.sample.volume_ml > .05) {
        position.set(1.35, target.y + 1.1, Math.max(3.12, 2.75 * size.height / Math.max(1, size.width)));
      } else if (portrait) {
        position.set(2.5, e.camera === 'surface' ? 4.3 : 3.4, e.camera === 'wide' ? 12 : e.camera === 'transfer' ? 9.5 : 8);
        target.set(e.camera === 'wide' ? -0.6 : 0, 1.3, 0);
      }
      if (controls.current) controls.current.minDistance = e.recovery ? .65 : 2.5;
      if (e.assay && e.camera === 'close' && ['inspect','settle','observe','complete'].includes(e.phase)) {
        // Sight across the lower suspension so the card remains behind the liquid.
        target.set(0, .39, 0);
        position.set(.55, .63, Math.max(3.25, 2.86 * size.height / Math.max(size.width, 1)));
      }
      if (e.donors[e.donorIndex]?.metering && e.camera !== 'wide') {
        const fine=e.phase==='dose' && e.phaseTime>=6.7;
        target.set(.27,fine?1.44:2.52,0);
        position.set(1.45,fine?2.3:3.75,fine?4.8:8.6);
      }
      const tool=e.procedure?.bench?.setup.tool;
      if(tool && e.camera!=='wide' && e.camera!=='transfer') {
        const distance=Math.max(1,1.04*size.height/size.width);
        if(tool==='cross'||tool==='clock'){
          target.set(0,.14,.33);
          position.set(0,5.65*distance,.91);
        } else if(tool==='balance'){
          target.set(0,.78,.45);
          position.set(.62,2.59,4.68*distance);
        } else if(tool==='macro'){
          const close=e.phase==='react'||e.phase==='observe'||e.phase==='complete';
          target.set(.12,close?.32:1.25,0);
          position.set(close?.6:2.4,close?1.26:3.65,(close?2.85:5.8)*distance);
        } else {
          target.set(-.63,1.05,.18);
          position.set(.25,2.64,6.05*distance);
        }
      }
      if (e.recovery && e.camera !== 'wide') {
        const close = e.phase !== 'concentrate';
        target.set(0,close ? .61 : .58,0);
        if (close) position.set(.22,portrait ? 2.12 : 1.53,portrait ? .73 : .57);
        else position.set(.72,portrait ? 6.7 : 3.15,portrait ? 3.15 : 2.6);
      } else if (e.filtering && e.camera !== 'wide') {
        const pouring = e.phase === 'filter' && e.phaseTime < 9;
        target.set(pouring ? -.55 : 1, pouring ? 2.35 : 1.22, 0);
        if (pouring) position.set(1.25, 4.7, portrait ? 10 : 8.7);
        else position.set(1.45, portrait ? 12.7 : 6.4, portrait ? 5.5 : 2.75);
      }
      const perspective = camera as THREE.PerspectiveCamera;
      if (perspective.fov !== (portrait ? 45 : 38)) { perspective.fov = portrait ? 45 : 38; perspective.updateProjectionMatrix(); }
      const alpha = 1 - Math.exp(-Math.min(delta, .05) * (pipetting ? 4 : 2.4));
      camera.position.lerp(position, alpha); controls.current?.target.lerp(target, alpha); controls.current?.update();
      if (e.paused && camera.position.distanceToSquared(position) > 0.00001) invalidate();
    }
  }, -3);
  return <OrbitControls ref={controls} makeDefault target={[-0.8, 1.1, 0]} enabled={!e.automaticCamera} minDistance={2.5} maxDistance={16} maxPolarAngle={1.5} />;
}
function AutoRenderActivity({ experiment: e }: { experiment: AutoExperiment }) {
  const { gl, setFrameloop, invalidate } = useThree();
  useEffect(() => {
    let contextLost = false, previousView = '', previousMode = '';
    const update = () => {
      const mode = document.hidden || contextLost ? 'never' : e.paused ? 'demand' : 'always';
      if (mode !== previousMode) { previousMode = mode; setFrameloop(mode); if (mode !== 'never') invalidate(); }
      const view = `${e.camera}:${e.automaticCamera}`;
      if (view !== previousView && mode !== 'never') { previousView = view; invalidate(); }
    };
    const lost = (event: Event) => { event.preventDefault(); contextLost = true; update(); };
    const restored = () => { contextLost = false; update(); };
    const timer = window.setInterval(update, 100);
    document.addEventListener('visibilitychange', update);
    gl.domElement.addEventListener('webglcontextlost', lost); gl.domElement.addEventListener('webglcontextrestored', restored);
    update();
    return () => {
      clearInterval(timer); document.removeEventListener('visibilitychange', update);
      gl.domElement.removeEventListener('webglcontextlost', lost); gl.domElement.removeEventListener('webglcontextrestored', restored);
    };
  }, [e, gl, setFrameloop, invalidate]);
  return null;
}
export const AutoExperimentScene = React.memo(function AutoExperimentScene({ experiment, runKey = experiment.program.id, capture, photos }: { experiment: AutoExperiment; runKey?: number | string; capture?: MovieCapture; photos?: ObservationPhotos }) {
  const visuals = useMemo(() => createAutoVisualRuntime(experiment), [experiment]);
  const container = useRef<HTMLDivElement>(null), tier = useQualityStore(s => s.effectiveTier);
  const dpr = useRenderDpr(container, tier);
  useEffect(() => {
    let active = true;
    void experiment.stocks.initialize().then(() => {
      if (active && capture) capture.ready = true;
    }).catch(error => {
      if (active && capture) capture.fail(error);
      if (active) { experiment.error = error instanceof Error ? error.message : 'Không thể khởi tạo vật lí chất rắn.'; experiment.phase = 'error'; }
    });
    return () => { active = false; experiment.stocks.dispose(); };
  }, [experiment, capture]);
  const species = useMemo(() => {
    const present = new Set([...experiment.program.chemistry.species.map(s => s.formula), ...experiment.program.visual.after.gasesOffgassed.map(g => g.species)]);
    return gasSpecies.filter(s => present.has(s));
  }, [experiment]);
  return <div ref={container} className="h-full w-full"><Canvas camera={{ position: [5.8, 4.3, 8.5], fov: 38, near: 0.05, far: 70 }} dpr={capture ? 1 : dpr} gl={{ antialias: true, alpha: false }}
    onCreated={({ gl }) => {
      gl.debug.checkShaderErrors = false;
      gl.localClippingEnabled = true;
      const context = gl.getContext(), extension = context.getExtension('WEBGL_debug_renderer_info');
      if (!capture && extension) useQualityStore.getState().configureRenderer(String(context.getParameter(extension.UNMASKED_RENDERER_WEBGL)));
    }}>
    {capture ? <MovieFrames capture={capture}/> : <><FrameTelemetry /><ShaderPrewarmer /><AutoRenderActivity experiment={experiment} /></>}
    {!capture && photos && <PhotoCamera experiment={experiment} photos={photos} />}
    <color attach="background" args={['#d8e3ef']} /><fog attach="fog" args={['#d8e3ef', 8, 30]} />
    <ambientLight intensity={0.75} /><directionalLight position={[4, 9, 5]} intensity={1.85} color="#ffffff" />
    <pointLight position={[-4, 5, -2]} intensity={16} color="#bae6fd" /><pointLight position={[3, 4, -4]} intensity={14} color="#ffedd5" />
    <Environment resolution={128} frames={1}>
      <mesh><sphereGeometry args={[24,24,16]}/><meshBasicMaterial side={THREE.BackSide} color="#87949e"/></mesh>
      <Lightformer intensity={1.4} position={[2, 1, 6]} rotation={[0, Math.PI, 0]} scale={[1.5, 9, 1]} color="#f4fafc"/>
      <Lightformer intensity={.11} position={[5, 0, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[2, 9, 1]} color="#364663"/>
      <Lightformer intensity={2.6} position={[0, 5, -4]} scale={[8, 4, 1]} color="#ffffff" />
      <Lightformer intensity={2.2} position={[-4, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[3, 5, 1]} color="#7dd3fc" /></Environment>
    <Director experiment={experiment} publish={visuals.publish} capture={capture} photos={photos} />
    <AutoLaboratory/>
    <group key={runKey}>
    {!experiment.flameTest && <VesselVisualProvider value={visuals.runtime}><Receiver experiment={experiment} /></VesselVisualProvider>}
    <Choreography experiment={experiment} />
    <group>{species.map(species => <GasCloudLayer key={species} species={species} repository={experiment.clouds} />)}</group>
    </group>
  </Canvas></div>;
});
