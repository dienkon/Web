import * as THREE from 'three';
import { PhysicalPrecipitateParticle, PrecipitateProfile, SedimentBedState } from '../core/SimulationTypes';
import { getPrecipitateProfile } from '../core/SimulationConfig';
import { LiquidMotionSystem } from './LiquidMotionSystem';
import { PRNG } from '../../core/rng';
import { containParticle, slideParticleAlongWall, particleSupportOffset, PARTICLE_WALL_CLEARANCE, type ParticleBounds } from './particleBounds';
import { pointPlaneDepth, projectToLiquidPlane, type LiquidPlane } from './liquidParticleFrame';
import { sedimentLevel, cylinderSedimentThickness } from './sedimentGeometry';
import { precipitatePackingFraction } from '../../science/precipitatePacking';
import { sphereSettlingSpeed, sphereDragResponseTime, particleResponseFactorsInto, type ParticleResponseFactors } from '../../science/particleSettling';
import { metersPerModelUnit } from '../../science/sceneUnits';
import { suspensionOpticalDepth } from '../../science/suspensionCloudiness';
import { opacityFromOpticalDepth } from '../../science/opticalDepth';
import { brownianDiffusivity } from '../../science/brownianDiffusion';
import type { ConvectionFluidModel } from '../../science/convectionForcing';
import type { SuspensionCarrierMode } from '../../science/suspensionFluid';
import { FlocculationPopulation, stirringShear } from '../../science/flocculation';
import { getFlocculationModel } from '../../science/flocculationModels';
import { sameMolecularFormula } from '../../science/speciesIdentity';
import { sedimentSupportPlane } from './sedimentPlane';
import { settlingHindrance, supportsCompactHindrance, type SettlingHindrance } from '../../science/hinderedSettling';
import { PRECIPITATE_TRANSPORT_CAPACITY, compactPrecipitateParcels, parcelNumberWeight } from '../../science/precipitateParcels';

export interface PrecipitationSimulationParams extends ParticleBounds {
  carrierMode?: SuspensionCarrierMode;
  temp_c: number;
  /** Room boundary used by the prescribed circulation; legacy default 25 C. */
  ambientTemp_c?: number;
  convectionFluidModel?: ConvectionFluidModel;
  viscosity_mPa_s: number;
  density_g_ml: number;
  radius: number;
  liquidBottomY: number;
  surfaceY: number;
  precipitateAmount_g: number;
  volume_ml?: number;
  substance?: string;
  formation?: string;
  declaredColor?: string;
  /** Automatic time-lapse of quiescent sedimentation only. */
  settlingScale?: number;
  agitation?: number;
  heatPower_W?: number;
  entryPoint?: [number, number, number];
  sharedSedimentThickness?: number;
  sharedSedimentPlane?: LiquidPlane;
  withdrawnSuspension_g?: number;
  aggregationEnabled?: boolean;
  velocityGradient_s_1?: number;
  /** Compact suspended material across all species, excluding settled bed.
   * Omitted standalone callers use this species' own suspended inventory. */
  sharedCompactSuspendedVolume_ml?: number;
  /** Incident light / UV intensity (0..1) driving photochemical darkening on photosensitive halides (AgCl, AgBr). */
  lightIntensity?: number;
}

export class PrecipitationSystem {
  public particles: PhysicalPrecipitateParticle[] = [];
  public readonly transportCapacity = PRECIPITATE_TRANSPORT_CAPACITY;
  /** Rendering budget only; physical parcels are independent of this value. */
  public maxParticles: number;
  public profile: PrecipitateProfile;
  public sedimentBed: SedimentBedState;
  public cloudiness = 0; // 0 (clear) to 1.0 (opaque)
  /** Smoothed optical depth at the 1 cm reference path; never alpha-clamped. */
  public opticalDepth = 0;
  public lastInputMass_g: number | null = null;
  public carrierMode: SuspensionCarrierMode | null = null;
  /** Read-only bounds for visual glyph enlargement; never a second solver. */
  public renderBounds?: ParticleBounds;
  public hindrance: SettlingHindrance | null = null;
  private hindranceCache?: { values: number[]; compact: boolean; result: SettlingHindrance };

  private nextId = 1;
  private trackedMass_g = 0;
  private pendingMass_g = 0;
  private pendingBedMass_g = 0;
  private pendingNumberWeight = 0;
  private pendingBedNumberWeight = 0;
  private bedNumberWeight = 0;
  private suspendedPopulation: FlocculationPopulation;
  private settledPopulation: FlocculationPopulation;
  private populationInitialized = false;
  private flocculationActive = false;
  private fluidDensity_kg_m3 = 1000;
  private appliedShear_s_1 = 0;
  /** Dimensionless decaying pour-jet recirculation energy (0..1) driving
   * horizontal eddy dispersion after a plunging stream enters the vessel. */
  private pourTurbulence = 0;
  /** Accumulated incident light dose (seconds * intensity) for photosensitive precipitates (AgCl, AgBr). */
  public lightExposure_s = 0;
  private _photoBaseColor = new THREE.Color();
  private _photoMidColor = new THREE.Color('#c4b5fd');
  private _photoTargetColor = new THREE.Color();

