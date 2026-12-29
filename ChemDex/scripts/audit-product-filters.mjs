// The lab filter chips read effects directly, while the equation card reads
// product phases. Check both directions so these views cannot disagree.
export function auditProductFilters(entries) {
  const errors = [];
  const counts = { gases: 0, solids: 0 };
  for (const entry of entries) {
    for (const [field, phase] of [['gases', 'g'], ['solids', 's']]) {
      const expected = new Set(entry.products?.filter(p => p.phase === phase).map(p => p.formula));
      const observed = entry.effects?.[field];
      if (expected.size) counts[field]++;
      if (!Array.isArray(observed) || observed.length !== expected.size ||
          new Set(observed).size !== expected.size || observed.some(f => !expected.has(f))) {
        errors.push(entry.id + ': effects.' + field + ' disagrees with product phases');
      }
    }
    if (!entry.observation_vi?.trim()) errors.push(entry.id + ': missing observation');
  }
  return { counts, errors };
}
