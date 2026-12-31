import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore, getChemical } from '../../store/useAppStore';
import { ProceduralFlame } from '../../vfx/materials/flame';
import { BurnerFlameEffects } from './BurnerFlameEffects';
import { burnerIsBurning } from '../../engine/burnerEnergy';
import { sampleBurnerReactionEnvelope } from '../../engine/burnerFlameReactions';
import { ALCOHOL_FLAME } from '../../science/flameGeometry';
import { simulationFrameDt } from '../../core/clock';
import { wheelRouter } from '../../input/WheelRouter';
import { openRadialMenu } from '../../ui/RadialMenu';
import { uiText } from '../../utils/uiText';

interface AlcoholBurnerProps {
  id: string;
  position: [number, number, number];
  isOn: boolean;
  intensity: number;
}

// High-clarity borosilicate glass material for the alcohol lamp reservoir (zero transmission pass overhead)
const burnerGlassMaterial = new THREE.MeshPhysicalMaterial({
  color: '#f8fafc',
  opacity: 0.26,
  transparent: true,
  roughness: 0.04,
  metalness: 0.02,
  specularIntensity: 1.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  envMapIntensity: 2.0,
  depthWrite: false,
});

// Alcohol liquid material (pale clear ethanol 96°)
const ethanolLiquidMaterial = new THREE.MeshStandardMaterial({
  color: '#e0f2fe',
  transparent: true,
  opacity: 0.65,
  roughness: 0.12,
  metalness: 0.05,
  depthWrite: false,
});

