/**
 * Local bundled SIL OFL Vietnamese-capable TTF font for @react-three/drei <Text>
 * (troika-three-text). Prevents any runtime fetch to cdn.jsdelivr.net/gh/lojjic/unicode-font-resolver
 * so 3D instruments render 100% air-gapped offline with crisp Vietnamese diacritics.
 */
const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL)
  ? import.meta.env.BASE_URL
  : './';

export const LAB_3D_FONT = `${base.endsWith('/') ? base : `${base}/`}fonts/lab-ui.ttf`;