  public get effectiveColor(): string {
    const rate = this.profile.photodarkeningRate ?? 0;
    if (!(rate > 0) || !(this.lightExposure_s > 0) || !this.profile.photodarkenedColor) {
      return this.profile.color;
    }
    const extent = 1 - Math.exp(-rate * this.lightExposure_s);
    this._photoBaseColor.set(this.profile.color);
    this._photoTargetColor.set(this.profile.photodarkenedColor);
    if (this.profile.id === 'AgCl') {
      // One continuous tint path through pale violet, with no flash at 45%.
      this._photoBaseColor.lerp(this._photoMidColor, Math.min(1, extent / 0.45) * 0.55);
      this._photoBaseColor.lerp(this._photoTargetColor, Math.max(0, (extent - 0.45) / 0.55));
    } else this._photoBaseColor.lerp(this._photoTargetColor, extent);
    return '#' + this._photoBaseColor.getHexString();
  }
  private declaredSubstance: string;
  private declaredFormation?: string;
  private declaredColor?: string;
  private formulaMatchesProfile: boolean;
  private lastSettling?: { radius: number; density: number; fluidDensity: number; viscosity: number; metersPerUnit: number; speed: number };
  public get flocculation() {
    const model = this.flocculationActive ? getFlocculationModel(this.profile) : null;
    return { enabled: !!model, basis: model?.basis ?? null, lastAppliedShear_s_1: this.appliedShear_s_1,
      suspended: this.suspendedPopulation.snapshot, settled: this.settledPopulation.snapshot,
      properties: model ? this.suspendedPopulation.properties(model, this.fluidDensity_kg_m3) : null };
  }
  public readonly fixedDt = 1 / 120;
  public readonly maxSubstepsPerUpdate = 240;
  public acceptedTime_s = 0;
  public integratedTime_s = 0;
  private pendingSteps: { seconds: number; totalSteps: number; done: number; params: PrecipitationSimulationParams }[] = [];
  public get pendingTime_s(): number {
    return this.pendingSteps.reduce((sum,p) => sum + Math.max(0,p.seconds-p.done*this.fixedDt),0);
  }
  public get clock() {
    return { model: 'bounded-120hz-precipitation' as const, acceptedTime_s: this.acceptedTime_s,
      integratedTime_s: this.integratedTime_s, pendingTime_s: this.pendingTime_s };
  }

  public get representedMass_g(): number {
    return this.pendingMass_g + this.sedimentBed.amount_g
      + this.particles.reduce((sum, particle) => sum + particle.mass_ug / 1e6, 0);
  }

  public get emittedCount(): number {
    return this.nextId - 1;
  }
  /** Quality changes only the number of canonical parcels selected to draw. */
  public setParticleBudget(count: number): void {
    this.maxParticles = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  }
  private rng: PRNG;

  /** Remove representative whole particles/pending suspension for a committed
   * outflow. Bed mass and physical particle radius are untouched. */
  private withdrawSuspension(mass_g: number): void {
    if (!(mass_g > 0) || !Number.isFinite(mass_g)) return;
    const suspended = this.pendingMass_g + this.particles.reduce((sum, p) => sum + p.mass_ug / 1e6, 0);
    if (!(suspended > 0)) return;
    const removed = Math.min(mass_g, suspended), fraction = Math.max(0, 1 - removed / suspended);
    this.pendingMass_g *= fraction;
    this.pendingBedMass_g *= fraction;
    this.pendingNumberWeight *= fraction;
    this.pendingBedNumberWeight *= fraction;
    if (this.flocculationActive) this.suspendedPopulation.withdraw(removed);
    if (fraction === 0) this.particles = [];
    else for (const p of this.particles) p.mass_ug *= fraction;
    this.trackedMass_g = Math.max(0, this.trackedMass_g - removed);
  }

  constructor(maxParticles = 140, substance = 'BaSO4', rng?: PRNG) {
    this.maxParticles = maxParticles;
    this.profile = getPrecipitateProfile(substance);
    this.declaredSubstance = substance;
    this.formulaMatchesProfile = sameMolecularFormula(substance, this.profile.id);
    this.suspendedPopulation = new FlocculationPopulation(this.profile.particleDensity_g_cm3 * 1000);
    this.settledPopulation = new FlocculationPopulation(this.profile.particleDensity_g_cm3 * 1000);
    this.rng = rng || new PRNG();
    this.sedimentBed = {
      amount_g: 0,
      metalness: this.profile.metalness ?? 0,
      thickness: 0,
      roughness: this.profile.roughness,
      color: this.profile.color,
      morphology: this.profile.morphology,
      resuspensionTurbidity: 0
    };
  }

  public setSubstance(substance: string, formation?: string, declaredColor?: string): void {
    // These inputs normally stay unchanged for thousands of fixed steps.
    // Include appearance/formation: PbI2 plates and generic colors can change
    // while the declared formula stays the same.
    if (substance === this.declaredSubstance && formation === this.declaredFormation && declaredColor === this.declaredColor) return;
    this.declaredSubstance = substance;
    this.declaredFormation = formation;
    this.declaredColor = declaredColor;
    const profile = getPrecipitateProfile(substance, formation, declaredColor);
    if (profile.id !== this.profile.id) {
      this.lightExposure_s = 0;
      this.suspendedPopulation = new FlocculationPopulation(profile.particleDensity_g_cm3 * 1000);
      this.settledPopulation = new FlocculationPopulation(profile.particleDensity_g_cm3 * 1000);
      this.populationInitialized = false;
    }
    this.profile = profile;
    this.formulaMatchesProfile = sameMolecularFormula(substance, profile.id);
    this.sedimentBed.color = this.effectiveColor;
    this.sedimentBed.metalness = this.profile.metalness ?? 0;
    this.sedimentBed.morphology = this.profile.morphology;
    this.sedimentBed.roughness = this.profile.roughness;
  }

  private settlingSpeed(radius: number, density: number, fluidDensity: number, viscosity: number, metersPerUnit: number): number {
    const previous = this.lastSettling;
    if (previous && previous.radius === radius && previous.density === density
      && previous.fluidDensity === fluidDensity && previous.viscosity === viscosity && previous.metersPerUnit === metersPerUnit) return previous.speed;
    const speed = sphereSettlingSpeed(radius, density, fluidDensity, viscosity) / metersPerUnit;
    this.lastSettling = { radius, density, fluidDensity, viscosity, metersPerUnit, speed };
    return speed;
  }

