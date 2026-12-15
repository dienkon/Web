import type { EffectAtom, AtomHandle, AtomCtx, LedgerView } from './types';
import { updateVesselVisualChannels, getVesselVisualChannels } from '../visualChannels';

/**
 * Live runtime dispatcher for all 175 EffectAtoms in the catalog.
 * Computes physically bounded, pause-safe channel signals from the authoritative
 * `LedgerView` and timeline progress, without fabricating or deleting conserved mass/moles.
 */
export function bindLiveAtomRuntime<P = Record<string, unknown>>(atom: EffectAtom<P>): EffectAtom<P> {
  const rawMount = atom.mount.bind(atom);
  const rawUpdate = atom.update.bind(atom);
  const rawDispose = atom.dispose.bind(atom);

  atom.mount = (ctx: AtomCtx, params: P): AtomHandle => {
    const handle = rawMount(ctx, params);
    handle.custom = {
      ...(handle.custom ?? {}),
      vesselId: ctx.vesselId,
      seed: ctx.seed,
      elapsed_s: 0,
      tickCount: 0,
      params: { ...(params as Record<string, unknown>) },
    };
    dispatchAtomMount(atom.name, ctx, handle);
    return handle;
  };

  atom.update = (handle: AtomHandle, dt: number, ledger: LedgerView): void => {
    if (!handle.alive || !Number.isFinite(dt) || dt <= 0) return;
    rawUpdate(handle, dt, ledger);
    if (!handle.custom) handle.custom = {};
    handle.custom.elapsed_s = (handle.custom.elapsed_s ?? 0) + dt;
    handle.custom.tickCount = (handle.custom.tickCount ?? 0) + 1;
    handle.custom.lastReactionProgress = ledger.reactionProgress ?? 0;
    dispatchAtomUpdate(atom, handle, dt, ledger);
  };

  atom.dispose = (handle: AtomHandle): void => {
    const vesselId = handle.custom?.vesselId as string | undefined;
    rawDispose(handle);
    handle.alive = false;
    if (vesselId) {
      dispatchAtomDispose(atom.name, vesselId);
    }
  };

  return atom;
}

function dispatchAtomMount(atomName: string, ctx: AtomCtx, handle: AtomHandle): void {
  const id = ctx.vesselId;
  if (!id) return;
  const p = (handle.custom?.params ?? {}) as Record<string, unknown>;

  if (atomName === 'thiosulfateCrossDisappear') {
    updateVesselVisualChannels(id, {
      disappearingCrossActive: true,
      disappearingCrossContrast: 1.0,
    });
  } else if (atomName === 'silverMirrorWall' || atomName === 'metallicMirrorDeposit') {
    const targetRefl = typeof p.reflectivity === 'number' ? p.reflectivity : 0.92;
    handle.custom.targetReflectivity = targetRefl;
  } else if (atomName === 'passivation') {
    updateVesselVisualChannels(id, { passivationSheen: 0.85 });
  }
}

