import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { ASSET_CATALOG } from './assets/assetCatalog';
import { AssetLabel, Solid } from './assets/AssetPrimitives';
import { SinkBasinAsset, FaucetAsset } from './assets/StationAssets';
import { useStation, clamp, type HandPose, type Station } from '../ui/practical/StationState';
import type { Model, Point, WorkObject } from '../../data/practicalWork';

const models: Record<Model, string> = {
  stirringRod: 'stirring-rod', pouringBeaker: 'beaker', probeStand: 'ph-meter', pullHandle: 'shower-head',
  instructionBoard: 'lesson-board', periodicBoard: 'periodic-board', ghsBoard: 'ghs-board', evacuationBoard: 'evacuation-board',
  washBottle: 'wash-bottle', ventGrille: 'vent-grille', smokeDetector: 'smoke-detector', spillCase: 'spill-cart',
  carboy: 'liquid-waste', chemicalBin: 'chemical-bin', sharpsBox: 'sharps-box', shield: 'safety-shield', magnifier: 'mirror-frame',
  tongs: 'tongs', vacuumFlask: 'vacuum-flask', cone: 'warning-cone', shard: 'glass-shards', paper: 'crumpled-paper',
  absorbent: 'contaminated-paper', bottle: 'reagent-bottle', bag: 'backpack', cable: 'gas-hose', glass: 'beaker', tray: 'utility-tray',
  brush: 'hand-brush', pan: 'held-pan', gauze: 'gauze-pack', arm: 'bare-grip-hand', bandage: 'bandage-roll', burner: 'alcohol-lit',
  cap: 'snuffer-cap', valve: 'gas-tap', switch: 'power-switch', goggles: 'goggles', glove: 'glove', pipette: 'pipette', bulb: 'pipette-bulb',
  tube: 'test-tube', rotor: 'centrifuge', label: 'lesson-board', bin: 'domestic-bin', person: 'student-character', water: '', extinguisher: 'extinguisher-powder',
  balance: 'balance', cylinder: 'cylinder', burette: 'burette', thermometer: 'electrode', hood: 'fume-hood', sink: 'bench-sink',
  locker: 'bench-cabinet', drawer: 'drawer', chair: 'stool', door: 'lab-door', shower: 'emergency-shower', blanket: 'fire-blanket',
  clock: 'wall-clock', soap: 'soap-dispenser', electrode: 'electrode', hotplate: 'hotplate',
};

const assets = new Map<string, () => React.ReactNode>(ASSET_CATALOG.map((a) => [a.id, a.render]));
const xyz = ([x, y]: Point, h = 0): [number, number, number] => [(x - 450) / 100, Math.max(0, h), (y - 250) / 80];
const smooth = (a: number, b: number, dt: number) => T.MathUtils.damp(a, b, 14, Math.min(0.05, dt));

// Module-scope scratch vectors for zero-GC useFrame
const _camGoal = new T.Vector3();
const _camLook = new T.Vector3(0, 0.32, 0.08);
const _itemPos = new T.Vector3();
const _rayPoint = new T.Vector3();
const _rayPlane = new T.Plane(new T.Vector3(0, 1, 0), -0.05);
const _ndc = new T.Vector2();

const FINGER_SPECS = [
  { x: -0.145, len: 0.285, r: 0.044, splay: 0.12 }, // index
  { x: -0.048, len: 0.335, r: 0.046, splay: 0.03 }, // middle
  { x: 0.048, len: 0.305, r: 0.044, splay: -0.05 }, // ring
  { x: 0.138, len: 0.235, r: 0.039, splay: -0.14 }, // pinky
];

