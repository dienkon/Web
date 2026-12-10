import { stepHydrogenExhaustCombustion, sodiumExternalIgnition } from '../engine/hydrogenExhaustCombustion';
import { isLandoltCandidate } from '../science/landoltClock';
import { canStirVessel, rodIsImmersed, vesselAgitation, FLASK_INVERSION_DURATION_S } from '../science/stirring';
import { advanceVesselLiquidMotion, hasVesselLiquidMotion } from '../science/vesselLiquidMotion';
import { acceptedFrameSeconds, simulationFrameDt } from '../core/clock';
import { create } from 'zustand';
import { Vector3 } from 'three';
import { MixResult } from '../shared/schemas';
import { CHEMICAL_DATABASE, findChemical, isImmiscibleOrganic, getSolidMorphology } from '../data/chemicals';
import { VesselState, BurnerState, BuretteState, TitrationPoint, VesselType, SpillState, BurnerFlameState, SolidMorphology } from '../types/chemistry';
import { evaluateLocalChemistry, findPendingReaction, initReactionCache, executeMultiStepReactions, chemicalFormulaMatches } from '../engine/chemistryEngine';
import { checkSafetyViolations } from '../engine/safetyEngine';
import { 
  loadPersistedLabState, 
  debounceSaveLocalState as persistLabState,
  pushHistorySnapshot as persistHistorySnapshot,
  getHistoryList,
  stepUndo, 
  stepRedo,
  canUndo as checkCanUndo,
  canRedo as checkCanRedo,
  hasCurrentHistoryCoalesceKey
} from './persistence';
import { vfxBus, type VfxEventMap } from '../vfx/bus';
import { getReactionVfxRecipe } from '../vfx/recipes/reactionVfx';
import { ExperimentDifficultyMode, GuidedExperimentReport, experimentEngine } from '../engine/experimentEngine';
import { labSound } from '../utils/audio';
import { ppeService } from '../safety/Ppe';
import { shardManager } from '../damage/Shards';
import { condenserCoolingSettings, validCondenserCooling, type CondenserCoolingSettings } from '../science/condenserHeatExchange';
import { isSodiumWaterReaction, sodiumMetalMass, sodiumContactRegime } from '../science/sodiumWater';
import { applyProgramToLedger, computeMolarMass, programStockProgressLimit } from '../engine/ledger';
import { ACID_BASE_TITRATION, recordAcidBaseDelivery } from '../engine/acidBaseTitration';
import { AGCL_PRACTICE, agclSourceAttempt, recordAgClDelivery, recordAgClStirring } from '../engine/agclPractice';
import { NEUTRALIZATION_PRACTICE, captureNeutralizationProbe, neutralizationSourceAttempt, recordNeutralizationDelivery,
  type PracticeProbe } from '../engine/neutralizationPractice';
import { MASS_CONSERVATION, captureConservationWeighing, massConservationCups, massConservationPourPending,
  massConservationSourceAttempt, newMassConservationReceipt, recordConservationTransfer,
  type MassConservationCup, type WeighingStage } from '../engine/massConservationPractice';
import { IRON_COPPER_PRACTICE, hasPreparedIronCopperReactants, ironCopperReceipt, recordIronCopperDose } from '../engine/ironCopperPractice';
import { reactionStockContactFraction } from '../physical/stockLiquidContact';
import { resolveReactionProgram } from '../vfx/programs/resolver';
import { ReactionProgram } from '../shared/programSchema';
import { decantLiquid, EMPTY_LIQUID_TRANSFER, type LiquidTransferReceipt } from '../engine/decantTransfer';
import { releaseShatteredInventory } from '../engine/shatterInventory';
import { stepAlcoholBurner, allocateBurnerHeat, burnerIntensity, burnerIsBurning, vesselHasBurnerHeat } from '../engine/burnerEnergy';
import { pointInAlcoholFlame } from '../science/flameGeometry';
import { vesselLocalToWorld } from '../science/vesselScale';
import { vesselInterior } from '../science/vesselDimensions';
import { vesselLiquidSurfaceY } from '../science/vesselGeometry';
import { resolveContactPlumeColor, resolveReactionAcousticStyle } from '../vfx/substanceReactionEffects';
import { assessProgramConditions } from '../science/conditions';
import { advanceReaction } from '../engine/advanceReaction';
import { createFlameEmission, advanceFlameEmission } from '../engine/flameEmission';
import {
  resolveBurnerChemicalReaction,
  advanceBurnerReaction,
  type ActiveBurnerReaction,
  type BurnerReactionSpec,
} from '../engine/burnerFlameReactions';
import { useLabSkillsStore } from '../engine/labSkills';
import { createStudioSample, planStudioProgram } from '../engine/studioProgram';
import { createStudioMorphologySample, PRECIPITATE_MORPHOLOGIES } from '../engine/studioMorphology';
import { stageStockContact, resolveStockContact, acknowledgeStockContacts, pendingStockContacts } from '../physical/stockContacts';
import { getProgramById } from '../vfx/programs/library';
import { LESSON_PROGRAM_IDS } from '../lesson/programCompiler';
import { collectSpillWaste } from '../engine/wasteInventory';
import { resolveMixture } from '../engine/resolveMixture';
import { dispenseAliquot, type LiquidAliquot } from '../handling/aliquot';
import { receivePourAliquot, drainVesselOverflow } from '../handling/pourReceiver';
import { reactAliquotMixture } from '../engine/aliquotReaction';
import { projectEscapedGas } from '../engine/gasInventory';
import { stepWorkbenchSpills } from '../engine/spillChemistry';
import { stepFoamInventory } from '../engine/foamInventory';
import { createIceWaterSample } from '../engine/waterPhase';
import { partitionLeadIodide } from '../engine/leadIodidePhase';
import { stepPrecipitateOxidation } from '../engine/precipitateOxidation';
import { stepHydrateTransitions, stepSolidSublimation, stepSolventExtraction } from '../science/phaseTransitions';
import { partitionSodiumChloride } from '../engine/sodiumChloridePhase';
import { partitionCalcite } from '../engine/calcitePhase';
import { partitionBarite } from '../engine/baritePhase';
import { partitionCalciumHydroxide } from '../engine/calciumHydroxidePhase';
import { partitionMagnesiumHydroxide } from '../engine/magnesiumHydroxidePhase';
import { partitionSilverHalide } from '../engine/silverChloridePhase';
import { projectAqueousSolution } from '../engine/aqueousProjection';
import { stepVesselThermal } from '../engine/thermalState';
import { captureHeadspace, ensureHeadspaceReference, gasPressurePatch } from '../engine/headspacePressure';
import { sameMolecularFormula } from '../science/speciesIdentity';
import { stepHotPlate, hotPlateSetpoint, PLATE_TOP_Y, HOT_PLATE_RECEIVERS } from '../engine/hotPlateEnergy';
import { transferWaterCondensate } from '../engine/condensationTransfer';
import { applyProgramWithThermalSinks } from '../engine/thermalLedger';
import { applyAluminumMaterialProgress, planAluminumMaterialReaction, type AluminumMaterialStage } from '../engine/aluminumMaterialProgress';
import { materializePresetInventory } from '../engine/presetInventory';
import { transferDrySample } from '../handling/drySolidTransfer';
import { advanceFunnelFlow, selectFunnelReceiver, recoverFilterCake, solidContent } from '../engine/funnelFlow';
import { createFunnelParcel } from '../engine/funnelTransport';
import { renderedVesselBody } from '../simulation/render/vesselBodyFrames';
import { planSodiumWater } from '../engine/sodiumWaterPlan';
import { solutionIndicatorColor } from '../science/indicatorAppearance';
import { useLabEnvironment } from './useLabEnvironment';
import { balancePanVesselPosition, findBalanceOccupant, inspectBalanceLoad, restingVesselHeight } from '../handling/vesselRest';
import { currentBalanceObservation } from '../handling/balanceObservation';
import { AnimatedDoseQueue, releaseDoseAmount, type AnimatedStockDose } from '../engine/animatedDose';
import { SpatulaDoseReservations, type SpatulaSample } from '../handling/spatulaDose';
import { prepareStockAddition } from '../engine/stockAddition';
import { buretteAliquot } from '../handling/buretteAliquot';
import { BURETTE_STOCKS, type BuretteStockId } from '../handling/buretteStocks';
import { liquidContactFailure } from '../handling/liquidContact';
import { sampleMeasurement } from '../science/sampleMeasurement';
import { planMetalAcid, advanceMetalAcidProgress } from '../engine/metalAcidPlan';
import { planVerifiedContact, planConditionedContact, planKnownContact } from '../engine/verifiedContactPlan';
import { advancePourParcel, scalePourSample, pourContactLocal, type PourParcel, type PourArrival } from '../engine/pourTransport';
import { createWallFilm, advanceWallFilm, detachWallFilm } from '../engine/wallFilm';
import { createOverflowParcel, advanceOverflowParcel, reconcileOverflowSupport, overflowLocationFractions, overflowImpactSites, type OverflowRelease } from '../engine/overflowTransport';
import { availableLiquidVolume } from '../handling/solidOccupancy';
import { buretteTargetProblem, findBuretteReceiver } from '../handling/buretteTarget';
import { BURETTE_BASE_SIZE, BURETTE_HOME, BURETTE_POST_Z, constrainBurettePosition } from '../handling/burettePlacement';
import { makeBurettePresentation } from '../handling/burettePresentation';
import { canReceivePour } from '../engine/decantTransfer';
import { mobileSolidInventory } from '../science/suspensionTransport';
import { SimulationEngine } from '../simulation/core/SimulationEngine';
import { refreshFlowInventory } from '../engine/funnelFlow';
import type { LabMaterialSnapshot } from '../types/chemistry';
import { capturePhysicalLab, restorePhysicalLab } from '../physical/usePhysicsStore';
import { LAB_PHYSICS } from '../engine/interactionEngine';
import { mergeWorkbenchSpill, mergeWorkbenchSpillBatch, mergeWorkbenchSpillDeliveries, overflowLandingPosition, normalizeSpillFootprints } from '../engine/spillInventory';
import { createWallDrainageParcels, retargetWallDrop } from '../engine/wallDrainage';
import { attachSurfaceDrop, advanceSurfaceDrop, detachSurfaceDrop, coalesceSurfaceDrops } from '../engine/surfaceDropTransport';
import { exchangeSurfaceDropWater, emptySurfaceWaterExchange, addSurfaceWaterExchange, type SurfaceWaterExchange } from '../engine/surfaceDropExchange';
import { collectSpillPatch } from '../engine/spillCleanup';
import { routeWaterVaporToWall, finalizeWaterVaporOutflow, waterVaporReleasedHistoryG } from '../engine/waterVaporRouting';
import { advanceHeatActivatedProgress } from '../engine/heatActivatedProgress';
import { continueReactionAfterOutflow } from '../engine/reactionContinuation';
import { evolveAliquotContact, prepareAliquotContact } from '../engine/aliquotContactChemistry';
import { useInstrumentStore } from '../handling/instrumentState';
import { reactionReplayProgress } from '../engine/reactionProgress';
import { advanceCatalyticProgress } from '../engine/contactKinetics';
import { measureGasFlux } from '../engine/gasFlux';
import { supportsWaterSurface } from '../science/waterSurface';
import { pourContactRemaining } from '../science/pourContactActivity';
import { reactionSimulationEngine } from '../vfx/reactions/ReactionSimulationEngine';
import { kineticsEngine } from '../simulation/chemistry/KineticsEngine';
import { programPlayer } from '../vfx/programs/player/ProgramPlayer';
import { benchObstacles, findBenchPosition } from '../core/benchPlacement';
import { useToolDockStore } from '../handling/toolDockState';
import { moveCarriedVesselIds } from '../physical/carriedVessels';
import { relocateVesselStocks, relocationMovesLockedVessel, relocationMovesVessel } from '../physical/stockRelocation';
import { instrumentHome } from '../handling/instrumentCatalog';
import { advanceInstrumentRinse, collectRinseWaste, isRinseWater, pipetteHasRinseSample, RINSE_VOLUME_ML,
  type RinseSession, type RinseTool } from '../handling/instrumentRinse';
import { makePipettePresentation } from '../handling/pipettePresentation';
import { rinseStationRadius } from '../handling/instrumentRinseVisual';
import { washBottleReceiverId, washBottleSqueezeProblem } from '../handling/washBottleSqueeze';
import { collectVesselContents } from '../handling/emptyVessel';
import { stockReceiverProblem, stockLiquidTarget } from '../handling/stockDoseTarget';
import { solidStockDoseProblem } from '../handling/solidStockDose';
import { sodiumStockDoseProblem } from '../handling/sodiumStockDose';
import { uiText } from '../utils/uiText';

function currentBenchObstacles(state: Pick<AppState, 'vessels' | 'burners' | 'burette' | 'instrumentRinse'>) {
  const dock = useToolDockStore.getState();
  const balance = dock.positions.balance ?? LAB_PHYSICS.BALANCE_POSITION;
  const burette = state.burette.position;
  const tools = Object.entries(dock.deployed).filter(([id, visible]) => visible && !['balance', 'burette'].includes(id))
    .map(([id]) => { const p = dock.positions[id] ?? instrumentHome(id as Parameters<typeof instrumentHome>[0]);
      return { x: p[0], z: p[2], radius: 1 }; });
  return benchObstacles(state.vessels, state.burners, [
    { x: balance[0], z: balance[2], radius: 1.4 },
    { x: burette[0], z: burette[2], radius: 1.15 },
    { x: burette[0], z: burette[2] + BURETTE_POST_Z, radius: Math.hypot(BURETTE_BASE_SIZE[0], BURETTE_BASE_SIZE[2]) / 2 }, ...tools,
    ...(state.instrumentRinse ? [{ x: state.instrumentRinse.anchor[0], z: state.instrumentRinse.anchor[2],
      radius: state.vessels[state.instrumentRinse.bottleId] ? rinseStationRadius(state.vessels[state.instrumentRinse.bottleId]) : 1 }] : []),
  ]);
}

function planPreparedIronCopper(vessel: VesselState, language: Language) {
  if (!hasPreparedIronCopperReactants(vessel)) return null;
  const program = getProgramById('fe_cuso4');
  return program ? planKnownContact(program, vessel, language) : null;
}

const BENCH_FULL = 'Bàn không còn chỗ trống phù hợp. Di chuyển hoặc cất bớt dụng cụ trước khi thêm.';

