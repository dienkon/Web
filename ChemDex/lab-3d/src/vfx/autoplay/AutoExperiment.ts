import { schoolPrograms } from './knttPrograms';
import { dyeRanges } from '../../science/indicatorAppearance';
import { Procedure } from './Procedure';
import { wetAssays } from './wetProtocols';
import { CopperRecovery } from './copperRecovery';
import { MaterialObservation, materialFocus } from './materialObservation';
import { acidBase, ObservationTrace, observationTarget } from './observationTrace';
import { copperHydration, flameComparisons } from '../programs/library/materialDemonstrations';
import { acceptedFrameSeconds, MAX_SIMULATED_FRAME_SECONDS } from '../../core/clock';
import { ironTip } from '../ironCoil';
import { ALL_HANDCRAFTED_PROGRAMS, ION_GALLERY } from '../programs/library';
import type { ReactionProgram } from '../../shared/programSchema';
import type { VesselState, SubstanceContent } from '../../types/chemistry';
import { advanceVesselLiquidMotion } from '../../science/vesselLiquidMotion';
import { createStudioSample, planStudioProgram } from '../../engine/studioProgram';
import { advanceReaction } from '../../engine/advanceReaction';
import { landoltInventory } from '../../science/landoltClock';
import type { ActiveKineticsState } from '../../store/useAppStore';
import { stepAlcoholBurner, allocateBurnerHeat, burnerIsBurning } from '../../engine/burnerEnergy';
import { createFlameEmission, sampleFlameEmission, FLAME_TEST_COLORS } from '../../engine/flameEmission';
import { ALCOHOL_FLAME, pointInAlcoholFlame } from '../../science/flameGeometry';
import { vesselInterior } from '../../science/vesselDimensions';
import { stepVesselThermal } from '../../engine/thermalState';
import type { BurnerState } from '../../types/chemistry';
import { receivePourAliquot } from '../../handling/pourReceiver';
import type { LiquidAliquot } from '../../handling/aliquot';
import { planMetalAcid } from '../../engine/metalAcidPlan';
import { planSodiumWater } from '../../engine/sodiumWaterPlan';
import { applyProgramWithThermalSinks } from '../../engine/thermalLedger';
import { stepObservation } from '../../engine/gasProbe';
import { measureGasFlux } from '../../engine/gasFlux';
import { gasVisualState, gasVolumeRateMl_s, retainedGasVisuals } from '../gasVisualState';
import { vfxBus } from '../bus';
import { impactRippleStrength } from '../materials/surfaceRipples';
import { VesselSimulationManager } from '../../simulation/core/SimulationEngine';
import { GasCloudRepository } from '../../simulation/effects/GasCloudRepository';
import { getVesselProfile } from '../../pour/physics/profiles';
import { getLessonDefinition } from '../../lesson/catalog';
import { getLessonSpecies } from '../../lesson/catalog/species';
import { createLessonSession, applyLessonAction, advanceLessonSession } from '../../lesson/runtime';
import type { LessonSession } from '../../lesson/types';
import { solidAerosolVisuals } from '../solidAerosolVisuals';
import { computeMolarMass, applyProgramToLedger } from '../../engine/ledger';
import { assessProgramConditions } from '../../science/conditions';
import { sameMolecularFormula } from '../../science/speciesIdentity';
import { getRetainedVolumeSamples } from '../../pour/physics/retained';
import { gasInlet, gasSourceHome, gasVolumeMl } from './gasDelivery';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { identifySpecies } from '../../science/speciesIdentity';
import { AutoStockDynamics } from './AutoStockDynamics';
import { LiquidAppearanceField } from '../../simulation/effects/LiquidAppearanceField';
import { blendLiquidOptics, liquidOptics } from '../../pour/physics/mixing';
import { supernatantColor } from '../../science/supernatantAppearance';
import { multiChromophoreBeerLambertColor } from '../../science/liquidOptics';
import { pourContactRemaining } from '../../science/pourContactActivity';
import { Quaternion, Vector3 } from 'three';
import { autoSolid, autoSolidGravity, AUTO_DONOR_SCALE, solidFlightPosition } from './autoSolid';
import { vesselLocalToWorld, vesselWorldToLocal, vesselBodyTransform } from '../../science/vesselScale';
import { scenePointToSI, METERS_PER_SCENE_UNIT } from '../../science/sceneUnits';
import { receiverBodyMatrix, receiverLipWorld, receiverSurfaceWorld } from './receiverFrame';
import type { StockContactBirth } from '../../physical/stockTypes';
import { dropSchedule } from '../../handling/doseTiming';
import { verticalDropFlight, AUTO_DROPPER_TIP_LOCAL_Y, AUTO_DROPPER_SCALE } from '../../handling/dropFlight';
import { liquidDropAmount } from '../../handling/liquidDosePlan';
import { automaticDonors, type AutoDonor, type AutoLiquidDrop } from './autoDonors';
import { partitionLeadIodide } from '../../engine/leadIodidePhase';
import { stepPrecipitateOxidation } from '../../engine/precipitateOxidation';
import { stepHydrateTransitions, stepSolidSublimation, stepSolventExtraction } from '../../science/phaseTransitions';
import { createGoldenRainSample, goldenRainInventory, GOLDEN_RAIN_PROTOCOL } from '../../science/goldenRainProtocol';
import { routeWaterVaporToWall, finalizeWaterVaporOutflow } from '../../engine/waterVaporRouting';
import { stepFoamInventory } from '../../engine/foamInventory';
import { partitionSodiumChloride } from '../../engine/sodiumChloridePhase';
import { partitionCalcite } from '../../engine/calcitePhase';
import { partitionBarite } from '../../engine/baritePhase';
import { partitionCalciumHydroxide } from '../../engine/calciumHydroxidePhase';
import { partitionSilverHalide } from '../../engine/silverChloridePhase';
import { partitionMagnesiumHydroxide } from '../../engine/magnesiumHydroxidePhase';
import { projectAqueousSolution } from '../../engine/aqueousProjection';
import { stepHydrogenExhaustCombustion, sodiumExternalIgnition } from '../../engine/hydrogenExhaustCombustion';
import { isSodiumWaterReaction, sodiumMetalMass } from '../../science/sodiumWater';

export type AutoPhase = 'prepare' | 'inspect' | 'warm' | 'dissolve' | 'filter' | 'concentrate' | 'crystallize' | 'carry' | 'dose' | 'return' | 'condition' | 'react' | 'cool' | 'settle' | 'observe' | 'complete' | 'error';
export type AutoCamera = 'wide' | 'transfer' | 'close' | 'surface';
type AutoProtocol = 'golden-rain';
function experimentCategory(program: ReactionProgram) {
  const { id, chemistry, visual } = program;
  if (id === 'luminol_chemiluminescence') return 'Phát quang';
  if (chemistry.representation === 'emission') return 'Màu ngọn lửa';
  if (id.startsWith('ion_')) return 'So sánh kết tủa';
  if (chemistry.conditions?.activation === 'ignition') return 'Cháy sáng';
  if (chemistry.species.some(s => s.role === 'product' && s.phase === 's' && ['Cu','Ag','Fe','Pb'].includes(s.formula))) return 'Tạo kim loại';
  if (visual.after.gasesOffgassed.length) return 'Tạo khí / khói';
  if (visual.after.precipitate) return 'Kết tủa';
  if (['hcl_naoh','h2so4_naoh','hno3_koh','ch3cooh_naoh','h3po4_naoh','hcl_caoh2','hno3_naoh','ch3cooh_koh'].includes(id)) return 'Trung hòa';
  if (getLessonDefinition(id)) return 'Bài học';
  return 'Biến đổi khác';
}

const indicatorTitles: Record<string, string> = {
  kmno4_thermal: 'Nhiệt phân thuốc tím',
  fe_s_combination: 'Sắt và sulfur',
  s_oxygen: 'Sulfur cháy trong oxygen',
  phenolphthalein_naoh: 'Phenolphthalein + NaOH',
  methyl_orange_hcl: 'Metyl da cam + HCl',
  bromothymol_blue_base: 'Xanh bromothymol trong môi trường bazơ',
  i2_starch: 'Iốt + hồ tinh bột',
};
export const AUTO_EXPERIMENTS = [...[...ALL_HANDCRAFTED_PROGRAMS, ...flameComparisons, ...ION_GALLERY, ...schoolPrograms].map(program => ({
  id: program.id, program, protocol: undefined as AutoProtocol | undefined,
  title: program.id === 'water_into_h2so4' ? 'An toàn · Vì sao không đổ nước vào H₂SO₄ đặc?' :
    program.id === 'h2so4_dilution' ? 'Pha loãng H₂SO₄ · Theo dõi nhiệt độ' :
    program.id === 'luminol_chemiluminescence' ? 'Luminol · Phát quang hóa học' : program.id === 'fe_cl2_burn' ? 'Đốt dây Fe trong khí Cl₂' : getLessonDefinition(program.id)?.title_vi ?? indicatorTitles[program.id] ?? (program.chemistry.representation === 'emission'
    ? `Phép thử ngọn lửa · ${program.chemistry.species.map(s => s.formula).join(', ')}`
    : program.chemistry.species.filter(s => s.role === 'reactant').map(s => s.formula).join(' + ')),
  category: experimentCategory(program),
})), { id: copperHydration.id, protocol: undefined, program: copperHydration,
  title: 'CuSO₄ khan + H₂O · Bột trắng chuyển xanh', category: 'Ngậm nước' }, { id: 'golden_rain', protocol: 'golden-rain' as const, program: ALL_HANDCRAFTED_PROGRAMS.find(program => program.id === 'pbno32_ki')!,
  title: 'Mưa vàng PbI₂ · đun tan và làm nguội', category: 'Kết tinh' }];
export const AUTO_TIMING = { prepare: 1.6, carry: 2, tilt: 0.55, flow: 2.4, flight: 0.28, upright: 0.55, return: 1.5 } as const;
export const donorHome = (i: number): [number, number, number] => [-3.9 + i % 3 * 0.95, 0.63, 1.2 + Math.floor(i / 3) * 1.15];
const shell = (): VesselState => ({ id: 'auto_receiver', type: 'beaker', name: 'Bình nhận 250 mL', capacity_ml: 250,
  position: [0, 1.04, 0], rotationY: 0, isLocked: false, contents: [], substances: [], mass_g: 0,
  volume_ml: 0, volume: 0, temperature_c: 25, ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false });
const smooth = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
function donorPouringTilt(remaining: number) {
  const profile = getVesselProfile('flask'), samples = getRetainedVolumeSamples(profile);
  const target = profile.capacity_ml * 0.4 * Math.max(0.002, remaining) * 0.85;
  for (let i = 1; i < samples.length; i++) if (samples[i] <= target) {
    const fraction = (samples[i - 1] - target) / Math.max(1e-12, samples[i - 1] - samples[i]);
    return Math.max(0.55, Math.min(2.1, (i - 1 + fraction) / (samples.length - 1) * Math.PI + 0.12));
  }
  return 2.1;
}

/** An isolated virtual experiment. Neither specimens, clocks, lesson sessions
 * nor exhaust receipts are written to the user's workbench or persistence. */
