import type {AutoDonor} from './autoDonors';

// Precipitation assays with two aqueous stocks. Exclude metal plating,
// gas bubbling, clock chemistry and preparations needing a separate reagent.
export const wetAssays = new Set((
  'h2so4_baoh2 bacl2_na2so4 bacl2_h2so4 agno3_nacl agno3_kbr agno3_ki pbno32_ki cacl2_na2co3 '+
  'cuso4_naoh fecl3_naoh feso4_naoh alcl3_naoh na2s_cuso4 na2s_pbno32 k2cro4_bacl2 k2cro4_agno3 '+
  'fecl3_k4fecn6 feso4_k3fecn6 cuso4_k4fecn6 niso4_naoh cocl2_naoh znso4_naoh mgcl2_naoh mnso4_naoh '+
  'bino33_ki znso4_na2s agno3_k2cro4 bacl2_k2cro4 pbno32_k2cro4 pbno32_na2so4 cuso4_ki '+
  'al2so43_naoh cuso4_bacl2 agno3_hcl agno3_fecl3 fecl3_nh3 alcl3_nh3 na2co3_caoh2 becl2_naoh_gel'
).split(' '));

export const titrations = new Set('hcl_naoh hno3_koh hno3_naoh h2so4_naoh ch3cooh_naoh ch3cooh_koh h3po4_naoh hcl_caoh2 h2so4_nh3'.split(' '));

// Initial metered flow in 120 finite parcels. The last four releases
// are individually timed, up to 50 µL each, and cross the same air gap.
export function buretteProgram(d: AutoDonor) {
  const drop = Math.min(.05,d.solutionVolume_ml*.01);
  const bulk = d.solutionVolume_ml - 4*drop;
  return Array.from({length:124},(_,i)=>({
    at: i<120 ? .75+i*.05 : 7.55+(i-120)*.84,
    volume: i<120 ? bulk/120 : drop,
  }));
}
