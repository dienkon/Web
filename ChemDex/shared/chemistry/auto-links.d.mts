export function resolveAutoExperiment(equation: string, kind?: string): {id:string; href:string} | null;
export function resolveCatalogAuto(entry: import('./reaction-catalog.mjs').ReactionEntry): ReturnType<typeof resolveAutoExperiment>;
