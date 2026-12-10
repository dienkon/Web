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
  const delayFramesRef = useRef(4);
  const tierRef = useRef(effectiveTier);
  const postFxTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);

  useEffect(() => {
    return () => {
      postFxTargetRef.current?.dispose();
      postFxTargetRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (tierRef.current !== effectiveTier) {
      tierRef.current = effectiveTier;
      stageRef.current = 0;
      doneRef.current = false;
      delayFramesRef.current = 4;
    }
  }, [effectiveTier]);

  useFrame(() => {
    if (doneRef.current || inFlightRef.current) return;
    if (delayFramesRef.current > 0) {
      delayFramesRef.current--;
      return;
    }
    const stage = stageRef.current++;
    const usePostFX = QUALITY_CONFIGS[effectiveTier].usePostFX;

    const compileObj = (obj: THREE.Object3D, onAfter?: () => void) => {
      // Match EffectComposer's HalfFloat linear render target so WebGLPrograms.getProgramCacheKey()
      // (outputColorSpace + toneMapping=NoToneMapping) matches the real render pass 100%!
      const prevTarget = gl.getRenderTarget();
      if (usePostFX) {
        if (!postFxTargetRef.current) {
          postFxTargetRef.current = new THREE.WebGLRenderTarget(1, 1, {
            type: THREE.HalfFloatType,
            depthBuffer: true,
            stencilBuffer: false,
          });
        }
        gl.setRenderTarget(postFxTargetRef.current);
      }

      const anyGl = gl as THREE.WebGLRenderer & {
        compileAsync?: (o: THREE.Object3D, c: THREE.Camera, targetScene?: THREE.Scene) => Promise<THREE.Object3D>;
      };
      if (typeof anyGl.compileAsync === 'function') {
        inFlightRef.current = true;
        const p = anyGl.compileAsync(obj, camera, scene);
        gl.setRenderTarget(prevTarget);
        p.catch(() => {})
          .finally(() => {
            onAfter?.();
            inFlightRef.current = false;
          });
      } else {
        try {
          gl.compile(obj, camera, scene);
        } catch {
          // Ignore warmup failure on restricted contexts
        }
        gl.setRenderTarget(prevTarget);
        onAfter?.();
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

      const powderInstGeo = new THREE.SphereGeometry(0.01, 6, 4);
      const powderInstMat = new THREE.MeshStandardMaterial({
        color: '#6b7280',
        roughness: 0.9,
        metalness: 0.05,
        bumpMap: noiseTex,
        bumpScale: 0.014,
      });
      const powderInst = new THREE.InstancedMesh(powderInstGeo, powderInstMat, 1);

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

      group.add(powderMesh, powderInst, silverMirrorMesh);
      compileObj(group, () => {
        powderGeo.dispose();
        powderMat.dispose();
        powderInstGeo.dispose();
        powderInstMat.dispose();
        silverMirrorMat.dispose();
      });
      return;
    }

    doneRef.current = true;
  });

  return null;
}