const POSE_ANGLES: Record<HandPose, { mcp: number; pip: number; dip: number; thumb: number; thumbCurl: number }> = {
  idle: { mcp: -0.12, pip: -0.18, dip: -0.12, thumb: 0.72, thumbCurl: -0.18 },
  pinch: { mcp: -0.58, pip: -0.78, dip: -0.45, thumb: 0.32, thumbCurl: -0.78 },
  power: { mcp: -0.92, pip: -1.18, dip: -0.78, thumb: 0.24, thumbCurl: -0.95 },
  cuff: { mcp: -0.28, pip: -0.42, dip: -0.25, thumb: 0.95, thumbCurl: -0.32 },
  wash: { mcp: -0.38, pip: -0.46, dip: -0.24, thumb: 0.52, thumbCurl: -0.42 },
};

/**
 * Articulated 3D anatomical hand with lab-coat cuff, wrist joint, sculpted palm,
 * 4 three-phalanx fingers (MCP/PIP/DIP joints) and opposable 2-joint thumb.
 */
function ArticulatedHand({
  left,
  gloved,
  pose,
  wetLevel,
  gloveSlide = 1,
}: {
  left: boolean;
  gloved: boolean;
  pose: HandPose;
  wetLevel: number;
  gloveSlide?: number;
}) {
  const mcpRefs = useRef<(T.Group | null)[]>([]);
  const pipRefs = useRef<(T.Group | null)[]>([]);
  const dipRefs = useRef<(T.Group | null)[]>([]);
  const thumbBaseRef = useRef<T.Group>(null);
  const thumbTipRef = useRef<T.Group>(null);
  const wristRef = useRef<T.Group>(null);

  const skinColor = gloved ? '#3cb3c9' : '#e6b18f';
  const tipColor = gloved ? '#32a1b7' : '#dfa37e';
  const roughness = gloved
    ? Math.max(0.16, 0.38 - wetLevel * 0.2)
    : Math.max(0.14, 0.62 - wetLevel * 0.45);
  const metalness = wetLevel > 0.1 ? 0.08 * wetLevel : gloved ? 0.04 : 0;

  useFrame((state, dt) => {
    const spec = POSE_ANGLES[pose] || POSE_ANGLES.idle;
    const t = state.clock.elapsedTime;
    const washWave = pose === 'wash' ? Math.sin(t * 7.5 + (left ? Math.PI : 0)) * 0.18 : 0;

    for (let i = 0; i < 4; i++) {
      const pinchFactor = pose === 'pinch' && i >= 2 ? 0.35 : 1;
      const mcp = mcpRefs.current[i];
      const pip = pipRefs.current[i];
      const dip = dipRefs.current[i];
      if (mcp) mcp.rotation.x = smooth(mcp.rotation.x, spec.mcp * pinchFactor + washWave * (i % 2 ? 1 : -1), dt);
      if (pip) pip.rotation.x = smooth(pip.rotation.x, spec.pip * pinchFactor, dt);
      if (dip) dip.rotation.x = smooth(dip.rotation.x, spec.dip * pinchFactor, dt);
    }
    if (thumbBaseRef.current) {
      thumbBaseRef.current.rotation.y = smooth(thumbBaseRef.current.rotation.y, spec.thumb, dt);
      thumbBaseRef.current.rotation.x = smooth(thumbBaseRef.current.rotation.x, spec.thumbCurl * 0.45, dt);
    }
    if (thumbTipRef.current) {
      thumbTipRef.current.rotation.x = smooth(thumbTipRef.current.rotation.x, spec.thumbCurl, dt);
    }
    if (wristRef.current) {
      wristRef.current.rotation.x = smooth(wristRef.current.rotation.x, pose === 'power' ? -0.14 : pose === 'cuff' ? 0.1 : 0, dt);
    }
  });

  return (
    <group scale={[left ? -1 : 1, 1, 1]}>
      {/* Forearm lab-coat sleeve */}
      <mesh position={[0, -0.04, 0.56]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.205, 0.155, 0.64, 22]} />
        <meshStandardMaterial color="#f1f7fc" roughness={0.85} />
      </mesh>
      {/* Sleeve cuff rim */}
      <mesh position={[0, -0.02, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.158, 0.014, 10, 24]} />
        <meshStandardMaterial color="#d4e4f0" roughness={0.75} />
      </mesh>

      {/* Wrist + articulated hand root */}
      <group ref={wristRef}>
        <mesh position={[0, -0.005, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.145, 0.152, 0.16, 20]} />
          <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
        </mesh>
        {/* Nitrile rolled glove cuff ring when gloved */}
        {gloved && (
          <mesh position={[0, -0.005, 0.235 - (1 - gloveSlide) * 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.154, 0.016, 12, 24]} />
            <meshStandardMaterial color="#6ad2e4" roughness={0.35} />
          </mesh>
        )}

        {/* Sculpted Palm + Thenar muscle pad */}
        <mesh scale={[0.225, 0.095, 0.255]} castShadow>
          <sphereGeometry args={[1, 24, 18]} />
          <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
        </mesh>
        <mesh position={[-0.125, -0.02, 0.04]} scale={[0.11, 0.075, 0.14]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
        </mesh>

        {/* Wet sheen droplets when wet */}
        {wetLevel > 0.25 && (
          <group>
            {[-0.08, 0.02, 0.09, -0.04].map((x, idx) => (
              <mesh key={idx} position={[x, 0.092, -0.05 + idx * 0.05]}>
                <sphereGeometry args={[0.016, 8, 8]} />
                <meshPhysicalMaterial color="#d8f5ff" roughness={0.05} transmission={0.8} transparent opacity={0.75 * wetLevel} />
              </mesh>
            ))}
          </group>
        )}

        {/* 4 Three-Joint Articulated Fingers */}
        {FINGER_SPECS.map((f, i) => (
          <group key={i} position={[f.x, 0.01, -0.165]} rotation={[0, f.splay, 0]}>
            {/* Knuckle MCP */}
            <mesh>
              <sphereGeometry args={[f.r * 1.04, 12, 10]} />
              <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
            </mesh>
            <group ref={(el) => { mcpRefs.current[i] = el; }}>
              {/* Proximal phalanx */}
              <mesh position={[0, 0, -f.len * 0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <capsuleGeometry args={[f.r, f.len * 0.36, 6, 12]} />
                <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
              </mesh>
              {/* PIP joint */}
              <group position={[0, 0, -f.len * 0.5]} ref={(el) => { pipRefs.current[i] = el; }}>
                <mesh position={[0, 0, -f.len * 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                  <capsuleGeometry args={[f.r * 0.9, f.len * 0.24, 6, 12]} />
                  <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
                </mesh>
                {/* DIP joint + fingertip */}
                <group position={[0, 0, -f.len * 0.32]} ref={(el) => { dipRefs.current[i] = el; }}>
                  <mesh position={[0, 0, -f.len * 0.11]} rotation={[Math.PI / 2, 0, 0]}>
                    <capsuleGeometry args={[f.r * 0.82, f.len * 0.14, 6, 12]} />
                    <meshStandardMaterial color={tipColor} roughness={roughness} metalness={metalness} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        ))}

        {/* Opposable 2-Joint Thumb */}
        <group position={[-0.185, -0.015, 0.015]} ref={thumbBaseRef}>
          <mesh position={[0, 0, -0.085]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.056, 0.11, 6, 12]} />
            <meshStandardMaterial color={skinColor} roughness={roughness} metalness={metalness} />
          </mesh>
          <group position={[0, 0, -0.17]} ref={thumbTipRef}>
            <mesh position={[0, 0, -0.065]} rotation={[Math.PI / 2, 0, 0]}>
              <capsuleGeometry args={[0.049, 0.085, 6, 12]} />
              <meshStandardMaterial color={tipColor} roughness={roughness} metalness={metalness} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

function HandwashSink({ running, soapPressed }: { running: boolean; soapPressed: boolean }) {
  const lever = useRef<T.Group>(null!);
  const splashRef = useRef<T.Group>(null!);

  useFrame((state, dt) => {
    lever.current.rotation.z = smooth(lever.current.rotation.z, running ? 1.15 : 0, dt);
    if (splashRef.current) {
      splashRef.current.visible = running;
      if (running) {
        const t = state.clock.elapsedTime;
        splashRef.current.scale.setScalar(0.85 + Math.sin(t * 18) * 0.18);
        splashRef.current.rotation.y = t * 4.5;
      }
    }
  });

  return (
    <group scale={3.65}>
      <SinkBasinAsset />
      <group position={[0, 0.18, -0.16]}>
        <FaucetAsset running={running} />
        <group ref={lever} position={[0.07, 0.018, 0]}>
          <Solid at={[0, 0.045, 0]} size={[0.025, 0.1, 0.04]} color="#0284c7" rounded />
        </group>
      </group>
      {/* Animated splash ring inside basin when water stream hits */}
      <group ref={splashRef} position={[0, 0.02, -0.04]} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.045, 0.075, 24]} />
          <meshBasicMaterial color="#bae6fd" transparent opacity={0.72} side={T.DoubleSide} />
        </mesh>
      </group>
      {soapPressed && (
        <mesh position={[-0.22, 0.08, -0.08]}>
          <sphereGeometry args={[0.025, 12, 10]} />
          <meshStandardMaterial color="#e0f7fa" roughness={0.18} transparent opacity={0.88} />
        </mesh>
      )}
    </group>
  );
}

function Item({ obj, state }: { obj: WorkObject; state: Station }) {
  const root = useRef<T.Group>(null!);
  const model = useRef<T.Group>(null!);
  const inner = useRef<T.Group>(null!);
  const { index, work, held, focus, guide, aim, positions, running, soapPressed, checkpoint, totalCheckpoints } = state;
  const id = obj.id;
  const grab = held === id;
  const active = id === focus;
  const disposal = work.visualId?.startsWith('dispose-');
  const bin = disposal && id !== 'waste';
  const lid = bin && index === 1 && work.steps[0].object === id;

  const key =
    id === 'glassBin'
      ? 'glass-waste'
      : id === 'dispenser'
        ? 'glove-dispenser'
        : id === 'waste'
          ? work.visualId === 'dispose-domestic'
            ? 'crumpled-paper'
            : work.visualId === 'dispose-chemical'
              ? 'chemical-carrier'
              : work.visualId === 'dispose-liquid'
                ? 'reagent-bottle'
                : 'held-pan'
          : id === 'mask'
            ? 'mask'
            : id === 'coat'
              ? 'lab-coat'
              : id === 'tie'
                ? 'hair-tie'
                : obj.model === 'glass' && work.title.includes('nứt')
                  ? 'cracked-beaker'
                  : models[obj.model];

  const size =
    obj.model === 'sink'
      ? 2.75
      : bin
        ? 1.32
        : obj.model === 'shard'
          ? 0.38
          : obj.model === 'paper' || obj.model === 'absorbent'
            ? 0.36
            : id === 'waste'
              ? 0.68
              : ['glove', 'gauze', 'cap', 'bulb', 'label'].includes(obj.model)
                ? 0.86
                : 1.26;

  const art = useMemo(
    () =>
      key === 'bench-sink' ? (
        <HandwashSink running={running} soapPressed={soapPressed} />
      ) : key === 'sharps-box' && !lid ? (
        assets.get('sharps-box-closed')?.()
      ) : (
        assets.get(key)?.() || (
          <mesh scale={[1, 0.05, 0.65]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshPhysicalMaterial color="#38bdf8" roughness={0.12} transparent opacity={0.62} />
          </mesh>
        )
      ),
    [key, lid, running, soapPressed],
  );

  const hinge = useRef<T.Object3D | undefined>(undefined);
  useLayoutEffect(() => {
    const group = inner.current;
    group.updateWorldMatrix(true, true);
    const inverse = group.matrixWorld.clone().invert();
    const box = new T.Box3();
    const temp = new T.Box3();
    group.traverse((child) => {
      if (!(child instanceof T.Mesh)) return;
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      temp.copy(child.geometry.boundingBox!).applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, child.matrixWorld));
      box.union(temp);
    });
    if (box.isEmpty()) return;
    const dims = box.getSize(new T.Vector3());
    const c = box.getCenter(new T.Vector3());
    const factor = size / Math.max(0.001, dims.x, dims.y, dims.z);
    model.current.scale.setScalar(factor);
    model.current.position.set(-c.x * factor, -box.min.y * factor, -c.z * factor);
    hinge.current = group.getObjectByName('waste-lid-hinge');
  }, [art, size]);

  const base = positions[id] || obj.at;
  const moving = grab && !['adjust', 'stir'].includes(work.steps[index]?.mode);
  const target = xyz(moving ? aim : base, moving ? (disposal ? 1.55 : 0.78) : 0.02);
  const initial = useRef(target);

  const stepMode = work.steps[index]?.mode;
  const isPouringTool = grab && ['pouringBeaker', 'bottle', 'washBottle', 'pipette'].includes(obj.model);
  const isStirringTool = grab && stepMode === 'stir';
  const isSweepTool = grab && stepMode === 'trace' && ['extinguisher', 'brush', 'gauze', 'bandage'].includes(obj.model);

  useFrame((clockState, dt) => {
    const g = root.current;
    if (!g) return;
    const dropped = disposal && index >= 2 && id === 'waste';
    const isSoapPump = obj.model === 'soap' && soapPressed;
    const yGoal = dropped ? -0.45 : isSoapPump ? Math.max(0.02, target[1] - 0.07) : target[1];
    g.position.lerp(_itemPos.set(target[0], yGoal, target[2]), 1 - Math.exp(-dt * (moving ? 28 : 12)));
    if (hinge.current) {
      hinge.current.rotation.x = smooth(hinge.current.rotation.x, lid ? -1.38 : 0, dt);
    }

    const t = clockState.clock.elapsedTime;
    const targetRotZ =
      grab && stepMode === 'adjust'
        ? -state.value * 0.012
        : isPouringTool
          ? -0.58
          : isStirringTool
            ? Math.sin(t * 7.5) * 0.22
            : isSweepTool
              ? Math.sin(t * 6.5) * 0.16
              : 0;
    g.rotation.z = smooth(g.rotation.z, targetRotZ, dt);

    // Realistic elastic deformation when donning/doffing nitrile gloves
    const isGloveDonning = work.visualId === 'equip-gloves' && (id === 'glove' || id === 'glove2');
    const isGloveDoffing = work.visualId === 'dirty-gloves' && (id === 'glove' || id === 'glove2');
    if (dropped) {
      g.scale.setScalar(smooth(g.scale.x, 0.08, dt));
    } else if (isGloveDonning && grab) {
      const progress = totalCheckpoints > 0 ? checkpoint / totalCheckpoints : 0.4;
      g.scale.set(
        smooth(g.scale.x, 1.15 - progress * 0.25, dt),
        smooth(g.scale.y, 0.92 + progress * 0.24, dt),
        smooth(g.scale.z, 1.18 - progress * 0.2, dt),
      );
    } else if (isGloveDoffing && grab) {
      g.rotation.x = smooth(g.rotation.x, Math.PI * 0.85, dt);
      g.scale.setScalar(smooth(g.scale.x, 0.68, dt));
    } else {
      g.rotation.x = smooth(g.rotation.x, isStirringTool ? Math.cos(t * 7.5) * 0.22 : 0, dt);
      g.scale.set(smooth(g.scale.x, 1, dt), smooth(g.scale.y, 1, dt), smooth(g.scale.z, 1, dt));
    }
  });

  const hidden =
    (obj.fromStep != null && index < obj.fromStep) ||
    (obj.untilStep != null && index > obj.untilStep) ||
    (id.startsWith('piece') && Number(id.slice(5)) < index) ||
    id === 'hands' ||
    (work.visualId === 'equip-gloves' && ((id === 'glove' && index >= 2) || (id === 'glove2' && index >= 4)));

  return (
    <group visible={!hidden} ref={root} position={initial.current} userData={{ practiceId: id }}>
      <group ref={model}>
        <group ref={inner}>{art}</group>
      </group>
      {isPouringTool && (
        <mesh position={[0.42, -0.32, 0]} rotation={[0, 0, 0.28]}>
          <cylinderGeometry args={[0.022, 0.035, 0.72, 10]} />
          <meshPhysicalMaterial color="#7dd3fc" roughness={0.08} transparent opacity={0.76} />
        </mesh>
      )}
      {/* Contact shadow under resting object */}
      {!moving && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]} scale={[size * 0.46, size * 0.34, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial color="#1e3a4c" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      )}
      {/* Subtle highlight ring around focused interactable */}
      {!moving && active && guide && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0]}>
          <ringGeometry args={[size * 0.44, size * 0.5, 36]} />
          <meshBasicMaterial color="#0284c7" transparent opacity={0.68} depthWrite={false} />
        </mesh>
      )}
      {!moving && (!id.startsWith('piece') || id === 'piece0') && (
        <AssetLabel
          at={[0, 0.032, size * 0.44 + 0.14]}
          rotation={[-Math.PI / 2, 0, 0]}
          size={[clamp(obj.label.length * 0.086, 1.0, 2.05), 0.32]}
          lines={[obj.label]}
          paper={active && guide ? '#0369a1' : '#ffffff'}
          ink={active && guide ? '#ffffff' : '#17365b'}
        />
      )}
    </group>
  );
}

