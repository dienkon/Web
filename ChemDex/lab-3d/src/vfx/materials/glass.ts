import { vesselContours } from '../../science/vesselContours';
import * as THREE from 'three';
import { QualityTier } from '../quality';
import { VesselType } from '../../types/chemistry';

export interface GlassMaterialSet {
  front: THREE.Material;
  back: THREE.Material;
}

const glassCache = new Map<QualityTier, GlassMaterialSet>();

/**
 * Creates or retrieves cached glass materials for each quality tier
 */
export function getGlassMaterials(tier: QualityTier): GlassMaterialSet {
  if (glassCache.has(tier)) {
    return glassCache.get(tier)!;
  }

  if (tier === 'ultra' || tier === 'high' || tier === 'medium') {
    // Borosilicate 3.3 laboratory glass (Pyrex / Duran, IOR 1.474, F0 = 0.0367)
    // Crystal-clear frontal legibility with razor-sharp Schlick Fresnel silhouette & subtle cyan-glass edge tint
    const front = new THREE.MeshPhysicalMaterial({
      roughness: 0.012,
      metalness: 0.0,
      ior: 1.474,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      envMapIntensity: 2.35,
      specularIntensity: 1.0,
      color: new THREE.Color('#ffffff'),
      transparent: true,
      opacity: 0.075,
      side: THREE.FrontSide,
      depthWrite: false, // Ensures liquid, plumes, and precipitate inside are 100% visible
    });

    front.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>
        vec3 vDir = normalize(vViewPosition);
        float ndv = clamp(abs(dot(vDir, normal)), 0.0, 1.0);
        // Physical Schlick Fresnel (F0 = 0.0367 for Borosilicate 3.3, IOR 1.474)
        float fresnel = pow(1.0 - ndv, 3.5);
        float rimGlow = pow(1.0 - ndv, 6.0);
        vec3 boroTint = mix(vec3(0.95, 0.99, 1.0), vec3(0.78, 0.96, 0.95), fresnel * 0.45);
        gl_FragColor.rgb += boroTint * (fresnel * 0.92 + rimGlow * 0.45);
        gl_FragColor.a = mix(0.04, 0.66, fresnel);
        `
      );
    };
    front.customProgramCacheKey = () => 'chemdex-borosilicate-front-v3';

    const back = new THREE.MeshPhysicalMaterial({
      roughness: 0.025,
      metalness: 0.0,
      ior: 1.474,
      clearcoat: 0.55,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.15,
      color: new THREE.Color('#f4fbfb'),
      transparent: true,
      opacity: 0.032,
      side: THREE.BackSide,
      depthWrite: false,
    });

    const set = { front, back };
    glassCache.set(tier, set);
    return set;
  }


  // Approximate studio lights in view space on devices without an HDR environment.
  const lowFront = new THREE.MeshBasicMaterial({
    color: '#e8f9ff', transparent: true, opacity: .04,
    side: THREE.FrontSide, depthWrite: false,
  });
  lowFront.onBeforeCompile = shader => {
    const varyings = 'varying vec3 glassEye; varying vec3 glassNormal; varying float lipWeight;\n';
    shader.vertexShader = varyings + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nglassEye = -mvPosition.xyz; glassNormal = normalMatrix * normal; lipWeight = step(.0,position.y)*smoothstep(.55,.96,normal.y);'
    );
    shader.fragmentShader = varyings + shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      #include <dithering_fragment>
      vec3 V = normalize(glassEye), N = normalize(glassNormal);
      vec3 R = reflect(-V,N);
      float grazing = 1. - min(1.,abs(dot(V,N)));
      float edge = grazing*grazing*grazing;
      float strip = 1.-smoothstep(.009,.061,abs(R.x+.74));
      float fill = 1.-smoothstep(.012,.14,abs(R.x-.66));
      float glint = (.23*strip+.095*fill)*smoothstep(-.24,.18,R.z);
      gl_FragColor.rgb = mix(gl_FragColor.rgb,vec3(.76,.94,1.),edge);
      gl_FragColor.a = mix(.031,.65,edge)+glint+lipWeight*(.17+.12*abs(V.y));
      `
    );
  };
  lowFront.customProgramCacheKey = () => 'chemdex-glass-strips-v2';

  const lowBack = new THREE.MeshBasicMaterial({
    color: '#e3f7ff', transparent: true, opacity: .023,
    side: THREE.BackSide, depthWrite: false,
  });

  const set = { front: lowFront, back: lowBack };
  glassCache.set(tier, set);
  return set;
}

/**
 * Glazed ceramic porcelain materials for crucibles and evaporating dishes
 */
const ceramicCache = new Map<QualityTier, GlassMaterialSet>();

export function getCeramicMaterials(tier: QualityTier): GlassMaterialSet {
  if (ceramicCache.has(tier)) {
    return ceramicCache.get(tier)!;
  }

  const porcelain = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f8fafc'),
    roughness: tier === 'low' ? 0.25 : 0.16,
    metalness: 0.03,
    clearcoat: tier === 'low' ? 0.3 : 0.92,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
    reflectivity: 0.7,
  });

  const set = { front: porcelain, back: porcelain };
  ceramicCache.set(tier, set);
  return set;
}

/**
 * Creates authentic 2D profile points for LatheGeometry of laboratory vessels
 */
export function createVesselLatheGeometry(
  type: VesselType,
  segments = 48
): { outer: THREE.BufferGeometry; inner: THREE.BufferGeometry } {
  const contours = vesselContours(type);
  // Return the rolled lip to the inside edge in the same draw call.
  const outer = contours.outer.map(([r, y]) => new THREE.Vector2(r, y));
  if (['beaker','flask','test_tube','cylinder','volumetric_flask','separatory_funnel'].includes(type)) {
    const [r, y] = contours.inner[contours.inner.length - 1];
    const edge = outer[outer.length - 1];
    outer.push(new THREE.Vector2(edge.x - (edge.x-r)*.16, edge.y+.004),
      new THREE.Vector2(r + (edge.x-r)*.22, edge.y), new THREE.Vector2(r, y));
  }
  return {
    outer: new THREE.LatheGeometry(outer, segments),
    inner: new THREE.LatheGeometry(contours.inner.map(([r, y]) => new THREE.Vector2(r, y)), segments),
  };
}

/**
 * Returns the internal radius of the vessel at height y
 */
export { vesselInnerRadius as getVesselInnerRadius } from '../../science/vesselDimensions';
