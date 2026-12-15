/**
 * 60Hz Fixed-Timestep Reaction Visual Controllers & Particle Physics Runtime for ChemDex 2D
 *
 * Ports all 30+ dedicated ReactionVisualControllers from lab-3d to 2D vessel space:
 * - Alkali metals (Na, K) skittering on water with molten silvery sphere, sparks, Na/K flame & phenolphthalein pink wake
 * - PbI2 Golden Rain hexagonal shimmering platelets with Stokes settling & stirring resuspension
 * - AgCl curdy white flocs, BaSO4 milky cloud, Fe(OH)3 rust-brown flocs, Cu(OH)2 / Al(OH)3 gelatinous clouds
 * - Multi-stage redissolution swirls (Cu(OH)2 -> [Cu(NH3)4]2+ sapphire blue, Al(OH)3 -> [Al(OH)4]-)
 * - Colloidal Sulfur (Na2S2O3 + HCl) induction delay & Tyndall opacity ramp
 * - Iodine Clock countdown -> sudden <0.2s midnight-blue flash wave
 * - KMnO4 + H2C2O4 autocatalytic S-curve decolorization
 * - Fe/Zn + CuSO4 direct metallic copper plating (#b85d3b) on submerged nail/granule
 * - Surface-nucleated gas bubbles (CaCO3/Zn/Mg/Fe + acid, H2O2 + MnO2 catalytic surge, Cu + HNO3 NO2 plume)
 * - I2 violet sublimation & upper-wall crystalline frost deposition
 * - Mg blinding white combustion flash & ash
 * - Water into conc. H2SO4 violent boiling splatter & glass shatter shards
 */

import { EquipmentState, FumeType2D } from '../types/equipment';
import { PrecipitateMorphology } from '../types/chemistry';
import { soundEngine } from '../services/soundEngine';
import { LiquidAppearanceField2D } from './LiquidAppearanceField2D';
import {
  DEFAULT_LAB_ENVIRONMENT,
  LabEnvironment,
  computeVaporPlumeVisibility,
} from '../chemistry/physical/environmentPhysics';
import { computeParticleBuoyancy, getPrecipitateProfile2D } from '../chemistry/physical/precipitateProfiles';

export interface BubbleParticle2D {
  x: number; // Normalized 0..1 across vessel inner width
  y: number; // Normalized 0..1 within liquid column (0 = meniscus, 1 = bottom)
  vy: number; // Upward velocity in normalized units/s
  radius_px: number;
  wobblePhase: number;
  colorHex: string;
}

export interface PrecipitateParticle2D {
  x: number; // 0..1 across inner width
  y: number; // 0..1 within liquid column (0 = meniscus, 1 = bottom)
  vx: number;
  vy: number; // Signed Stokes velocity (+ downward, - upward float)
  size_px: number;
  rotation_rad: number;
  spin_rad_s: number;
  shimmerPhase: number;
  colorHex: string;
  morphology: PrecipitateMorphology;
  buoyancy: 'sink' | 'suspend' | 'float';
  formula?: string;
  settled: boolean;
}

export interface SparkParticle2D {
  x: number; // 0..1 relative to vessel width
  y: number; // 0..1 relative to vessel height (can go above meniscus < 0)
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  colorHex: string;
  size_px: number;
}

export interface FumePuff2D {
  x: number; // 0..1
  yOffsetPx: number; // negative px distance above meniscus
  vx: number;
  vy: number; // px/s (negative rises, positive dense cascades downward over rim)
  radius_px: number;
  alpha: number;
  life: number;
  maxLife: number;
  colorHex: string;
  fumeType: FumeType2D;
  densityRelAir: number;
  seed: number;
  rotation_rad: number;
  spin_rad_s: number;
  curlFreq: number;
  scaleX: number;
  scaleY: number;
}

const FUME_DENSITY_REL_AIR: Record<FumeType2D, number> = {
  steam: 0.62,
  nh4cl: 0.92,
  oxide_smoke: 1.05,
  h2s: 1.18,
  hcl_mist: 1.26,
  co2: 1.52,
  no2: 1.59,
  cryo_fog: 1.85,
  so2: 2.21,
  cl2: 2.45,
  br2: 5.51,
  iodine: 8.76,
};

const FUME_DEFAULT_COLORS: Record<FumeType2D, string> = {
  steam: '#e2e8f0',
  no2: '#b45309',
  nh4cl: '#ffffff',
  oxide_smoke: '#ffffff',
  cryo_fog: '#e0f2fe',
  iodine: '#9333ea',
  cl2: '#a3e635',
  br2: '#9a3412',
  so2: '#e7e5e4',
  h2s: '#fef9c3',
  co2: '#f1f5f9',
  hcl_mist: '#e0f2fe',
};

export interface AlkaliWakePoint2D {
  x: number; // 0..1
  y: number; // 0..1 in liquid
  radius_px: number;
  alpha: number;
}

export interface AlkaliPelletState2D {
  metal: 'Li' | 'Na' | 'K';
  isMoltenSphere: boolean; // false for Li (mp 180.5°C stays solid), true for Na/K
  x: number; // 0.15 .. 0.85 on meniscus
  vx: number;
  radius_px: number;
  flameColorHex: string;
  flameHeight_px: number;
  flameBurstAlpha: number; // 0 for Li, conditional bursts for Na, steady ~1 for K
  progress: number; // 0..1 consumption
  hasPhenolphthalein: boolean;
  wakeTrail: AlkaliWakePoint2D[];
}

export interface ColorPlume2D {
  id: string;
  originX: number; // 0..1
  originY: number; // 0..1 in liquid
  radiusNorm: number; // 0..1.5 expanding front
  colorHex: string;
  alpha: number;
  isFlash: boolean;
}

export interface GlassShard2D {
  x: number; // px relative to vessel center
  y: number;
  vx: number;
  vy: number;
  angle_rad: number;
  spin_rad_s: number;
  size_px: number;
  alpha: number;
}

export interface ActiveControllerTimer2D {
  controllerId: string;
  elapsed_s: number;
  duration_s: number;
  progress: number; // 0..1 kinetic progress
  inductionDelay_s: number;
  flashTriggered?: boolean;
}

export interface VesselRuntimeVisualState2D {
  vesselId: string;
  colorField: LiquidAppearanceField2D;
  // Meniscus damped spring wave
  meniscusAngle_deg: number;
  meniscusAngularVel: number;
  ripplePhase: number;
  rippleAmplitude_px: number;
  vortexDepth_px: number;
  causticPhase: number;
  lastVesselX: number;
  lastVesselVx: number;
  lastVolume_ml: number;

  // Dynamic particle pools
  bubbles: BubbleParticle2D[];
  precipitates: PrecipitateParticle2D[];
  sparks: SparkParticle2D[];
  fumes: FumePuff2D[];
  plumes: ColorPlume2D[];
  shards: GlassShard2D[];
  alkaliPellet: AlkaliPelletState2D | null;

  // Dynamic kinetic overrides (for induction clocks, colloidal sulfur, copper plating, sublimation)
  activeTimers: Map<string, ActiveControllerTimer2D>;
  dynamicTurbidity: number; // 0..1
  sedimentBedRatio: number; // 0..0.35 of liquid height at bottom
  floatingBedRatio: number; // 0..0.22 of liquid height at top meniscus
  sedimentColorHex?: string;
  floatingColorHex?: string;
  copperPlatingProgress: number; // 0..1
  iodineFrostProgress: number; // 0..1 on upper glass wall
  mgFlashIntensity: number; // 0..1 blinding white bloom
  h2PopFlashIntensity: number; // 0..1 blue H2 ignition flash at vessel mouth
  thermalDecompProgress: number; // 0..1 bottom-up blackening for Cu(OH)2 -> CuO
  schlierenIntensity: number; // 0..1 refractive thermal/mixing convection shimmer
  luminolGlowIntensity: number; // 0..1 neon-blue chemiluminescence glow
  chameleonProgress: number; // 0..1 purple -> blue -> green -> amber sweep
  elephantFoamHeight_px: number; // 0..76 unclipped exterior foam eruption height
  carbonSnakeHeight_px: number; // 0..78 unclipped exterior black carbon column
  volcanoIntensity: number; // 0..1 dichromate volcano ember & spark intensity
  boronFlameIntensity: number; // 0..1 emerald-green 546 nm boron alcohol flame
  thermiteIntensity: number; // 0..1 2500°C blinding molten iron thermite glow
  phosphorusSunIntensity: number; // 0..1 yellow-white P/P4 glowing sun flare
  combustionFlameIntensity: number; // 0..1 generic combustion flame (Li+O2, Na+Cl2, C+O2, F2+H2O, Al+I2)
  combustionFlameColorHex: string;
  chemicalGardenProgress: number; // 0..1 osmotic vertical silicate towers
  chemicalGardenColorHex: string;
  electrolysisPlumeProgress: number; // 0..1 9V cathode magenta plume + upper pink band (TikTok H #2)
  soapBubbleIgnitionIntensity: number; // 0..1 tall orange-yellow teardrop flame popping H2 soap dome (TikTok H #1)
  lastSizzleSoundAt: number;
  lastBubbleSoundAt: number;
}