export class AutoExperiment {
  readonly id: string;
  readonly protocol?: AutoProtocol;
  readonly program: ReactionProgram;
  readonly physics = new VesselSimulationManager('auto_receiver', 'medium');
  readonly clouds = new GasCloudRepository();
  readonly stocks = new AutoStockDynamics();
  readonly appearance = new LiquidAppearanceField();
  /** Optical residence/deposition partition; chemistry still owns every gram. */
  aerosolSuspended_g = 0;
  aerosolDeposited_g = 0;
  readonly donors: AutoDonor[];
  readonly trace = new ObservationTrace();
  readonly material?: MaterialObservation;
  get coldLightPower() {
    return this.coldLight && this.phase === 'react' && this.sample.volume_ml > .05
      ? Math.min(1, this.phaseTime * 3) * Math.pow(1 - this.progress, 1.4) : 0;
  }
  readonly steps: string[];
  readonly procedure?: Procedure;
  get assay() { return !this.protocol && (!!this.program.chemistry.ionPair || wetAssays.has(this.id)); }
  sample: VesselState;
  phase: AutoPhase = 'prepare';
  phaseTime = 0;
  elapsed = 0;
  progress = 0;
  donorIndex = 0;
  paused = false;
  speed = 1;
  camera: AutoCamera = 'wide';
  automaticCamera = true;
  error: string | null = null;
  flame = false;
  electricalHeat_J = 0;
  stirringIntensity = 0;
  /** Only the observation of sedimentation is time-compressed. */
  settlingScale = 1;
  get dissolution() { return ['nh4no3_dissolution','naoh_dissolution','cacl2_dissolution'].includes(this.id); }
  get dyeTest() { return dyeRanges[this.id]; }
  get acidDilution() { return this.id === 'h2so4_dilution' || this.id === 'water_into_h2so4'; }
  get oxalateTitration() { return this.id==='kmno4_na2c2o4_titration'; }
  get copperSalt() { return this.id === 'cuo_h2so4_dissolve'; }
  filterCake?: SubstanceContent;
  recovery?: CopperRecovery;
  get filtering() { return this.copperSalt && ['filter','concentrate','crystallize','observe','complete'].includes(this.phase); }
  get filterTime() { return this.phase === 'filter' ? this.phaseTime : this.filterCake ? 14 : 0; }
  get directAluminate() { return this.id === 'alcl3_naoh_excess' || this.id === 'al2so43_naoh_excess'; }
  get canStir() {
    return !this.emission && !this.hasGasSupply && this.program !== copperHydration
      && this.donors.some(d => d.row.phase === 'aq' || d.row.phase === 'l');
  }
  get stirringDrive() {
    if (!this.canStir || this.sample.volume_ml <= 0.2) return 0;
    if (this.filtering) return 0;
    if (this.copperSalt && this.donorIndex >= 2) return this.stirringIntensity;
    if (this.protocol === 'golden-rain' && this.goldenRainStage !== 'dissolve') return 0;
    if (this.oxalateTitration && this.phase==='warm') return this.stirringIntensity;
    if ((this.oxalateTitration || this.acidDilution || this.directAluminate || this.dyeTest || acidBase.has(this.id)) && this.donorIndex >= this.donors.length - 1) {
      const intensity = this.acidDilution ? .3 : this.stirringIntensity;
      if (this.phase === 'carry') return intensity * smooth(this.phaseTime / .9);
      if (['dose', 'return', 'condition', 'react'].includes(this.phase)) return intensity;
    }
    const immersion = this.phase === 'condition' ? smooth((this.phaseTime - 0.5) / 0.9)
      : this.phase === 'react' ? 1 : this.phase === 'observe' ? 1 - smooth(this.phaseTime / 1.4) : 0;
    return this.stirringIntensity * immersion;
  }
  log: string[] = [];
  readonly transferWaste: LiquidAliquot[] = [];
  sourceEnabled = true;
  private baseline: VesselState;
  private lesson?: LessonSession;
  private emission: boolean;
  get coldLight() { return this.id === 'luminol_chemiluminescence'; }
  get flameTest() { return this.emission && !this.coldLight; }
  private heatTarget = 25;
  private emissionPacket?: NonNullable<ReturnType<typeof createFlameEmission>>;
  get flameElement() { return this.donors[0].row.formula.split('Cl')[0]; }
  get flameAppearance() { return FLAME_TEST_COLORS[this.flameElement]; }
  // World coordinates shared with the wire loop, sample dish and burner.
  get loopTip(): [number, number, number] {
    const t = this.phase === 'carry' ? smooth(this.phaseTime / 2)
      : this.phase === 'dose' ? 1 : this.phase === 'condition' ? 1 - smooth(this.phaseTime / 2)
      : this.phase === 'observe' ? smooth(this.phaseTime / 1.5) : this.phase === 'complete' ? 1 : 0;
    const withdrawn = this.phase === 'observe' || this.phase === 'complete';
    return [1.05 * t, .96 + ((withdrawn ? .54 : .16) - .96) * t + .31 * Math.sin(t * Math.PI), .1 * t];
  }
  get flameSignal() {
    return this.flame && this.phase === 'react' && pointInAlcoholFlame(this.loopTip, this.lamp.position)
      ? sampleFlameEmission(this.emissionPacket, this.elapsed * 1000) : 0;
  }
  private goldenRainStage: 'mix' | 'dissolve' | 'cool' | 'settle' = 'mix';
  private reactionTime = 0;
  private lessonWater_g = 0;
  private contactProgress = 0;
  private replayProgress = 0;
  private conditioningStartTemp = 25;
  private kinetics?: ActiveKineticsState;
  private contactKinetics?: ActiveKineticsState;
  private lamp: BurnerState = { id: 'auto_lamp', position: [0, -0.21, 0], isOn: false,
    intensity: 5, fuelLevel_ml: 120, ethanolVolumeFraction: 0.96 };
  private wallThermalHandoff = { includedDryHeat_J: 0, enabled: false };
  private applyThermalStep(dt: number, power: number) {
    const thermal = stepVesselThermal(this.sample, dt, power);
    this.wallThermalHandoff = { includedDryHeat_J: thermal.wallThermalDryCredit_J ?? 0,
      enabled: thermal.wallThermalEligible ?? false };
    this.sample = { ...this.sample, ...thermal };
  }
  // Match the illustrative conversion in the corresponding curriculum lesson.
  get esterConversion() {
    return this.id === 'esterification_ethyl_acetate_sandbox'
      ? getLessonDefinition('ethyl_acetate_synthesis')?.reversible?.targetConversion : undefined;
  }
  private heat(dt: number) {
    this.wallThermalHandoff = { includedDryHeat_J: 0, enabled: false };
    if (this.lesson) return;
    if (this.copperSalt || this.oxalateTitration) {
      // Illustrative electrical input, switched off before the first solid enters.
      const power = this.sourceEnabled && this.phase === 'warm' ? 95 : 0;
      this.electricalHeat_J += power * dt;
      this.applyThermalStep(dt, power);
      return;
    }
    if (this.esterConversion !== undefined) {
      // Effective electrical heating through a thermostated bath. No flame.
      this.flame = false;
      const active = this.sourceEnabled && (this.phase === 'condition' || this.phase === 'react');
      const power = active ? Math.max(0, Math.min(45, (this.heatTarget + 2 - this.sample.temperature_c) * 10)) : 0;
      this.electricalHeat_J += power * dt;
      this.applyThermalStep(dt, power);
      return;
    }
    if (this.protocol === 'golden-rain') {
      const heating = this.sourceEnabled && this.heatTarget > 25 && this.phase === 'condition';
      const power = heating ? GOLDEN_RAIN_PROTOCOL.heaterPower_W : 0;
      this.flame = heating;
      this.electricalHeat_J += power * dt;
      this.applyThermalStep(dt, power);
      return;
    }
    if (this.flameTest) {
      this.lamp = stepAlcoholBurner({ ...this.lamp, position: [0, .59 - ALCOHOL_FLAME.baseY, 0],
        isOn: this.sourceEnabled && !['observe','complete','error'].includes(this.phase) }, dt).burner;
      this.flame = burnerIsBurning(this.lamp);
      return;
    }
    const ignition = this.program.chemistry.conditions?.activation === 'ignition';
    const mouth = vesselLocalToWorld(this.sample, [0, vesselInterior(this.sample.type).topY, 0]);
    this.lamp = { ...this.lamp, position: ignition ? [mouth[0], mouth[1] - 1.1, mouth[2]] : [0, -0.21, 0],
      isOn: this.sourceEnabled && (this.heatTarget > 25 || ignition) && ['condition', 'react'].includes(this.phase) };
    const burn = stepAlcoholBurner(this.lamp, dt); this.lamp = burn.burner;
    this.flame = burnerIsBurning(this.lamp);
    const energy = this.heatTarget > 25 && this.sample.temperature_c <= this.heatTarget + 1
      ? allocateBurnerHeat(this.lamp, burn.capturableHeat_J, [this.sample]).energyByVessel_J.get(this.sample.id) ?? 0 : 0;
    this.applyThermalStep(dt, energy / dt);
  }
  private returnTilt = 0;
  private contactReference?: { formula: string; phase: string; initial: number; consumed: number };
  private contactCadence_s = 0;
  get lessonVisuals() { return this.lesson?.visuals; }
  get renderKinetics(): ActiveKineticsState | undefined {
    const kinetics = this.kinetics ?? this.contactKinetics;
    return kinetics ? { ...kinetics, progress: this.progress, initialVesselBaseline: this.baseline } : undefined;
  }
  get hasGasSupply() { return this.donors.some(d => d.row.phase === 'g'); }
  gasOrdinal(index: number) { return this.donors.slice(0, index).filter(d => d.row.phase === 'g').length; }
  get gasValveOpen() {
    return this.donors[this.donorIndex]?.row.phase === 'g' && this.phase === 'dose'
      && this.phaseTime >= AUTO_TIMING.tilt && this.phaseTime < AUTO_TIMING.tilt + AUTO_TIMING.flow;
  }
  get gasDeliveryRate_ml_s() {
    if (!this.gasValveOpen) return 0;
    const x = Math.max(0, Math.min(1, (this.phaseTime - AUTO_TIMING.tilt) / AUTO_TIMING.flow));
    return gasVolumeMl(this.donors[this.donorIndex].row.moles) * 6 * x * (1 - x) / AUTO_TIMING.flow;
  }

