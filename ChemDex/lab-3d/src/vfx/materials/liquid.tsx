import { suspensionCloudiness } from '../../science/suspensionCloudiness';
import { getPrecipitateProfile } from '../../simulation/core/SimulationConfig';
import { inFlightTint } from '../../handling/instrumentState';
import { simulationFrameDt } from '../../core/clock';
import { advanceSurfaceTilt, surfaceDiskRadius } from '../../science/surfaceTilt';
import { frameSmoothing } from '../../science/dampedOscillator';
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChemical } from '../../store/useAppStore';
import { useVesselVisualRuntime, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { NOOP_RAYCAST } from '../../utils/raycast';
import { useQualityStore } from '../quality';
import { getVesselInnerRadius } from './glass';
import { getCausticTexture } from '../textures';
import { SimulationEngine } from '../../simulation/core/SimulationEngine';
import { liquidSurfaceVolume } from '../../engine/waterPhase';
import { PourController } from '../../pour/controller/PourController';
import { vfxBus } from '../bus';
import { reactionSimulationEngine } from '../reactions/ReactionSimulationEngine';
import { solveLevel } from '../../pour/physics/retained';
import { stockImmersion } from '../../science/stockImmersion';
import { solveStockLiquidSurface } from '../../science/stockLiquidSurface';
import { liquidInventoryMass } from '../../handling/solidOccupancy';
import { getVesselProfile } from '../../pour/physics/profiles';

import { VesselType } from '../../types/chemistry';
import { liquidGeometry, liquidLevelForVolume, vesselInterior } from '../../science/vesselDimensions';
import { isSodiumWaterReaction } from '../../science/sodiumWater';
import { chlorideHaze } from '../../science/benchObservation';
import { currentMixedPrecipitateTurbidity } from '../../simulation/render/precipitateTurbidity';
import { copperComplexFilter } from '../../science/benchObservation';
import { supernatantColor } from '../../science/supernatantAppearance';
import { pourContactRemaining } from '../../science/pourContactActivity';
import { liquidOpacity, suspensionColorWeight, multiChromophoreBeerLambertColor } from '../../science/liquidOptics';
import { getVesselVisualChannels } from '../visualChannels';
import { createLiquidVolumeGeometry, liquidMeshLayout, liquidMeshOrigin } from './liquidGeometry';
import { LIQUID_SURFACE_GLSL } from './liquidSurfaceShader';
import { impactRippleStrength, MAX_SURFACE_RIPPLES, SurfaceRipples } from './surfaceRipples';
import { VORTEX_GLSL } from '../../science/liquidVortex';
import { supportsVesselVortex, vesselVortexSurface } from '../../science/vesselLiquidMotion';
import { FOAM_CELL_DIAMETER_M, shadeFoamCells } from './foamAppearance';
import { metersPerModelUnit } from '../../science/sceneUnits';
import { LiquidAppearanceField } from '../../simulation/effects/LiquidAppearanceField';
import { createSpatialLiquidAppearance, shadeSpatialLiquid } from './spatialLiquidAppearance';

interface LiquidProps {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml?: number;
  volumeOverride_ml?: number;
  bottomVolume_ml?: number;
  colorOverride?: string;
  appearance?: 'solution' | 'foam';
}

// Scratch transforms reused between animation frames.
const _scratchPos = new THREE.Vector3();
const _scratchVel = new THREE.Vector3();
const _scratchAccel = new THREE.Vector3();
const _scratchNormal = new THREE.Vector3();
const _localPlane = new THREE.Plane();
const _scratchTargetColor = new THREE.Color();
const _scratchQuat = new THREE.Quaternion();
const _ripplePoint = new THREE.Vector3();
const _invContainerQuat = new THREE.Quaternion();
const _worldGravityNormal = new THREE.Vector3();
const _negWorldGravity = new THREE.Vector3();
const _localUpNormal = new THREE.Vector3();
const _localSurfPt = new THREE.Vector3();
const _worldSurfPt = new THREE.Vector3();
const _bottomPoint = new THREE.Vector3();
const _zAxis = new THREE.Vector3(0, 0, 1);

const gelOpticalFactor = getPrecipitateProfile('Al(OH)3').cloudinessFactor;

export const RealisticLiquid = React.memo(function RealisticLiquid({
  vesselId,
  vesselType,
  capacity_ml = 250,
  volumeOverride_ml,
  bottomVolume_ml = 0,
  colorOverride,
  appearance = 'solution',
}: LiquidProps) {
  const visualRuntime = useVesselVisualRuntime(), visualStore = useVesselVisualStore();
  const baseY = liquidGeometry(vesselType).floorY;
  const colorSampleRevision = useRef(-1);
  const initialColor = useMemo(() => {
    const vessel = visualStore.getState().vessels[vesselId];
    return colorOverride || (vessel && supernatantColor(vessel.contents, vessel.volume_ml))
      || vessel?.liquidColor || '#ffffff';
  }, [vesselId, colorOverride]);
  const meshGroupRef = useRef<THREE.Group>(null);
  const liquidMeshRef = useRef<THREE.Mesh<THREE.LatheGeometry>>(null);
  const meniscusMeshRef = useRef<THREE.Mesh>(null);
  const causticMeshRef = useRef<THREE.Mesh>(null);
  const appearanceField = useMemo(() => visualRuntime?.appearance ?? new LiquidAppearanceField(), [vesselId, visualRuntime]);
  const spatialAppearance = useMemo(() => createSpatialLiquidAppearance(appearanceField), [appearanceField]);
  useEffect(() => () => spatialAppearance.dispose(), [spatialAppearance]);

  // Slosh spring physics state stored in refs (no GC)
  const slosh = useRef({
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    lastWorldPos: new THREE.Vector3(),
    lastVelocity: new THREE.Vector3(),
    initialized: false,
    epoch: -1,
  });

  const surfaceRipples = useMemo(() => new SurfaceRipples(), [vesselId, visualRuntime]);

  const lightweight = useQualityStore(state => state.effectiveTier === 'potato');

  // Dynamic clipping plane dedicated to this vessel's fluid surface
  const clippingPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);
  const bottomPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6), []);
  const planeCache = useRef<{ profile: object; tilt: number; volume: number; offset: number; depth: number; bottom: number; lowerOffset: number; stock: object | null; nx: number; nz: number } | null>(null);

  const geometryProfile = useMemo(() => getVesselProfile(vesselType), [vesselType]);
  const innerGeometries = useMemo(() => {
    const layout = liquidMeshLayout(geometryProfile, 0, baseY, 0);
    return new Map([[layout.key, createLiquidVolumeGeometry(geometryProfile, layout)]]);
  }, [geometryProfile, baseY]);
  const innerGeom = innerGeometries.get('64:0:-1')!;
  useEffect(() => () => { for (const geometry of innerGeometries.values()) geometry.dispose(); }, [innerGeometries]);

  // Caustic texture
  const causticTex = useMemo(() => getCausticTexture(256), []);

  // Uniforms for custom shader modifications
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uFillY: { value: baseY },
    uVortex: { value: new THREE.Vector4(1, 0, baseY, 0) },
    uBaseY: { value: baseY },
    uSurfaceRadius: { value: 0.5 },
    uFoamCellScale: { value: metersPerModelUnit(getVesselProfile(vesselType, capacity_ml)) / FOAM_CELL_DIAMETER_M },
    uFoamCapRadius: { value: 0.5 },
    uSurfaceWaveLimit: { value: 0 },
    uWorldToVessel: { value: new THREE.Matrix4() },
    uBodyPlane: { value: new THREE.Vector4(0, 1, 0, 0) },
    uBodyLowerPlane: { value: new THREE.Vector4(0, 0, 0, -1e20) },
    uInteriorCount: { value: vesselInterior(vesselType).points.length },
    uInterior: { value: Array.from({ length: 32 }, (_, i) => {
      const point = vesselInterior(vesselType).points[i] ?? vesselInterior(vesselType).points.at(-1)!;
      return new THREE.Vector2(point[0], point[1]);
    }) },
    uLiquidColor: { value: new THREE.Color(initialColor) },
    uDropSpot: { value: new THREE.Vector4(0, 0, 1, 0) },
    uDropTint: { value: new THREE.Color() },
    uSuspensionColor: { value: new THREE.Color('#f8fafc') },
    uTurbidity: { value: 0.0 }, // 0 = clear, 1 = milky BaSO4/AgCl
    uBoilingIntensity: { value: 0.0 },
    uSurfaceRipples: { value: Array.from({ length: MAX_SURFACE_RIPPLES }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uSurfaceRippleCount: { value: 0 },
    uSloshTilt: { value: new THREE.Vector2(0, 0) },
    uSloshSpeed: { value: 0.0 },
    uSloshAngle: { value: 0.0 },
    uPourAgitation: { value: 0.0 },
    uMixingPoint: { value: new THREE.Vector3(0, 0, 0) },
    uMixingRadius: { value: 0.0 },
    uMixingColor: { value: new THREE.Color('#ffffff') },
    uMixingStrength: { value: 0.0 },
    uHasActiveReaction: { value: 0.0 },
    uReactionProgress: { value: 0.0 },
    uReactionInitialColor: { value: new THREE.Color('#38bdf8') },
    uReactionTargetColor: { value: new THREE.Color('#38bdf8') },
  }), [baseY, vesselType, initialColor, capacity_ml]);

  useEffect(() => {
    const exposedSurface = () => {
      const state = visualStore.getState();
      const sample = state.vessels[vesselId];
      surfaceRipples.syncTimeline(state.pourEpoch, sample?.effectSampleRevision ?? 0);
      return !!sample && !sample.isShattered && appearance !== 'foam'
        && (volumeOverride_ml === undefined || volumeOverride_ml >= sample.volume_ml - 1e-8);
    };
    const ripple = vfxBus.on('surface:ripple', event => {
      if ((event.vesselId && event.vesselId !== vesselId) || !exposedSurface()) return;
      const cap = meniscusMeshRef.current, group = meshGroupRef.current;
      if (!cap || !group) return;
      if (event.scope) {
        const manager = visualRuntime?.manager ?? SimulationEngine.findManager(vesselId);
        if (event.scope !== manager?.boilingSystem && event.scope !== manager?.boilingSystem?.rippleScope) return;
      } else if (visualRuntime?.externallyStepped) return;
      if ('localPoint' in event) _ripplePoint.fromArray(event.localPoint);
      else if ('worldPoint' in event) group.worldToLocal(_ripplePoint.fromArray(event.worldPoint));
      else {
        const scale = uniforms.uSurfaceRadius.value;
        _ripplePoint.set(event.x * scale, -event.z * scale, 0).applyQuaternion(cap.quaternion).add(cap.position);
      }
      surfaceRipples.add(_ripplePoint, event.intensity);
    });
    const pour = vfxBus.on('pour:impact', event => {
      if (visualRuntime?.externallyStepped || event.targetId !== vesselId || !exposedSurface() || !meshGroupRef.current) return;
      const strength = impactRippleStrength(event.volume_ml ?? 0);
      if (strength === 0) return;
      meshGroupRef.current.worldToLocal(_ripplePoint.fromArray(event.position));
      surfaceRipples.add(_ripplePoint, strength);
    });
    const reset = vfxBus.on('vessel:sample-reset', event => {
      if (event.vesselId !== vesselId || visualRuntime?.externallyStepped) return;
      surfaceRipples.clear();
      slosh.current.initialized=false;
      if (!visualRuntime?.appearance) appearanceField.reset();
    });
    return () => { ripple(); pour(); reset(); };
  }, [appearance, appearanceField, surfaceRipples, uniforms, vesselId, visualRuntime, visualStore, volumeOverride_ml]);

  // Liquid Material with physical absorption, clearcoat, and turbidity
  const liquidMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColor),
      roughness: appearance === 'foam' ? 0.8 : 0.08,
      metalness: 0,
      specularIntensity: 0.9,
      clearcoat: lightweight ? 0 : appearance === 'foam' ? 0.15 : 0.8,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.12,
      clippingPlanes: [clippingPlane, bottomPlane],
      clipShadows: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    mat.customProgramCacheKey = () => `chemlab_spatial_liquid_v12_${appearance}`;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uFillY = uniforms.uFillY;
      shader.uniforms.uVortex = uniforms.uVortex;
      shader.uniforms.uBaseY = uniforms.uBaseY;
      shader.uniforms.uWorldToVessel = uniforms.uWorldToVessel;
      shader.uniforms.uBodyPlane = uniforms.uBodyPlane;
      shader.uniforms.uBodyLowerPlane = uniforms.uBodyLowerPlane;
      shader.uniforms.uLiquidColor = uniforms.uLiquidColor;
      shader.uniforms.uSuspensionColor = uniforms.uSuspensionColor;
      shader.uniforms.uTurbidity = uniforms.uTurbidity;
      shader.uniforms.uBoilingIntensity = uniforms.uBoilingIntensity;
      shader.uniforms.uMixingPoint = uniforms.uMixingPoint;
      shader.uniforms.uMixingRadius = uniforms.uMixingRadius;
      shader.uniforms.uMixingColor = uniforms.uMixingColor;
      shader.uniforms.uMixingStrength = uniforms.uMixingStrength;
      shader.uniforms.uHasActiveReaction = uniforms.uHasActiveReaction;
      shader.uniforms.uReactionProgress = uniforms.uReactionProgress;
      shader.uniforms.uReactionInitialColor = uniforms.uReactionInitialColor;
      shader.uniforms.uReactionTargetColor = uniforms.uReactionTargetColor;

      shader.vertexShader = `
        varying vec3 vWorldPosition;
        varying vec3 vLiquidModelPosition;
        ${shader.vertexShader}
      `;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vLiquidModelPosition = transformed;
        `
      );

      shader.fragmentShader = `
        uniform float uTime;
        uniform float uFillY;
        uniform float uBaseY;
        uniform mat4 uWorldToVessel;
        uniform vec3 uLiquidColor;
        uniform vec3 uSuspensionColor;
        uniform float uTurbidity;
        uniform float uBoilingIntensity;
        uniform vec3 uMixingPoint;
        uniform float uMixingRadius;
        uniform vec3 uMixingColor;
        uniform float uMixingStrength;
        uniform float uHasActiveReaction;
        uniform float uReactionProgress;
        uniform vec3 uReactionInitialColor;
        uniform vec3 uReactionTargetColor;
        varying vec3 vWorldPosition;
        varying vec3 vLiquidModelPosition;
        uniform vec4 uBodyPlane;
        uniform vec4 uBodyLowerPlane;
        ${VORTEX_GLSL}
        ${shader.fragmentShader}
      `;

      // Keep the same physical planes on the material for contacts/audits,
      // but evaluate GPU clipping near the support point. Subtracting large
      // view/world heights loses a thin upright layer in Float32 arithmetic.
      shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        if (uVortex.y > 0.0000001) {
          vec3 bodyPoint = (uWorldToVessel * vec4(vWorldPosition, 1.0)).xyz;
          if (bodyPoint.y > vortexLevel(bodyPoint.xz)) discard;
        } else if (dot(uBodyPlane.xyz, vLiquidModelPosition) > uBodyPlane.w) discard;
        if (dot(uBodyLowerPlane.xyz, vLiquidModelPosition) < uBodyLowerPlane.w - 0.0005) discard;
      `);

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        `
        vec3 vesselPosition = (uWorldToVessel * vec4(vWorldPosition, 1.0)).xyz;
        vec3 vDir = normalize(vViewPosition);
        float rim = 1.0 - abs(dot(vDir, normal));
        rim = pow(rim, 2.0);

        // Crisp liquid-liquid interfacial refraction highlight when an immiscible bottom phase exists
        if (uBodyLowerPlane.w > -1e10) {
          float interfaceDist = abs(dot(uBodyLowerPlane.xyz, vLiquidModelPosition) - uBodyLowerPlane.w);
          float interfaceBand = 1.0 - smoothstep(0.0, 0.0085, interfaceDist);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.96, 0.99, 1.0), interfaceBand * 0.28);
          gl_FragColor.a = min(0.98, gl_FragColor.a + interfaceBand * 0.14);
        }

        // A small reflected edge, never an opaque or emissive volume of water.
        gl_FragColor.a = min(0.98, gl_FragColor.a + rim * 0.08);

        // Three.js applies the display transform once, after all linear mixing.
        #include <tonemapping_fragment>
        `
      );
      if (appearance === 'foam') shadeFoamCells(shader, uniforms.uFoamCellScale, uniforms.uFoamCapRadius, false);
      else shadeSpatialLiquid(shader, spatialAppearance.uniforms, '(uWorldToVessel * vec4(vWorldPosition, 1.0)).xyz', false);
    };

    return mat;
  }, [clippingPlane, bottomPlane, uniforms, initialColor, appearance, spatialAppearance, lightweight]);

  // Meniscus Surface Disk Material
  const meniscusMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColor),
      roughness: appearance === 'foam' ? 0.75 : 0.06,
      metalness: 0,
      specularIntensity: 0.95,
      clearcoat: lightweight ? 0 : 0.9,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // A surface sheet has no second wall behind the first.
    mat.forceSinglePass = true;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uVortex = uniforms.uVortex;
      shader.uniforms.uFillY = uniforms.uFillY;
      shader.uniforms.uBoilingIntensity = uniforms.uBoilingIntensity;
      shader.uniforms.uSurfaceRipples = uniforms.uSurfaceRipples;
      shader.uniforms.uSurfaceRippleCount = uniforms.uSurfaceRippleCount;
      shader.uniforms.uSurfaceRadius = uniforms.uSurfaceRadius;
      shader.uniforms.uSurfaceWaveLimit = uniforms.uSurfaceWaveLimit;
      shader.uniforms.uSloshSpeed = uniforms.uSloshSpeed;
      shader.uniforms.uSloshAngle = uniforms.uSloshAngle;
      shader.uniforms.uPourAgitation = uniforms.uPourAgitation;
      shader.uniforms.uWorldToVessel = uniforms.uWorldToVessel;
      shader.uniforms.uInterior = uniforms.uInterior;
      shader.uniforms.uInteriorCount = uniforms.uInteriorCount;

      shader.uniforms.uDropSpot = uniforms.uDropSpot;
      shader.uniforms.uDropTint = uniforms.uDropTint;
      shader.vertexShader = `
        varying vec3 vCapWorld;
        uniform float uTime;
        uniform float uFillY;
        ${VORTEX_GLSL}
        uniform float uBoilingIntensity;
        uniform vec4 uSurfaceRipples[${MAX_SURFACE_RIPPLES}];
        uniform int uSurfaceRippleCount;
        uniform float uSurfaceRadius;
        uniform float uSurfaceWaveLimit;
        uniform float uSloshSpeed;
        uniform float uSloshAngle;
        uniform float uPourAgitation;
        ${LIQUID_SURFACE_GLSL}
        ${shader.vertexShader}
      `;

      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        objectNormal = liquidSurfaceNormal(position.xy);
      `);

      shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', `
        #include <worldpos_vertex>
        vCapWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `);
      shader.fragmentShader = `
        varying vec3 vCapWorld;
        uniform vec4 uDropSpot;
        uniform vec3 uDropTint;
        uniform mat4 uWorldToVessel;
        uniform vec2 uInterior[32];
        uniform int uInteriorCount;
        ${shader.fragmentShader}
      `.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        vec3 capLocal = (uWorldToVessel * vec4(vCapWorld, 1.0)).xyz;
        if (capLocal.y < uInterior[0].y - 0.0001 || capLocal.y > uInterior[uInteriorCount - 1].y + 0.0001) discard;
        float wallRadius = 0.0;
        if (uInteriorCount >= 2) {
          int lo = 0;
          int hi = uInteriorCount - 1;
          for (int k = 0; k < 5; k++) {
            int mid = (lo + hi) / 2;
            if (uInterior[mid].y <= capLocal.y) lo = mid; else hi = mid;
          }
          vec2 a = uInterior[lo];
          vec2 b = uInterior[min(lo + 1, uInteriorCount - 1)];
          float dy = b.y - a.y;
          wallRadius = dy > 0.000001 ? mix(a.x, b.x, clamp((capLocal.y - a.y) / dy, 0.0, 1.0)) : b.x;
        }
        if (length(capLocal.xz) > wallRadius + 0.0001) discard;
        float wallRadialNorm = wallRadius > 0.001 ? clamp(length(capLocal.xz) / wallRadius, 0.0, 1.0) : 0.0;
      `).replace('#include <tonemapping_fragment>', `
        // The thin, concentrated skin at impact is narrower than an atlas voxel.
        // The same local coordinates and wall clip as the meniscus keep it inside the glass.
        if (uDropSpot.w > 0.001) {
          vec2 uvDrop = (capLocal.xz - uDropSpot.xy) / uDropSpot.z;
          float r2Drop = dot(uvDrop, uvDrop);
          if (r2Drop < 7.0) {
            float edge = sin(uvDrop.x * 5.4 + uvDrop.y * 2.6) * cos(uvDrop.y * 3.7 - uvDrop.x);
            float mask = exp(-r2Drop * (1.1 + 0.38 * edge)) * uDropSpot.w;
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uDropTint, mask);
            gl_FragColor.a = mix(gl_FragColor.a, 0.91, mask);
          }
        }
        // Capillary glass-wetting contact meniscus highlight along the inner vessel wall
        float meniscusRim = smoothstep(0.93, 0.998, wallRadialNorm);
        float grazing = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
        float reflection = pow(grazing, 5.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, min(vec3(1.0), gl_FragColor.rgb * 1.16 + vec3(0.14)), meniscusRim * 0.35);
        gl_FragColor.a = min(0.96, gl_FragColor.a + meniscusRim * 0.24 + reflection * 0.48);
        #include <tonemapping_fragment>
      `);

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += liquidSurfaceHeight(position.xy);
        `
      );
      if (appearance === 'foam') shadeFoamCells(shader, uniforms.uFoamCellScale, uniforms.uFoamCapRadius, true);
      else shadeSpatialLiquid(shader, spatialAppearance.uniforms, '(uWorldToVessel * vec4(vCapWorld, 1.0)).xyz', true);
    };
    mat.customProgramCacheKey = () => `chemlab_meniscus_spatial_v11_drops_${appearance}`;

    return mat;
  }, [uniforms, initialColor, appearance, spatialAppearance, lightweight]);

  useEffect(() => () => { liquidMaterial.dispose(); meniscusMaterial.dispose(); },
    [liquidMaterial, meniscusMaterial]);

  const previousFillFraction = useRef<number | null>(null);
  const simulationTime = useRef(0);

  // Underdamped spring-damper slosh physics in useFrame
  useFrame((state, delta) => {
    const vessel = visualStore.getState().vessels[vesselId];
    if (!vessel || !meshGroupRef.current) return;
    surfaceRipples.syncTimeline(visualStore.getState().pourEpoch, vessel.effectSampleRevision ?? 0);

    const timeScale = visualStore.getState().timeScale;
    const isPaused = visualStore.getState().isSimulationPaused;
    const dt = simulationFrameDt(delta, { timeScale, isSimulationPaused: isPaused });

    const previousTime = simulationTime.current;
    simulationTime.current = visualRuntime?.elapsed?.() ?? previousTime + dt;
    uniforms.uTime.value = simulationTime.current;
    const rewind = simulationTime.current < previousTime;
    if (rewind) surfaceRipples.clear();
    const sl = slosh.current;
    const epoch = visualStore.getState().pourEpoch;
    if (rewind || sl.epoch !== epoch) {
      sl.initialized=false;
      sl.epoch=epoch;
    }
    else surfaceRipples.advance(simulationTime.current - previousTime);

    const stockDensity = vessel.volume_ml > 0 ? liquidInventoryMass(vessel) / vessel.volume_ml : 1;
    const stock = stockImmersion(vessel, stockDensity);
    // Layer overrides are CUMULATIVE LIQUID inventory, not geometric volume.
    // Keep the original phase ledgers/densities while solving each interface.
    const upright = stock ? solveStockLiquidSurface(vessel, [0, 1, 0], stockDensity, volumeOverride_ml) : null;
    const volume = upright?.grossVolume_ml ?? (volumeOverride_ml ?? liquidSurfaceVolume(vessel));
    const capacity = vessel.capacity_ml ?? capacity_ml;
    const targetFillFraction = Math.max(0, Math.min(1.0, volume / capacity));

    // Finite arrivals already advance inventory gradually. A second display
    // lag separates the water mesh from its physical contacts and floating Na.
    const fillDiff = targetFillFraction - (previousFillFraction.current ?? targetFillFraction);
    previousFillFraction.current = targetFillFraction;
    const agitation = dt > 0 ? Math.min(1, Math.max(0, -fillDiff) / dt * 0.2) : 0;
    uniforms.uPourAgitation.value = Math.max(agitation, uniforms.uPourAgitation.value * Math.exp(-3 * dt));
    const fillFraction = targetFillFraction;

    // Check if there is actual liquid solvent present in the vessel
    const hasLiquidSubstance = vessel.substances && vessel.substances.length > 0 && vessel.substances.some((sub) => {
      const c = getChemical(sub);
      return c && c.type !== 'solid';
    });

    // Hide fluid when empty, shattered, or if vessel only contains dry solids without solvent
    if (vessel.isShattered || !(volume > 0) || (!hasLiquidSubstance && !vessel.liquidColor)) {
      sl.initialized=false;
      if (!visualRuntime?.appearance) appearanceField.reset();
      if (liquidMeshRef.current) liquidMeshRef.current.visible = false;
      if (meniscusMeshRef.current) meniscusMeshRef.current.visible = false;
      if (causticMeshRef.current) causticMeshRef.current.visible = false;
      return;
    }

    if (liquidMeshRef.current) liquidMeshRef.current.visible = true;
    if (meniscusMeshRef.current) meniscusMeshRef.current.visible = true;
    if (causticMeshRef.current) causticMeshRef.current.visible = true;

    // Same inventory-derived surface as dosing, recoil and buoyancy.
    const fillY = liquidLevelForVolume(vesselType, volume, capacity);
    uniforms.uFillY.value = fillY;
    const vortex = vessel.liquidMotion ? vesselVortexSurface(vessel) : supportsVesselVortex(vessel)
      ? (visualRuntime?.manager ?? SimulationEngine.findManager(vesselId))?.vortex.surface : undefined;
    uniforms.uVortex.value.set((vortex?.coreRadius ?? 1) ** 2, vortex?.amplitude ?? 0,
      vortex?.offset ?? fillY, vortex?.angularSpeed_rad_s ?? 0);

    const surfaceR = getVesselInnerRadius(vesselType, fillY - baseY);
    uniforms.uSurfaceRadius.value = surfaceR;

    // Update liquid color and turbidity (with Beer-Lambert subtractive mixing for multi-chromophore solutions)
    const dissolvedColor = supernatantColor(vessel.contents, vessel.volume_ml)
      ?? multiChromophoreBeerLambertColor(vessel.contents, vessel.volume_ml);
    const pendingTint = visualRuntime?.externallyStepped ? undefined : inFlightTint(vesselId, visualStore.getState().pourEpoch);
    const liquidColorHex = colorOverride || pendingTint || dissolvedColor || vessel.liquidColor || '#38bdf8';
    _scratchTargetColor.set(liquidColorHex);
    const replacedSample = colorSampleRevision.current !== (vessel.effectSampleRevision ?? 0);
    if (replacedSample) {
      if (!visualRuntime?.appearance) appearanceField.reset();
      colorSampleRevision.current = vessel.effectSampleRevision ?? 0;
      uniforms.uLiquidColor.value.copy(_scratchTargetColor);
      uniforms.uMixingStrength.value = 0;
      uniforms.uHasActiveReaction.value = 0;
      uniforms.uTurbidity.value = 0;
    } else if (visualRuntime?.externallyStepped) {
      // Automatic samples advance in fixed steps, including paused seeks
      // and movie capture. A display-frame lerp can freeze an earlier color.
      uniforms.uLiquidColor.value.copy(_scratchTargetColor);
    } else uniforms.uLiquidColor.value.lerp(_scratchTargetColor, frameSmoothing(0.1, dt));
    liquidMaterial.color.copy(uniforms.uLiquidColor.value);
    liquidMaterial.attenuationColor.copy(uniforms.uLiquidColor.value);
    meniscusMaterial.color.copy(uniforms.uLiquidColor.value);

    // Dynamic Turbidity & Cloudiness from physical simulation and dedicated reaction controller
    const simMgr = (visualRuntime?.manager ?? SimulationEngine.findManager(vesselId));
    const simRuntime = visualRuntime?.externallyStepped ? undefined : reactionSimulationEngine.getRuntime(vesselId);
    let targetTurbidity = (vessel.turbidity !== undefined && vessel.turbidity > 0)
      ? vessel.turbidity
      : (vessel.hasPrecipitate ? 0.85 : 0.0);
    const suspensionTurbidity = simMgr ? currentMixedPrecipitateTurbidity(vessel, simMgr) : null;
    uniforms.uSuspensionColor.value.set(appearance === 'foam' ? liquidColorHex : suspensionTurbidity !== null
      ? simMgr!.suspensionColor : liquidColorHex);
    if (suspensionTurbidity !== null) targetTurbidity = suspensionTurbidity;
    // Between particle updates use the actual gel concentration. A trace
    // of remaining gel cannot justify a full-strength recipe haze.
    else if (vessel.precipitateSubstance === 'Al(OH)3') {
      targetTurbidity = suspensionCloudiness(vessel.precipitateAmount_g ?? 0, vessel.volume_ml,
        gelOpticalFactor);
    } else if (simRuntime && simRuntime.progress < 1.0) {
      // Allow controller-driven turbidity (including stage-2 redissolution in CuSO4+NH3 and Al(OH)3+NaOH)
      if (simRuntime.reactionId.includes('cuso4_nh3') || simRuntime.reactionId === 'al_naoh' || simRuntime.reactionId.includes('al2so4_naoh')) {
        targetTurbidity = simRuntime.turbidity;
      } else {
        targetTurbidity = Math.max(targetTurbidity, simRuntime.turbidity);
      }
    }
    if (suspensionTurbidity === null && vessel.precipitateSubstance === 'AgCl'
      && (vessel.lastReactionId === 'agcl_nh3' || visualStore.getState().activeKinetics[vesselId]?.reactionId === 'agcl_nh3')) {
      targetTurbidity = chlorideHaze(vessel);
    }
    // A connected solid is already visible through the solution. The legacy
    // precipitate flag alone must not add a second opaque cloud over it.
    if (suspensionTurbidity === null && (vessel.lastReactionId?.startsWith('chemical_garden_')
      || vessel.lastReactionId === 'carbon_snake_sucrose'
      || vessel.precipitateSubstance === 'CuSO4·5H2O')) targetTurbidity = 0;
    if (appearance === 'foam') targetTurbidity = 0.85;
    const recent = pourContactRemaining(vessel.recentPourContact) > 0 ? vessel.recentPourContact : undefined;
    const spot = uniforms.uDropSpot.value;
    spot.w = 0;
    if (appearance !== 'foam' && !colorOverride && recent?.impactId && recent.duration_s && recent.color) {
      const fraction = Math.max(0, Math.min(1, (recent.remaining_s ?? 0) / recent.duration_s));
      const age = (1 - fraction) * recent.duration_s;
      const tint = uniforms.uDropTint.value.set(recent.color);
      const contrast = Math.max(Math.abs(tint.r - _scratchTargetColor.r), Math.abs(tint.g - _scratchTargetColor.g),
        Math.abs(tint.b - _scratchTargetColor.b));
      const radius = Math.min(0.2 * surfaceR, 0.034 + 0.22 * Math.sqrt(age));
      spot.set(recent.point[0], recent.point[2], Math.max(0.001, radius),
        Math.min(1, 1.25 * contrast) * Math.min(1, age / 0.045) * Math.min(1, fraction * 1.6));
    }
    let appearanceContact: readonly number[] | undefined = recent?.point;
    const activePour = PourController.getSession();
    if (!appearanceContact && activePour?.targetId === vesselId && activePour.mixingZone?.active) {
      _scratchPos.set(...activePour.mixingZone.point); meshGroupRef.current.worldToLocal(_scratchPos);
      appearanceContact = _scratchPos.toArray();
    }
    if (appearance !== 'foam') {
      const kinetics = visualStore.getState().activeKinetics[vesselId];
      const suspensionBounds = suspensionTurbidity !== null
        ? simMgr!.precipitationSystems.values().next().value?.renderBounds : undefined;
      const fieldInterior = vesselInterior(vesselType);
      const fieldTop = suspensionBounds?.surfacePlane ? fieldInterior.topY : fillY;
      if (!visualRuntime?.appearance) appearanceField.advance(dt, { color: liquidColorHex, turbidity: targetTurbidity,
        radius: suspensionBounds ? fieldInterior.maximumRadius : surfaceR,
        suspensions: suspensionTurbidity !== null ? simMgr!.precipitationSystems : undefined,
        baseY, fillY: fieldTop, contact: appearanceContact, contactId: recent?.impactId,
        contactStrength: recent?.duration_s ? Math.min(1, 2 * (recent.remaining_s ?? 0) / recent.duration_s) : 1,
        contactColor: colorOverride ? undefined : recent?.color,
        reactionRate_s1: kinetics && kinetics.progress > 0 && kinetics.progress < 1
          ? Math.LN2 / Math.max(0.05, kinetics.program?.chemistry.kinetics.halfTime_s || 1) : 0,
        vortex, agitation: Math.min(1, Math.abs(vortex?.angularSpeed_rad_s ?? 0) / 48) });
      meshGroupRef.current.updateWorldMatrix(true, false);
      const channels = getVesselVisualChannels(vesselId);
      const tempDelta = Math.abs((vessel.temperature_c ?? 25) - (vessel.environment?.temperature_c ?? 25));
      const thermalSchlieren = tempDelta > 16 ? Math.min(0.65, (tempDelta - 16) / 65) : 0;
      spatialAppearance.update(
        simMgr?.suspensionColor ?? liquidColorHex,
        meshGroupRef.current.matrixWorld,
        suspensionBounds,
        simulationTime.current,
        {
          schlierenIntensity: Math.max(channels.schlierenIntensity, thermalSchlieren),
          tyndallOpalescence: channels.tyndallOpalescence,
          copperComplexFilter: copperComplexFilter(vessel),
          reactionFrontWave: channels.reactionFrontWave,
          reactionFrontColor: channels.reactionFrontColor,
        },
      );
    }
    uniforms.uTurbidity.value = isPaused || replacedSample || appearance === 'foam' ? targetTurbidity
      : THREE.MathUtils.lerp(uniforms.uTurbidity.value, targetTurbidity, 1 - Math.exp(-5 * dt));
    // Suspended solids scatter at the free surface too. Leaving its material
    // white makes brown/cyan/yellow suspensions look capped with opaque milk.
    // Keep the dissolved absorption color separate from this optical mixture.
    liquidMaterial.color.lerp(uniforms.uSuspensionColor.value, suspensionColorWeight(liquidColorHex, uniforms.uTurbidity.value));
    meniscusMaterial.color.lerp(uniforms.uSuspensionColor.value, suspensionColorWeight(liquidColorHex, uniforms.uTurbidity.value, true));
    liquidMaterial.opacity = appearance === 'foam' ? 0.72 : liquidOpacity(liquidColorHex, uniforms.uTurbidity.value);
    meniscusMaterial.opacity = appearance === 'foam' ? 0.8 : liquidOpacity(liquidColorHex, uniforms.uTurbidity.value, true);

    // Dynamic Boiling intensity from thermal phase & physical bubble engine
    // Latent-heat/pressure-aware thermal state owns boiling. Temperature alone
    // (formerly a fixed 98 C threshold) cannot establish a vaporization flux.
    let targetBoiling = vessel.isBoiling ? vessel.boilingIntensity ?? 1 : 0;
    if (vessel.isBoiling && simMgr && simMgr.boilingSystem.bubbles.length > 0) {
      targetBoiling = Math.max(targetBoiling, simMgr.boilingSystem.bubbles.length / simMgr.boilingSystem.maxBubbles);
    }
    if (simRuntime && !isSodiumWaterReaction(simRuntime.reactionId) && simRuntime.surfaceActivity > 0.05) {
      targetBoiling = Math.max(targetBoiling, simRuntime.surfaceActivity * 0.75);
    }
    uniforms.uBoilingIntensity.value = THREE.MathUtils.lerp(uniforms.uBoilingIntensity.value, targetBoiling, 1 - Math.exp(-6 * dt));

    // SLOSH PHYSICS: Measure acceleration of vessel in world coordinates
    meshGroupRef.current.getWorldPosition(_scratchPos);
    const profile = getVesselProfile(vesselType, capacity);
    if (!sl.initialized) {
      sl.x=sl.z=sl.vx=sl.vz=0;
      sl.lastVelocity.set(0,0,0);
      uniforms.uSloshSpeed.value=0;
      sl.lastWorldPos.copy(_scratchPos);
      sl.initialized = true;
    }

    if (dt > 0.0001) {
      _scratchVel.subVectors(_scratchPos, sl.lastWorldPos).divideScalar(dt);
      _scratchAccel.subVectors(_scratchVel, sl.lastVelocity).divideScalar(dt);
      sl.lastWorldPos.copy(_scratchPos);
      sl.lastVelocity.copy(_scratchVel);

      const meters = metersPerModelUnit(profile);
      advanceSurfaceTilt(sl, dt, _scratchAccel.x, _scratchAccel.z, surfaceR*meters, (fillY-baseY)*meters);

      // Dynamic motion ripple speed and directional propagation angle
      const sloshSpeed = Math.hypot(sl.vx, sl.vz) + _scratchVel.length() * 0.14;
      const sloshAngle = Math.atan2(sl.vz, sl.vx);
      uniforms.uSloshSpeed.value = THREE.MathUtils.lerp(uniforms.uSloshSpeed.value, Math.min(0.65, sloshSpeed), frameSmoothing(0.2, dt));
      uniforms.uSloshAngle.value = sloshAngle;
    } else {
      sl.lastWorldPos.copy(_scratchPos);
      sl.lastVelocity.set(0, 0, 0);
      uniforms.uSloshSpeed.value = THREE.MathUtils.lerp(uniforms.uSloshSpeed.value, 0.0, frameSmoothing(0.1, dt));
    }

    // 2. Gravity-aligned clipping plane and meniscus disk
    // A vortex already defines the physical free surface. Tilting its cap
    // again would detach it from body clipping and chemistry after movement;
    // slosh remains visible through the bounded optical waves above.
    const worldGravityNormal = _worldGravityNormal.set(vortex ? 0 : sl.x, -1.0, vortex ? 0 : sl.z).normalize();
    
    // Solve the plane inside the rotated reservoir, keeping geometric volume.
    meshGroupRef.current.getWorldQuaternion(_scratchQuat);
    const invContainerQuat = _invContainerQuat.copy(_scratchQuat).invert();
    const localUpNormal = _localUpNormal.copy(worldGravityNormal).negate().applyQuaternion(invContainerQuat).normalize();
    const tilt = Math.atan2(Math.hypot(localUpNormal.x, localUpNormal.z), localUpNormal.y);
    const cached = planeCache.current;
    if (!cached || cached.profile !== profile || cached.tilt !== tilt || cached.volume !== volume || cached.bottom !== bottomVolume_ml
      || cached.stock !== stock || (stock && (cached.nx !== localUpNormal.x || cached.nz !== localUpNormal.z))) {
      const solved = (stock ? solveStockLiquidSurface(vessel, localUpNormal.toArray(), stockDensity, volumeOverride_ml) : null)
        ?? (tilt < 1e-8 ? { c: fillY, depth: fillY - baseY } : solveLevel(profile, tilt, volume));
      const lowerSolved = bottomVolume_ml > 0 && stock
        ? solveStockLiquidSurface(vessel, localUpNormal.toArray(), stockDensity, bottomVolume_ml) : null;
      planeCache.current = { profile, tilt, volume, bottom: bottomVolume_ml, stock, nx: localUpNormal.x, nz: localUpNormal.z,
        offset: solved.c, depth: solved.depth,
        lowerOffset: lowerSolved?.c ?? (bottomVolume_ml > 0 ? tilt < 1e-8 ? liquidLevelForVolume(vesselType, bottomVolume_ml, capacity)
          : solveLevel(profile, tilt, bottomVolume_ml).c : 0) };
    }
    const plane = planeCache.current!;
    const layout = liquidMeshLayout(profile, tilt, plane.offset, plane.depth);
    if (liquidMeshRef.current && liquidMeshRef.current.geometry.userData.liquid.layoutKey !== layout.key) {
      let geometry = innerGeometries.get(layout.key);
      if (!geometry) {
        geometry = createLiquidVolumeGeometry(profile, layout);
        innerGeometries.set(layout.key, geometry);
      }
      liquidMeshRef.current.geometry = geometry;
      // Keep the base plus two active resolutions. Tiny horizontal caps can
      // require dense rings; retain adjacent levels without caching every
      // resolution the vessel has ever visited.
      for (const [key, old] of innerGeometries) {
        if (innerGeometries.size <= 3) break;
        if (key !== '64:0:-1' && key !== layout.key) { innerGeometries.delete(key); old.dispose(); }
      }
    }
    const horizontal = Math.hypot(localUpNormal.x, localUpNormal.z);
    const { y: originY, z: originZ } = liquidMeshOrigin(profile, layout);
    if (liquidMeshRef.current) {
      const rotation = horizontal > 1e-12 ? Math.atan2(-localUpNormal.x, -localUpNormal.z) : 0;
      liquidMeshRef.current.rotation.y = rotation;
      liquidMeshRef.current.position.set(originZ * Math.sin(rotation), originY, originZ * Math.cos(rotation));
    }
    uniforms.uBodyPlane.value.set(0, localUpNormal.y, -horizontal, plane.offset - localUpNormal.y * originY + horizontal * originZ);
    if (bottomVolume_ml > 0) uniforms.uBodyLowerPlane.value.set(0, localUpNormal.y, -horizontal, plane.lowerOffset - localUpNormal.y * originY + horizontal * originZ);
    else uniforms.uBodyLowerPlane.value.set(0, 0, 0, -1e20);
    uniforms.uSurfaceWaveLimit.value = Math.max(0, Math.min(profile.H * 0.025,
      (bottomVolume_ml > 0 ? plane.offset - plane.lowerOffset : plane.depth) * 0.05));
    const localSurfPt = _localSurfPt.copy(localUpNormal).multiplyScalar(plane.offset);
    const worldSurfPt = _worldSurfPt.copy(localSurfPt).applyMatrix4(meshGroupRef.current.matrixWorld);
    clippingPlane.setFromNormalAndCoplanarPoint(worldGravityNormal, worldSurfPt);
    if (bottomVolume_ml > 0) {
      const bottomPoint = _bottomPoint.copy(localUpNormal).multiplyScalar(plane.lowerOffset).applyMatrix4(meshGroupRef.current.matrixWorld);
      bottomPlane.setFromNormalAndCoplanarPoint(_negWorldGravity.copy(worldGravityNormal).negate(), bottomPoint);
    } else bottomPlane.constant = 1e6;
    uniforms.uWorldToVessel.value.copy(meshGroupRef.current.matrixWorld).invert();

    // Orient meniscus surface disk according to local upward gravity normal
    if (meniscusMeshRef.current) {
      if (!(volume > 0)) {
        meniscusMeshRef.current.visible = false;
      } else {
        meniscusMeshRef.current.visible = true;
        meniscusMeshRef.current.position.copy(localSurfPt);

        // Meniscus surface scale according to vessel inner geometry
        const interior = vesselInterior(vesselType);
        const capRadius = tilt < 1e-8 ? surfaceR : surfaceDiskRadius(
          interior.maximumRadius, Math.max(Math.abs(interior.floorY), Math.abs(interior.topY)),
          localUpNormal.y, plane.offset, uniforms.uSurfaceWaveLimit.value);
        meniscusMeshRef.current.scale.set(capRadius, capRadius, 1.0);
        uniforms.uFoamCapRadius.value = capRadius;

        // World up (0, 1, 0) transformed into local container space
        _scratchQuat.setFromUnitVectors(_zAxis, localUpNormal);
        meniscusMeshRef.current.quaternion.copy(_scratchQuat);
        if (surfaceRipples.count > 0) meniscusMeshRef.current.updateMatrix();
        surfaceRipples.write(uniforms.uSurfaceRipples.value, meniscusMeshRef.current.matrix);
        uniforms.uSurfaceRippleCount.value = surfaceRipples.count;
      }
    }

    // Update caustic projector quad under vessel
    if (causticMeshRef.current) {
      causticMeshRef.current.visible = bottomVolume_ml <= 0;
      // This projection belongs on the world bench even when the body has
      // a capacity-dependent scale or is tilted for pouring.
      worldSurfPt.set(vessel.position[0], visualRuntime?.benchY ?? -1.155, vessel.position[2]);
      causticMeshRef.current.position.copy(meshGroupRef.current.worldToLocal(worldSurfPt));
      causticMeshRef.current.quaternion.copy(invContainerQuat);
      causticMeshRef.current.rotateX(-Math.PI / 2);
      const causticIntensity = Math.min(1.0, fillFraction * 1.5);
      const mat = causticMeshRef.current.material as THREE.MeshBasicMaterial;
      mat.color.copy(uniforms.uLiquidColor.value);
      mat.opacity = 0.45 * causticIntensity;
    }
  });

  return (
    <group ref={meshGroupRef}>
      {/* Liquid Body Mesh with Clipping Plane */}
      <mesh
        ref={liquidMeshRef}
        name={`${appearance === 'foam' ? 'foam' : 'liquid'}_volume_${vesselId}`}
        position={[0, baseY, 0]}
        geometry={innerGeom}
        material={liquidMaterial}
        raycast={NOOP_RAYCAST}
        renderOrder={2}
      />

      {/* Surface Meniscus Disc */}
      <mesh
        ref={meniscusMeshRef}
        name={`${appearance === 'foam' ? 'foam' : 'liquid'}_surface_${vesselId}`}
        material={meniscusMaterial}
        raycast={NOOP_RAYCAST}
        renderOrder={3}
      >
        <ringGeometry args={[0, 1.0, 48, 12]} />
      </mesh>

      {/* Realistic Dynamic Caustic Shadow Quad on Workbench */}
      <mesh
        ref={causticMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={NOOP_RAYCAST}
        renderOrder={1}
      >
        <planeGeometry args={[1.8, 1.8]} />
        <meshBasicMaterial
          map={causticTex}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          opacity={0.35}
        />
      </mesh>
    </group>
  );
});
