import { useAppStore } from '../../store/useAppStore';
import { debounceSaveLocalState, pushHistorySnapshot, canUndo, canRedo } from '../../store/persistence';
import { shardManager } from '../../damage/Shards';
import { PourSessionState } from './modes';

/**
 * STORE BRIDGE: Single authoritative interface between PourController and useAppStore.
 * Ensures state updates are atomic, history snapshots are singular, and reactions are evaluated properly.
 */
export const storeBridge = {
  /**
   * Commits an inter-vessel pour: transfers substances, conserves mass/moles/temp,
   * creates exactly 1 history undo snapshot, and triggers chemistry reaction kinetics.
   */
  commitVesselPour: async (
    fromId: string,
    toId: string,
    poured_ml: number,
    initialFromVol?: number,
    initialToVol?: number
  ): Promise<void> => {
    const store = useAppStore.getState();
    await store.pourVessel(fromId, toId, poured_ml);
  },

  /** Finalize material already moved, including a pour entirely onto the table. */
  completeLivePour: async (fromId: string, toId: string | null): Promise<void> => {
    const epoch = useAppStore.getState().pourEpoch;
    if (toId) await useAppStore.getState().settleVesselMixture(toId);
    const store = useAppStore.getState();
    if (store.pourEpoch !== epoch) return;
    const materials = { inFlightPours: store.inFlightPours, spills: store.spills,
      wasteMass_g: store.wasteMass_g, wasteContents: store.wasteContents,
      surfaceWaterExchange: store.surfaceWaterExchange,
      pipetteSample: store.pipetteSample, toolContamination: store.toolContamination, workbenchEscapedGas_g: store.workbenchEscapedGas_g,
      burette: store.burette, titrationHistory: store.titrationHistory,
      glassDebris: shardManager.snapshot() };
    pushHistorySnapshot('POUR', store.vessels, store.burners, 'Poured sample', 'Rót mẫu định lượng', materials);
    debounceSaveLocalState(store.vessels, store.burners, materials);
    useAppStore.setState({ canUndo: canUndo(), canRedo: canRedo() });
  },

  commitAddChemical: async (targetId: string, chemical: string, amount: number): Promise<void> => {
    const store = useAppStore.getState();
    await store.mixSubstances(targetId, chemical, amount);
  },

  /**
   * Adds an environmental spill onto workbench at exact contact coordinates.
   */
  recordSpill: (
    position: [number, number, number],
    volume_ml: number,
    substances: string[],
    color: string,
    sourceName: string = 'Vessel'
  ): void => {
    if (!Number.isFinite(volume_ml) || volume_ml <= 0) return;
    const store = useAppStore.getState();
    store.addSpill(position, volume_ml, substances, color, sourceName);
  },

  /**
   * Cancels pouring session without mutating volume or leaving dangling particles/audio.
   */
  cancelPour: (session: PourSessionState): void => {
    const store = useAppStore.getState();
    store.setNearestPourTargetId(null);
  }
};
