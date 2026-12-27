let catalogPromise = null;
let chainsPromise = null;

function isNodeRuntime() {
  return (
    typeof process !== 'undefined' &&
    Boolean(process.versions && process.versions.node)
  );
}

async function readSharedJsonInNode(filename) {
  const fsSpecifier = ['node', 'fs'].join(':');
  const pathSpecifier = ['node', 'path'].join(':');
  const urlSpecifier = ['node', 'url'].join(':');
  const [fsMod, pathMod, urlMod] = await Promise.all([
    import(/* @vite-ignore */ fsSpecifier),
    import(/* @vite-ignore */ pathSpecifier),
    import(/* @vite-ignore */ urlSpecifier),
  ]);
  const fs = fsMod.default ?? fsMod;
  const path = pathMod.default ?? pathMod;
  const { fileURLToPath } = urlMod;

  const candidates = [];
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(path.resolve(here, '..', filename));
  } catch {
    // Fallback to cwd-relative resolution below.
  }
  candidates.push(
    path.resolve(process.cwd(), 'shared', filename),
    path.resolve(process.cwd(), '..', 'shared', filename),
  );

  for (const file of candidates) {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  }
  throw new Error(`Shared dataset not found: ${filename}`);
}

async function fetchSharedJson(filename) {
  if (typeof window === 'undefined' && isNodeRuntime()) {
    return readSharedJsonInNode(filename);
  }

  const urls = [`/shared/${filename}`, `../shared/${filename}`];
  let lastErr = null;

  if (typeof fetch === 'function') {
    for (const url of urls) {
      try {
        const res = await fetch(url, { credentials: 'same-origin' });
        if (res.ok) {
          return await res.json();
        }
        lastErr = new Error(`HTTP ${res.status} loading ${url}`);
      } catch (err) {
        lastErr = err;
      }
    }
  }

  if (isNodeRuntime()) {
    return readSharedJsonInNode(filename);
  }

  throw lastErr ?? new Error(`Unable to load /shared/${filename}`);
}

/**
 * Loads the shared 11,000+ reaction catalog JSON via browser HTTP cache (single
 * shared asset across all ChemDex apps) or filesystem read in Node/Vitest.
 */
export function loadSharedReactionCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetchSharedJson('reaction-catalog.generated.json').catch((err) => {
      catalogPromise = null;
      throw err;
    });
  }
  return catalogPromise;
}

/**
 * Loads the shared 15,000 three-step reaction chains JSON lazily.
 */
export function loadSharedReactionChains() {
  if (!chainsPromise) {
    chainsPromise = fetchSharedJson('reaction-chains.generated.json').catch((err) => {
      chainsPromise = null;
      throw err;
    });
  }
  return chainsPromise;
}