  private hindranceFactor(radius: number, density: number, fluidDensity: number, viscosity: number,
    temp_c: number, solidVolume: number, liquidVolume: number): number {
    const compact = this.formulaMatchesProfile && supportsCompactHindrance(this.profile);
    const old = this.hindranceCache;
    if (old && old.compact === compact && old.values[0] === radius && old.values[1] === density
      && old.values[2] === fluidDensity && old.values[3] === viscosity && old.values[4] === temp_c
      && old.values[5] === solidVolume && old.values[6] === liquidVolume) {
      this.hindrance = old.result;
      return old.result.factor;
    }
    const result = settlingHindrance(radius, density, fluidDensity, viscosity, temp_c, solidVolume, liquidVolume, compact);
    this.hindrance = result;
    this.hindranceCache = { values: [radius, density, fluidDensity, viscosity, temp_c, solidVolume, liquidVolume], compact, result };
    return result.factor;
  }

  public reset(): void {
    this.clearParticles();
    this.pendingSteps = [];
    this.acceptedTime_s = this.integratedTime_s = 0;
    this.carrierMode = null;
    this.renderBounds = undefined;
    this.hindrance = null; this.hindranceCache = undefined;
    this.rng.reset();
  }

  private clearParticles(): void {
    this.particles = [];
    this.sedimentBed.amount_g = 0;
    this.sedimentBed.thickness = 0;
    this.cloudiness = 0;
    this.opticalDepth = 0;
    this.hindrance = null;
    this.trackedMass_g = 0;
    this.pendingMass_g = 0;
    this.pendingBedMass_g = 0;
    this.pendingNumberWeight = this.pendingBedNumberWeight = this.bedNumberWeight = 0;
    this.nextId = 1;
    this.lastInputMass_g = null;
    this.suspendedPopulation.reset(); this.settledPopulation.reset(); this.populationInitialized = false; this.appliedShear_s_1 = 0;
    this.pourTurbulence = 0;
    this.lightExposure_s = 0;
    this.sedimentBed.color = this.profile.color;
  }

  public update(dt: number, params: PrecipitationSimulationParams): void {
    const ambientTemp_c = params.ambientTemp_c ?? 25;
    const agitation = params.agitation ?? 0;
    const heatPower_W = params.heatPower_W ?? 0;
    const withdrawnSuspension_g = params.withdrawnSuspension_g ?? 0;
    const sharedSedimentThickness = params.sharedSedimentThickness ?? 0;
    const volume_ml = params.volume_ml ?? 0;
    const velocityGradient_s_1 = params.velocityGradient_s_1 ?? 0;
    const sharedCompactSuspendedVolume_ml = params.sharedCompactSuspendedVolume_ml ?? 0;
    const ep = params.entryPoint;
    if (
      !Number.isFinite(dt) || !Number.isFinite(params.precipitateAmount_g) ||
      !Number.isFinite(params.temp_c) || !Number.isFinite(params.viscosity_mPa_s) ||
      !Number.isFinite(params.density_g_ml) || !Number.isFinite(params.radius) ||
      !Number.isFinite(params.liquidBottomY) || !Number.isFinite(params.surfaceY) ||
      !Number.isFinite(ambientTemp_c) || !Number.isFinite(agitation) ||
      !Number.isFinite(heatPower_W) || !Number.isFinite(withdrawnSuspension_g) ||
      !Number.isFinite(sharedSedimentThickness) || !Number.isFinite(volume_ml) ||
      !Number.isFinite(velocityGradient_s_1) || !Number.isFinite(sharedCompactSuspendedVolume_ml) ||
      (ep !== undefined && (!Number.isFinite(ep[0]) || !Number.isFinite(ep[1]) || !Number.isFinite(ep[2]))) ||
      dt <= 0 || params.precipitateAmount_g < 0 || params.temp_c <= -273.15 || !(params.viscosity_mPa_s > 0) ||
      !(params.density_g_ml > 0) || !(params.radius > 0) || params.surfaceY < params.liquidBottomY ||
      agitation < 0 || agitation > 1 || heatPower_W < 0 ||
      withdrawnSuspension_g < 0 || sharedSedimentThickness < 0 || volume_ml < 0 ||
      velocityGradient_s_1 < 0 || sharedCompactSuspendedVolume_ml < 0 ||
      (params.carrierMode !== undefined && params.carrierMode !== 'liquid' && params.carrierMode !== 'dry-residue' && params.carrierMode !== 'frozen-matrix') ||
      !Number.isFinite(this.acceptedTime_s + dt)
    ) return;
    const ratio=dt/this.fixedDt, nearest=Math.round(ratio);
    // Consume ALL accepted seconds, including floating endpoint residue, in
    // the last step. Avoid an extra RNG tick for an ulp above an integer ratio.
    const totalSteps=Math.max(1,Math.abs(ratio-nearest)<=32*Number.EPSILON*Math.max(1,ratio)?nearest:Math.ceil(ratio));
    this.pendingSteps.push({seconds:dt,totalSteps,done:0,params:{...params,
      surfacePlane: params.surfacePlane ? { offset: params.surfacePlane.offset, normal: [...params.surfacePlane.normal],
        vortex: params.surfacePlane.vortex ? { ...params.surfacePlane.vortex } : undefined } : undefined,
      sharedSedimentPlane: params.sharedSedimentPlane ? { offset: params.sharedSedimentPlane.offset, normal: [...params.sharedSedimentPlane.normal] } : undefined,
      entryPoint:params.entryPoint?[...params.entryPoint]:undefined}});
    this.acceptedTime_s+=dt;
    for(let work=0;work<this.maxSubstepsPerUpdate && this.pendingSteps.length;work++){
      const first=this.pendingSteps[0], last=first.done+1>=first.totalSteps;
      const h=last?first.seconds-first.done*this.fixedDt:this.fixedDt;
      this.step(h,first.params);
      // This is an inventory receipt, not a per-second rate. Apply only once
      // even when its accepted interval spans many substeps/backlog updates.
      first.params.withdrawnSuspension_g=0;
      this.integratedTime_s+=h;first.done++;
      if(last)this.pendingSteps.shift();
    }
  }

