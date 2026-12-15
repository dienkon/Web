import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { QUALITY_CONFIGS, useQualityStore } from '../vfx/quality';
import { getBubbleSpriteTexture, getNoiseTexture, getSoftParticleTexture } from '../vfx/textures';
import { withParticleOpacity } from '../simulation/render/particleAppearance';
import { createInstancedMistMaterial } from '../simulation/render/mistAppearance';

/**
 * Staged asynchronous WebGL shader pre-warmer.
 * Eliminates 1–4.5s synchronous D3D11/ANGLE FXC shader compilation freezes
 * on first liquid pour, solid drop, metal plating, and precipitate formation.
 */
export function ShaderPrewarmer() {
  const { gl, scene, camera } = useThree();
  const effectiveTier = useQualityStore(s => s.effectiveTier);
  const stageRef = useRef(0);
  const doneRef = useRef(false);
  const inFlightRef = useRef(false);
  const delayFramesRef = useRef(6);
  const envWaitFramesRef = useRef(0);
  const tierRef = useRef(effectiveTier);
  const postFxTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const pendingStageRef = useRef<{
    materials: THREE.Material[];
    onAfter?: () => void;
    minFrames: number;
    maxFrames: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      pendingStageRef.current?.onAfter?.();
      pendingStageRef.current = null;
      inFlightRef.current = false;
      postFxTargetRef.current?.dispose();
      postFxTargetRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (tierRef.current !== effectiveTier) {
      tierRef.current = effectiveTier;
      pendingStageRef.current?.onAfter?.();
      pendingStageRef.current = null;
      inFlightRef.current = false;
      stageRef.current = 0;
      doneRef.current = false;
      delayFramesRef.current = 4;
      envWaitFramesRef.current = 0;
    }
  }, [effectiveTier]);

  useFrame(() => {
    // Poll pending parallel shader compilation inside useFrame instead of Three's
    // uncancellable compileAsync setTimeout (which throws TypeError reading 'isReady'
    // if the WebGLRenderer/Canvas unmounts mid-warmup, e.g. switching to Auto mode).
    const pending = pendingStageRef.current;
    if (pending) {
      pending.minFrames--;
      pending.maxFrames--;
      const glProps = (gl as unknown as {
        properties?: {
          get?: (m: THREE.Material) => { currentProgram?: { isReady?: () => boolean } } | undefined;
        };
      }).properties;
      const allReady =
        pending.maxFrames <= 0 ||
        (pending.minFrames <= 0 &&
          pending.materials.every((mat) => {
            try {
              const prog = glProps?.get?.(mat)?.currentProgram;
              return !prog || typeof prog.isReady !== 'function' || prog.isReady();
            } catch {
              return true;
            }
          }));
      if (allReady) {
        pendingStageRef.current = null;
        inFlightRef.current = false;
        delayFramesRef.current = 2;
        pending.onAfter?.();
      }
      return;
    }

    if (doneRef.current || inFlightRef.current) return;
    if (delayFramesRef.current > 0) {
      delayFramesRef.current--;
      return;
    }
    // Wait until <Environment> populates scene.environment so every precompiled
    // PBR material includes the exact USE_ENVMAP program key used at runtime.
    if (!scene.environment && envWaitFramesRef.current < 24) {
      envWaitFramesRef.current++;
      return;
    }
    const stage = stageRef.current++;
    const usePostFX = QUALITY_CONFIGS[effectiveTier].usePostFX;

    const compileObj = (obj: THREE.Object3D, onAfter?: () => void) => {
      // Match EffectComposer's HalfFloat linear render target & NoToneMapping so
      // WebGLPrograms.getProgramCacheKey() matches the real render pass 100%!
      const prevTarget = gl.getRenderTarget();
      const prevToneMapping = gl.toneMapping;
      if (usePostFX) {
        if (!postFxTargetRef.current) {
          postFxTargetRef.current = new THREE.WebGLRenderTarget(1, 1, {
            type: THREE.HalfFloatType,
            depthBuffer: true,
            stencilBuffer: false,
          });
        }
        gl.setRenderTarget(postFxTargetRef.current);
        gl.toneMapping = THREE.NoToneMapping;
      }

      let compiled: Set<THREE.Material> | undefined;
      try {
        compiled = gl.compile(obj, camera, scene) as unknown as Set<THREE.Material> | undefined;
      } catch {
        // Ignore warmup failure on restricted contexts
      }
      gl.setRenderTarget(prevTarget);
      gl.toneMapping = prevToneMapping;

      if (compiled instanceof Set && compiled.size > 0) {
        inFlightRef.current = true;
        pendingStageRef.current = {
          materials: Array.from(compiled),
          onAfter,
          minFrames: 1,
          maxFrames: 90,
        };
      } else {
        onAfter?.();
        delayFramesRef.current = 2;
      }
    };

    // Stage 0: Pre-compile RealisticLiquid body & meniscus shaders from the first vessel in scene
    // using the EXACT real geometry (position + normal + uv) so the compiled WebGLProgram key matches 100%!
    // Note: the mesh itself has visible=true while its parent group has visible=false, so do NOT filter by !obj.visible.
    if (stage === 0) {
      let bodyMesh: THREE.Mesh | null = null;
      let surfaceMesh: THREE.Mesh | null = null;
      scene.traverse(obj => {
        if (bodyMesh && surfaceMesh) return;
        if ((obj as THREE.Mesh).isMesh) {
          if (!bodyMesh && obj.name.startsWith('liquid_volume_')) bodyMesh = obj as THREE.Mesh;
          else if (!surfaceMesh && obj.name.startsWith('liquid_surface_')) surfaceMesh = obj as THREE.Mesh;
        }
      });
      const hiddenLiquids = [bodyMesh, surfaceMesh].filter((m): m is THREE.Mesh => m !== null);
      if (hiddenLiquids.length > 0) {
        const group = new THREE.Group();
        for (const m of hiddenLiquids) {
          if (!m.geometry || !m.material) continue;
          const proxy = new THREE.Mesh(m.geometry, m.material);
          proxy.frustumCulled = false;
          group.add(proxy);
        }
        if (group.children.length > 0) {
          compileObj(group);
        }
      }
      return;
    }

    // Stage 1: Pre-compile SolidContentsRenderer MeshPhysicalMaterial variants + InstancedMesh metal deposit & pour stream
    if (stage === 1) {
      const group = new THREE.Group();
      const geo = new THREE.BoxGeometry(0.01, 0.01, 0.01);
      const reduced = effectiveTier === 'low' || effectiveTier === 'potato';
      const solidMatMetal = new THREE.MeshPhysicalMaterial({
        color: '#94a3b8',
        roughness: 0.35,
        metalness: 0.85,
        clearcoat: 0,
        clearcoatRoughness: 0.06,
        anisotropy: reduced ? 0 : 0.25,
        flatShading: false,
      });
      const solidMatFlat = new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        roughness: 0.55,
        metalness: 0.1,
        clearcoat: 0,
        clearcoatRoughness: 0.06,
        anisotropy: 0,
        flatShading: true,
      });
      const solidMatCoat = new THREE.MeshPhysicalMaterial({
        color: '#94a3b8',
        roughness: 0.35,
        metalness: 0.85,
        clearcoat: 0.5,
        clearcoatRoughness: 0.06,
        anisotropy: 0,
        flatShading: false,
      });
      const solidInstMetal = new THREE.InstancedMesh(geo, solidMatMetal, 1);
      const solidInstFlat = new THREE.InstancedMesh(geo, solidMatFlat, 1);
      const solidInstCoat = new THREE.InstancedMesh(geo, solidMatCoat, 1);
      const depositMat = new THREE.MeshStandardMaterial({
        color: '#c26a3d',
        metalness: 0.92,
        roughness: 0.32,
        envMapIntensity: 1.5,
      });
      const depositInst = new THREE.InstancedMesh(geo, depositMat, 1);
      const streamMat = new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.5,
        roughness: 0.04,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        specularIntensity: 1.0,
        depthWrite: false,
      });
      const streamMesh = new THREE.Mesh(geo, streamMat);
      group.add(solidInstMetal, solidInstFlat, solidInstCoat, depositInst, streamMesh);
      compileObj(group, () => {
        geo.dispose();
        solidMatMetal.dispose();
        solidMatFlat.dispose();
        solidMatCoat.dispose();
        depositMat.dispose();
        streamMat.dispose();
      });
      return;
    }

    // Stage 2: Pre-compile PhysicalSimulationRenderer instanced bubbles & mist + PrecipitateParticleLayer shaders
    if (stage === 2) {
      const group = new THREE.Group();
      const bubbleGeo = new THREE.PlaneGeometry(0.01, 0.01);
      bubbleGeo.setAttribute('aParticleOpacity', new THREE.InstancedBufferAttribute(new Float32Array([1]), 1));
      const bubbleMat = withParticleOpacity(new THREE.MeshBasicMaterial({
        map: getBubbleSpriteTexture(128),
        color: '#f8fafc',
        transparent: true,
        opacity: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }));
      const bubbleInst = new THREE.InstancedMesh(bubbleGeo, bubbleMat, 1);

      const mistGeo = new THREE.PlaneGeometry(0.01, 0.01);
      mistGeo.setAttribute('aMistOpacity', new THREE.InstancedBufferAttribute(new Float32Array([0.5]), 1));
      mistGeo.setAttribute('aMistStructure', new THREE.InstancedBufferAttribute(new Float32Array([0, 0]), 2));
      const mistMat = createInstancedMistMaterial(getSoftParticleTexture(128));
      const mistInst = new THREE.InstancedMesh(mistGeo, mistMat, 1);

      const precipGeo = new THREE.IcosahedronGeometry(0.01, 0);
      precipGeo.setAttribute('aParticleOpacity', new THREE.InstancedBufferAttribute(new Float32Array([1]), 1));
      const precipPhysMat = withParticleOpacity(new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        roughness: 0.72,
        metalness: 0.02,
        clearcoat: 0.15,
        clearcoatRoughness: 0.35,
        specularIntensity: 0.5,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      }), { glintIntensity: 0.15, tyndallFactor: 0.2 });
      const precipPhysInst = new THREE.InstancedMesh(precipGeo, precipPhysMat, 1);

      const precipMatteMat = withParticleOpacity(new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.85,
        metalness: 0,
        clearcoat: 0,
        specularIntensity: 0.3,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      }), { glintIntensity: 0, tyndallFactor: 0.1 });
      const precipMatteInst = new THREE.InstancedMesh(precipGeo, precipMatteMat, 1);

      group.add(bubbleInst, mistInst, precipPhysInst, precipMatteInst);
      compileObj(group, () => {
        bubbleGeo.dispose();
        bubbleMat.dispose();
        mistGeo.dispose();
        mistMat.dispose();
        precipGeo.dispose();
        precipPhysMat.dispose();
        precipMatteMat.dispose();
      });
      return;
    }

    // Stage 3: Pre-compile ContactPowder (vertexColors + bumpMap), PouringBottle MeshPhysicalMaterial & SilverMirror
    if (stage === 3) {
      const group = new THREE.Group();
      const noiseTex = getNoiseTexture(128, 128);
      const powderGeo = new THREE.BoxGeometry(0.01, 0.01, 0.01);
      const posCount = powderGeo.getAttribute('position').count;
      powderGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(posCount * 3).fill(0.5), 3));
      const powderMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.05,
        bumpMap: noiseTex,
        bumpScale: 0.014,
      });
      const powderMesh = new THREE.Mesh(powderGeo, powderMat);

      const powderInstGeo = new THREE.DodecahedronGeometry(0.01, 0);
      const powderInstMat = new THREE.MeshStandardMaterial({
        color: '#6b7280',
        roughness: 0.94,
        metalness: 0.12,
        bumpMap: noiseTex,
        bumpScale: 0.002,
        flatShading: true,
      });
      const powderInst = new THREE.InstancedMesh(powderInstGeo, powderInstMat, 1);

      const bottleGlassMat = new THREE.MeshPhysicalMaterial({
        color: '#f8fafc',
        transparent: true,
        opacity: 0.30,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        depthWrite: false,
      });
      const bottleGlassMesh = new THREE.Mesh(powderInstGeo, bottleGlassMat);
      bottleGlassMesh.castShadow = true;

      const sedimentMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.88,
        metalness: 0.02,
        bumpMap: noiseTex,
        bumpScale: 0.004,
      });
      const sedimentMesh = new THREE.Mesh(powderInstGeo, sedimentMat);
      sedimentMesh.receiveShadow = true;

      const silverMirrorMat = new THREE.MeshPhysicalMaterial({
        color: '#f1f5f9',
        metalness: 0.96,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const silverMirrorMesh = new THREE.Mesh(powderInstGeo, silverMirrorMat);

      const powderShadowMesh = new THREE.Mesh(powderGeo, powderMat);
      powderShadowMesh.receiveShadow = true;
      powderShadowMesh.castShadow = true;

      group.add(powderMesh, powderShadowMesh, powderInst, bottleGlassMesh, sedimentMesh, silverMirrorMesh);
      compileObj(group, () => {
        powderGeo.dispose();
        powderMat.dispose();
        powderInstGeo.dispose();
        powderInstMat.dispose();
        bottleGlassMat.dispose();
        sedimentMat.dispose();
        silverMirrorMat.dispose();
      });
      return;
    }

    // Stage 4: Pre-compile PouringBottle (liquid/label/ripple/solid-instanced),
    // GasDeliveryAnimation, and AutoExperiment clipped-liquid shader variants
    if (stage === 4) {
      const group = new THREE.Group();
      const geo = new THREE.BoxGeometry(0.01, 0.01, 0.01);
      const softTex = getSoftParticleTexture(128);
      const dummyPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);

      const transStdMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.45,
        roughness: 0.1,
        depthWrite: false,
      });
      const clippedStdMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        clippingPlanes: [dummyPlane],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4,
        roughness: 0.1,
        depthWrite: false,
      });
      const labelStdMat = new THREE.MeshStandardMaterial({
        map: softTex,
        roughness: 0.45,
        metalness: 0.02,
        side: THREE.DoubleSide,
      });
      const stdSolidInstMat = new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.4,
        metalness: 0.75,
      });
      const rippleBasicMat = new THREE.MeshBasicMaterial({
        map: softTex,
        color: '#38bdf8',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const gasBubblePhysMat = new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        transparent: true,
        opacity: 0.36,
        roughness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
      });
      const clippedInstPlatingMat = new THREE.MeshStandardMaterial({
        color: '#dc5d33',
        emissive: '#2c0f06',
        emissiveIntensity: 0.22,
        metalness: 0.46,
        roughness: 0.36,
        envMapIntensity: 1.45,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const sparkInstMat = new THREE.MeshBasicMaterial({
        color: '#ffea75',
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const tubeGlassPhysMat = new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.56,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 0.8,
        depthWrite: false,
      });
      const tubeWispInstMat = new THREE.MeshBasicMaterial({
        color: '#e2e8f0',
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const acidDropPhysMat = new THREE.MeshPhysicalMaterial({
        color: '#eef6ff',
        roughness: 0.05,
        metalness: 0.02,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        specularIntensity: 1.0,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      });
      const acidBounceStdMat = new THREE.MeshStandardMaterial({
        color: '#eef6ff',
        roughness: 0.08,
        metalness: 0.08,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      });

      const m1 = new THREE.Mesh(geo, transStdMat);
      const m2 = new THREE.Mesh(geo, clippedStdMat);
      const m3 = new THREE.Mesh(geo, labelStdMat);
      const m4 = new THREE.InstancedMesh(geo, stdSolidInstMat, 1);
      m4.castShadow = true;
      const m4b = new THREE.InstancedMesh(geo, stdSolidInstMat, 1);
      m4b.receiveShadow = true;
      const m5 = new THREE.Mesh(geo, rippleBasicMat);
      const m6 = new THREE.InstancedMesh(geo, gasBubblePhysMat, 1);
      const m7 = new THREE.Mesh(geo, clippedInstPlatingMat);
      const m8 = new THREE.InstancedMesh(geo, sparkInstMat, 1);
      const m9 = new THREE.Mesh(geo, tubeGlassPhysMat);
      const m10 = new THREE.InstancedMesh(geo, tubeWispInstMat, 1);
      const m11 = new THREE.InstancedMesh(geo, acidDropPhysMat, 1);
      m11.setColorAt(0, new THREE.Color('#fde68a'));
      const m12 = new THREE.InstancedMesh(geo, acidBounceStdMat, 1);
      m12.setColorAt(0, new THREE.Color('#fef08a'));

      group.add(m1, m2, m3, m4, m4b, m5, m6, m7, m8, m9, m10, m11, m12);
      compileObj(group, () => {
        geo.dispose();
        transStdMat.dispose();
        clippedStdMat.dispose();
        labelStdMat.dispose();
        stdSolidInstMat.dispose();
        rippleBasicMat.dispose();
        gasBubblePhysMat.dispose();
        clippedInstPlatingMat.dispose();
        sparkInstMat.dispose();
        tubeGlassPhysMat.dispose();
        tubeWispInstMat.dispose();
        acidDropPhysMat.dispose();
        acidBounceStdMat.dispose();
      });
      return;
    }

    // Stage 5: Pre-compile conformal metal plating sheath (map+bumpMap+roughnessMap),
    // instanced plated micrograins (instanceColor + flatShading + maps), and stratified sediment shader
    if (stage === 5) {
      const group = new THREE.Group();
      const geo = new THREE.IcosahedronGeometry(0.01, 0);
      const noiseTex = getNoiseTexture(128, 128);
      const sheathMat = new THREE.MeshStandardMaterial({
        color: '#dc5d33',
        map: noiseTex,
        bumpMap: noiseTex,
        bumpScale: 0.015,
        roughnessMap: noiseTex,
        metalness: 0.72,
        roughness: 0.42,
        envMapIntensity: 1.35,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const sheathMesh = new THREE.Mesh(geo, sheathMat);

      const microGrainMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        bumpMap: noiseTex,
        bumpScale: 0.01,
        roughnessMap: noiseTex,
        metalness: 0.78,
        roughness: 0.36,
        flatShading: true,
      });
      const microGrainInst = new THREE.InstancedMesh(geo, microGrainMat, 1);
      microGrainInst.setColorAt(0, new THREE.Color('#c26a3d'));

      const frostMat = new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        transparent: true,
        opacity: 0.45,
        roughness: 0.65,
        metalness: 0.02,
        clearcoat: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const frostMesh = new THREE.Mesh(geo, frostMat);

      group.add(sheathMesh, microGrainInst, frostMesh);
      compileObj(group, () => {
        geo.dispose();
        sheathMat.dispose();
        microGrainMat.dispose();
        frostMat.dispose();
      });
      return;
    }

    doneRef.current = true;
  });

  return null;
}
