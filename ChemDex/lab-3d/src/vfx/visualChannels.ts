/**
 * visualChannels.ts — Per-Vessel Transient Optical & Physical Visual Channels
 *
 * Bridges declarative EffectAtoms / ReactionVisualControllers to 3D shaders and
 * vessel-conforming meshes without mutating conserved mass/moles/temperature in
 * the authoritative chemistry ledger.
 */

export interface VesselVisualChannels {
  /** Refractive density-gradient shimmer (0..1) during conc. acid dilution or strong thermal plumes. */
  schlierenIntensity: number;
  /** Rayleigh/Tyndall colloidal opalescent scatter (0..1) for sols (S, Fe(OH)3 sol, Prussian blue). */
  tyndallOpalescence: number;
  /** Whether the disappearing-cross paper target beneath the vessel is active (Na2S2O3 + acid). */
  disappearingCrossActive: boolean;
  /** Remaining visual contrast (0..1) of the black 'X' beneath the vessel as turbidity obscures it. */
  disappearingCrossContrast: number;
  /** Tollens inner-wall silver mirror reflectivity override/boost (0..1). */
  wallMirrorReflectivity: number;
  /** Inner headspace dew / condensation droplet coverage (0..1). */
  wallCondensationFilm: number;
  /** Cold-wall resublimated crystal coverage (0..1) for I2 or NH4Cl. */
  wallSublimateCoverage: number;
  wallSublimateColor: string;
  /** Dried meniscus salt ring / permanganate / iron stain opacity (0..1). */
  wallSaltCrustOpacity: number;
  wallSaltCrustColor: string;
  /** High-temperature solid blackbody/incandescent glow (0..2.5) for Mg, Fe, C, thermite. */
  blackbodyGlow: number;
  blackbodyColor: string;
  /** Protective oxide passivation sheen (0..1) on Fe/Al/Cr in cold concentrated HNO3/H2SO4. */
  passivationSheen: number;
  /** Spatial 3D clock/autocatalytic wavefront progress (0..1, 0 = inactive). */
  reactionFrontWave: number;
  reactionFrontColor: string;
  /** Light/UV dose multiplier for photosensitive precipitates (AgCl, AgBr). */
  photodarkeningBoost: number;
}

const DEFAULT_CHANNELS: Readonly<VesselVisualChannels> = Object.freeze({
  schlierenIntensity: 0,
  tyndallOpalescence: 0,
  disappearingCrossActive: false,
  disappearingCrossContrast: 1,
  wallMirrorReflectivity: 0,
  wallCondensationFilm: 0,
  wallSublimateCoverage: 0,
  wallSublimateColor: '#f8fafc',
  wallSaltCrustOpacity: 0,
  wallSaltCrustColor: '#f8fafc',
  blackbodyGlow: 0,
  blackbodyColor: '#fb923c',
  passivationSheen: 0,
  reactionFrontWave: 0,
  reactionFrontColor: '#020617',
  photodarkeningBoost: 0,
});

const channelStore = new Map<string, VesselVisualChannels>();

export function getVesselVisualChannels(vesselId: string): Readonly<VesselVisualChannels> {
  return channelStore.get(vesselId) ?? DEFAULT_CHANNELS;
}

export function updateVesselVisualChannels(
  vesselId: string,
  patch: Partial<VesselVisualChannels>,
): VesselVisualChannels {
  let entry = channelStore.get(vesselId);
  if (!entry) {
    entry = { ...DEFAULT_CHANNELS };
    channelStore.set(vesselId, entry);
  }
  Object.assign(entry, patch);
  return entry;
}

export function decayVesselVisualChannels(dt_s: number): void {
  if (!Number.isFinite(dt_s) || dt_s <= 0) return;
  const fastDecay = Math.exp(-dt_s / 1.8);
  const slowDecay = Math.exp(-dt_s / 8.0);
  for (const [id, ch] of channelStore.entries()) {
    ch.schlierenIntensity *= fastDecay;
    ch.tyndallOpalescence *= slowDecay;
    ch.blackbodyGlow *= fastDecay;
    ch.photodarkeningBoost *= fastDecay;
    if (ch.schlierenIntensity < 1e-3) ch.schlierenIntensity = 0;
    if (ch.tyndallOpalescence < 1e-3) ch.tyndallOpalescence = 0;
    if (ch.blackbodyGlow < 1e-3) ch.blackbodyGlow = 0;
    if (ch.photodarkeningBoost < 1e-3) ch.photodarkeningBoost = 0;
    if (
      ch.schlierenIntensity === 0 &&
      ch.tyndallOpalescence === 0 &&
      !ch.disappearingCrossActive &&
      ch.wallMirrorReflectivity < 1e-3 &&
      ch.wallCondensationFilm < 1e-3 &&
      ch.wallSublimateCoverage < 1e-3 &&
      ch.wallSaltCrustOpacity < 1e-3 &&
      ch.blackbodyGlow === 0 &&
      ch.passivationSheen < 1e-3 &&
      ch.reactionFrontWave < 1e-3
    ) {
      channelStore.delete(id);
    }
  }
}

export function clearVesselVisualChannels(vesselId?: string): void {
  if (vesselId) channelStore.delete(vesselId);
  else channelStore.clear();
}
