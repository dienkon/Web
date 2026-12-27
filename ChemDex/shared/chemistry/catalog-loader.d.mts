import type { ReactionCatalog } from './reaction-catalog.mjs';

export interface SharedChainRecord {
  id?: string;
  substances: string[];
  reactionIds: string[];
  equations?: string[];
  workups?: string[];
  family?: string;
}

export interface SharedReactionChainsDataset {
  schema?: string;
  count?: number;
  catalogDigest?: string;
  chains: SharedChainRecord[];
}

export function loadSharedReactionCatalog(): Promise<ReactionCatalog>;
export function loadSharedReactionChains(): Promise<SharedReactionChainsDataset>;