  constructor(id: string, private readonly simulateEffects = true) {
    const entry = AUTO_EXPERIMENTS.find(e => e.id === id);
    if (!entry) throw new Error('Không tìm thấy thí nghiệm.');
    this.id = entry.id;
    this.protocol = entry.protocol;
    this.program = entry.program;
    this.emission = this.program.chemistry.representation === 'emission';
    const definition = getLessonDefinition(id);
    if (definition) {
      this.lesson = createLessonSession(definition, `auto_${id}`, 'auto_receiver');
      const contents = this.lesson.inventory.map(row => {
        const s = getLessonSpecies(row.species);
        return { formula: s.formula, phase: s.phase, moles: row.amount_mol, mass_g: row.amount_mol * s.molarMass };
      });
      this.lessonWater_g = this.lesson.volume_ml > 0 ? 50 : 0;
      if (this.lessonWater_g) contents.push({ formula: 'H2O', phase: 'l', moles: this.lessonWater_g / 18.015, mass_g: this.lessonWater_g });
      this.baseline = { ...shell(), contents, volume_ml: this.lesson.volume_ml,
        mass_g: contents.reduce((sum, c) => sum + c.mass_g, 0), liquidColor: definition.initialColor };
    } else if (this.emission) {
      const contents = this.program.chemistry.species.filter(s => s.role === 'spectator').map(s => ({
        formula: s.formula, phase: s.phase, moles: s.coeff * 1e-5, mass_g: s.coeff * 1e-5 * computeMolarMass(s.formula) }));
      if (this.coldLight) contents.push({formula:'H2O',phase:'l',mass_g:60,moles:60/18.015});
      this.baseline = { ...shell(), contents, mass_g: contents.reduce((sum, c) => sum + c.mass_g, 0), liquidColor: '#ffffff' };
    } else this.baseline = this.protocol === 'golden-rain'
      ? createGoldenRainSample(shell()) : createStudioSample(this.program, shell(), undefined, true);
    this.baseline = { ...this.baseline, isSealed: this.program.chemistry.species.some(s => s.role === 'reactant' && s.phase === 'g') };
    const conditions = this.program.chemistry.conditions;
    if (id !== copperHydration.id && !definition && !this.emission && !this.acidDilution && !this.program.chemistry.representation && conditions?.activation !== 'ignition'
      && !conditions?.light && (conditions?.minTemp_c ?? 25) <= 25) {
      const pivot = this.copperSalt ? this.program.chemistry.species.find(s => s.formula === 'H2SO4')
        : this.program.chemistry.species.find(s => s.role === 'reactant' && s.formula !== 'H2O');
      if (pivot) {
        const moles = (rows: SubstanceContent[]) => rows.filter(c => sameMolecularFormula(c.formula, pivot.formula) && c.phase === pivot.phase).reduce((sum, c) => sum + c.moles, 0);
        const initial = moles(this.baseline.contents), end = applyProgramToLedger(this.program, this.baseline, 1);
        const consumed = initial - moles(end.contents ?? this.baseline.contents);
        if (consumed > 1e-12) this.contactReference = { formula: pivot.formula, phase: pivot.phase, initial, consumed };
      }
    }
    this.heatTarget = definition?.conditions.find(c => c.kind === 'temperature')?.minimum
      ?? this.program.chemistry.conditions?.minTemp_c ?? 25;
    // Even the solvent travels from a finite donor; a new bench starts empty.
    const dosePlan = automaticDonors(this.baseline.contents, this.program, !this.protocol);
    if (dosePlan.addedWater_g > 0) {
      const water = { formula: 'H2O', phase: 'l', mass_g: dosePlan.addedWater_g,
        moles: dosePlan.addedWater_g / 18.015 };
      this.baseline = { ...this.baseline, contents: [...this.baseline.contents, water],
        substances: [...new Set([...this.baseline.substances, 'H2O'])], mass_g: this.baseline.mass_g + dosePlan.addedWater_g,
        volume_ml: this.baseline.volume_ml + dosePlan.addedWater_g, volume: (this.baseline.volume_ml + dosePlan.addedWater_g) / this.baseline.capacity_ml };
    }
    this.donors = dosePlan.donors;
    if (this.acidDilution && (this.donors.length !== 2 || this.donors[0].row.formula !== 'H2O'
      || this.donors[1].doseMode !== 'dropper' || !sameMolecularFormula(this.donors[1].row.formula, 'H2SO4')))
      throw Error('Cần chuẩn bị nước trong bình nhận trước khi nhỏ axit.');
    if ((this.program.chemistry.ionPair || id === 'fecl3_kscn') && this.contactReference) {
      // The stock densities determine the actual mixed volume. Calibrate
      // progress to the equilibrium yield at that volume.
      const volume_ml = this.donors.reduce((sum, d) => sum + d.solutionVolume_ml, 0);
      const ref = this.contactReference;
      const end = applyProgramToLedger(this.program, { ...this.baseline, volume_ml }, 1);
      const residual = end.contents?.find(c => c.formula === ref.formula && c.phase === ref.phase)?.moles ?? 0;
      ref.consumed = ref.initial - residual;
    }
    if (id === 'elephant_toothpaste_3d') this.donors.sort((a,b)=>Number(a.row.formula==='KI')-Number(b.row.formula==='KI'));
    if (id === copperHydration.id) this.donors.reverse();
    const focus = materialFocus.get(id);
    if (focus) this.material = new MaterialObservation(this, focus);
    if (this.canStir && (this.oxalateTitration || this.copperSalt || this.acidDilution || this.directAluminate || this.dyeTest || acidBase.has(id) || this.protocol === 'golden-rain' || id.endsWith('_dissolution'))) this.stirringIntensity = 0.3;
    this.sample = { ...shell(),
      liquidColor: '#f1f5f9', isSealed: this.baseline.isSealed && this.donors.every(d => d.row.phase === 'g'), studioProgramId: this.program.id };
    const transferSteps = this.donors.map((d, index) => {
      const amount = d.row.phase === 's' ? d.row.mass_g : d.row.phase === 'g' ? gasVolumeMl(d.row.moles) : d.solutionVolume_ml;
      const continuation = index > 0 && this.donors[index - 1].row.formula === d.row.formula;
      if (this.acidDilution && index === 1) return 'Khuấy nhẹ và thêm từ từ axit vào nước bằng pipet ảo';
      return `${continuation ? 'Sau khi quan sát, thêm phần còn lại · ' : ''}${d.row.phase === 'g' ? 'Dẫn' : d.row.phase === 's' ? 'Chuyển chất rắn' : d.doseMode === 'burette' ? 'Định lượng bằng buret' : d.doseMode === 'dropper' ? 'Nhỏ bằng pipet' : 'Rót dung dịch'} ${d.row.formula} · ${amount.toPrecision(3)} ${d.row.phase === 's' ? 'g' : 'mL'}`;
    });
    this.steps = this.copperSalt ? ['Chuẩn bị bình và đế gia nhiệt điện', ...transferSteps.slice(0,2),
      'Làm ấm dung dịch rồi tắt đế điện',
      ...this.donors.slice(2).map((d,i) => 'Khuấy và thêm phần CuO thứ ' + (i+1) + ' · ' + (d.row.mass_g*1000).toFixed(2) + ' mg'),
      'Kiểm tra phần bột đen còn dư sau khi khuấy', 'Lọc giữ CuO trên giấy', 'Đối chiếu dịch lọc xanh và phần rắn đen',
      'Cô cách thủy dịch lọc đến bão hòa, không cô cạn', 'Tắt nhiệt và để nguội cho tinh thể ngậm nước phát triển',
      'So sánh lượng tinh thể và lượng muối còn tan']
      : this.flameTest
      ? ['Kiểm tra màu nền với vòng dây nichrome sạch', 'Rút vòng dây khỏi lửa và đưa về đĩa mẫu',
        'Lấy một ít ' + this.donors[0].row.formula + ' trên vòng dây', 'Đưa vòng dây mang mẫu vào vùng lửa',
        'So sánh màu phát xạ với màu nền', 'Tắt đèn và đối chiếu màu đã ghi nhận']
      : this.protocol === 'golden-rain'
      ? ['Chuẩn bị hai dung dịch trong', ...transferSteps,
        'Quan sát kết tủa PbI₂ vàng mịn', 'Gia nhiệt bằng đế điện và khuấy đến khi kết tủa tan hết', 'Tắt đế gia nhiệt điện, chờ dung dịch nguội', 'Theo dõi phiến vàng mọc và lắng', 'Quan sát lớp cặn và dung dịch phía trên']
      : [this.acidDilution ? 'Kiểm tra thứ tự an toàn · Nước vào bình trước, axit thêm sau' : this.program.chemistry.ionPair ? 'So sánh màu hai dung dịch trước khi trộn' : 'Dọn bàn và dàn dụng cụ cần dùng', ...transferSteps,
        this.conditionText, observationTarget(this), 'Đối chiếu sản phẩm và các mốc quan sát'];
    if (!this.copperSalt && !this.flameTest && !this.protocol) {
      this.procedure = new Procedure(this,transferSteps,observationTarget(this));
      this.steps = this.procedure.steps;
    }
    if (this.flameTest) this.log.push(this.steps[0]);
    else this.log.push('Đã dọn bàn tự động: chỉ giữ bình nhận và các chất cần cho lượt này.');
  }
  get stepIndex() {
    if (this.procedure) return this.procedure.index(this);
    if (this.copperSalt) {
      if (this.phase === 'prepare') return 0;
      if (this.phase === 'warm') return 3;
      if (this.phase === 'filter') return 8;
      if (this.phase === 'concentrate') return this.recovery ? 10 : 9;
      if (this.phase === 'crystallize') return 11;
      if (this.filterCake) return 12;
      if (this.phase === 'dissolve' && this.donorIndex === 4) return 7;
      return this.donorIndex + (this.donorIndex >= 2 ? 2 : 1);
    }
    if (this.flameTest) return this.phase === 'prepare' ? 0 : this.phase === 'carry' ? 1 : this.phase === 'dose' ? 2
      : this.phase === 'condition' ? 3 : this.phase === 'react' ? 4 : 5;
    if (this.protocol === 'golden-rain') {
      if (this.phase === 'prepare') return 0;
      if (['carry', 'dose', 'return'].includes(this.phase)) return Math.min(this.steps.length - 1, this.donorIndex + 1);
      if (this.phase === 'react') return this.donors.length + 1;
      if (this.goldenRainStage === 'dissolve') return this.donors.length + 2;
      if (this.phase === 'cool' || this.goldenRainStage === 'cool') return this.donors.length + 3;
      if (this.phase === 'settle' || this.goldenRainStage === 'settle') return this.donors.length + 4;
      return this.steps.length - 1;
    }
    return this.phase === 'prepare' ? 0 : ['carry', 'dose', 'return'].includes(this.phase) ? this.donorIndex + 1
      : this.phase === 'condition' ? this.donors.length + 1 : this.phase === 'react' ? this.donors.length + 2 : this.steps.length - 1;
  }
  get caption() {
    if (this.procedure && !this.error) {
      if (this.phase === 'prepare') return this.procedure.steps[0];
      const bench=this.procedure.bench;
      if(bench && this.phase==='observe' && this.phaseTime>=2)
        return this.steps[this.stepIndex]+' · '+bench.detail(this);
      if(bench && ['react','condition'].includes(this.phase) && !this.trace.live(this))
        return this.steps[this.stepIndex]+' · '+bench.detail(this);
      if (this.phase === 'inspect') return 'Dừng thêm thuốc thử · ' + ((this.sample.precipitateAmount_g??0)*1000).toPrecision(3) + ' mg pha rắn sau bốn giọt. ' + this.procedure.focus.contact;
      if (this.phase === 'observe' && this.phaseTime < 3) return this.procedure.focus.finish;
    }
    if (this.copperSalt && !this.error) {
      if (this.recovery) return this.phase === 'concentrate'
        ? 'Cô cách thủy ×40 · ' + this.sample.temperature_c.toFixed(1) + ' °C · Đã bay hơi ' + this.recovery.evaporated.toFixed(2) + ' g nước · ' + (this.recovery.saturation*100).toFixed(1) + '% bão hòa'
        : (this.phase === 'crystallize' ? 'Để nguội · ' + this.sample.temperature_c.toFixed(1) + ' °C · ' : '') + this.recovery.summary;
      if (this.phase === 'warm') return 'Làm ấm dung dịch · ' + this.sample.temperature_c.toFixed(1) + ' °C · Mốc mô phỏng 45 °C';
      if (this.phase === 'dissolve') return 'Khuấy và kiểm tra bột đen · ' + this.material!.inputText;
      if (this.filtering) return this.filterCake
        ? 'Dịch lọc chứa CuSO₄ · Giấy giữ ' + (this.filterCake.mass_g*1000).toFixed(2) + ' mg CuO dư'
        : 'Lọc hỗn hợp · Giấy giữ bột CuO đen, dung dịch xanh đi qua phễu.';
    }
    if (this.flameTest) return this.error ?? (this.flameSignal > 0 || this.phase === 'observe' || this.phase === 'complete'
      ? this.program.explain.observation_vi : this.steps[this.stepIndex]);
    if (this.id === 'fe_cl2_burn' && this.phase === 'condition')
      return 'Dây Fe đã ở trong buồng Cl₂ kín. Chuẩn bị mồi nhiệt ảo.';
    if (this.id === 'fe_cl2_burn' && this.phase === 'prepare') return 'Buồng phản ứng ảo · Clo là khí độc. Chỉ quan sát trong mô phỏng.';
    if (this.id === 'fe_cl2_burn' && this.phase === 'observe') return this.program.explain.observation_vi;
    if (this.program === copperHydration && ['condition', 'observe'].includes(this.phase)) return this.program.explain.observation_vi;
    const d = this.donors[this.donorIndex];
    const amount = d?.row.phase === 's' ? d.row.mass_g : d?.row.phase === 'g' ? gasVolumeMl(d.row.moles) : d?.solutionVolume_ml ?? 0;
    const received = amount * (d?.fraction ?? 0);
    const quantity = `${received.toPrecision(3)} / ${amount.toPrecision(3)} ${d?.row.phase === 's' ? 'g' : 'mL'} đã vào bình.`;
    const live = this.trace.live(this);
    const observation = live ? ' ' + live : '';
    if (d?.metering && !this.error) {
      if (this.phase === 'warm') return 'Làm ấm mẫu oxalat đã axit hóa · '+this.sample.temperature_c.toFixed(1)+' °C · Chưa mở buret';
      if (this.phase === 'carry' && this.oxalateTitration) return 'Ngừng gia nhiệt · Kiểm tra màu mẫu trước khi thêm KMnO₄';
      if (this.phase === 'carry') return 'Buret đã tráng bằng ' + d.row.formula + ' · Đọc vạch đầu và pH mẫu khi khuấy.';
      if (this.phase === 'dose') return (this.phaseTime < 7 ? 'Mở khóa buret' : 'Giảm tốc, thêm từng giọt') + ' · ' + received.toFixed(3) + ' mL ' + d.row.formula + ' trong bình.' + observation;
      if (this.phase === 'return') return 'Khóa buret · Đọc thể tích cuối ' + received.toFixed(3) + ' mL.' + observation;
    }
    return this.error ?? (this.phase === 'prepare' ? live || 'Dọn bàn tự động, đặt bình nhận rỗng và sắp các chất cần dùng lên khay.'
      : this.phase === 'carry' ? d?.row.phase === 'g' ? `Lắp ống dẫn ${d.row.formula}, nối đầu cấp khí vào bình phản ứng.` : d?.row.phase === 's' ? `Dùng thìa xúc chất rắn ${d.row.formula} đưa đến miệng bình nhận.` : d?.doseMode === 'dropper' ? `Đưa pipet chứa ${d.row.formula} đến phía trên mặt dung dịch.` : `Nhấc ${d?.row.formula} đến miệng bình nhận.`
      : this.phase === 'dose' ? d?.row.phase === 'g'
        ? `${this.phaseTime < AUTO_TIMING.tilt ? 'Kiểm tra đường ống kín trước khi mở van cấp' : this.gasValveOpen ? 'Dẫn khí qua ống' : 'Đóng van, chờ khí còn trong ống'} ${d.row.formula} · ${quantity}${observation}`
        : d?.doseMode === 'dropper' ? `Nhỏ từng giọt ${d.row.formula} bằng pipet · ${quantity}${observation}`
        : this.phaseTime < AUTO_TIMING.tilt ? (d?.row.phase === 's' ? `Nghiêng nhẹ thìa xúc ${d.row.formula} ngay trên miệng bình.` : `Nghiêng dụng cụ ${d?.row.formula}, căn miệng vào bình nhận.`)
        : `${d?.row.phase === 's' ? 'Thêm chất rắn' : 'Rót dung dịch'} ${d?.row.formula} · ${quantity}${observation}`
      : this.phase === 'return' ? d?.row.phase === 'g' ? `Đóng van cấp khí ${d.row.formula} · ${quantity} Giữ ống dẫn và chờ dòng trong ống ngừng.`
        : d?.row.phase === 's' ? `Đã chuyển ${amount.toPrecision(3)} g ${d.row.formula} vào bình; đặt dụng cụ về khay.` : 'Dựng thẳng, ngừng dòng và đặt dụng cụ về khay.' + observation
      : this.phase === 'condition' ? this.protocol === 'golden-rain' && this.goldenRainStage === 'dissolve'
        ? `Gia nhiệt bằng đế điện đến ${GOLDEN_RAIN_PROTOCOL.heatTarget_c} °C và chờ phần PbI₂ rắn tan hết. ${this.sample.temperature_c.toFixed(1)} °C · ${goldenRainInventory(this.sample).solid_g.toPrecision(3)} g còn rắn.`
        : this.conditionText + observation
      : this.phase === 'react' ? live || this.program.explain.observation_vi
      : this.phase === 'cool' ? `Tắt đế gia nhiệt điện, để dung dịch nguội tự nhiên. ${this.sample.temperature_c.toFixed(1)} °C; mầm và phiến PbI₂ sẽ phát triển theo độ tan.`
      : this.phase === 'settle' && !this.protocol
        ? `Để yên · Minh họa lắng ×${this.settlingScale}. ${Math.round(this.settledFraction * 100)}% khối lượng kết tủa đã lắng xuống đáy. Hạt mịn có thể còn phân tán.`
      : this.phase === 'settle' ? `Để yên, không khuấy. Theo dõi các phiến vàng lắng và phần dung dịch phía trên trong suốt dần. ${Math.round(this.settledFraction * 100)}% lượng rắn đã tới lớp cặn.`
      : this.phase === 'observe' ? this.finalObservation
      : 'Đã hoàn tất trình tự. Có thể xem lại hoặc chọn thí nghiệm tiếp theo.');
  }
  get finalObservation() {
    if (this.protocol === 'golden-rain') return 'Khi dung dịch nguội, PbI₂ kết tinh thành những phiến vàng rồi lắng dần xuống đáy.';
    if (this.sample.volume_ml > .05 && this.physics.sedimentBed.amount_g > 1e-6 && this.settledFraction > .01)
      return `Khoảng ${Math.round(this.settledFraction * 100)}% kết tủa đã lắng. So sánh lớp cặn ở đáy với phần dung dịch phía trên.`;
    return this.trace.live(this) || this.program.explain.observation_vi;
  }
  get reactionReadout() {
    if (this.recovery) return { label: 'CuSO₄·5H₂O', value: this.recovery.crystalMg.toFixed(1) + ' mg' };
    if (this.material) return { label: this.material.outputLabel, value: this.material.current.formed.toPrecision(3) + ' mmol' };
    if (this.coldLight) return { label: 'Ánh sáng minh họa', value: Math.round(this.coldLightPower * 100) + '%' };
    if (this.dissolution) return { label: 'Đã tan', value: (this.trace.dissolved_g * 1000).toFixed(2) + ' mg' };
    if (this.dyeTest) return { label: 'pH ước tính', value: this.sample.phModel ? this.sample.ph.toFixed(2) : '—' };
    if (this.flameTest) return { label: 'Phát xạ', value: this.flameSignal > 0 ? this.flameAppearance.observation : '—' };
    if (acidBase.has(this.id)) return { label: 'pH ở 25 °C', value: this.trace.phCurve.at(-1)?.ph.toFixed(2) ?? '—' };
    if (this.program.chemistry.ionPair) return { label: 'Kết tủa', value: ((this.sample.precipitateAmount_g ?? 0) * 1000).toPrecision(3) + ' mg' };
    if (this.program.id === 'iodine_clock') {
      const t = landoltInventory(this.sample.contents, this.sample.volume_ml);
      return { label: 'I₂ quy đổi', value: `${((t?.iodine ?? 0) * 1000).toPrecision(3)} mmol` };
    }
    // Reversible phase changes do not have a monotone conversion percentage.
    return this.protocol === 'golden-rain' ? { label: 'PbI₂ kết tinh', value: `${goldenRainInventory(this.sample).plates_g.toPrecision(3)} g phiến` }
      : this.program.id === 'cuso4_nh3'
      ? { label: 'Kết tủa', value: `${(this.sample.precipitateAmount_g ?? 0).toPrecision(3)} g` }
      : { label: 'Phản ứng', value: `${(this.progress * 100).toFixed(1)}%` };
  }
  get conditionText() {
    if (this.oxalateTitration) return 'Theo dõi màu tím còn lại và bọt khí CO₂. Bài cấp lượng hữu hạn, không ép xuất hiện màu hồng bền.';
    if (this.dissolution) return 'So sánh nhiệt độ khi khuấy với nhiệt độ trước lúc thêm chất rắn.';
    if (this.dyeTest) return 'So sánh màu chỉ thị trước và sau từng giọt thuốc thử. Màu trung gian có thể bị bỏ qua nếu pH thay đổi nhanh.';
    if (acidBase.has(this.id)) return 'Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7.';
    if (this.flameTest) return 'Đối chiếu với vòng dây sạch. Màu chỉ minh họa, không dùng để đo bước sóng.';
    if (this.acidDilution) return 'Duy trì khuấy nhẹ, theo dõi nhiệt độ trung bình của dung dịch.';
    const definition = getLessonDefinition(this.program.id);
    if (this.esterConversion !== undefined) return 'Gia nhiệt gián tiếp bằng bể điều nhiệt ảo. Theo dõi nhiệt độ mẫu trước khi tính chuyển hóa.';
    return [this.heatTarget > 25 ? `Gia nhiệt ảo đến ${this.heatTarget} °C.` : 'Mẫu ở nhiệt độ thường.',
      this.program.chemistry.conditions?.catalyst ? `Xác nhận xúc tác ${this.program.chemistry.conditions.catalyst}.` : '',
      this.program.chemistry.conditions?.activationNote_vi ?? '',
      this.coldLight ? 'Quan sát ánh sáng xanh trong dung dịch.' :
        this.program.chemistry.conditions?.activation === 'ignition' || this.flameTest ? 'Đưa nguồn mồi vào mẫu.' : '',
      ...(definition?.conditions.filter(c => c.kind !== 'mixed').map(c => c.label_vi) ?? [])].filter(Boolean).join(' ');
  }
  private enter(phase: AutoPhase) {
    if (phase === 'return') this.returnTilt = this.donorPose.tilt;
    if (phase === 'observe' && this.phase !== 'settle' && !this.protocol && this.simulateEffects && this.sample.volume_ml > 0.05) {
      const grains = [...this.physics.precipitationSystems.values()].flatMap(s => s.particles)
        .filter(p => !p.buoyant && !p.settled && p.sedimentationSpeed > 0);
      if (grains.length && this.settledFraction < 0.9) {
        // Use a representative fall time over one liquid depth. Keep the
        // measured speed ratios and the existing wall/bed contact solver.
        const speeds = grains.map(p => p.sedimentationSpeed).sort((a,b) => a-b);
        const depth = vesselLiquidSurfaceY(this.sample) - getVesselProfile('beaker', this.sample.capacity_ml).baseY;
        this.settlingScale = Math.min(86400, Math.max(1, Math.round(depth / (10 * speeds[Math.floor(speeds.length / 2)]))));
        phase = 'settle';
      }
    }
    this.phase = phase; this.phaseTime = 0;
    if (['error', 'observe', 'complete'].includes(phase)) this.flame = false;
    if (phase === 'dose') {
      const donor = this.donors[this.donorIndex];
      donor.doseStartedAt = this.elapsed;
      if (donor.doseMode !== 'pour') {
        donor.liquidDrops = [];
        donor.dropStartedAt = this.elapsed;
        donor.dropFlight = verticalDropFlight(this.donorLip, receiverSurfaceWorld(this.sample)[1]);
        donor.dropFallHeight = donor.dropFlight.start[1] - donor.dropFlight.target[1];
        donor.dropSchedule = dropSchedule(donor.solutionVolume_ml, donor.dropFallHeight, donor.dropFlight.gravity);
        if (donor.metering) {
          donor.dropSchedule.count = donor.metering.length;
          donor.dropSchedule.lastImpact = donor.metering.at(-1)!.at + donor.dropFlight.flightTime;
        }
      }
      // A gas donor uses a connected inlet after the open liquid transfers.
      if (this.donors[this.donorIndex].row.phase === 'g') this.sample.isSealed = true;
    }
    if (phase === 'condition') this.conditioningStartTemp = this.sample.temperature_c;
    if (this.automaticCamera && this.phase==='inspect') this.camera='close';
    else if (this.automaticCamera && this.copperSalt && ['warm','dissolve','filter'].includes(phase)) this.camera = 'close';
    else if (this.automaticCamera && phase === 'return' && this.trace.live(this)) this.camera = 'close';
    else if (this.automaticCamera && this.id === 'fe_cl2_burn' && ['condition', 'react', 'observe'].includes(phase)) this.camera = 'close';
    else if (this.automaticCamera && ((this.program === copperHydration && this.donorIndex >= 1) || phase === 'cool')) this.camera = 'close';
    else if (this.automaticCamera && phase !== 'complete') this.camera = phase === 'carry' || phase === 'dose' ? this.donors[this.donorIndex]?.row.phase === 'g' ? 'wide' : 'transfer'
      : phase === 'react' || (['return', 'condition'].includes(phase) && this.contactProgress > 0) ? 'close' : phase === 'settle' || (phase === 'observe' && this.physics.sedimentBed.amount_g > 0) ? 'close' : phase === 'observe' ? 'surface' : 'wide';
    this.log = [...this.log.slice(-11), this.caption];
  }
  /** Fixed 60 Hz director: render FPS changes neither dose nor sequence. */
  private accumulator = 0;
  tick(delta: number, stopForFrame?: () => boolean) {
    if (this.paused || this.phase === 'error' || !Number.isFinite(delta) || delta <= 0
      || !Number.isFinite(this.speed) || this.speed <= 0) return;
    const speed = Math.min(8, this.speed);
    this.accumulator += acceptedFrameSeconds(delta, speed) * speed;
    // On a slow GPU a single frame can span a whole short-lived effect.
    // Keep the unused time for the next draw, with the same 2 s work limit.
    let budget = MAX_SIMULATED_FRAME_SECONDS * 60;
    while (this.accumulator >= 1 / 60 - 1e-12 && budget-- > 0) {
      this.accumulator = Math.max(0, this.accumulator - 1 / 60);
      try { this.step(1 / 60); } catch (e) {
        this.error = e instanceof Error ? e.message : 'Không thể tiếp tục mô phỏng.'; this.enter('error'); break;
      }
      if (stopForFrame?.()) break;
    }
  }
  private stepFlameTest() {
    const donor = this.donors[0];
    if (!this.flame && !['observe', 'complete'].includes(this.phase))
      throw Error('Nguồn đốt đã tắt, cần bắt đầu lại phép thử.');
    if (this.phase === 'prepare' && this.phaseTime >= 3) this.enter('carry');
    else if (this.phase === 'carry' && this.phaseTime >= 2) this.enter('dose');
    else if (this.phase === 'dose') {
      if (donor.remaining && this.phaseTime >= .3) {
        this.sample = { ...this.sample, contents: donor.components.map(c => ({ ...c })), mass_g: donor.remaining,
          substances: [donor.row.formula] };
        donor.remaining = 0;
        donor.fraction = 1;
      }
      if (this.phaseTime >= 1) this.enter('condition');
    } else if (this.phase === 'condition' && this.phaseTime >= 2) {
      if (!this.sample.mass_g || !pointInAlcoholFlame(this.loopTip, this.lamp.position)) throw Error('Mẫu chưa tiếp xúc ngọn lửa.');
      this.emissionPacket = createFlameEmission(this.flameElement, this.elapsed * 1000, 6) ?? undefined;
      if (!this.emissionPacket) throw Error('Chưa có dữ liệu màu của mẫu.');
      this.enter('react');
    } else if (this.phase === 'react') {
      if (!pointInAlcoholFlame(this.loopTip, this.lamp.position)) throw Error('Mẫu đã ra ngoài vùng lửa.');
      this.progress = Math.min(1, this.phaseTime / this.emissionPacket!.duration_s);
      if (this.progress === 1) this.enter('observe');
    } else if (this.phase === 'observe' && this.phaseTime >= 5) this.enter('complete');
  }
  private step(dt: number) {
    this.elapsed += dt; this.phaseTime += dt;
    if (this.filterCake) {
      if (this.phase === 'concentrate' && this.phaseTime >= 4 && !this.recovery)
        this.recovery = new CopperRecovery(this.sample);
      const r = this.recovery;
      if (r && (this.phase === 'concentrate' || this.phase === 'crystallize')) {
        const previousHeat = r.heat_J;
        this.sample = r.advance(this.sample, dt, this.phase === 'crystallize', this.sourceEnabled);
        this.electricalHeat_J += r.heat_J - previousHeat;
        if (this.phase === 'concentrate' && r.concentrated) this.enter('crystallize');
        else if (this.phase === 'crystallize' && this.sample.temperature_c <= 25) this.enter('observe');
        else if (this.phaseTime > 90) throw Error('Không đủ nhiệt để cô dịch lọc.');
      } else if (this.phase === 'observe' && this.phaseTime >= 8) this.enter('complete');
      this.trace.update(this);
      return;
    }
    const previous = this.sample;
    this.heat(dt);
    if (this.flameTest) {
      this.stepFlameTest();
      this.trace.update(this);
      return;
    }
    const liquidMotion = advanceVesselLiquidMotion(this.sample, dt, this.stirringDrive);
    if (liquidMotion !== this.sample.liquidMotion) this.sample = { ...this.sample, liquidMotion };
    const previousProgress = this.progress;
    let gasArrival: { formula: string; moles: number } | undefined;
    if (this.sample.recentPourContact) this.sample = { ...this.sample, recentPourContact: {
      ...this.sample.recentPourContact, remaining_s: Math.max(0, (this.sample.recentPourContact.remaining_s ?? 0) - dt),
    } };
    if (this.program === copperHydration) {
      const patch = stepHydrateTransitions(this.sample, dt);
      if (patch) this.sample = { ...this.sample, ...patch };
      const product = this.sample.contents.find(c => c.formula === 'CuSO4·5H2O');
      this.progress = Math.min(1, (product?.moles ?? 0) / this.donors[0].row.moles);
    }
    if (this.phase === 'prepare' && this.phaseTime >= AUTO_TIMING.prepare) this.enter(this.donors.length ? 'carry' : 'condition');
    else if (this.phase === 'carry' && this.phaseTime >= AUTO_TIMING.carry) this.enter('dose');
    else if (this.phase === 'dose') {
      const donor = this.donors[this.donorIndex];
      const solidContact = donor.solid ? this.advanceSolidDose(donor) : undefined;
      const liquidArrivals = donor.doseMode !== 'pour' ? this.advanceLiquidDrops(donor) : undefined;
      const fraction = this.transferFraction;
      const portion = fraction - donor.fraction;
      const receiverBeforeDose = this.sample;
      if (donor.row.phase === 'g' && portion > 0) gasArrival = { formula: identifySpecies(donor.row.formula).formula, moles: donor.row.moles * portion };
      const contents = this.sample.contents.map(c => ({ ...c }));
      if (donor.row.phase !== 'aq' && donor.row.phase !== 'l') {
        let row = contents.find(c => c.formula === donor.row.formula && c.phase === donor.row.phase);
        if (!row) { row = { ...donor.row, moles: 0, mass_g: 0 }; contents.push(row); }
        row.moles += donor.row.moles * portion; row.mass_g += donor.row.mass_g * portion;
      }
      donor.fraction = fraction;
      // The last packet owns the exact remainder, including carrier water.
      const releasedMass = donor.dropSchedule && donor.liquidDrops?.length === donor.dropSchedule.count
        ? donor.totalMass_g : donor.liquidDrops?.reduce((sum, drop) => sum + drop.mass_g, 0);
      donor.remaining = Math.max(0, donor.totalMass_g - (donor.solid
        ? donor.totalMass_g * donor.solid.released / donor.solid.pieces.length
        : releasedMass ?? donor.totalMass_g * fraction));
      // Thermal/chemical steps and accepted liquid packets own liquid volume.
      // Recasting resident grams as millilitres here changes dense/light stocks
      // even between arrivals, and solid/gas additions cannot repair that loss.
      this.sample = { ...this.sample, contents, substances: contents.map(c => c.formula),
        mass_g: contents.reduce((sum, c) => sum + c.mass_g, 0),
        liquidColor: this.sample.liquidColor };
      if (portion > 0 && ['aq', 'l'].includes(donor.row.phase ?? '')) {
        if (liquidArrivals) {
          for (const drop of liquidArrivals) {
            const arrival = receivePourAliquot(this.sample, { volume_ml: drop.volume_ml, mass_g: drop.mass_g,
              temperature_c: 25, color: drop.color, substances: [...new Set(drop.contents.map(component => component.formula))],
              contents: drop.contents });
            this.sample = arrival.vessel;
            if (arrival.spill.mass_g > 1e-10) this.transferWaste.push(arrival.spill);
            if (arrival.failureReason || arrival.spill.mass_g > 1e-10)
              throw new Error(arrival.failureReason ?? 'Bình nhận tràn hoặc không nhận được giọt; phần tràn đã được giữ trong kiểm kê tự động.');
            this.sample.recentPourContact = { point: [...drop.targetLocal], remaining_s: 0.25,
              expiresAt_ms: 0, color: drop.color };
            if (this.simulateEffects && arrival.contacted_ml > 0) vfxBus.emit('surface:ripple', {
              vesselId: this.sample.id, scope: this.physics.boilingSystem, localPoint: drop.targetLocal,
              intensity: impactRippleStrength(arrival.contacted_ml),
            });
          }
        } else {
          const aliquotContents = donor.components.map(component => ({ ...component,
            mass_g: component.mass_g * portion, moles: component.moles * portion })).filter(component => component.mass_g > 1e-14);
          const mass_g = aliquotContents.reduce((sum, component) => sum + component.mass_g, 0);
          const volume_ml = donor.solutionVolume_ml * portion;
          const arrival = receivePourAliquot(receiverBeforeDose, { volume_ml, mass_g,
            temperature_c: 25, color: donor.color, substances: [...new Set(aliquotContents.map(component => component.formula))],
            contents: aliquotContents });
          this.sample = arrival.vessel;
          if (arrival.spill.mass_g > 1e-10) this.transferWaste.push(arrival.spill);
          if (arrival.failureReason || arrival.spill.mass_g > 1e-10)
            throw new Error(arrival.failureReason ?? 'Bình nhận tràn hoặc không nhận được mẫu; đã giữ lượng tràn trong kiểm kê tự động.');
        }
      }
      if (portion > 0) {
        const lip = this.donorLip, inlet = donor.row.phase === 'g' ? gasInlet(this, this.gasOrdinal(this.donorIndex)) : undefined;
        if (!liquidArrivals?.length) {
          const worldContact = inlet ?? [lip[0] + 0.12, receiverSurfaceWorld(this.sample)[1], lip[2]];
          this.sample.recentPourContact = { point: solidContact ?? vesselWorldToLocal(this.sample, worldContact),
            remaining_s: 0.25, expiresAt_ms: 0, color: donor.color };
        }
      }
      if (donor.solid && this.simulateEffects) this.stocks.acceptContacts(this.sample);
      // Indicator speciation is already projected from actual arrivals.
      // Never play a second, timed color reaction after the last drop.
      if (this.dyeTest && this.donorIndex === this.donors.length - 1 && portion > 0)
        this.progress = this.contactProgress = fraction;
      if (this.acidDilution && this.donorIndex === 1 && portion > 0) {
        if (this.stirringDrive <= 0 || !receiverBeforeDose.contents.some(c => c.formula === 'H2O' && c.phase === 'l' && c.moles > 0))
          throw Error('Cần có nước và khuấy nhẹ trước khi thêm axit.');
        // Instant hydration of this delivered packet only. Do not replay the
        // heat of earlier packets when the next drop reaches the water.
        const patch = applyProgramToLedger(this.program, this.sample, 1, { dilutionStock: donor.components });
        if (!patch.contents || patch.contents.some(c => c.phase === 'l' && sameMolecularFormula(c.formula, 'H2SO4') && c.moles > 1e-10))
          throw Error('Không xác nhận được nồng độ axit trong pipet.');
        this.sample = { ...this.sample, ...patch };
        this.progress = this.contactProgress = fraction;
      }
      if (portion > 0) this.trace.beforeContact(this);
      this.advanceContact(dt);
      if (fraction >= 1) this.enter('return');
    } else if (this.phase === 'return' && this.phaseTime >= AUTO_TIMING.upright + AUTO_TIMING.return) {
      if (this.assay && this.donorIndex === this.donors.length-2 && this.donors[this.donorIndex].doseMode==='dropper') {
        this.enter('inspect');
      } else if (this.copperSalt && this.donorIndex >= 2) this.enter('dissolve');
      else {
        this.donorIndex++;
        this.enter((this.copperSalt && this.donorIndex === 2) || (this.oxalateTitration && this.donorIndex===this.donors.length-1) ? 'warm' : this.donorIndex < this.donors.length ? 'carry' : 'condition');
      }
    } else if (this.phase === 'inspect') {
      this.advanceContact(dt);
      if (this.phaseTime >= 3) {
        if (this.trace.drops.length!==4 || this.trace.drops.some(d=>d.solid_g===undefined))
          throw Error('Chưa ghi nhận đủ bốn giọt vào bình.');
        this.donorIndex++;
        this.enter('carry');
      }
    } else if (this.phase === 'warm') {
      if (this.sample.temperature_c >= (this.oxalateTitration ? 60 : 45)) this.enter('carry');
      else if (this.phaseTime > 120) throw Error('Mẫu chưa đạt nhiệt độ làm ấm.');
    } else if (this.phase === 'dissolve') {
      this.advanceContact(dt);
      const last = this.donorIndex === this.donors.length - 1;
      const residue = this.sample.contents.find(c => c.formula === 'CuO' && c.phase === 's');
      if (this.phaseTime >= 2 && (last ? this.contactProgress >= .9999 : (residue?.mass_g ?? 0) < 1e-5)) {
        this.donorIndex++;
        if (last && !(residue && residue.mass_g > 0)) throw Error('Không có CuO dư để lọc.');
        this.enter(last ? 'filter' : 'carry');
      } else if (this.phaseTime > 60) throw Error('Chưa đạt điều kiện cho phần CuO tiếp theo.');
    } else if (this.phase === 'filter' && this.phaseTime >= 14) {
      // Ideal gravity separation. Keep entrained liquid and paper losses out
      // of the model and account separately for the dry retained solid.
      const cake = this.sample.contents.find(c => c.formula === 'CuO' && c.phase === 's')!;
      this.filterCake = { ...cake };
      const contents = this.sample.contents.filter(c => c !== cake);
      this.sample = { ...this.sample, contents, mass_g: this.sample.mass_g - cake.mass_g,
        substances: [...new Set(contents.map(c=>c.formula))], name: 'Dịch lọc CuSO₄' };
      this.enter('concentrate');
    } else if (this.phase === 'condition') {
      if (this.protocol !== 'golden-rain') this.flame = this.lesson ? this.heatTarget > 25 || this.emission : burnerIsBurning(this.lamp);
      if (this.phaseTime > 180 && this.protocol !== 'golden-rain') throw new Error('Nguồn nhiệt không đưa mẫu đến điều kiện cần thiết.');
      if (this.protocol === 'golden-rain') {
        const state = goldenRainInventory(this.sample);
        if (this.goldenRainStage === 'mix' && this.phaseTime >= 4 && state.solid_g > 1e-9) {
          const plan = planStudioProgram(this.program, this.sample, 'vi');
          if (!plan.kinetics) throw new Error(plan.unmet.join(' '));
          this.baseline = structuredClone(this.sample);
          this.kinetics = plan.kinetics; this.replayProgress = 0; this.enter('react');
        } else if (this.goldenRainStage === 'dissolve' && this.sample.temperature_c >= GOLDEN_RAIN_PROTOCOL.heatTarget_c && state.clear) {
          this.heatTarget = 25; this.flame = false; this.goldenRainStage = 'cool'; this.enter('cool');
        }
      } else if (this.program === copperHydration) {
        if (this.phaseTime >= 1) this.enter('react');
      } else if (this.phaseTime >= 4 && (this.lesson || this.heatTarget <= 25 || this.sample.temperature_c >= this.heatTarget)) {
        if (!this.lesson && (this.program.chemistry.conditions?.activation === 'ignition' || this.flameTest)) {
          const mouth = vesselLocalToWorld(this.sample, [0, vesselInterior(this.sample.type).topY, 0]);
          if (!burnerIsBurning(this.lamp) || !pointInAlcoholFlame(mouth, this.lamp.position)) return;
        }
        this.sample = { ...this.sample,
          ignitedProgramId: this.program.chemistry.conditions?.activation === 'ignition' ? this.program.id : undefined,
          studioProgramId: this.program.id };
        this.baseline = structuredClone(this.sample);
        const definition = getLessonDefinition(this.program.id);
        if (definition && this.lesson) {
          for (const c of definition.conditions) {
            if (c.kind === 'temperature') {
              this.lesson.environment.temperature_c = c.minimum ?? 25;
              applyLessonAction(this.lesson, definition, { type: 'temperature', value: c.minimum ?? 25 });
            } else if (c.kind === 'catalyst' || c.kind === 'enzyme') applyLessonAction(this.lesson, definition, { type: c.kind, id: c.value ?? '', active: true });
            else if (c.kind === 'acidic' || c.kind === 'alkaline') applyLessonAction(this.lesson, definition, { type: 'pH', value: c.kind === 'acidic' ? c.maximum ?? 2 : c.minimum ?? 12 });
            else if (c.kind === 'pressure') applyLessonAction(this.lesson, definition, { type: 'pressure', value: c.minimum ?? 1 });
            else if (c.kind === 'industrial' || c.kind === 'oxygen' || c.kind === 'ignition') applyLessonAction(this.lesson, definition, { type: c.kind, active: true });
          }
          applyLessonAction(this.lesson, definition, { type: 'mix' });
          applyLessonAction(this.lesson, definition, { type: 'stir', active: this.stirringDrive > 0 });
        }
        if (!this.lesson && !this.emission && this.contactProgress < 0.9999) {
          const plan = planStudioProgram(this.program, this.sample, 'vi');
          if (!plan.kinetics) throw new Error(plan.unmet.join(' '));
          this.kinetics = plan.kinetics;
          this.kinetics.inductionElapsed_s = this.contactKinetics?.inductionElapsed_s;
        }
        this.enter(this.contactProgress >= 0.9999 ? 'observe' : 'react');
      }
    } else if (this.phase === 'react') {
      this.reactionTime += dt;
      const definition = getLessonDefinition(this.program.id);
      if (this.program === copperHydration) {
        if (this.progress >= 0.99 || this.phaseTime >= 15) this.enter('observe');
      } else if (definition && this.lesson) {
        if (this.lesson.environment.stirring !== (this.stirringDrive > 0))
          applyLessonAction(this.lesson, definition, { type: 'stir', active: this.stirringDrive > 0 });
        advanceLessonSession(definition, this.lesson, dt);
        this.progress = this.lesson.physicalProgress;
        const v = this.lesson.visuals;
        const contents: SubstanceContent[] = this.lesson.inventory.filter(r => r.amount_mol > 1e-12).map(r => {
          const s = getLessonSpecies(r.species);
          return { formula: s.formula, phase: s.phase, moles: r.amount_mol, mass_g: r.amount_mol * s.molarMass,
            ...(s.phase === 's' && r.produced_mol > 0 ? { solidOrigin: 'precipitate' as const } : {}) };
        });
        if (this.lessonWater_g) {
          const water = contents.find(c => c.formula === 'H2O' && c.phase === 'l');
          if (water) { water.mass_g += this.lessonWater_g; water.moles += this.lessonWater_g / 18.015; }
          else contents.push({ formula: 'H2O', phase: 'l', mass_g: this.lessonWater_g, moles: this.lessonWater_g / 18.015 });
        }
        const escapedGas_g = Object.fromEntries(this.lesson.inventory.filter(r => r.escaped_mol > 0).map(r => {
          const s = getLessonSpecies(r.species); return [s.formula, r.escaped_mol * s.molarMass];
        }));
        this.sample = { ...this.sample, liquidColor: v.color, turbidity: v.turbidity,
          contents, substances: contents.map(c => c.formula), escapedGas_g,
          mass_g: contents.reduce((sum, c) => sum + c.mass_g, 0),
          temperature_c: this.lesson.environment.temperature_c, ph: this.lesson.environment.pH,
          hasPrecipitate: v.precipitate_g > 0, precipitateAmount_g: v.precipitate_g, precipitateColor: v.precipitateColor,
          gasRate: v.gasRate_mol_s, hasGas: v.gasRate_mol_s > 0 };
        this.flame = v.flame > 0;
        if (this.lesson.status === 'complete') this.enter('observe');
        if (this.lesson.status === 'stopped') throw new Error(this.lesson.events.at(-1)?.message_vi ?? 'Bài học đã dừng.');
      } else if (this.coldLight) {
        // Emission-only representation. Brightness does not imply a yield.
        this.progress = Math.min(1, this.phaseTime / this.program.visual.duration_s);
        if (this.progress >= 1) this.enter('observe');
      } else {
        if (!this.kinetics) throw new Error('Chưa lập kế hoạch phản ứng từ kiểm kê thực tế.');
        const previousReplay = this.replayProgress;
        this.replayProgress = advanceReaction(this.kinetics, this.sample, dt, this.stirringDrive > 0, burnerIsBurning(this.lamp));
        this.kinetics.progress = this.replayProgress;
        this.progress = this.contactProgress + (1 - this.contactProgress) * this.replayProgress;
        const patch: Partial<VesselState> = this.replayProgress > previousReplay || this.program.id === 'iodine_clock'
          ? applyProgramWithThermalSinks(this.program, this.baseline, this.sample, this.replayProgress * (this.esterConversion ?? 1), dt) : { hasGas: false };
        if (patch.gasReplayBlocked) throw new Error('Mẫu đã chạm giới hạn mô hình pha khí.');
        this.sample = { ...this.sample, ...patch, evaporated_ml: patch.evaporated_ml ?? this.sample.evaporated_ml ?? 0 };
        // An ignited specimen can sustain its own combustion while reactants
        // remain; a switched-off lamp alone does not extinguish magnesium.
        if (this.program.chemistry.conditions?.activation === 'ignition') this.flame = this.replayProgress > previousReplay;
        // A second-order tail can last hours. End the demonstration at
        // 99.99% overall conversion, keeping the measured residue in the ledger.
        if (this.progress >= 0.9999 && (this.program.chemistry.kinetics.model === 'second_order'
          || (this.replayProgress === previousReplay && this.kinetics.unmetConditions?.length)))
          this.enter('observe');
        else if (this.replayProgress === 1) {
          this.progress = 1; this.flame = false;
          if (this.protocol === 'golden-rain' && this.goldenRainStage === 'mix') {
            this.goldenRainStage = 'dissolve'; this.heatTarget = GOLDEN_RAIN_PROTOCOL.heatTarget_c;
            this.enter('condition');
          } else this.enter('observe');
        }
      }
      // The clock has a visible switch followed by a real trace-reagent tail;
      // its terminal test belongs to the Landolt material model, not a timer.
      if (this.phase === 'react' && this.reactionTime > 180 && this.protocol !== 'golden-rain' && this.program.id !== 'iodine_clock')
        throw new Error('Chưa đạt trạng thái cuối sau 180 giây mô phỏng. Kiểm tra điều kiện của bài.');
    } else if (this.phase === 'cool') {
      const state = goldenRainInventory(this.sample);
      if (this.sample.temperature_c <= 25 + GOLDEN_RAIN_PROTOCOL.finalTemperatureAboveAmbient_c && state.solid_g > 0) {
        this.goldenRainStage = 'settle'; this.enter('settle');
      }
    } else if (this.phase === 'settle') {
      if (this.settledFraction >= 0.9 || (!this.protocol && this.phaseTime >= 16)) {
        this.enter('observe');
      }
    } else if (this.phase === 'observe' && this.phaseTime >= 8) this.enter('complete');
    if (this.phase === 'return' || this.phase === 'condition') this.advanceContact(dt);
    this.sample.gasFlux = measureGasFlux(this.sample, previous, dt);
    // A transferred reagent is not a newly generated reaction gas. Its finite
    // inlet bubbles are rendered at the tube tip, never emitted again at the floor.
    if (gasArrival) this.sample.gasFlux.generated_mol_s[gasArrival.formula] = Math.max(0,
      (this.sample.gasFlux.generated_mol_s[gasArrival.formula] ?? 0) - gasArrival.moles / dt);
    this.sample = stepObservation(this.sample, previous, dt, this.hasGasSupply);
    const phasePatch = partitionLeadIodide(this.sample, dt);
    if (phasePatch) this.sample = { ...this.sample, ...phasePatch };
    const foam = stepFoamInventory(this.sample, previous, dt);
    if (foam) this.sample = { ...this.sample, ...foam };
    if (['observe', 'complete', 'cool', 'settle'].includes(this.phase)) {
      const phaseModels: ((v: VesselState, seconds: number) => Partial<VesselState> | null)[] = [
        (v, seconds) => partitionSodiumChloride(v, seconds, this.stirringDrive > 0),
        (v, seconds) => partitionCalcite(v, seconds, this.stirringDrive > 0), partitionBarite,
        partitionCalciumHydroxide, partitionSilverHalide, partitionMagnesiumHydroxide];
      for (const partition of phaseModels) {
        const patch = partition(this.sample, dt);
        if (patch) this.sample = { ...this.sample, ...patch };
      }
      const oxStep = stepPrecipitateOxidation(this.sample, dt, this.stirringDrive);
      if (oxStep.changed) this.sample = { ...this.sample, contents: oxStep.contents };
      const hydPatch = this.program === copperHydration ? null : stepHydrateTransitions(this.sample, dt);
      if (hydPatch) this.sample = { ...this.sample, ...hydPatch };
      const subPatch = stepSolidSublimation(this.sample, dt);
      if (subPatch) this.sample = { ...this.sample, ...subPatch };
      const extPatch = stepSolventExtraction(this.sample, dt, this.stirringDrive);
      if (extPatch) this.sample = { ...this.sample, ...extPatch };
    }
    const combustion = stepHydrogenExhaustCombustion(this.sample, previous, dt,
      isSodiumWaterReaction(this.renderKinetics?.reactionId), sodiumExternalIgnition(this.sample, { [this.lamp.id]: this.lamp }),
      sodiumMetalMass(this.baseline));
    if (combustion) this.sample = { ...this.sample, hydrogenCombustion: combustion };
    const aqueous = projectAqueousSolution(this.sample);
    if (aqueous) this.sample = { ...this.sample, ...aqueous };
    const routedVapor = routeWaterVaporToWall(this.sample, previous, dt, this.wallThermalHandoff);
    this.sample = finalizeWaterVaporOutflow(routedVapor.vessel, previous, routedVapor.availableVapor_g, dt,
      routedVapor.availableVaporEnergy_J, routedVapor.availableVaporTemperatureMass_c_g);
    const finalAqueous = projectAqueousSolution(this.sample);
    if (finalAqueous) this.sample = { ...this.sample, ...finalAqueous };
    this.trace.update(this);
    if (!this.simulateEffects) return;
    const gas = gasVisualState(this.sample);
    const profile = getVesselProfile('beaker', this.sample.capacity_ml);
    const aerosols = solidAerosolVisuals(this.sample, previous, this.program.id, dt);
    this.aerosolSuspended_g += aerosols.reduce((sum, a) => sum + a.mol_s * dt * computeMolarMass(a.formula), 0);
    const deposited = this.aerosolSuspended_g * -Math.expm1(-dt / 12);
    this.aerosolSuspended_g -= deposited; this.aerosolDeposited_g += deposited;
    const visible = [...gas.visible.filter(g => g.mol_s > 0), ...retainedGasVisuals(this.sample), ...aerosols];
    const receiver = this.sample;
    this.clouds.advance(dt, visible.map(g => ({ vesselId: this.sample.id, revision: 1, receipt: this.sample.gasFlux!, seconds: dt,
      species: g.formula, input: { rate: g.rate, mol_s: g.mol_s, temperature_c: this.sample.temperature_c, ambient_c: 25,
        molarMass: g.molarMass, mouthY: profile.baseY + profile.H, mouthRadius: profile.mouthR,
        floorY: 0.03, wind_m_s: 0.015, sourceToWorld: point => vesselLocalToWorld(receiver, point),
        chamber: { profile, bottomY: vesselLiquidSurfaceY(this.sample), sealed: !!this.sample.isSealed,
          inletJet: this.hasGasSupply && this.sample.volume_ml < 0.01 && g.formula !== 'FeCl3',
          sourcePoint: g.formula === 'FeCl3' && this.id === 'fe_cl2_burn'
            ? ironTip(this.progress, vesselInterior(this.sample.type).floorY).toArray()
            : g.formula === 'FeCl3' ? [0, profile.baseY + .78 * (1 - this.progress), 0]
            : this.sample.recentPourContact?.point,
          ...(this.hasGasSupply && this.id !== 'fe_cl2_burn' ? { vent: [0, 1.42, -0.35] as const } : {}) } } })));
    this.physics.step(this.sample, dt, { thermalStateAuthoritative: true, liquidMotionAuthoritative: true,
      agitation: this.stirringDrive,
      bodyMatrixWorld: receiverBodyMatrix(this.sample).elements,
      settlingScale: this.phase === 'settle' ? this.settlingScale : 1,
      reactionProgram: this.program,
      reactionGasRate: gas.bubbleRate });
    // Hydrating powder cakes in place. Rebuilding loose rigid grains for
    // every fraction of newly bound water also destabilizes contact solving.
    if (this.program === copperHydration && this.progress > 0) this.sample.stockMotion = undefined;
    else this.stocks.advance(this.sample, dt, this.physics.vortex.surface);
    if (this.protocol === 'golden-rain' && this.phase === 'settle') this.goldenRainStage = 'settle';
    if (this.sample.volume_ml > 0.01) this.appearance.advance(dt, {
      color: supernatantColor(this.sample.contents, this.sample.volume_ml)
        ?? multiChromophoreBeerLambertColor(this.sample.contents, this.sample.volume_ml)
        ?? this.sample.liquidColor ?? '#f8fafc',
      turbidity: this.physics.cloudiness, radius: profile.r(vesselLiquidSurfaceY(this.sample)),
      suspensions: this.physics.precipitationSystems,
      baseY: profile.baseY, fillY: this.physics.vortex.surface
        ? Math.min(profile.baseY + profile.H, this.physics.vortex.surface.offset + this.physics.vortex.surface.amplitude)
        : vesselLiquidSurfaceY(this.sample), agitation: this.stirringDrive,
      vortex: this.physics.vortex.surface,
      contact: this.sample.recentPourContact && pourContactRemaining(this.sample.recentPourContact) > 0
        ? this.sample.recentPourContact.point : undefined,
      contactColor: ['aq', 'l'].includes(this.donors[this.donorIndex]?.row.phase) ? this.sample.recentPourContact?.color : undefined,
      reactionRate_s1: this.progress > previousProgress ? Math.LN2 / Math.max(0.05, this.program.chemistry.kinetics.halfTime_s || 1) : 0,
    });
  }
  /** Gross source exhaust/evaporation include water later returned from the
   * wall. Subtract that return once; all still-held doses retain ownership. */
  get accountedMass_g() {
    return this.sample.mass_g + (this.recovery?.evaporated ?? 0) + (this.filterCake?.mass_g ?? 0) + Object.values(this.sample.escapedGas_g ?? {}).reduce((sum, mass) => sum + mass, 0)
      + (this.sample.evaporated_ml ?? 0) - (this.sample.wallCondensation?.returned_g ?? 0)
      + this.donors.reduce((sum, donor) => sum + donor.remaining, 0) + this.inFlightMass_g
      + this.transferWaste.reduce((sum, waste) => sum + waste.mass_g, 0);
  }
  /** Mass in free flight belongs to neither the donor nor the receiving liquid. */
  get inFlightMass_g() {
    return this.donors.reduce((sum, d) => sum + (d.solid?.flights.reduce((mass, f) => mass + (f.arrived ? 0 : f.mass_g), 0) ?? 0)
      + (d.liquidDrops?.reduce((mass, drop) => mass + (drop.arrived ? 0 : drop.mass_g), 0) ?? 0), 0);
  }
  get precipitatingMass_g() {
    return this.protocol ? goldenRainInventory(this.sample).solid_g
      : [...this.physics.precipitationSystems.values()].reduce((sum, system) => sum + system.lastInputMass_g, 0);
  }
  get settledFraction() {
    const total = this.precipitatingMass_g;
    if (!(total > 1e-12)) return 0;
    return Math.max(0, Math.min(1, this.physics.sedimentBed.amount_g / total));
  }
  get heatingRequested() { return this.heatTarget > this.sample.temperature_c + 0.5; }
  private advanceLiquidDrops(donor: AutoDonor) {
    const schedule = donor.dropSchedule, startedAt = donor.dropStartedAt;
    if (!schedule || startedAt === undefined || !(donor.solutionVolume_ml > 0)) return [];
    const drops = donor.liquidDrops ?? (donor.liquidDrops = []);
    for (let index = drops.length; index < schedule.count; index++) {
      const releaseAt = startedAt + (donor.metering?.[index].at ?? schedule.releaseStart + index * schedule.period);
      if (this.elapsed + 1e-12 < releaseAt) break;
      const volume_ml = donor.metering?.[index].volume ?? liquidDropAmount(donor.solutionVolume_ml, index);
      if (!(volume_ml > 0)) break;
      const outlet = this.donorLipAt(releaseAt - startedAt);
      const flight = verticalDropFlight(outlet, receiverSurfaceWorld(this.sample)[1]);
      const lastPacket = index === schedule.count - 1;
      const contents = donor.components.map((component, componentIndex) => {
        const prior = drops.reduce((totals, drop) => ({ mass_g: totals.mass_g + (drop.contents[componentIndex]?.mass_g ?? 0),
          moles: totals.moles + (drop.contents[componentIndex]?.moles ?? 0) }), { mass_g: 0, moles: 0 });
        const scale = volume_ml / donor.solutionVolume_ml;
        return { ...component, mass_g: lastPacket ? Math.max(0, component.mass_g - prior.mass_g) : component.mass_g * scale,
          moles: lastPacket ? Math.max(0, component.moles - prior.moles) : component.moles * scale };
      });
      const mass_g = contents.reduce((sum, component) => sum + component.mass_g, 0);
      drops.push({ volume_ml, mass_g, color: donor.color, releaseAt, arrivalAt: releaseAt + flight.flightTime, flight,
        targetLocal: vesselWorldToLocal(this.sample, flight.target), contents, arrived: false });
    }
    const arrivals: AutoLiquidDrop[] = [];
    for (const drop of drops) {
      if (drop.arrived || this.elapsed + 1e-12 < drop.arrivalAt) continue;
      drop.arrived = true; arrivals.push(drop);
    }
    return arrivals;
  }
  private advanceSolidDose(donor: AutoDonor) {
    const dose = donor.solid!, count = dose.pieces.length, solid = autoSolid(donor.row.formula);
    const births: StockContactBirth[] = [], position = new Vector3(), q = new Quaternion(), scale = new Vector3();
    let contact: [number, number, number] | undefined;
    for (let i = dose.released; i < count; i++) {
      const releaseAt = AUTO_TIMING.tilt + AUTO_TIMING.flow * (i + 0.5) / count;
      if (this.phaseTime < releaseAt) break;
      const start = this.donorLipAt(releaseAt), mass_g = donor.row.mass_g / count;
      dose.pieces[i].decompose(position, q, scale);
      // Keep material volume when moving from donor-local to receiver units.
      const size = scale.x * AUTO_DONOR_SCALE;
      const radius = solid.geometry.boundingSphere!.radius * size;
      const targetY = receiverSurfaceWorld(this.sample)[1] + radius;
      const vy = -0.2, distance = Math.max(0, start[1] - targetY);
      const duration = (vy + Math.sqrt(vy * vy + 2 * autoSolidGravity * distance)) / autoSolidGravity;
      const flightTime = Math.max(1 / 120, duration);
      const receiverScale = vesselBodyTransform(this.sample).scale;
      const targetX = this.sample.position[0] + Math.max(-0.35 * receiverScale, Math.min(0.35 * receiverScale, start[0] + 0.12 - this.sample.position[0]));
      const targetZ = this.sample.position[2] + Math.sin(i * 2.399963) * 0.2 * receiverScale;
      dose.flights.push({ mass_g, releaseAt, arrivalAt: releaseAt + flightTime, arrived: false,
        position: start, velocity: [(targetX - start[0]) / flightTime, vy, (targetZ - start[2]) / flightTime], rotation: q.clone(), scale: size });
      dose.released++;
    }
    for (const flight of dose.flights) {
      if (flight.arrived || this.phaseTime < flight.arrivalAt) continue;
      flight.arrived = true; dose.arrived++;
      const p = solidFlightPosition(flight, flight.arrivalAt);
      contact = vesselWorldToLocal(this.sample, p.toArray());
      births.push({ mass_g: flight.mass_g, position_m: scenePointToSI(p.toArray()),
        rotation: flight.rotation.toArray(), velocity_m_s: [flight.velocity[0] * METERS_PER_SCENE_UNIT,
          (flight.velocity[1] - autoSolidGravity * (flight.arrivalAt - flight.releaseAt)) * METERS_PER_SCENE_UNIT, flight.velocity[2] * METERS_PER_SCENE_UNIT],
        angularVelocity_rad_s: [0, 0, 0] });
    }
    if (this.simulateEffects) this.stocks.addContact(this.sample.id, donor.row.formula, births);
    return contact;
  }
  private advanceContact(dt: number) {
    if (this.program.id === 'cuso4_nh3' || this.program.id === 'iodine_clock') {
      // Coupled speciation changes analytical salt labels. Their disappearance
      // is not completion, and later doses can still change the chemistry.
      this.contactCadence_s += dt;
      if (this.contactCadence_s < 0.05 - 1e-12) return;
      dt = this.contactCadence_s; this.contactCadence_s = 0;
      const before = this.sample, plan = planStudioProgram(this.program, before, 'vi');
      if (!plan.kinetics) return;
      const fraction = advanceReaction(plan.kinetics, before, dt, this.stirringDrive > 0, this.flame);
      const patch = applyProgramWithThermalSinks(this.program, before, before, fraction, dt);
      this.sample = { ...before, ...patch, evaporated_ml: patch.evaporated_ml ?? before.evaporated_ml ?? 0 };
      this.contactProgress = 0;
      return;
    }
    const ref = this.contactReference;
    if (this.contactProgress >= 0.9999 && !this.program.chemistry.ionPair && this.id !== 'fecl3_kscn') return;
    if (!ref || ref.consumed <= 0 || !assessProgramConditions(this.program, this.sample.contents, {
      temperature_c: this.sample.temperature_c, volume_ml: this.sample.volume_ml, pH: this.sample.ph,
    }).ready) return;
    if (this.program.id === 'fecl3_naoh') {
      // The ferric speciation solve is expensive and produces no gas receipt.
      // Sample it at 20 Hz, while choreography and finite dosing stay at 60 Hz.
      this.contactCadence_s += dt;
      if (this.contactCadence_s < 0.05 - 1e-12) return;
      dt = this.contactCadence_s; this.contactCadence_s = 0;
    }
    const before = this.sample;
    const kinetics = planSodiumWater(before, 'vi')?.kinetics ?? planMetalAcid(before, 'vi')?.kinetics
      ?? planStudioProgram(this.program, before, 'vi').kinetics;
    if (!kinetics) return;
    kinetics.inductionElapsed_s = this.contactKinetics?.inductionElapsed_s;
    kinetics.surfaceReferenceMass_g = this.contactKinetics?.surfaceReferenceMass_g;
    kinetics.surfaceReferenceMoles = this.contactKinetics?.surfaceReferenceMoles;
    // Incremental dosing rebases the remaining sample, as manual transfers do.
    const fraction = advanceReaction(kinetics, before, dt, this.stirringDrive > 0, this.flame);
    this.contactKinetics = kinetics;
    const patch = applyProgramWithThermalSinks(this.program, before, before, fraction, dt);
    if (patch.gasReplayBlocked) return;
    this.sample = { ...this.sample, ...patch, evaporated_ml: patch.evaporated_ml ?? this.sample.evaporated_ml ?? 0 };
    const held = this.sample.contents.filter(c => sameMolecularFormula(c.formula, ref.formula) && c.phase === ref.phase).reduce((sum, c) => sum + c.moles, 0);
    const pending = this.donors.flatMap(d => d.components).filter(c => sameMolecularFormula(c.formula, ref.formula) && c.phase === ref.phase)
      .reduce((sum, c) => sum + c.moles * (1 - (this.donors.find(d => d.components.includes(c))?.fraction ?? 0)), 0);
    this.contactProgress = Math.max(this.contactProgress, Math.min(1, Math.max(0, (ref.initial - held - pending) / ref.consumed)));
    this.progress = this.contactProgress;
  }
  get donorPose(): { position: [number, number, number]; tilt: number } {
    return this.donorPoseAt(this.phaseTime);
  }
  donorPoseAt(time: number): { position: [number, number, number]; tilt: number } {
    if (this.donors[this.donorIndex]?.row.phase === 'g') return { position: gasSourceHome(this.gasOrdinal(this.donorIndex), this.donors[this.donorIndex].row.moles), tilt: 0 };
    const donor = this.donors[this.donorIndex];
    if (donor?.doseMode === 'burette') return {position:[this.sample.position[0]+.35,receiverLipWorld(this.sample)[1]+.22,this.sample.position[2]],tilt:0};
    const isSolid = donor?.row.phase === 's';
    const home = donorHome(this.donorIndex);
    const hover: [number, number, number] = donor?.doseMode === 'dropper'
      ? [this.sample.position[0], receiverLipWorld(this.sample)[1] + 0.4 - AUTO_DROPPER_TIP_LOCAL_Y * AUTO_DROPPER_SCALE, this.sample.position[2]]
      : isSolid
        ? [this.sample.position[0] - 0.54, receiverLipWorld(this.sample)[1] + 0.52, this.sample.position[2]]
        : [-1, 2.8, 0];
    const t = this.phase === 'carry' ? smooth(time / AUTO_TIMING.carry)
      : this.phase === 'return' ? 1 - smooth((time - AUTO_TIMING.upright) / AUTO_TIMING.return) : this.phase === 'dose' ? 1 : 0;
    const position = home.map((n, k) => n + (hover[k] - n) * t) as [number, number, number];
    position[1] += Math.sin(t * Math.PI) * (isSolid ? 0.55 : 0.8);
    if (donor?.doseMode === 'dropper') return { position, tilt: 0 };
    if (isSolid) {
      // Natural laboratory spatula/scoopula tilt (~36 deg) with gentle tap instead of upside-down flask pouring
      const tipProgress = smooth(time / AUTO_TIMING.tilt);
      const tap = this.phase === 'dose' && time >= AUTO_TIMING.tilt
        ? Math.sin((time - AUTO_TIMING.tilt) * 16) * 0.045 * Math.max(0, 1 - (time - AUTO_TIMING.tilt) / AUTO_TIMING.flow)
        : 0;
      return {
        position,
        tilt: this.phase === 'dose' ? -0.62 * tipProgress + tap
          : this.phase === 'return' ? this.returnTilt * (1 - smooth(time / AUTO_TIMING.upright)) : 0,
      };
    }
    const remaining = this.phase === 'dose' ? 1 - smooth((time - AUTO_TIMING.tilt - AUTO_TIMING.flight) / AUTO_TIMING.flow) : 0;
    const pouringTilt = this.phase === 'dose' || this.phase === 'return' ? donorPouringTilt(remaining) : 0;
    return { position, tilt: this.phase === 'dose' ? -pouringTilt * smooth(time / AUTO_TIMING.tilt)
      : this.phase === 'return' ? this.returnTilt * (1 - smooth(time / AUTO_TIMING.upright)) : 0 };
  }
  get transferFraction() {
    const donor = this.donors[this.donorIndex];
    const dose = donor?.solid;
    if (dose) return dose.arrived / dose.pieces.length;
    if (donor && donor.doseMode !== 'pour' && donor.dropSchedule && donor.dropStartedAt !== undefined) {
      const drops = donor.liquidDrops ?? [];
      // A remainder like 0.300… - 0.2 can exceed two nominal drops by one ULP.
      if (drops.length === donor.dropSchedule.count && drops.every(drop => drop.arrived)) return 1;
      return Math.min(1, drops.reduce((sum, drop) => sum + (drop.arrived ? drop.volume_ml : 0), 0) / donor.solutionVolume_ml);
    }
    return smooth((this.phaseTime - AUTO_TIMING.tilt - AUTO_TIMING.flight) / AUTO_TIMING.flow);
  }
  get streamActive() {
    const donor = this.donors[this.donorIndex];
    return donor?.row.phase !== 'g' && donor?.doseMode === 'pour' && this.phase === 'dose' && this.phaseTime >= AUTO_TIMING.tilt
      && this.phaseTime < AUTO_TIMING.tilt + AUTO_TIMING.flow + AUTO_TIMING.flight;
  }
  get dropperActive() { return this.phase === 'dose' && this.donors[this.donorIndex]?.doseMode === 'dropper'; }
  /** World-space pouring edge, shared by the vessel and all transfer effects. */
  get donorLip(): [number, number, number] {
    return this.donorLipAt(this.phaseTime);
  }
  donorLipAt(time: number): [number, number, number] {
    const { position, tilt } = this.donorPoseAt(time);
    const donor = this.donors[this.donorIndex];
    if (donor?.doseMode === 'burette') return position;
    if (donor?.doseMode === 'dropper') return [position[0], position[1] + AUTO_DROPPER_TIP_LOCAL_Y * AUTO_DROPPER_SCALE, position[2]];
    if (donor?.row.phase === 's') {
      const x = 0.54, y = 0.04;
      return [position[0] + x * Math.cos(tilt) - y * Math.sin(tilt),
        position[1] + x * Math.sin(tilt) + y * Math.cos(tilt), position[2]];
    }
    const x = 0.35 * 0.6, y = 1.48 * 0.6;
    return [position[0] + x * Math.cos(tilt) - y * Math.sin(tilt),
      position[1] + x * Math.sin(tilt) + y * Math.cos(tilt), position[2]];
  }
}