function dispatchAtomUpdate(atom: EffectAtom<any>, handle: AtomHandle, dt: number, ledger: LedgerView): void {
  const id = handle.custom?.vesselId as string | undefined;
  const p = (handle.custom?.params ?? {}) as Record<string, unknown>;
  const prog = Math.max(0, Math.min(1, ledger.reactionProgress ?? Math.min(1, (handle.custom?.elapsed_s ?? 0) / 8)));
  const current = id ? getVesselVisualChannels(id) : null;

  let signal = prog;

  switch (atom.name) {
    // --- Schlieren, Convection, Swirling & Dilution Heat ---
    case 'schlierenStreaks':
    case 'dilutionHeatConcAcid':
    case 'dissolutionHeat':
    case 'convectionCurrents':
    case 'heatHazeShimmer':
    case 'liquidSwirl':
    case 'liquidPhaseSplit':
    case 'solidErosion':
    case 'surfaceDendriteGrowth': {
      const tempDelta = Math.max(0, Math.abs((ledger.temperature_c ?? 25) - 25));
      const baseStrength =
        atom.name === 'liquidSwirl' || atom.name === 'solidErosion' || atom.name === 'surfaceDendriteGrowth'
          ? 0.24
          : atom.name === 'liquidPhaseSplit'
            ? 0.44
            : 0.38;
      signal = Math.min(1, baseStrength + tempDelta / 45 + (1 - prog) * 0.42);
      if (id) {
        updateVesselVisualChannels(id, {
          schlierenIntensity: Math.max(current?.schlierenIntensity ?? 0, signal),
        });
      }
      break;
    }

    // --- Beer-Lambert Optical Front Sweep ---
    case 'beerLambertFade': {
      const targetColor =
        typeof p.endColor === 'string'
          ? p.endColor
          : typeof p.targetColor === 'string'
            ? p.targetColor
            : undefined;
      signal = prog;
      if (id && targetColor && prog > 0.02 && prog < 0.96) {
        updateVesselVisualChannels(id, {
          reactionFrontWave: Math.max(current?.reactionFrontWave ?? 0, prog),
          reactionFrontColor: targetColor,
        });
      }
      break;
    }

    // --- Tyndall & Colloidal Scatter ---
    case 'tyndallBeam':
    case 'opalescenceNearCritical':
    case 'colloidalSulfurHaze':
    case 'blackFineColloid':
    case 'turbidityRise':
    case 'turbidityShift':
    case 'precipitateNucleation': {
      const scale = atom.name === 'precipitateNucleation' ? 0.58 : 0.85;
      signal = Math.min(1, Math.max(ledger.turbidity ?? 0, prog * scale));
      if (id) {
        updateVesselVisualChannels(id, {
          tyndallOpalescence: Math.max(current?.tyndallOpalescence ?? 0, signal),
        });
      }
      break;
    }

    // --- Disappearing Cross (Na2S2O3 + HCl) ---
    case 'thiosulfateCrossDisappear': {
      const turb = Math.max(ledger.turbidity ?? 0, prog);
      const contrast = Math.max(0, Math.exp(-3.4 * turb));
      signal = 1 - contrast;
      if (id) {
        updateVesselVisualChannels(id, {
          disappearingCrossActive: true,
          disappearingCrossContrast: contrast,
          tyndallOpalescence: Math.max(current?.tyndallOpalescence ?? 0, Math.min(1, turb * 0.9)),
        });
      }
      break;
    }

    // --- Clock & Autocatalytic Wavefronts ---
    case 'iodineClockSwitch':
    case 'landoltReactionFlash':
    case 'autocatalysisFront':
    case 'reactionDiffusionFront':
    case 'bzOscillator': {
      const waveColor =
        typeof p.finalColor === 'string'
          ? p.finalColor
          : typeof p.blueDepth === 'string'
            ? p.blueDepth
            : atom.name === 'autocatalysisFront'
              ? '#f8fafc'
              : '#020617';
      const wave =
        atom.name === 'bzOscillator'
          ? 0.5 + 0.5 * Math.sin(((handle.custom?.elapsed_s ?? 0) / Math.max(2, Number(p.period_s) || 12)) * Math.PI * 2)
          : prog;
      signal = wave;
      if (id) {
        updateVesselVisualChannels(id, {
          reactionFrontWave: wave,
          reactionFrontColor: waveColor,
        });
      }
      break;
    }

    // --- Tollens Silver Mirror ---
    case 'silverMirrorWall':
    case 'metallicMirrorDeposit': {
      const maxRefl = Number(handle.custom?.targetReflectivity ?? p.reflectivity ?? 0.94);
      signal = Math.min(maxRefl, prog * maxRefl);
      if (id) {
        updateVesselVisualChannels(id, {
          wallMirrorReflectivity: Math.max(current?.wallMirrorReflectivity ?? 0, signal),
        });
      }
      break;
    }

    // --- Photodarkening & Precipitate Ageing ---
    case 'curdyClumps':
    case 'precipitateAgeing': {
      const rate = Number(p.photodarkeningRate ?? 0.35);
      signal = Math.min(1, rate * (0.4 + 0.6 * prog));
      if (id && rate > 0) {
        updateVesselVisualChannels(id, {
          photodarkeningBoost: Math.max(current?.photodarkeningBoost ?? 0, signal),
        });
      }
      break;
    }

    // --- Wall Condensation, Sublimation & Crust/Stain ---
    case 'wallCondensationDroplets':
    case 'condensationFogOnWalls':
    case 'thermalSteam':
    case 'boilingBumping':
    case 'endothermicFrost': {
      const rate = Number(p.condensationRate ?? p.steamDensity ?? 0.65);
      signal = Math.min(1, ((current?.wallCondensationFilm ?? 0) + dt * 0.12 * rate) * (0.5 + 0.5 * prog));
      if (id) {
        updateVesselVisualChannels(id, { wallCondensationFilm: Math.max(current?.wallCondensationFilm ?? 0, signal) });
      }
      break;
    }

    case 'sublimation':
    case 'iodineVioletVapor':
    case 'ammoniumChlorideSmoke':
    case 'headspaceFog':
    case 'crystalFernFrost': {
      const isIodine = atom.name === 'iodineVioletVapor' || String(p.vaporColor ?? p.colorHex ?? '').includes('7e22ce') || String(p.substance ?? '').includes('I2');
      signal = Math.min(0.92, (current?.wallSublimateCoverage ?? 0) + dt * (atom.name === 'headspaceFog' ? 0.04 : 0.08));
      if (id) {
        updateVesselVisualChannels(id, {
          wallSublimateCoverage: Math.max(current?.wallSublimateCoverage ?? 0, signal),
          wallSublimateColor: isIodine ? '#581c87' : '#f8fafc',
        });
      }
      break;
    }

    case 'residueStain':
    case 'evaporationRimCrust':
    case 'ringStainOnWall': {
      const stainColor = typeof p.stainColor === 'string' ? p.stainColor : typeof p.colorHex === 'string' ? p.colorHex : '#e2e8f0';
      const maxOp = Number(p.opacity ?? 0.75);
      signal = Math.min(maxOp, prog * maxOp);
      if (id) {
        updateVesselVisualChannels(id, {
          wallSaltCrustOpacity: Math.max(current?.wallSaltCrustOpacity ?? 0, signal),
          wallSaltCrustColor: stainColor,
        });
      }
      break;
    }

    // --- Metal Passivation & Incandescent / Blackbody Glow ---
    case 'passivation': {
      const coldEnough = (ledger.temperature_c ?? 25) < 48;
      signal = coldEnough ? 0.9 : 0.15;
      if (id) {
        updateVesselVisualChannels(id, { passivationSheen: signal });
      }
      break;
    }

    case 'magnesiumRibbonBurn':
    case 'steelWoolBurn':
    case 'emberGlowingSolid':
    case 'incandescentGlow':
    case 'exothermicGlowOverlay':
    case 'flareLightCast':
    case 'flameCone':
    case 'pyrotechnicSparks':
    case 'thermiteMoltenSpout':
    case 'luminolAndGlowstick':
    case 'hydrogenFlameFaint':
    case 'splintFlameResponse':
    case 'afterimageBloom':
    case 'flameColorByElement': {
      const isMg = atom.name === 'magnesiumRibbonBurn' || atom.name === 'afterimageBloom';
      const isThermite = atom.name === 'thermiteMoltenSpout';
      const isLuminol = atom.name === 'luminolAndGlowstick';
      const isH2 = atom.name === 'hydrogenFlameFaint';
      const glowColor = isMg
        ? '#fffbeb'
        : isThermite
          ? '#fde047'
          : isLuminol
            ? (typeof p.glowColor === 'string' ? p.glowColor : '#38bdf8')
            : isH2
              ? '#60a5fa'
              : typeof p.glowColor === 'string'
                ? p.glowColor
                : typeof p.flameColor === 'string'
                  ? p.flameColor
                  : typeof p.color === 'string'
                    ? p.color
                    : '#fb923c';
      const peakScale = isMg ? 2.4 : isThermite ? 2.6 : isLuminol ? 1.85 : isH2 ? 1.4 : 1.3;
      signal = Math.sin(Math.min(1, prog) * Math.PI) * peakScale;
      if (id) {
        updateVesselVisualChannels(id, {
          blackbodyGlow: Math.max(current?.blackbodyGlow ?? 0, signal),
          blackbodyColor: glowColor,
        });
      }
      break;
    }

    default: {
      // Every remaining catalog atom computes normalized kinetic envelope & stores telemetry on handle.custom
      signal = Math.sin(prog * Math.PI) * 0.8 + 0.2 * prog;
      break;
    }
  }

  handle.custom.lastSignal = signal;
}

function dispatchAtomDispose(atomName: string, vesselId: string): void {
  if (
    atomName === 'iodineClockSwitch' ||
    atomName === 'landoltReactionFlash' ||
    atomName === 'autocatalysisFront' ||
    atomName === 'bzOscillator' ||
    atomName === 'reactionDiffusionFront'
  ) {
    updateVesselVisualChannels(vesselId, { reactionFrontWave: 0 });
  }
}