class ReactionRuntimeEngine2D {
  private states = new Map<string, VesselRuntimeVisualState2D>();
  private renderListeners = new Set<() => void>();

  public subscribeRender(listener: () => void): () => void {
    this.renderListeners.add(listener);
    return () => {
      this.renderListeners.delete(listener);
    };
  }

  public notifyRenderFrame(): void {
    for (const listener of this.renderListeners) {
      listener();
    }
  }

  /**
   * Returns true if the vessel has any live motion, animation, particles, thermal convection,
   * or transient state requiring a 60Hz canvas redraw. Calm vessels sleep at 0% CPU.
   */
  public isVesselVisuallyActive(eq: EquipmentState, st: VesselRuntimeVisualState2D): boolean {
    if (eq.isShattered && st.shards.length > 0) return true;
    if (
      st.bubbles.length > 0 ||
      st.fumes.length > 0 ||
      st.sparks.length > 0 ||
      st.plumes.length > 0 ||
      st.activeTimers.size > 0 ||
      st.alkaliPellet !== null ||
      st.colorField.activeDiffusing ||
      st.mgFlashIntensity > 0.01 ||
      st.h2PopFlashIntensity > 0.01 ||
      st.luminolGlowIntensity > 0.02 ||
      st.elephantFoamHeight_px > 1.5 ||
      st.carbonSnakeHeight_px > 1.5 ||
      st.volcanoIntensity > 0.02 ||
      st.boronFlameIntensity > 0.02 ||
      st.thermiteIntensity > 0.02 ||
      st.phosphorusSunIntensity > 0.02 ||
      st.combustionFlameIntensity > 0.02 ||
      st.soapBubbleIgnitionIntensity > 0.02 ||
      st.electrolysisPlumeProgress > 0.02 ||
      (st.chemicalGardenProgress > 0.01 && st.chemicalGardenProgress < 0.99) ||
      st.schlierenIntensity > 0.04 ||
      Math.abs(st.meniscusAngle_deg) > 0.15 ||
      Math.abs(st.meniscusAngularVel) > 0.2 ||
      st.rippleAmplitude_px > 0.12 ||
      st.vortexDepth_px > 0.12
    ) {
      return true;
    }
    if (st.precipitates.some(p => !p.settled || p.morphology === 'plates' || p.buoyancy === 'suspend')) {
      return true;
    }
    if (
      eq.hasGas ||
      eq.isBoiling ||
      eq.hasFumes ||
      eq.isBeingHeated ||
      eq.isStirred ||
      eq.isPouring ||
      eq.hasSublimation ||
      eq.hasChemiluminescence ||
      eq.hasCarbonSnake ||
      eq.has9VBatterySubmerged ||
      eq.hasElectrolysisPlume ||
      (eq.soapBubbleDome ?? 0) > 0.02 ||
      eq.temperature_c > 48 ||
      (eq.foamHead_mm ?? 0) > 0.4 ||
      eq.contents.some(c => c.formula.toUpperCase() === 'H2O' && c.state === 's')
    ) {
      return true;
    }
    return false;
  }

  public getOrCreateState(eq: EquipmentState): VesselRuntimeVisualState2D {
    let st = this.states.get(eq.id);
    if (!st) {
      const colorField = new LiquidAppearanceField2D();
      if (eq.volume_ml > 0) {
        colorField.reset(eq.liquidColorHex || '#f8fafc', eq.liquidOpacity ?? 0.65);
      }
      st = {
        vesselId: eq.id,
        colorField,
        meniscusAngle_deg: 0,
        meniscusAngularVel: 0,
        ripplePhase: 0,
        rippleAmplitude_px: 0,
        vortexDepth_px: 0,
        causticPhase: Math.random() * Math.PI * 2,
        lastVesselX: eq.x,
        lastVesselVx: 0,
        lastVolume_ml: eq.volume_ml,
        bubbles: [],
        precipitates: [],
        sparks: [],
        fumes: [],
        plumes: [],
        shards: [],
        alkaliPellet: null,
        activeTimers: new Map(),
        dynamicTurbidity: eq.turbidity ?? 0,
        sedimentBedRatio: eq.hasPrecipitate ? 0.04 : 0,
        floatingBedRatio: 0,
        copperPlatingProgress: 0,
        iodineFrostProgress: eq.sublimationFrostProgress ?? 0,
        mgFlashIntensity: 0,
        h2PopFlashIntensity: 0,
        thermalDecompProgress: 0,
        schlierenIntensity: 0,
        luminolGlowIntensity: eq.hasChemiluminescence ? 0.95 : 0,
        chameleonProgress: 0,
        elephantFoamHeight_px: (eq.foamHead_mm ?? 0) > 14 ? Math.min(68, (eq.foamHead_mm ?? 0) * 1.45) : 0,
        carbonSnakeHeight_px: eq.hasCarbonSnake ? 64 : 0,
        volcanoIntensity: 0,
        boronFlameIntensity: 0,
        thermiteIntensity: 0,
        phosphorusSunIntensity: 0,
        combustionFlameIntensity: 0,
        combustionFlameColorHex: '#fb923c',
        chemicalGardenProgress: eq.hasChemicalGarden ? 0.85 : 0,
        chemicalGardenColorHex: eq.chemicalGardenColorHex || '#06b6d4',
        electrolysisPlumeProgress: eq.hasElectrolysisPlume ? 0.65 : 0,
        soapBubbleIgnitionIntensity: 0,
        lastSizzleSoundAt: 0,
        lastBubbleSoundAt: 0,
      };
      this.states.set(eq.id, st);
    }
    return st;
  }

  public resetAll(): void {
    this.states.clear();
  }

  public clearVessel(vesselId: string): void {
    this.states.delete(vesselId);
  }

