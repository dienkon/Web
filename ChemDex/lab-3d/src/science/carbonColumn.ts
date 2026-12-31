/** Qualitative steam-expanded char envelope, NOT a material density or
 * additional liquid volume. The rim limits width, not vertical growth. */
export function carbonColumn(carbon_g:number, capacity_ml:number, radius:number, depth:number) {
  if (!(carbon_g>0 && capacity_ml>0 && radius>0 && depth>0)) return {height:0,radius:0};
  const fill = carbon_g * 38 / capacity_ml;
  const spread = Math.min(.992, 1.06*Math.cbrt(fill));
  const rise = fill/(spread*spread);
  // At high load the top folds and the foam compacts instead of extending infinitely.
  const height = rise < 1 ? rise : 1+3*(1-Math.exp(-(rise-1)/3));
  return {height:height*depth, radius:spread*radius};
}
