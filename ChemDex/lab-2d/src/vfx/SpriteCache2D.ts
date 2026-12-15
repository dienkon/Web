/**
 * Pre-baked Offscreen Canvas Sprite Cache for High-Detail, Zero-Allocation 60 FPS 2D Lab VFX.
 *
 * Eliminates expensive per-particle `ctx.createRadialGradient()` allocations inside the render loop
 * by caching reusable offscreen sprites for volumetric fumes, glassy bubbles, specular glints,
 * foam domes, sparks, and radial glow blooms.
 */

import type { FumeType2D } from '../types/equipment';

const spriteMap = new Map<string, HTMLCanvasElement>();
const MAX_CACHE_ENTRIES = 160;

function createOffscreen(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function storeSprite(key: string, canvas: HTMLCanvasElement): HTMLCanvasElement {
  if (spriteMap.size >= MAX_CACHE_ENTRIES) {
    const firstKey = spriteMap.keys().next().value;
    if (firstKey) spriteMap.delete(firstKey);
  }
  spriteMap.set(key, canvas);
  return canvas;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#ffffff').replace('#', '');
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255,255,255,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Multi-lobe soft volumetric fume sprite covering all 10 chemical plume types:
 * steam, NO2, NH4Cl, I2, Cl2, Br2, SO2, H2S, CO2, and HCl acid mist.
 */
export function getFumeSprite(
  fumeType: FumeType2D,
  colorHex?: string
): HTMLCanvasElement | null {
  const key = `fume:${fumeType}:${(colorHex || '').toLowerCase()}`;
  const cached = spriteMap.get(key);
  if (cached) return cached;

  const size = 64;
  const res = createOffscreen(size);
  if (!res) return null;
  const { canvas, ctx } = res;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.46;

  // Main soft core
  const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  let lobeInner = 'rgba(255, 255, 255, 0.72)';
  let lobeOuter = 'rgba(255, 255, 255, 0)';

  if (fumeType === 'no2') {
    g.addColorStop(0, 'rgba(154, 52, 18, 0.94)');
    g.addColorStop(0.42, hexToRgba(colorHex || '#c2410c', 0.72));
    g.addColorStop(0.76, 'rgba(217, 119, 6, 0.28)');
    g.addColorStop(1, 'rgba(180, 83, 9, 0)');
    lobeInner = 'rgba(194, 65, 12, 0.72)';
    lobeOuter = 'rgba(180, 83, 9, 0)';
  } else if (fumeType === 'br2') {
    g.addColorStop(0, 'rgba(124, 45, 18, 0.96)');
    g.addColorStop(0.45, hexToRgba(colorHex || '#9a3412', 0.78));
    g.addColorStop(0.78, 'rgba(194, 65, 12, 0.34)');
    g.addColorStop(1, 'rgba(124, 45, 18, 0)');
    lobeInner = 'rgba(154, 52, 18, 0.76)';
    lobeOuter = 'rgba(124, 45, 18, 0)';
  } else if (fumeType === 'cl2') {
    g.addColorStop(0, 'rgba(132, 204, 22, 0.92)');
    g.addColorStop(0.45, hexToRgba(colorHex || '#a3e635', 0.7));
    g.addColorStop(0.78, 'rgba(190, 242, 100, 0.28)');
    g.addColorStop(1, 'rgba(132, 204, 22, 0)');
    lobeInner = 'rgba(163, 230, 53, 0.72)';
    lobeOuter = 'rgba(132, 204, 22, 0)';
  } else if (fumeType === 'iodine') {
    g.addColorStop(0, 'rgba(126, 34, 206, 0.94)');
    g.addColorStop(0.45, hexToRgba(colorHex || '#9333ea', 0.72));
    g.addColorStop(0.78, 'rgba(168, 85, 247, 0.28)');
    g.addColorStop(1, 'rgba(147, 51, 234, 0)');
    lobeInner = 'rgba(147, 51, 234, 0.7)';
    lobeOuter = 'rgba(147, 51, 234, 0)';
  } else if (fumeType === 'nh4cl' || fumeType === 'oxide_smoke') {
    const isOxide = fumeType === 'oxide_smoke';
    g.addColorStop(0, isOxide ? 'rgba(255, 255, 255, 0.99)' : 'rgba(255, 255, 255, 0.96)');
    g.addColorStop(0.52, isOxide ? 'rgba(248, 250, 252, 0.88)' : 'rgba(241, 245, 249, 0.78)');
    g.addColorStop(0.84, isOxide ? 'rgba(226, 232, 240, 0.42)' : 'rgba(226, 232, 240, 0.28)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    lobeInner = isOxide ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.72)';
    lobeOuter = 'rgba(255, 255, 255, 0)';
  } else if (fumeType === 'cryo_fog') {
    g.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
    g.addColorStop(0.5, 'rgba(224, 242, 254, 0.82)');
    g.addColorStop(0.82, 'rgba(186, 230, 253, 0.36)');
    g.addColorStop(1, 'rgba(224, 242, 254, 0)');
    lobeInner = 'rgba(240, 249, 255, 0.84)';
    lobeOuter = 'rgba(224, 242, 254, 0)';
  } else if (fumeType === 'hcl_mist') {
    g.addColorStop(0, 'rgba(240, 249, 255, 0.92)');
    g.addColorStop(0.46, hexToRgba(colorHex || '#e0f2fe', 0.68));
    g.addColorStop(0.8, 'rgba(186, 230, 253, 0.24)');
    g.addColorStop(1, 'rgba(224, 242, 254, 0)');
    lobeInner = 'rgba(224, 242, 254, 0.72)';
    lobeOuter = 'rgba(224, 242, 254, 0)';
  } else if (fumeType === 'so2') {
    g.addColorStop(0, 'rgba(231, 229, 228, 0.88)');
    g.addColorStop(0.48, hexToRgba(colorHex || '#fef3c7', 0.56));
    g.addColorStop(0.8, 'rgba(214, 211, 209, 0.22)');
    g.addColorStop(1, 'rgba(214, 211, 209, 0)');
    lobeInner = 'rgba(245, 245, 244, 0.66)';
    lobeOuter = 'rgba(214, 211, 209, 0)';
  } else if (fumeType === 'h2s') {
    g.addColorStop(0, 'rgba(254, 249, 195, 0.86)');
    g.addColorStop(0.48, hexToRgba(colorHex || '#fef08a', 0.52));
    g.addColorStop(0.8, 'rgba(226, 232, 240, 0.2)');
    g.addColorStop(1, 'rgba(254, 249, 195, 0)');
    lobeInner = 'rgba(254, 249, 195, 0.65)';
    lobeOuter = 'rgba(254, 249, 195, 0)';
  } else if (fumeType === 'co2') {
    g.addColorStop(0, 'rgba(248, 250, 252, 0.82)');
    g.addColorStop(0.48, hexToRgba(colorHex || '#e2e8f0', 0.54));
    g.addColorStop(0.82, 'rgba(203, 213, 225, 0.18)');
    g.addColorStop(1, 'rgba(226, 232, 240, 0)');
  } else {
    g.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    g.addColorStop(0.45, hexToRgba(colorHex || '#e2e8f0', 0.56));
    g.addColorStop(0.8, 'rgba(226, 232, 240, 0.18)');
    g.addColorStop(1, 'rgba(226, 232, 240, 0)');
  }

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle offset turbulent sub-lobes baked into the sprite for organic billowing silhouette
  const lobes = [
    { dx: -r * 0.28, dy: -r * 0.14, sr: r * 0.55, a: 0.48 },
    { dx: r * 0.26, dy: r * 0.12, sr: r * 0.52, a: 0.44 },
  ];
  for (const l of lobes) {
    ctx.save();
    ctx.globalAlpha = l.a;
    const lg = ctx.createRadialGradient(cx + l.dx, cy + l.dy, l.sr * 0.1, cx + l.dx, cy + l.dy, l.sr);
    lg.addColorStop(0, lobeInner);
    lg.addColorStop(1, lobeOuter);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(cx + l.dx, cy + l.dy, l.sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return storeSprite(key, canvas);
}

/**
 * Glassy refractive gas bubble sprite with specular top-left crescent & lower internal bounce rim.
 */
export function getBubbleSprite(colorHex = '#ffffff'): HTMLCanvasElement | null {
  const normColor = (colorHex || '#ffffff').toLowerCase();
  const key = `bubble:${normColor}`;
  const cached = spriteMap.get(key);
  if (cached) return cached;

  const size = 32;
  const res = createOffscreen(size);
  if (!res) return null;
  const { canvas, ctx } = res;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  const isTinted = normColor !== '#ffffff' && normColor !== '#f8fafc' && normColor !== '#fff';

  // Hollow refractive body
  const body = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
  body.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
  body.addColorStop(0.68, isTinted ? hexToRgba(normColor, 0.22) : 'rgba(224, 242, 254, 0.14)');
  body.addColorStop(0.92, isTinted ? hexToRgba(normColor, 0.52) : 'rgba(255, 255, 255, 0.65)');
  body.addColorStop(1, 'rgba(255, 255, 255, 0.88)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer rim
  ctx.strokeStyle = isTinted ? hexToRgba(normColor, 0.85) : 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Top-left specular crescent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.34, cy - r * 0.36, r * 0.24, r * 0.13, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  // Subtle lower-right caustic bounce dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(cx + r * 0.32, cy + r * 0.36, r * 0.11, 0, Math.PI * 2);
  ctx.fill();

  return storeSprite(key, canvas);
}

/**
 * Iridescent thin-film soap/effervescence foam bubble dome sprite.
 */
export function getFoamBubbleSprite(): HTMLCanvasElement | null {
  const key = 'foam:iridescent';
  const cached = spriteMap.get(key);
  if (cached) return cached;

  const size = 28;
  const res = createOffscreen(size);
  if (!res) return null;
  const { canvas, ctx } = res;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.43;

  const bg = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.08, cx, cy, r);
  bg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  bg.addColorStop(0.55, 'rgba(241, 245, 249, 0.78)');
  bg.addColorStop(0.84, 'rgba(186, 230, 253, 0.55)');
  bg.addColorStop(1, 'rgba(244, 114, 182, 0.42)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.32, r * 0.2, 0, Math.PI * 2);
  ctx.fill();

  return storeSprite(key, canvas);
}

/**
 * Soft radial glow sprite for color plumes, phenolphthalein wakes, sparks, alkali flames, and flash blooms.
 */
export function getGlowSprite(colorHex: string): HTMLCanvasElement | null {
  const normColor = (colorHex || '#38bdf8').toLowerCase();
  const key = `glow:${normColor}`;
  const cached = spriteMap.get(key);
  if (cached) return cached;

  const size = 64;
  const res = createOffscreen(size);
  if (!res) return null;
  const { canvas, ctx } = res;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.48;

  const g = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
  g.addColorStop(0, hexToRgba(normColor, 0.95));
  g.addColorStop(0.45, hexToRgba(normColor, 0.45));
  g.addColorStop(1, hexToRgba(normColor, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  return storeSprite(key, canvas);
}

/**
 * Crisp 4-point metallic specular glint star for Golden Rain (PbI2) and silver mirror glints.
 */
export function getGlintSprite(colorHex = '#fef9c3'): HTMLCanvasElement | null {
  const normColor = (colorHex || '#fef9c3').toLowerCase();
  const key = `glint:${normColor}`;
  const cached = spriteMap.get(key);
  if (cached) return cached;

  const size = 28;
  const res = createOffscreen(size);
  if (!res) return null;
  const { canvas, ctx } = res;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.46;

  // Halo
  const g = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r * 0.72);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, hexToRgba(normColor, 0.65));
  g.addColorStop(1, hexToRgba(normColor, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // 4-point star cross
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + 1.2, cy - 1.2, cx + r, cy);
  ctx.quadraticCurveTo(cx + 1.2, cy + 1.2, cx, cy + r);
  ctx.quadraticCurveTo(cx - 1.2, cy + 1.2, cx - r, cy);
  ctx.quadraticCurveTo(cx - 1.2, cy - 1.2, cx, cy - r);
  ctx.closePath();
  ctx.fill();

  return storeSprite(key, canvas);
}