export const AlcoholBurner = React.memo(function AlcoholBurner({
  id,
  position,
  isOn,
  intensity = 3,
}: AlcoholBurnerProps) {
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const moveMode = useAppStore(state => state.moveMode);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const toggleBurner = useAppStore(state => state.toggleBurner);
  const setSelectedBurnerId = useAppStore(state => state.setSelectedBurnerId);
  const active = useAppStore(state => state.burners[id] ? burnerIsBurning(state.burners[id]) : isOn);
  const isSelected = useAppStore(state => state.selectedBurnerId === id);
  const handlingPiece = useAppStore(state => !!state.draggingPrepPieceId || !!state.benchPrep?.pieces.some(piece => piece.tripodId===id));
  const isDropTarget = useAppStore(state => state.hoveredBurnerId === id && !!state.isDraggingChemical);
  const primedChemical = useAppStore(state => state.burners[id]?.primedChemical);

  const [isHovered, setIsHovered] = useState(false);

  const gauzeRef = useRef<THREE.Mesh>(null);
  const liquidRef = useRef<THREE.Mesh>(null);
  const capGroupRef = useRef<THREE.Group>(null);
  const dropRingRef = useRef<THREE.Mesh>(null);
  const flameTargetRingRef = useRef<THREE.Mesh>(null);
  const gauzeGlowRef = useRef(0);
  const capProgressRef = useRef(active ? 1 : 0);
  const emissiveColorScratch = useMemo(() => new THREE.Color('#ea580c'), []);
  const hotReactionColorScratch = useMemo(() => new THREE.Color('#fef08a'), []);

  const primedColor = useMemo(
    () => (primedChemical ? getChemical(primedChemical).color || '#f8fafc' : '#f8fafc'),
    [primedChemical]
  );

  const isFlameActive = active;

  // Read live reservoir, gauze glow, animated snuffer cap, and drop reticle in useFrame
  useFrame((frame, delta) => {
    const state = useAppStore.getState();
    const burner = state.burners[id];
    const fuel = burner?.fuelLevel_ml ?? 120;
    const maximum = burner?.maxFuel_ml ?? 150;
    const fuelFraction = maximum > 0 ? Math.max(0, Math.min(1, fuel / maximum)) : 0;

    if (liquidRef.current) {
      liquidRef.current.visible = fuelFraction > 0;
      liquidRef.current.position.y = 0.12 + 0.21 * fuelFraction;
      liquidRef.current.scale.y = fuelFraction;
    }

    const burning = burner ? burnerIsBurning(burner) : isOn;
    const dt = simulationFrameDt(delta, state);

    // Smoothly animate snuffer cap lifting & parking beside burner when lit, and returning when snuffed
    if (capGroupRef.current) {
      const targetCap = burning ? 1 : 0;
      const step = 1 - Math.exp(-Math.max(0.001, delta) * 10);
      capProgressRef.current = THREE.MathUtils.lerp(capProgressRef.current, targetCap, step);
      const p = capProgressRef.current;
      const arcLift = Math.sin(p * Math.PI) * 0.52;
      capGroupRef.current.position.set(
        THREE.MathUtils.lerp(0, 0.78, p),
        THREE.MathUtils.lerp(0.86, 0.14, p) + arcLift,
        THREE.MathUtils.lerp(0, 0.36, p)
      );
      capGroupRef.current.rotation.set(
        Math.sin(p * Math.PI) * 0.22,
        THREE.MathUtils.lerp(0, 0.4, p),
        -Math.sin(p * Math.PI) * 0.32
      );
    }

    // Dynamic thermal glow on ceramic wire gauze center
    if (gauzeRef.current) {
      // The opaque diffuser otherwise occludes the entire wick from the default view.
      gauzeRef.current.visible = !burning || !burner?.flameEmission;
      const rxn = burner?.activeReaction;
      const rxnEnv = sampleBurnerReactionEnvelope(rxn);
      const reactionHeatBoost = rxn && rxnEnv > 0 ? Math.min(0.6, ((rxn.peakTemp_c - 500) / 2500) * rxnEnv) : 0;
      const targetGlow = burning ? Math.min(1.4, 0.24 + ((burner?.intensity ?? intensity) / 5) * 0.45 + reactionHeatBoost) : 0;
      gauzeGlowRef.current = THREE.MathUtils.lerp(
        gauzeGlowRef.current,
        targetGlow,
        1 - Math.exp(-Math.max(0.001, dt || delta) * (burning ? 1.2 : 1.8))
      );
      const mat = gauzeRef.current.material as THREE.MeshStandardMaterial;
      emissiveColorScratch.set('#ea580c');
      if (reactionHeatBoost > 0.1) {
        emissiveColorScratch.lerp(hotReactionColorScratch, Math.min(0.65, reactionHeatBoost));
      }
      mat.emissive.copy(emissiveColorScratch);
      mat.emissiveIntensity = gauzeGlowRef.current;
    }

    // Pulse drop-target rings when dragging a chemical over this burner
    const pulse = 1 + Math.sin(frame.clock.elapsedTime * 7.5) * 0.08;
    if (dropRingRef.current) {
      dropRingRef.current.scale.set(pulse, pulse, 1);
    }
    if (flameTargetRingRef.current) {
      flameTargetRingRef.current.scale.set(pulse, pulse, 1);
      flameTargetRingRef.current.rotation.z = frame.clock.elapsedTime * 1.4;
    }
  });

  const handleBurnerClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (moveMode) return;
    const state = useAppStore.getState();
    setSelectedBurnerId(id);

    // If holding a loaded spatula, dip/sprinkle sample directly into the burner!
    if (state.activeTool === 'spatula' && state.spatulaState.chemical && state.spatulaState.mass_g > 0) {
      const chem = state.spatulaState.chemical;
      state.applyChemicalToBurner(id, chem, { source: 'spatula' });
      const remaining = state.spatulaState.mass_g - 0.25;
      if (remaining <= 0.1) {
        state.setSpatulaScoop(null, 0);
      } else {
        state.setSpatulaScoop(chem, Math.round(remaining * 100) / 100, state.spatulaState.color);
      }
      return;
    }

    // Otherwise toggle burner ignition / snuffing directly
    toggleBurner(id);
  };

  const renderPos: [number, number, number] = isDragging
    ? [position[0], position[1] + 0.35, position[2]]
    : position;

  return (
    <group
      name={`alcohol-burner:${id}`}
      position={renderPos}
      onPointerOver={(e) => {
        e.stopPropagation();
        setIsHovered(true);
        wheelRouter.setHoverTarget(id);
        document.body.style.cursor = moveMode ? 'grab' : 'pointer';
      }}
      onPointerOut={() => {
        setIsHovered(false);
        wheelRouter.setHoverTarget(null);
        document.body.style.cursor = 'auto';
      }}
      onPointerDown={(e) => {
        if (moveMode) {
          e.stopPropagation();
          setDraggingVesselId(id);
        }
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        setSelectedBurnerId(id);
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onClick={handleBurnerClick}
    >
      {/* Generous invisible hit cylinder so clicking the lamp/flame to toggle is effortless */}
      <mesh position={[0, 0.78, 0]} visible={false}>
        <cylinderGeometry args={[0.74, 0.74, 1.6, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {((isHovered && !handlingPiece) || isDropTarget) && <BurnerStatus id={id} isDropTarget={isDropTarget} />}

      {/* Subtle hover / selected highlight ring on table */}
      {(isHovered || isSelected || isDropTarget) && (
        <mesh ref={dropRingRef} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[isDropTarget ? 0.74 : 0.7, isDropTarget ? 0.88 : 0.78, 36]} />
          <meshBasicMaterial
            color={isDropTarget ? '#f97316' : isFlameActive ? '#f59e0b' : '#38bdf8'}
            transparent
            opacity={isDropTarget ? 0.85 : isHovered ? 0.55 : 0.32}
          />
        </mesh>
      )}

      {/* Floating Flame-Zone Drop Target Reticle when dragging chemical over burner */}
      {isDropTarget && (
        <group position={[0, 1.24, 0]}>
          <mesh ref={flameTargetRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.38, 0.48, 32]} />
            <meshBasicMaterial
              color={isFlameActive ? '#fb923c' : '#38bdf8'}
              transparent
              opacity={0.85}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* ============================================================ */}
      {/* 1. STAINLESS STEEL TRIPOD STAND WITH CERAMIC WIRE GAUZE     */}
      {/* ============================================================ */}
      <group position={[0, 0, 0]}>
        {/* Top Triangular/Circular Steel Ring */}
        <mesh position={[0, 1.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.7, 0.04, 16, 32]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
        </mesh>

        {/* Wire Gauze Mesh Platform (10x10 woven stainless mesh) */}
        <mesh position={[0, 1.48, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.3, 1.3, 10, 10]} />
          <meshStandardMaterial
            color="#94a3b8"
            roughness={0.55}
            metalness={0.75}
            wireframe={true}
          />
        </mesh>

        {/* Ceramic Thermal Diffuser Center (Lưới amiăng tản nhiệt) */}
        <mesh ref={gauzeRef} position={[0, 1.49, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.42, 32]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive="#ea580c"
            emissiveIntensity={0}
            roughness={0.9}
          />
        </mesh>

        {/* Primed chemical sample mound waiting on unlit burner */}
        {!isFlameActive && primedChemical && (
          <group position={[0, 1.52, 0]}>
            <mesh scale={[1.2, 0.55, 1.1]} castShadow>
              <dodecahedronGeometry args={[0.11, 1]} />
              <meshStandardMaterial
                color={primedColor}
                roughness={0.65}
                metalness={0.18}
                emissive={primedColor}
                emissiveIntensity={0.22}
              />
            </mesh>
          </group>
        )}

        {/* Tripod Legs (3 Stainless Steel Rods) */}
        {[-Math.PI / 6, Math.PI / 2, (7 * Math.PI) / 6].map((angle, i) => {
          const r = 0.62;
          const x = Math.cos(angle) * r;
          const z = Math.sin(angle) * r;
          return (
            <group key={i} position={[x, 0.7, z]}>
              <mesh
                rotation={[
                  -Math.sin(angle) * 0.12,
                  0,
                  Math.cos(angle) * 0.12
                ]}
                castShadow
              >
                <cylinderGeometry args={[0.04, 0.045, 1.55, 16]} />
                <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.85} />
              </mesh>
              {/* Rubber foot pad */}
              <mesh position={[0, -0.78, 0]}>
                <cylinderGeometry args={[0.065, 0.065, 0.05, 16]} />
                <meshStandardMaterial color="#1e293b" roughness={0.9} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ============================================================ */}
      {/* 2. AUTHENTIC GLASS ALCOHOL BURNER VESSEL (ĐÈN CỒN THỦY TINH) */}
      {/* ============================================================ */}
      <group position={[0, 0, 0]}>
        {/* Glass Base Foot Ring for anti-tip stability */}
        <mesh position={[0, 0.03, 0]} material={burnerGlassMaterial} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.62, 0.06, 32]} />
        </mesh>

        {/* Conical/Spherical Borosilicate Flask Body */}
        <mesh position={[0, 0.35, 0]} material={burnerGlassMaterial} castShadow>
          <sphereGeometry args={[0.52, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.85]} />
        </mesh>

        {/* Liquid Ethanol inside burner with dynamic fuel level */}
        <mesh ref={liquidRef} position={[0, 0.28, 0]} material={ethanolLiquidMaterial}>
          <cylinderGeometry args={[0.44, 0.48, 0.42, 24]} />
        </mesh>

        {/* Brass / Collar Neck */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.2, 0.12, 24]} />
          <meshStandardMaterial
            color="#d97706"
            emissive={isHovered ? '#f59e0b' : '#000000'}
            emissiveIntensity={isHovered ? 0.25 : 0}
            roughness={0.28}
            metalness={0.86}
          />
        </mesh>

        {/* Ceramic Wick Holder Bushing */}
        <mesh position={[0, 0.74, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.14, 0.09, 24]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive={isHovered ? '#38bdf8' : '#000000'}
            emissiveIntensity={isHovered ? 0.28 : 0}
            roughness={0.55}
            metalness={0.12}
          />
        </mesh>

        {/* Braided Cotton Wick */}
        <mesh position={[0, 0.82, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.14, 16]} />
          <meshStandardMaterial
            color={isFlameActive ? '#1e293b' : '#f1f5f9'}
            emissive={isFlameActive ? '#ea580c' : '#000000'}
            emissiveIntensity={isFlameActive ? 0.95 : 0}
            roughness={0.8}
          />
        </mesh>

        {/* Submerged Wick inside ethanol reservoir */}
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.55, 12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
        </mesh>

        {/* ======================================================== */}
        {/* 3. SMOOTHLY ANIMATED SAFETY SNUFFER CAP                  */}
        {/* ======================================================== */}
        <group
          ref={capGroupRef}
          position={isFlameActive ? [0.78, 0.14, 0.36] : [0, 0.86, 0]}
          onClick={handleBurnerClick}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.07, 0.15, 0.28, 24]} />
            <meshPhysicalMaterial
              color="#f8fafc"
              emissive={isHovered ? '#38bdf8' : '#000000'}
              emissiveIntensity={isHovered ? 0.18 : 0}
              roughness={0.2}
              metalness={0.2}
              clearcoat={0.65}
            />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.065, 16, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.7} />
          </mesh>
        </group>

        {/* ======================================================== */}
        {/* 4. MULTI-LAYER REALISTIC ALCOHOL FLAME + REACTION VFX    */}
        {/* ======================================================== */}
        {isFlameActive && (
          <ProceduralFlame burnerId={id} intensity={intensity} position={[0, ALCOHOL_FLAME.baseY, 0]} />
        )}
        <BurnerFlameEffects burnerId={id} />
      </group>
    </group>
  );
});

function BurnerStatus({ id, isDropTarget }: { id: string; isDropTarget: boolean }) {
  const burner = useAppStore(state => state.burners[id]);
  const draggingChem = useAppStore(state => state.isDraggingChemical);
  const vi = useAppStore(state => state.language !== 'en');
  if (!burner) return null;
  const lit = burnerIsBurning(burner);
  const rxn = burner.activeReaction;

  return (
    <Html position={[0, 1.95, 0]} center style={{ pointerEvents: 'none' }}>
      <div className={`rounded-xl border px-2.5 py-1.5 text-[11px] text-white shadow-xl backdrop-blur-md whitespace-nowrap ${
        isDropTarget
          ? 'bg-amber-950/95 border-amber-400/70'
          : lit
            ? 'bg-slate-950/92 border-orange-400/50'
            : 'bg-slate-950/92 border-sky-400/40'
      }`}>
        {isDropTarget && draggingChem ? (
          <div className="font-bold text-amber-200">
            {lit
              ? (vi ? uiText(`🔥 Thả ${draggingChem} vào ngọn lửa!`) : `🔥 Drop ${draggingChem} into flame!`)
              : draggingChem === 'C2H5OH'
                ? (vi ? uiText('⛽ Thả để nạp cồn an toàn') : '⛽ Drop to refuel safely')
                : (vi ? uiText(`🧪 Đặt mẫu ${draggingChem} lên đèn`) : `🧪 Prime ${draggingChem} on burner`)}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1.5 font-semibold">
              <span className={`inline-block w-2 h-2 rounded-full ${lit ? 'bg-orange-400 animate-pulse' : 'bg-slate-500'}`} />
              <span>{vi ? (lit ? uiText('Đèn cồn đang cháy') : uiText('Đèn cồn đang tắt')) : (lit ? 'Burner Lit' : 'Burner Off')}</span>
              <span className="text-slate-400">·</span>
              <span className="font-mono text-amber-300">{(burner.fuelLevel_ml ?? 120).toFixed(0)} mL</span>
              <span className="text-slate-400">·</span>
              <span>{vi ? uiText('Bấc') : 'Wick'} {burner.intensity}/5</span>
            </div>
            {rxn ? (
              <div className="text-[10px] font-bold mt-0.5" style={{ color: rxn.primaryColor }}>
                ✨ {vi ? rxn.name_vi : rxn.name_en}
              </div>
            ) : burner.primedChemical ? (
              <div className="text-[10px] text-amber-300 mt-0.5">
                {vi ? uiText(`🧪 Mẫu chờ: ${burner.primedChemical} · Nhấp để châm lửa!`) : `🧪 Primed: ${burner.primedChemical} · Click to ignite!`}
              </div>
            ) : (
              <div className="text-[10px] text-slate-300 mt-0.5">
                {vi
                  ? uiText('Nhấp bật/tắt (B) · Cuộn chỉnh bấc · Kéo hóa chất vào lửa!')
                  : 'Click on/off (B) · Scroll wick · Drag chemicals into flame!'}
              </div>
            )}
          </>
        )}
      </div>
    </Html>
  );
}

export default AlcoholBurner;