/** Explicit specimen replacement; supplying a stale ID must never create another vessel. */
function prepareStudioSpecimen(get: () => AppState, set: (patch: Partial<AppState>) => void,
  targetId: string | undefined, prefix: string, create: (shell: VesselState) => VesselState): string | null {
  const state = get();
  const target = targetId === undefined ? undefined : state.vessels[targetId];
  if (targetId && (state.pouringChemical?.targetId === targetId
    || state.inFlightPours.some(parcel => parcel.targetId === targetId || parcel.sourceId === targetId))) {
    set({ mixError: 'Chờ lần rót hiện tại kết thúc trước khi thay mẫu.' });
    return null;
  }
  if (targetId !== undefined && (!target || target.isLocked || target.isShattered || target.isSealed
    || target.id.startsWith('lesson_vessel_') || !['beaker', 'flask', 'test_tube', 'cylinder',
      'watch_glass', 'evaporating_dish', 'crucible', 'petri_dish'].includes(target.type))) {
    set({ mixError: 'Chọn bình mở, nguyên vẹn và không khóa để thay mẫu Studio.' });
    return null;
  }
  const id = targetId ?? `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const placement = target?.position ?? findBenchPosition('beaker', defaultVessels.beaker_1.capacity_ml, currentBenchObstacles(state));
  if (!placement) { set({ globalWarning: BENCH_FULL }); return null; }
  const shell: VesselState = { ...defaultVessels.beaker_1, id,
    position: placement,
    ...(target ? { type: target.type, capacity_ml: target.capacity_ml, rotationY: target.rotationY,
      rotationZ: target.rotationZ, name: target.name } : {}),
    effectHeatInput_W: 0, effectsEnvironment: undefined, wallCondensation: undefined,
    condensationMist: 0, evaporationRate_g_s: 0,
    effectSampleRevision: (target?.effectSampleRevision ?? 0) + 1 };
  try {
    const vessel = create(shell); // validate capacity/composition before any cleanup or mutation
    reactionSimulationEngine.stopReaction(id);
    programPlayer.stopProgram(id);
    kineticsEngine.reset(id);
    SimulationEngine.findManager(id)?.reset();
    vfxBus.emit('vessel:sample-reset', { vesselId: id });
    const live = get(); // finalizers may have written their last visual state
    const activeKinetics = { ...live.activeKinetics }, pendingReactions = { ...live.pendingReactions },
      dissolvingSubstances = { ...live.dissolvingSubstances };
    delete activeKinetics[id]; delete pendingReactions[id]; delete dissolvingSubstances[id];
    const vessels = { ...live.vessels, [id]: vessel };
    const materials = { inFlightPours: live.inFlightPours, spills: live.spills, wasteMass_g: live.wasteMass_g, wasteContents: live.wasteContents, workbenchEscapedGas_g: live.workbenchEscapedGas_g, surfaceWaterExchange: live.surfaceWaterExchange,
      pipetteSample: live.pipetteSample, toolContamination: live.toolContamination,
      burette: live.burette, titrationHistory: live.titrationHistory, physics: capturePhysicalLab() };
    persistHistorySnapshot('ADD_VESSEL', vessels, live.burners, 'Prepared virtual specimen', 'Chuẩn bị mẫu Studio', materials);
    persistLabState(vessels, live.burners, materials);
    set({ vessels, vesselIds: Object.keys(vessels), selectedVesselId: id, activeKinetics,
      pendingReactions, dissolvingSubstances, globalWarning: null, mixError: null,
      stirringVesselId: live.stirringVesselId === id ? null : live.stirringVesselId,
      canUndo: checkCanUndo(), canRedo: checkCanRedo() });
    return id;
  } catch (error) {
    set({ mixError: error instanceof Error ? error.message : String(error) });
    return null;
  }
}

export type Language = 'en' | 'vi';
export type SubstanceType = 'liquid' | 'solid' | 'gas';
export type LabMode = 'free' | 'guided' | 'strict';
export type CameraPreset = 'perspective' | 'top' | 'front' | 'side';
export type { SolidMorphology };

export const CHEMICALS = CHEMICAL_DATABASE;
export const getChemical = (formula: string) => findChemical(formula);
export { getSolidMorphology };

export function interpolateColorHex(hexA?: string, hexB?: string, t = 0): string {
  if (!hexA && !hexB) return '#38bdf8';
  if (!hexA) return hexB || '#38bdf8';
  if (!hexB) return hexA || '#38bdf8';
  const clampedT = Math.max(0, Math.min(1, t));
  const parseHex = (h: string) => {
    const clean = h.replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  };
  try {
    const [r1, g1, b1] = parseHex(hexA);
    const [r2, g2, b2] = parseHex(hexB);
    const r = Math.round(r1 + (r2 - r1) * clampedT);
    const g = Math.round(g1 + (g2 - g1) * clampedT);
    const b = Math.round(b1 + (b2 - b1) * clampedT);
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  } catch {
    return hexB || hexA || '#38bdf8';
  }
}

// Default initial state
const defaultVessels: Record<string, VesselState> = {
  'beaker_1': { 
    id: 'beaker_1', 
    name: 'Beaker 1 (100mL)', 
    type: 'beaker', 
    capacity_ml: 100,
    position: [-2, restingVesselHeight('beaker', 100), 0],
    rotationY: 0,
    isLocked: false,
    substances: [], 
    contents: [],
    volume: 0, 
    volume_ml: 0,
    mass_g: 0,
    density_g_ml: 1.0,
    temperature_c: 25,
    ph: 7.0,
    hasPrecipitate: false, 
    isBoiling: false, 
    hasGas: false,
    foam_ml: 0
  },
  'flask_1': { 
    id: 'flask_1', 
    name: 'Flask 1 (250mL)', 
    type: 'flask', 
    capacity_ml: 250,
    position: [2, restingVesselHeight('flask', 250), 0],
    rotationY: 0,
    isLocked: false,
    substances: [], 
    contents: [],
    volume: 0, 
    volume_ml: 0,
    mass_g: 0,
    density_g_ml: 1.0,
    temperature_c: 25,
    ph: 7.0,
    hasPrecipitate: false, 
    isBoiling: false, 
    hasGas: false,
    foam_ml: 0
  },
  'test_tube_1': {
    id: 'test_tube_1',
    name: 'Test Tube 1 (50mL)',
    type: 'test_tube',
    capacity_ml: 50,
    position: [4.2, restingVesselHeight('test_tube', 50), -2.5],
    rotationY: 0,
    isLocked: false,
    substances: [],
    contents: [],
    volume: 0,
    volume_ml: 0,
    mass_g: 0,
    density_g_ml: 1.0,
    temperature_c: 25,
    ph: 7.0,
    hasPrecipitate: false,
    isBoiling: false,
    hasGas: false,
    foam_ml: 0
  },
};

const DEFAULT_BURETTE: BuretteState = {
  id: 'burette_1', position: BURETTE_HOME, reagentFormula: 'NaOH', currentVolume_ml: 50,
  maxVolume_ml: 50, concentration_M: 0.1, isDispensing: false, flowRate_ml_s: 0.5,
};

function restoreBurette(saved?: BuretteState): BuretteState {
  const source = saved && typeof saved.id === 'string' && typeof saved.reagentFormula === 'string'
    && Array.isArray(saved.position) && saved.position.length === 3 && saved.position.every(Number.isFinite)
    && [saved.currentVolume_ml, saved.maxVolume_ml, saved.concentration_M, saved.flowRate_ml_s].every(Number.isFinite)
    && saved.currentVolume_ml >= 0 && saved.maxVolume_ml > 0 && saved.currentVolume_ml <= saved.maxVolume_ml
    && saved.concentration_M >= 0 && saved.flowRate_ml_s >= 0.1 && saved.flowRate_ml_s <= 2
    ? saved : DEFAULT_BURETTE;
  return { ...source, position: constrainBurettePosition(source.position), isDispensing: false };
}

export interface ActiveKineticsState {
  inductionElapsed_s?: number;
  unmetConditions?: string[];
  replayProgressBase?: number;
  surfaceReferenceMass_g?: number;
  surfaceReferenceMoles?: number;
  actualProgressRate_s?: number; // measured accepted progress/s, zero while awaiting heat
  rateModel?: 'metal_hcl';
  vesselId: string;
  reactionId?: string;
  startTime: number;
  duration: number;
  progress: number; // 0 to 1
  reactionName: string;
  equation: string;
  initialLiquidColor: string;
  targetLiquidColor: string;
  hasGas: boolean;
  gasColor?: string;
  hasPrecipitate: boolean;
  precipitateColor?: string;
  precipitateSubstance?: string;
  precipitateMorphology?: string;
  dissolvingReactants: string[];
  targetTemp: number;
  timeWarp?: {
    physical_s: number;
    note_vi?: string;
    note_en?: string;
  };
  program?: ReactionProgram;
  materialStages?: AluminumMaterialStage[];
  initialVesselBaseline?: VesselState;
  targetPrecipitateMass_g?: number;
}

export function extractDissolvingReactants(substances: string[], activeReactants?: string[]): string[] {
  if (!activeReactants || activeReactants.length === 0) {
    return [];
  }
  return substances.filter(s => {
    const chem = getChemical(s);
    if (!chem || chem.type !== 'solid') return false;
    return activeReactants.some(r => chemicalFormulaMatches(s, r));
  });
}

export interface PendingReactionState {
  vesselId: string;
  equation: string;
  requiredCondition: string;
  minTemp_c: number;
  reactants: string[];
}

export interface ToastInfo {
  id: string;
  message: string;
  type?: 'info' | 'warning' | 'success';
}

export type GameRunState = 'RUNNING' | 'PAUSED';

export interface AppState {
  pipetteSample: LiquidAliquot | null;
  setPipetteSample: (sample: LiquidAliquot | null) => void;
  commitPipetteTransfer: (change: { vessel: VesselState; sample: LiquidAliquot; withdrawal: boolean;
    kinetics?: ActiveKineticsState | null; mixResult?: MixResult | null; failureReason?: string }) => boolean;
  discardPipetteSample: () => boolean;
  language: Language;
  setLanguage: (lang: Language) => void;

  gameRunState: GameRunState;
  setGameRunState: (state: GameRunState) => void;

  globalWarning: string | null;
  setGlobalWarning: (warning: string | null) => void;

  toast: ToastInfo | null;
  showToast: (message: string, type?: 'info' | 'warning' | 'success') => void;
  hideToast: () => void;

  isPourTiltLocked: boolean;
  setPourTiltLocked: (locked: boolean) => void;

  // Lab Mode & Curriculum
  labMode: LabMode;
  setLabMode: (mode: LabMode) => void;
  activeExperimentId: string | null;
  setActiveExperimentId: (id: string | null) => void;
  activeStepIndex: number;
  selfConfirmedSteps: readonly number[];
  toggleStepConfirmation: (stepNumber: number) => void;
  setActiveStepIndex: (idx: number) => void;
  setupExperimentPreset: (experimentId: string, context?: 'practice' | 'observation') => void;
  experimentDifficulty: ExperimentDifficultyMode;
  setExperimentDifficulty: (mode: ExperimentDifficultyMode) => void;
  toolContamination: Record<string, string | null>;
  touchToolChemical: (tool: 'pipette' | 'stirring_rod' | 'spatula', chemical: string) => { isCrossContaminated: boolean };
  cleanTool: (tool: RinseTool) => { ok: boolean; message: string };
  instrumentRinse: RinseSession | null;
  tickInstrumentRinse: (frameDt: number) => void;
  cancelInstrumentRinse: () => void;
  examReport: GuidedExperimentReport | null;
  setExamReport: (report: GuidedExperimentReport | null) => void;

  // Presentation & Camera & Educational Lab Report
  isLabReportOpen: boolean;
  setLabReportOpen: (open: boolean) => void;
  isPresentationMode: boolean;
  setPresentationMode: (val: boolean) => void;
  isSimulationPaused: boolean;
  setSimulationPaused: (val: boolean) => void;
  cameraPreset: CameraPreset;
  setCameraPreset: (preset: CameraPreset) => void;
  cameraFocusPosition: [number, number, number] | null;
  setCameraFocusPosition: (pos: [number, number, number] | null) => void;

  cameraPanMode: boolean;
  setCameraPanMode: (active: boolean) => void;

  isScreenLocked: boolean;
  toggleScreenLock: () => void;
  setScreenLocked: (locked: boolean) => void;

  isPouring: boolean;
  setIsPouring: (isPouring: boolean) => void;

  stirringVesselId: string | null;
  setStirringVesselId: (id: string | null) => void;

  activeKinetics: Record<string, ActiveKineticsState>;
  pendingReactions: Record<string, PendingReactionState>;
  dissolvingSubstances: Record<string, Record<string, number>>; // vesselId -> substance -> fraction (0..1)
  tickSimulation: (dt: number) => void;
  tick: (dt: number) => void;

  // Workbench Grid & Tools
  snapToGrid: boolean;
  toggleSnapToGrid: () => void;
  activeTool: 'none' | 'thermometer' | 'ph_meter' | 'balance' | 'pipette' | 'stirring_rod' | 'spatula' | 'sponge';
  setActiveTool: (tool: 'none' | 'thermometer' | 'ph_meter' | 'balance' | 'pipette' | 'stirring_rod' | 'spatula' | 'sponge') => void;
  spatulaState: {
    chemical: string | null;
    mass_g: number;
    color: string;
  };
  setSpatulaScoop: (chemical: string | null, mass_g?: number, color?: string) => void;
  settleVesselMixture: (id: string) => Promise<void>;
  transferLiquidContinuous: (fromId: string, toId: string | null, delta_ml: number, dropPos?: [number, number, number]) => LiquidTransferReceipt;
  transferDrySolid: (fromId: string, toId: string, mass_g: number) => number;
  inFlightPours: PourParcel[];
  pourEpoch: number;
  releasePourLiquid: (parcel: Omit<PourParcel, 'sample' | 'releasedVolume_ml' | 'elapsed_s' | 'arrivedFraction' | 'agclSourceAttempt' | 'practiceSourceAttempt'>, volume_ml: number) => number;
  recordNeutralizationProbe: (tool: PracticeProbe) => boolean;
  placeConservationCup: (id: MassConservationCup) => boolean;
  recordConservationWeighing: (stage: WeighingStage) => boolean;
  advancePourTransport: (dt: number) => PourArrival[];

  // Environmental Mass Conservation & Workbench Spills
  spills: Record<string, SpillState>;
  wasteMass_g: number;
  wasteContents: VesselState['contents'];
  workbenchEscapedGas_g: Record<string, number>;
  surfaceWaterExchange?: SurfaceWaterExchange;
  addSpill: (pos: [number, number, number], volume_ml: number, substances: string[], color: string, sourceName?: string, actualMass_g?: number, contents?: VesselState['contents'], vesselId?: string, release?: OverflowRelease) => void;
  cleanSpills: () => void;
  cleanGlassDebris: (sourceVesselId?: string) => number;
  checkpointGlassDebris: () => void;
  wipeSpillAt: (pos: [number, number, number], radius?: number) => void;

  // Vessels
  vessels: Record<string, VesselState>;
  vesselIds: string[];
  setVesselState: (id: string, state: Partial<VesselState>, inventoryChange?: 'withdrawal') => void;
  addVessel: (type: VesselType, name?: string, preferredPosition?: readonly number[]) => void;
  duplicateVessel: (id: string) => void;
  removeVessel: (id: string) => void;
  toggleLockVessel: (id: string) => void;
  rotateVessel: (id: string, angleDeltaRad?: number) => void;
  focusVessel: (id: string) => void;
  shatterVessel: (id: string, reason?: string, kind?: 'fragmentation' | 'pressure') => void;
  replaceShatteredVessel: (id: string) => void;
  grindMortar: (id: string) => void;
  toggleStopcock: (id: string) => void;
  emptyVessel: (id: string) => boolean;
  cleanVesselStain: (id: string) => void;
  squirtWashBottle: (washBottleId: string, targetVesselId?: string) => void;
  invertVolumetricFlask: (id: string) => void;
  placeTestTubeInRack: (rackId: string, tubeId: string) => void;
  removeTestTubeFromRack: (rackId: string, tubeId: string) => void;
  toggleGripWithTongs: (tongsId: string, targetVesselId?: string) => void;
  toggleCondenserWater: (id: string) => void;
  setCondenserCooling: (id: string, patch: Partial<CondenserCoolingSettings>) => boolean;
  recoverFilterResidue: (sourceId: string, receiverId: string) => void;
  sealVessel: (id: string) => void;

  // Burners
  burners: Record<string, BurnerState>;
  burnerIds: string[];
  hoveredBurnerId: string | null;
  setHoveredBurnerId: (id: string | null) => void;
  selectedBurnerId: string | null;
  setSelectedBurnerId: (id: string | null) => void;
  cobaltGlassActive: boolean;
  toggleCobaltGlass: () => void;
  lastBurnerReaction: { burnerId: string; reaction: BurnerReactionSpec; timestamp: number } | null;
  addBurner: () => void;
  removeBurner: (id: string) => void;
  updateBurnerPosition: (id: string, pos: [number, number, number]) => void;
  toggleBurner: (id: string) => void;
  setBurnerIntensity: (id: string, intensity: number) => void;
  refillBurner: (id: string, amount_ml?: number) => boolean;
  applyChemicalToBurner: (burnerId: string, chemical: string, options?: { source?: 'drop' | 'quick' | 'spatula' }) => BurnerReactionSpec | null;
  clearBurnerReaction: (burnerId: string) => void;
  focusBurner: (id: string) => void;
  placeVesselOnBurner: (vesselId: string, burnerId?: string) => boolean;
  startFlameTest: (burnerId: string, element: string, duration_s?: number) => boolean;
  prepareStudioProgram: (programId: string, variant?: 'oxygen_foam', targetId?: string) => string | null;
  prepareStudioIceSample: (targetId?: string) => string | null;
  prepareStudioWaterSample: (targetId: string, temperature_c?: number) => string | null;
  prepareStudioMorphology: (type: string, targetId?: string) => string | null;
  setHotPlate: (id: string, options: { isOn?: boolean; setPoint_c?: number }) => boolean;
  placeOnHotPlate: (vesselId: string, plateId: string) => boolean;
  runStudioProgram: (vesselId: string) => boolean;
  igniteStudioSample: (vesselId: string) => boolean;
  seekStudioProgram: (vesselId: string, progress: number) => boolean;

  // Burette & Titration
  burette: BuretteState;
  updateBurette: (updates: Partial<BuretteState>) => void;
  serviceBurette: (action: 'fill' | 'discard', stockId?: BuretteStockId) => { volume_ml: number; problem?: string };
  toggleBuretteStopcock: () => void;
  dispenseBuretteDrop: (targetVesselId: string, initialAge_s?: number) => void;
  titrationHistory: readonly TitrationPoint[];
  clearTitrationHistory: (vesselId: string, runId?: string | null) => void;

  // Sidebars
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  setRightSidebarOpen: (open: boolean) => void;
  openVesselInfo: (id: string) => void;

  // Sound
  soundEnabled: boolean;
  toggleSound: () => void;

  // Dispenser / Dosage Modal
  pendingDispense: { chemical: string; targetVesselId: string } | null;
  setPendingDispense: (val: { chemical: string; targetVesselId: string } | null) => void;

  // Litmus & Stirring Tools
  activeLitmusVesselId: string | null;
  setActiveLitmusVesselId: (id: string | null) => void;
  stirVessel: (id: string) => void;

  // Interactive Drag & Pour
  isDraggingChemical: string | null;
  setIsDraggingChemical: (chem: string | null) => void;
  pouringChemical: AnimatedStockDose | null;
  stockDosePending: boolean;
  contactPour: (doseId?: number) => void;
  advancePourContact: (doseId: number, fraction: number, contacts?: import('../physical/stockTypes').StockContactBirth[]) => Promise<void>;
  triggerPour: (chemical: string, targetId: string, amount?: number) => void;
  beginSpatulaDose: (targetId: string) => boolean;
  clearPour: (doseId?: number) => void;

  vesselPourAnimation: { 
    fromId: string; 
    toId: string; 
    amount_ml: number;
    initialFromVolume_ml: number;
    initialToVolume_ml: number;
  } | null;
  startVesselPourAnimation: (fromId: string, toId: string) => void;
  updatePourVolumeProgress: (fromId: string, toId: string, progress: number) => void;
  finishVesselPourAnimation: () => Promise<void>;

  selectedVesselId: string | null;
  setSelectedVesselId: (id: string | null) => void;

  hoveredVesselId: string | null;
  setHoveredVesselId: (id: string | null) => void;

  nearestPourTargetId: string | null;
  setNearestPourTargetId: (id: string | null) => void;

  draggingVesselId: string | null;
  setDraggingVesselId: (id: string | null) => void;
  updateVesselPosition: (id: string, pos: [number, number, number]) => void;

  moveMode: boolean;
  setMoveMode: (active: boolean) => void;

  // History / Undo / Redo
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;

  // Mix Result & Simulation
  lastMixResult: MixResult | null;
  isMixing: boolean;
  mixError: string | null;

  timeScale: number;
  setTimeScale: (scale: number) => void;

  mixSubstances: (targetId: string, newChemical: string, addedVolume_ml?: number, onAccepted?: () => void,
    options?: { revealInspector?: boolean; doseId?: number; isFirstSlice?: boolean; isFinalSlice?: boolean }) => Promise<void>;
  pourVessel: (fromId: string, toId: string, customAmount_ml?: number, options?: { revealInspector?: boolean }) => Promise<void>;
  resetWorkbench: () => void;
}

// Initialize cache and try loading local saved state
initReactionCache();
const persisted = loadPersistedLabState();
experimentEngine.restoreContamination(persisted?.materials?.toolContamination);
if (persisted?.materials?.physics) restorePhysicalLab(persisted.materials.physics);
const initialBurette = restoreBurette(persisted?.materials?.burette);
const savedTitrationHistory = persisted?.materials?.titrationHistory;
const initialTitrationHistory = (Array.isArray(savedTitrationHistory) ? savedTitrationHistory : []).filter(point =>
  point && (!point.vesselId || typeof point.vesselId === 'string') && Number.isFinite(point.volumeAdded_ml) && point.volumeAdded_ml >= 0
    && (point.runId === undefined || point.runId === null || typeof point.runId === 'string')
    && (point.ph === null || Number.isFinite(point.ph)) && typeof point.color === 'string'
    && Number.isFinite(point.temperature_c) && Number.isFinite(point.timestamp));

// Preserve saved assembly heights so funnels remain aligned with their receivers.
const sanitizedVessels: Record<string, VesselState> = {};
const rawVessels = persisted?.vessels || defaultVessels;
for (const [k, v] of Object.entries(rawVessels)) {
  const density = v.density_g_ml || 1.0;
  const validPosition = Array.isArray(v.position) && v.position.length === 3 && v.position.every(Number.isFinite);
  const position: [number, number, number] = validPosition ? [...v.position] : [0, restingVesselHeight(v.type, v.capacity_ml), 0];
  if (Math.abs(position[1] + 0.135) < 1e-9 && !v.heldByTongsId && !v.physicalMotion)
    position[1] = restingVesselHeight(v.type, v.capacity_ml);
  sanitizedVessels[k] = {
    ...v,
    gasFlux: undefined, // Runtime receipt; never replay a saved last-frame pulse.
    density_g_ml: density,
    mass_g: v.mass_g !== undefined ? v.mass_g : Math.round((v.volume_ml || 0) * density * 100) / 100,
    foam_ml: v.foam_ml || 0,
    boilingIntensity: v.boilingIntensity || 0,
    position,
  };
}

shardManager.restoreLabSnapshot(persisted?.materials?.glassDebris, sanitizedVessels);

const defaultBurners: Record<string, BurnerState> = {
  'burner_1': {
    id: 'burner_1',
    position: [-5, LAB_PHYSICS.BURNER_SURFACE_Y, 2.5],
    isOn: false,
    intensity: 3,
    flameState: 'UNLIT',
    fuelLevel_ml: 120,
    maxFuel_ml: 150,
    heatRadius: 1.8,
    tempOutput_c: 25
  }
};

const sanitizedBurners: Record<string, BurnerState> = {};
const rawBurners = persisted?.burners && Object.keys(persisted.burners).length > 0 ? persisted.burners : defaultBurners;
for (const [k, b] of Object.entries(rawBurners)) {
  const intensity = b.intensity || 3;
  sanitizedBurners[k] = {
    ...b,
    flameEmission: undefined, // Monotonic timestamps are local to the current page session.
    activeReaction: undefined,
    intensity,
    flameState: b.flameState || (b.isOn ? (intensity === 1 ? 'LOW_FLAME' : (intensity >= 4 ? 'HIGH_FLAME' : 'MEDIUM_FLAME')) : 'UNLIT'),
    fuelLevel_ml: b.fuelLevel_ml !== undefined ? b.fuelLevel_ml : 120,
    maxFuel_ml: 150,
    heatRadius: 1.8,
    tempOutput_c: b.tempOutput_c || (b.isOn ? 320 + intensity * 45 : 25),
    position: [b.position[0], Math.abs(b.position[1] + 0.975) < 1e-9 ? LAB_PHYSICS.BURNER_SURFACE_Y : b.position[1], b.position[2]]
  };
}

let _lastSimulationCommitTime = 0;
let _pendingSimulationDt = 0;
let _stockDoseId = 0;

export const useAppStore = create<AppState>((set, get) => {
  let stirringSequence = 0;
  let lastSpillCheckpoint = -Infinity;
  let lastIronCheckpoint = -Infinity;
  const materials = (): LabMaterialSnapshot => {
    const s = get();
    return { inFlightPours: s.inFlightPours, spills: s.spills, wasteMass_g: s.wasteMass_g, wasteContents: s.wasteContents, workbenchEscapedGas_g: s.workbenchEscapedGas_g, surfaceWaterExchange: s.surfaceWaterExchange,
      pipetteSample: s.pipetteSample, toolContamination: s.toolContamination,
      burette: s.burette, titrationHistory: s.titrationHistory,
      glassDebris: shardManager.snapshot(), physics: capturePhysicalLab() };
  };
  const debounceSaveLocalState = (vessels: Record<string, VesselState>, burners: Record<string, BurnerState>) =>
    persistLabState(vessels, burners, materials());
  const pushHistorySnapshot = (action: Parameters<typeof persistHistorySnapshot>[0], vessels: Record<string, VesselState>,
    burners: Record<string, BurnerState>, en: string, vi: string, coalesceKey?: string) =>
    persistHistorySnapshot(action, vessels, burners, en, vi, materials(), coalesceKey);
  const spatulaDoses = new SpatulaDoseReservations();
  const returnSpatulaSample = (sample: SpatulaSample | null) => {
    if (!sample) return;
    set(state => ({ spatulaState: { ...sample,
      mass_g: sample.mass_g + (state.spatulaState.chemical === sample.chemical ? state.spatulaState.mass_g : 0) } }));
  };
  const waitForDoseResume = async (targetId: string, doseId: number | undefined, epoch: number) => {
    const waiting = (state: AppState) => {
      const target = state.vessels[targetId];
      return state.pourEpoch === epoch && state.isSimulationPaused && state.pouringChemical?.id === doseId
        && !!target && !target.isSealed && !target.isShattered;
    };
    while (waiting(get())) await new Promise<void>(resolve => {
      const stop = useAppStore.subscribe(state => { if (!waiting(state)) { stop(); resolve(); } });
    });
  };
  // A cancelled animation may still have a contacted resolver in flight.
  // Keep only its receiver stationary; do not cancel or replay its finite dose.
  const resolvingStockReceivers = new Map<number, string>();
  const doseSliceCounts = new Map<number, number>();
  const doseLastCheckpointAt = new Map<number, number>();
  const stockDoseBlocksRelocation = (state: AppState, updated: Record<string, VesselState>) => {
    const active = state.pouringChemical?.targetId;
    return (!!active && relocationMovesVessel(state.vessels, updated, active))
      || [...resolvingStockReceivers.values()].some(id => relocationMovesVessel(state.vessels, updated, id));
  };
  const stockDoseBlocksDrag = (state: AppState, id: string) => {
    const carried = moveCarriedVesselIds({ ...state, moveMode: true, draggingVesselId: id });
    return (!!state.pouringChemical && carried.has(state.pouringChemical.targetId))
      || [...resolvingStockReceivers.values()].some(targetId => carried.has(targetId));
  };
  const movingStockReceiver = (state: AppState, targetId: string) => !!state.draggingVesselId
    && moveCarriedVesselIds({ ...state, moveMode: true }).has(targetId);
  const animatedDoses = new AnimatedDoseQueue(
    async job => {
      resolvingStockReceivers.set(job.id, job.targetId);
      const epoch = get().pourEpoch;
      // Contact callbacks stop with the simulation clock. Jobs queued behind a
      // slow resolver must also wait, or pause would still add their matter.
      if (get().isSimulationPaused) await waitForDoseResume(job.targetId, job.id, epoch);
      const target = get().vessels[job.targetId];
      if (get().pourEpoch !== epoch || get().isSimulationPaused || get().pouringChemical?.id !== job.id || !target || target.isSealed || target.isShattered) return false;
      const receipt = stageStockContact(job.targetId, job.chemical, job.contacts);
      const sliceIndex = doseSliceCounts.get(job.id) ?? 0;
      doseSliceCounts.set(job.id, sliceIndex + 1);
      const liveDose = get().pouringChemical;
      const isFinalSlice = !liveDose || liveDose.id !== job.id
        || !liveDose.awaitingContact || liveDose.releasedAmount >= liveDose.amount - 1e-12;
      let accepted = false;
      try {
        await get().mixSubstances(job.targetId, job.chemical, job.amount, () => { accepted = true; }, {
          revealInspector: get().activeExperimentId !== IRON_COPPER_PRACTICE.id || !ironCopperReceipt(target),
          doseId: job.id,
          isFirstSlice: sliceIndex === 0,
          isFinalSlice,
        });
        return accepted;
      } catch (error) {
        // A later visual/resolver error cannot refund matter already committed.
        if (!accepted) throw error;
        if (get().pourEpoch === epoch) set({ mixError: error instanceof Error ? error.message : String(error) });
        return true;
      } finally {
        if (accepted) resolveStockContact(receipt);
        else if (receipt !== null) acknowledgeStockContacts([receipt]);
      }
    },
    error => set({ mixError: error instanceof Error ? error.message : String(error) }),
    (job, accepted) => {
      resolvingStockReceivers.delete(job.id);
      if (!accepted) get().clearPour(job.id);
      returnSpatulaSample(spatulaDoses.settle(job.id, job.amount, accepted));
    },
    busy => {
      if (!busy) resolvingStockReceivers.clear();
      set({ stockDosePending: busy });
    },
  );
  const invalidateStockDoses = () => {
    animatedDoses.reset(); spatulaDoses.clear();
    doseSliceCounts.clear(); doseLastCheckpointAt.clear();
    acknowledgeStockContacts(pendingStockContacts().map(contact => contact.id));
    set({ pouringChemical: null, isMixing: false, spatulaState: { chemical: null, mass_g: 0, color: '#cbd5e1' } });
  };
  let rinseSequence = 0;
  const finishInstrumentRinse = (clean: boolean, message: string) => {
    const session = get().instrumentRinse;
    if (!session) return;
    if (clean) experimentEngine.cleanTool(session.tool);
    set({ instrumentRinse: null, toolContamination: experimentEngine.getContaminatedTools() });
    const state = get();
    pushHistorySnapshot('RINSE', state.vessels, state.burners,
      clean ? 'Rinsed instrument with 5 mL water' : 'Stopped instrument rinse',
      clean ? uiText('Đã rửa dụng cụ bằng 5 mL nước') : 'Dừng rửa dụng cụ');
    set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
    debounceSaveLocalState(state.vessels, state.burners);
    useInstrumentStore.getState().notify(session.tool, message, clean);
  };
  // Push initial snapshot into history
  setTimeout(() => {
    // A user action may already have established history during startup.
    // Appending a delayed RESET then would make Undo restore the current state.
    if (getHistoryList().length > 0) return;
    const s = get();
    pushHistorySnapshot('RESET', s.vessels, s.burners, 'Initial laboratory setup', 'Khởi tạo phòng thí nghiệm ban đầu');
    set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
  }, 100);

  return {
    language: 'vi',
    setLanguage: (lang) => set({ language: lang }),

    gameRunState: 'RUNNING',
    setGameRunState: (state) => set({ gameRunState: state }),

    globalWarning: null,
    setGlobalWarning: (warning) => {
      if (warning) {
        get().showToast(warning, 'warning');
      } else {
        set({ globalWarning: null });
      }
    },

    toast: null,
    showToast: (message, type = 'info') => {
      const id = `${Date.now()}_${Math.random()}`;
      set({ toast: { id, message, type }, globalWarning: null });
      setTimeout(() => {
        const cur = get().toast;
        if (cur && cur.id === id) {
          set({ toast: null });
        }
      }, 3500);
    },
    hideToast: () => set({ toast: null }),

    isPourTiltLocked: false,
    setPourTiltLocked: (locked) => set({ isPourTiltLocked: locked }),

    labMode: 'free',
    setLabMode: (mode) => set({ labMode: mode }),
    activeExperimentId: null,
    setActiveExperimentId: id => set(state => {
      const selection = { activeExperimentId: id, activeStepIndex: 0, selfConfirmedSteps: [], examReport: null };
      const receiverId = IRON_COPPER_PRACTICE.receiverId;
      const sample = state.vessels[receiverId];
      if (id !== IRON_COPPER_PRACTICE.id || !sample || state.activeKinetics[receiverId]) return selection;
      const plan = planPreparedIronCopper(sample, state.language);
      return plan ? { ...selection, lastMixResult: plan.mixResult,
        activeKinetics: { ...state.activeKinetics, [receiverId]: plan.kinetics } } : selection;
    }),
    activeStepIndex: 0,
    selfConfirmedSteps: [],
    toggleStepConfirmation: (stepNumber) => set(state => {
      if (!state.activeExperimentId || !Number.isInteger(stepNumber) || stepNumber < 1) return state;
      const confirmed = state.selfConfirmedSteps;
      return { selfConfirmedSteps: confirmed.includes(stepNumber)
        ? confirmed.filter(number => number !== stepNumber)
        : [...confirmed, stepNumber] };
    }),
    setActiveStepIndex: (idx) => set({ activeStepIndex: idx }),
    experimentDifficulty: 'guided',
    setExperimentDifficulty: (mode) => set({ experimentDifficulty: mode }),
    toolContamination: experimentEngine.getContaminatedTools(),
    touchToolChemical: (tool, chemical) => {
      if (get().instrumentRinse?.tool === tool)
        finishInstrumentRinse(false, 'Dừng rửa vì dụng cụ vừa tiếp xúc mẫu; cần rửa lại.');
      const res = experimentEngine.touchChemical(tool, chemical);
      set({ toolContamination: experimentEngine.getContaminatedTools() });
      debounceSaveLocalState(get().vessels, get().burners);
      return { isCrossContaminated: res.isCrossContaminated };
    },
    instrumentRinse: null,
    cleanTool: (tool) => {
      const state = get();
      const reject = (message: string) => ({ ok: false, message });
      if (state.instrumentRinse) return reject('Đang rửa dụng cụ; chờ hoàn tất hoặc nhấn Dừng rửa.');
      if (state.isSimulationPaused) return reject('Tiếp tục mô phỏng trước khi rửa dụng cụ.');
      if (state.moveMode || state.draggingVesselId || useToolDockStore.getState().dragging) return reject('Tắt chế độ di chuyển trước khi rửa.');
      if (state.pouringChemical || state.stockDosePending || spatulaDoses.occupied || state.isMixing || state.isPouring)
        return reject('Chờ mẫu đang chuyển tiếp xúc hoặc kết thúc trước khi rửa.');
      if (tool === 'pipette' && pipetteHasRinseSample(state.pipetteSample))
        return reject('Nhả hết mẫu vào bình nhận trước khi rửa pipet.');
      if (tool === 'pipette' && useInstrumentStore.getState().hasPipettePresentation(state.pourEpoch))
        return reject('Chờ pipet chuyển mẫu xong trước khi rửa.');
      if (tool === 'spatula' && state.spatulaState.mass_g > 0)
        return reject('Chuyển hết mẫu rắn trước khi rửa thìa.');
      const bottles = Object.values(state.vessels).filter(bottle => !bottle.id.startsWith('lesson_vessel_')
        && isRinseWater(bottle) && bottle.volume_ml >= RINSE_VOLUME_ML
        && !state.inFlightPours.some(parcel => parcel.sourceId === bottle.id || parcel.targetId === bottle.id));
      const bottle = bottles.find(entry => entry.id === state.selectedVesselId) ?? bottles[0];
      if (!bottle) return reject(uiText('Cần bình rửa mở, không khóa, có ít nhất 5 mL nước cất nguyên chất trên bàn.'));
      const anchor = findBenchPosition('tool', 100, currentBenchObstacles(state), [0, LAB_PHYSICS.TABLE_SURFACE_Y, 3], rinseStationRadius(bottle));
      if (!anchor) return reject('Dọn một khoảng trống trên bàn để đặt khay rửa.');
      pushHistorySnapshot('RINSE', state.vessels, state.burners, 'Before instrument rinse', 'Trước khi rửa dụng cụ');
      set({ activeTool: 'none', ...(tool === 'stirring_rod' ? { stirringVesselId: null } : {}),
        instrumentRinse: { id: ++rinseSequence, tool, bottleId: bottle.id, epoch: state.pourEpoch,
          elapsed_s: 0, target_ml: RINSE_VOLUME_ML, dispensed_ml: 0, phase: 'positioning',
          anchor: [anchor[0], LAB_PHYSICS.TABLE_SURFACE_Y + 0.02, anchor[2]] },
        canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      return { ok: true, message: uiText('Đang tráng dụng cụ bằng 5 mL nước cất; nước đã dùng được thu vào chất thải.') };
    },
    tickInstrumentRinse: frameDt => {
      const state = get(), session = state.instrumentRinse;
      if (!session) return;
      if (session.epoch !== state.pourEpoch) { set({ instrumentRinse: null }); return; }
      if ((session.tool === 'pipette' && pipetteHasRinseSample(state.pipetteSample))
        || (session.tool === 'spatula' && state.spatulaState.mass_g > 0)) {
        finishInstrumentRinse(false, 'Dừng rửa vì dụng cụ đang giữ mẫu; nhả hết mẫu trước khi rửa lại.'); return;
      }
      const dt = simulationFrameDt(frameDt, state);
      if (dt <= 0) return;
      const step = advanceInstrumentRinse(session, state.vessels[session.bottleId], dt);
      set({ instrumentRinse: step.session,
        ...(step.bottle && step.sample ? {
          vessels: { ...state.vessels, [session.bottleId]: step.bottle },
          wasteMass_g: state.wasteMass_g + step.sample.mass_g,
          wasteContents: collectRinseWaste(state.wasteContents, step.sample),
        } : {}) });
      if (step.complete) finishInstrumentRinse(true, uiText('Đã rửa xong bằng 5 mL nước cất.'));
      else if (step.failed) finishInstrumentRinse(false, uiText('Đã dừng rửa: nguồn nước không còn hợp lệ. Dụng cụ vẫn cần rửa lại.'));
      else if (step.sample && Math.floor(step.session.elapsed_s * 4) > Math.floor(session.elapsed_s * 4))
        debounceSaveLocalState(get().vessels, get().burners);
    },
    cancelInstrumentRinse: () => {
      const session = get().instrumentRinse;
      if (session) finishInstrumentRinse(false,
        `Đã dừng rửa sau ${session.dispensed_ml.toFixed(2)} mL; dụng cụ vẫn cần rửa lại.`);
    },
    examReport: null,
    setExamReport: (report) => set({ examReport: report }),
    setupExperimentPreset: (experimentId: string, context = 'practice') => {
      const vessels: Record<string, VesselState> = {};
      const titration = ACID_BASE_TITRATION;
      const isAcidBaseTitration = experimentId === titration.id;
      const isTitrationPractice = isAcidBaseTitration && context === 'practice';
      const isPrecipitationPractice = experimentId === AGCL_PRACTICE.id && context === 'practice';
      const isNeutralizationPractice = experimentId === NEUTRALIZATION_PRACTICE.id && context === 'practice';
      const isConservationPractice = experimentId === MASS_CONSERVATION.id && context === 'practice';
      const isIronCopperLesson = experimentId === IRON_COPPER_PRACTICE.id;
      const isIronCopperPractice = isIronCopperLesson && context === 'practice';
      if (isAcidBaseTitration) {
        const acidMoles = titration.acidVolume_ml * titration.acidConcentration_M / 1000;
        const observationStockVolume_ml = 50;
        const baseMoles = observationStockVolume_ml * titration.concentration_M / 1000;
        vessels[titration.vesselId] = {
          id: titration.vesselId,
          name: 'Flask 1 (HCl)',
          type: 'flask',
          capacity_ml: titration.flaskCapacity_ml,
          position: [-1.4, restingVesselHeight('flask', titration.flaskCapacity_ml), 0],
          rotationY: 0,
          isLocked: false,
          substances: [titration.acidFormula],
          contents: [{ formula: titration.acidFormula, moles: acidMoles, mass_g: acidMoles * computeMolarMass(titration.acidFormula) }],
          ...(isTitrationPractice ? { acidBaseTitration: { sampleRevision: 0, delivered_ml: 0, otherTitrant_ml: 0 } } : {}),
          volume_ml: titration.acidVolume_ml,
          volume: titration.acidVolume_ml / titration.flaskCapacity_ml,
          mass_g: titration.acidVolume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 1.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (NaOH)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: [titration.reagentFormula],
          contents: [{ formula: titration.reagentFormula, moles: baseMoles, mass_g: baseMoles * computeMolarMass(titration.reagentFormula) }],
          volume_ml: observationStockVolume_ml,
          volume: observationStockVolume_ml / 250,
          mass_g: observationStockVolume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 13.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'golden_rain_synthesis') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (Pb(NO3)2)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Pb(NO3)2'],
          contents: [{ formula: 'Pb(NO3)2', moles: 0.00302, mass_g: 1.0 }],
          volume_ml: 40,
          volume: 40 / 250,
          mass_g: 40,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f1f5f9',
          temperature_c: 25,
          ph: 5.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (KI)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['KI'],
          contents: [{ formula: 'KI', moles: 0.00602, mass_g: 1.0 }],
          volume_ml: 40,
          volume: 40 / 250,
          mass_g: 40,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#fef08a',
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'co2_gas_evolution' || experimentId === 'co2_gas_production') {
        vessels['flask_1'] = {
          id: 'flask_1',
          name: 'Flask 1 (CaCO3)',
          type: 'flask',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['CaCO3'],
          contents: [{ formula: 'CaCO3', moles: 0.0999, mass_g: 10.0 }],
          volume_ml: 0,
          volume: 0,
          mass_g: 10,
          density_g_ml: 2.71,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: true,
          precipitateColor: '#ffffff',
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (HCl)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['HCl (dil)'],
          contents: [{ formula: 'HCl', moles: 0.0494, mass_g: 1.8 }],
          volume_ml: 40,
          volume: 40 / 250,
          mass_g: 40,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 1.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'iron_copper_redox' || isIronCopperLesson) {
        const volume_ml = isIronCopperLesson ? IRON_COPPER_PRACTICE.volume_ml : 50;
        const capacity_ml = isIronCopperLesson ? 100 : 250;
        const copperMoles = isIronCopperLesson ? volume_ml * IRON_COPPER_PRACTICE.concentration_M / 1000 : 0.04;
        const ironMass = isIronCopperLesson ? IRON_COPPER_PRACTICE.ironTarget_g : 5.6;
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (CuSO4)',
          type: 'beaker',
          capacity_ml,
          position: [-1.4, restingVesselHeight('beaker', capacity_ml), 0],
          rotationY: 0,
          isLocked: false,
          substances: ['CuSO4'],
          contents: [{ formula: 'CuSO4', moles: copperMoles,
            mass_g: isIronCopperLesson ? copperMoles * computeMolarMass('CuSO4') : 6.4 }],
          ...(isIronCopperPractice ? { ironCopperPractice: { sampleRevision: 0, enteredIron_g: 0 } } : {}),
          volume_ml,
          volume: volume_ml / capacity_ml,
          mass_g: volume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#0284c7',
          temperature_c: 25,
          ph: 4.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        if (!isIronCopperPractice) vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (Fe metal)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Fe'],
          contents: [{ formula: 'Fe', moles: ironMass / computeMolarMass('Fe'), mass_g: ironMass }],
          volume_ml: 0,
          volume: 0,
          mass_g: ironMass,
          density_g_ml: 7.87,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: true,
          precipitateColor: '#475569',
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === MASS_CONSERVATION.id) {
        // Preset: Beaker 1 on the analytical balance pan, Beaker 2 next to it
        const balance = useToolDockStore.getState().positions.balance ?? instrumentHome('balance');
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (BaCl2 on Balance)',
          type: 'beaker',
          capacity_ml: 100,
          position: balancePanVesselPosition(balance, 'beaker', 100),
          rotationY: 0,
          isLocked: false,
          substances: ['BaCl2'],
          contents: [{ formula: 'BaCl2', moles: 0.005, mass_g: 1.04 }],
          volume_ml: 25,
          volume: 25 / 100,
          mass_g: 25.8,
          density_g_ml: 1.03,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 6.8,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (Na2SO4)',
          type: 'beaker',
          capacity_ml: 100,
          position: [5.2, -0.135, -2.5],
          rotationY: 0,
          isLocked: false,
          substances: ['Na2SO4'],
          contents: [{ formula: 'Na2SO4', moles: 0.005, mass_g: 0.71 }],
          volume_ml: 25,
          volume: 25 / 100,
          mass_g: 25.8,
          density_g_ml: 1.03,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'catalytic_oxygen_prep') {
        vessels['flask_1'] = {
          id: 'flask_1',
          name: 'Flask 1 (H2O2)',
          type: 'flask',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['H2O2'],
          contents: [{ formula: 'H2O2', moles: 0.08, mass_g: 2.7 }],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#e2f1fc',
          temperature_c: 25,
          ph: 6.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (MnO2 Catalyst)',
          type: 'beaker',
          capacity_ml: 100,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['MnO2'],
          contents: [{ formula: 'MnO2', moles: 0.02, mass_g: 1.74 }],
          volume_ml: 0,
          volume: 0,
          mass_g: 1.74,
          density_g_ml: 5.0,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: true,
          precipitateColor: '#1e293b',
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'thermal_decomp_cuoh2') {
        // Pre-formed Cu(OH)2 in beaker placed on the burner gauze
        const bPos = get().burners['burner_1']?.position || [-3.0, -0.975, 0];
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker (Cu(OH)2 on Burner)',
          type: 'beaker',
          capacity_ml: 100,
          position: [bPos[0], bPos[1] + 2.49, bPos[2]],
          rotationY: 0,
          isLocked: false,
          substances: ['CuSO4', 'NaOH'],
          contents: [{ formula: 'Cu(OH)2', moles: 0.03, mass_g: 2.9 }],
          volume_ml: 35,
          volume: 35 / 100,
          mass_g: 35,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#bae6fd',
          temperature_c: 25,
          ph: 8.5,
          hasPrecipitate: true,
          precipitateColor: '#38bdf8',
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'redox_gas_cu_hno3') {
        vessels['flask_1'] = {
          id: 'flask_1',
          name: 'Flask 1 (Copper turnings)',
          type: 'flask',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Cu'],
          contents: [{ formula: 'Cu', moles: 0.05, mass_g: 3.2 }],
          volume_ml: 0,
          volume: 0,
          mass_g: 3.2,
          density_g_ml: 8.96,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: true,
          precipitateColor: '#b45309',
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (HNO3 conc)',
          type: 'beaker',
          capacity_ml: 100,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['HNO3 (conc)'],
          contents: [{ formula: 'HNO3 (conc)', moles: 0.3804, mass_g: 25 * 1.41 * 0.68 }],
          volume_ml: 25,
          volume: 25 / 100,
          mass_g: 25 * 1.41,
          density_g_ml: 1.4,
          foam_ml: 0,
          liquidColor: '#fecaca',
          temperature_c: 25,
          ph: 0.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'alkali_metal_water_na') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (H2O + Indicator)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['H2O', 'Phenolphthalein'],
          contents: [{ formula: 'H2O', moles: 2.775, mass_g: 50 - 0.00031832 }, { formula: 'Phenolphthalein', phase: 'aq', moles: 0.000001, mass_g: 0.00031832 }],
          volume_ml: 50,
          volume: 50 / 250,
          mass_g: 50,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#e2f1fc',
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (Sodium Na)',
          type: 'beaker',
          capacity_ml: 100,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Na'],
          contents: [{ formula: 'Na', moles: 0.1 / 22.990, mass_g: 0.1 }],
          volume_ml: 0,
          volume: 0,
          mass_g: 0.1,
          density_g_ml: 0.97,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          precipitateColor: '#cbd5e1',
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'acid_safety_dilution') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (Distilled Water)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['H2O'],
          contents: [{ formula: 'H2O', moles: 2.775, mass_g: 50.0 }],
          volume_ml: 50,
          volume: 50 / 250,
          mass_g: 50,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#e2f1fc',
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (H2SO4 conc)',
          type: 'beaker',
          capacity_ml: 100,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['H2SO4 (conc)'],
          contents: [{ formula: 'H2SO4 (conc)', moles: 0.3677, mass_g: 36.8 * 0.98 }],
          volume_ml: 20,
          volume: 20 / 100,
          mass_g: 36.8,
          density_g_ml: 1.84,
          foam_ml: 0,
          liquidColor: '#ef4444',
          temperature_c: 25,
          ph: 0.1,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === AGCL_PRACTICE.id) {
        const { sourceId, receiverId, volume_ml, concentration_M } = AGCL_PRACTICE;
        const moles = volume_ml / 1000 * concentration_M;
        const practiceReceipt = isPrecipitationPractice ? {
          attemptId: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          sampleRevision: 0, received_ml: 0, stirred_s: 0,
        } : undefined;
        vessels[sourceId] = {
          id: sourceId,
          name: 'Graduated Cylinder (AgNO3)',
          type: 'cylinder',
          capacity_ml: 100,
          position: [-1.4, restingVesselHeight('cylinder', 100), 0],
          rotationY: 0,
          isLocked: false,
          substances: ['AgNO3'],
          contents: [{ formula: 'AgNO3', moles, mass_g: moles * computeMolarMass('AgNO3') }],
          agclPractice: practiceReceipt,
          volume_ml,
          volume: volume_ml / 100,
          mass_g: volume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 6.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels[receiverId] = {
          id: receiverId,
          name: 'Beaker 1 (NaCl)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, restingVesselHeight('beaker', 250), 0],
          rotationY: 0,
          isLocked: false,
          substances: ['NaCl'],
          contents: [{ formula: 'NaCl', moles, mass_g: moles * computeMolarMass('NaCl') }],
          agclPractice: practiceReceipt,
          volume_ml,
          volume: volume_ml / 250,
          mass_g: volume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f1f5f9',
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === NEUTRALIZATION_PRACTICE.id) {
        const { sourceId, receiverId, volume_ml, concentration_M } = NEUTRALIZATION_PRACTICE;
        const moles = volume_ml * concentration_M / 1000;
        const temperature_c = useLabEnvironment.getState().conditions.temperature_c;
        const practiceReceipt = isNeutralizationPractice ? {
          attemptId: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          sampleRevision: 0, received_ml: 0,
        } : undefined;
        vessels[receiverId] = {
          id: receiverId,
          name: 'Beaker 1 (HCl 2M)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, restingVesselHeight('beaker', 250), 0],
          rotationY: 0,
          isLocked: false,
          substances: ['HCl (dil)'],
          contents: [{ formula: 'HCl', moles, mass_g: moles * computeMolarMass('HCl') }],
          neutralizationPractice: practiceReceipt,
          volume_ml,
          volume: volume_ml / 250,
          mass_g: volume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c,
          ph: 1.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels[sourceId] = {
          id: sourceId,
          name: 'Beaker 2 (NaOH 2M)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, restingVesselHeight('beaker', 250), 0],
          rotationY: 0,
          isLocked: false,
          substances: ['NaOH'],
          contents: [{ formula: 'NaOH', moles, mass_g: moles * computeMolarMass('NaOH') }],
          neutralizationPractice: practiceReceipt,
          volume_ml,
          volume: volume_ml / 250,
          mass_g: volume_ml,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c,
          ph: 13.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'zn_hcl_hydrogen_production') {
        vessels['test_tube_1'] = {
          id: 'test_tube_1',
          name: 'Test Tube 1 (Zinc Granules)',
          type: 'test_tube',
          capacity_ml: 50,
          position: [-1.2, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Zn'],
          contents: [{ formula: 'Zn', moles: 0.0306, mass_g: 2.0 }],
          volume_ml: 0,
          volume: 0,
          mass_g: 2.0,
          density_g_ml: 7.14,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: true,
          precipitateColor: '#94a3b8',
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (HCl dil)',
          type: 'beaker',
          capacity_ml: 100,
          position: [1.2, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['HCl (dil)'],
          contents: [{ formula: 'HCl', moles: 0.0302, mass_g: 1.1 }],
          volume_ml: 30,
          volume: 30 / 100,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 1.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'landolt_iodine_clock') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (KIO3 + Starch)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['KIO3', 'Starch'],
          contents: [
            { formula: 'KIO3', moles: 0.002, mass_g: 0.43 },
            { formula: 'Starch', moles: 0.000617, mass_g: 0.1 }
          ],
          volume_ml: 35,
          volume: 35 / 250,
          mass_g: 35,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 6.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (NaHSO3)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['NaHSO3'],
          contents: [{ formula: 'NaHSO3', moles: 0.00202, mass_g: 0.21 }],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 4.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'fe_kscn_chemical_equilibrium') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (FeCl3)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['FeCl3'],
          contents: [{ formula: 'FeCl3', moles: 0.003, mass_g: 0.49 }],
          volume_ml: 25,
          volume: 25 / 250,
          mass_g: 25,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f59e0b', // Amber/Yellow
          temperature_c: 25,
          ph: 2.2,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (KSCN)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['KSCN'],
          contents: [{ formula: 'KSCN', moles: 0.003, mass_g: 0.29 }],
          volume_ml: 25,
          volume: 25 / 250,
          mass_g: 25,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 7.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'copper_ammonia_deep_blue') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (CuSO4)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['CuSO4'],
          contents: [{ formula: 'CuSO4', moles: 0.015, mass_g: 2.4 }],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#2563eb', // Vivid Royal Blue
          temperature_c: 25,
          ph: 4.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (NH3 2M)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['NH3'],
          contents: [{ formula: 'NH3', moles: 0.06, mass_g: 1.02 }],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 0.98,
          foam_ml: 0,
          liquidColor: '#f0fdf4',
          temperature_c: 25,
          ph: 11.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'al_amphoteric_hydroxide') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (Al2(SO4)3)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Al2(SO4)3'],
          contents: [{ formula: 'Al2(SO4)3', moles: 0.00292, mass_g: 1.0 }],
          volume_ml: 25,
          volume: 25 / 250,
          mass_g: 25,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 3.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (NaOH 1M)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['NaOH'],
          contents: [{ formula: 'NaOH', moles: 0.04, mass_g: 1.6 }],
          volume_ml: 40,
          volume: 40 / 250,
          mass_g: 40,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 13.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'thiosulfate_acid_clock') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (Na2S2O3)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['Na2S2O3'],
          contents: [{ formula: 'Na2S2O3', moles: 0.00297, mass_g: 0.47 }],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 7.5,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (HCl dil)',
          type: 'beaker',
          capacity_ml: 100,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['HCl (dil)'],
          contents: [{ formula: 'HCl', moles: 0.02, mass_g: 0.73 }],
          volume_ml: 20,
          volume: 20 / 100,
          mass_g: 20,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 1.0,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      } else if (experimentId === 'permanganate_oxalate_redox') {
        vessels['beaker_1'] = {
          id: 'beaker_1',
          name: 'Beaker 1 (KMnO4 + H2SO4)',
          type: 'beaker',
          capacity_ml: 250,
          position: [-1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['KMnO4', 'H2SO4 (dil)'],
          contents: [
            { formula: 'KMnO4', moles: 0.00152, mass_g: 0.24 },
            { formula: 'H2SO4', moles: 0.005, mass_g: 0.49 }
          ],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#86198f', // Vivid Royal Purple
          temperature_c: 25,
          ph: 1.2,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        vessels['beaker_2'] = {
          id: 'beaker_2',
          name: 'Beaker 2 (H2C2O4)',
          type: 'beaker',
          capacity_ml: 250,
          position: [1.4, -0.135, 0],
          rotationY: 0,
          isLocked: false,
          substances: ['H2C2O4'],
          contents: [{ formula: 'H2C2O4', moles: 0.003, mass_g: 0.27 }],
          volume_ml: 30,
          volume: 30 / 250,
          mass_g: 30,
          density_g_ml: 1.0,
          foam_ml: 0,
          liquidColor: '#f8fafc',
          temperature_c: 25,
          ph: 1.3,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
      }
      const pendingReactions: Record<string, PendingReactionState> = {};
      const conservationAttempt = isConservationPractice
        ? (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`) : undefined;
      for (const id of Object.keys(vessels)) {
        vessels[id] = materializePresetInventory(vessels[id]);
        if (conservationAttempt) vessels[id].massConservationPractice = newMassConservationReceipt(vessels[id], conservationAttempt);
        const pending = findPendingReaction(vessels[id].substances, vessels[id].temperature_c, false, get().language);
        if (pending) pendingReactions[id] = { ...pending, vesselId: id };
      }
      shardManager.restoreSnapshot();
      invalidateStockDoses();
      useInstrumentStore.getState().clearPipettePresentations();
      useInstrumentStore.getState().clearBurettePresentations();
      const burette = get().burette;
      set({
        activeKinetics: {}, pendingReactions, dissolvingSubstances: {}, lastMixResult: null,
        inFlightPours: [], pourEpoch: get().pourEpoch + 1, isPouring: false,
        pipetteSample: null,
        instrumentRinse: null,
        ...(isPrecipitationPractice
          ? { stirringVesselId: null, ...(get().activeTool === 'stirring_rod' ? { activeTool: 'none' as const } : {}) } : {}),
        ...(isNeutralizationPractice ? { activeTool: 'none' as const, stirringVesselId: null } : {}),
        burette: {
          ...burette, isDispensing: false,
          ...(isTitrationPractice ? {
            reagentFormula: titration.reagentFormula,
            concentration_M: titration.concentration_M,
            currentVolume_ml: burette.maxVolume_ml,
          } : {}),
        },
        vessels,
        vesselIds: Object.keys(vessels),
        selectedVesselId: Object.keys(vessels)[0] || null,
        activeExperimentId: experimentId,
        activeStepIndex: 0,
        selfConfirmedSteps: [],
        examReport: null,
        spills: {}
      });
      if (isPrecipitationPractice || isNeutralizationPractice || isConservationPractice || isIronCopperPractice) {
        const prepared = get();
        pushHistorySnapshot('RESET', prepared.vessels, prepared.burners, 'Prepared the practice samples', 'Đã chuẩn bị mẫu thực hành');
        set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
        debounceSaveLocalState(prepared.vessels, prepared.burners);
      }
    },

    recordNeutralizationProbe: tool => {
      const state = get(), id = NEUTRALIZATION_PRACTICE.receiverId;
      const reading = useInstrumentStore.getState().practiceProbe;
      if (!reading || reading.tool !== tool || reading.epoch !== state.pourEpoch || state.activeTool !== tool
        || state.selectedVesselId !== id || state.isSimulationPaused || state.moveMode || state.draggingVesselId) return false;
      const receipt = captureNeutralizationProbe(state.vessels[id], reading, state.experimentDifficulty);
      if (!receipt) return false;
      const vessels = { ...state.vessels, [id]: { ...state.vessels[id], neutralizationPractice: receipt } };
      set({ vessels });
      pushHistorySnapshot('MEASURE', vessels, state.burners, 'Recorded probe reading', 'Đã ghi số đo của đầu dò');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(vessels, state.burners);
      return true;
    },

    placeConservationCup: id => {
      const state = get(), dock = useToolDockStore.getState();
      const { receiverId, sourceId } = MASS_CONSERVATION;
      if ((id !== receiverId && id !== sourceId) || state.activeExperimentId !== MASS_CONSERVATION.id
        || !massConservationCups(state.vessels) || state.moveMode || state.draggingVesselId || dock.dragging
        || state.isMixing || massConservationPourPending(state.inFlightPours)) return false;
      const vessel = state.vessels[id], balance = dock.positions.balance ?? instrumentHome('balance');
      const eligible = (cup: VesselState) => !cup.isLocked && !cup.heldByTongsId && !cup.isSealed;
      if (!eligible(vessel)) return false;
      const load = inspectBalanceLoad(state.vessels, balance);
      if (load.status !== 'loaded' && load.status !== 'empty') return false;
      const occupant = load.vessel;
      if (occupant?.id === id) return true;
      const cups = { ...state.vessels };
      if (occupant) {
        if (occupant.id !== receiverId && occupant.id !== sourceId || !eligible(occupant)) return false;
        const other = { ...state.vessels };
        delete other[id]; delete other[occupant.id];
        const parking = findBenchPosition(occupant.type, occupant.capacity_ml,
          currentBenchObstacles({ ...state, vessels: other }), vessel.position);
        if (!parking) return false;
        cups[occupant.id] = { ...occupant, position: parking, rotationZ: 0, physicalMotion: undefined };
      }
      cups[id] = { ...vessel, position: balancePanVesselPosition(balance, vessel.type, vessel.capacity_ml),
        rotationZ: 0, physicalMotion: undefined };
      const vessels = relocateVesselStocks(state.vessels, cups, moveCarriedVesselIds(state));
      if (relocationMovesLockedVessel(state.vessels, vessels) || stockDoseBlocksRelocation(state, vessels)) return false;
      set({ vessels, selectedVesselId: id });
      debounceSaveLocalState(vessels, state.burners);
      return true;
    },

    recordConservationWeighing: stage => {
      const state = get(), dock = useToolDockStore.getState();
      if ((stage !== 'before' && stage !== 'after') || state.activeExperimentId !== MASS_CONSERVATION.id
        || state.moveMode || state.draggingVesselId || dock.dragging || state.isMixing
        || massConservationPourPending(state.inFlightPours)) return false;
      const occupant = findBalanceOccupant(state.vessels, dock.positions.balance ?? instrumentHome('balance'));
      if (!occupant) return false;
      const instruments = useInstrumentStore.getState(), reading = instruments.balanceObservation;
      if (!currentBalanceObservation(reading, occupant, state.pourEpoch, instruments.balanceTare_g,
        dock.positions.balance ?? instrumentHome('balance'))) return false;
      const receipt = captureConservationWeighing(occupant, stage, instruments.balanceTare_g,
        state.vessels, state.experimentDifficulty, reading.value_g);
      if (!receipt) return false;
      const vessels = { ...state.vessels, [occupant.id]: { ...occupant, massConservationPractice: receipt } };
      set({ vessels });
      pushHistorySnapshot('MEASURE', vessels, state.burners, 'Recorded balance reading', 'Đã ghi số đọc trên cân');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(vessels, state.burners);
      return true;
    },

    isLabReportOpen: false,
    setLabReportOpen: (open) => set({ isLabReportOpen: open }),
    isPresentationMode: false,
    setPresentationMode: (val) => set({ isPresentationMode: val, leftSidebarOpen: !val, rightSidebarOpen: !val }),
    isSimulationPaused: false,
    setSimulationPaused: (val) => {
      set({ isSimulationPaused: val });
      if (val) debounceSaveLocalState(get().vessels, get().burners);
    },
    cameraPreset: 'perspective',
    setCameraPreset: (preset) => set({ cameraPreset: preset }),
    cameraFocusPosition: null,
    setCameraFocusPosition: (pos) => set({ cameraFocusPosition: pos }),

    cameraPanMode: false,
    setCameraPanMode: (active) => set({ cameraPanMode: active }),

    isScreenLocked: false,
    toggleScreenLock: () => set(s => ({ isScreenLocked: !s.isScreenLocked })),
    setScreenLocked: (locked) => set({ isScreenLocked: locked }),

    isPouring: false,
    setIsPouring: (isPouring: boolean) => set(s => s.isPouring === isPouring ? s : ({ isPouring })),

    stirringVesselId: null,
    setStirringVesselId: (id) => { stirringSequence++; set({ stirringVesselId: id }); },

    activeKinetics: {},
    pendingReactions: {},
    dissolvingSubstances: {},

    tickSimulation: (dt: number) => {
      const state = get();
      if (state.isSimulationPaused || !Number.isFinite(dt) || dt <= 0
        || !Number.isFinite(state.timeScale) || state.timeScale <= 0) return;
      const testFrame = typeof process !== 'undefined' && (process.env?.NODE_ENV === 'test' || !!process.env?.VITEST);
      if (!testFrame) {
        const frameNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
        _pendingSimulationDt += acceptedFrameSeconds(dt);
        if (frameNow - _lastSimulationCommitTime < 50) return;
        dt = _pendingSimulationDt;
        _pendingSimulationDt = 0;
      }

      const burners = Object.values(state.burners);
      const hasActiveKinetics = Object.keys(state.activeKinetics).length > 0;
      const heldSample = state.pipetteSample;
      const preparedSample = heldSample ? prepareAliquotContact(heldSample) : null;
      const hasAliquotReaction = !!preparedSample?.reactionProgramId && preparedSample.mass_g > 0;
      const hasPendingReactions = Object.keys(state.pendingReactions).length > 0;
      const anyBurnerOn = burners.some(b => b.isOn);
      const anyHotPlateOn = Object.values(state.vessels).some(v => v.type === 'hot_plate' && v.hotPlate?.isOn);
      const anyFlameEmission = burners.some(b => b.flameEmission !== undefined || b.activeReaction !== undefined);
      const environment = useLabEnvironment.getState().conditions;
      const anyVesselHot = Object.values(state.vessels).some(v => v.environment !== environment || Math.abs(v.temperature_c - environment.temperature_c) > 1e-5 || v.isBoiling || (v.evaporationRate_g_s ?? 0) > 0 || v.contents.some(item => item.phase === 'g' && item.moles > 1e-12));
      const anyFoam = Object.values(state.vessels).some(v => (v.foam_ml || 0) > 0
        || (v.hydrogenCombustion?.power_W ?? 0) > 0);
      const anyStopcockDraining = Object.values(state.vessels).some(
        v => v.type === 'separatory_funnel' && v.stopcockOpen && (v.volume_ml > 0 || (v.immiscibleOrganicVolume_ml || 0) > 0)
      );
      const anyFunnelFlow = Object.values(state.vessels).some(v => v.type === 'filter_funnel'
        && (v.volume_ml > 0 || v.isFiltrating || v.contents.some(item => solidContent(item) && item.location !== 'filter' && item.mass_g > 0)));
      const anyFuming = Object.values(state.vessels).some(v => (v.fumingIntensity || 0) > 0);
      const anyMist = Object.values(state.vessels).some(v => (v.condensationMist || 0) > 0);
      const anySurfaceExchange = Object.values(state.vessels).some(v => !v.id.startsWith('lesson_vessel_')
        && ((v.effectHeatInput_W ?? 0) > 0 || (v.thermalHeatingPower_W ?? 0) > 0 || supportsWaterSurface(v)
          || (v.wallCondensation?.inner_g ?? 0) + (v.wallCondensation?.outer_g ?? 0) > 0));
      const anyPhaseChange = Object.values(state.vessels).some(v => !state.activeKinetics[v.id]
        && !v.id.startsWith('lesson_vessel_') && (partitionLeadIodide(v, 1 / 60) !== null
          || partitionSodiumChloride(v, 1 / 60, vesselAgitation(v, state) > 0) !== null
          || partitionCalcite(v, 1 / 60, vesselAgitation(v, state) > 0) !== null
          || partitionBarite(v, 1 / 60) !== null || partitionCalciumHydroxide(v, 1 / 60) !== null
          || partitionSilverHalide(v, 1 / 60) !== null || partitionMagnesiumHydroxide(v, 1 / 60) !== null
          || stepPrecipitateOxidation(v, 1 / 60, vesselAgitation(v, state)).changed
          || stepHydrateTransitions(v, 1 / 60) !== null
          || stepSolidSublimation(v, 1 / 60) !== null
          || stepSolventExtraction(v, 1 / 60, vesselAgitation(v, state)) !== null));
      const anyAqueousChange = Object.values(state.vessels).some(v => projectAqueousSolution(v) !== null);
      const anyLiquidMotion = Object.values(state.vessels).some(v => hasVesselLiquidMotion(v) || vesselAgitation(v, state) > 0);

      // Fast exit if simulation state has no ongoing physical or chemical dynamics
      if (
        !hasActiveKinetics && !hasAliquotReaction && !Object.keys(state.spills).length
        && !Object.values(state.vessels).some(v => pourContactRemaining(v.recentPourContact) > 0) &&
        !Object.values(state.vessels).some(v => (v.inversionRemaining_s ?? 0) > 0) &&
        !hasPendingReactions && 
        !anyBurnerOn && !anyHotPlateOn && !anyFlameEmission &&
        !anyVesselHot && 
        !anyFoam && 
        !anyStopcockDraining && 
        !anyFuming && 
        !anyMist && !anySurfaceExchange && !state.inFlightPours.some(p => p.stage === 'surface')
        && !anyPhaseChange
        && !anyAqueousChange
        && !anyFunnelFlow && !anyLiquidMotion
      ) {
        return;
      }

      const scale = state.timeScale;
      // Frame input is capped before accumulation; do not discard accepted time again here.
      const effectiveDt = dt * scale;
      let vesselsUpdated = false;
      let burnersUpdated = false;
      const newVessels = { ...state.vessels };
      const funnelParcels: PourParcel[] = [];
      const condensationDrainages: ReturnType<typeof routeWaterVaporToWall>['wallDrainages'] = [];
      const newBurners = { ...state.burners };
      const newKinetics = { ...state.activeKinetics };
      const newPending = { ...state.pendingReactions };
      const newDissolving = { ...state.dissolvingSubstances };
      const vaporBudgets = new Map<string, number>();
      const vaporEnergyBudgets = new Map<string, number>();
      const vaporTemperatureBudgets = new Map<string, number>();
      const wallThermalHandoffs = new Map<string, { includedDryHeat_J: number; enabled: boolean }>();
      const surfaceByVessel = new Map<string, PourParcel[]>();
      for (const p of state.inFlightPours) if (p.stage === 'surface' && p.targetId) {
        const held = surfaceByVessel.get(p.targetId) ?? [];
        held.push(p); surfaceByVessel.set(p.targetId, held);
      }
      const surfaceUpdates = new Map<string, PourParcel | null>();
      let surfaceWaterExchange = state.surfaceWaterExchange ?? emptySurfaceWaterExchange();

      let completedPracticeStir = false;
      // Accept liquid motion once before any chemistry/contact projection.
      // Renderers and workers read this state and never advance a second clock.
      for (const [id, vessel] of Object.entries(newVessels)) {
        if (id.startsWith('lesson_vessel_')) continue;
        const agitation = vesselAgitation(vessel, state);
        const liquidMotion = advanceVesselLiquidMotion(vessel, effectiveDt, agitation);
        const assessed = vessel.agclPractice && agitation > 0 && rodIsImmersed(id)
          ? recordAgClStirring(vessel, effectiveDt) : vessel;
        if (assessed !== vessel) completedPracticeStir ||= assessed.agclPractice?.stirred_s === AGCL_PRACTICE.stirring_s;
        if (liquidMotion !== vessel.liquidMotion || assessed !== vessel) {
          newVessels[id] = { ...assessed, liquidMotion }; vesselsUpdated = true;
        }
      }

      // Consume once, then distribute one finite heat budget across all receivers.
      const heatByVessel_J = new Map<string, number>();
      for (const [bId, burner] of Object.entries(newBurners)) {
        if (!burner.isOn) {
          if (burner.flameEmission || burner.activeReaction) {
            newBurners[bId] = { ...burner, flameEmission: undefined, activeReaction: undefined };
            burnersUpdated = true;
          }
          continue;
        }
        const step = stepAlcoholBurner(burner, effectiveDt);
        const allocation = allocateBurnerHeat(burner, step.capturableHeat_J, Object.values(newVessels));
        for (const [id, energy] of allocation.energyByVessel_J) heatByVessel_J.set(id, (heatByVessel_J.get(id) ?? 0) + energy);
        newBurners[bId] = { ...step.burner,
          flameEmission: step.burner.isOn ? advanceFlameEmission(burner.flameEmission, effectiveDt, performance.now()) : undefined,
          activeReaction: step.burner.isOn ? advanceBurnerReaction(burner.activeReaction, effectiveDt) : undefined,
          deliveredHeat_J: (burner.deliveredHeat_J ?? 0) + allocation.deliveredHeat_J,
          heatLost_J: (burner.heatLost_J ?? 0) + step.energy_J - allocation.deliveredHeat_J };
        burnersUpdated = true;
      }

      for (const plate of Object.values(newVessels).filter(v => v.type === 'hot_plate')) {
        const step = stepHotPlate(plate, Object.values(newVessels), effectiveDt);
        newVessels[plate.id] = step.plate;
        if (step.plate !== plate) vesselsUpdated = true;
        for (const [id, energy] of step.energyByVessel_J) heatByVessel_J.set(id, (heatByVessel_J.get(id) ?? 0) + energy);
      }

      // One sample heat budget; the final partial flame still transfers its finite energy.
      for (const vId of Object.keys(newVessels)) {
        if (vId.startsWith('lesson_vessel_') || newVessels[vId].type === 'hot_plate') continue;
        const vesselEnvironment = newVessels[vId].effectsEnvironment
          ? { ...environment, ...newVessels[vId].effectsEnvironment } : environment;
        if (newVessels[vId].environment !== vesselEnvironment) vesselsUpdated = true;
        const v = ensureHeadspaceReference({ ...newVessels[vId], environment: vesselEnvironment });
        if (v.sealedHeadspace !== newVessels[vId].sealedHeadspace) vesselsUpdated = true;
        newVessels[vId] = v;
        const totalHeatingPower = (heatByVessel_J.get(vId) ?? 0) / effectiveDt
          + (v.isShattered ? 0 : Math.max(0, v.effectHeatInput_W ?? 0));

        const thermal = stepVesselThermal(v, effectiveDt, totalHeatingPower, undefined, surfaceByVessel.get(vId));
        wallThermalHandoffs.set(vId, { includedDryHeat_J: thermal.wallThermalDryCredit_J ?? 0,
          enabled: thermal.wallThermalEligible ?? false });
        let currentVol = thermal.volume_ml;
        let currentMass = thermal.mass_g;
        const evap_ml = thermal.evaporatedStep_g;
        const curTemp = thermal.temperature_c;
        const roundedTemp = curTemp; // Keep numerical precision; round only readouts.
        const isBoilingNow = thermal.isBoiling ?? false;
        const boilingIntensity = thermal.boilingIntensity ?? 0;


        // Real-World Mechanism: Evaporative Wall Staining & Residue Ring
        let currentStain = v.stainIntensity || 0;
        let stainColor = v.stainColor;
        let stainHeight = v.stainHeight;
        const nonvolatileSolute = v.contents.find(item => item.phase === 'aq' && item.mass_g > 0
          && !['H2O', 'HCl', 'HNO3', 'NH3', 'CH3COOH', 'C2H5OH'].some(formula => chemicalFormulaMatches(item.formula, formula)));
        if (evap_ml > 0.001 && nonvolatileSolute) {
          currentStain = Math.min(1.0, currentStain + 0.06 * (evap_ml / (currentVol + 0.5)));
          stainColor = getChemical(nonvolatileSolute.formula).color || v.liquidColor || '#f8fafc';
          stainHeight = Math.max(0.15, Math.min(0.85, v.volume_ml / v.capacity_ml));
        }

        // The equilibrium boiling solver has no metastable nucleation model.
        // Do not invent random surges or create spill inventory from a temperature flag.
        const isSuperheated = false;
        const bumpingSurge = false;

        // Acid/ammonia in water are not automatically visible aerosol clouds.
        // Dedicated finite gas-reaction effects own NH4Cl smoke/NO2 plumes.
        const fumingIntensity = 0;
        const fumingColor = '#f8fafc';

        const currentOrganicVol = v.immiscibleOrganicVolume_ml || 0;
        const currentFilterResidue = v.filterPaperResidue_g || 0;
        const currentFilterSubstance = v.filterPaperResidueSubstance;
        const isFiltrating = v.isFiltrating || false;

        // A nearby condenser cannot manufacture distilled water without a
        // connected vapor-transfer inventory. That coupling is not yet modeled.
        const pressurePatch = gasPressurePatch({ ...v, temperature_c: curTemp, volume_ml: currentVol, contents: thermal.contents });
        const currentPressure = pressurePatch.internalPressure_atm;
        const isExploded = v.isExplosion || false;
        const isShattered = v.isShattered || false;
        const shatterReason = v.shatterReason;
        // Failure pressure depends on vessel rating/geometry. A generic 2.5-atm
        // threshold is not evidence of mechanical rupture or combustion.

        const currentFoam = v.foam_ml ?? 0;

        if (
          thermal.thermalHeatingPower_W !== v.thermalHeatingPower_W ||
          thermal.thermalHeatingEnergy_J !== v.thermalHeatingEnergy_J ||
          thermal.thermalEnergyOutsideModel_J !== v.thermalEnergyOutsideModel_J ||
          thermal.thermalModelLimit !== v.thermalModelLimit ||
          roundedTemp !== v.temperature_c ||
          (thermal.evaporationRate_g_s ?? 0) !== (v.evaporationRate_g_s ?? 0) ||
          v.isBoiling !== isBoilingNow || 
          Math.abs(currentVol - v.volume_ml) > 1e-12 ||
          Math.abs(currentOrganicVol - (v.immiscibleOrganicVolume_ml || 0)) > 0.01 ||
          Math.abs(currentFoam - (v.foam_ml || 0)) > 0.01 ||
          currentStain !== v.stainIntensity ||
          isSuperheated !== v.isSuperheated ||
          bumpingSurge !== v.bumpingSurge ||
          fumingIntensity !== v.fumingIntensity ||
          isFiltrating !== v.isFiltrating ||
          pressurePatch.internalPressureModel !== v.internalPressureModel ||
          Math.abs((currentPressure ?? 0) - (v.internalPressure_atm ?? 0)) > 0.0001 ||
          Math.abs(currentFilterResidue - (v.filterPaperResidue_g || 0)) > 0.0001 ||
          isExploded !== v.isExplosion ||
          isShattered !== v.isShattered
        ) {
          newVessels[vId] = {
            ...newVessels[vId],
            temperature_c: roundedTemp,
            thermalHeatingPower_W: thermal.thermalHeatingPower_W,
            thermalHeatingEnergy_J: thermal.thermalHeatingEnergy_J,
            isBoiling: isBoilingNow,
            boilingIntensity,
            volume_ml: currentVol,
            immiscibleOrganicVolume_ml: currentOrganicVol,
            immiscibleOrganicColor: v.immiscibleOrganicColor,
            mass_g: currentMass,
            contents: thermal.contents ?? v.contents,
            evaporationRate_g_s: thermal.evaporationRate_g_s ?? 0,
            iceVolume_ml: thermal.iceVolume_ml,
            thermalEnergyOutsideModel_J: thermal.thermalEnergyOutsideModel_J,
            thermalModelLimit: thermal.thermalModelLimit,
            volume: Math.min(1.0, currentVol / v.capacity_ml),
            foam_ml: currentFoam,
            evaporated_ml: (v.evaporated_ml || 0) + evap_ml,
            thermalVaporEnthalpy_J: thermal.thermalVaporEnthalpy_J ?? v.thermalVaporEnthalpy_J,
            thermalVaporSensibleEnthalpy_J: thermal.thermalVaporSensibleEnthalpy_J ?? v.thermalVaporSensibleEnthalpy_J,
            stainIntensity: currentStain,
            stainColor,
            stainHeight,
            isSuperheated,
            bumpingSurge,
            fumingIntensity,
            fumingColor,
            isFiltrating,
            filterPaperResidue_g: currentFilterResidue,
            filterPaperResidueSubstance: currentFilterSubstance,
            ...pressurePatch,
            isExplosion: isExploded,
            isShattered,
            shatterReason
          };
          vesselsUpdated = true;
        }

        // Check if a pending reaction condition has now been reached by heating
        if (newPending[vId] && !newKinetics[vId]) {
          const pending = newPending[vId];
          if (curTemp >= pending.minTemp_c) {
            const heated = newVessels[vId];
            const plan = planConditionedContact(heated, state.language, (heatByVessel_J.get(vId) ?? 0) > 0);
            if (plan) {
              delete newPending[vId];
              newVessels[vId] = plan.vessel;
              newKinetics[vId] = plan.kinetics;
              vesselsUpdated = true;
            }
          }
        }
      }

      for (const id of Object.keys(newVessels)) {
        const source = newVessels[id];
        if (id.startsWith('lesson_vessel_') || !['filter_funnel', 'separatory_funnel'].includes(source.type)) continue;
        const receiver = selectFunnelReceiver(source, newVessels);
        const body = renderedVesselBody(source.id), bodyMatrix = body?.matrixWorld.clone();
        const up = bodyMatrix ? new Vector3(0, 1, 0).transformDirection(bodyMatrix.clone().invert()).toArray() : undefined;
        const flow = advanceFunnelFlow(source, null, effectiveDt, up);
        const sample = flow.released ?? flow.spill;
        const parcel = sample && flow.moved_ml > 0
          ? createFunnelParcel(source, receiver, prepareAliquotContact(sample, newKinetics[id]?.program?.id), flow.releaseDuration_s ?? effectiveDt, flow.discharge, bodyMatrix) : null;
        // Source withdrawal and parcel ownership commit together. A failed
        // trajectory must never remove material from the canonical inventory.
        if (flow.moved_ml > 0 && !parcel) continue;
        if (flow.moved_ml > 0 || source.contents.some(item => solidContent(item) && item.location !== 'filter' && item.mass_g > 0)
          || flow.source.isFiltrating !== source.isFiltrating || flow.source.flowStatus !== source.flowStatus) {
          newVessels[id] = flow.moved_ml > 0 ? { ...flow.source, flowStatus: 'Chất lỏng đã rời phễu, đang di chuyển.' } : flow.source;
          vesselsUpdated = true;
        }
        if (flow.moved_ml > 0) {
          funnelParcels.push(parcel!);
          const continued = continueReactionAfterOutflow(newKinetics[id], flow.source, state.language);
          delete newKinetics[id]; delete newDissolving[id]; delete newPending[id];
          if (continued) newKinetics[id] = continued;
        }
      }

      // 3. Advance active reaction kinetics, gas production, foam overflow
      for (const [vId, kinetics] of Object.entries(newKinetics)) {
        const v = newVessels[vId];
        if (!v) {
          delete newKinetics[vId];
          continue;
        }

        const previousProgress = kinetics.progress;
        const replayLimited = kinetics.program?.chemistry.kinetics?.model === 'heat_activated'
          || kinetics.program?.chemistry.species.some(s => s.role === 'reactant' && s.phase === 'g');
        const newProgress = advanceReaction(kinetics, v, effectiveDt, vesselAgitation(v, state) > 0,
          (heatByVessel_J.get(vId) ?? 0) > 0);
        if (kinetics.program || replayLimited) {
          kinetics.actualProgressRate_s = Math.max(0, newProgress - previousProgress) / effectiveDt;
        }
        kinetics.progress = newProgress;
        if (newProgress === previousProgress && kinetics.program?.id !== 'iodine_clock') {
          // An ineligible reaction must not replay its old baseline and restore
          // a removed catalyst/reagent. Thermal and gas sinks still step below.
          newVessels[vId] = { ...v, hasGas: false };
          vesselsUpdated = true;
          continue;
        }

        const rxId = (kinetics.reactionId || '').toLowerCase();

        const updatedFoam = v.foam_ml ?? 0;
        let programLedgerStep: Partial<VesselState> | undefined;

        // Dissolve solid reactants progressively (5x boost if finely pulverized in mortar)
        if (newProgress > previousProgress && kinetics.dissolvingReactants.length > 0) {
          if (!newDissolving[vId]) newDissolving[vId] = {};
          const dissolveRateMult = (v.isPulverized || v.precipitateMorphology === 'POWDER') ? 5.0 : 1.0;
          for (const sub of kinetics.dissolvingReactants) {
            newDissolving[vId][sub] = Math.min(1.0, (newDissolving[vId][sub] || 0) + (effectiveDt / kinetics.duration) * dissolveRateMult);
          }
        }

        // Continuous real-time precipitate mass accumulation & multi-stage redissolution
        let curPrecipAmount_g = v.precipitateAmount_g || 0;
        let activeHasPrecip = kinetics.hasPrecipitate;
        let activePrecipColor = kinetics.precipitateColor;
        let activePrecipSubstance = kinetics.precipitateSubstance || v.precipitateSubstance;
        let activePrecipMorphology = kinetics.precipitateMorphology || v.precipitateMorphology;

        // The chemistry ledger determines how much solid exists. A timeline
        // cannot invent a fixed 0.85 g or dissolve all hydroxide without excess reagent.
        if (kinetics.targetPrecipitateMass_g === undefined) {
          const solidMass = activePrecipSubstance
            ? v.contents.filter(item => item.formula === activePrecipSubstance && item.phase === 's')
              .reduce((sum, item) => sum + item.mass_g, 0)
            : 0;
          kinetics.targetPrecipitateMass_g = Math.max(0, solidMass || v.precipitateAmount_g || 0);
        }
        if (!kinetics.program && !kinetics.materialStages) {
          curPrecipAmount_g = kinetics.targetPrecipitateMass_g;
          activeHasPrecip = curPrecipAmount_g > 1e-12;
        }

        // Continuous or multi-stage liquid color progression
        let blendedColor = interpolateColorHex(kinetics.initialLiquidColor, kinetics.targetLiquidColor, newProgress);
        if (rxId.includes('iodine_clock') || rxId.includes('kio3+nahso3')) {
          // Even a legacy saved effect follows the present material. A clip
          // percentage cannot establish that iodine or starch exists.
          blendedColor = projectAqueousSolution(v)?.liquidColor ?? v.liquidColor ?? '#f8fafc';
        } else if (rxId.includes('kmno4_oxalic') || rxId.includes('kmno4+h2c2o4')) {
          // Autocatalytic Mn2+ sigmoid curve: slow start then rapid decolorization through rose to clear
          const sigmoidT = 1.0 / (1.0 + Math.exp(-12.0 * (newProgress - 0.52)));
          if (sigmoidT < 0.55) {
            blendedColor = interpolateColorHex(kinetics.initialLiquidColor || '#7e22ce', '#f472b6', sigmoidT / 0.55);
          } else {
            blendedColor = interpolateColorHex('#f472b6', kinetics.targetLiquidColor || '#f8fafc', (sigmoidT - 0.55) / 0.45);
          }
        } else if (rxId.includes('cuso4_nh3') || rxId === 'cuso4+nh3') {
          if (newProgress < 0.40) {
            blendedColor = interpolateColorHex(kinetics.initialLiquidColor || '#38bdf8', '#0284c7', newProgress / 0.40);
          } else {
            blendedColor = interpolateColorHex('#0284c7', kinetics.targetLiquidColor || '#1d4ed8', (newProgress - 0.40) / 0.60);
          }
        }

        if ((kinetics.program || kinetics.materialStages) && kinetics.initialVesselBaseline) {
          const xi = reactionReplayProgress(kinetics, newProgress);
          const ledgerStep = kinetics.materialStages
            ? applyAluminumMaterialProgress(kinetics.materialStages, kinetics.initialVesselBaseline, newVessels[vId], xi, effectiveDt)
            : applyProgramWithThermalSinks(kinetics.program!, kinetics.initialVesselBaseline, newVessels[vId], xi, effectiveDt);
          if (ledgerStep.gasReplayBlocked) {
            kinetics.progress = previousProgress; kinetics.actualProgressRate_s = 0;
            newKinetics[vId] = { ...kinetics };
            continue;
          }
          programLedgerStep = ledgerStep;
          if (newProgress > previousProgress) newVessels[vId] = { ...newVessels[vId], lastReactionId: kinetics.program?.id ?? rxId };
          const currentStepContents = ledgerStep.contents || kinetics.initialVesselBaseline.contents || [];
          const currentStepSubstances = Array.from(new Set(
            currentStepContents
              .filter(c => (c.moles || 0) > (kinetics.materialStages ? 1e-12 : 1e-6))
              .map(c => c.formula)
              .concat((ledgerStep.hasPrecipitate && ledgerStep.precipitateSubstance) ? [ledgerStep.precipitateSubstance] : [])
          ));

          curPrecipAmount_g = ledgerStep.precipitateAmount_g || 0;
          activeHasPrecip = ledgerStep.hasPrecipitate ?? false;
          if (ledgerStep.precipitateSubstance) activePrecipSubstance = ledgerStep.precipitateSubstance;
          if (ledgerStep.precipitateColor) activePrecipColor = ledgerStep.precipitateColor;

          const targetTurbidity = kinetics.program?.visual?.after?.turbidity ?? 0;
          const currentTurbidity = targetTurbidity * Math.min(1.0, newProgress / 0.4);

          newVessels[vId] = {
            ...newVessels[vId],
            contents: currentStepContents,
            stockMotion: ledgerStep.stockMotion ?? newVessels[vId].stockMotion,
            substances: currentStepSubstances.length > 0 ? currentStepSubstances : newVessels[vId].substances,
            mass_g: ledgerStep.mass_g ?? newVessels[vId].mass_g,
            programHeatApplied_J: ledgerStep.programHeatApplied_J,
            iceVolume_ml: ledgerStep.iceVolume_ml,
            thermalEnergyOutsideModel_J: ledgerStep.thermalEnergyOutsideModel_J,
            thermalModelLimit: ledgerStep.thermalModelLimit,
            volume_ml: ledgerStep.volume_ml ?? newVessels[vId].volume_ml,
            volume: ledgerStep.volume ?? newVessels[vId].volume,
            evaporated_ml: ledgerStep.evaporated_ml ?? newVessels[vId].evaporated_ml,
            thermalVaporEnthalpy_J: ledgerStep.thermalVaporEnthalpy_J ?? newVessels[vId].thermalVaporEnthalpy_J,
            thermalVaporSensibleEnthalpy_J: ledgerStep.thermalVaporSensibleEnthalpy_J ?? newVessels[vId].thermalVaporSensibleEnthalpy_J,
            evaporationRate_g_s: (newVessels[vId].evaporationRate_g_s ?? 0) + (ledgerStep.evaporationRate_g_s ?? 0),
            isBoiling: ledgerStep.isBoiling ?? newVessels[vId].isBoiling,
            boilingIntensity: ledgerStep.boilingIntensity ?? newVessels[vId].boilingIntensity,
            escapedGas_g: ledgerStep.escapedGas_g,
            ph: ledgerStep.ph ?? newVessels[vId].ph,
            phModel: ledgerStep.phModel,
            phReferenceTemperature_c: ledgerStep.phReferenceTemperature_c,
            temperature_c: ledgerStep.temperature_c ?? newVessels[vId].temperature_c,
            internalPressure_atm: ledgerStep.internalPressure_atm ?? newVessels[vId].internalPressure_atm,
            liquidColor: ledgerStep.liquidColor ?? blendedColor,
            turbidity: ledgerStep.turbidity ?? currentTurbidity,
            hasGas: (ledgerStep.hasGas ?? false) && (kinetics.rateModel === 'metal_hcl' || kinetics.actualProgressRate_s !== undefined
              ? newProgress > previousProgress && newProgress < 1 : newProgress < 0.95),
            gasColor: ledgerStep.gasColor || kinetics.gasColor,
            hasPrecipitate: activeHasPrecip && curPrecipAmount_g > 1e-12,
            precipitateColor: activePrecipColor,
            precipitateSubstance: activePrecipSubstance,
            precipitateMorphology: (ledgerStep.precipitateMorphology as any) || activePrecipMorphology,
            precipitateAmount_g: curPrecipAmount_g,
            foam_ml: updatedFoam
          };
          vesselsUpdated = true;
        } else {
          newVessels[vId] = {
            ...newVessels[vId],
            liquidColor: blendedColor,
            hasGas: kinetics.hasGas && newProgress < 0.95,
            gasColor: kinetics.gasColor,
            hasPrecipitate: activeHasPrecip && curPrecipAmount_g > 1e-12,
            precipitateColor: activePrecipColor,
            precipitateSubstance: activePrecipSubstance,
            precipitateMorphology: activePrecipMorphology,
            precipitateAmount_g: curPrecipAmount_g,
            foam_ml: updatedFoam
          };
          vesselsUpdated = true;
        }

        if (newProgress >= 1.0) {
          if ((kinetics.program || kinetics.materialStages) && kinetics.initialVesselBaseline) {
            const finalLedger = programLedgerStep!;
            const finalContents = finalLedger.contents || [];
            const finalSubstances = Array.from(new Set(
              finalContents
                .filter(c => (c.moles || 0) > (kinetics.materialStages ? 1e-12 : 1e-6))
                .map(c => c.formula)
                .concat((finalLedger.hasPrecipitate && finalLedger.precipitateSubstance) ? [finalLedger.precipitateSubstance] : [])
            ));
            newVessels[vId] = {
              ...newVessels[vId],
              contents: finalContents,
              stockMotion: finalLedger.stockMotion ?? newVessels[vId].stockMotion,
              substances: finalSubstances.length > 0 ? finalSubstances : newVessels[vId].substances,
              mass_g: finalLedger.mass_g ?? newVessels[vId].mass_g,
              escapedGas_g: finalLedger.escapedGas_g,
              ph: finalLedger.ph ?? newVessels[vId].ph,
              phModel: finalLedger.phModel,
              phReferenceTemperature_c: finalLedger.phReferenceTemperature_c,
              liquidColor: finalLedger.liquidColor || kinetics.targetLiquidColor,
              hasPrecipitate: finalLedger.hasPrecipitate ?? false,
              precipitateColor: finalLedger.precipitateColor || activePrecipColor,
              precipitateSubstance: finalLedger.precipitateSubstance || activePrecipSubstance,
              precipitateMorphology: (finalLedger.precipitateMorphology as any) || activePrecipMorphology,
              precipitateAmount_g: finalLedger.precipitateAmount_g,
              turbidity: finalLedger.turbidity ?? kinetics.program?.visual?.after?.turbidity ?? 0,
              hasGas: false,
              foam_ml: 0
            };
          } else {
            const remainingSubstances = [...new Set(newVessels[vId].contents
              .filter(item => item.moles > 1e-12 && item.mass_g > 0).map(item => item.formula))];
            const finalHasPrecip = curPrecipAmount_g > 1e-12;
            newVessels[vId] = {
              ...newVessels[vId],
              substances: remainingSubstances,
              liquidColor: kinetics.targetLiquidColor,
              hasPrecipitate: finalHasPrecip,
              precipitateColor: activePrecipColor,
              precipitateSubstance: activePrecipSubstance,
              precipitateMorphology: activePrecipMorphology,
              precipitateAmount_g: finalHasPrecip ? curPrecipAmount_g : 0,
              hasGas: false
            };
          }
          delete newKinetics[vId];
          delete newDissolving[vId];
        }
      }

      for (const id of Object.keys(newVessels)) {
        let vessel = newVessels[id];
        const escaped = projectEscapedGas(vessel);
        if (escaped) {
          vessel = newVessels[id] = { ...vessel, ...escaped };
          vesselsUpdated = true;
        }
        const sourceKinetics = state.activeKinetics[id];
        if (isSodiumWaterReaction(sourceKinetics?.reactionId) || vessel.hydrogenCombustion) {
          const contact = reactionSimulationEngine.getRuntime(id)?.customData;
          const combustion = stepHydrogenExhaustCombustion(vessel, state.vessels[id] ?? vessel, effectiveDt,
            isSodiumWaterReaction(sourceKinetics?.reactionId),
            sodiumExternalIgnition(vessel, state.burners, [contact?.x ?? 0, contact?.z ?? 0]),
            sodiumMetalMass(sourceKinetics?.initialVesselBaseline ?? vessel));
          if (combustion) {
            vessel = newVessels[id] = { ...vessel, hydrogenCombustion: combustion };
            vesselsUpdated = true;
          }
        }
        const foam = stepFoamInventory(vessel, state.vessels[id] ?? vessel, effectiveDt);
        if (foam) {
          vessel = newVessels[id] = { ...vessel, ...foam };
          vesselsUpdated = true;
        }
        const phase = !newKinetics[id] && !id.startsWith('lesson_vessel_') ? partitionLeadIodide(vessel, effectiveDt) : null;
        if (phase) {
          vessel = newVessels[id] = { ...vessel, ...phase };
          vesselsUpdated = true;
        }
        const saltPhase = !newKinetics[id] && !id.startsWith('lesson_vessel_')
          ? partitionSodiumChloride(vessel, effectiveDt, vesselAgitation(vessel, state) > 0) : null;
        if (saltPhase) {
          vessel = newVessels[id] = { ...vessel, ...saltPhase };
          vesselsUpdated = true;
        }
        const calcitePhase = !newKinetics[id] && !id.startsWith('lesson_vessel_')
          ? partitionCalcite(vessel, effectiveDt, vesselAgitation(vessel, state) > 0) : null;
        if (calcitePhase) {
          vessel = newVessels[id] = { ...vessel, ...calcitePhase };
          vesselsUpdated = true;
        }
        const baritePhase = !newKinetics[id] && !id.startsWith('lesson_vessel_')
          ? partitionBarite(vessel, effectiveDt) : null;
        if (baritePhase) {
          vessel = newVessels[id] = { ...vessel, ...baritePhase };
          vesselsUpdated = true;
        }
        const limePhase = !newKinetics[id] && !id.startsWith('lesson_vessel_')
          ? partitionCalciumHydroxide(vessel, effectiveDt) : null;
        if (limePhase) {
          vessel = newVessels[id] = { ...vessel, ...limePhase };
          vesselsUpdated = true;
        }
        if (!newKinetics[id] && !id.startsWith('lesson_vessel_')) {
          const oxStep = stepPrecipitateOxidation(vessel, effectiveDt, vesselAgitation(vessel, state));
          if (oxStep.changed) {
            vessel = newVessels[id] = { ...vessel, contents: oxStep.contents };
            vesselsUpdated = true;
          }
          const hydPatch = stepHydrateTransitions(vessel, effectiveDt);
          if (hydPatch) {
            vessel = newVessels[id] = { ...vessel, ...hydPatch };
            vesselsUpdated = true;
          }
          const subPatch = stepSolidSublimation(vessel, effectiveDt);
          if (subPatch) {
            vessel = newVessels[id] = { ...vessel, ...subPatch };
            vesselsUpdated = true;
          }
          const extPatch = stepSolventExtraction(vessel, effectiveDt, vesselAgitation(vessel, state));
          if (extPatch) {
            vessel = newVessels[id] = { ...vessel, ...extPatch };
            vesselsUpdated = true;
          }
        }
        const silverPhase = !newKinetics[id] && !id.startsWith('lesson_vessel_')
          ? partitionSilverHalide(vessel, effectiveDt) : null;
        if (silverPhase) {
          vessel = newVessels[id] = { ...vessel, ...silverPhase };
          vesselsUpdated = true;
        }
        const magnesiumPhase = !newKinetics[id] && !id.startsWith('lesson_vessel_')
          ? partitionMagnesiumHydroxide(vessel, effectiveDt) : null;
        if (magnesiumPhase) {
          vessel = newVessels[id] = { ...vessel, ...magnesiumPhase };
          vesselsUpdated = true;
        }
        const aqueous = projectAqueousSolution(vessel);
        if (aqueous) {
          newVessels[id] = { ...vessel, ...aqueous };
          vesselsUpdated = true;
        }
      }
      // All sources now exist: external heating, reaction heat and chemical
      // H2O(g). Advance each wall once, then share its remaining finite budget
      // between explicitly connected condensers and the external exhaust.
      for (const id of Object.keys(newVessels)) {
        let current = newVessels[id];
        if (id.startsWith('lesson_vessel_') || current.type === 'hot_plate') continue;
        const finalGas = projectEscapedGas(current);
        if (finalGas) current = { ...current, ...finalGas };
        current = { ...current, gasFlux: measureGasFlux(current, state.vessels[id] ?? current, effectiveDt) };
        const caps = surfaceByVessel.get(id) ?? [];
        const routed = routeWaterVaporToWall(current, state.vessels[id] ?? current, effectiveDt, wallThermalHandoffs.get(id), caps);
        for (const p of caps) surfaceUpdates.set(p.id, routed.surfaceCaps.find(next => next.id === p.id) ?? null);
        surfaceWaterExchange = addSurfaceWaterExchange(surfaceWaterExchange, routed.surfaceExchange);
        newVessels[id] = routed.vessel;
        vaporBudgets.set(id, routed.availableVapor_g);
        vaporEnergyBudgets.set(id, routed.availableVaporEnergy_J);
        vaporTemperatureBudgets.set(id, routed.availableVaporTemperatureMass_c_g);
        condensationDrainages.push(...routed.wallDrainages);
        vesselsUpdated = true;
      }
      const condensed = transferWaterCondensate(newVessels, vaporBudgets, effectiveDt, vaporEnergyBudgets);
      if (condensed !== newVessels) Object.assign(newVessels, condensed);
      for (const [id, vapor] of vaporBudgets) {
        const current = newVessels[id];
        const final = finalizeWaterVaporOutflow(current, state.vessels[id] ?? current, vapor, effectiveDt,
          vaporEnergyBudgets.get(id), vaporTemperatureBudgets.get(id));
        newVessels[id] = { ...final, ...projectAqueousSolution(final) };
      }
      const displacementOverflows: VfxEventMap['vessel:overflow'][] = [];
      for (const [id, current] of Object.entries(newVessels)) {
        if (id.startsWith('lesson_vessel_') || !canReceivePour(current) || Math.abs(current.rotationZ ?? 0) > 1e-6) continue;
        const drained = drainVesselOverflow(current, mobileSolidInventory(current, SimulationEngine.findManager(id)));
        if (!(drained.spill.volume_ml > 0)) continue;
        const retained = refreshFlowInventory(drained.vessel);
        const parcel = createOverflowParcel(retained, drained.spill, { duration_s: effectiveDt, sourceId: id, sourceName: current.name });
        if (!parcel) continue;
        newVessels[id] = { ...retained,
          outerWallCoating_ml: (retained.outerWallCoating_ml ?? 0) + (parcel.stage === 'overflow' ? parcel.sample.volume_ml : 0),
          outerWallCoatingMass_g: (retained.outerWallCoatingMass_g ?? 0) + (parcel.stage === 'overflow' ? parcel.sample.mass_g : 0) };
        const active = newKinetics[id];
        const continued = active?.initialVesselBaseline
          ? continueReactionAfterOutflow(active, newVessels[id], state.language) : active;
        delete newKinetics[id]; delete newPending[id]; delete newDissolving[id];
        if (continued) newKinetics[id] = continued;
        funnelParcels.push(parcel); vesselsUpdated = true;
        displacementOverflows.push({ vesselId: id, volume_ml: parcel.sample.volume_ml,
          color: parcel.sample.color, substances: parcel.sample.substances, angle: -(current.rotationY ?? 0), transported: true });
      }
      const kineticsCountChanged = Object.keys(newKinetics).length !== Object.keys(state.activeKinetics).length;
      for (const [id, vessel] of Object.entries(newVessels)) {
        if ((vessel.inversionRemaining_s ?? 0) > 0) {
          newVessels[id] = { ...vessel, inversionRemaining_s: vessel.isSealed && !vessel.isShattered
            ? Math.max(0, vessel.inversionRemaining_s! - effectiveDt) : 0 };
          vesselsUpdated = true;
        }
        if (vessel.recentPourContact?.remaining_s !== undefined && vessel.recentPourContact.remaining_s > 0) {
          newVessels[id] = { ...newVessels[id], recentPourContact: { ...vessel.recentPourContact,
            remaining_s: Math.max(0, vessel.recentPourContact.remaining_s - effectiveDt) } };
          vesselsUpdated = true;
        }
      }
      const thermallyUpdatedPours = get().inFlightPours.flatMap(p => surfaceUpdates.has(p.id)
        ? surfaceUpdates.get(p.id) ? [surfaceUpdates.get(p.id)!] : [] : [p]);
      const spillStep = stepWorkbenchSpills(get().spills, effectiveDt, environment), advancedSpills = spillStep.spills;
      const spillChanged = advancedSpills !== get().spills;
      const workbenchEscapedGas_g = { ...get().workbenchEscapedGas_g };
      for (const [formula, grams] of Object.entries(spillStep.escapedGas_g))
        workbenchEscapedGas_g[formula] = (workbenchEscapedGas_g[formula] ?? 0) + grams;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      // Cadence is gated before integration; never drop an integrated step.
      if (vesselsUpdated || burnersUpdated || kineticsCountChanged || advancedSpills !== get().spills) {
        _lastSimulationCommitTime = now;
        set({
          vessels: newVessels,
          inFlightPours: funnelParcels.length || condensationDrainages.length
            ? [...thermallyUpdatedPours, ...funnelParcels, ...createWallDrainageParcels(condensationDrainages, newVessels, effectiveDt)] : thermallyUpdatedPours,
          surfaceWaterExchange,
          // Preserve spills committed by reaction/shatter handlers during this tick.
          spills: advancedSpills,
          burners: newBurners,
          workbenchEscapedGas_g,
          activeKinetics: newKinetics,
          pendingReactions: newPending,
          dissolvingSubstances: newDissolving
        });
        if (surfaceUpdates.size) debounceSaveLocalState(get().vessels, get().burners);
        if (spillChanged && now - lastSpillCheckpoint >= 2000) {
          lastSpillCheckpoint = now;
          debounceSaveLocalState(get().vessels, get().burners);
        }
        const ironId = IRON_COPPER_PRACTICE.receiverId;
        const ironSample = newVessels[ironId];
        const ironCheckpoint = state.activeKinetics[ironId]?.program?.id === 'fe_cuso4' && !!ironCopperReceipt(ironSample)
          && ironSample.contents !== state.vessels[ironId]?.contents && (!newKinetics[ironId] || now - lastIronCheckpoint >= 350);
        if (ironCheckpoint) lastIronCheckpoint = now;
        if (completedPracticeStir || ironCheckpoint) debounceSaveLocalState(get().vessels, get().burners);
      }
      // Failure consumes the committed, already-reacted sample. Calling it
      // before the frame commit would restore the broken vessel's old contents.
      for (const event of displacementOverflows) vfxBus.emit('vessel:overflow', event);
      for (const [id, kinetics] of Object.entries(state.activeKinetics)) {
        const baseline = kinetics.initialVesselBaseline;
        if (isSodiumWaterReaction(kinetics.reactionId) && baseline
          && sodiumContactRegime(baseline) === 'disruptive'
          && sodiumMetalMass(get().vessels[id] ?? baseline) < sodiumMetalMass(baseline)) {
          get().shatterVessel(id, 'Sodium-water contact explosion (illustrative fragmentation model)', 'fragmentation');
        }
      }
      if (preparedSample && hasAliquotReaction && get().pipetteSample === heldSample) {
        set({ pipetteSample: evolveAliquotContact(preparedSample, effectiveDt) });
        debounceSaveLocalState(get().vessels, get().burners);
      }
    },
    tick: (dt: number) => {
      get().tickInstrumentRinse(dt);
      get().tickSimulation(dt);
    },

    snapToGrid: false,
    toggleSnapToGrid: () => set(s => ({ snapToGrid: !s.snapToGrid })),
    activeTool: 'none',
    setActiveTool: (tool) => {
      if (get().instrumentRinse?.tool === tool) {
        set({ globalWarning: 'Chờ rửa xong hoặc nhấn Dừng rửa trước khi sử dụng dụng cụ.' }); return;
      }
      if (!['none', 'sponge', 'balance'].includes(tool)) {
        const dock = useToolDockStore.getState();
        if (!dock.deployed[tool]) {
          const home = instrumentHome(tool as Parameters<typeof instrumentHome>[0]);
          const placement = findBenchPosition('tool', 100, currentBenchObstacles(get()), home);
          if (!placement) { set({ globalWarning: BENCH_FULL }); return; }
          useToolDockStore.setState({ positions: { ...dock.positions, [tool]: [placement[0], home[1], placement[2]] },
            deployed: { ...dock.deployed, [tool]: true } });
        }
      }
      set({ activeTool: tool });
    },
    spatulaState: {
      chemical: null,
      mass_g: 0,
      color: '#cbd5e1',
    },
    setSpatulaScoop: (chemical, mass_g, color = '#cbd5e1') => {
      if (spatulaDoses.occupied || get().instrumentRinse?.tool === 'spatula') {
        set({ mixError: get().instrumentRinse?.tool === 'spatula'
          ? 'Chờ rửa xong hoặc nhấn Dừng rửa trước khi lấy mẫu mới.'
          : 'Chờ mẫu trên thìa tiếp xúc hoặc kết thúc lần chuyển trước khi lấy mẫu mới.' });
        return;
      }
      set({
        spatulaState: {
          chemical,
          mass_g: chemical ? (mass_g !== undefined ? mass_g : (chemical === 'Na' ? 0.1 : 0.5)) : 0,
          color: chemical ? color : '#cbd5e1',
        },
      });
    },

    // Environmental Spills & Cleanup
    spills: persisted?.materials?.spills ?? {},
    wasteMass_g: persisted?.materials?.wasteMass_g ?? 0,
    wasteContents: persisted?.materials?.wasteContents ?? [],
    workbenchEscapedGas_g: persisted?.materials?.workbenchEscapedGas_g ?? {},
    surfaceWaterExchange: persisted?.materials?.surfaceWaterExchange ?? emptySurfaceWaterExchange(),
    pipetteSample: persisted?.materials?.pipetteSample ?? null,
    setPipetteSample: sample => {
      if (useInstrumentStore.getState().hasPipettePresentation(get().pourEpoch)) {
        set({ globalWarning: 'Chờ pipet chuyển mẫu xong trước khi đổi lượng mẫu đang giữ.' }); return;
      }
      if (get().instrumentRinse?.tool === 'pipette' && pipetteHasRinseSample(sample)) get().cancelInstrumentRinse();
      set({ pipetteSample: sample ? prepareAliquotContact(sample) : null });
      debounceSaveLocalState(get().vessels, get().burners);
    },
    commitPipetteTransfer: ({ vessel, sample, withdrawal, kinetics, mixResult, failureReason }) => {
      const previous = get(), original = previous.vessels[vessel.id], held = previous.pipetteSample;
      if (!original || original.isShattered || original.isSealed || original.isLocked
        || previous.isSimulationPaused || previous.moveMode || previous.draggingVesselId
        || (withdrawal && pipetteHasRinseSample(held))
        || !useInstrumentStore.getState().canQueuePipettePresentation(previous.pourEpoch)) return false;
      const volume = withdrawal ? sample.volume_ml : (held?.volume_ml ?? 0) - sample.volume_ml;
      if (!Number.isFinite(volume) || volume <= 0 || volume > 10
        || !Number.isFinite(sample.mass_g) || sample.mass_g < 0
        || !Number.isFinite(sample.volume_ml) || sample.volume_ml < 0 || sample.volume_ml > 10
        || sample.contents.some(row => !Number.isFinite(row.mass_g) || row.mass_g < 0
          || !Number.isFinite(row.moles) || row.moles < 0)) return false;
      if (!failureReason && !makePipettePresentation({ target: original, epoch: previous.pourEpoch,
        direction: withdrawal ? 'aspirate' : 'dispense', volume_ml: volume,
        before: { volume_ml: held?.volume_ml ?? 0, color: held?.color ?? null },
        after: { volume_ml: sample.volume_ml, color: sample.volume_ml > 0 ? sample.color : null },
      }, 1)) return false;
      if (get().instrumentRinse?.tool === 'pipette') get().cancelInstrumentRinse();
      set(s => {
        const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions }, dissolvingSubstances = { ...s.dissolvingSubstances };
        const continued = withdrawal ? continueReactionAfterOutflow(s.activeKinetics[vessel.id], vessel, s.language) : kinetics;
        delete activeKinetics[vessel.id]; delete pendingReactions[vessel.id]; delete dissolvingSubstances[vessel.id];
        if (continued) activeKinetics[vessel.id] = continued;
        else {
          const pending = findPendingReaction(vessel.substances, vessel.temperature_c, false, s.language);
          if (pending) pendingReactions[vessel.id] = { ...pending, vesselId: vessel.id };
        }
        return { vessels: { ...s.vessels, [vessel.id]: { ...vessel, ...projectAqueousSolution(vessel) } },
          pipetteSample: sample.volume_ml === 0 && sample.mass_g === 0 ? null : sample, activeKinetics, pendingReactions, dissolvingSubstances,
          ...(mixResult !== undefined ? { lastMixResult: mixResult } : {}) };
      });
      if (!withdrawal && failureReason) get().shatterVessel(vessel.id, failureReason);
      if (!failureReason) useInstrumentStore.getState().enqueuePipettePresentation({
        target: original, epoch: previous.pourEpoch, direction: withdrawal ? 'aspirate' : 'dispense', volume_ml: volume,
        before: { volume_ml: held?.volume_ml ?? 0, color: held?.color ?? null },
        after: { volume_ml: sample.volume_ml, color: sample.volume_ml > 0 ? sample.color : null },
      });
      debounceSaveLocalState(get().vessels, get().burners);
      return true;
    },
    discardPipetteSample: () => {
      const state = get(), sample = state.pipetteSample;
      if (!sample || state.isSimulationPaused || state.moveMode || state.instrumentRinse?.tool === 'pipette'
        || useInstrumentStore.getState().hasPipettePresentation(state.pourEpoch)
        || !Number.isFinite(sample.mass_g) || sample.mass_g < 0 || !Number.isFinite(sample.volume_ml) || sample.volume_ml < 0
        || sample.contents.some(row => !Number.isFinite(row.mass_g) || row.mass_g < 0
          || !Number.isFinite(row.moles) || row.moles < 0)) return false;
      pushHistorySnapshot('DISCARD', state.vessels, state.burners, 'Before collecting pipette contents', 'Trước khi thu gom mẫu pipet');
      // A held aliquot may include distinct suspended solids and organic layers.
      // Keep every row's provenance instead of merging them as rinse water.
      set({ pipetteSample: null, wasteMass_g: state.wasteMass_g + sample.mass_g,
        wasteContents: [...state.wasteContents, ...sample.contents.map(row => ({ ...row, location: 'bulk' as const }))] });
      const updated = get();
      pushHistorySnapshot('DISCARD', updated.vessels, updated.burners, 'Collected pipette contents as waste', 'Thu gom mẫu pipet vào chất thải');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(updated.vessels, updated.burners);
      return true;
    },
    addSpill: (pos, volume_ml, substances, color, sourceName, actualMass_g, contents, vesselId, release) => {
      const state = get();
      // A nearby puddle does not prove that liquid crossed this vessel's rim.
      // Only finite-overflow callers explicitly name that receiver.
      const liveReceiver = vesselId ? state.vessels[vesselId] : undefined;
      if (release?.retainedReceiver && release.retainedReceiver.id !== liveReceiver?.id) return;
      const overflowingVessel = release?.retainedReceiver ?? liveReceiver;

      if (overflowingVessel && !overflowingVessel.isShattered && volume_ml > 0) {
        const parcel = createOverflowParcel(overflowingVessel, { volume_ml,
          mass_g: actualMass_g ?? (contents?.length ? contents.reduce((sum, c) => sum + c.mass_g, 0) : volume_ml),
          temperature_c: release?.temperature_c ?? overflowingVessel.temperature_c ?? useLabEnvironment.getState().conditions.temperature_c,
          color: color || overflowingVessel.liquidColor || '#f8fafc', optics: release?.optics,
          substances, contents: contents ?? [] }, { ...release, sourceName });
        if (!parcel) return;
        set({ inFlightPours: [...state.inFlightPours, parcel],
          ...(parcel.stage === 'overflow' || release?.retainedReceiver ? { vessels: { ...state.vessels, [overflowingVessel.id]: {
            ...overflowingVessel,
            ...(parcel.stage === 'overflow' ? { outerWallCoating_ml: (overflowingVessel.outerWallCoating_ml ?? 0) + parcel.sample.volume_ml,
              outerWallCoatingMass_g: (overflowingVessel.outerWallCoatingMass_g ?? 0) + parcel.sample.mass_g } : {}) } } } : {}) });
        vfxBus.emit('vessel:overflow', { vesselId: overflowingVessel.id, volume_ml, color: parcel.sample.color,
          substances, angle: -(overflowingVessel.rotationY ?? 0), transported: true });
        debounceSaveLocalState(get().vessels, get().burners);
        return;
      }

      const previous = state.spills;
      const deposition = overflowingVessel && !overflowingVessel.isShattered && volume_ml > 0
        ? overflowLandingPosition(overflowingVessel) : pos;
      const spills = mergeWorkbenchSpill(previous, deposition, volume_ml, substances, color, sourceName, actualMass_g, contents,
        release?.temperature_c ?? useLabEnvironment.getState().conditions.temperature_c, release?.optics);
      if (spills === previous) return;
      set({ spills });
      if (overflowingVessel && !overflowingVessel.isShattered && volume_ml > 0) {
        vfxBus.emit('vessel:overflow', {
          vesselId: overflowingVessel.id,
          volume_ml,
          color: color || overflowingVessel.liquidColor || '#38bdf8',
          substances,
          angle: overflowingVessel.rotationY || 0,
        });
      }
      ppeService.handleChemicalSplash(substances, color);
      debounceSaveLocalState(get().vessels, get().burners);
    },
    cleanSpills: () => {
      const currentSpills = Object.values(get().spills);
      if (currentSpills.length === 0) return;
      const collected = collectSpillWaste(get().wasteContents, currentSpills);
      labSound.playSpongeWipe();
      set(s => ({
        spills: {},
        wasteMass_g: (s.wasteMass_g || 0) + collected.addedMass_g,
        wasteContents: collected.contents
      }));
      debounceSaveLocalState(get().vessels, get().burners);
    },
    wipeSpillAt: (pos: [number, number, number], radius: number = 0.55) => {
      const state = get();
      const currentSpills = Object.values(state.spills);
      if (currentSpills.length === 0) return;

      let cleanedAny = false;
      const cleanedSpills: SpillState[] = [];
      const newSpills = { ...state.spills };

      for (const sp of currentSpills) {
        const patch = collectSpillPatch(sp, pos, radius);
        if (patch) {
          cleanedAny = true;
          cleanedSpills.push(patch.collected);
          if (patch.remaining) newSpills[sp.id] = patch.remaining;
          else delete newSpills[sp.id];
        }
      }

      if (cleanedAny) {
        const collected = collectSpillWaste(state.wasteContents, cleanedSpills);
        labSound.playSpongeWipe();
        useLabSkillsStore.getState().recordAction('spill_clean');
        set(s => ({
          spills: newSpills,
          wasteMass_g: (s.wasteMass_g || 0) + collected.addedMass_g,
          wasteContents: collected.contents
        }));
        debounceSaveLocalState(get().vessels, get().burners);
      }
    },

    checkpointGlassDebris: () => debounceSaveLocalState(get().vessels, get().burners),
    cleanGlassDebris: (sourceVesselId) => {
      const count = shardManager.collectSettledShards(sourceVesselId);
      const vi = get().language !== 'en';
      get().showToast(count > 0
        ? (vi ? `Đã dùng chổi/hót rác thu gom ${count} mảnh kính đã rơi.` : `Swept ${count} landed glass fragments into a sharps container.`)
        : (vi ? 'Không có mảnh kính đã rơi trong phạm vi thu gom.' : 'No landed glass fragments in this collection scope.'), 'info');
      if (count > 0) debounceSaveLocalState(get().vessels, get().burners);
      return count;
    },

    vessels: sanitizedVessels,
    vesselIds: Object.keys(sanitizedVessels),
    setVesselState: (id, state, inventoryChange) => {
      if (get().instrumentRinse?.bottleId === id && Object.keys(state).some(key =>
        ['position', 'rotationY', 'rotationZ', 'type', 'isSealed', 'isShattered', 'isLocked',
          'contents', 'substances', 'mass_g', 'volume_ml'].includes(key))) get().cancelInstrumentRinse();
      set(s => {
        if (!s.vessels[id]) return s;
        if (state.position && !state.position.every(Number.isFinite)) return s;
        const currentVessel = s.vessels[id];
        let next = { ...currentVessel, ...state };
        if (state.isSealed === true && !currentVessel.isSealed) next.sealedHeadspace = captureHeadspace(next);
        else if (currentVessel.isSealed && !currentVessel.sealedHeadspace) {
          next.sealedHeadspace = ensureHeadspaceReference(currentVessel).sealedHeadspace;
        }
        if (state.isSealed === false) {
          const history = waterVaporReleasedHistoryG(next), escapedBefore = next.escapedGas_g ?? {};
          const vent = projectEscapedGas(next);
          if (vent) {
            const water = Object.entries(vent.escapedGas_g ?? {}).reduce((sum, [formula, mass]) => sum
              + (sameMolecularFormula(formula, 'H2O') ? mass - (escapedBefore[formula] ?? 0) : 0), 0);
            next = { ...next, ...vent, waterVaporReleased_g: history + water };
          }
          next.sealedHeadspace = undefined;
        }
        if (next.isSealed || state.isSealed !== undefined) next = { ...next, ...gasPressurePatch(next) };
        let updated = { ...s.vessels, [id]: next };

        // Synchronize slotted test tubes when test tube rack is moved
        if (state.position && currentVessel.type === 'test_tube_rack' && currentVessel.slottedTestTubeIds) {
          const dx = state.position[0] - currentVessel.position[0];
          const dy = state.position[1] - currentVessel.position[1];
          const dz = state.position[2] - currentVessel.position[2];
          for (const tubeId of currentVessel.slottedTestTubeIds) {
            if (updated[tubeId]) {
              const oldPos = updated[tubeId].position;
              updated[tubeId] = {
                ...updated[tubeId],
                position: [oldPos[0] + dx, oldPos[1] + dy, oldPos[2] + dz]
              };
            }
          }
        }

        // Synchronize gripped vessel when tongs are moved
        if (state.position && currentVessel.type === 'tongs' && currentVessel.grippedVesselId) {
          const gId = currentVessel.grippedVesselId;
          if (updated[gId]) {
            const dx = state.position[0] - currentVessel.position[0];
            const dy = state.position[1] - currentVessel.position[1];
            const dz = state.position[2] - currentVessel.position[2];
            const oldPos = updated[gId].position;
            updated[gId] = {
              ...updated[gId],
              position: [oldPos[0] + dx, oldPos[1] + dy, oldPos[2] + dz]
            };
          }
        }

        // If a slotted test tube is moved away from its rack (> 1.2m), un-slot it
        if (state.position && currentVessel.type === 'test_tube') {
          for (const [rId, r] of Object.entries(updated)) {
            if (r.type === 'test_tube_rack' && r.slottedTestTubeIds?.includes(id)) {
              const distFromRack = Math.hypot(state.position[0] - r.position[0], state.position[2] - r.position[2]);
              if (distFromRack > 1.2) {
                updated[rId] = {
                  ...r,
                  slottedTestTubeIds: r.slottedTestTubeIds.filter(tid => tid !== id)
                };
              }
            }
          }
        }

        // If a vessel held by tongs is moved away directly, release grip
        if (state.position && currentVessel.heldByTongsId) {
          const tId = currentVessel.heldByTongsId;
          if (updated[tId]) {
            const distFromTongs = Math.hypot(state.position[0] - updated[tId].position[0], state.position[2] - updated[tId].position[2]);
            if (distFromTongs > 1.0) {
              updated[tId] = { ...updated[tId], grippedVesselId: undefined };
              updated[id] = { ...updated[id], heldByTongsId: undefined };
            }
          }
        }

        // Synchronize filter funnel mounted in neck of this vessel (if flask/beaker moved)
        if (state.position) {
          const dx = state.position[0] - currentVessel.position[0];
          const dy = state.position[1] - currentVessel.position[1];
          const dz = state.position[2] - currentVessel.position[2];
          for (const [fId, f] of Object.entries(updated)) {
            if (f.type === 'filter_funnel' && fId !== id) {
              const distToF = Math.hypot(f.position[0] - currentVessel.position[0], f.position[2] - currentVessel.position[2]);
              if (distToF < 0.6 && f.position[1] > currentVessel.position[1] + 0.5) {
                updated[fId] = {
                  ...f,
                  position: [f.position[0] + dx, f.position[1] + dy, f.position[2] + dz]
                };
              }
            }
          }
        }

        if (relocationMovesLockedVessel(s.vessels, updated) || stockDoseBlocksRelocation(s, updated)) return s;
        if (state.position) updated = relocateVesselStocks(s.vessels, updated, moveCarriedVesselIds(s));
        debounceSaveLocalState(updated, s.burners);
        if (state.contents && state.contents !== currentVessel.contents) {
          // Explicit replacements retire old baselines. A metered withdrawal
          // may continue chemistry against only the remaining inventory.
          const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions },
            dissolvingSubstances = { ...s.dissolvingSubstances };
          delete activeKinetics[id]; delete pendingReactions[id]; delete dissolvingSubstances[id];
          const continued = inventoryChange === 'withdrawal'
            ? continueReactionAfterOutflow(s.activeKinetics[id], updated[id], s.language) : null;
          if (continued) activeKinetics[id] = continued;
          return { vessels: updated, activeKinetics, pendingReactions, dissolvingSubstances };
        }
        return { vessels: updated };
      });
    },

    addVessel: (type, customName, preferredPosition) => {
      const id = `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const name = customName || `${
        type === 'beaker' ? 'Beaker' : 
        type === 'flask' ? 'Flask' : 
        type === 'cylinder' ? 'Cylinder' : 
        type === 'watch_glass' ? 'Watch Glass' :
        type === 'evaporating_dish' ? 'Evaporating Dish' :
        type === 'crucible' ? 'Crucible' :
        type === 'petri_dish' ? 'Petri Dish' :
        type === 'volumetric_flask' ? 'Volumetric Flask' :
        type === 'separatory_funnel' ? 'Separatory Funnel' :
        type === 'filter_funnel' ? 'Filter Funnel' :
        type === 'mortar_pestle' ? 'Mortar & Pestle' :
        type === 'condenser' ? 'Liebig Condenser' :
        type === 'test_tube_rack' ? 'Test Tube Rack' :
        type === 'wash_bottle' ? 'Wash Bottle' :
        type === 'tongs' ? 'Crucible Tongs' :
        type === 'hot_plate' ? 'Bếp gia nhiệt' :
        'Test Tube'
      } ${Object.keys(get().vessels).length + 1}`;
      const capacity_ml = 
        type === 'flask' ? 250 : 
        type === 'beaker' ? 100 : 
        type === 'cylinder' ? 100 : 
        type === 'evaporating_dish' ? 100 :
        type === 'watch_glass' ? 40 :
        type === 'crucible' ? 50 :
        type === 'petri_dish' ? 60 :
        type === 'volumetric_flask' ? 100 :
        type === 'separatory_funnel' ? 150 :
        type === 'filter_funnel' ? 75 :
        type === 'mortar_pestle' ? 80 :
        type === 'condenser' ? 120 :
        type === 'test_tube_rack' ? 60 :
        type === 'wash_bottle' ? 250 :
        type === 'tongs' ? 20 :
        50;
      
      set(s => {
        const position = findBenchPosition(type, capacity_ml, currentBenchObstacles(s), preferredPosition);
        if (!position) return { globalWarning: BENCH_FULL };
        const isWashBottle = type === 'wash_bottle';
        const newVessel: VesselState = {
          id,
          name,
          type,
          capacity_ml,
          position,
          rotationY: 0,
          isLocked: false,
          substances: isWashBottle ? ['H2O'] : [],
          contents: isWashBottle ? [{ formula: 'H2O', phase: 'l', moles: 200 / 18.015, mass_g: 200, volume_ml: 200 }] : [],
          volume: isWashBottle ? 0.8 : 0,
          volume_ml: isWashBottle ? 200 : 0,
          mass_g: isWashBottle ? 200 : 0,
          density_g_ml: 1.0,
          foam_ml: 0,
          temperature_c: 25,
          ph: 7.0,
          liquidColor: isWashBottle ? '#e0f2fe' : undefined,
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false
        };
        const updated = { ...s.vessels, [id]: newVessel };
        pushHistorySnapshot('ADD_VESSEL', updated, s.burners, `Added ${name}`, `Đã thêm ${name}`);
        debounceSaveLocalState(updated, s.burners);
        return { 
          vessels: updated, 
          vesselIds: Object.keys(updated),
          selectedVesselId: id,
          canUndo: checkCanUndo(), 
          canRedo: checkCanRedo() 
        };
      });
    },

    duplicateVessel: (id) => {
      const source = get().vessels[id];
      if (!source) return;
      const position = findBenchPosition(source.type, source.capacity_ml, currentBenchObstacles(get()), source.position);
      if (!position) { set({ globalWarning: BENCH_FULL }); return; }
      const newId = `${source.type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newVessel: VesselState = {
        ...JSON.parse(JSON.stringify(source)),
        id: newId,
        name: `${source.name} (Copy)`,
        wallCoating_ml: 0, wallCoatingMass_g: 0,
        position, rotationY: 0, rotationZ: 0, physicalMotion: undefined,
        isLocked: false
      };
      set(s => {
        const updated = { ...s.vessels, [newId]: newVessel };
        pushHistorySnapshot('ADD_VESSEL', updated, s.burners, `Duplicated ${source.name}`, `Nhân bản ${source.name}`);
        debounceSaveLocalState(updated, s.burners);
        return { 
          vessels: updated, 
          vesselIds: Object.keys(updated),
          selectedVesselId: newId, 
          canUndo: checkCanUndo(), 
          canRedo: checkCanRedo() 
        };
      });
    },

    removeVessel: (id) => {
      if (!get().vessels[id]) return;
      if (get().instrumentRinse?.bottleId === id) get().cancelInstrumentRinse();
      if (get().pouringChemical?.targetId === id) get().clearPour(get().pouringChemical!.id);
      reactionSimulationEngine.stopReaction(id);
      programPlayer.stopProgram(id);
      kineticsEngine.reset(id);
      SimulationEngine.removeManager(id);
      acknowledgeStockContacts(pendingStockContacts().filter(receipt => receipt.vesselId === id).map(receipt => receipt.id));
      set(s => {
        const updated = { ...s.vessels };
        delete updated[id];
        const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions },
          dissolvingSubstances = { ...s.dissolvingSubstances };
        delete activeKinetics[id]; delete pendingReactions[id]; delete dissolvingSubstances[id];
        const inFlightPours = s.inFlightPours.map(p => p.stage === 'surface' && p.targetId === id ? detachSurfaceDrop(p, s.vessels[id]) : p);
        persistHistorySnapshot('REMOVE_VESSEL', updated, s.burners, `Removed vessel`, `Xóa bình nghiệm`, { ...materials(), inFlightPours });
        persistLabState(updated, s.burners, { ...materials(), inFlightPours });
        return {
          vessels: updated,
          inFlightPours,
          vesselIds: Object.keys(updated),
          selectedVesselId: s.selectedVesselId === id ? null : s.selectedVesselId,
          stirringVesselId: s.stirringVesselId === id ? null : s.stirringVesselId,
          activeLitmusVesselId: s.activeLitmusVesselId === id ? null : s.activeLitmusVesselId,
          activeKinetics, pendingReactions, dissolvingSubstances,
          canUndo: checkCanUndo(),
          canRedo: checkCanRedo()
        };
      });
    },

    toggleLockVessel: (id) => {
      set(s => {
        if (!s.vessels[id]) return s;
        const locking = !s.vessels[id].isLocked;
        const updated = {
          ...s.vessels,
          [id]: { ...s.vessels[id], isLocked: locking }
        };
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated,
          ...(locking && moveCarriedVesselIds({ ...s, moveMode: true }).has(id)
            ? { draggingVesselId: null, nearestPourTargetId: null } : {}) };
      });
    },

    rotateVessel: (id, angleDeltaRad = Math.PI / 4) => {
      set(s => {
        if (!s.vessels[id]) return s;
        const updated = {
          ...s.vessels,
          [id]: { ...s.vessels[id], rotationY: (s.vessels[id].rotationY + angleDeltaRad) % (Math.PI * 2) }
        };
        if (stockDoseBlocksRelocation(s, updated)) return s;
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    focusVessel: (id) => {
      const v = get().vessels[id];
      if (v) {
        set({ cameraFocusPosition: [...v.position], selectedVesselId: id });
      }
    },

    shatterVessel: (id, reason = 'Glass failure', kind) => {
      const v = get().vessels[id];
      if (!v || v.isShattered) return;
      if (![v.volume_ml, v.mass_g, v.wallCondensation?.inner_g ?? 0, v.wallCondensation?.outer_g ?? 0,
        ...v.position].every(Number.isFinite) || v.volume_ml < 0 || v.mass_g < 0
        || (v.wallCondensation?.inner_g ?? 0) < 0 || (v.wallCondensation?.outer_g ?? 0) < 0) return;
      const isExplosionReason = !!kind || reason.toLowerCase().includes('nổ')
        || reason.toLowerCase().includes('explosion')
        || reason.toLowerCase().includes('overpressure');
      const liquidColor = v.liquidColor || v.precipitateColor || '#38bdf8';
      const released = releaseShatteredInventory(v);
      const vesselSubstances = released.spill.substances;
      const isAcidLiquid = vesselSubstances.some(s => ['H2SO4', 'HCl', 'HNO3', 'CH3COOH'].includes(s));

      let committed = false;
      set(s => {
        if (s.vessels[id] !== v || v.isShattered) return s;
        const attachedCaps = s.inFlightPours.filter(p => p.stage === 'surface' && p.targetId === id);
        const updatedVessel: VesselState = {
          ...v,
          isShattered: true,
          outerWallCoatingMass_g: Math.max(0, (v.outerWallCoatingMass_g ?? 0) - attachedCaps.reduce((sum, p) => sum + p.sample.mass_g, 0)),
          outerWallCoating_ml: Math.max(0, (v.outerWallCoating_ml ?? 0) - attachedCaps.reduce((sum, p) => sum + p.sample.volume_ml, 0)),
          isExplosion: false,
          hydrogenCombustion: undefined,
          effectSampleRevision: (v.effectSampleRevision ?? 0) + 1,
          shatterReason: reason,
          escapedGas_g: released.escapedGas_g,
          wallCondensation: released.wallAfterBreak,
          isSealed: false,
          sealedHeadspace: undefined, internalPressureModel: 'ambient',
          internalPressure_atm: v.effectsEnvironment?.pressure_atm ?? v.environment?.pressure_atm ?? 1,
          effectHeatInput_W: 0, effectHeatHandle: undefined,
          evaporationRate_g_s: 0, waterVaporOutflow_g_s: 0, waterVaporPartialPressure_Pa: 0,
          waterVaporReleased_g: waterVaporReleasedHistoryG(v) + released.waterVaporVented_g,
          gasFlux: undefined,
          filterPaperResidue_g: 0,
          filterPaperResidueSubstance: undefined,
          immiscibleOrganicVolume_ml: 0,
          immiscibleOrganicColor: undefined,
          volume_ml: 0,
          volume: 0,
          mass_g: 0,
          substances: [],
          contents: [],
          hasPrecipitate: false,
          isBoiling: false,
          hasGas: false,
          foam_ml: 0,
          fumingIntensity: 0,
          condensationMist: 0,
          bumpingSurge: false,
          precipitateAmount_g: 0,
          liquidColor: undefined
        };
        const updated = { ...s.vessels, [id]: updatedVessel };
        const updatedKinetics = { ...s.activeKinetics };
        delete updatedKinetics[id];
        const updatedPending = { ...s.pendingReactions };
        delete updatedPending[id];
        const updatedDissolving = { ...s.dissolvingSubstances };
        delete updatedDissolving[id];

        const spills = mergeWorkbenchSpill(s.spills, v.position, released.spill.volume_ml,
          released.spill.substances, liquidColor, v.name, released.spill.mass_g, released.spill.contents, v.temperature_c, v.liquidOptics);
        if ((released.spill.volume_ml > 0 || released.spill.mass_g > 0) && spills === s.spills) return s;
        committed = true;
        return { 
          vessels: updated,
          spills,
          inFlightPours: s.inFlightPours.map(p => p.stage === 'surface' && p.targetId === id ? detachSurfaceDrop(p, v) : p),
          activeKinetics: updatedKinetics,
          pendingReactions: updatedPending,
          dissolvingSubstances: updatedDissolving
        };
      });
      if (!committed) return;
      reactionSimulationEngine.stopReaction(id);
      programPlayer.stopProgram(id);
      kineticsEngine.reset(id);
      SimulationEngine.findManager(id)?.reset();
      vfxBus.emit('vessel:sample-reset', { vesselId: id });
      // Persist and publish only after source depletion, wall release, gas
      // venting and spill receipt are visible in the same store version.
      labSound.playGlassShatter();
      shardManager.spawnShatterShards(id, v.position, v.liquidColor || '#e2e8f0', isExplosionReason ? 30 : 20);
      debounceSaveLocalState(get().vessels, get().burners);
      if (released.spill.volume_ml > 0 || released.spill.mass_g > 0) {
        ppeService.handleChemicalSplash(vesselSubstances, liquidColor);
      }
      if (isExplosionReason) {
        labSound.playExplosion();
        labSound.playBumpingSurge();
        vfxBus.emit('explosion', { vesselId: id, position: v.position, intensity: 1, kind: kind ?? 'pressure',
          liquidColor, substances: vesselSubstances, isAcid: isAcidLiquid, isDangerous: true });
        const mouthY = v.position[1] + (v.position[1] < 0 ? 0.85 : 0.45);
        if (released.spill.volume_ml > 0) vfxBus.emit('acid:splatter', {
          vesselId: id, position: [v.position[0], mouthY, v.position[2]],
          count: Math.min(100, Math.ceil(released.spill.volume_ml * 1.6)), speed: 5.6,
          color: liquidColor, substances: vesselSubstances, isAcid: isAcidLiquid, spread: 0.85 });
      }
    },

    replaceShatteredVessel: (id) => {
      const v = get().vessels[id];
      if (!v?.isShattered) return;
      labSound.playGlassClink();
      set(s => {
        if (s.vessels[id] !== v || !v.isShattered) return s;
        const updatedVessel: VesselState = {
          ...v,
          bodyRevision: (v.bodyRevision ?? 0) + 1,
          wallCoating_ml: 0, wallCoatingMass_g: 0,
          contents: [], substances: [],
          isShattered: false,
          shatterReason: undefined,
          volume_ml: 0,
          volume: 0,
          mass_g: 0,
          temperature_c: useLabEnvironment.getState().conditions.temperature_c,
          environment: useLabEnvironment.getState().conditions,
          effectsEnvironment: undefined,
          effectSampleRevision: (v.effectSampleRevision ?? 0) + 1,
          studioProgramId: undefined, studioSpecimenVariant: undefined, ignitedProgramId: undefined,
          programHeatApplied_J: 0, gasReplayBlocked: false,
          effectHeatInput_W: 0, effectHeatHandle: undefined,
          thermalHeatingPower_W: 0, hydrogenCombustion: undefined, gasFlux: undefined,
          recentPourContact: undefined, liquidOptics: undefined, liquidColor: undefined,
          isBoiling: false, boilingIntensity: 0, hasGas: false, gasRate: 0,
          hasPrecipitate: false, precipitateAmount_g: 0, precipitateSubstance: undefined,
          precipitateColor: undefined, precipitateMorphology: undefined, foam_ml: 0,
          isSealed: false, sealedHeadspace: undefined, internalPressureModel: 'ambient',
          internalPressure_atm: useLabEnvironment.getState().conditions.pressure_atm,
          stopcockOpen: false, isFiltrating: false, fumingIntensity: 0, iceVolume_ml: 0,
          thermalModelLimit: undefined, residues: [],
          ph: 7.0,
          stainIntensity: 0,
          condensationMist: 0,
          isSuperheated: false,
          bumpingSurge: false
        };
        const updated = { ...s.vessels, [id]: updatedVessel };
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    grindMortar: (id) => {
      const v = get().vessels[id];
      if (!v || v.type !== 'mortar_pestle' || v.isShattered
        || !v.contents.some(item => (item.phase ?? item.state) === 's' && item.moles > 0 && item.location !== 'filter')) return;
      labSound.playPestleGrind(0.8);
      set(s => {
        const updated = {
          ...s.vessels,
          [id]: {
            ...v,
            isPulverized: true,
            precipitateMorphology: 'POWDER'
          }
        };
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    toggleStopcock: (id) => {
      const v = get().vessels[id];
      if (!v) return;
      labSound.playTap();
      set(s => {
        const isOpen = !v.stopcockOpen;
        const updated = {
          ...s.vessels,
          [id]: {
            ...v,
            stopcockOpen: isOpen
          }
        };
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    emptyVessel: id => {
      const state = get(), vessel = state.vessels[id];
      const reject = (message: string) => { set({ mixError: uiText(message) }); return false; };
      if (!vessel || vessel.isShattered || vessel.isSealed || id.startsWith('lesson_vessel_'))
        return reject('Chọn bình mở và nguyên vẹn để thu gom mẫu.');
      const instruments = useInstrumentStore.getState();
      if (state.isPouring || state.isMixing || movingStockReceiver(state, id) || state.pouringChemical?.targetId === id
        || [...resolvingStockReceivers.values()].includes(id)
        || state.instrumentRinse?.bottleId === id
        || state.inFlightPours.some(parcel => parcel.stage !== 'surface' && (parcel.sourceId === id || parcel.targetId === id))
        || (state.burette.isDispensing && findBuretteReceiver(state.vessels,
          state.burette.position)?.id === id)
        || instruments.pipettePresentations.some(receipt => receipt.epoch === state.pourEpoch && receipt.targetId === id)
        || instruments.burettePresentations.some(receipt => receipt.epoch === state.pourEpoch && receipt.targetId === id))
        return reject('Chờ dụng cụ chuyển mẫu xong rồi làm rỗng bình.');
      const collected = collectVesselContents(vessel);
      if (!collected) return reject('Không thể thu gom mẫu có kiểm kê không hợp lệ.');
      const attachedCaps = state.inFlightPours.filter(p => p.stage === 'surface' && p.targetId === id);
      const attachedMass_g = attachedCaps.reduce((sum, p) => sum + p.sample.mass_g, 0);
      pushHistorySnapshot('DISCARD', state.vessels, state.burners, 'Before collecting vessel contents', 'Trước khi thu gom mẫu trong bình');
      reactionSimulationEngine.stopReaction(id);
      programPlayer.stopProgram(id);
      kineticsEngine.reset(id);
      SimulationEngine.findManager(id)?.reset();
      const live = get(), activeKinetics = { ...live.activeKinetics }, pendingReactions = { ...live.pendingReactions },
        dissolvingSubstances = { ...live.dissolvingSubstances };
      delete activeKinetics[id]; delete pendingReactions[id]; delete dissolvingSubstances[id];
      acknowledgeStockContacts(pendingStockContacts().filter(receipt => receipt.vesselId === id).map(receipt => receipt.id));
      set({ vessels: { ...live.vessels, [id]: collected.vessel }, activeKinetics, pendingReactions, dissolvingSubstances,
        inFlightPours: live.inFlightPours.filter(p => !(p.stage === 'surface' && p.targetId === id)),
        wasteMass_g: live.wasteMass_g + collected.mass_g + attachedMass_g,
        wasteContents: [...live.wasteContents, ...collected.contents, ...attachedCaps.flatMap(p => p.sample.contents.map(c => ({ ...c, location: 'bulk' as const })))],
        stirringVesselId: live.stirringVesselId === id ? null : live.stirringVesselId,
        activeLitmusVesselId: live.activeLitmusVesselId === id ? null : live.activeLitmusVesselId,
        mixError: null });
      vfxBus.emit('vessel:sample-reset', { vesselId: id });
      const updated = get();
      pushHistorySnapshot('DISCARD', updated.vessels, updated.burners, 'Collected vessel contents into waste', 'Thu gom mẫu trong bình vào chất thải');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(updated.vessels, updated.burners);
      return true;
    },

    cleanVesselStain: (id) => {
      const v = get().vessels[id];
      if (!v) return;
      labSound.playLiquidPour(0.5);
      set(s => {
        const updated = {
          ...s.vessels,
          [id]: {
            ...v,
            stainIntensity: 0,
            stainColor: undefined,
            stainHeight: undefined,
            condensationMist: 0
          }
        };
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    squirtWashBottle: (washBottleId, targetVesselId) => {
      const state = get(), bottle = state.vessels[washBottleId];
      const problem = washBottleSqueezeProblem(state, washBottleId, targetVesselId);
      if (problem) { set({ globalWarning: problem }); return; }
      const targetId = washBottleReceiverId(state, bottle, targetVesselId);
      const dose = bottle.washDose_ml ?? 5;
      get().transferLiquidContinuous(washBottleId, targetId, dose);
      if (get().vessels[washBottleId] === bottle) return;
      labSound.playLiquidPour(0.5);
      // Rinsing adds actual sample material. It is not proof that an unknown
      // insoluble stain has been removed or chemically neutralized.
      const rinsed = get();
      pushHistorySnapshot('POUR', rinsed.vessels, rinsed.burners, 'Dispensed wash bottle', 'Tia dung dịch từ bình rửa');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(rinsed.vessels, rinsed.burners);
      if (targetId) void get().settleVesselMixture(targetId);
    },

    invertVolumetricFlask: (id) => {
      const state = get(), v = state.vessels[id];
      // Inversion mixes a stoppered flask; it does not grind crystals or remove residue.
      if (!v || v.type !== 'volumetric_flask' || !v.isSealed || v.isShattered || v.volume_ml <= 0
        || state.isSimulationPaused || state.moveMode || state.draggingVesselId === id) return;
      labSound.playGlassClink();
      set({ vessels: { ...state.vessels, [id]: { ...v, inversionRemaining_s: FLASK_INVERSION_DURATION_S } } });
    },

    placeTestTubeInRack: (rackId, tubeId) => {
      const rack = get().vessels[rackId];
      const tube = get().vessels[tubeId];
      if (!rack || !tube || rack.isLocked || tube.isLocked) return;
      labSound.playGlassClink();
      const currentSlotted = rack.slottedTestTubeIds || [];
      if (currentSlotted.includes(tubeId) || currentSlotted.length >= 4) return;

      const slotXOffsets = [-0.65, -0.22, 0.22, 0.65];
      // Determine which of the 4 physical slot indices are already occupied
      const occupiedSlots = currentSlotted.map(id => {
        const t = get().vessels[id];
        if (!t) return -1;
        const relX = t.position[0] - rack.position[0];
        let closestIdx = 0;
        let minDiff = Infinity;
        slotXOffsets.forEach((ox, i) => {
          const diff = Math.abs(relX - ox);
          if (diff < minDiff) {
            minDiff = diff;
            closestIdx = i;
          }
        });
        return closestIdx;
      });

      let freeSlotIdx = slotXOffsets.findIndex((_, idx) => !occupiedSlots.includes(idx));
      if (freeSlotIdx === -1) freeSlotIdx = currentSlotted.length;

      const slotX = rack.position[0] + (slotXOffsets[freeSlotIdx] ?? 0);
      const slotY = rack.position[1] + 0.45;
      const slotZ = rack.position[2];

      const newSlotted = [...currentSlotted, tubeId];
      set(s => {
        let updated = {
          ...s.vessels,
          [rackId]: { ...rack, slottedTestTubeIds: newSlotted },
          [tubeId]: { ...tube, position: [slotX, slotY, slotZ] as [number, number, number] }
        };
        if (stockDoseBlocksRelocation(s, updated)) return s;
        updated = relocateVesselStocks(s.vessels, updated, moveCarriedVesselIds(s));
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    removeTestTubeFromRack: (rackId, tubeId) => {
      const rack = get().vessels[rackId];
      const tube = get().vessels[tubeId];
      if (!rack || !tube || rack.isLocked || tube.isLocked) return;
      labSound.playGlassClink();
      const newSlotted = (rack.slottedTestTubeIds || []).filter(id => id !== tubeId);
      set(s => {
        let updated = {
          ...s.vessels,
          [rackId]: { ...rack, slottedTestTubeIds: newSlotted },
          [tubeId]: {
            ...tube,
            position: [rack.position[0] + 0.6, -0.135, rack.position[2] + 0.5] as [number, number, number]
          }
        };
        if (stockDoseBlocksRelocation(s, updated)) return s;
        updated = relocateVesselStocks(s.vessels, updated, moveCarriedVesselIds(s));
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },

    toggleGripWithTongs: (tongsId, targetVesselId) => {
      const tongs = get().vessels[tongsId];
      if (!tongs) return;
      labSound.playTap();
      if (tongs.grippedVesselId) {
        const gId = tongs.grippedVesselId;
        const gripped = get().vessels[gId];
        set(s => {
          const updated = {
            ...s.vessels,
            [tongsId]: { ...tongs, grippedVesselId: undefined },
            ...(gripped ? { [gId]: { ...gripped, heldByTongsId: undefined } } : {})
          };
          debounceSaveLocalState(updated, s.burners);
          return { vessels: updated };
        });
      } else if (targetVesselId && get().vessels[targetVesselId]) {
        const target = get().vessels[targetVesselId];
        if (target.isLocked || tongs.isLocked) return;
        set(s => {
          let updated = {
            ...s.vessels,
            [tongsId]: {
              ...tongs,
              grippedVesselId: targetVesselId,
              position: [target.position[0], target.position[1] + 0.4, target.position[2]] as [number, number, number]
            },
            [targetVesselId]: { ...target, heldByTongsId: tongsId }
          };
          if (stockDoseBlocksRelocation(s, updated)) return s;
          updated = relocateVesselStocks(s.vessels, updated, moveCarriedVesselIds(s));
          debounceSaveLocalState(updated, s.burners);
          return { vessels: updated };
        });
      }
    },

    recoverFilterResidue: (sourceId, receiverId) => {
      const source = get().vessels[sourceId], receiver = get().vessels[receiverId];
      if (!source || !receiver || source.type !== 'filter_funnel' || receiverId.startsWith('lesson_vessel_')) return;
      const recovered = recoverFilterCake(source, receiver);
      if (!recovered) return;
      const mixed = reactAliquotMixture(recovered.receiver, get().language, false);
      const pending = findPendingReaction(mixed.vessel.substances, mixed.vessel.temperature_c, false, get().language);
      set(s => {
        const updated = { ...s.vessels, [sourceId]: recovered.source, [receiverId]: mixed.vessel };
        const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions }, dissolvingSubstances = { ...s.dissolvingSubstances };
        for (const id of [sourceId, receiverId]) { delete activeKinetics[id]; delete pendingReactions[id]; delete dissolvingSubstances[id]; }
        if (mixed.kinetics) activeKinetics[receiverId] = mixed.kinetics;
        if (pending) pendingReactions[receiverId] = { ...pending, vesselId: receiverId };
        pushHistorySnapshot('POUR', updated, s.burners, 'Recovered filter cake', 'Thu hồi lượng cặn thực trên giấy lọc');
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated, activeKinetics, pendingReactions, dissolvingSubstances, canUndo: checkCanUndo(), canRedo: checkCanRedo() };
      });
    },

    toggleCondenserWater: (id) => {
      const v = get().vessels[id];
      if (!v || v.type !== 'condenser' || v.isLocked || v.isShattered) return;
      labSound.playLiquidPour(0.4);
      set(s => {
        const updated = {
          ...s.vessels,
          [id]: { ...v, coolingWaterActive: !v.coolingWaterActive, condenserCoolingPower_W: 0,
            condenserEffectiveConductance_W_K: 0, coolantOutletTemperature_c: undefined }
        };
        debounceSaveLocalState(updated, s.burners);
        return { vessels: updated };
      });
    },
    setCondenserCooling: (id, patch) => {
      const v = get().vessels[id];
      if (!v || v.type !== 'condenser' || v.isLocked || v.isShattered || !patch
        || Object.keys(patch).some(key => !['flow_ml_s', 'inletTemperature_c', 'conductance_W_K'].includes(key))) return false;
      const settings = { ...condenserCoolingSettings(v.condenserCooling), ...patch };
      if (!validCondenserCooling(settings)) return false;
      get().setVesselState(id, { condenserCooling: settings, condenserCoolingPower_W: 0,
        condenserEffectiveConductance_W_K: 0, coolantOutletTemperature_c: undefined });
      return true;
    },

    sealVessel: (id) => {
      const v = get().vessels[id];
      if (!v || v.isShattered || v.isLocked) return;
      labSound.playTap();
      get().setVesselState(id, { isSealed: !v.isSealed });
    },

    burners: sanitizedBurners,
    burnerIds: Object.keys(sanitizedBurners),
    addBurner: () => {
      const id = `burner_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      set(s => {
        const position = findBenchPosition('burner', 0, currentBenchObstacles(s));
        if (!position) return { globalWarning: BENCH_FULL };
        const updated = { ...s.burners, [id]: { id, position, isOn: false, intensity: 3,
          fuelLevel_ml: 120, ethanolVolumeFraction: 0.96, flameState: 'UNLIT' as const } };
        pushHistorySnapshot('HEAT', s.vessels, updated, 'Added Bunsen burner', 'Thêm đèn cồn');
        debounceSaveLocalState(s.vessels, updated);
        return { 
          burners: updated, 
          burnerIds: Object.keys(updated),
          canUndo: checkCanUndo(), 
          canRedo: checkCanRedo() 
        };
      });
    },
    hoveredBurnerId: null,
    setHoveredBurnerId: (id) => {
      if (get().hoveredBurnerId === id) return;
      set({ hoveredBurnerId: id });
    },
    selectedBurnerId: null,
    setSelectedBurnerId: (id) => {
      if (get().selectedBurnerId === id) return;
      set({ selectedBurnerId: id });
    },
    cobaltGlassActive: false,
    toggleCobaltGlass: () => {
      const next = !get().cobaltGlassActive;
      set({ cobaltGlassActive: next });
      if (next) {
        const hasActiveFlameTest = Object.values(get().burners).some(
          b => b.isOn && (b.flameEmission !== undefined || b.activeReaction?.flameTestElement !== undefined)
        );
        if (hasActiveFlameTest) {
          useLabSkillsStore.getState().recordAction('cobalt_glass_flame');
        }
      }
    },
    lastBurnerReaction: null,
    removeBurner: (id) => {
      set(s => {
        const updated = { ...s.burners };
        delete updated[id];
        debounceSaveLocalState(s.vessels, updated);
        return { 
          burners: updated,
          burnerIds: Object.keys(updated),
          selectedBurnerId: s.selectedBurnerId === id ? null : s.selectedBurnerId,
          hoveredBurnerId: s.hoveredBurnerId === id ? null : s.hoveredBurnerId,
        };
      });
    },
    updateBurnerPosition: (id, pos) => set(s => {
      if (!s.burners[id]) return s;
      const updated = { ...s.burners, [id]: { ...s.burners[id], position: pos } };
      debounceSaveLocalState(s.vessels, updated);
      return { burners: updated };
    }),
    toggleBurner: (id) => {
      let primedToIgnite: string | undefined;
      let didTurnOn = false;
      let didTurnOff = false;
      let burnerPos: [number, number, number] = [0, 0, 0];
      let nextIntensity = 3;

      set(s => {
        const b = s.burners[id];
        if (!b) return s;
        burnerPos = b.position;
        const turningOn = !b.isOn;
        if (turningOn && !stepAlcoholBurner({ ...b, isOn: true }, 0).burner.isOn) {
          return {
            globalWarning: s.language === 'en' ? 'Alcohol burner is out of fuel! Refill ethanol to ignite.' : uiText('Đèn cồn đã hết nhiên liệu! Hãy nạp thêm cồn (khi đèn tắt) để đánh lửa.'),
            burners: { ...s.burners, [id]: { ...b, isOn: false, flameState: 'OUT_OF_FUEL', flameEmission: undefined, activeReaction: undefined } }
          };
        }
        const intensity = burnerIntensity(b.intensity);
        nextIntensity = intensity;
        const flameState: BurnerFlameState = turningOn 
          ? (intensity === 1 ? 'LOW_FLAME' : (intensity >= 4 ? 'HIGH_FLAME' : 'MEDIUM_FLAME')) 
          : 'EXTINGUISHED';
        if (turningOn) {
          didTurnOn = true;
          primedToIgnite = b.primedChemical;
        } else {
          didTurnOff = true;
        }
        const updated = { 
          ...s.burners, 
          [id]: { 
            ...b, 
            isOn: turningOn,
            flameEmission: undefined,
            activeReaction: undefined,
            primedChemical: turningOn ? undefined : b.primedChemical,
            lastExtinguishedAt_ms: turningOn ? b.lastExtinguishedAt_ms : performance.now(),
            flameState,
            tempOutput_c: turningOn ? 320 + intensity * 45 : 25
          } 
        };
        debounceSaveLocalState(s.vessels, updated);
        return { burners: updated, selectedBurnerId: id };
      });

      if (didTurnOn) {
        labSound.playBurnerIgnite();
        vfxBus.emit('burner:ignite', { burnerId: id, position: burnerPos, intensity: nextIntensity });
        useLabSkillsStore.getState().recordAction('burner_ignite');
        if (primedToIgnite) {
          get().applyChemicalToBurner(id, primedToIgnite, { source: 'drop' });
        }
      } else if (didTurnOff) {
        labSound.playBurnerSnuff();
        vfxBus.emit('burner:snuff', { burnerId: id, position: burnerPos });
        useLabSkillsStore.getState().recordAction('burner_snuff');
      }
    },
    refillBurner: (id, amount_ml = 60) => {
      const state = get();
      const b = state.burners[id];
      if (!b || !Number.isFinite(amount_ml) || amount_ml <= 0) return false;
      const vi = state.language !== 'en';
      if (burnerIsBurning(b)) {
        labSound.playWarningAlarm();
        state.showToast(
          vi
            ? uiText('⚠️ Không thể châm cồn khi đèn đang cháy! Hãy đậy nắp tắt đèn cồn trước.')
            : '⚠️ Cannot refuel a lit alcohol burner! Snuff the flame first.',
          'warning'
        );
        return false;
      }
      const maxFuel = b.maxFuel_ml ?? 150;
      const current = Number.isFinite(b.fuelLevel_ml) ? Math.max(0, b.fuelLevel_ml!) : 120;
      const nextFuel = Math.min(maxFuel, current + amount_ml);
      const added = nextFuel - current;
      const updated = {
        ...state.burners,
        [id]: {
          ...b,
          fuelLevel_ml: nextFuel,
          ethanolVolumeFraction: b.ethanolVolumeFraction ?? 0.96,
          flameState: b.flameState === 'OUT_OF_FUEL' ? 'UNLIT' as const : (b.flameState ?? 'UNLIT' as const),
        },
      };
      set({ burners: updated, selectedBurnerId: id, globalWarning: null });
      debounceSaveLocalState(state.vessels, updated);
      labSound.playLiquidPour(0.75);
      useLabSkillsStore.getState().recordAction('burner_refuel_safe');
      state.showToast(
        vi
          ? (added > 0.1 ? uiText(`⛽ Đã nạp thêm ${added.toFixed(0)} mL cồn 96° an toàn (${nextFuel.toFixed(0)}/${maxFuel} mL).`) : uiText('⛽ Bầu đèn cồn đã đầy!'))
          : (added > 0.1 ? `⛽ Safely refilled +${added.toFixed(0)} mL ethanol (${nextFuel.toFixed(0)}/${maxFuel} mL).` : '⛽ Alcohol burner reservoir is full!'),
        'success'
      );
      return true;
    },
    applyChemicalToBurner: (burnerId, chemical, options) => {
      const state = get();
      const b = state.burners[burnerId];
      if (!b || !chemical) return null;
      const chemDef = getChemical(chemical);
      const isLit = burnerIsBurning(b);
      const currentFuel = Number.isFinite(b.fuelLevel_ml) ? Math.max(0, b.fuelLevel_ml!) : 120;
      const maxFuel = b.maxFuel_ml ?? 150;
      const spec = resolveBurnerChemicalReaction(chemical, isLit, currentFuel, maxFuel);
      const vi = state.language !== 'en';

      // Trigger falling reagent visual stream into the burner
      vfxBus.emit('burner:drop', {
        burnerId,
        position: b.position,
        chemical,
        color: chemDef.color || spec.primaryColor,
        isSolid: chemDef.type === 'solid',
      });

      // Case 1: Safe refueling on unlit burner
      if (spec.kind === 'refuel_safe') {
        const added = Math.max(0, spec.fuelDelta_ml ?? 0);
        const nextFuel = Math.min(maxFuel, currentFuel + added);
        const updated = {
          ...state.burners,
          [burnerId]: {
            ...b,
            fuelLevel_ml: nextFuel,
            ethanolVolumeFraction: b.ethanolVolumeFraction ?? 0.96,
            flameState: b.flameState === 'OUT_OF_FUEL' ? 'UNLIT' as const : (b.flameState ?? 'UNLIT' as const),
          },
        };
        set({
          burners: updated,
          selectedBurnerId: burnerId,
          globalWarning: null,
          lastBurnerReaction: { burnerId, reaction: spec, timestamp: Date.now() },
        });
        debounceSaveLocalState(state.vessels, updated);
        labSound.playLiquidPour(0.8);
        useLabSkillsStore.getState().recordAction('burner_refuel_safe');
        state.showToast(vi ? spec.observation_vi : spec.observation_en, 'success');
        return spec;
      }

      // Case 2: Priming chemical on unlit burner
      if (spec.kind === 'prime_unlit') {
        const updated = {
          ...state.burners,
          [burnerId]: {
            ...b,
            primedChemical: chemical,
          },
        };
        set({
          burners: updated,
          selectedBurnerId: burnerId,
          lastBurnerReaction: { burnerId, reaction: spec, timestamp: Date.now() },
        });
        debounceSaveLocalState(state.vessels, updated);
        labSound.playSolidDrop();
        state.showToast(vi ? spec.observation_vi : spec.observation_en, 'info');
        return spec;
      }

      // Case 3: Active flame reaction on lit burner!
      const now = performance.now();
      const activeReaction: ActiveBurnerReaction = {
        ...spec,
        startedAt_ms: now,
        elapsed_s: 0,
      };
      const syncedEmission = spec.flameTestElement
        ? createFlameEmission(spec.flameTestElement, now, spec.duration_s)
        : null;
      const nextFuel = spec.fuelDelta_ml
        ? Math.max(0.05, Math.min(maxFuel, currentFuel + spec.fuelDelta_ml))
        : currentFuel;
      const updated = {
        ...state.burners,
        [burnerId]: {
          ...b,
          fuelLevel_ml: nextFuel,
          activeReaction,
          flameEmission: syncedEmission ? { ...syncedEmission, elapsed_s: 0 } : b.flameEmission,
          tempOutput_c: Math.max(b.tempOutput_c ?? 450, spec.peakTemp_c),
        },
      };
      set({
        burners: updated,
        selectedBurnerId: burnerId,
        lastBurnerReaction: { burnerId, reaction: spec, timestamp: Date.now() },
      });

      // Emit rich 3D VFX events
      const flamePos: [number, number, number] = [b.position[0], b.position[1] + 1.15, b.position[2]];
      vfxBus.emit('burner:reaction', {
        burnerId,
        position: b.position,
        chemical,
        primaryColor: spec.primaryColor,
        secondaryColor: spec.secondaryColor,
        sparkColor: spec.sparkColor,
        sparkCount: spec.sparkCount,
        smokeColor: spec.smokeColor,
        smokeDensity: spec.smokeDensity,
        flashIntensity: spec.flashIntensity,
        flareBoost: spec.flareBoost,
        isDangerous: spec.isDangerous,
      });
      if (syncedEmission && spec.flameTestElement) {
        vfxBus.emit('flame:test', {
          burnerId,
          element: spec.flameTestElement,
          color: syncedEmission.color,
          cobaltFilter: state.cobaltGlassActive,
        });
      }
      if (spec.sparkCount > 0) {
        vfxBus.emit('sparks', {
          position: flamePos,
          count: Math.min(40, spec.sparkCount),
          color: spec.sparkColor || spec.primaryColor,
          speed: spec.kind === 'combustion_sparks' ? 5.2 : 3.0,
        });
      }
      if (spec.cameraShake > 0) {
        vfxBus.emit('camera:shake', { intensity: spec.cameraShake, decay_s: 0.45 });
      }

      // Procedural reaction sound effects
      if (spec.soundKind === 'whoosh') {
        labSound.playFlameFlare(1.4);
      } else if (spec.soundKind === 'flare') {
        labSound.playFlameFlare(0.85);
      } else if (spec.soundKind === 'crackle') {
        labSound.playSparkCrackle(1.8, Math.min(1.6, spec.flareBoost * 0.7));
      } else if (spec.soundKind === 'pop') {
        labSound.playPop();
        labSound.playSparkCrackle(1.5, 1.15);
      } else if (spec.soundKind === 'sizzle') {
        labSound.playFlameSizzle(0.8);
      }
      if (spec.isDangerous) {
        labSound.playWarningAlarm();
      }

      // Record Lab Skills & Flame Spectrum Atlas discoveries
      const skills = useLabSkillsStore.getState();
      if (spec.kind === 'flame_test') {
        skills.recordAction('flame_test_reaction', { discoveryKey: spec.discoveryKey });
      } else if (spec.kind === 'combustion_sparks') {
        skills.recordAction('combustion_reaction', { discoveryKey: spec.discoveryKey });
      } else if (spec.kind === 'gas_sublimation') {
        skills.recordAction('sublimation_reaction', { discoveryKey: spec.discoveryKey });
      }
      if (options?.source === 'spatula') {
        skills.recordAction('spatula_flame_dip');
      }
      if (state.cobaltGlassActive && spec.flameTestElement) {
        skills.recordAction('cobalt_glass_flame');
      }

      state.showToast(
        vi ? `${spec.isDangerous ? '⚠️ ' : '🔥 '}${spec.name_vi}` : `${spec.isDangerous ? '⚠️ ' : '🔥 '}${spec.name_en}`,
        spec.isDangerous ? 'warning' : 'success'
      );
      return spec;
    },
    clearBurnerReaction: (burnerId) => set(s => {
      const b = s.burners[burnerId];
      if (!b) return s;
      return {
        burners: { ...s.burners, [burnerId]: { ...b, activeReaction: undefined, flameEmission: undefined } },
      };
    }),
    focusBurner: (id) => {
      const b = get().burners[id];
      if (!b) return;
      set({
        selectedBurnerId: id,
        cameraFocusPosition: [b.position[0], b.position[1] + 0.55, b.position[2]],
      });
    },
    placeVesselOnBurner: (vesselId, burnerId) => {
      const state = get();
      const vessel = state.vessels[vesselId];
      const bId = burnerId || state.selectedBurnerId || state.burnerIds[0];
      const burner = bId ? state.burners[bId] : undefined;
      const heatableTypes: VesselType[] = ['beaker', 'flask', 'test_tube', 'crucible', 'evaporating_dish', 'watch_glass'];
      if (!vessel || !burner || vessel.isShattered || vessel.isLocked || vessel.heldByTongsId
        || vesselId.startsWith('lesson_vessel_') || !heatableTypes.includes(vessel.type)) {
        return false;
      }
      const onThisBurner = Math.hypot(vessel.position[0] - burner.position[0], vessel.position[2] - burner.position[2]) < 0.4
        && vessel.position[1] - burner.position[1] > 1.5;

      let nextPos: [number, number, number];
      if (onThisBurner) {
        // Safely lift off the tripod back onto the bench beside the burner
        const otherVessels = { ...state.vessels };
        delete otherVessels[vesselId];
        const benchPos = findBenchPosition(vessel.type, vessel.capacity_ml, currentBenchObstacles({ ...state, vessels: otherVessels }));
        nextPos = benchPos
          ? [benchPos[0], restingVesselHeight(vessel.type, vessel.capacity_ml), benchPos[2]]
          : [Math.min(12, burner.position[0] + 2.2), restingVesselHeight(vessel.type, vessel.capacity_ml), burner.position[2]];
      } else {
        const occupied = Object.values(state.vessels).some(other => other.id !== vesselId
          && Math.hypot(other.position[0] - burner.position[0], other.position[2] - burner.position[2]) < 0.5
          && other.position[1] - burner.position[1] > 1.5);
        if (occupied) {
          state.showToast(
            state.language === 'en' ? 'Another vessel is already on this tripod!' : uiText('Trên kiềng đèn cồn đã có bình khác!'),
            'warning'
          );
          return false;
        }
        const targetY = burner.position[1] + (vessel.type === 'test_tube' ? 2.31 : 2.49);
        nextPos = [burner.position[0], targetY, burner.position[2]];
      }

      let vessels = { ...state.vessels, [vesselId]: { ...vessel, position: nextPos, rotationZ: 0, physicalMotion: undefined } };
      if (stockDoseBlocksRelocation(state, vessels)) return false;
      vessels = relocateVesselStocks(state.vessels, vessels, moveCarriedVesselIds(state));
      set({ vessels, selectedBurnerId: bId, globalWarning: null });
      debounceSaveLocalState(vessels, state.burners);
      labSound.playGlassClink();
      return true;
    },
    setHotPlate: (id, options) => {
      const state = get(), plate = state.vessels[id];
      if (!plate || plate.type !== 'hot_plate' || plate.isShattered) return false;
      const hotPlate = { ...(plate.hotPlate ?? { isOn: false, setPoint_c: 100 }),
        ...(options.isOn === undefined ? {} : { isOn: options.isOn }),
        ...(options.setPoint_c === undefined ? {} : { setPoint_c: hotPlateSetpoint(options.setPoint_c) }) };
      const vessels = { ...state.vessels, [id]: { ...plate, hotPlate } };
      set({ vessels });
      debounceSaveLocalState(vessels, state.burners);
      return true;
    },

    placeOnHotPlate: (vesselId, plateId) => {
      const state = get(), vessel = state.vessels[vesselId], plate = state.vessels[plateId];
      if (!vessel || !plate || plate.type !== 'hot_plate' || plate.isShattered || vessel.isShattered
        || vessel.isLocked || vessel.heldByTongsId || vesselId.startsWith('lesson_vessel_')
        || !HOT_PLATE_RECEIVERS.includes(vessel.type)) return false;
      const occupied = Object.values(state.vessels).some(other => other.id !== vesselId && other.id !== plateId
        && Math.hypot(other.position[0] - plate.position[0], other.position[2] - plate.position[2]) < 0.55
        && Math.abs(other.position[1] - plate.position[1] - PLATE_TOP_Y) < 0.1);
      if (occupied) { set({ globalWarning: 'Mặt bếp đã có dụng cụ; di chuyển dụng cụ đó trước.' }); return false; }
      let vessels = { ...state.vessels, [vesselId]: { ...vessel,
        position: [plate.position[0], plate.position[1] + PLATE_TOP_Y, plate.position[2]] as [number, number, number],
        rotationZ: 0, physicalMotion: undefined } };
      if (stockDoseBlocksRelocation(state, vessels)) return false;
      vessels = relocateVesselStocks(state.vessels, vessels, moveCarriedVesselIds(state));
      set({ vessels, globalWarning: null });
      debounceSaveLocalState(vessels, state.burners);
      return true;
    },

    prepareStudioIceSample: (targetId) => {
      return prepareStudioSpecimen(get, set, targetId, 'studio_ice', createIceWaterSample);
    },

    prepareStudioWaterSample: (targetId, temperature_c = 25) => {
      if (!Number.isFinite(temperature_c) || temperature_c < 0 || temperature_c > 95) return null;
      return prepareStudioSpecimen(get, set, targetId, 'studio_water', shell => {
        const mass = Math.min(100, shell.capacity_ml * 0.5);
        return { ...shell, contents: [{ formula: 'H2O', phase: 'l', mass_g: mass, moles: mass / 18.015 }],
          substances: ['H2O'], volume_ml: mass, mass_g: mass, volume: mass / shell.capacity_ml,
          temperature_c, isBoiling: false, boilingIntensity: 0, evaporated_ml: 0 };
      });
    },

    prepareStudioProgram: (programId, variant, targetId) => {
      const program = getProgramById(programId);
      if (!program || LESSON_PROGRAM_IDS.has(program.id)) return null;
      return prepareStudioSpecimen(get, set, targetId, 'studio_sample', shell => createStudioSample(program, shell, variant));
    },

    prepareStudioMorphology: (type, targetId) => {
      const entry = PRECIPITATE_MORPHOLOGIES.find(item => item.type === type);
      if (!entry) return null;
      const existing = Object.values(get().vessels).find(v => v.studioMorphologyType === type && !v.isShattered);
      if (existing) { set({ selectedVesselId: existing.id, rightSidebarOpen: true }); return existing.id; }
      return prepareStudioSpecimen(get, set, targetId, 'studio_morphology', shell => ({
        ...createStudioMorphologySample(type, shell), studioMorphologyType: type,
      }));
    },

    runStudioProgram: (vesselId) => {
      const state = get(), vessel = state.vessels[vesselId];
      if (!vessel || vessel.isShattered || state.activeKinetics[vesselId] || !vessel.studioProgramId) return false;
      const program = getProgramById(vessel.studioProgramId);
      if (!program || LESSON_PROGRAM_IDS.has(program.id)) return false;
      const plan = planStudioProgram(program, vessel, state.language);
      if (!plan.kinetics) { set({ globalWarning: plan.unmet.join(' ') }); return false; }
      set(s => ({ vessels: { ...s.vessels, [vesselId]: { ...s.vessels[vesselId], ignitedProgramId: undefined } },
        activeKinetics: { ...s.activeKinetics, [vesselId]: plan.kinetics! }, globalWarning: null, lastMixResult: null }));
      return true;
    },

    igniteStudioSample: (vesselId) => {
      const state = get(), vessel = state.vessels[vesselId];
      if (!vessel || vessel.isShattered || state.activeKinetics[vesselId] || !vessel.studioProgramId) return false;
      const program = getProgramById(vessel.studioProgramId);
      if (program?.chemistry.conditions?.activation !== 'ignition') return false;
      // Explicit virtual initiation uses a source at the specimen mouth.
      // Heating through the base does not substitute for this event. Studio
      // retains finite reagent gas in its closed specimen boundary.
      const contact = vesselLocalToWorld(vessel, [0, vesselInterior(vessel.type).topY, 0]);
      const source = Object.values(state.burners).some(burner =>
        burnerIsBurning(burner) && pointInAlcoholFlame(contact, burner.position));
      if (!source) { set({ globalWarning: 'Đặt mẫu ở vùng nguồn nhiệt đang cháy trước khi mồi trong mô phỏng.' }); return false; }
      const primed = { ...vessel, ignitedProgramId: program.id };
      const plan = planStudioProgram(program, primed, state.language);
      if (!plan.kinetics) { set({ globalWarning: plan.unmet.join(' ') }); return false; }
      // Only this run receives the initiation event; later reagent additions
      // cannot borrow an ignition flag left on the container.
      set(s => ({ activeKinetics: { ...s.activeKinetics, [vesselId]: plan.kinetics! }, globalWarning: null }));
      return true;
    },

    seekStudioProgram: (vesselId, progress) => {
      const state = get(), vessel = state.vessels[vesselId], kinetics = state.activeKinetics[vesselId];
      if (!vessel || !kinetics?.program || !kinetics.initialVesselBaseline || !Number.isFinite(progress)
        || progress < 0 || progress > 1 || vessel.isShattered) return false;
      if (progress < kinetics.progress) {
        set({ globalWarning: 'Không tua ngược lượng chất đã phản ứng hoặc khí đã thoát. Tạo mẫu mới để xem lại.' });
        return false;
      }
      if (progress > kinetics.progress) {
        const replayBase = kinetics.replayProgressBase ?? 0;
        const limit = replayBase + (1 - replayBase) * programStockProgressLimit(kinetics.program, kinetics.initialVesselBaseline, vessel);
        if (reactionStockContactFraction(kinetics.program, vessel) <= 0 || progress > limit + 1e-12) {
          set({ globalWarning: 'Lượng chất rắn đang tiếp xúc dung dịch không đủ cho mức chuyển hóa này.' });
          return false;
        }
        const assessment = assessProgramConditions(kinetics.program, vessel.contents, {
          temperature_c: vessel.temperature_c, volume_ml: vessel.volume_ml, pH: vessel.ph,
          isSealed: vessel.isSealed ?? false, requireInventory: true,
          ignitedProgramId: kinetics.initialVesselBaseline.ignitedProgramId,
          isHeated: vesselHasBurnerHeat(vessel, state.burners),
        });
        if (!assessment.ready) { set({ globalWarning: assessment.unmet.join(' ') }); return false; }
      }
      const ledger = applyProgramWithThermalSinks(kinetics.program, kinetics.initialVesselBaseline, vessel,
        reactionReplayProgress(kinetics, progress), (progress - kinetics.progress) * kinetics.duration);
      if (ledger.gasReplayBlocked) return false;
      const minimum = kinetics.program.chemistry.conditions?.minTemp_c;
      if (minimum !== undefined && kinetics.program.chemistry.deltaH_kJ_per_mol! > 0
        && (ledger.temperature_c ?? vessel.temperature_c) < minimum) {
        set({ globalWarning: 'Nhiệt hiện có không đủ cho mức chuyển hóa này. Cấp thêm nhiệt rồi tiếp tục.' });
        return false;
      }
      const projected = { ...vessel, ...ledger };
      const foam = stepFoamInventory(projected, vessel, (progress - kinetics.progress) * kinetics.duration);
      const sampled = { ...projected, ...foam };
      const contents = sampled.contents;
      set(s => {
        const activeKinetics = { ...s.activeKinetics };
        if (progress >= 1) delete activeKinetics[vesselId];
        else activeKinetics[vesselId] = { ...kinetics, progress };
        return { vessels: { ...s.vessels, [vesselId]: { ...sampled, contents,
          substances: [...new Set(contents.filter(item => item.moles > 1e-12).map(item => item.formula))],
          hasGas: progress < 1 && !!ledger.hasGas } }, activeKinetics };
      });
      return true;
    },

    startFlameTest: (burnerId, element, duration_s = 7.5) => {
      const burner = get().burners[burnerId];
      const emission = createFlameEmission(element, performance.now(), duration_s);
      if (!burner || !burner.isOn || !emission || !stepAlcoholBurner(burner, 0).burner.isOn) return false;
      set(s => ({ burners: { ...s.burners, [burnerId]: { ...s.burners[burnerId], flameEmission: { ...emission, elapsed_s: 0 } } } }));
      vfxBus.emit('flame:test', { burnerId, element, color: emission.color, cobaltFilter: false });
      return true;
    },

    setBurnerIntensity: (id, intensity) => {
      let changed = false;
      set(s => {
        const b = s.burners[id];
        if (!b) return s;
        const clamped = burnerIntensity(intensity);
        changed = clamped !== b.intensity;
        const flameState: BurnerFlameState = b.isOn
          ? (clamped === 1 ? 'LOW_FLAME' : (clamped >= 4 ? 'HIGH_FLAME' : 'MEDIUM_FLAME'))
          : b.flameState || 'UNLIT';
        const updated = { 
          ...s.burners, 
          [id]: { 
            ...b, 
            intensity: clamped,
            flameState,
            tempOutput_c: b.isOn ? 320 + clamped * 45 : 25
          } 
        };
        debounceSaveLocalState(s.vessels, updated);
        return { burners: updated };
      });
      if (changed) useLabSkillsStore.getState().recordAction('burner_intensity');
    },

    burette: initialBurette,
    updateBurette: (updates) => {
      set(s => {
        if (updates.position && (updates.position.length !== 3 || !updates.position.every(Number.isFinite))) return s;
        const position = updates.position ? constrainBurettePosition(updates.position) : s.burette.position;
        const moved = position.some((value, axis) => Math.abs(value - s.burette.position[axis]) > 1e-5);
        if (updates.position && !moved && Object.keys(updates).length === 1) return s;
        if (!moved && updates.isDispensing === true && (s.isSimulationPaused || s.moveMode || s.draggingVesselId
          || !findBuretteReceiver(s.vessels, position) || !Number.isFinite(s.burette.currentVolume_ml) || s.burette.currentVolume_ml <= 0)) return s;
        return { burette: { ...s.burette, ...updates, position, ...(moved ? { isDispensing: false } : {}) } };
      });
      // Pointer moves update the visual anchor. The dock publishes the final
      // anchor once more on release so material snapshots can wait until then.
      if (!updates.position || useToolDockStore.getState().dragging !== 'burette')
        debounceSaveLocalState(get().vessels, get().burners);
    },
    serviceBurette: (action, stockId) => {
      const state = get(), burette = state.burette;
      const problem = (message: string) => ({ volume_ml: 0, problem: message });
      if (state.isSimulationPaused) return problem('Tiếp tục mô phỏng trước khi nạp hoặc xả buret.');
      if (state.moveMode || state.draggingVesselId || useToolDockStore.getState().dragging)
        return problem('Đặt dụng cụ yên trên bàn và tắt chế độ di chuyển.');
      if (burette.isDispensing) return problem('Đóng khóa buret trước khi nạp hoặc xả.');
      if (useInstrumentStore.getState().hasBurettePresentation(state.pourEpoch))
        return problem('Chờ giọt đang rơi chạm bình trước khi nạp hoặc xả.');
      const filling = action === 'fill';
      const stock = stockId === undefined ? undefined : BURETTE_STOCKS.find(item => item.id === stockId);
      if (stockId !== undefined && (!stock || !filling)) return problem('Chọn dung dịch chuẩn có trong kho mô phỏng.');
      if (stock && burette.currentVolume_ml > 0 && (stock.concentration_M !== burette.concentration_M
        || !sameMolecularFormula(stock.reagentFormula, burette.reagentFormula)))
        return problem('Xả dung dịch đang có vào chất thải trước khi đổi dung dịch chuẩn.');
      const reagentFormula = stock?.reagentFormula ?? burette.reagentFormula;
      const concentration_M = stock?.concentration_M ?? burette.concentration_M;
      const volume_ml = filling ? burette.maxVolume_ml - burette.currentVolume_ml : burette.currentVolume_ml;
      if (!(volume_ml > 0)) return problem(filling ? 'Buret đã đầy.' : 'Buret đang rỗng.');
      const chemical = getChemical(reagentFormula);
      const sample = chemical && buretteAliquot(chemical, reagentFormula, concentration_M, volume_ml,
        useLabEnvironment.getState().conditions.temperature_c);
      if (!sample) return problem('Dung dịch trong buret chưa có dữ liệu định lượng hợp lệ.');

      const historyAction = filling ? 'TITRATE' : 'DISCARD';
      pushHistorySnapshot(historyAction, state.vessels, state.burners,
        'Before servicing the burette', 'Trước khi nạp hoặc xả buret');
      set({
        burette: { ...burette, reagentFormula, concentration_M, currentVolume_ml: filling ? burette.maxVolume_ml : 0 },
        ...(!filling ? {
          wasteMass_g: state.wasteMass_g + sample.mass_g,
          wasteContents: [...state.wasteContents, ...sample.contents.map(row => ({ ...row, location: 'bulk' as const }))],
        } : {}),
      });
      pushHistorySnapshot(historyAction, state.vessels, state.burners,
        filling ? 'Filled the burette from stock' : 'Collected burette solution as waste',
        filling ? 'Nạp dung dịch buret từ kho mô phỏng' : 'Thu gom dung dịch buret vào chất thải');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(state.vessels, state.burners);
      return { volume_ml };
    },
    toggleBuretteStopcock: () => set(s => {
      if (s.isSimulationPaused || s.moveMode || s.draggingVesselId) return s;
      const isDispensing = !s.burette.isDispensing;
      if (isDispensing && (!findBuretteReceiver(s.vessels, s.burette.position) || s.burette.currentVolume_ml <= 0)) return s;
      return { burette: { ...s.burette, isDispensing } };
    }),
    dispenseBuretteDrop: (targetVesselId: string, initialAge_s = 0) => {
      const state = get();
      const burette = state.burette;
      const receiver = state.vessels[targetVesselId];
      if (state.isSimulationPaused || state.moveMode || state.draggingVesselId) return;
      const standPosition = burette.position;
      if (buretteTargetProblem(receiver, standPosition)
        || !useInstrumentStore.getState().canQueueBurettePresentation(state.pourEpoch)) return;
      if (!receiver || receiver.id.startsWith('lesson_vessel_') || receiver.isLocked || receiver.isSealed || receiver.isShattered
        || !Number.isFinite(burette.currentVolume_ml) || burette.currentVolume_ml <= 0) return;
      const chemical = getChemical(burette.reagentFormula);
      if (!chemical || !Number.isFinite(burette.concentration_M) || burette.concentration_M < 0) return;
      const dropVol = Math.min(0.05, burette.currentVolume_ml);
      const sample = buretteAliquot(chemical, burette.reagentFormula, burette.concentration_M, dropVol,
        useLabEnvironment.getState().conditions.temperature_c);
      if (!sample) return;
      const transfer = dispenseAliquot(receiver, sample, dropVol);
      if (transfer.dispensed_ml <= 0) return;
      const presentation = { target: receiver, epoch: state.pourEpoch, standPosition,
        volume_ml: transfer.dispensed_ml, color: sample.color, initialAge_s };
      if (!transfer.failureReason && !makeBurettePresentation(presentation, 1)) return;
      const newVol = Math.max(0, burette.currentVolume_ml - transfer.dispensed_ml);
      const isHeated = vesselHasBurnerHeat(receiver, state.burners);
      const reacted = transfer.failureReason ? { vessel: transfer.vessel, kinetics: null, mixResult: null }
        : reactAliquotMixture(transfer.vessel, state.language, isHeated);
      let lastReading: TitrationPoint | undefined;
      for (let i = state.titrationHistory.length - 1; i >= 0; i--) {
        if (state.titrationHistory[i].vesselId !== targetVesselId) continue;
        lastReading = state.titrationHistory[i];
        break;
      }
      const sampleRevision = receiver.effectSampleRevision ?? 0;
      // A preset can replace a vessel under the same id, and removing a curve
      // must not make an earlier curve eligible to receive new points.
      const previous = lastReading?.runId && lastReading.runId === receiver.titrationRunId
        && lastReading.sampleRevision === sampleRevision
        && lastReading.concentration_M === burette.concentration_M && lastReading.reagentFormula
        && sameMolecularFormula(lastReading.reagentFormula, burette.reagentFormula) ? lastReading : undefined;
      const timestamp = Date.now();
      const runId = previous?.runId ?? (globalThis.crypto?.randomUUID?.() ?? `${timestamp}-${Math.random().toString(36).slice(2)}`);
      const historyKey = `burette:${state.pourEpoch}:${targetVesselId}:${runId}`;
      if (!hasCurrentHistoryCoalesceKey(historyKey))
        pushHistorySnapshot('TITRATE', state.vessels, state.burners, 'Before burette delivery', 'Trước khi cấp mẫu từ buret');
      const measurement = sampleMeasurement(reacted.vessel);
      const point: TitrationPoint = { vesselId: targetVesselId, runId, sampleRevision,
        volumeAdded_ml: (previous?.volumeAdded_ml ?? 0) + transfer.dispensed_ml,
        dispensedVolume_ml: transfer.dispensed_ml, reagentFormula: burette.reagentFormula, concentration_M: burette.concentration_M,
        outcome: transfer.failureReason ? 'spilled' : 'received',
        ph: transfer.failureReason ? null : measurement.ph, color: reacted.vessel.liquidColor || '#ffffff',
        phBasis: transfer.failureReason ? null : measurement.basis,
        phReferenceTemperature_c: transfer.failureReason ? null : measurement.referenceTemperature_c,
        temperature_c: reacted.vessel.temperature_c, timestamp };
      set(current => {
        const activeKinetics = { ...current.activeKinetics }, pendingReactions = { ...current.pendingReactions },
          dissolvingSubstances = { ...current.dissolvingSubstances };
        delete activeKinetics[targetVesselId]; delete pendingReactions[targetVesselId]; delete dissolvingSubstances[targetVesselId];
        if (reacted.kinetics) activeKinetics[targetVesselId] = reacted.kinetics;
        const pending = reacted.kinetics ? null : findPendingReaction(reacted.vessel.substances, reacted.vessel.temperature_c, isHeated, current.language);
        if (pending) pendingReactions[targetVesselId] = { ...pending, vesselId: targetVesselId };
        return { burette: { ...current.burette, currentVolume_ml: newVol,
        isDispensing: newVol > 1e-8 && current.burette.isDispensing },
        titrationHistory: [...current.titrationHistory, point],
        vessels: { ...current.vessels, [targetVesselId]: {
          ...reacted.vessel, titrationRunId: runId,
          acidBaseTitration: transfer.failureReason ? receiver.acidBaseTitration
            : recordAcidBaseDelivery(receiver, burette, transfer.dispensed_ml),
        } },
        activeKinetics, pendingReactions, dissolvingSubstances, lastMixResult: reacted.mixResult };
      });
      if (transfer.failureReason) {
        get().shatterVessel(targetVesselId, transfer.failureReason);
      } else useInstrumentStore.getState().enqueueBurettePresentation(presentation);
      const committed = get();
      pushHistorySnapshot('TITRATE', committed.vessels, committed.burners,
        'Burette delivery', 'Cấp mẫu định lượng từ buret', historyKey);
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(committed.vessels, committed.burners);
    },
    titrationHistory: initialTitrationHistory,
    clearTitrationHistory: (vesselId, runId) => {
      const state = get();
      const remaining = state.titrationHistory.filter(point => point.vesselId !== vesselId
        || (runId !== undefined && (point.runId ?? null) !== runId));
      if (remaining.length === state.titrationHistory.length) return;
      pushHistorySnapshot('TITRATE', state.vessels, state.burners, 'Before clearing vessel readings', 'Trước khi xóa số đo của bình');
      set({ titrationHistory: remaining });
      pushHistorySnapshot('TITRATE', state.vessels, state.burners, 'Cleared vessel readings', 'Đã xóa số đo chuẩn độ của bình');
      set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
      debounceSaveLocalState(state.vessels, state.burners);
    },

    leftSidebarOpen: false,
    rightSidebarOpen: false,
    toggleLeftSidebar: () => set(s => ({ leftSidebarOpen: !s.leftSidebarOpen })),
    toggleRightSidebar: () => set(s => ({ rightSidebarOpen: !s.rightSidebarOpen })),
    setRightSidebarOpen: (open) => set({ rightSidebarOpen: open }),
    openVesselInfo: (id) => set(state => ({ selectedVesselId: id,
      rightSidebarOpen: state.moveMode ? state.rightSidebarOpen : true })),

    soundEnabled: true,
    toggleSound: () => {
      const next = !get().soundEnabled;
      set({ soundEnabled: next });
      labSound.enabled = next;
    },

    pendingDispense: null,
    setPendingDispense: (val) => set({ pendingDispense: val }),

    activeLitmusVesselId: null,
    setActiveLitmusVesselId: (id) => set({ activeLitmusVesselId: id }),

    stirVessel: (id) => {
      const v = get().vessels[id];
      if (!v || !canStirVessel(v) || v.contents.length === 0 || get().isSimulationPaused || get().moveMode) return;
      labSound.playStir();
      useLabSkillsStore.getState().recordAction('vessel_stir');
      // Trigger 3D stirring rod visual effect
      const sequence = ++stirringSequence;
      set({ stirringVesselId: id });
      setTimeout(() => {
        if (stirringSequence === sequence && get().stirringVesselId === id) {
          set({ stirringVesselId: null });
        }
      }, 2500);

      // Mixing changes transport only. Replaying qualitative chemistry here used
      // labels as an unlimited reagent source and restarted completed effects.
      // Quantitative reactions run when material is added or conditions change.

    },

    isDraggingChemical: null,
    setIsDraggingChemical: (chem) => {
      if (get().isDraggingChemical === chem) return;
      set({ isDraggingChemical: chem });
    },

    pouringChemical: null,
    stockDosePending: false,
    triggerPour: (chemical, targetId, amount) => {
      if (movingStockReceiver(get(), targetId)) {
        set({ mixError: uiText('Đặt bình nhận xuống trước khi cấp hóa chất.') }); return;
      }
      if (get().instrumentRinse?.bottleId === targetId) {
        set({ mixError: uiText('Dừng rửa dụng cụ trước khi thêm hóa chất vào bình cấp nước.') }); return;
      }
      const chemData = findChemical(chemical);
      const amt = amount !== undefined ? amount : chemical === 'Na' ? 0.1 : (chemData.type === 'solid' ? 2 : 20);
      const target = get().vessels[targetId];
      if (get().pouringChemical || !target || target.isShattered || target.isSealed || !Number.isFinite(amt) || amt <= 0) return;
      const problem = stockReceiverProblem(target, chemData.type) ?? (chemData.type === 'solid'
        ? chemical === 'Na' ? sodiumStockDoseProblem(target, amt) : solidStockDoseProblem(target, chemical, amt) : null);
      if (problem) { set({ mixError: uiText(problem) }); return; }
      if (chemData.type === 'liquid' && !stockLiquidTarget(target)) {
        set({ mixError: uiText('Không có đường cấp hóa chất qua miệng bình ở tư thế hiện tại.') }); return;
      }
      set({ pouringChemical: { id: ++_stockDoseId, chemical, targetId, type: chemData.type,
        amount: amt, releasedAmount: 0, awaitingContact: true } });
    },
    beginSpatulaDose: targetId => {
      const state = get(), target = state.vessels[targetId], sample = state.spatulaState;
      if (movingStockReceiver(state, targetId)) {
        set({ mixError: uiText('Đặt bình nhận xuống trước khi cấp hóa chất.') }); return false;
      }
      if (state.pouringChemical || spatulaDoses.occupied || state.instrumentRinse?.tool === 'spatula' || state.moveMode || state.isSimulationPaused
        || !target || target.isShattered || target.isSealed || target.isLocked || target.capacity_ml <= 0
        || targetId.startsWith('lesson_vessel_') || !sample.chemical || !Number.isFinite(sample.mass_g) || sample.mass_g <= 0
        || findChemical(sample.chemical).type !== 'solid') return false;
      const problem = stockReceiverProblem(target, 'solid') ?? solidStockDoseProblem(target, sample.chemical, sample.mass_g);
      if (problem) { set({ mixError: uiText(problem) }); return false; }
      const id = ++_stockDoseId;
      if (!spatulaDoses.begin(id, { ...sample, chemical: sample.chemical })) return false;
      set({ spatulaState: { chemical: null, mass_g: 0, color: '#cbd5e1' },
        pouringChemical: { id, chemical: sample.chemical, targetId, type: 'solid', amount: sample.mass_g,
          releasedAmount: 0, awaitingContact: true, source: { kind: 'spatula', color: sample.color } } });
      return true;
    },
    advancePourContact: (doseId, fraction, contacts) => {
      const dose = get().pouringChemical;
      if (!dose || dose.id !== doseId) return Promise.resolve();
      const target = get().vessels[dose.targetId];
      if (!target || target.isShattered || target.isSealed) { get().clearPour(doseId); return Promise.resolve(); }
      if (get().isSimulationPaused) return Promise.resolve();
      const released = releaseDoseAmount(dose, fraction);
      if (released.amount <= 0) return Promise.resolve();
      spatulaDoses.release(dose.id, released.amount);
      set({ pouringChemical: released.dose });
      return animatedDoses.enqueue({ id: dose.id, targetId: dose.targetId, chemical: dose.chemical, amount: released.amount, contacts });
    },
    contactPour: doseId => {
      const dose = get().pouringChemical;
      if (dose && (doseId === undefined || dose.id === doseId)) void get().advancePourContact(dose.id, 1);
    },
    clearPour: doseId => {
      if (doseId !== undefined && get().pouringChemical?.id !== doseId) return;
      const dose = get().pouringChemical;
      set({ pouringChemical: null });
      if (dose) {
        const hadDelivered = (doseSliceCounts.get(dose.id) ?? 0) > 0;
        doseSliceCounts.delete(dose.id);
        doseLastCheckpointAt.delete(dose.id);
        if (hadDelivered && dose.type === 'liquid') {
          const s = get();
          const v = s.vessels[dose.targetId];
          pushHistorySnapshot(
            'POUR',
            s.vessels,
            s.burners,
            `Added ${dose.chemical} to ${v?.name ?? 'vessel'}`,
            `Đã thêm ${dose.chemical} vào ${v?.name ?? 'bình'}`,
            `stock-dose:${dose.id}`,
          );
          debounceSaveLocalState(s.vessels, s.burners);
          set({ canUndo: checkCanUndo(), canRedo: checkCanRedo() });
        }
        returnSpatulaSample(spatulaDoses.close(dose.id));
      }
    },

    vesselPourAnimation: null,
    startVesselPourAnimation: (fromId: string, toId: string) => {
      const from = get().vessels[fromId];
      const to = get().vessels[toId];
      if (!from || !to || from.substances.length === 0 || from.volume_ml <= 0) return;
      labSound.playPour();
      set({
        vesselPourAnimation: { 
          fromId, 
          toId, 
          amount_ml: from.volume_ml,
          initialFromVolume_ml: from.volume_ml,
          initialToVolume_ml: to.volume_ml,
        }
      });
    },
    updatePourVolumeProgress: () => {},
    finishVesselPourAnimation: async () => {
      const anim = get().vesselPourAnimation;
      if (!anim) return;
      const { fromId, toId, amount_ml } = anim;
      set({ vesselPourAnimation: null });
      await get().pourVessel(fromId, toId, amount_ml);
    },

    inFlightPours: persisted?.materials?.inFlightPours ?? [],
    pourEpoch: 0,
    releasePourLiquid: (draft, volume_ml) => {
      const state = get(), source = state.vessels[draft.sourceId];
      if (!source || draft.sourceId.startsWith('lesson_vessel_') || draft.targetId?.startsWith('lesson_vessel_')
        || !Number.isFinite(draft.duration_s) || draft.duration_s <= 0
        || !Number.isFinite(draft.trajectory.timeOfFlight) || draft.trajectory.timeOfFlight < 0
        || [...draft.trajectory.exitPos, ...draft.trajectory.exitVel].some(value => !Number.isFinite(value))
        || state.inFlightPours.some(parcel => parcel.id === draft.id)) return 0;
      const release = decantLiquid(source, null, volume_ml, mobileSolidInventory(source, SimulationEngine.findManager(source.id)));
      if (!release?.spill) return 0;
      const conservationAttempt = massConservationSourceAttempt(source);
      const parcel: PourParcel = { ...draft, practiceSourceAttempt: agclSourceAttempt(source) ?? neutralizationSourceAttempt(source) ?? conservationAttempt,
        sample: prepareAliquotContact(release.spill, state.activeKinetics[source.id]?.program?.id), releasedVolume_ml: release.moved_ml,
        elapsed_s: 0, arrivedFraction: 0 };
      set(s => {
        const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions },
          dissolvingSubstances = { ...s.dissolvingSubstances };
        delete activeKinetics[source.id]; delete pendingReactions[source.id]; delete dissolvingSubstances[source.id];
        const continued = continueReactionAfterOutflow(s.activeKinetics[source.id], release.source, s.language);
        if (continued) activeKinetics[source.id] = continued;
        const pending = continued ? null : findPendingReaction(release.source.substances, release.source.temperature_c, false, s.language);
        if (pending) pendingReactions[source.id] = { ...pending, vesselId: source.id };
        const conservationReceiver = recordConservationTransfer(s.vessels[MASS_CONSERVATION.receiverId], conservationAttempt,
          { released_g: parcel.sample.mass_g });
        return { vessels: { ...s.vessels, [source.id]: release.source,
          ...(conservationAttempt && conservationReceiver ? { [conservationReceiver.id]: conservationReceiver } : {}) },
          inFlightPours: [...s.inFlightPours, parcel], activeKinetics, pendingReactions, dissolvingSubstances };
      });
      debounceSaveLocalState(get().vessels, get().burners);
      return release.moved_ml;
    },
    advancePourTransport: dt => {
      const state = get();
      if (state.isSimulationPaused || !Number.isFinite(dt) || dt <= 0 || !state.inFlightPours.length) return [];
      const arrivals: PourArrival[] = [], remaining: PourParcel[] = [];
      let surfaceWaterExchange = state.surfaceWaterExchange ?? emptySurfaceWaterExchange();
      const overflowEvents: VfxEventMap['vessel:overflow'][] = [];
      const groundEvents: VfxEventMap['spill:impact'][] = [];
      const dropDeposits: Parameters<typeof mergeWorkbenchSpillDeliveries>[1][number][] = [];
      const contactFailures = new Map<string, string>();
      const vessels = { ...state.vessels }, activeKinetics = { ...state.activeKinetics },
        pendingReactions = { ...state.pendingReactions }, dissolvingSubstances = { ...state.dissolvingSubstances };
      let spills = state.spills, lastMixResult = state.lastMixResult, changedVessels = false;
      const recordConservation = (parcel: PourParcel, event: Parameters<typeof recordConservationTransfer>[2]) => {
        const receiver = vessels[MASS_CONSERVATION.receiverId];
        const updated = recordConservationTransfer(receiver, parcel.practiceSourceAttempt, event);
        if (updated && updated !== receiver) {
          vessels[updated.id] = updated;
          changedVessels = true;
        }
      };
      const coating = new Map<string, { volume: number; mass: number }>();
      const changeCoating = (id: string, volume: number, mass: number) => {
        const previous = coating.get(id) ?? { volume: 0, mass: 0 };
        coating.set(id, { volume: Math.max(0, previous.volume + volume), mass: Math.max(0, previous.mass + mass) });
      };
      for (const p of state.inFlightPours) if (p.stage === 'wall' && p.targetId) changeCoating(p.targetId, p.sample.volume_ml, p.sample.mass_g);
      const syncCoating = (id: string) => {
        const v = vessels[id], held = coating.get(id) ?? { volume: 0, mass: 0 };
        if (v && ((v.wallCoating_ml ?? 0) !== held.volume || (v.wallCoatingMass_g ?? 0) !== held.mass)) {
          vessels[id] = { ...v, wallCoating_ml: held.volume, wallCoatingMass_g: held.mass }; changedVessels = true;
        }
      };
      for (const id of Object.keys(vessels)) syncCoating(id);
      const receive = (parcel: PourParcel, contact: typeof parcel.sample, alreadyInside = false) => {
        let accepted_ml = 0, contacted_ml = 0, spill = contact;
        const target = parcel.targetId ? vessels[parcel.targetId] : null;
        if (target && parcel.trajectory.landingKind === 'inside' && parcel.trajectory.targetVesselId === target.id
          && canReceivePour(alreadyInside ? { ...target, isSealed: false } : target) && !target.id.startsWith('lesson_vessel_')) {
          // An inner film already crossed the mouth before any stopper was applied.
          const dispensed = receivePourAliquot(alreadyInside ? { ...target, isSealed: false } : target, contact);
          if (alreadyInside) dispensed.vessel = { ...dispensed.vessel, isSealed: target.isSealed };
          accepted_ml = dispensed.accepted_ml; contacted_ml = dispensed.contacted_ml; spill = dispensed.spill;
          if (dispensed.contacted_ml > 0) {
            const heated = vesselHasBurnerHeat(target, state.burners);
            if (dispensed.failureReason) contactFailures.set(target.id, dispensed.failureReason);
            const received = refreshFlowInventory(dispensed.vessel);
            const reacted = contactFailures.has(target.id) ? { vessel: received, kinetics: null, mixResult: null }
              : reactAliquotMixture(received, state.language, heated);
            delete activeKinetics[target.id]; delete pendingReactions[target.id]; delete dissolvingSubstances[target.id];
            if (reacted.kinetics) activeKinetics[target.id] = reacted.kinetics;
            const pending = findPendingReaction(reacted.vessel.substances, reacted.vessel.temperature_c, heated, state.language);
            if (pending) pendingReactions[target.id] = { ...pending, vesselId: target.id };
            const attempt = parcel.practiceSourceAttempt ?? parcel.agclSourceAttempt;
            const vessel = contactFailures.has(target.id) || !attempt ? reacted.vessel
              : recordNeutralizationDelivery(recordAgClDelivery(reacted.vessel, attempt, contact, accepted_ml), attempt, contact, accepted_ml);
            vessels[target.id] = { ...vessel, recentPourContact: {
              point: pourContactLocal(parcel, target), expiresAt_ms: Date.now() + 1500, remaining_s: 1.5, color: contact.color,
            } }; lastMixResult = reacted.mixResult; changedVessels = true;
            if (!contactFailures.has(target.id)) {
              const retained_g = contact.mass_g - spill.mass_g;
              recordConservation(parcel, target.id === MASS_CONSERVATION.receiverId
                ? { received_g: retained_g } : { diverted_g: retained_g });
            }
          }
        }
        return { accepted_ml, contacted_ml, spill };
      };
      const recordSpill = (parcel: PourParcel, spill: typeof parcel.sample) => {
        if (spill.volume_ml <= 0) return;
        recordConservation(parcel, { spilled_g: spill.mass_g });
        const point = parcel.trajectory.impactPos;
        if (parcel.targetId && parcel.trajectory.landingKind === 'inside' && vessels[parcel.targetId]) {
          const targetVessel = vessels[parcel.targetId];
          const exterior = createOverflowParcel(targetVessel, spill, {
            duration_s: spill.volume_ml / (parcel.releasedVolume_ml / parcel.duration_s),
            sourceId: parcel.sourceId, sourceName: parcel.sourceName, sessionId: parcel.sessionId, temperature_c: spill.temperature_c });
          if (!exterior) throw new Error('Invalid finite overflow receipt');
          remaining.push(exterior);
          overflowEvents.push({
            vesselId: parcel.targetId,
            volume_ml: spill.volume_ml,
            color: spill.color,
            substances: spill.substances,
            angle: -(targetVessel.rotationY ?? 0),
            transported: true,
          });
          return;
        }
        const deposition = parcel.targetId && parcel.trajectory.landingKind === 'inside' && vessels[parcel.targetId]
          ? overflowLandingPosition(vessels[parcel.targetId]) : [point[0], parcel.pointDrop ? point[1] : LAB_PHYSICS.TABLE_SURFACE_Y, point[2]] as [number, number, number];
        if (parcel.pointDrop) dropDeposits.push({ position: deposition, sample: spill, sourceName: parcel.sourceName });
        else spills = mergeWorkbenchSpill(spills, deposition,
          spill.volume_ml, spill.substances, spill.color, parcel.sourceName, spill.mass_g, spill.contents, spill.temperature_c, spill.optics);
        if (parcel.pointDrop) groundEvents.push({ position: deposition, volume_ml: spill.volume_ml, color: spill.color });
      };
      // Existing wall liquid moves first. A newly wetted interval begins moving next step.
      const ordered = [...state.inFlightPours.filter(p => p.stage === 'wall'), ...state.inFlightPours.filter(p => p.stage !== 'wall')];
      for (const original of ordered) {
        let target = original.targetId ? vessels[original.targetId] : null;
        if (original.stage === 'surface' && original.surfaceDrop) {
          const exchange = exchangeSurfaceDropWater(original, dt, target);
          if (exchange.receipt.collected_g > 0 || exchange.receipt.released_g > 0)
            surfaceWaterExchange = addSurfaceWaterExchange(surfaceWaterExchange, exchange.receipt);
          remaining.push(advanceSurfaceDrop(exchange.parcel, dt, target));
          continue;
        }
        if (original.stage === 'overflow' || original.overflowOrigin) {
          const parts = original.stage === 'overflow' ? reconcileOverflowSupport(original, target) : [original];
          for (const part of parts) {
            const next = part.stage === 'overflow' ? advanceOverflowParcel(part, dt) : advancePourParcel(part, dt);
            if (next.parcel.arrivedFraction < 1) remaining.push(next.parcel);
            if (next.contact) {
              const sample = next.contact;
              const sites = overflowImpactSites(next.parcel), portion = scalePourSample(sample, 1 / sites.length);
              spills = sites.length > 1 ? mergeWorkbenchSpillBatch(spills, sites, sample, next.parcel.sourceName)
                : mergeWorkbenchSpill(spills, sites[0], sample.volume_ml, sample.substances, sample.color,
                  next.parcel.sourceName, sample.mass_g, sample.contents, sample.temperature_c, sample.optics);
              for (const position of sites) {
                groundEvents.push({ position, volume_ml: portion.volume_ml, color: portion.color });
              }
            }
          }
          continue;
        }
        if (original.stage === 'wall' && original.wallFilm) {
          changeCoating(original.targetId!, -original.sample.volume_ml, -original.sample.mass_g);
          if (!target || target.isShattered || Math.abs(target.rotationZ ?? 0) > 1e-6
            || target.type !== original.wallFilm.type || target.capacity_ml !== original.wallFilm.capacity_ml
            || (target.bodyRevision ?? 0) !== original.wallFilm.bodyRevision) {
            remaining.push(detachWallFilm(original, target)); syncCoating(original.targetId!); continue;
          }
          const { parcel, contact } = advanceWallFilm(original, dt, target);
          if (parcel.arrivedFraction < 1) {
            remaining.push(parcel); changeCoating(target.id, parcel.sample.volume_ml, parcel.sample.mass_g);
          }
          syncCoating(target.id);
          if (contact) {
            const receipt = receive(parcel, contact, true);
            recordSpill(parcel, receipt.spill);
            arrivals.push({ parcel, sample: contact, accepted_ml: receipt.accepted_ml, contacted_ml: receipt.contacted_ml, spilled_ml: receipt.spill.volume_ml });
          }
          continue;
        }
        const redirected = retargetWallDrop(original, vessels);
        target = redirected.targetId ? vessels[redirected.targetId] : null;
        const { parcel, contact } = advancePourParcel(redirected, dt, target);
        if (contact) {
          let accepted_ml = 0, contacted_ml = 0, spill = contact;
          const attached = target ? attachSurfaceDrop(parcel, contact, target) : null;
          if (attached) {
            remaining.push(attached);
            continue;
          } else if (target && canReceivePour(target) && parcel.trajectory.landingKind === 'inside'
            && parcel.trajectory.targetVesselId === target.id && parcel.trajectory.detailKind === 'wall_inner') {
            const space = availableLiquidVolume(target, contact.mass_g / contact.volume_ml);
            const fraction = Math.max(0, Math.min(1, space / contact.volume_ml));
            const held = scalePourSample(contact, fraction);
            const film = createWallFilm(parcel, held, target);
            if (film) {
              const failure = liquidContactFailure(target, held, held.volume_ml);
              if (failure) contactFailures.set(target.id, failure);
              remaining.push(film); changeCoating(target.id, held.volume_ml, held.mass_g); syncCoating(target.id);
              spill = scalePourSample(contact, 1 - fraction);
            }
          } else {
            const receipt = receive(parcel, contact);
            accepted_ml = receipt.accepted_ml; contacted_ml = receipt.contacted_ml; spill = receipt.spill;
          }
          recordSpill(parcel, spill);
          arrivals.push({ parcel, sample: contact, accepted_ml, contacted_ml, spilled_ml: spill.volume_ml });
        }
        if (parcel.arrivedFraction < 1) remaining.push(parcel);
      }
      const joined = coalesceSurfaceDrops(remaining);
      const exteriorCoating = new Map<string, { volume: number; mass: number }>();
      for (const parcel of joined) if ((parcel.stage === 'overflow' || parcel.stage === 'surface') && parcel.targetId) {
        const location = overflowLocationFractions(parcel), fraction = parcel.stage === 'surface' ? 1 : location.wall + location.queued;
        const held = exteriorCoating.get(parcel.targetId) ?? { volume: 0, mass: 0 };
        exteriorCoating.set(parcel.targetId, { volume: held.volume + parcel.sample.volume_ml * fraction,
          mass: held.mass + parcel.sample.mass_g * fraction });
      }
      for (const [id, vessel] of Object.entries(vessels)) {
        const held = exteriorCoating.get(id) ?? { volume: 0, mass: 0 };
        if ((vessel.outerWallCoating_ml ?? 0) !== held.volume || (vessel.outerWallCoatingMass_g ?? 0) !== held.mass) {
          vessels[id] = { ...vessel, outerWallCoating_ml: held.volume, outerWallCoatingMass_g: held.mass }; changedVessels = true;
        }
      }
      spills = mergeWorkbenchSpillDeliveries(spills, dropDeposits);
      // Air, wall, pool, products and overflow are one material transaction.
      set({ vessels: changedVessels ? vessels : state.vessels, inFlightPours: joined, spills, surfaceWaterExchange,
        activeKinetics: changedVessels ? activeKinetics : state.activeKinetics,
        pendingReactions: changedVessels ? pendingReactions : state.pendingReactions,
        dissolvingSubstances: changedVessels ? dissolvingSubstances : state.dissolvingSubstances, lastMixResult });
      for (const [id, reason] of contactFailures) get().shatterVessel(id, reason);
      for (const arrival of arrivals) if (arrival.parcel.targetId && contactFailures.has(arrival.parcel.targetId)) {
        arrival.spilled_ml += arrival.accepted_ml; arrival.accepted_ml = 0;
      }
      for (const event of overflowEvents) if (!contactFailures.has(event.vesselId)) vfxBus.emit('vessel:overflow', event);
      for (const event of groundEvents) vfxBus.emit('spill:impact', event);
      for (const arrival of arrivals) if (arrival.spilled_ml > 0) ppeService.handleChemicalSplash(arrival.sample.substances, arrival.sample.color);
      debounceSaveLocalState(get().vessels, get().burners);
      return arrivals;
    },

    transferDrySolid: (fromId, toId, mass_g) => {
      const state = get(), source = state.vessels[fromId], receiver = state.vessels[toId];
      if (!source || !receiver) return 0;
      const transfer = transferDrySample(source, receiver, mass_g);
      if (!transfer) return 0;
      const heated = vesselHasBurnerHeat(receiver, state.burners);
      const result = reactAliquotMixture(transfer.receiver, state.language, heated);
      set(s => {
        const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions };
        delete activeKinetics[toId]; delete pendingReactions[toId];
        if (result.kinetics) activeKinetics[toId] = result.kinetics;
        return { vessels: { ...s.vessels, [fromId]: transfer.source, [toId]: result.vessel },
          activeKinetics, pendingReactions, selectedVesselId: toId, lastMixResult: result.mixResult };
      });
      debounceSaveLocalState(get().vessels, get().burners);
      return transfer.mass_g;
    },

    transferLiquidContinuous: (fromId, toId, delta_ml, dropPos) => {
      const state = get();
      if (state.instrumentRinse && [fromId, toId].includes(state.instrumentRinse.bottleId)) return EMPTY_LIQUID_TRANSFER;
      if (fromId.startsWith('lesson_vessel_') || toId?.startsWith('lesson_vessel_')) return EMPTY_LIQUID_TRANSFER;
      const from = state.vessels[fromId], to = toId ? state.vessels[toId] : null;
      if (!from || (toId && !to)) return EMPTY_LIQUID_TRANSFER;
      const transfer = decantLiquid(from, to ?? null, delta_ml, mobileSolidInventory(from, SimulationEngine.findManager(from.id)));
      if (!transfer) return EMPTY_LIQUID_TRANSFER;
      const burners = Object.values(state.burners);
      const isHeated = !!to && vesselHasBurnerHeat(to, state.burners);
      const reacted = transfer.receiver ? transfer.failureReason ? { vessel: transfer.receiver, kinetics: null, mixResult: null }
        : reactAliquotMixture(transfer.receiver, state.language, isHeated) : null;
      const overflow = transfer.spill && to ? createOverflowParcel(reacted?.vessel ?? to, transfer.spill,
        { sourceId: fromId, sourceName: from.name, temperature_c: transfer.spill.temperature_c }) : null;
      if (transfer.spill && to && !overflow) return EMPTY_LIQUID_TRANSFER;
      const ground = transfer.spill && !to ? mergeWorkbenchSpill(state.spills,
        dropPos ?? [from.position[0], LAB_PHYSICS.TABLE_SURFACE_Y, from.position[2]], transfer.spill.volume_ml,
        transfer.spill.substances, transfer.spill.color, from.name, transfer.spill.mass_g, transfer.spill.contents,
        transfer.spill.temperature_c, transfer.spill.optics) : state.spills;
      if (transfer.spill && !to && ground === state.spills) return EMPTY_LIQUID_TRANSFER;
      set(s => {
        const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions }, dissolvingSubstances = { ...s.dissolvingSubstances };
        for (const id of [fromId, ...(toId ? [toId] : [])]) {
          delete activeKinetics[id]; delete pendingReactions[id]; delete dissolvingSubstances[id];
        }
        if (reacted?.kinetics && toId) activeKinetics[toId] = reacted.kinetics;
        const continued = continueReactionAfterOutflow(s.activeKinetics[fromId], transfer.source, s.language);
        if (continued) activeKinetics[fromId] = continued;
        for (const vessel of [transfer.source, ...(reacted ? [reacted.vessel] : [])]) {
          if (activeKinetics[vessel.id]) continue;
          const pending = findPendingReaction(vessel.substances, vessel.temperature_c, false, s.language);
          if (pending) pendingReactions[vessel.id] = { ...pending, vesselId: vessel.id };
        }
        const attempt = agclSourceAttempt(from) ?? neutralizationSourceAttempt(from);
        const assessed = reacted && !transfer.failureReason && attempt
          ? recordNeutralizationDelivery(recordAgClDelivery(reacted.vessel, attempt, transfer.sample, transfer.accepted_ml),
            attempt, transfer.sample, transfer.accepted_ml) : reacted?.vessel;
        const target = assessed && transfer.moved_ml > 0 ? { ...assessed,
          recentPourContact: { point: [0, 0, 0] as [number, number, number], remaining_s: 1.5,
            expiresAt_ms: Date.now() + 1500, color: from.liquidColor } } : assessed;
        const retained = target && overflow ? { ...target,
          outerWallCoating_ml: (target.outerWallCoating_ml ?? 0) + (overflow.stage === 'overflow' ? overflow.sample.volume_ml : 0),
          outerWallCoatingMass_g: (target.outerWallCoatingMass_g ?? 0) + (overflow.stage === 'overflow' ? overflow.sample.mass_g : 0) } : target;
        const vessels = { ...s.vessels, [fromId]: transfer.source, ...(retained && toId ? { [toId]: retained } : {}) };
        const spilled_g = transfer.failureReason ? transfer.sample.mass_g : (transfer.spill?.mass_g ?? 0);
        const retained_g = transfer.sample.mass_g - spilled_g;
        const conservationReceiver = recordConservationTransfer(vessels[MASS_CONSERVATION.receiverId], massConservationSourceAttempt(from), {
          released_g: transfer.sample.mass_g, spilled_g,
          ...(toId === MASS_CONSERVATION.receiverId ? { received_g: retained_g } : { diverted_g: retained_g }),
        });
        if (conservationReceiver) vessels[conservationReceiver.id] = conservationReceiver;
        return { vessels,
          inFlightPours: overflow ? [...s.inFlightPours, overflow] : s.inFlightPours, spills: ground,
          activeKinetics, pendingReactions, dissolvingSubstances, lastMixResult: reacted?.mixResult ?? null };
      });
      if (transfer.failureReason && toId) get().shatterVessel(toId, transfer.failureReason);
      if (overflow && toId && !transfer.failureReason) vfxBus.emit('vessel:overflow', { vesselId: toId, volume_ml: overflow.sample.volume_ml,
        color: overflow.sample.color, substances: overflow.sample.substances, angle: -(to?.rotationY ?? 0), transported: true });
      if (transfer.spill && !to) ppeService.handleChemicalSplash(transfer.spill.substances, transfer.spill.color);
      debounceSaveLocalState(get().vessels, get().burners);
      return transfer.failureReason ? { moved_ml: transfer.moved_ml, accepted_ml: 0, spilled_ml: transfer.moved_ml }
        : { moved_ml: transfer.moved_ml, accepted_ml: transfer.accepted_ml, spilled_ml: transfer.spill?.volume_ml ?? 0 };
    },

    settleVesselMixture: async (id) => {
      const snapshot = get().vessels[id];
      if (!snapshot || snapshot.isShattered || !snapshot.contents.length || get().activeKinetics[id]) return;
      const isHeated = vesselHasBurnerHeat(snapshot, get().burners);
      try {
        const resolved = await resolveMixture(snapshot, get().language, isHeated);
        // Heating, reset or a transfer during resolution invalidates its baseline.
        if (get().vessels[id] !== snapshot || get().activeKinetics[id]) return;
        set(s => ({ vessels: { ...s.vessels, [id]: resolved.vessel },
          activeKinetics: resolved.kinetics ? { ...s.activeKinetics, [id]: resolved.kinetics } : s.activeKinetics,
          lastMixResult: resolved.mixResult }));
      } catch (error) {
        if (get().vessels[id] === snapshot) set({ mixError: error instanceof Error ? error.message : String(error) });
      }
    },

    selectedVesselId: null,
    setSelectedVesselId: (id) => set({ selectedVesselId: id, rightSidebarOpen: !!id }),

    hoveredVesselId: null,
    setHoveredVesselId: (id) => {
      if (get().hoveredVesselId === id) return;
      set({ hoveredVesselId: id });
    },

    nearestPourTargetId: null,
    setNearestPourTargetId: (id) => {
      if (get().nearestPourTargetId === id) return;
      set({ nearestPourTargetId: id });
    },

    draggingVesselId: null,
    setDraggingVesselId: (id) => {
      if (get().draggingVesselId === id && (id !== null || get().nearestPourTargetId === null)) return;
      const state = get();
      if (id && [...moveCarriedVesselIds({ ...state, moveMode: true, draggingVesselId: id })]
        .some(carriedId => state.vessels[carriedId]?.isLocked)) {
        set({ mixError: uiText('Mở khóa bình hoặc vật trong cụm trước khi di chuyển.') });
        return;
      }
      if (id && stockDoseBlocksDrag(state, id)) {
        set({ mixError: uiText('Chờ cấp hóa chất xong rồi di chuyển bình nhận.') });
        return;
      }
      set({ draggingVesselId: id, ...(id === null ? { nearestPourTargetId: null } : {}) });
    },
    updateVesselPosition: (id, pos) => {
      const previous = get().vessels[id];
      if (get().instrumentRinse?.bottleId === id && previous && pos.every(Number.isFinite)
        && pos.some((coordinate, axis) => Math.abs(coordinate - previous.position[axis]) >= 0.0001)) get().cancelInstrumentRinse();
      set(s => {
      if (!s.vessels[id] || s.vessels[id].isLocked) return s;
      if (!pos.every(Number.isFinite)) return s;
      const currentVessel = s.vessels[id];
      let finalPos = pos;
      if (s.snapToGrid) {
        finalPos = [
          Math.round(pos[0] * 2) / 2,
          pos[1],
          Math.round(pos[2] * 2) / 2
        ];
      }
      if (finalPos.every((coordinate, axis) => Math.abs(coordinate - currentVessel.position[axis]) < 0.0001)) return s;
      let updated = {
        ...s.vessels,
        [id]: { ...currentVessel, position: finalPos }
      };

      // 1. Synchronize slotted test tubes when test tube rack is moved
      if (currentVessel.type === 'test_tube_rack' && currentVessel.slottedTestTubeIds) {
        const dx = finalPos[0] - currentVessel.position[0];
        const dy = finalPos[1] - currentVessel.position[1];
        const dz = finalPos[2] - currentVessel.position[2];
        for (const tubeId of currentVessel.slottedTestTubeIds) {
          if (updated[tubeId]) {
            const oldPos = updated[tubeId].position;
            updated[tubeId] = {
              ...updated[tubeId],
              position: [oldPos[0] + dx, oldPos[1] + dy, oldPos[2] + dz]
            };
          }
        }
      }

      // 2. Synchronize gripped vessel when tongs are moved
      if (currentVessel.type === 'tongs' && currentVessel.grippedVesselId) {
        const gId = currentVessel.grippedVesselId;
        if (updated[gId]) {
          const dx = finalPos[0] - currentVessel.position[0];
          const dy = finalPos[1] - currentVessel.position[1];
          const dz = finalPos[2] - currentVessel.position[2];
          const oldPos = updated[gId].position;
          updated[gId] = {
            ...updated[gId],
            position: [oldPos[0] + dx, oldPos[1] + dy, oldPos[2] + dz]
          };
        }
      }

      // 3. If a slotted test tube is dragged away from its rack (> 1.2m), un-slot it
      if (currentVessel.type === 'test_tube') {
        for (const [rId, r] of Object.entries(updated)) {
          if (r.type === 'test_tube_rack' && r.slottedTestTubeIds?.includes(id)) {
            const distFromRack = Math.hypot(finalPos[0] - r.position[0], finalPos[2] - r.position[2]);
            if (distFromRack > 1.2) {
              updated[rId] = {
                ...r,
                slottedTestTubeIds: r.slottedTestTubeIds.filter(tid => tid !== id)
              };
            }
          }
        }
      }

      // 4. If a vessel held by tongs is dragged away, release grip
      if (currentVessel.heldByTongsId) {
        const tId = currentVessel.heldByTongsId;
        if (updated[tId]) {
          const distFromTongs = Math.hypot(finalPos[0] - updated[tId].position[0], finalPos[2] - updated[tId].position[2]);
          if (distFromTongs > 1.0) {
            updated[tId] = { ...updated[tId], grippedVesselId: undefined };
            updated[id] = { ...updated[id], heldByTongsId: undefined };
          }
        }
      }

      // 5. Synchronize filter funnel mounted in neck of this vessel (if flask/beaker moved)
      const dx = finalPos[0] - currentVessel.position[0];
      const dy = finalPos[1] - currentVessel.position[1];
      const dz = finalPos[2] - currentVessel.position[2];
      for (const [fId, f] of Object.entries(updated)) {
        if (f.type === 'filter_funnel' && fId !== id) {
          const distToF = Math.hypot(f.position[0] - currentVessel.position[0], f.position[2] - currentVessel.position[2]);
          if (distToF < 0.6 && f.position[1] > currentVessel.position[1] + 0.5) {
            updated[fId] = {
              ...f,
              position: [f.position[0] + dx, f.position[1] + dy, f.position[2] + dz]
            };
          }
        }
      }

      if (relocationMovesLockedVessel(s.vessels, updated) || stockDoseBlocksRelocation(s, updated)) return s;
      updated = relocateVesselStocks(s.vessels, updated, moveCarriedVesselIds(s));
      debounceSaveLocalState(updated, s.burners);
      return { vessels: updated };
      });
    },

    moveMode: false,
    setMoveMode: (active) => set(s => ({ moveMode: active,
      ...(!active ? { draggingVesselId: null, nearestPourTargetId: null } : {}),
      ...(active && s.burette.isDispensing ? { burette: { ...s.burette, isDispensing: false } } : {}) })),

    canUndo: false,
    canRedo: false,
    undo: () => {
      if (get().instrumentRinse) { set({ globalWarning: 'Dừng rửa hoặc chờ rửa xong trước khi hoàn tác.' }); return; }
      if (get().pouringChemical || get().stockDosePending) {
        set({ globalWarning: 'Chờ lần cấp hóa chất kết thúc hoặc hủy chuyển mẫu trước khi hoàn tác.' }); return;
      }
      const prev = stepUndo();
      if (prev) {
        useInstrumentStore.getState().clearPipettePresentations();
        useInstrumentStore.getState().clearBurettePresentations();
        experimentEngine.restoreContamination(prev.snapshot.materials?.toolContamination);
        shardManager.restoreLabSnapshot(prev.snapshot.materials?.glassDebris, prev.snapshot.vessels);
        restorePhysicalLab(prev.snapshot.materials?.physics);
        set({
          vessels: prev.snapshot.vessels,
          vesselIds: Object.keys(prev.snapshot.vessels),
          burners: prev.snapshot.burners,
          burnerIds: Object.keys(prev.snapshot.burners),
          inFlightPours: prev.snapshot.materials?.inFlightPours ?? [],
          pipetteSample: prev.snapshot.materials?.pipetteSample ?? null,
          burette: restoreBurette(prev.snapshot.materials?.burette),
          titrationHistory: prev.snapshot.materials?.titrationHistory ?? [],
          toolContamination: experimentEngine.getContaminatedTools(),
          spills: normalizeSpillFootprints(prev.snapshot.materials?.spills ?? {}), wasteMass_g: prev.snapshot.materials?.wasteMass_g ?? 0,
          wasteContents: prev.snapshot.materials?.wasteContents ?? [],
          workbenchEscapedGas_g: prev.snapshot.materials?.workbenchEscapedGas_g ?? {},
          surfaceWaterExchange: prev.snapshot.materials?.surfaceWaterExchange ?? emptySurfaceWaterExchange(),
          pourEpoch: get().pourEpoch + 1, isPouring: false,
          activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {},
          canUndo: checkCanUndo(),
          canRedo: checkCanRedo()
        });
        debounceSaveLocalState(prev.snapshot.vessels, prev.snapshot.burners);
      }
    },
    redo: () => {
      if (get().instrumentRinse) { set({ globalWarning: 'Dừng rửa hoặc chờ rửa xong trước khi làm lại.' }); return; }
      if (get().pouringChemical || get().stockDosePending) {
        set({ globalWarning: 'Chờ lần cấp hóa chất kết thúc hoặc hủy chuyển mẫu trước khi làm lại.' }); return;
      }
      const next = stepRedo();
      if (next) {
        useInstrumentStore.getState().clearPipettePresentations();
        useInstrumentStore.getState().clearBurettePresentations();
        experimentEngine.restoreContamination(next.snapshot.materials?.toolContamination);
        shardManager.restoreLabSnapshot(next.snapshot.materials?.glassDebris, next.snapshot.vessels);
        restorePhysicalLab(next.snapshot.materials?.physics);
        set({
          vessels: next.snapshot.vessels,
          vesselIds: Object.keys(next.snapshot.vessels),
          burners: next.snapshot.burners,
          burnerIds: Object.keys(next.snapshot.burners),
          inFlightPours: next.snapshot.materials?.inFlightPours ?? [],
          pipetteSample: next.snapshot.materials?.pipetteSample ?? null,
          burette: restoreBurette(next.snapshot.materials?.burette),
          titrationHistory: next.snapshot.materials?.titrationHistory ?? [],
          toolContamination: experimentEngine.getContaminatedTools(),
          spills: normalizeSpillFootprints(next.snapshot.materials?.spills ?? {}), wasteMass_g: next.snapshot.materials?.wasteMass_g ?? 0,
          wasteContents: next.snapshot.materials?.wasteContents ?? [],
          workbenchEscapedGas_g: next.snapshot.materials?.workbenchEscapedGas_g ?? {},
          surfaceWaterExchange: next.snapshot.materials?.surfaceWaterExchange ?? emptySurfaceWaterExchange(),
          pourEpoch: get().pourEpoch + 1, isPouring: false,
          activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {},
          canUndo: checkCanUndo(),
          canRedo: checkCanRedo()
        });
        debounceSaveLocalState(next.snapshot.vessels, next.snapshot.burners);
      }
    },

    lastMixResult: null,
    isMixing: false,
    mixError: null,

    timeScale: 1,
    setTimeScale: (scale) => {
      if (Number.isFinite(scale) && scale >= 0.1 && scale <= 8) set({ timeScale: scale });
    },

    mixSubstances: async (
      targetId,
      newChemical,
      addedVolume_ml = 20,
      onAccepted,
      { revealInspector = true, doseId, isFirstSlice = true, isFinalSlice = true } = {},
    ) => {
      if (get().instrumentRinse?.bottleId === targetId) {
        set({ mixError: uiText('Dừng rửa dụng cụ trước khi thêm hóa chất vào bình cấp nước.') }); return;
      }
      const mixEpoch = get().pourEpoch;
      const isAnimatedDose = doseId !== undefined;
      const inspectorPatch = revealInspector && (!isAnimatedDose || isFirstSlice) ? { rightSidebarOpen: true } : {};
      let acknowledged = false;
      const accept = () => { if (!acknowledged) { acknowledged = true; onAccepted?.(); } };
      const contactDoseId = onAccepted ? get().pouringChemical?.id : undefined;
      const original = get().vessels[targetId];
      if (!original || targetId.startsWith('lesson_vessel_') || original.isSealed || original.isShattered
        || !Number.isFinite(addedVolume_ml) || addedVolume_ml <= 0) return;
      const chemData = findChemical(newChemical);
      const isCoalescedLiquidDose = isAnimatedDose && chemData.type === 'liquid';
      const historyCoalesceKey = isCoalescedLiquidDose ? `stock-dose:${doseId}` : undefined;
      const shouldCommitCheckpoint = () => {
        if (!isCoalescedLiquidDose || isFirstSlice || isFinalSlice) return true;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const lastMs = doseLastCheckpointAt.get(doseId!) ?? 0;
        if (nowMs - lastMs >= 350) {
          doseLastCheckpointAt.set(doseId!, nowMs);
          return true;
        }
        return false;
      };
      const recordDoseCheckpoint = (
        vessels: Record<string, VesselState>,
        burners: Record<string, BurnerState>,
        en: string,
        vi: string,
      ) => {
        if (!shouldCommitCheckpoint()) return;
        if (isCoalescedLiquidDose) {
          doseLastCheckpointAt.set(doseId!, typeof performance !== 'undefined' ? performance.now() : Date.now());
        }
        pushHistorySnapshot('POUR', vessels, burners, en, vi, historyCoalesceKey);
        debounceSaveLocalState(vessels, burners);
      };
      const receiverProblem = stockReceiverProblem(original, chemData.type);
      if (receiverProblem) { set({ mixError: uiText(receiverProblem) }); return; }
      let prepared: ReturnType<typeof prepareStockAddition>;
      try {
        prepared = prepareStockAddition(original, chemData, newChemical, addedVolume_ml,
          useLabEnvironment.getState().conditions.temperature_c);
      } catch (error) {
        set({ mixError: error instanceof Error ? error.message : String(error) });
        return;
      }
      if (!prepared) return;
      const isSolid = chemData.type === 'solid';
      const meteredVessel = isSolid
        ? recordIronCopperDose(original, prepared.vessel, newChemical, prepared.contactedAmount) : prepared.vessel;
      const stockFailure = prepared.incoming && liquidContactFailure(original, prepared.incoming, prepared.contactedAmount);
      if (!isSolid && stockFailure) {
        // Breaking the receiver cannot erase the incoming dose.
        const dose = prepared.incoming!;
        get().addSpill(original.position, dose.volume_ml, dose.substances, dose.color,
          original.name, dose.mass_g, dose.contents);
        get().shatterVessel(targetId, stockFailure);
        accept();
        return;
      }
      if (prepared.spill) {
        const spill = prepared.spill;
        // The retained stock and displaced solvent share one observable commit.
        get().addSpill(original.position, spill.volume_ml, spill.substances, spill.color,
          original.name, spill.mass_g, spill.contents, targetId, { temperature_c: spill.temperature_c, optics: spill.optics,
            retainedReceiver: prepared.contactedAmount > 0 ? meteredVessel : undefined });
        // addSpill commits the retained receiver together with displaced solvent.
        accept();
      }
      if (prepared.contactedAmount <= 0) return;
      const surfaceLocalY = vesselLiquidSurfaceY(meteredVessel);
      const contactPlumeColor = resolveContactPlumeColor(newChemical, original, prepared.incoming?.color);
      const shouldSetContact = !isSolid
        || (meteredVessel.volume_ml > 0.4 && !!contactPlumeColor && contactPlumeColor !== '#ffffff' && contactPlumeColor !== '#f8fafc');
      const vessel = { ...meteredVessel, outerWallCoating_ml: get().vessels[targetId].outerWallCoating_ml,
        outerWallCoatingMass_g: get().vessels[targetId].outerWallCoatingMass_g,
        ...(shouldSetContact ? { recentPourContact: { point: [0, surfaceLocalY, 0] as [number, number, number],
          expiresAt_ms: Date.now() + 1800, remaining_s: 1.8, color: contactPlumeColor } } : {}) };
      const isHeated = vesselHasBurnerHeat(vessel, get().burners);
      // Direct (non-animated) additions emit an immediate calibrated surface ripple;
      // animated bottle/dropper/spatula doses emit continuous world-space ripples + splash droplets directly.
      if (!isAnimatedDose || isFirstSlice) {
        const rippleIntensity = Math.min(0.85, 0.24 + Math.sqrt(Math.max(0.05, prepared.contactedAmount)) * 0.16);
        vfxBus.emit('surface:ripple', { localPoint: [0, surfaceLocalY, 0], vesselId: targetId, intensity: rippleIntensity });
      }
      const newTotalVolume_ml = vessel.volume_ml;
      const newTotalMass_g = vessel.mass_g;
      const newDensity = vessel.density_g_ml;
      const newSubstances = vessel.substances;
      const existingContents = vessel.contents;
      const newImmOrganicVol = vessel.immiscibleOrganicVolume_ml || 0;
      const newImmOrganicColor = vessel.immiscibleOrganicColor;

      // Check safety rules immediately
      const safetyViolations = checkSafetyViolations(newSubstances, isHeated, vessel.temperature_c);
      const criticalViolation = safetyViolations.find(v => v.level === 'CRITICAL');
      if (criticalViolation) {
        set({ globalWarning: get().language === 'en' ? criticalViolation.message_en : criticalViolation.message_vi });
      }

      // Trigger realistic procedural audio tailored to state & morphology (skip mid-stream slices to eliminate distortion)
      if (!isAnimatedDose || isFirstSlice) {
        if (chemData.type === 'solid') {
          const morph = getSolidMorphology(newChemical);
          const hasWater = vessel.volume_ml > 0.05;
          if (morph === 'GRANULES' || morph === 'CHIPS') {
            if (hasWater) {
              labSound.playLiquidPlunge?.(0.55);
            } else {
              labSound.playTap();
            }
          } else if (morph === 'RIBBON' || morph === 'TURNINGS' || morph === 'FILINGS') {
            if (hasWater) labSound.playLiquidPlunge?.(0.45);
            else labSound.playTap();
          } else if (morph === 'PELLET') {
            if (hasWater && (newChemical === 'Na' || newChemical === 'K')) {
              labSound.playLiquidPlunge?.(0.65);
              labSound.playSodiumSizzlePop(0.35);
            } else if (hasWater) {
              labSound.playLiquidPlunge?.(0.5);
            } else {
              labSound.playTap();
            }
          } else {
            if (hasWater) labSound.playLiquidPlunge?.(0.35);
            labSound.playPowder();
          }
        } else if (!isAnimatedDose) {
          labSound.playPour();
        }
      }

      const playReactionAcoustic = (reactionId?: string, hasGas?: boolean, hasPrecipitate?: boolean, isBoiling?: boolean) => {
        const prevRxId = get().activeKinetics[targetId]?.reactionId;
        if (isAnimatedDose && !isFirstSlice && prevRxId === reactionId) return;
        const style = resolveReactionAcousticStyle(vessel, reactionId, hasGas, hasPrecipitate);
        const rxLow = (reactionId ?? '').toLowerCase();
        if (rxLow.includes('na2so3') || rxLow.includes('cu_conc_h2so4') || rxLow.includes('fes_hcl')) {
          labSound.playEffervescence?.('so2_simmer', 1.6);
        } else if (rxLow.includes('cac2') || rxLow.includes('kmno4_hcl') || rxLow.includes('naclo_hcl')) {
          labSound.playEffervescence?.('acetylene_fierce', 1.7);
        } else if (rxLow.includes('fermentation') || rxLow.includes('limewater') || rxLow.includes('caoh2_co2')) {
          labSound.playEffervescence?.('fermentation_gentle', 1.6);
        } else if (style === 'fine_h2' || style === 'vigorous_mg' || style === 'co2_foam' || style === 'o2_catalytic' || style === 'acid_dilution_hiss') {
          labSound.playEffervescence?.(style, style === 'vigorous_mg' ? 1.8 : 1.5);
        } else if (rxLow.includes('pbi2') || rxLow.includes('golden_rain') || rxLow.includes('agno3_k2cro4') || rxLow.includes('cu_agno3') || rxLow.includes('zn_agno3') || rxLow.includes('tollens') || rxLow.includes('silver_mirror')) {
          labSound.playCrystallineChime?.();
        } else if (style === 'complex_swirl') {
          labSound.playPrecipitateBloom?.(true);
        } else if (style === 'precipitate_bloom') {
          labSound.playPrecipitateBloom?.(false);
        } else if (hasGas || isBoiling) {
          labSound.playFizz();
        }
      };

      // Determine liquid color: only set if actual liquid solvent is present!
      const hasLiquidInVessel = newTotalVolume_ml > 0.05 && (
        newSubstances.some(sub => findChemical(sub)?.type !== 'solid') || !isSolid
      );
      const newLiquidColor = hasLiquidInVessel 
        ? (vessel.liquidColor || (!isSolid ? chemData.color : undefined))
        : undefined;

      // 1. Check if reaction requires conditions (e.g. heating by burner) that are not yet met
      const pendingCondition = findPendingReaction(newSubstances, vessel.temperature_c, isHeated, get().language);
      if (pendingCondition) {
        const updatedVessel: VesselState = {
          ...vessel,
          substances: newSubstances,
          contents: existingContents,
          volume_ml: newTotalVolume_ml,
          immiscibleOrganicVolume_ml: newImmOrganicVol,
          immiscibleOrganicColor: newImmOrganicColor,
          mass_g: newTotalMass_g,
          density_g_ml: newDensity,
          volume: Math.min(1.0, newTotalVolume_ml / vessel.capacity_ml),
          liquidColor: newLiquidColor
        };
        set(s => ({
          vessels: { ...s.vessels, [targetId]: updatedVessel },
          pendingReactions: { ...s.pendingReactions, [targetId]: { ...pendingCondition, vesselId: targetId } },
          globalWarning: pendingCondition.requiredCondition,
          selectedVesselId: targetId,
          ...inspectorPatch,
        }));
        accept();
        return;
      }

      const contactMixture = { ...vessel, contents: existingContents, substances: newSubstances,
        volume_ml: newTotalVolume_ml, volume: newTotalVolume_ml / vessel.capacity_ml,
        mass_g: newTotalMass_g, density_g_ml: newDensity, liquidColor: newLiquidColor,
        environment: useLabEnvironment.getState().conditions };
      const contactPlan = planSodiumWater(contactMixture, get().language)
        ?? planMetalAcid(contactMixture, get().language)
        ?? planConditionedContact(contactMixture, get().language, isHeated)
        ?? (isSolid && sameMolecularFormula(newChemical, 'Fe') ? planPreparedIronCopper(contactMixture, get().language) : null);
      const publishContact = (plan: { vessel: VesselState; kinetics: ActiveKineticsState; mixResult: MixResult }) => {
        playReactionAcoustic(plan.kinetics.reactionId, plan.kinetics.hasGas, plan.kinetics.hasPrecipitate, plan.vessel.isBoiling);
        set(s => {
          const prevKin = s.activeKinetics[targetId];
          const continuousKinetics = isAnimatedDose && prevKin && prevKin.reactionId === plan.kinetics.reactionId && prevKin.progress < 0.92
            ? { ...plan.kinetics, startTime: prevKin.startTime }
            : plan.kinetics;
          const updated = { ...s.vessels, [targetId]: plan.vessel };
          recordDoseCheckpoint(updated, s.burners, 'Reagents contact; reaction begins', 'Thuốc thử tiếp xúc; bắt đầu phản ứng');
          return { vessels: updated, activeKinetics: { ...s.activeKinetics, [targetId]: continuousKinetics },
            lastMixResult: plan.mixResult, selectedVesselId: targetId, ...inspectorPatch,
            canUndo: checkCanUndo(), canRedo: checkCanRedo() };
        });
        if (!isAnimatedDose || isFirstSlice) useLabSkillsStore.getState().recordAction('vessel_mix');
        accept();
      };
      if (contactPlan) {
        publishContact(contactPlan);
        return;
      }
      if (isLandoltCandidate(existingContents)) {
        set(s => ({ vessels: { ...s.vessels, [targetId]: contactMixture },
          globalWarning: get().language === 'vi' ? 'Mẫu đồng hồ iốt nằm ngoài miền mô hình nước/iodate/sulfite/sulfate Na/K; giữ nguyên lượng chất đã thêm.'
            : 'This iodine-clock mixture is outside the supported aqueous Na/K iodate/sulfite/sulfate model; added matter is retained.' }));
        accept();
        return;
      }

      // 2. Try multi-step stoichiometric chemistry engine first (Instant & completely offline)
      const multiStep = executeMultiStepReactions(
        existingContents,
        newSubstances,
        newTotalVolume_ml,
        vessel.temperature_c,
        isHeated,
        get().language,
        { preserveQuantities: true, vesselContact: contactMixture }
      );

      const aluminumPlan = planAluminumMaterialReaction(contactMixture, multiStep);
      if (aluminumPlan) {
        publishContact(aluminumPlan);
        return;
      }

      if (multiStep.reactionsOccurred.length > 0 && multiStep.combinedMixResult) {
        const localResult = multiStep.combinedMixResult;
        const primaryRx = multiStep.reactionsOccurred[0];

        if (multiStep.isExplosion) {
          vfxBus.emit('explosion', {
            vesselId: targetId,
            position: vessel.position,
            intensity: 1.0,
            isDangerous: true
          });
          labSound.playExplosion();
          labSound.playAlarm();
        } else {
          playReactionAcoustic(primaryRx.reactionId, multiStep.hasGas, multiStep.hasPrecipitate, multiStep.isBoiling);
          if (localResult.is_dangerous && (!isAnimatedDose || isFirstSlice)) {
            labSound.playAlarm();
          }
        }

        const vfxRecipe = primaryRx.reactionId ? getReactionVfxRecipe(primaryRx.reactionId) : null;
        const prevKin = get().activeKinetics[targetId];
        const preserveMultiStepRun = isAnimatedDose && !!prevKin && prevKin.reactionId === primaryRx.reactionId && prevKin.progress < 0.92;
        const kineticsItem: ActiveKineticsState = {
          vesselId: targetId,
          reactionId: primaryRx.reactionId,
          startTime: preserveMultiStepRun ? prevKin.startTime : Date.now(),
          duration: vfxRecipe?.duration || (multiStep.isExplosion ? 2.2 : 5.0),
          progress: preserveMultiStepRun ? Math.min(0.65, prevKin.progress) : 0,
          reactionName: localResult.summary,
          equation: localResult.equation,
          initialLiquidColor: preserveMultiStepRun ? prevKin.initialLiquidColor : (vessel.liquidColor || chemData.color),
          targetLiquidColor: multiStep.finalLiquidColor || vessel.liquidColor || chemData.color,
          hasGas: multiStep.hasGas,
          gasColor: multiStep.gasColor,
          hasPrecipitate: multiStep.hasPrecipitate,
          precipitateColor: multiStep.precipitateColor,
          precipitateSubstance: multiStep.precipitateSubstance || vfxRecipe?.precipitate?.substance,
          dissolvingReactants: extractDissolvingReactants(newSubstances),
          targetTemp: multiStep.finalTemperature_c
        };

        // Calculate updated vessel state with clean stoichiometric consumption of moles and products
        const updatedVessel: VesselState = {
          ...vessel,
          substances: multiStep.updatedSubstances,
          contents: multiStep.updatedContents,
          stockMotion: multiStep.stockMotion ?? vessel.stockMotion,
          volume_ml: multiStep.finalVolume_ml,
          immiscibleOrganicVolume_ml: newImmOrganicVol,
          immiscibleOrganicColor: newImmOrganicColor,
          mass_g: newTotalMass_g,
          density_g_ml: newDensity,
          volume: Math.min(1.0, multiStep.finalVolume_ml / vessel.capacity_ml),
          liquidColor: multiStep.finalLiquidColor || newLiquidColor,
          turbidity: multiStep.finalTurbidity ?? vessel.turbidity,
          hasPrecipitate: multiStep.hasPrecipitate,
          precipitateColor: multiStep.precipitateColor,
          precipitateSubstance: multiStep.precipitateSubstance || vfxRecipe?.precipitate?.substance,
          precipitateAmount_g: multiStep.precipitateAmount_g || 0,
          isBoiling: multiStep.isBoiling,
          hasGas: multiStep.hasGas,
          gasColor: multiStep.gasColor,
          isExplosion: multiStep.isExplosion,
          temperature_c: multiStep.finalTemperature_c,
          ph: multiStep.finalPh, phModel: multiStep.phModel,
          phReferenceTemperature_c: multiStep.phReferenceTemperature_c
        };

        set(s => {
          const updated = { ...s.vessels, [targetId]: updatedVessel };
          const activeKinetics = { ...s.activeKinetics, [targetId]: kineticsItem };
          recordDoseCheckpoint(updated, s.burners, `Added ${newChemical} to ${vessel.name}`, `Đã thêm ${newChemical} vào ${vessel.name}`);
          return {
            lastMixResult: localResult,
            vessels: updated,
            activeKinetics,
            ...inspectorPatch,
            selectedVesselId: targetId,
            canUndo: checkCanUndo(),
            canRedo: checkCanRedo()
          };
        });
        accept();
        return;
      }

      // Known aqueous speciation is not an invented irreversible reaction.
      // Keep dilution/buffer mixing local and retire the old playback baseline.
      const verified = planVerifiedContact(contactMixture, get().language, isHeated);
      if (verified) {
        publishContact(verified);
        return;
      }
      if (multiStep.phModel && multiStep.reactionsOccurred.length === 0) {
        const mixed: VesselState = {
          ...vessel, contents: multiStep.updatedContents, substances: multiStep.updatedSubstances,
          stockMotion: multiStep.stockMotion ?? vessel.stockMotion,
          volume_ml: newTotalVolume_ml, volume: Math.min(1, newTotalVolume_ml / vessel.capacity_ml),
          mass_g: newTotalMass_g, density_g_ml: newDensity,
          immiscibleOrganicVolume_ml: newImmOrganicVol, immiscibleOrganicColor: newImmOrganicColor,
          ph: multiStep.finalPh, phModel: multiStep.phModel,
          phReferenceTemperature_c: multiStep.phReferenceTemperature_c,
          liquidColor: solutionIndicatorColor(multiStep.updatedContents, multiStep.finalPh) ?? newLiquidColor,
          hasGas: false, hasPrecipitate: multiStep.hasPrecipitate,
          precipitateAmount_g: multiStep.precipitateAmount_g ?? 0,
          precipitateSubstance: multiStep.precipitateSubstance,
          precipitateColor: multiStep.precipitateColor, isExplosion: false,
        };
        set(s => {
          const updated = { ...s.vessels, [targetId]: mixed };
          const activeKinetics = { ...s.activeKinetics };
          const dissolvingSubstances = { ...s.dissolvingSubstances };
          delete activeKinetics[targetId];
          delete dissolvingSubstances[targetId];
          recordDoseCheckpoint(updated, s.burners, 'Mixed aqueous solution', 'Trộn dung dịch và cập nhật cân bằng');
          return { vessels: updated, activeKinetics, dissolvingSubstances, lastMixResult: null,
            selectedVesselId: targetId, ...inspectorPatch, canUndo: checkCanUndo(), canRedo: checkCanRedo() };
        });
        accept();
        return;
      }

      // 2. Resolve program via 5-tier resolution pipeline and apply Conservation Ledger
      // Delay flipping isMixing by 120ms so instant local library lookups never cause sidebar flicker during smooth pouring.
      if (get().mixError !== null) set({ mixError: null });
      let mixingTimer: ReturnType<typeof setTimeout> | undefined = setTimeout(() => {
        if (get().pourEpoch === mixEpoch) set({ isMixing: true });
      }, 120);
      try {
        const { program: resolvedProgram, provenance } = await resolveReactionProgram(
          newSubstances,
          existingContents,
          { isHeated, temperature_c: vessel.temperature_c, volume_ml: newTotalVolume_ml, lang: get().language }
        );

        if (get().pourEpoch !== mixEpoch) return;
        if (onAccepted) {
          await waitForDoseResume(targetId, contactDoseId, mixEpoch);
          if (get().isSimulationPaused) return;
        }
        const liveTarget = get().vessels[targetId];
        if (get().pourEpoch !== mixEpoch || !liveTarget || liveTarget.isShattered || liveTarget.isSealed
          || liveTarget.effectSampleRevision !== original.effectSampleRevision) return;
        if (provenance === 'fallback') {
          // Unverified contact is still a finite colored mixture. A fallback
          // animation is not evidence for new products, heat, gas or kinetics.
          set(s => {
            const activeKinetics = { ...s.activeKinetics }, pendingReactions = { ...s.pendingReactions },
              dissolvingSubstances = { ...s.dissolvingSubstances };
            delete activeKinetics[targetId]; delete pendingReactions[targetId]; delete dissolvingSubstances[targetId];
            const updated = { ...s.vessels, [targetId]: { ...vessel, liquidColor: newLiquidColor } };
            recordDoseCheckpoint(updated, s.burners, 'Mixed solution', 'Pha trộn dung dịch');
            return { vessels: updated, activeKinetics, pendingReactions, dissolvingSubstances,
              lastMixResult: null, selectedVesselId: targetId, ...inspectorPatch,
              canUndo: checkCanUndo(), canRedo: checkCanRedo() };
          });
          accept();
          return;
        }
        const baseVessel: VesselState = {
          ...vessel,
          substances: newSubstances,
          contents: existingContents,
          mass_g: newTotalMass_g,
          density_g_ml: newDensity,
          volume_ml: newTotalVolume_ml,
          immiscibleOrganicVolume_ml: newImmOrganicVol,
          immiscibleOrganicColor: newImmOrganicColor,
          volume: Math.min(1.0, newTotalVolume_ml / vessel.capacity_ml),
          temperature_c: vessel.temperature_c
        };

        const finalLedger = applyProgramToLedger(resolvedProgram, baseVessel, 1.0);
        const initialLedger = applyProgramToLedger(resolvedProgram, baseVessel, 0.0);

        // Flammability/hazard labels alone do not establish an explosion.
        const isHazardExplosion = initialLedger.isExplosion === true || finalLedger.isExplosion === true;

        // Grounded initial state at xi = 0 (before progression begins):
        const startingVessel: VesselState = {
          ...baseVessel,
          substances: newSubstances,
          contents: initialLedger.contents || existingContents,
          liquidColor: baseVessel.liquidColor || newLiquidColor,
          hasPrecipitate: vessel.hasPrecipitate ?? false,
          precipitateColor: vessel.precipitateColor,
          precipitateSubstance: vessel.precipitateSubstance,
          precipitateMorphology: vessel.precipitateMorphology,
          precipitateAmount_g: vessel.precipitateAmount_g || 0,
          isBoiling: false,
          hasGas: false,
          gasColor: undefined,
          isExplosion: false,
          temperature_c: baseVessel.temperature_c,
          mass_g: baseVessel.mass_g
        };

        const warningMsg = get().language === 'vi' ? resolvedProgram.chemistry.warning_vi : resolvedProgram.chemistry.warning_en;
        if (warningMsg) {
          set({ globalWarning: warningMsg });
        }

        const hasProducts = resolvedProgram.chemistry.species.some(s => s.role === 'product');
        const reactantFormulas = hasProducts
          ? resolvedProgram.chemistry.species.filter(s => s.role === 'reactant').map(s => s.formula)
          : [];
        const prevProgramKin = get().activeKinetics[targetId];
        const keepSessionStart = isAnimatedDose && !!prevProgramKin && prevProgramKin.reactionId === resolvedProgram.id && prevProgramKin.progress < 0.92;
        const kineticsItem: ActiveKineticsState = {
          vesselId: targetId,
          reactionId: resolvedProgram.id,
          startTime: keepSessionStart ? prevProgramKin.startTime : Date.now(),
          duration: resolvedProgram.visual?.duration_s || 5.0,
          progress: 0,
          reactionName: get().language === 'vi' ? resolvedProgram.explain.observation_vi : resolvedProgram.explain.observation_en,
          equation: resolvedProgram.chemistry.equation,
          initialLiquidColor: startingVessel.liquidColor || chemData.color,
          targetLiquidColor: finalLedger.liquidColor || chemData.color,
          hasGas: finalLedger.hasGas ?? false,
          gasColor: finalLedger.gasColor,
          hasPrecipitate: finalLedger.hasPrecipitate ?? false,
          precipitateColor: finalLedger.precipitateColor,
          precipitateSubstance: finalLedger.precipitateSubstance,
          precipitateMorphology: (finalLedger.precipitateMorphology as any) || (resolvedProgram.visual?.after?.precipitate?.morphology as any),
          dissolvingReactants: extractDissolvingReactants(newSubstances, reactantFormulas),
          targetTemp: finalLedger.temperature_c ?? baseVessel.temperature_c,
          timeWarp: resolvedProgram.visual?.timeWarp,
          program: resolvedProgram,
          initialVesselBaseline: baseVessel
        };

        if (isHazardExplosion) {
          vfxBus.emit('explosion', {
            vesselId: targetId,
            position: vessel.position,
            intensity: 1.0,
            isDangerous: true
          });
          labSound.playExplosion();
          labSound.playAlarm();
        } else {
          playReactionAcoustic(resolvedProgram.id, finalLedger.hasGas, finalLedger.hasPrecipitate, finalLedger.isBoiling);
        }

        set(s => {
          const updated = { ...s.vessels, [targetId]: startingVessel };
          const activeKinetics = { ...s.activeKinetics, [targetId]: kineticsItem };
          recordDoseCheckpoint(updated, s.burners, `Added ${newChemical} to ${vessel.name}`, `Đã thêm ${newChemical} vào ${vessel.name}`);
          return {
            lastMixResult: {
              reaction_detected: true,
              summary: kineticsItem.reactionName,
              equation: kineticsItem.equation,
              new_vessel_state: {
                liquid_color: startingVessel.liquidColor,
                has_precipitate: startingVessel.hasPrecipitate,
                precipitate_color: startingVessel.precipitateColor,
                is_boiling: startingVessel.isBoiling,
                has_gas: startingVessel.hasGas,
                gas_color: startingVessel.gasColor,
                is_explosion: startingVessel.isExplosion
              }
            } as unknown as MixResult,
            vessels: updated,
            activeKinetics,
            ...inspectorPatch,
            selectedVesselId: targetId,
            canUndo: checkCanUndo(),
            canRedo: checkCanRedo()
          };
        });
        accept();
      } catch (e: any) {
        if (get().pourEpoch === mixEpoch) set({ mixError: e.message });
      } finally {
        if (mixingTimer) { clearTimeout(mixingTimer); mixingTimer = undefined; }
        if (get().pourEpoch === mixEpoch && get().isMixing) set({ isMixing: false });
      }
    },

    pourVessel: async (fromId, toId, customAmount_ml, { revealInspector = true } = {}) => {
      const state = get(), from = state.vessels[fromId], to = state.vessels[toId];
      if (!from || !to || fromId === toId || from.isSealed || to.isSealed || from.isShattered || to.isShattered) return;
      const requested = customAmount_ml ?? from.volume_ml;
      if (!Number.isFinite(requested) || requested <= 0) return;
      get().transferLiquidContinuous(fromId, toId, requested);
      if (get().vessels[fromId] === from) return;
      labSound.playPour();
      await get().settleVesselMixture(toId);
      if (get().pourEpoch !== state.pourEpoch) return;
      set(s => {
        pushHistorySnapshot('POUR', s.vessels, s.burners, 'Poured ' + from.name + ' into ' + to.name, 'Đã rót ' + from.name + ' vào ' + to.name);
        debounceSaveLocalState(s.vessels, s.burners);
        return { ...(revealInspector ? { rightSidebarOpen: true } : {}),
          selectedVesselId: toId, canUndo: checkCanUndo(), canRedo: checkCanRedo() };
      });
    },

    resetWorkbench: () => {
      invalidateStockDoses();
      useInstrumentStore.getState().clearPipettePresentations();
      useInstrumentStore.getState().clearBurettePresentations();
      experimentEngine.resetContamination();
      useToolDockStore.setState({ positions: {}, deployed: {}, dragging: null });
      restorePhysicalLab();
      shardManager.restoreSnapshot();
      set({
        activeStepIndex: 0,
        selfConfirmedSteps: [],
        examReport: null,
        inFlightPours: [], pourEpoch: get().pourEpoch + 1, isPouring: false,
        pipetteSample: null,
        burette: restoreBurette(),
        instrumentRinse: null,
        toolContamination: experimentEngine.getContaminatedTools(),
        activeTool: 'none',
        activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {},
        vessels: defaultVessels,
        vesselIds: Object.keys(defaultVessels),
        burners: sanitizedBurners,
        burnerIds: Object.keys(sanitizedBurners),
        spills: {},
        wasteMass_g: 0,
        wasteContents: [],
        workbenchEscapedGas_g: {},
        surfaceWaterExchange: emptySurfaceWaterExchange(),
        selectedVesselId: null,
        hoveredVesselId: null,
        hoveredBurnerId: null,
        selectedBurnerId: null,
        cobaltGlassActive: false,
        lastBurnerReaction: null,
        draggingVesselId: null,
        lastMixResult: null,
        isMixing: false,
        globalWarning: null,
        titrationHistory: []
      });
      pushHistorySnapshot('RESET', defaultVessels, sanitizedBurners, 'Workbench reset', 'Đặt lại bàn thí nghiệm');
      debounceSaveLocalState(defaultVessels, sanitizedBurners);
    }
  };
});