function StationContents({ state: s }: { state: Station }) {
  const { work, index, aim, held, guide, target, handPose, wetLevel, foamLevel } = s;
  const wash = work.visualId === 'instrument-wash';
  const equip = work.visualId === 'equip-gloves';
  const remove = work.steps.some((a) => a.object === 'glove2') && !equip;
  const hands = useRef<T.Group>(null!);
  const scrub = wash && work.steps[index]?.mode === 'trace';
  const pair = wash || equip || remove;
  const handPos = xyz(aim, Math.max(0.45, held ? 1.15 : 0.54));

  const rightGloved = equip ? index >= 2 : remove ? index < 1 : !wash;
  const leftGloved = equip ? index >= 4 : remove ? index < 2 : !wash;

  const benchColor = work.surface === 'medical' ? '#d4e9ec' : work.surface === 'floor' ? '#d6dfe2' : '#c9dce0';
  const bgColor = work.surface === 'medical' ? '#e7f4f6' : '#dfe9ee';

  useFrame((state, dt) => {
    const group = hands.current;
    group.position.x = smooth(group.position.x, clamp(handPos[0] + 0.18, -4.4, 4.4), dt);
    group.position.z = smooth(group.position.z, clamp(handPos[2] + 0.46, -3.2, 3.6), dt);
    group.position.y = smooth(group.position.y, Math.max(0.42, handPos[1]), dt);
    const scrubYaw = scrub ? Math.sin(state.clock.elapsedTime * 8 + aim[0] * 0.04) * 0.55 : -0.18;
    group.rotation.y = smooth(group.rotation.y, scrubYaw, dt);
  });

  const visibleFoamCount = Math.round(foamLevel * 20);

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <hemisphereLight intensity={1.9} color="#ffffff" groundColor="#b3c7d4" />
      <directionalLight intensity={2.2} position={[-4.5, 9, 4.5]} />
      <directionalLight intensity={0.95} position={[5.5, 4, -4]} color="#dbeafe" />
      <directionalLight intensity={0.65} position={[0, 3.5, 6]} color="#fef9c3" />

      {/* Studio benchtop / tiled surface & backsplash */}
      <Solid size={[14.5, 0.24, 10]} at={[0, -0.12, 0]} color={benchColor} rounded />
      <Solid size={[13.6, 0.05, 0.16]} at={[0, 0.025, -3.65]} color="#6f97a6" />
      <Solid size={[14.5, 3.4, 0.12]} at={[0, 1.55, -3.8]} color="#eaf2f6" />

      {work.objects.map((o) => (
        <Item key={o.id} obj={o} state={s} />
      ))}

      {/* Guided drop target ring */}
      {guide && target && (
        <group position={xyz(target, 0.065)}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.5, 0.58, 48]} />
            <meshBasicMaterial color="#0d9488" depthTest={false} transparent opacity={0.86} />
          </mesh>
        </group>
      )}

      {/* Articulated 3D Hands */}
      <group ref={hands} renderOrder={8}>
        <ArticulatedHand left={false} pose={handPose} wetLevel={wetLevel} gloved={rightGloved} />
        {pair && (
          <group
            position={scrub ? [-0.22, 0.16, -0.2] : [-0.66, 0, 0]}
            rotation={[0, scrub ? Math.PI : 0.12, scrub ? Math.PI : 0]}
          >
            <ArticulatedHand left pose={handPose} wetLevel={wetLevel} gloved={leftGloved} />
          </group>
        )}
        {/* Dynamic Soap Foam Bubbles (grow during scrub, dissolve smoothly while rinsing!) */}
        {visibleFoamCount > 0 &&
          Array.from({ length: visibleFoamCount }, (_, i) => (
            <mesh
              key={i}
              position={[
                -0.2 + 0.29 * Math.sin(i * 37),
                0.13 + (i % 3) * 0.055,
                -0.12 + 0.21 * Math.cos(i * 47),
              ]}
            >
              <sphereGeometry args={[(0.042 + (i % 4) * 0.017) * (0.65 + 0.35 * foamLevel), 10, 8]} />
              <meshStandardMaterial color="#f8feff" roughness={0.25} transparent opacity={0.82 * Math.min(1, foamLevel + 0.2)} />
            </mesh>
          ))}
      </group>
    </>
  );
}