  /**
   * Triggers spatial 2D diffusion + swirling color plume inside the vessel when pouring,
   * pipetting, or adding a reagent ("loang màu" at exact entry coordinate).
   */
  public triggerColorMixing(
    eq: EquipmentState,
    prevHex: string,
    targetHex: string,
    contactXNorm = 0,
    incomingHex?: string
  ): void {
    const st = this.getOrCreateState(eq);
    st.colorField.seedMixingTransition(
      prevHex || '#f8fafc',
      targetHex || '#f8fafc',
      eq.liquidOpacity ?? 0.72,
      contactXNorm,
      incomingHex
    );
    st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 2.8);
    st.schlierenIntensity = Math.max(st.schlierenIntensity, 0.45);
  }

  /**
   * Trigger a dedicated visual controller on a vessel (called when reactions fire)
   */
  public triggerController(
    eq: EquipmentState,
    controllerId: string,
    options?: { hasPhenolphthalein?: boolean; targetColorHex?: string }
  ): void {
    const st = this.getOrCreateState(eq);
    // Guard against double-triggering from both store helper and kinetic tick in the same window
    const existingTimer = st.activeTimers.get(controllerId);
    if (existingTimer && existingTimer.elapsed_s < 0.25) {
      return;
    }

    // Configure controller duration & induction period
    let duration_s = 6.0;
    let inductionDelay_s = 0;

    if (controllerId === 'iodine_clock_flash') {
      inductionDelay_s = 2.6;
      duration_s = 2.85;
    } else if (controllerId === 'colloidal_sulfur_clock') {
      inductionDelay_s = 1.8;
      duration_s = 6.0;
      st.dynamicTurbidity = 0.05;
    } else if (controllerId === 'kmno4_autocatalytic') {
      inductionDelay_s = 1.2;
      duration_s = 5.0;
    } else if (controllerId === 'luminol_glow') {
      duration_s = 9.5;
      st.luminolGlowIntensity = 1.0;
      st.colorField.injectPlume(0.5, 0.45, 0.55, '#38bdf8', 0.95, 0.92);
    } else if (controllerId === 'chemical_chameleon') {
      duration_s = 7.2;
      st.chameleonProgress = 0.02;
      st.colorField.injectPlume(0.5, 0.45, 0.42, '#7e22ce', 0.85, 0.88);
    } else if (controllerId === 'elephant_toothpaste') {
      duration_s = 8.5;
      st.elephantFoamHeight_px = Math.max(st.elephantFoamHeight_px, 8);
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 4.8);
    } else if (controllerId === 'carbon_snake') {
      duration_s = 8.0;
      st.carbonSnakeHeight_px = Math.max(st.carbonSnakeHeight_px, 6);
      st.schlierenIntensity = Math.max(st.schlierenIntensity, 0.75);
    } else if (controllerId === 'dichromate_volcano') {
      duration_s = 7.0;
      st.volcanoIntensity = 1.0;
      soundEngine.playSodiumSizzlePop(0.9);
      for (let i = 0; i < 24; i++) {
        const angle = -Math.PI * (0.2 + Math.random() * 0.6);
        const speed = 0.45 + Math.random() * 1.1;
        st.sparks.push({
          x: 0.35 + Math.random() * 0.3,
          y: 0.25,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          colorHex: i % 3 === 0 ? '#fef08a' : '#f97316',
          size_px: 2.0 + Math.random() * 2.2,
        });
      }
    } else if (controllerId === 'cu_hno3_no2_fumes' || controllerId === 'cu_hno3_redox_plume') {
      duration_s = 6.5;
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 3.2);
      st.colorField.injectPlume(0.5, 0.75, 0.38, options?.targetColorHex || '#059669', 0.78, 0.85);
    } else if (controllerId === 'amphoteric_znoh2_dissolve' || controllerId === 'amphoteric_complexation') {
      duration_s = 3.2;
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 2.2);
      st.schlierenIntensity = Math.max(st.schlierenIntensity, 0.55);
      st.colorField.injectPlume(0.5, 0.5, 0.45, options?.targetColorHex || '#f8fafc', 0.65, 0.7);
    } else if (
      controllerId === 'li_water_skitter' ||
      controllerId === 'na_water_skitter' ||
      controllerId === 'k_water_skitter'
    ) {
      duration_s = controllerId === 'li_water_skitter' ? 8.5 : 7.5;
      const metal: 'Li' | 'Na' | 'K' =
        controllerId === 'k_water_skitter' ? 'K' : controllerId === 'li_water_skitter' ? 'Li' : 'Na';
      const hasPhenol =
        options?.hasPhenolphthalein ??
        eq.contents.some(c => c.formula.toLowerCase().includes('phenolphthalein'));
      st.alkaliPellet = {
        metal,
        isMoltenSphere: metal !== 'Li', // Real Li (mp 180.5°C) stays solid!
        x: 0.5,
        vx: (Math.random() > 0.5 ? 1 : -1) * (metal === 'K' ? 0.95 : metal === 'Na' ? 0.65 : 0.42),
        radius_px: metal === 'K' ? 7.2 : metal === 'Na' ? 6.0 : 5.8,
        flameColorHex: metal === 'K' ? '#c084fc' : metal === 'Na' ? '#f59e0b' : '#dc2626',
        flameHeight_px: metal === 'K' ? 32 : metal === 'Na' ? 20 : 0,
        flameBurstAlpha: metal === 'K' ? 1.0 : 0.0, // Na ignites conditionally; Li never auto-ignites
        progress: 0,
        hasPhenolphthalein: hasPhenol,
        wakeTrail: [],
      };
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, metal === 'Li' ? 3.2 : 5.2);
    } else if (controllerId === 'emerald_boron_flame') {
      duration_s = 8.5;
      st.boronFlameIntensity = 1.0;
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 2.5);
    } else if (controllerId === 'thermite_eruption') {
      duration_s = 8.0;
      st.thermiteIntensity = 1.0;
      soundEngine.playExplosion(0.75);
      for (let i = 0; i < 42; i++) {
        const angle = -Math.PI * (0.12 + Math.random() * 0.76);
        const speed = 0.65 + Math.random() * 1.65;
        st.sparks.push({
          x: 0.38 + Math.random() * 0.24,
          y: 0.4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.55,
          colorHex: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fef08a' : '#f97316',
          size_px: 2.2 + Math.random() * 2.6,
        });
      }
    } else if (controllerId === 'al_i2_violet_fire') {
      inductionDelay_s = 1.4;
      duration_s = 7.5;
      st.combustionFlameColorHex = '#f59e0b';
      st.iodineFrostProgress = Math.max(st.iodineFrostProgress, 0.25);
    } else if (controllerId === 'phosphorus_sun_smoke' || controllerId === 'white_p4_glow_ignite') {
      inductionDelay_s = controllerId === 'white_p4_glow_ignite' ? 1.1 : 0;
      duration_s = 7.8;
      if (controllerId === 'white_p4_glow_ignite') {
        st.luminolGlowIntensity = 0.9; // eerie pale-green chemiluminescent prelude
      } else {
        st.phosphorusSunIntensity = 1.0;
      }
      soundEngine.playSodiumSizzlePop(0.85);
    } else if (controllerId === 'hypergolic_f2_flash') {
      duration_s = 5.2;
      st.combustionFlameColorHex = '#fb923c';
      st.combustionFlameIntensity = 1.0;
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 6.0);
      soundEngine.playExplosion(0.65);
      for (let i = 0; i < 30; i++) {
        const angle = -Math.PI * (0.1 + Math.random() * 0.8);
        const speed = 0.5 + Math.random() * 1.3;
        st.sparks.push({
          x: 0.3 + Math.random() * 0.4,
          y: 0.05,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.4,
          colorHex: i % 2 === 0 ? '#fef08a' : '#fb923c',
          size_px: 2.0 + Math.random() * 2.2,
        });
      }
    } else if (controllerId === 'combustion_flame') {
      duration_s = 6.0;
      st.combustionFlameIntensity = 1.0;
      st.combustionFlameColorHex = options?.targetColorHex || eq.flameTestColorHex || '#fb923c';
      soundEngine.playSodiumSizzlePop(0.7);
      for (let i = 0; i < 24; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 0.45 + Math.random() * 1.15;
        st.sparks.push({
          x: 0.35 + Math.random() * 0.3,
          y: 0.25,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.45,
          colorHex: i % 3 === 0 ? '#ffffff' : st.combustionFlameColorHex,
          size_px: 1.9 + Math.random() * 2.0,
        });
      }
    } else if (controllerId === 'chemical_garden') {
      duration_s = 9.5;
      st.chemicalGardenProgress = Math.max(st.chemicalGardenProgress, 0.08);
      st.chemicalGardenColorHex = options?.targetColorHex || eq.chemicalGardenColorHex || '#06b6d4';
    } else if (controllerId === 'electrolysis_9v_plume') {
      duration_s = 12.0;
      st.electrolysisPlumeProgress = Math.max(st.electrolysisPlumeProgress, 0.12);
      st.colorField.injectPlume(0.56, 0.62, 0.22, '#d946ef', 0.75, 0.88);
    } else if (controllerId === 'h2_soap_dome_ignite') {
      duration_s = 2.0;
      st.soapBubbleIgnitionIntensity = 1.0;
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 5.5);
      soundEngine.playExplosion(0.55);
      for (let i = 0; i < 24; i++) {
        const angle = -Math.PI * (0.18 + Math.random() * 0.64);
        const speed = 0.45 + Math.random() * 1.15;
        st.sparks.push({
          x: 0.35 + Math.random() * 0.3,
          y: -0.15,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.3,
          colorHex: i % 2 === 0 ? '#fef08a' : '#f97316',
          size_px: 2.2 + Math.random() * 2.0,
        });
      }
    } else if (controllerId === 'hf_glass_etch') {
      duration_s = 5.5;
      st.schlierenIntensity = Math.max(st.schlierenIntensity, 0.55);
    } else if (controllerId === 'h2_pop_flash') {
      duration_s = 1.2;
      st.h2PopFlashIntensity = 1.0;
      st.rippleAmplitude_px = Math.max(st.rippleAmplitude_px, 4.5);
      for (let i = 0; i < 20; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 0.45 + Math.random() * 1.15;
        st.sparks.push({
          x: 0.35 + Math.random() * 0.3,
          y: -0.04,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.25,
          colorHex: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#60a5fa' : '#fb923c',
          size_px: 2.0 + Math.random() * 2.0,
        });
      }
    } else if (controllerId === 'mg_blinding_flash') {
      duration_s = 3.5;
      st.mgFlashIntensity = 1.0;
      for (let i = 0; i < 28; i++) {
        const angle = -Math.PI * Math.random();
        const speed = 0.4 + Math.random() * 1.2;
        st.sparks.push({
          x: 0.5,
          y: 0.65,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.6,
          colorHex: '#ffffff',
          size_px: 2.5 + Math.random() * 2.5,
        });
      }
    } else if (controllerId === 'water_into_conc_h2so4_explosion') {
      duration_s = 4.0;
      st.rippleAmplitude_px = 7.0;
      soundEngine.playExplosion(0.8);
      for (let i = 0; i < 24; i++) {
        st.sparks.push({
          x: 0.3 + Math.random() * 0.4,
          y: 0.1,
          vx: (Math.random() - 0.5) * 1.6,
          vy: -0.6 - Math.random() * 1.2,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.5,
          colorHex: '#fef08a',
          size_px: 3.0,
        });
      }
    } else if (
      controllerId === 'fe_cuso4_plating' ||
      controllerId === 'zn_cuso4_plating' ||
      controllerId === 'dendritic_metal_tree' ||
      controllerId === 'cu_agno3_tree'
    ) {
      duration_s = 6.0;
      st.copperPlatingProgress = Math.max(0.15, st.copperPlatingProgress);
    } else if (
      controllerId === 'benedict_brick_red_cu2o' ||
      controllerId === 'feoh2_air_oxidation' ||
      controllerId === 'fe_oh_air_oxidation'
    ) {
      duration_s = 5.0;
    } else if (
      controllerId === 'bromine_decolorization' ||
      controllerId === 'blue_copper_polyol_complex'
    ) {
      duration_s = 2.8;
    }

    st.activeTimers.set(controllerId, {
      controllerId,
      elapsed_s: 0,
      duration_s,
      progress: 0,
      inductionDelay_s,
    });

    // Spawn initial color plume at contact point if liquid color changed
    if (options?.targetColorHex || eq.liquidColorHex) {
      st.plumes.push({
        id: `plume_${controllerId}_${Date.now()}`,
        originX: 0.5,
        originY: 0.25,
        radiusNorm: 0.05,
        colorHex: options?.targetColorHex || eq.liquidColorHex || '#38bdf8',
        alpha: 0.65,
        isFlash: controllerId === 'iodine_clock_flash',
      });
    }

    // Spawn initial burst of precipitate particles if precipitation controller
    if (
      controllerId === 'pbi2_golden_rain' ||
      controllerId === 'pbi2_precipitation' ||
      controllerId === 'agcl_curdy' ||
      controllerId === 'baso4_milky' ||
      controllerId === 'cuoh2_gel' ||
      controllerId === 'feoh3_floc' ||
      controllerId === 'aloh3_amphoteric' ||
      controllerId === 'amphoteric_aloh3_gel' ||
      controllerId === 'benedict_brick_red_cu2o' ||
      controllerId === 'feoh2_air_oxidation' ||
      controllerId === 'fe_oh_air_oxidation' ||
      controllerId === 'dendritic_metal_tree' ||
      controllerId === 'cu_agno3_tree'
    ) {
      this.spawnPrecipitateBurst(eq, st, controllerId);
    }
  }

  public triggerGlassShatter(eq: EquipmentState): void {
    const st = this.getOrCreateState(eq);
    if (st.shards.length > 0) return;
    soundEngine.playGlassShatter();
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.3;
      const speed = 45 + Math.random() * 95;
      st.shards.push({
        x: (Math.random() - 0.5) * eq.width * 0.5,
        y: (Math.random() - 0.5) * eq.height * 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        angle_rad: Math.random() * Math.PI * 2,
        spin_rad_s: (Math.random() - 0.5) * 12,
        size_px: 5 + Math.random() * 8,
        alpha: 1.0,
      });
    }
  }

  private spawnPrecipitateBurst(
    eq: EquipmentState,
    st: VesselRuntimeVisualState2D,
    controllerId: string
  ): void {
    const layers = eq.precipitateLayers && eq.precipitateLayers.length > 0 ? eq.precipitateLayers : null;
    const isGoldenRain =
      controllerId === 'pbi2_golden_rain' &&
      eq.contents.some(item => item.formula === 'PbI2' && item.state === 's' && item.recrystallized);
    const isSilverTollens =
      controllerId === 'silver_mirror_tollens' ||
      eq.precipitateSubstance === 'Ag';
    const isBrickRedCu2O =
      controllerId === 'benedict_brick_red_cu2o' ||
      eq.precipitateSubstance === 'Cu2O';
    const isDendriticTree =
      controllerId === 'dendritic_metal_tree' ||
      controllerId === 'cu_agno3_tree';
    const isFeOxidation =
      controllerId === 'feoh2_air_oxidation' ||
      controllerId === 'fe_oh_air_oxidation';
    const count = isGoldenRain ? 55 : isSilverTollens ? 24 : isBrickRedCu2O ? 46 : 42;
    const fallbackMorph: PrecipitateMorphology = isGoldenRain
      ? 'plates'
      : isSilverTollens || isBrickRedCu2O || isDendriticTree
        ? 'crystalline'
        : controllerId === 'agcl_curdy'
          ? 'curdy'
          : controllerId === 'feoh3_floc' || isFeOxidation
            ? 'floc'
            : controllerId === 'cuoh2_gel' || controllerId === 'aloh3_amphoteric' || controllerId === 'amphoteric_aloh3_gel'
              ? 'gel'
              : (eq.precipitateMorphology ?? 'milky');

    const fallbackColorHex = isGoldenRain
      ? '#facc15'
      : isSilverTollens
        ? '#e2e8f0'
        : isBrickRedCu2O
          ? '#c2410c'
          : isDendriticTree
            ? '#cbd5e1'
            : controllerId === 'feoh3_floc' || isFeOxidation
              ? '#9a3412'
              : controllerId === 'cuoh2_gel'
                ? '#38bdf8'
                : (eq.precipitateColorHex ?? '#ffffff');

    const liquidDensity = eq.density_g_ml ?? 1.0;

    for (let i = 0; i < count; i++) {
      if (st.precipitates.length >= 140) break;
      const layer = layers ? layers[i % layers.length] : null;
      const formula = layer?.formula ?? eq.precipitateSubstance ?? '';
      const profile = getPrecipitateProfile2D(formula);
      const computedBuoy = computeParticleBuoyancy(formula, liquidDensity, Boolean(eq.hasGas));
      const buoyancy = layer?.buoyancy ?? computedBuoy.buoyancy;
      const morph = (layer?.formula ?? eq.precipitateSubstance) === 'PbI2'
        ? (isGoldenRain ? 'plates' : 'powder') : layer?.morphology ?? fallbackMorph;
      const colorHex = layer?.colorHex ?? profile?.colorHex ?? fallbackColorHex;
      const speedMag =
        buoyancy === 'float'
          ? 0.08 + Math.random() * 0.08
          : buoyancy === 'suspend'
            ? 0.008 + Math.random() * 0.015
            : isGoldenRain
              ? 0.06 + Math.random() * 0.06
              : layer?.settlingVelocity_mm_s
                ? Math.max(0.03, Math.min(0.28, layer.settlingVelocity_mm_s * 0.007))
                : morph === 'curdy'
                  ? 0.16 + Math.random() * 0.1
                  : 0.04 + Math.random() * 0.06;

      st.precipitates.push({
        x: 0.15 + Math.random() * 0.7,
        y: buoyancy === 'float' ? 0.22 + Math.random() * 0.58 : 0.05 + Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.08,
        vy: buoyancy === 'float' ? -speedMag : speedMag,
        size_px: isGoldenRain
          ? 4.8 + Math.random() * 2.8
          : morph === 'curdy' || morph === 'floc'
            ? 4.8 + Math.random() * 2.6
            : 3.5 + Math.random() * 2.2,
        rotation_rad: Math.random() * Math.PI * 2,
        spin_rad_s: isGoldenRain ? (Math.random() - 0.5) * 3.5 : (Math.random() - 0.5) * 0.8,
        shimmerPhase: Math.random() * Math.PI * 2,
        colorHex,
        morphology: morph,
        buoyancy,
        formula,
        settled: false,
      });
    }
  }

  /**
   * Step all vessels' 60Hz physical & reaction visual states by dt seconds
   */
  public stepAll(
    equipmentList: EquipmentState[],
    dt: number,
    env: LabEnvironment = DEFAULT_LAB_ENVIRONMENT
  ): void {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    const now = performance.now();

    for (const eq of equipmentList) {
      if (!eq.isContainer) continue;
      const st = this.getOrCreateState(eq);

      if (eq.volume_ml <= 0.05 && eq.contents.length === 0) {
        st.bubbles.length = 0;
        st.precipitates.length = 0;
        st.fumes.length = 0;
        st.plumes.length = 0;
        st.alkaliPellet = null;
        st.sedimentBedRatio = 0;
        st.floatingBedRatio = 0;
        st.sedimentColorHex = undefined;
        st.floatingColorHex = undefined;
        st.dynamicTurbidity = 0;
        st.colorField.reset('#f8fafc', 0.18);
        continue;
      }

      // Sync newly triggered controller IDs from store/engine
      if (eq.activeControllerIds?.length) {
        for (const cid of eq.activeControllerIds) {
          if (!st.activeTimers.has(cid)) {
            this.triggerController(eq, cid);
          }
        }
      }

      // Synchronize Beer-Lambert target & advance 2D spatial color field
      st.colorField.syncTarget(eq.liquidColorHex || '#f8fafc', eq.liquidOpacity ?? 0.7);
      const visc = Math.max(0.35, eq.viscosity_mPa_s ?? 0.89);
      const viscMobility = Math.max(0.18, Math.min(1.25, 0.89 / visc));

      // 1. Damped Spring Meniscus Wave Oscillator (responds to drag acceleration, pouring impact, stirring, boiling)
      const dx = eq.x - st.lastVesselX;
      st.lastVesselX = eq.x;
      const vx = dx / clampedDt;
      const ax = (vx - st.lastVesselVx) / clampedDt;
      st.lastVesselVx = vx;
      const dVol = eq.volume_ml - st.lastVolume_ml;
      st.lastVolume_ml = eq.volume_ml;

      const dragImpulse = Math.max(-28, Math.min(28, -dx * 1.6 - ax * 0.0018));
      const pourImpulse = Math.abs(dVol) > 0.04 ? (Math.random() - 0.5) * Math.min(26, 12 + Math.abs(dVol) * 6) : 0;
      const omega0 = 14.0;
      const zeta = 0.22 + Math.min(0.35, (visc - 0.89) * 0.04); // Higher viscosity damps slosh faster
      const accel =
        -2 * zeta * omega0 * st.meniscusAngularVel -
        omega0 * omega0 * st.meniscusAngle_deg +
        (dragImpulse + pourImpulse) * 35;

      st.meniscusAngularVel += accel * clampedDt;
      st.meniscusAngle_deg = Math.max(-18, Math.min(18, st.meniscusAngle_deg + st.meniscusAngularVel * clampedDt));
      if (Math.abs(st.meniscusAngle_deg) < 0.04 && Math.abs(st.meniscusAngularVel) < 0.08 && Math.abs(dx) < 0.01) {
        st.meniscusAngle_deg = 0;
        st.meniscusAngularVel = 0;
      }

      st.causticPhase += clampedDt * (1.8 + (eq.isBeingHeated ? 1.6 : 0) + (eq.isStirred ? 2.4 : 0));
      st.ripplePhase += clampedDt * (eq.isBoiling ? 18 : eq.hasGas ? 14 : 8);
      const targetRipple =
        (eq.isBoiling ? 3.5 * Math.max(0.3, eq.boilingIntensity ?? 0.6) : 0) +
        (eq.hasGas ? (eq.effervescenceSpeed === 'instant' ? 3.2 : 1.8) : 0) +
        (eq.isPouring || Math.abs(dVol) > 0.02 ? 2.8 : 0) +
        (st.alkaliPellet ? 3.8 : 0);
      st.rippleAmplitude_px += (targetRipple - st.rippleAmplitude_px) * Math.min(1, clampedDt * 6);
      if (targetRipple === 0 && st.rippleAmplitude_px < 0.05) st.rippleAmplitude_px = 0;

      const stirStrength = eq.isStirred ? Math.max(0.45, eq.stirringSpeed ?? 0.8) : Math.max(0, eq.stirIntensity ?? 0);
      const targetVortex = stirStrength > 0.05 ? 8.5 * stirStrength : 0;
      st.vortexDepth_px += (targetVortex - st.vortexDepth_px) * Math.min(1, clampedDt * 8);

      // 2. Step Active Reaction Controller Timers & Spatial Field Kinetics
      for (const [cid, timer] of st.activeTimers.entries()) {
        timer.elapsed_s += clampedDt;
        if (timer.elapsed_s <= timer.inductionDelay_s) {
          timer.progress = 0;
        } else {
          const activeWindow = Math.max(0.1, timer.duration_s - timer.inductionDelay_s);
          timer.progress = Math.min(1, (timer.elapsed_s - timer.inductionDelay_s) / activeWindow);
        }

        if (cid === 'colloidal_sulfur_clock') {
          st.dynamicTurbidity = timer.progress * 0.92;
        }
        if (cid === 'iodine_clock_flash' && timer.progress > 0 && !timer.flashTriggered) {
          timer.flashTriggered = true;
          st.colorField.injectPlume(0.5, 0.45, 0.55, '#1e1b4b', 0.98, 0.92);
          st.plumes.push({
            id: `clock_flash_${Date.now()}`,
            originX: 0.5,
            originY: 0.45,
            radiusNorm: 0.08,
            colorHex: '#1e1b4b',
            alpha: 0.9,
            isFlash: true,
          });
        }
        if (cid === 'kmno4_autocatalytic') {
          st.colorField.injectPlume(0.5, 0.5, 0.45, timer.progress > 0.65 ? '#f8fafc' : '#fde047', timer.progress * 0.45, 0.65);
        }
        if (cid === 'neutralization_thermal_schlieren') {
          st.schlierenIntensity = Math.max(st.schlierenIntensity, (1 - timer.progress) * 0.75);
        }
        if (
          cid === 'fe_cuso4_plating' ||
          cid === 'zn_cuso4_plating' ||
          cid === 'dendritic_metal_tree' ||
          cid === 'cu_agno3_tree'
        ) {
          st.copperPlatingProgress = Math.min(1, 0.15 + timer.progress * 0.85);
        }
        if (cid === 'iodine_sublimation') {
          st.iodineFrostProgress = Math.min(1, st.iodineFrostProgress + clampedDt * 0.18);
        }
        if (cid === 'cuoh2_thermal_decomp') {
          st.thermalDecompProgress = timer.progress;
        }
        if (cid === 'luminol_glow') {
          st.luminolGlowIntensity = Math.max(0.18, 1.0 - timer.progress * 0.72);
          if (Math.random() < 0.28) {
            st.colorField.injectPlume(0.25 + Math.random() * 0.5, 0.25 + Math.random() * 0.5, 0.34, '#38bdf8', 0.45, 0.86);
          }
        }
        if (cid === 'chemical_chameleon') {
          st.chameleonProgress = timer.progress;
          const stageHex =
            timer.progress < 0.25
              ? '#4338ca'
              : timer.progress < 0.58
                ? '#16a34a'
                : timer.progress < 0.82
                  ? '#84cc16'
                  : '#d97706';
          if (Math.random() < 0.35) {
            st.colorField.injectPlume(0.5, 0.45, 0.48, stageHex, 0.48, 0.84);
          }
        }
        if (cid === 'elephant_toothpaste') {
          const rise = Math.sin(Math.min(1, timer.progress * 1.15) * (Math.PI * 0.5));
          const settle = timer.progress > 0.85 ? 1 - (timer.progress - 0.85) * 2.2 : 1;
          st.elephantFoamHeight_px = Math.max(st.elephantFoamHeight_px * 0.96, 68 * rise * Math.max(0.45, settle));
        }
        if (cid === 'carbon_snake') {
          st.carbonSnakeHeight_px = Math.max(st.carbonSnakeHeight_px, 74 * Math.pow(timer.progress, 0.75));
          st.schlierenIntensity = Math.max(st.schlierenIntensity, 0.65 * (1 - timer.progress * 0.5));
        }
        if (cid === 'dichromate_volcano') {
          st.volcanoIntensity = Math.max(0, 1 - timer.progress * 0.92);
          if (st.sparks.length < 52 && Math.random() < 0.65 * st.volcanoIntensity) {
            const angle = -Math.PI * (0.25 + Math.random() * 0.5);
            const speed = 0.55 + Math.random() * 1.05;
            st.sparks.push({
              x: 0.42 + Math.random() * 0.16,
              y: 0.35,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 0,
              maxLife: 0.38 + Math.random() * 0.45,
              colorHex: Math.random() < 0.3 ? '#fef08a' : '#f97316',
              size_px: 1.8 + Math.random() * 2.2,
            });
          }
        }
        if (cid === 'emerald_boron_flame') {
          st.boronFlameIntensity = Math.sin(Math.min(1, timer.progress) * Math.PI) * 1.15;
        }
        if (cid === 'thermite_eruption') {
          st.thermiteIntensity = Math.max(0, 1 - timer.progress * 0.85);
          if (st.sparks.length < 68 && Math.random() < 0.85 * st.thermiteIntensity) {
            const angle = -Math.PI * (0.14 + Math.random() * 0.72);
            const speed = 0.6 + Math.random() * 1.5;
            st.sparks.push({
              x: 0.4 + Math.random() * 0.2,
              y: 0.42,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 0,
              maxLife: 0.4 + Math.random() * 0.5,
              colorHex: Math.random() < 0.35 ? '#ffffff' : '#fef08a',
              size_px: 2.0 + Math.random() * 2.5,
            });
          }
        }
        if (cid === 'al_i2_violet_fire' && timer.progress > 0) {
          st.combustionFlameIntensity = Math.sin(Math.min(1, timer.progress) * Math.PI) * 1.05;
          st.iodineFrostProgress = Math.min(1, st.iodineFrostProgress + clampedDt * 0.25);
          if (st.sparks.length < 44 && Math.random() < 0.55 * st.combustionFlameIntensity) {
            st.sparks.push({
              x: 0.38 + Math.random() * 0.24,
              y: 0.45,
              vx: (Math.random() - 0.5) * 1.2,
              vy: -0.55 - Math.random() * 0.9,
              life: 0,
              maxLife: 0.35 + Math.random() * 0.35,
              colorHex: Math.random() < 0.5 ? '#f59e0b' : '#c084fc',
              size_px: 2.0 + Math.random() * 1.8,
            });
          }
        }
        if (cid === 'phosphorus_sun_smoke' || cid === 'white_p4_glow_ignite') {
          if (timer.progress > 0) {
            st.phosphorusSunIntensity = Math.sin(Math.min(1, timer.progress) * Math.PI) * 1.25;
            if (st.sparks.length < 48 && Math.random() < 0.6 * st.phosphorusSunIntensity) {
              st.sparks.push({
                x: 0.4 + Math.random() * 0.2,
                y: 0.4,
                vx: (Math.random() - 0.5) * 1.35,
                vy: -0.5 - Math.random() * 1.0,
                life: 0,
                maxLife: 0.35 + Math.random() * 0.4,
                colorHex: '#fef08a',
                size_px: 2.0 + Math.random() * 2.2,
              });
            }
          }
        }
        if (cid === 'combustion_flame' || cid === 'hypergolic_f2_flash') {
          st.combustionFlameIntensity = Math.max(0, 1 - timer.progress * 0.95);
        }
        if (cid === 'chemical_garden') {
          st.chemicalGardenProgress = Math.max(st.chemicalGardenProgress, Math.min(1, 0.08 + timer.progress * 0.92));
        }
        if (cid === 'electrolysis_9v_plume') {
          st.electrolysisPlumeProgress = Math.max(st.electrolysisPlumeProgress, Math.min(1, 0.12 + timer.progress * 0.88));
          if (Math.random() < 0.42) {
            // Rising swirling fuchsia-magenta cathode plume spreading into upper band (TikTok H #2)
            st.colorField.injectPlume(0.55 + (Math.random() - 0.5) * 0.08, 0.58 - Math.random() * 0.35, 0.16, '#d946ef', 0.42, 0.9);
            st.colorField.injectPlume(0.25 + Math.random() * 0.5, 0.12, 0.26, '#c026d3', 0.36, 0.92);
          }
        }
        if (cid === 'h2_soap_dome_ignite') {
          st.soapBubbleIgnitionIntensity = Math.max(0, 1 - timer.progress);
        }

        if (timer.elapsed_s >= timer.duration_s + 2.0) {
          st.activeTimers.delete(cid);
        }
      }

      // Sync persistent showcase effects smoothly
      if (!st.activeTimers.has('luminol_glow')) {
        st.luminolGlowIntensity = eq.hasChemiluminescence
          ? Math.max(0.35, st.luminolGlowIntensity - clampedDt * 0.06)
          : Math.max(0, st.luminolGlowIntensity - clampedDt * 0.35);
      }
      if (!st.activeTimers.has('elephant_toothpaste')) {
        const foamTarget = (eq.foamHead_mm ?? 0) > 14 ? Math.min(62, (eq.foamHead_mm ?? 0) * 1.35) : 0;
        st.elephantFoamHeight_px += (foamTarget - st.elephantFoamHeight_px) * Math.min(1, clampedDt * 1.8);
        if (foamTarget === 0 && st.elephantFoamHeight_px < 0.5) st.elephantFoamHeight_px = 0;
      }
      if (!st.activeTimers.has('carbon_snake') && !eq.hasCarbonSnake && st.carbonSnakeHeight_px > 0) {
        st.carbonSnakeHeight_px = Math.max(0, st.carbonSnakeHeight_px - clampedDt * 24);
      }
      if (!st.activeTimers.has('dichromate_volcano') && st.volcanoIntensity > 0) {
        st.volcanoIntensity = Math.max(0, st.volcanoIntensity - clampedDt * 0.45);
      }
      if (!st.activeTimers.has('emerald_boron_flame') && st.boronFlameIntensity > 0) {
        st.boronFlameIntensity = Math.max(0, st.boronFlameIntensity - clampedDt * 0.55);
      }
      if (!st.activeTimers.has('thermite_eruption') && st.thermiteIntensity > 0) {
        st.thermiteIntensity = Math.max(0, st.thermiteIntensity - clampedDt * 0.38);
      }
      if (!st.activeTimers.has('phosphorus_sun_smoke') && !st.activeTimers.has('white_p4_glow_ignite') && st.phosphorusSunIntensity > 0) {
        st.phosphorusSunIntensity = Math.max(0, st.phosphorusSunIntensity - clampedDt * 0.5);
      }
      if (!st.activeTimers.has('combustion_flame') && !st.activeTimers.has('hypergolic_f2_flash') && !st.activeTimers.has('al_i2_violet_fire') && st.combustionFlameIntensity > 0) {
        st.combustionFlameIntensity = Math.max(0, st.combustionFlameIntensity - clampedDt * 0.65);
      }
      if (!st.activeTimers.has('h2_soap_dome_ignite') && st.soapBubbleIgnitionIntensity > 0) {
        st.soapBubbleIgnitionIntensity = Math.max(0, st.soapBubbleIgnitionIntensity - clampedDt * 1.2);
      }
      if (eq.has9VBatterySubmerged && eq.hasElectrolysisPlume) {
        st.electrolysisPlumeProgress = Math.min(1, st.electrolysisPlumeProgress + clampedDt * 0.08);
      } else if (!eq.hasElectrolysisPlume && !st.activeTimers.has('electrolysis_9v_plume')) {
        st.electrolysisPlumeProgress = Math.max(0, st.electrolysisPlumeProgress - clampedDt * 0.35);
      }

      if (st.mgFlashIntensity > 0) {
        st.mgFlashIntensity = Math.max(0, st.mgFlashIntensity - clampedDt * 0.45);
      }
      if (st.h2PopFlashIntensity > 0) {
        st.h2PopFlashIntensity = Math.max(0, st.h2PopFlashIntensity - clampedDt * 1.9);
      }
      st.schlierenIntensity = Math.max(
        eq.isBeingHeated ? 0.35 : 0,
        st.schlierenIntensity - clampedDt * 0.18
      );

      // Step Eulerian 2D color diffusion field ("loang màu")
      st.colorField.step(clampedDt, {
        viscosity_mPa_s: visc,
        temperature_c: eq.temperature_c,
        stirIntensity: stirStrength,
        isBoiling: Boolean(eq.isBoiling),
        isHeated: Boolean(eq.isBeingHeated),
      });

      // Step Alkali Metal (Li / Na / K) Skittering on Water Surface — strictly bound to remaining alkali chunk & liquid
      const alkaliChunk = eq.solidChunks?.find(
        c => (c.formula.toUpperCase() === 'LI' || c.formula.toUpperCase() === 'NA' || c.formula.toUpperCase() === 'K') && c.mass_g > 0.0001
      );
      if (st.alkaliPellet && eq.volume_ml > 1) {
        const p = st.alkaliPellet;
        if (alkaliChunk) {
          const remainingFrac = Math.max(0, Math.min(1, alkaliChunk.mass_g / Math.max(0.01, alkaliChunk.initialMass_g)));
          p.progress = Math.max(p.progress, 1 - remainingFrac);
        } else {
          p.progress = Math.min(1, p.progress + clampedDt * (p.metal === 'K' ? 0.22 : p.metal === 'Na' ? 0.15 : 0.11));
        }
        p.radius_px = Math.max(0.6, (p.metal === 'K' ? 6.5 : 5.5) * (1 - p.progress * 0.92));

        // Authentic alkali flame behavior:
        // - Li: stays unmelted solid, fizzes steadily, NEVER auto-ignites on cold water
        // - Na: melts into silvery sphere, conditional brief golden 589 nm H2 air-pocket bursts when hot/large
        // - K: melts instantly & burns steadily with vivid lilac flame
        if (p.metal === 'Li') {
          p.flameBurstAlpha = 0;
        } else if (p.metal === 'K') {
          p.flameBurstAlpha = 1.0;
        } else {
          const hotOrLarge = eq.temperature_c > 34 || (alkaliChunk?.initialMass_g ?? 0.5) >= 0.45;
          if (hotOrLarge && Math.random() < 0.045) {
            p.flameBurstAlpha = 0.85 + Math.random() * 0.25;
          } else {
            p.flameBurstAlpha = Math.max(0, p.flameBurstAlpha - clampedDt * 1.4);
          }
        }

        p.vx += (Math.random() - 0.5) * (p.metal === 'Li' ? 2.6 : 4.5) * clampedDt;
        const maxSpeed = p.metal === 'K' ? 1.35 : p.metal === 'Na' ? 0.95 : 0.58;
        p.vx = Math.max(-maxSpeed, Math.min(maxSpeed, p.vx));
        p.x += p.vx * clampedDt;
        if (p.x < 0.16) {
          p.x = 0.16;
          p.vx = Math.abs(p.vx) * (0.85 + Math.random() * 0.3);
        } else if (p.x > 0.84) {
          p.x = 0.84;
          p.vx = -Math.abs(p.vx) * (0.85 + Math.random() * 0.3);
        }

        // Inject swirling alkali ribbon directly into the 2D color field!
        if (Math.random() < 0.65) {
          p.wakeTrail.push({
            x: p.x,
            y: 0.04,
            radius_px: 4 + Math.random() * 3,
            alpha: p.hasPhenolphthalein ? 0.82 : 0.35,
          });
          if (p.wakeTrail.length > 40) p.wakeTrail.shift();
          if (p.hasPhenolphthalein) {
            st.colorField.injectPlume(p.x, 0.1, 0.16, '#ec4899', 0.55, 0.85);
          }
        }

        if (p.flameBurstAlpha > 0.18 && Math.random() < 0.55 * p.flameBurstAlpha) {
          st.sparks.push({
            x: p.x,
            y: 0.0,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -0.4 - Math.random() * 0.8,
            life: 0,
            maxLife: 0.25 + Math.random() * 0.25,
            colorHex: p.flameColorHex,
            size_px: 2 + Math.random() * 1.5,
          });
        }

        if (now - st.lastSizzleSoundAt > 280) {
          st.lastSizzleSoundAt = now;
          soundEngine.playSodiumSizzlePop(1 - p.progress * 0.5);
        }

        if (p.progress >= 1) {
          st.alkaliPellet = null;
        }
      } else if (st.alkaliPellet && eq.volume_ml <= 1) {
        st.alkaliPellet = null;
      }

      if (st.alkaliPellet) {
        for (const w of st.alkaliPellet.wakeTrail) {
          w.y = Math.min(0.92, w.y + clampedDt * 0.12);
          w.radius_px += clampedDt * 6.5;
          w.alpha = Math.max(0, w.alpha - clampedDt * 0.14);
        }
      }

      // 4. Nucleation & Buoyancy Bubble Physics (scaled by viscosity & surface tension)
      const sigmaRatio = Math.max(0.6, Math.min(1.4, 0.0728 / Math.max(0.025, eq.surfaceTension_N_m ?? 0.0728)));
      const shouldSpawnBubbles = (eq.hasGas || eq.isBoiling || Boolean(st.alkaliPellet)) && eq.volume_ml > 0.5;
      if (shouldSpawnBubbles) {
        const spawnRate =
          eq.effervescenceSpeed === 'instant' || (eq.boilingIntensity ?? 0) > 0.7
            ? 38
            : eq.effervescenceSpeed === 'vigorous' || eq.isBoiling
              ? 22
              : 9;
        const expectedNew = spawnRate * clampedDt;
        const countToSpawn = Math.floor(expectedNew) + (Math.random() < expectedNew % 1 ? 1 : 0);
        const solidChunks = eq.solidChunks?.filter(c => !c.isFloating) ?? [];

        for (let i = 0; i < countToSpawn; i++) {
          if (st.bubbles.length >= 90) break;
          let originX = 0.2 + Math.random() * 0.6;
          let originY = 0.88 + Math.random() * 0.08;

          if (solidChunks.length > 0 && eq.hasGas) {
            const chunk = solidChunks[i % solidChunks.length];
            originX = chunk.xNormalized + (Math.random() - 0.5) * 0.12;
            originY = 0.86 + Math.random() * 0.08;
          }

          const radius_px = (eq.isBoiling ? 2.2 + Math.random() * 2.8 : 1.5 + Math.random() * 2.0) / Math.sqrt(sigmaRatio);
          st.bubbles.push({
            x: Math.max(0.12, Math.min(0.88, originX)),
            y: originY,
            vy: (0.42 + radius_px * 0.18 + Math.random() * 0.25) * viscMobility,
            radius_px,
            wobblePhase: Math.random() * Math.PI * 2,
            colorHex: eq.gasColorHex || '#ffffff',
          });
        }
      }

      for (let i = st.bubbles.length - 1; i >= 0; i--) {
        const b = st.bubbles[i];
        b.wobblePhase += clampedDt * 10;
        b.x += Math.sin(b.wobblePhase) * 0.04 * clampedDt;
        b.y -= b.vy * clampedDt;
        if (b.y <= 0.02) {
          st.bubbles.splice(i, 1);
          // Micro-ejecta fizz mist when bubbles rupture violently at meniscus
          if (
            (eq.effervescenceSpeed === 'instant' ||
              eq.effervescenceSpeed === 'vigorous' ||
              (eq.isBoiling && (eq.boilingIntensity ?? 0) > 0.4)) &&
            st.sparks.length < 44 &&
            Math.random() < 0.24
          ) {
            st.sparks.push({
              x: b.x,
              y: 0.0,
              vx: (Math.random() - 0.5) * 0.45,
              vy: -(0.32 + Math.random() * 0.42),
              life: 0,
              maxLife: 0.2 + Math.random() * 0.16,
              colorHex: eq.liquidColorHex && eq.liquidColorHex !== '#f8fafc' ? eq.liquidColorHex : '#e2e8f0',
              size_px: 1.3 + Math.random() * 0.7,
            });
          }
          if (now - st.lastBubbleSoundAt > 180 && Math.random() < 0.25) {
            st.lastBubbleSoundAt = now;
            soundEngine.playMinnaertBubble(b.radius_px * 0.6);
          }
        }
      }

      // 4B. Dynamic Headspace & Plume Fumes (all 10 types with true molar-density buoyancy & Fume Hood suction!)
      const steamVis = eq.isBoiling ? 1 : computeVaporPlumeVisibility(eq.temperature_c, env);
      const wantFumes = eq.hasFumes || eq.isBoiling || steamVis > 0.12;
      const hoodActive = (env.airSpeed_m_s ?? 0.1) > 0.35;
      if (wantFumes && st.fumes.length < 64) {
        const fType: FumeType2D = eq.fumeType || (eq.hasSublimation ? 'iodine' : 'steam');
        const densityRelAir = FUME_DENSITY_REL_AIR[fType] ?? 1.0;
        const isHeavyGas = densityRelAir > 1.2;
        const spawnRate =
          fType === 'steam'
            ? (eq.isBoiling ? 22 : 13) * Math.max(0.3, steamVis)
            : fType === 'no2' || fType === 'nh4cl' || fType === 'cl2' || fType === 'br2' || fType === 'iodine'
              ? 24
              : 18;
        const expectedFumes = spawnRate * clampedDt;
        const count = Math.floor(expectedFumes) + (Math.random() < expectedFumes % 1 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const startGap = fType === 'steam' ? -(10 + Math.random() * 7) : -(2 + Math.random() * 5);
          const upSpeed =
            fType === 'steam'
              ? 36 + Math.random() * 26
              : fType === 'nh4cl'
                ? 32 + Math.random() * 20
                : isHeavyGas
                  ? Math.max(12, 26 - Math.min(12, (densityRelAir - 1.2) * 2.2)) + Math.random() * 10
                  : 26 + Math.random() * 14;
          st.fumes.push({
            x: 0.24 + Math.random() * 0.52,
            yOffsetPx: startGap,
            vx: (Math.random() - 0.5) * 0.18 + (env.airSpeed_m_s ?? 0.1) * (hoodActive ? 0.12 : 0.22),
            vy: -(upSpeed + (hoodActive ? 26 : 0)),
            radius_px:
              fType === 'nh4cl'
                ? 8.5 + Math.random() * 6.5
                : isHeavyGas
                  ? 8.0 + Math.random() * 6.0
                  : 6.5 + Math.random() * 5.0,
            alpha:
              fType === 'steam'
                ? (eq.isBoiling ? 0.56 : 0.42) * Math.max(0.42, steamVis)
                : fType === 'no2' || fType === 'br2' || fType === 'iodine' || fType === 'cl2'
                  ? 0.86
                  : 0.74,
            life: 0,
            maxLife: isHeavyGas ? 2.7 + Math.random() * 1.1 : 1.7 + Math.random() * 0.9,
            colorHex: eq.fumeColorHex || FUME_DEFAULT_COLORS[fType],
            fumeType: fType,
            densityRelAir,
            seed: Math.random() * Math.PI * 2,
            rotation_rad: Math.random() * Math.PI * 2,
            spin_rad_s: (Math.random() - 0.5) * 1.6,
            curlFreq: 2.8 + Math.random() * 2.4,
            scaleX: fType === 'steam' ? 0.85 + Math.random() * 0.45 : isHeavyGas ? 1.15 + Math.random() * 0.4 : 1.0 + Math.random() * 0.4,
            scaleY: fType === 'steam' ? 1.15 + Math.random() * 0.45 : isHeavyGas ? 0.72 + Math.random() * 0.28 : 0.85 + Math.random() * 0.3,
          });
        }
      }
      for (let i = st.fumes.length - 1; i >= 0; i--) {
        const fm = st.fumes[i];
        fm.life += clampedDt;
        const curlX =
          Math.sin(fm.life * fm.curlFreq + fm.seed) * 0.19 +
          Math.cos(fm.life * fm.curlFreq * 0.55 + fm.seed * 1.3) * 0.09;
        fm.x = Math.max(-0.55, Math.min(1.55, fm.x + (fm.vx + curlX) * clampedDt));
        if (hoodActive) {
          // Fume Hood active: brisk upward laminar suction captures even dense Cl2 / Br2 / I2 / NO2 plumes!
          fm.vy = Math.max(-92, fm.vy - 28 * clampedDt);
          fm.vx += (0.5 - fm.x) * 0.35 * clampedDt;
        } else if (fm.densityRelAir > 1.2) {
          // Dense gases (I2, Br2, Cl2, SO2, NO2, CO2, HCl): cool above rim, spread laterally, and cascade downward!
          const gravityAccel = Math.min(34, 12 + (fm.densityRelAir - 1.2) * 5.2);
          const maxSinkVy = Math.min(28, 10 + (fm.densityRelAir - 1.2) * 3.8);
          fm.vy = Math.min(maxSinkVy, fm.vy + gravityAccel * clampedDt);
          if (fm.vy > -5) {
            const sideDir = fm.x >= 0.5 ? 1 : -1;
            fm.vx += sideDir * (0.22 + Math.min(0.25, (fm.densityRelAir - 1.2) * 0.05)) * clampedDt;
          }
        }
        fm.yOffsetPx += fm.vy * clampedDt;
        fm.rotation_rad += fm.spin_rad_s * clampedDt;
        fm.radius_px += clampedDt * (fm.fumeType === 'steam' ? 9.5 : 8.2);
        if (fm.life >= fm.maxLife) st.fumes.splice(i, 1);
      }

      // 5. Precipitate Stokes Sedimentation, Floating Raft/Scum & Stirring Resuspension (viscosity & Δρ coupled)
      if (eq.hasPrecipitate && st.precipitates.length < 25 && eq.precipitateSubstance !== 'Ag') {
        const controller =
          eq.precipitateSubstance === 'PbI2' && eq.precipitateMorphology === 'plates'
            ? 'pbi2_golden_rain'
            : 'baso4_milky';
        this.spawnPrecipitateBurst(eq, st, controller);
      } else if (!eq.hasPrecipitate && st.precipitates.length > 0) {
        for (let i = st.precipitates.length - 1; i >= 0; i--) {
          const p = st.precipitates[i];
          p.size_px -= clampedDt * 2.5;
          if (p.size_px <= 0.4) st.precipitates.splice(i, 1);
        }
        st.sedimentBedRatio = Math.max(0, st.sedimentBedRatio - clampedDt * 0.08);
        st.floatingBedRatio = Math.max(0, st.floatingBedRatio - clampedDt * 0.08);
      }

      const liquidDensity = eq.density_g_ml ?? 1.0;
      const layerMap = new Map(
        (eq.precipitateLayers ?? []).map(l => [l.formula.toUpperCase(), l] as const)
      );
      let settledBottomCount = 0;
      let floatedTopCount = 0;
      let lastBottomColor = st.sedimentColorHex;
      let lastFloatColor = st.floatingColorHex;

      for (const p of st.precipitates) {
        p.shimmerPhase += clampedDt * 5.0;
        // Re-evaluate live buoyancy in case gas bubbles stopped or liquid density changed
        const fKey = (p.formula || eq.precipitateSubstance || '').toUpperCase();
        const layerMatch = fKey ? layerMap.get(fKey) : undefined;
        const liveBuoy = layerMatch?.buoyancy ?? computeParticleBuoyancy(fKey, liquidDensity, Boolean(eq.hasGas)).buoyancy;
        if (liveBuoy !== p.buoyancy) {
          p.buoyancy = liveBuoy;
          p.settled = false;
          const speedMag = Math.max(0.035, Math.abs(p.vy));
          p.vy = liveBuoy === 'float' ? -speedMag : liveBuoy === 'suspend' ? 0.012 : speedMag;
        }

        if (stirStrength > 0.15) {
          p.settled = false;
          const stirTargetDir = p.buoyancy === 'float' ? 1 : -1;
          p.y = Math.max(0.08, Math.min(0.92, p.y + stirTargetDir * (0.14 + Math.random() * 0.22) * stirStrength * clampedDt));
          p.x = 0.5 + (p.x - 0.5) * Math.cos(clampedDt * 3 * stirStrength) + Math.sin(p.shimmerPhase) * 0.05 * clampedDt;
        } else if (!p.settled) {
          p.rotation_rad += p.spin_rad_s * clampedDt;
          p.x = Math.max(0.12, Math.min(0.88, p.x + p.vx * clampedDt + Math.sin(p.shimmerPhase) * 0.01 * clampedDt));
          if (p.buoyancy === 'float') {
            p.y -= Math.abs(p.vy) * viscMobility * clampedDt;
            const floatFloorY = 0.035 + st.floatingBedRatio * 0.65;
            if (p.y <= floatFloorY) {
              p.y = Math.max(0.02, floatFloorY + (Math.random() - 0.5) * 0.018);
              p.settled = true;
            }
          } else if (p.buoyancy === 'suspend') {
            p.y += Math.sin(p.shimmerPhase * 0.5) * 0.015 * clampedDt;
            p.y = Math.max(0.12, Math.min(0.88, p.y));
          } else {
            p.y += Math.abs(p.vy) * viscMobility * clampedDt;
            const bedTopY = 1.0 - Math.max(0.03, st.sedimentBedRatio);
            if (p.y >= bedTopY) {
              p.y = bedTopY + (Math.random() - 0.5) * 0.02;
              p.settled = true;
            }
          }
        }
        if (p.settled) {
          if (p.buoyancy === 'float') {
            floatedTopCount++;
            lastFloatColor = p.colorHex;
          } else {
            settledBottomCount++;
            lastBottomColor = p.colorHex;
          }
        }
      }

      if (eq.hasPrecipitate) {
        const bottomTotal = Math.max(1, st.precipitates.filter(p => p.buoyancy === 'sink').length);
        const targetBottomBed =
          stirStrength > 0.25 || settledBottomCount === 0
            ? (settledBottomCount > 0 ? 0.02 : 0)
            : Math.min(0.22, 0.03 + (settledBottomCount / bottomTotal) * 0.12);
        st.sedimentBedRatio += (targetBottomBed - st.sedimentBedRatio) * Math.min(1, clampedDt * 2.5);

        const floatTotal = Math.max(1, st.precipitates.filter(p => p.buoyancy === 'float').length);
        const targetFloatBed =
          stirStrength > 0.25 || floatedTopCount === 0
            ? (floatedTopCount > 0 ? 0.015 : 0)
            : Math.min(0.16, 0.025 + (floatedTopCount / floatTotal) * 0.09);
        st.floatingBedRatio += (targetFloatBed - st.floatingBedRatio) * Math.min(1, clampedDt * 2.5);
        st.sedimentColorHex = lastBottomColor || eq.precipitateColorHex;
        st.floatingColorHex = lastFloatColor || eq.precipitateColorHex;
      }

      // 6. Step Color Diffusion Plumes
      for (let i = st.plumes.length - 1; i >= 0; i--) {
        const pl = st.plumes[i];
        pl.radiusNorm += clampedDt * (pl.isFlash ? 3.8 : 0.65 * viscMobility);
        pl.alpha -= clampedDt * (pl.isFlash ? 0.9 : 0.28);
        if (pl.alpha <= 0.01) st.plumes.splice(i, 1);
      }

      // 7. Step Pyrotechnic Sparks & Acid Splatter Droplets
      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const sp = st.sparks[i];
        sp.life += clampedDt;
        sp.vy += 1.8 * clampedDt;
        sp.x += sp.vx * clampedDt;
        sp.y += sp.vy * clampedDt;
        if (sp.life >= sp.maxLife) st.sparks.splice(i, 1);
      }

      // 8. Step Shattered Glass Shards
      if (eq.isShattered && st.shards.length === 0) {
        this.triggerGlassShatter(eq);
      }
      for (let i = st.shards.length - 1; i >= 0; i--) {
        const sh = st.shards[i];
        sh.vy += 260 * clampedDt;
        sh.x += sh.vx * clampedDt;
        sh.y += sh.vy * clampedDt;
        sh.angle_rad += sh.spin_rad_s * clampedDt;
        sh.alpha = Math.max(0, sh.alpha - clampedDt * 0.45);
        if (sh.alpha <= 0.02) st.shards.splice(i, 1);
      }
    }
  }
}

export const reactionRuntime2D = new ReactionRuntimeEngine2D();
