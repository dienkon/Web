export type SharedFumeType =
  | 'steam'
  | 'no2'
  | 'nh4cl'
  | 'iodine'
  | 'cl2'
  | 'br2'
  | 'so2'
  | 'h2s'
  | 'co2'
  | 'hcl_mist';

export interface SharedGasProfile {
  formula: string;
  molarMass: number;
  densityRelAir: number;
  colorHex: string;
  opacity: number;
  fumeType: SharedFumeType;
  hazardous: boolean;
  flammable: boolean;
  label_vi: string;
}

export interface SharedPrecipitateProfile {
  colorHex: string;
  morphology: 'fine_powder' | 'curdy' | 'gel_like' | 'flocculent' | 'crystalline' | 'plates' | 'colloid' | 'granular' | 'amorphous_black';
  density: number;
  photodarkening?: boolean;
  amphoteric?: boolean;
}

export interface SharedFlameSpectrum {
  element: string;
  colorHex: string;
  secondaryHex: string;
  wavelength_nm: number;
  name_vi: string;
  cobaltBehavior: 'neutral' | 'masked' | 'enhanced';
}

export interface InferredCatalogVisualProfile {
  gas: {
    formula: string;
    colorHex: string;
    densityRelAir: number;
    fumeType: SharedFumeType;
    opacity: number;
    hazardous: boolean;
  } | null;
  precipitate: {
    formula: string;
    colorHex: string;
    morphology: SharedPrecipitateProfile['morphology'];
    density: number;
  } | null;
  liquidColorHex: string | null;
  isDisplacement: boolean;
  isSilverMirror: boolean;
  isCombustion: boolean;
  requiresHeating: boolean;
  duration_s: number;
}

export declare const SHARED_GAS_PROFILES: Record<string, SharedGasProfile>;
export declare const SHARED_PRECIPITATE_PROFILES: Record<string, SharedPrecipitateProfile>;
export declare const SHARED_AQUEOUS_CHROMOPHORES: Record<string, string>;
export declare const SHARED_FLAME_TEST_SPECTRA: Record<string, SharedFlameSpectrum>;
export declare function inferCatalogVisualProfile(entry: {
  family?: string;
  reactants?: Array<{ formula: string; coefficient: number; phase: string }>;
  products?: Array<{ formula: string; coefficient: number; phase: string }>;
  conditions?: { activation?: string; catalyst?: string; description_vi?: string };
}): InferredCatalogVisualProfile;