  private step(dt: number, params: PrecipitationSimulationParams): void {
    this.renderBounds = params;
    const METERS_PER_SCENE_UNIT = metersPerModelUnit(params.vesselProfile);
    const up = params.surfacePlane?.normal ?? [0, 1, 0];
    this.carrierMode = params.carrierMode ?? (params.volume_ml===0?'dry-residue':'liquid');

    const {
      temp_c,
      viscosity_mPa_s,
      density_g_ml,
      radius,
      liquidBottomY,
      surfaceY,
      precipitateAmount_g,
      substance,
      agitation = 0,
      heatPower_W = 0
    } = params;

    if (substance) {
      this.setSubstance(substance, params.formation, params.declaredColor);
    }
    const flocculationModel = params.aggregationEnabled === false
      || !this.formulaMatchesProfile ? null : getFlocculationModel(this.profile);
    this.flocculationActive = !!flocculationModel;
    this.fluidDensity_kg_m3 = density_g_ml * 1000;
    if (flocculationModel && !this.populationInitialized) {
      this.suspendedPopulation.addPrimarySolid(Math.max(0, this.trackedMass_g - this.sedimentBed.amount_g), this.profile.baseParticleRadius_mm * 1e-3);
      this.settledPopulation.addPrimarySolid(this.sedimentBed.amount_g, this.profile.baseParticleRadius_mm * 1e-3);
      this.populationInitialized = true;
    } else if (!flocculationModel) {
      this.suspendedPopulation.reset(); this.settledPopulation.reset(); this.populationInitialized = false;
    }

    const height = Math.max(0, surfaceY - liquidBottomY);
    const bedThickness = params.sharedSedimentThickness ?? this.sedimentBed.thickness;
    const bedPlane = params.sharedSedimentPlane ?? (params.surfacePlane && params.vesselProfile
      ? sedimentSupportPlane(params.vesselProfile, up) : undefined);
    const targetMass = Math.max(0, precipitateAmount_g);
    this.withdrawSuspension(params.withdrawnSuspension_g ?? 0);
    if (targetMass < this.trackedMass_g && this.trackedMass_g > 0) {
      // Dissolution removes represented mass from all three compartments.
      const fraction = targetMass / this.trackedMass_g;
      this.pendingMass_g *= fraction;
      this.pendingBedMass_g *= fraction;
      this.sedimentBed.amount_g *= fraction;
      if (flocculationModel) { this.suspendedPopulation.dissolve(fraction); this.settledPopulation.dissolve(fraction); }
      const radiusFraction = Math.cbrt(fraction);
      for (const particle of this.particles) {
        particle.mass_ug *= fraction;
        particle.radius *= radiusFraction;
        if (particle.physicalRadius_m !== undefined) particle.physicalRadius_m *= radiusFraction;
        // Constant-density spherical glyph approximation. Chemistry owns the
        // dissolution amount; this visual update never consumes extra solid.
        particle.sedimentationSpeed *= radiusFraction * radiusFraction;
      }
    } else {
      const added = targetMass - this.trackedMass_g;
      // Freshly formed solid has not seen the lamp. Mix the darkened
      // fractions by mass before converting back to equivalent exposure.
      const rate = this.profile.photodarkeningRate ?? 0;
      if (added > 0 && rate > 0 && this.lightExposure_s > 0) {
        const dark = -Math.expm1(-rate * this.lightExposure_s);
        const mixed = Math.min(1, dark * (this.trackedMass_g / targetMass));
        if (mixed < 1) this.lightExposure_s = -Math.log1p(-mixed) / rate;
        this.sedimentBed.color = this.effectiveColor;
      }
      this.pendingMass_g += added;
      this.pendingNumberWeight += added / (this.profile.baseParticleRadius_mm * 1e-3) ** 3;
      if (flocculationModel) this.suspendedPopulation.addPrimarySolid(added, this.profile.baseParticleRadius_mm * 1e-3);
    }
    this.trackedMass_g = targetMass;
    if (targetMass <= 1e-12) {
      this.clearParticles();
      this.lastInputMass_g = 0;
      return;
    }
    this.lastInputMass_g = targetMass;
    if (params.lightIntensity && params.lightIntensity > 0 && (this.profile.photodarkeningRate ?? 0) > 0) {
      this.lightExposure_s += dt * Math.min(2, params.lightIntensity);
      this.sedimentBed.color = this.effectiveColor;
    }
    if(this.carrierMode==='dry-residue'){
      this.hindrance = null;
      if (flocculationModel) this.settledPopulation.receive(this.suspendedPopulation.withdraw(this.suspendedPopulation.snapshot.solidMass_g));
      // Bulk dry-residue representation, not a simulated aerosol-deposition
      // trajectory. Transfer the EXISTING declared solid into its dry bed.
      this.bedNumberWeight += this.pendingNumberWeight + this.particles.reduce((sum, p) =>
        sum + parcelNumberWeight(p, this.profile.baseParticleRadius_mm * 1e-3), 0);
      this.particles=[];this.pendingMass_g=this.pendingBedMass_g=0;
      this.pendingNumberWeight=this.pendingBedNumberWeight=0;
      this.sedimentBed.amount_g=targetMass;
      this.updateBedThickness(params);
      this.sedimentBed.resuspensionTurbidity=0;this.cloudiness=this.opticalDepth=0;
      return;
    }
    if(this.carrierMode==='frozen-matrix'){
      this.hindrance = null;
      // No liquid Stokes/Brownian carrier. Hold positions/inventory pending a
      // resolved interface pushing/engulfment model; do not settle through ice.
      for(const p of this.particles){p.age+=dt;p.vx=p.vy=p.vz=0;}
      this.updateBedThickness(params);
      this.sedimentBed.resuspensionTurbidity=0;this.cloudiness=this.opticalDepth=0;
      return;
    }
    // Phenomenological entrainment, not a measured shear/erosion law. Transfer
    // existing bed mass into the emission reservoir; never create new solid.
    const stirring = Math.max(0, Math.min(1, agitation));
    const settlingScale = !stirring && !params.entryPoint && Number.isFinite(params.settlingScale)
      ? Math.min(86400, Math.max(1, params.settlingScale!)) : 1;
    if (params.entryPoint) {
      this.pourTurbulence = Math.min(1, this.pourTurbulence + (1 - this.pourTurbulence) * -Math.expm1(-dt / 0.65));
    } else if (this.pourTurbulence > 0) {
      this.pourTurbulence *= Math.exp(-dt / 3.5);
      if (this.pourTurbulence < 1e-4) this.pourTurbulence = 0;
    }
    const entrainmentRate = height > 1e-8 ? Math.max(0, stirring - 0.1) * 1.5 : 0;
    const entrainedMass = this.sedimentBed.amount_g * -Math.expm1(-entrainmentRate * dt);
    const entrainedNumber = this.sedimentBed.amount_g > 0
      ? this.bedNumberWeight * entrainedMass / this.sedimentBed.amount_g : 0;
    this.bedNumberWeight -= entrainedNumber;
    this.sedimentBed.amount_g -= entrainedMass;
    this.pendingMass_g += entrainedMass;
    this.pendingBedMass_g += entrainedMass;
    this.pendingNumberWeight += entrainedNumber;
    this.pendingBedNumberWeight += entrainedNumber;
    if (flocculationModel) this.suspendedPopulation.receive(this.settledPopulation.withdraw(entrainedMass));
    const volume_ml = params.volume_ml ?? Math.PI * radius ** 2 * height * METERS_PER_SCENE_UNIT ** 3 * 1e6;
    const ownCompactVolume = supportsCompactHindrance(this.profile)
      ? Math.max(0, targetMass - this.sedimentBed.amount_g) / this.profile.particleDensity_g_cm3 : 0;
    const compactVolume_ml = params.sharedCompactSuspendedVolume_ml === undefined ? ownCompactVolume
      : Math.max(ownCompactVolume, params.sharedCompactSuspendedVolume_ml);
    if (flocculationModel) {
      this.appliedShear_s_1 = params.velocityGradient_s_1 ?? stirringShear(agitation);
      this.suspendedPopulation.step(dt, volume_ml, temp_c, viscosity_mPa_s * 0.001, this.appliedShear_s_1, flocculationModel);
    }
    const aggregate = flocculationModel ? this.suspendedPopulation.properties(flocculationModel, this.fluidDensity_kg_m3) : null;
    const crystalline = this.profile.morphology === 'crystalline';
    // Chemistry supplies committed mass at the start of its held snapshot.
    // Sample all of it immediately; a graphics emission rate cannot freeze an
    // invisible reservoir or delay settling when display quality is increased.
    if (this.pendingMass_g > 1e-12) {
      const totalSuspended = this.pendingMass_g + this.particles.reduce((sum, p) => sum + p.mass_ug / 1e6, 0);
      const sampleCount = Math.max(1, Math.ceil(this.transportCapacity * this.pendingMass_g / totalSuspended));
      const parcelMass = this.pendingMass_g / sampleCount;
      while (this.pendingMass_g > 1e-12) {
        const fromBed = this.pendingBedMass_g > 1e-12;
        const poolMass = fromBed ? this.pendingBedMass_g : this.pendingMass_g - this.pendingBedMass_g;
        const poolNumber = fromBed ? this.pendingBedNumberWeight : this.pendingNumberWeight - this.pendingBedNumberWeight;
        const rPhys = poolNumber > 0 ? Math.cbrt(poolMass / poolNumber) : this.profile.baseParticleRadius_mm * 1e-3;
        const representedMass = Math.min(parcelMass, this.pendingMass_g,
          fromBed ? this.pendingBedMass_g : Infinity);
        this.pendingMass_g -= representedMass;
        const number = poolNumber > 0 ? representedMass / poolMass * poolNumber : representedMass / rPhys ** 3;
        this.pendingNumberWeight = Math.max(0, this.pendingNumberWeight - number);
        if (fromBed) {
          this.pendingBedMass_g = Math.max(0, this.pendingBedMass_g - representedMass);
          this.pendingBedNumberWeight = Math.max(0, this.pendingBedNumberWeight - number);
        }
        const baseRad = (this.profile.displayRadius_scene ?? (crystalline
          ? 0.003 + this.rng.next() * 0.003
          : (this.profile.baseParticleRadius_mm * 1e-3) / METERS_PER_SCENE_UNIT))
          * (flocculationModel ? 1 : rPhys / (this.profile.baseParticleRadius_mm * 1e-3));
        const rho_p = this.profile.particleDensity_g_cm3 * 1000; // kg/m3
        const rho_f = density_g_ml * 1000; // kg/m3
        const sceneSedSpeed = this.settlingSpeed(rPhys, rho_p, rho_f, viscosity_mPa_s * 0.001, METERS_PER_SCENE_UNIT)
          * this.hindranceFactor(rPhys, rho_p, rho_f, viscosity_mPa_s * 0.001, temp_c, compactVolume_ml, volume_ml);

        // Mixing front nucleation: spawn at entryPoint or across the full wet cross-section
        let px: number, py: number, pz: number, initVx: number, initVy: number, initVz: number;
        if (fromBed) {
          const angle = this.rng.next() * Math.PI * 2;
          // Entrainment is a transfer into an illustrative finite mixing
          // layer. Do not rely on an artificial long-lived particle impulse
          // to lift material: physical drag removes that impulse rapidly.
          const mixingLayer = Math.min(height * 0.25, 0.1) * stirring;
          py = liquidBottomY + bedThickness + rPhys / METERS_PER_SCENE_UNIT * 3 + 0.02 + mixingLayer;
          const localBedR = params.vesselProfile ? params.vesselProfile.r(Math.min(surfaceY, py)) : radius;
          const r = Math.sqrt(this.rng.next()) * localBedR * 0.94;
          px = Math.cos(angle) * r;
          pz = Math.sin(angle) * r;
          initVx = Math.cos(angle) * stirring * 0.05;
          initVz = Math.sin(angle) * stirring * 0.05;
          initVy = stirring * 0.15;
        } else if (params.entryPoint) {
          const ep = params.entryPoint;
          const spreadR = (this.rng.next() - 0.5) * (radius * 0.32);
          const spreadZ = (this.rng.next() - 0.5) * (radius * 0.32);
          px = THREE.MathUtils.clamp(ep[0] + spreadR, -radius * 0.85, radius * 0.85);
          pz = THREE.MathUtils.clamp(ep[2] + spreadZ, -radius * 0.85, radius * 0.85);
          py = Math.min(surfaceY - 0.01, ep[1] - this.rng.next() * 0.04);
          initVy = -(sceneSedSpeed * 1.6 + 0.05);
          initVx = spreadR * 0.4;
          initVz = spreadZ * 0.4;
        } else {
          // Bulk nucleation across the full wet cross-section with regime-appropriate vertical depth
          const angle = this.rng.next() * Math.PI * 2;
          const depthSpan = crystalline ? 0.85
            : this.profile.buoyancyRegime === 'gel_suspend' ? 0.72
            : this.profile.buoyancyRegime === 'surface_float' ? 0.55
            : this.profile.particleDensity_g_cm3 >= 4.5 ? 0.80 : 0.55;
          py = surfaceY - this.rng.next() * height * depthSpan;
          const localR = params.vesselProfile ? params.vesselProfile.r(py) : radius;
          const rRatio = Math.sqrt(this.rng.next()) * 0.94;
          px = Math.cos(angle) * (rRatio * localR);
          pz = Math.sin(angle) * (rRatio * localR);
          initVy = -up[1] * sceneSedSpeed;
          // No horizontal impulse without an entry stream or stirring.
          // Quiescent motion comes from Brownian diffusion and sampled fluid.
          initVx = -up[0] * sceneSedSpeed;
          initVz = -up[2] * sceneSedSpeed;
        }

        if (fromBed && bedPlane) {
          const mixingLayer = Math.min(height * 0.25, 0.1) * stirring;
          const point = projectToLiquidPlane({ x: px, y: py, z: pz }, surfaceY, bedPlane,
            -rPhys / METERS_PER_SCENE_UNIT * 3 - 0.02 - mixingLayer);
          [px, py, pz] = [point.x, point.y, point.z];
        }
        const primaryGlyphRadius = baseRad * (0.8 + this.rng.next() * 0.4);
        const isHydrophobicFloater = !fromBed && this.profile.buoyancyRegime === 'surface_float' && (this.nextId % 5) < 2;
        this.particles.push({
          id: this.nextId++,
          x: px,
          y: py,
          z: pz,
          radius: primaryGlyphRadius,
          primaryDisplayRadius_scene: primaryGlyphRadius,
          mass_ug: representedMass * 1e6, // representative glyph mass, not a physical single crystal
          density: rho_p,
          vx: initVx,
          vy: initVy,
          vz: initVz,
          sedimentationSpeed: sceneSedSpeed,
          physicalRadius_m: rPhys,
          aggregationLevel: 1,
          brownianSeed: this.rng.next() * 20.0,
          opacity: 0.92,
          age: 0,
          tumblePhase: 0,
          settled: false,
          buoyant: isHydrophobicFloater || undefined
        });
      }
      this.pendingNumberWeight = this.pendingBedNumberWeight = 0;
      compactPrecipitateParcels(this.particles, this.transportCapacity, p => {
        const point = { x: p.x, y: p.y, z: p.z, radius: p.physicalRadius_m! / METERS_PER_SCENE_UNIT };
        if (containParticle(point, params)) { p.x = point.x; p.y = point.y; p.z = point.z; }
      });
    }

    // 2. SIMULATE SUSPENDED PARTICLES (Brownian motion, aggregation, convection, sedimentation)
    let activeCount = 0;
    let newlySettledMass_g = 0;
    const motionParams = {
      temp_c, ambientTemp_c: params.ambientTemp_c ?? 25,
      fluidModel: params.convectionFluidModel, agitation, heatPower_W,
      viscosity_mPa_s, radius, liquidBottomY, surfaceY, vesselProfile: params.vesselProfile, vortex: params.surfacePlane?.vortex
    };
    const physicalExtent = (p: PhysicalPrecipitateParticle) =>
      (p.physicalRadius_m ?? this.profile.baseParticleRadius_mm * 1e-3) / METERS_PER_SCENE_UNIT;
    const reachesBed = (p: { x: number; y: number; z: number }, extent: number) => bedPlane
      ? pointPlaneDepth(p, surfaceY, bedPlane) >= -extent - PARTICLE_WALL_CLEARANCE - 1e-10
      : p.y <= liquidBottomY + extent + bedThickness;
    let supportExtent = -1, supportOffset = -Infinity;
    const reachesSupport = (p: { x: number; y: number; z: number }, extent: number) => {
      if (!params.surfacePlane || !params.vesselProfile) return false;
      if (extent !== supportExtent) {
        supportExtent = extent;
        supportOffset = particleSupportOffset(params, up, extent);
      }
      return Number.isFinite(supportOffset)
        && up[0] * p.x + up[1] * p.y + up[2] * p.z <= supportOffset + PARTICLE_WALL_CLEARANCE;
    };

    // Scratch buffers reused across all particles in this substep (zero per-particle allocations)
    const contact = { x: 0, y: 0, z: 0, radius: 0 };
    const halfResp: ParticleResponseFactors = { relaxation: 0, initialTime_s: 0, targetTime_s: 0 };
    const fullResp: ParticleResponseFactors = { relaxation: 0, initialTime_s: 0, targetTime_s: 0 };
    const basePhysRadius_m = this.profile.baseParticleRadius_mm * 1e-3;
    const fluidDensity_kg_m3 = density_g_ml * 1000;
    const fluidViscosity_Pa_s = viscosity_mPa_s * 0.001;
    const eddyDiffusivity_scene2_s = (this.pourTurbulence * this.pourTurbulence * 0.24 + stirring * 0.20) * radius * radius;
    const eddySigma = eddyDiffusivity_scene2_s > 0 ? Math.sqrt(2 * eddyDiffusivity_scene2_s * dt) : 0;
    const upHorizLen = eddySigma > 0 ? Math.hypot(up[0], up[2]) : 0;
    const hasTiltedEddy = eddySigma > 0 && upHorizLen > 1e-8;
    const t1x = hasTiltedEddy ? -up[2] / upHorizLen : 0;
    const t1z = hasTiltedEddy ? up[0] / upHorizLen : 0;
    const t2x = hasTiltedEddy ? up[1] * t1z : 0;
    const t2y = hasTiltedEddy ? up[2] * t1x - up[0] * t1z : 0;
    const t2z = hasTiltedEddy ? -up[1] * t1x : 0;
    let cachedBrownianR = -1, cachedBrownianSigma = 0, cachedHorizSigma = 0;
    let cachedTauR = -1, cachedTauRho = -1, cachedTauSlip = -1, cachedTau = 0;
    const velScratch: [number, number, number] = [0, 0, 0];

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (aggregate && aggregate.radius_m > 0) {
        p.primaryDisplayRadius_scene ??= p.radius;
        p.physicalRadius_m = aggregate.radius_m;
        p.density = aggregate.effectiveDensity_kg_m3;
        p.radius = p.primaryDisplayRadius_scene * aggregate.radius_m / basePhysRadius_m;
        p.aggregationLevel = Math.min(5, 1 + Math.log2(aggregate.meanPrimaryCount));
      }
      // The source snapshot owns this full substep; later queued material is
      // not sampled until its own accepted interval reaches the integrator.
      const particleDt = dt;
      p.age += particleDt;
      const pPhysRadius = p.physicalRadius_m ?? basePhysRadius_m;
      const pExtent = pPhysRadius / METERS_PER_SCENE_UNIT;
      if (p.physicalRadius_m !== undefined) {
        p.sedimentationSpeed = this.settlingSpeed(p.physicalRadius_m, p.density,
          fluidDensity_kg_m3, fluidViscosity_Pa_s, METERS_PER_SCENE_UNIT)
          * this.hindranceFactor(p.physicalRadius_m, p.density, fluidDensity_kg_m3,
            fluidViscosity_Pa_s, temp_c, compactVolume_ml, volume_ml);
      }
      // Contact is absorbing until explicit bed entrainment. Do not let the
      // next Brownian draw lift an already supported grain back off the glass.
      if (!p.buoyant && p.sedimentationSpeed > 0 && (reachesBed(p, pExtent) || reachesSupport(p, pExtent))) {
        p.settled = true;
        newlySettledMass_g += p.mass_ug / 1e6;
        this.bedNumberWeight += parcelNumberWeight(p, basePhysRadius_m);
        continue;
      }

      // Sample fluid convection current (zero-alloc via scratch tuple, spy-compatible)
      const vel = LiquidMotionSystem.sampleVelocity(p.x, p.y, p.z, motionParams, velScratch);
      const cvx = vel[0], cvy = vel[1], cvz = vel[2];

      // Overdamped Brownian POSITION increments, variance 2 D dt per axis, plus
      // strictly horizontal turbulent eddy dispersion driven by stirring or
      // plunging pour-jet recirculation (orthogonal to gravity so vertical
      // gravitational settling is never weakened or levitated).
      if (pPhysRadius !== cachedBrownianR) {
        cachedBrownianR = pPhysRadius;
        const diffusion = brownianDiffusivity(pPhysRadius, fluidViscosity_Pa_s, temp_c);
        cachedBrownianSigma = Math.sqrt(2 * diffusion * particleDt * settlingScale) / METERS_PER_SCENE_UNIT;
        cachedHorizSigma = eddySigma > 0 ? Math.hypot(cachedBrownianSigma, eddySigma) : cachedBrownianSigma;
      }
      const brownianSigma = cachedBrownianSigma;
      const horizSigma = cachedHorizSigma;

      // Carrier advection and gravitational slip are separate. Hydrophobic
      // surface-floating flakes (S, tribromophenol/aniline) experience gentle
      // capillary/buoyant creaming toward the sub-meniscus band while dense
      // fractions continue sinking by Stokes/Schiller-Naumann law.
      let effectiveSlip = p.sedimentationSpeed * settlingScale;
      if (p.buoyant && height > 1e-6) {
        const subMeniscusY = surfaceY - Math.max(pExtent * 3, height * 0.08);
        const distanceBelow = subMeniscusY - p.y;
        effectiveSlip = distanceBelow > 0 ? -Math.min(height * 0.14, distanceBelow * 0.55) : 0;
      }
      const initialTargetX = cvx - up[0] * effectiveSlip;
      const initialTargetY = cvy - up[1] * effectiveSlip;
      const initialTargetZ = cvz - up[2] * effectiveSlip;

      // Freeze the nonlinear drag multiplier over this step, using at least
      // the terminal slip. In the small-Re limit this is exact Stokes response.
      const slip = Math.max(Math.abs(p.sedimentationSpeed),
        Math.hypot(p.vx - cvx, p.vy - cvy, p.vz - cvz)) * METERS_PER_SCENE_UNIT;
      if (pPhysRadius !== cachedTauR || p.density !== cachedTauRho || slip !== cachedTauSlip) {
        cachedTauR = pPhysRadius;
        cachedTauRho = p.density;
        cachedTauSlip = slip;
        cachedTau = sphereDragResponseTime(pPhysRadius, p.density, fluidDensity_kg_m3, fluidViscosity_Pa_s, slip);
        particleResponseFactorsInto(particleDt * 0.5, cachedTau, halfResp);
        particleResponseFactorsInto(particleDt, cachedTau, fullResp);
      }
      // Sample spatially varying carrier motion at a deterministic midpoint.
      // Sampling only at the old position makes a short-response tracer spiral
      // outward numerically even in a purely tangential stirring field.
      const midVel = LiquidMotionSystem.sampleVelocity(
        p.x + p.vx * halfResp.initialTime_s + initialTargetX * halfResp.targetTime_s,
        p.y + p.vy * halfResp.initialTime_s + initialTargetY * halfResp.targetTime_s,
        p.z + p.vz * halfResp.initialTime_s + initialTargetZ * halfResp.targetTime_s, motionParams, velScratch);
      const netVx = midVel[0] - up[0] * effectiveSlip;
      const netVy = midVel[1] - up[1] * effectiveSlip;
      const netVz = midVel[2] - up[2] * effectiveSlip;

      // Integrate the deterministic velocity analytically before updating it;
      // terminal-only Euler positions would erase the finite entry impulse.
      let noiseX: number, noiseY: number, noiseZ: number;
      if (hasTiltedEddy) {
        const n1 = this.rng.gaussian(0, horizSigma);
        const nUp = this.rng.gaussian(0, brownianSigma);
        const n2 = this.rng.gaussian(0, horizSigma);
        noiseX = t1x * n1 + up[0] * nUp + t2x * n2;
        noiseY = up[1] * nUp + t2y * n2;
        noiseZ = t1z * n1 + up[2] * nUp + t2z * n2;
      } else {
        noiseX = this.rng.gaussian(0, horizSigma);
        noiseY = this.rng.gaussian(0, brownianSigma);
        noiseZ = this.rng.gaussian(0, horizSigma);
      }
      p.x += p.vx * fullResp.initialTime_s + netVx * fullResp.targetTime_s + noiseX;
      p.y += p.vy * fullResp.initialTime_s + netVy * fullResp.targetTime_s + noiseY;
      p.z += p.vz * fullResp.initialTime_s + netVz * fullResp.targetTime_s + noiseZ;
      if (eddySigma > 0 && !params.surfacePlane) {
        const localWall = (params.vesselProfile ? params.vesselProfile.r(Math.max(liquidBottomY, Math.min(surfaceY, p.y))) : radius)
          - pExtent - PARTICLE_WALL_CLEARANCE;
        const radial = Math.hypot(p.x, p.z);
        if (localWall > 1e-6 && radial > localWall) {
          const reflected = Math.max(0, 2 * localWall - radial);
          const scale = Math.min(localWall, reflected) / radial;
          p.x *= scale; p.z *= scale;
        }
      }
      p.vx += (netVx - p.vx) * fullResp.relaxation;
      p.vy += (netVy - p.vy) * fullResp.relaxation;
      p.vz += (netVz - p.vz) * fullResp.relaxation;
      const localSpeed = Math.hypot(p.vx, p.vy, p.vz);
      const tumbleRate = Math.min(3.2, localSpeed * (crystalline ? 4 : 6.5) + stirring * 1.8);
      p.tumblePhase = (p.tumblePhase ?? 0) + particleDt * tumbleRate;

      // Check if reached floor sediment bed
      // Contact and transport use the physical grain. Magnified glyphs are
      // clipped by the renderer; their size cannot turn suspension into a bed.
      contact.x = p.x; contact.y = p.y; contact.z = p.z; contact.radius = pExtent;
      slideParticleAlongWall(contact, params);
      const contained = containParticle(contact, params);
      if (!p.buoyant && (reachesBed(p, pExtent) || !contained
        || reachesBed(contact, pExtent) || reachesSupport(contact, pExtent))) {
        p.settled = true;
        // Transfer individual particle mass into the bottom sediment bed
        newlySettledMass_g += p.mass_ug / 1e6;
        this.bedNumberWeight += parcelNumberWeight(p, basePhysRadius_m);
        continue;
      }

      p.x = contact.x; p.y = contact.y; p.z = contact.z;

      this.particles[activeCount++] = p;
    }

