import type { CatalogIndex, ChainResult } from '../../../../shared/chemistry/reaction-catalog.mjs';
import { loadSharedReactionCatalog } from '../../../../shared/chemistry/catalog-loader.mjs';

let indexPromise: Promise<CatalogIndex> | null = null;
export function loadLocalCatalog(): Promise<CatalogIndex> {
  if (!indexPromise) indexPromise = Promise.all([
    loadSharedReactionCatalog(),
    import('../../../../shared/chemistry/reaction-catalog.mjs'),
  ]).then(([data, chemistry]) => chemistry.createCatalogIndex(data))
    .catch(error => { indexPromise = null; throw error; });
  return indexPromise;
}

export async function requestCatalogChain(body: {
  action: 'analyze' | 'generate';
  chain?: string;
  start?: string;
  end?: string;
  minSteps?: number;
  skip?: number;
  intermediate?: string;
}): Promise<ChainResult> {
  const [index, chemistry] = await Promise.all([loadLocalCatalog(), import('../../../../shared/chemistry/reaction-catalog.mjs')]);
  return chemistry.solveCatalogRequest(index, body);
}