function CloseUp({ state }: { state: Station }) {
  const { gl, size } = useThree();
  const scene = useMemo(() => new T.Scene(), []);
  const camera = useMemo(() => new T.PerspectiveCamera(40, 16 / 9, 0.05, 80), []);
  const approach = useRef(0);

  useFrame((_, dt) => {
    const aspect = size.width / Math.max(1, size.height);
    camera.aspect = aspect;
    // Adapt distance cleanly for narrow/portrait viewports so all 5 bins or full workbench stay visible
    const widen = aspect < 1.35 ? 1.35 / Math.max(0.55, aspect) : 1;
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
    approach.current = reduced ? 1 : Math.min(1, approach.current + dt * 2.6);
    const ease = 1 - Math.pow(1 - approach.current, 3);
    const flyBack = (1 - ease) * 3.4;

    _camGoal.set(0, (6.55 + flyBack * 0.7) * widen, (7.1 + flyBack) * widen);
    camera.position.copy(_camGoal);
    camera.lookAt(_camLook);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  }, 5);

  useLayoutEffect(() => {
    const ray = new T.Raycaster();
    state.pointer = (x, y) => {
      const rect = gl.domElement.getBoundingClientRect();
      _ndc.set((2 * (x - rect.left)) / Math.max(1, rect.width) - 1, 1 - (2 * (y - rect.top)) / Math.max(1, rect.height));
      ray.setFromCamera(_ndc, camera);
      ray.ray.intersectPlane(_rayPlane, _rayPoint);
      let hit: string | undefined;
      for (const { object } of ray.intersectObjects(scene.children, true)) {
        let parent: T.Object3D | null = object;
        while (parent && !parent.userData.practiceId) parent = parent.parent;
        if (parent?.visible && parent.userData.practiceId !== state.held) {
          hit = parent.userData.practiceId;
          break;
        }
      }
      window.dispatchEvent(
        new CustomEvent('station-aim', {
          detail: { p: [clamp(_rayPoint.x * 100 + 450, 5, 895), clamp(_rayPoint.z * 80 + 250, 0, 500)], hit },
        }),
      );
    };
  }, [state, camera, scene, gl]);

  return createPortal(<StationContents state={state} />, scene);
}

export default function PracticeStage() {
  const active = useStation((s) => s.active);
  return active ? <CloseUp state={active} /> : null;
}