    this.particles.length = activeCount;

    // 3. ACCUMULATE MASS ONTO BOTTOM SEDIMENT BED
    if (newlySettledMass_g > 0) {
      if (flocculationModel) this.settledPopulation.receive(this.suspendedPopulation.withdraw(newlySettledMass_g));
      this.sedimentBed.amount_g = Math.min(precipitateAmount_g, this.sedimentBed.amount_g + newlySettledMass_g);
    }
    this.updateBedThickness(params);

    // 4. DYNAMIC CLOUDINESS / SUPERNATANT CLARIFICATION
    // Settling removes optical depth in proportion to the suspended inventory.
    const suspendedMass = Math.max(0, targetMass - this.sedimentBed.amount_g);
    // A quality-tier glyph budget must not determine whether the same sample
    // appears cloudy. Pending mass is suspended too, even before glyph emission.
    // Runtime supplies actual post-thermal liquid volume. Standalone previews
    // without inventory use a cylinder estimate in the shared scene scale.
    const targetDepth = suspensionOpticalDepth(suspendedMass, volume_ml, this.profile.cloudinessFactor);
    this.sedimentBed.resuspensionTurbidity = entrainmentRate > 0 ? opacityFromOpticalDepth(targetDepth) : 0;
    // Smooth the additive quantity. Alpha loses concentration information once
    // it rounds to one, even though thin paths through that sample remain clear.
    this.opticalDepth = THREE.MathUtils.lerp(this.opticalDepth, targetDepth, -Math.expm1(-dt * 1.5));
    this.cloudiness = opacityFromOpticalDepth(this.opticalDepth);
  }

  private updateBedThickness(params:PrecipitationSimulationParams):void{
    this.sedimentBed.thickness = params.vesselProfile ? sedimentLevel(params.vesselProfile.type,
      params.vesselProfile.capacity_ml,this.sedimentBed.amount_g,this.profile.particleDensity_g_cm3,precipitatePackingFraction(this.profile))-params.liquidBottomY
      : cylinderSedimentThickness(params.radius,this.sedimentBed.amount_g,this.profile.particleDensity_g_cm3,precipitatePackingFraction(this.profile));
  }
}
