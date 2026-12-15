/**
 * Optimized 60 FPS Clipped 2D Canvas Physics & Reaction VFX Overlay for Glassware Vessels
 *
 * Architecture optimizations:
 * - Driven by `reactionRuntime2D.subscribeRender()` (single centralized 60Hz loop in Workbench)
 *   with automatic dirty-vessel sleep (0% CPU for idle vessels).
 * - Uses pre-baked offscreen sprites from `SpriteCache2D` (zero per-particle `createRadialGradient`).
 *
 * Visual details:
 * - Dynamic meniscus wave ripples, drag/pour sloshing & stirring vortex funnel
 * - Bottom optical caustic shimmer bands + Schlieren refractive thermal convection ribbons
 * - 24x18 Eulerian spatial advection-diffusion color spreading field ("loang màu")
 * - Submerged & floating 2D solid chunks with shrinking mass, metallic Copper plating & Silver dendritic trees
 * - Multi-morphology Stokes-settling precipitates (PbI2 Golden Rain platelets + 4-pt specular glints,
 *   AgCl curds, Fe(OH)3 branching flocs, Cu(OH)2/Al(OH)3 gel clouds, colloidal sulfur Tyndall haze)
 * - Glassy refractive bubbles with meniscus burst micro-rings & micro-spray
 * - Iridescent stacked foam domes, Tollens chrome silver mirror sweep, sliding wall condensation beads
 * - Molten Na/K skittering pellet, flame plume, H2 pop-test blue ignition flash, Mg bloom & stress cracks
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { EquipmentState } from '../../types/equipment';
import { reactionRuntime2D } from '../../vfx/ReactionRuntime2D';
import {
  getBubbleSprite,
  getFoamBubbleSprite,
  getFumeSprite,
  getGlintSprite,
  getGlowSprite,
} from '../../vfx/SpriteCache2D';

interface VesselPhysicsOverlayProps {
  equipment: EquipmentState;
  /** SVG viewBox X of vessel inner cavity */
  innerX: number;
  /** SVG viewBox Y of vessel inner cavity top */
  innerY: number;
  /** SVG viewBox width of vessel inner cavity */
  innerWidth: number;
  /** SVG viewBox height of vessel inner cavity */
  innerHeight: number;
  /** Current SVG Y of the liquid meniscus */
  liquidSurfaceY: number;
  /** Current SVG height of the liquid column */
  liquidHeight: number;
  /** Optional SVG clipPath ID to clip strictly to vessel interior */
  clipPathId?: string;
}

export const VesselPhysicsOverlay: React.FC<VesselPhysicsOverlayProps> = ({
  equipment,
  innerX,
  innerY,
  innerWidth,
  innerHeight,
  liquidSurfaceY,
  liquidHeight,
  clipPathId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const headspaceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const headspaceDirtyRef = useRef(false);
  const wasActiveRef = useRef(true);
  const propsDirtyRef = useRef(true);
  const equipmentRef = useRef<EquipmentState>(equipment);
  const geomRef = useRef({ innerX, innerY, innerWidth, innerHeight, liquidSurfaceY, liquidHeight });

  equipmentRef.current = equipment;
  geomRef.current = { innerX, innerY, innerWidth, innerHeight, liquidSurfaceY, liquidHeight };
  propsDirtyRef.current = true;

  const renderFrame = useCallback((force = false) => {
    const canvas = canvasRef.current;
    const eq = equipmentRef.current;
    const { innerWidth: w, innerHeight: h, innerY: topY, liquidSurfaceY: surfY, liquidHeight: liqH } =
      geomRef.current;
    if (!canvas || w <= 0 || h <= 0) return;

    const st = reactionRuntime2D.getOrCreateState(eq);
    const isActive = reactionRuntime2D.isVesselVisuallyActive(eq, st);

    // Idle-vessel sleep: skip redundant canvas redraws when vessel is static and props unchanged
    if (!force && !propsDirtyRef.current && !isActive && !wasActiveRef.current && !headspaceDirtyRef.current) {
      return;
    }
    propsDirtyRef.current = false;
    wasActiveRef.current = isActive;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 768;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1.5, isSmallScreen ? 1.5 : 2) : 1.5;
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const localMeniscusY = Math.max(2, Math.min(h - 2, surfY - topY));
    const localBottomY = Math.min(h, localMeniscusY + Math.max(0, liqH));
    const vesselTiltDeg = eq.tilt_deg ?? 0;
    const isVesselTilted = Math.abs(vesselTiltDeg) > 0.5;

    // ── 0. Silver Mirror Wall Plating with Animated Chrome Specular Sweep ──
    const mirrorRatio = Math.max(0, Math.min(1, eq.silverMirrorProgress ?? (eq.hasSilverMirror ? 1 : 0)));
    if ((eq.hasSilverMirror || mirrorRatio > 0.04) && liqH > 4) {
      const bandTop = Math.max(0, localMeniscusY - 6);
      const bandH = Math.min(h - bandTop, liqH + 8);
      const alphaScale = 0.28 + 0.72 * mirrorRatio;
      const sweep = 0.45 + 0.16 * Math.sin(st.causticPhase * 0.6);
      const mirrorGrad = ctx.createLinearGradient(0, bandTop, w, bandTop + bandH * 0.35);
      mirrorGrad.addColorStop(0, `rgba(241, 245, 249, ${(0.75 * alphaScale).toFixed(3)})`);
      mirrorGrad.addColorStop(Math.max(0.08, sweep - 0.18), `rgba(100, 116, 139, ${(0.58 * alphaScale).toFixed(3)})`);
      mirrorGrad.addColorStop(sweep, `rgba(255, 255, 255, ${(0.92 * alphaScale).toFixed(3)})`);
      mirrorGrad.addColorStop(Math.min(0.92, sweep + 0.2), `rgba(148, 163, 184, ${(0.62 * alphaScale).toFixed(3)})`);
      mirrorGrad.addColorStop(1, `rgba(226, 232, 240, ${(0.76 * alphaScale).toFixed(3)})`);
      ctx.fillStyle = mirrorGrad;
      ctx.fillRect(0, bandTop, w, bandH);
    }

    // ── 1. Sliding Inner Wall Condensation Droplets (above meniscus when hot/humid) ──
    const cond = eq.wallCondensation ?? (eq.temperature_c > 55 ? Math.min(1, (eq.temperature_c - 52) / 45) : 0);
    if (cond > 0.05 && localMeniscusY > 10) {
      const dropCount = Math.floor(16 * cond);
      const spanY = Math.max(8, localMeniscusY - 8);
      for (let i = 0; i < dropCount; i++) {
        const seed = (i * 97 + 31) % 100;
        const dx = 4 + ((seed * 13) % Math.max(8, w - 8));
        const slideSpeed = 0.8 + (seed % 4) * 0.45;
        const dy = 5 + ((seed * 29 + st.ripplePhase * slideSpeed) % spanY);
        const r = 1.15 + (seed % 3) * 0.45 * cond;

        // Subtle moisture streak behind heavier droplets
        if (r > 1.55) {
          ctx.strokeStyle = `rgba(226, 232, 240, ${(0.24 * cond).toFixed(3)})`;
          ctx.lineWidth = r * 0.65;
          ctx.beginPath();
          ctx.moveTo(dx, Math.max(3, dy - r * 3.4));
          ctx.lineTo(dx, dy);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(226, 232, 240, ${(0.44 * cond).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(dx, dy, r * 0.9, r * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.78 * cond).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx - r * 0.28, dy - r * 0.35, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── 2. Iodine Sublimation Violet Vapor & Upper Wall Frost Crystals ──
    if (eq.hasSublimation || st.iodineFrostProgress > 0.02) {
      const frost = Math.max(st.iodineFrostProgress, eq.hasSublimation ? 0.55 : 0);
      const grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, `rgba(147, 51, 234, ${0.42 * frost})`);
      grad.addColorStop(0.6, `rgba(168, 85, 247, ${0.28 * frost})`);
      grad.addColorStop(1, `rgba(126, 34, 206, ${0.15 * frost})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 18; i++) {
        const sideX = i % 2 === 0 ? 3 + (i % 3) * 2.2 : w - 3 - (i % 3) * 2.2;
        const cy = 10 + ((i * 19) % Math.max(20, h * 0.45));
        ctx.save();
        ctx.translate(sideX, cy);
        ctx.rotate((i * 0.7) % Math.PI);
        ctx.fillStyle = `rgba(88, 28, 135, ${0.86 * frost})`;
        ctx.fillRect(-2.6, -1.1, 5.2, 2.2);
        ctx.fillStyle = `rgba(216, 180, 254, ${0.45 * frost})`;
        ctx.fillRect(-1.2, -0.7, 2.4, 0.7);
        ctx.restore();
      }
    }

    // ── 3. Evaporative Solute Stain Ring (when boiled dry) ──
    if (eq.evaporativeStain) {
      ctx.strokeStyle = eq.evaporativeStain.colorHex || '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = eq.evaporativeStain.opacity;
      ctx.setLineDash([4, 2]);
      ctx.beginPath();
      ctx.moveTo(2, h - 10);
      ctx.lineTo(w - 2, h - 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1.0;
    }

    // ── 4. Liquid Interior Effects (gravity-aligned when vessel tilts!) ──
    if (liqH > 1.5 && !eq.isShattered) {
      ctx.save();
      if (isVesselTilted) {
        ctx.translate(w * 0.5, localMeniscusY);
        ctx.rotate((-vesselTiltDeg * Math.PI) / 180);
        ctx.translate(-w * 0.5, -localMeniscusY);
      }
      // 4-Pre. 24x18 2D Eulerian Spatial Color Spreading Field ("loang màu")
      st.colorField.drawToCanvas(ctx, 0, localMeniscusY, w, liqH);

      // 4-Luminol. Cold Neon-Blue Chemiluminescence Interior Radiance
      if (st.luminolGlowIntensity > 0.02 || eq.hasChemiluminescence) {
        const glowAmt = Math.max(st.luminolGlowIntensity, eq.hasChemiluminescence ? 0.55 : 0);
        const pulse = 0.88 + 0.12 * Math.sin(st.causticPhase * 2.2);
        const lumGrad = ctx.createRadialGradient(w * 0.5, localMeniscusY + liqH * 0.5, 2, w * 0.5, localMeniscusY + liqH * 0.5, Math.max(w, liqH) * 0.72);
        lumGrad.addColorStop(0, `rgba(186, 230, 253, ${(0.88 * glowAmt * pulse).toFixed(3)})`);
        lumGrad.addColorStop(0.45, `rgba(56, 189, 248, ${(0.68 * glowAmt * pulse).toFixed(3)})`);
        lumGrad.addColorStop(1, `rgba(14, 165, 233, ${(0.22 * glowAmt * pulse).toFixed(3)})`);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = lumGrad;
        ctx.fillRect(0, localMeniscusY, w, liqH);
        ctx.restore();
      }

      // 4-Caustics. Optical Bottom Caustic Shimmer for clear / translucent solutions
      const turb = Math.max(eq.turbidity ?? 0, st.dynamicTurbidity);
      if (liqH > 8 && turb < 0.55) {
        const causticAlpha = (1 - turb * 1.4) * 0.16;
        if (causticAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = causticAlpha;
          ctx.fillStyle = '#ffffff';
          const bandCount = Math.max(2, Math.min(4, Math.floor(w / 24)));
          for (let c = 0; c < bandCount; c++) {
            const u = (c + 0.5) / bandCount;
            const shift = Math.sin(st.causticPhase + c * 1.9) * (w * 0.07);
            const cx = u * w + shift;
            const rx = Math.max(5, w * 0.11 + Math.cos(st.causticPhase * 1.3 + c) * 2.5);
            ctx.beginPath();
            ctx.ellipse(cx, localBottomY - 3.5, rx, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 4-Convection. Schlieren Refractive Thermal Plume Ribbons when exothermic / heated
      if (st.schlierenIntensity > 0.05) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.32, st.schlierenIntensity * 0.34);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.3;
        for (let sIdx = 0; sIdx < 4; sIdx++) {
          const bx = w * (0.2 + sIdx * 0.2);
          ctx.beginPath();
          ctx.moveTo(bx, localBottomY - 2);
          const wave1 = Math.sin(st.ripplePhase * 0.45 + sIdx * 1.7) * 5.2;
          const wave2 = Math.cos(st.ripplePhase * 0.55 + sIdx * 2.1) * 5.2;
          ctx.bezierCurveTo(
            bx + wave1,
            localMeniscusY + liqH * 0.66,
            bx - wave2,
            localMeniscusY + liqH * 0.33,
            bx + wave1 * 0.6,
            localMeniscusY + 2
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4A. Color Diffusion Plumes / Flash Waves (Sprite-Accelerated)
      for (const pl of st.plumes) {
        const px = pl.originX * w;
        const py = localMeniscusY + pl.originY * liqH;
        const rad = Math.max(6, pl.radiusNorm * Math.max(w, liqH));
        const glow = getGlowSprite(pl.colorHex);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, localMeniscusY, w, liqH);
        ctx.clip();
        ctx.globalAlpha = Math.max(0, Math.min(0.85, pl.alpha));
        if (glow) {
          ctx.drawImage(glow, px - rad, py - rad, rad * 2, rad * 2);
        } else {
          ctx.fillStyle = pl.colorHex;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4B. Colloidal Sulfur / Turbidity Tyndall Cone Effect
      if (turb > 0.1) {
        ctx.save();
        ctx.fillStyle = eq.precipitateColorHex || '#fef9c3';
        ctx.globalAlpha = Math.min(0.55, turb * 0.48);
        ctx.fillRect(0, localMeniscusY, w, liqH);
        // Diagonal Tyndall scattered light beam
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.globalAlpha = Math.min(0.35, turb * 0.36);
        ctx.beginPath();
        ctx.moveTo(0, localMeniscusY + liqH * 0.15);
        ctx.lineTo(w, localMeniscusY + liqH * 0.42);
        ctx.lineTo(w, localMeniscusY + liqH * 0.65);
        ctx.lineTo(0, localMeniscusY + liqH * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4C. Alkali Metal Phenolphthalein Pink Wake Trail (Sprite-Accelerated)
      if (st.alkaliPellet && st.alkaliPellet.wakeTrail.length > 0) {
        const wakeSprite = getGlowSprite(st.alkaliPellet.hasPhenolphthalein ? '#ec4899' : '#e2e8f0');
        ctx.save();
        for (const wk of st.alkaliPellet.wakeTrail) {
          if (wk.alpha <= 0.01) continue;
          const wx = wk.x * w;
          const wy = localMeniscusY + wk.y * liqH;
          const r = wk.radius_px;
          ctx.globalAlpha = st.alkaliPellet.hasPhenolphthalein ? wk.alpha : wk.alpha * 0.6;
          if (wakeSprite) {
            ctx.drawImage(wakeSprite, wx - r, wy - r, r * 2, r * 2);
          } else {
            ctx.fillStyle = st.alkaliPellet.hasPhenolphthalein ? '#ec4899' : '#e2e8f0';
            ctx.beginPath();
            ctx.arc(wx, wy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // 4D. Stratified Multi-Layer Precipitate Sediment Bed & Floating Meniscus Raft/Scum Collar
      if (eq.hasPrecipitate && st.sedimentBedRatio > 0.005) {
        const totalBedH = Math.max(3, Math.min(24, liqH * st.sedimentBedRatio));
        const tiltOffset = Math.tan((st.meniscusAngle_deg * Math.PI) / 180) * (w * 0.35);
        const sinkLayers = (eq.precipitateLayers ?? [])
          .filter(l => l.buoyancy !== 'float' && l.mass_g > 1e-4)
          .sort((a, b) => (b.density_g_cm3 ?? 2.5) - (a.density_g_cm3 ?? 2.5));

        ctx.save();
        if (sinkLayers.length > 1 && st.thermalDecompProgress <= 0.1) {
          const totalLayerMass = sinkLayers.reduce((s, l) => s + l.mass_g, 0) || 1;
          let accBottom = localBottomY + 2;
          for (let li = 0; li < sinkLayers.length; li++) {
            const layer = sinkLayers[li];
            const bandH = Math.max(2.2, totalBedH * (layer.mass_g / totalLayerMass));
            const topYBand = accBottom - bandH;
            ctx.fillStyle = layer.colorHex || '#ffffff';
            ctx.globalAlpha = 0.92;
            ctx.beginPath();
            ctx.moveTo(0, topYBand - tiltOffset);
            ctx.quadraticCurveTo(w * 0.5, topYBand - bandH * 0.16, w, topYBand + tiltOffset);
            ctx.lineTo(w, accBottom);
            ctx.lineTo(0, accBottom);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 0.7;
            ctx.stroke();
            accBottom = topYBand;
          }
        } else {
          ctx.fillStyle =
            st.thermalDecompProgress > 0.1
              ? '#18181b'
              : st.sedimentColorHex || eq.precipitateColorHex || '#ffffff';
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.moveTo(0, localBottomY - totalBedH - tiltOffset);
          ctx.quadraticCurveTo(w * 0.5, localBottomY - totalBedH * 1.18, w, localBottomY - totalBedH + tiltOffset);
          ctx.lineTo(w, localBottomY + 2);
          ctx.lineTo(0, localBottomY + 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (eq.hasPrecipitate && st.floatingBedRatio > 0.005 && liqH > 8) {
        const floatH = Math.max(2.5, Math.min(14, liqH * st.floatingBedRatio));
        const tiltOffset = Math.tan((st.meniscusAngle_deg * Math.PI) / 180) * (w * 0.35);
        ctx.save();
        ctx.fillStyle = st.floatingColorHex || eq.precipitateColorHex || '#f8fafc';
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.moveTo(0, localMeniscusY - tiltOffset - 0.5);
        ctx.quadraticCurveTo(w * 0.5, localMeniscusY + floatH * 0.28, w, localMeniscusY + tiltOffset - 0.5);
        ctx.lineTo(w, localMeniscusY + floatH + tiltOffset);
        ctx.bezierCurveTo(
          w * 0.72,
          localMeniscusY + floatH * 1.32,
          w * 0.28,
          localMeniscusY + floatH * 0.82,
          0,
          localMeniscusY + floatH - tiltOffset
        );
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }

      // 4E. Multi-Morphology Precipitate Particles (Golden Rain plates + glint stars, curds, branching flocs, gel)
      const goldGlint = getGlintSprite('#fef08a');
      const silverGlint = getGlintSprite('#f8fafc');
      for (const p of st.precipitates) {
        const px = p.x * w;
        const py = localMeniscusY + p.y * Math.max(4, liqH - 3);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rotation_rad);

        const isYellowGoldPlate =
          (p.morphology === 'plates' || p.morphology === 'crystalline') &&
          (p.colorHex === '#eab308' || p.colorHex === '#facc15' || p.colorHex === '#fde047');
        const isSilverCrystal =
          (p.morphology === 'plates' || p.morphology === 'crystalline') &&
          (p.colorHex === '#e2e8f0' || p.colorHex === '#cbd5e1' || p.colorHex === '#f1f5f9' || p.colorHex === '#f8fafc');

        if (isYellowGoldPlate) {
          const shimmer = 0.55 + 0.45 * Math.sin(p.shimmerPhase * 2.5);
          ctx.fillStyle = shimmer > 0.82 ? '#fef9c3' : shimmer > 0.58 ? '#facc15' : '#ca8a04';
          ctx.globalAlpha = 0.68 + 0.32 * shimmer;
          const r = Math.max(2.6, p.size_px * 0.94);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k;
            const hx = Math.cos(ang) * r;
            const hy = Math.sin(ang) * r * 0.66;
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.fill();
          if (shimmer > 0.82) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.lineWidth = 0.85;
            ctx.stroke();
            if (goldGlint) {
              ctx.rotate(-p.rotation_rad);
              const gs = r * 2.2;
              ctx.globalAlpha = (shimmer - 0.78) * 3.8;
              ctx.drawImage(goldGlint, -gs * 0.5, -gs * 0.5, gs, gs);
            }
          }
        } else if (p.formula === 'Cu2O' || p.colorHex === '#c2410c' || p.colorHex === '#b45309') {
          const shimmer = 0.55 + 0.45 * Math.sin(p.shimmerPhase * 2.0);
          ctx.fillStyle = shimmer > 0.7 ? '#ea580c' : '#c2410c';
          ctx.globalAlpha = 0.88;
          const r = Math.max(2.3, p.size_px * 0.74);
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.85, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r * 0.85, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(254, 215, 170, 0.5)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        } else if (isSilverCrystal) {
          const shimmer = 0.55 + 0.45 * Math.sin(p.shimmerPhase * 2.8);
          ctx.fillStyle = shimmer > 0.78 ? '#ffffff' : shimmer > 0.5 ? '#e2e8f0' : '#94a3b8';
          ctx.globalAlpha = 0.58 + 0.35 * shimmer;
          const r = Math.max(2.0, p.size_px * 0.72);
          ctx.fillRect(-r, -r * 0.4, r * 2, r * 0.8);
          if (shimmer > 0.88 && silverGlint) {
            const gs = r * 2.2;
            ctx.drawImage(silverGlint, -gs * 0.5, -gs * 0.5, gs, gs);
          }
        } else if (p.morphology === 'curdy') {
          ctx.fillStyle = p.colorHex;
          ctx.globalAlpha = 0.9;
          const r = p.size_px * 0.5;
          ctx.beginPath();
          ctx.arc(-r * 0.42, 0, r, 0, Math.PI * 2);
          ctx.arc(r * 0.42, -r * 0.22, r * 0.86, 0, Math.PI * 2);
          ctx.arc(0, r * 0.42, r * 0.82, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.morphology === 'floc' || p.morphology === 'flocculent') {
          // Fe(OH)3 rust-brown branching feathery floc tuft
          ctx.fillStyle = p.colorHex;
          ctx.globalAlpha = 0.84;
          const r = p.size_px * 0.75;
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.48, 0, 0, Math.PI * 2);
          ctx.ellipse(r * 0.45, -r * 0.25, r * 0.55, r * 0.32, 0.5, 0, Math.PI * 2);
          ctx.ellipse(-r * 0.4, r * 0.22, r * 0.52, r * 0.3, -0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.morphology === 'gel') {
          // Translucent multi-ring gelatinous cloud (Cu(OH)2, Al(OH)3)
          const r = p.size_px * 0.72;
          ctx.fillStyle = p.colorHex;
          ctx.globalAlpha = 0.34;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.62;
          ctx.beginPath();
          ctx.arc(-r * 0.15, -r * 0.1, r * 0.68, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.colorHex;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(0, 0, p.size_px * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore(); // End tilt-compensated liquid interior block
    }

    // ── 5. Submerged & Floating 2D Solid Chunks & Copper Plating / Silver Tree ──
    if (eq.solidChunks && eq.solidChunks.length > 0 && !eq.isShattered) {
      for (const chunk of eq.solidChunks) {
        const formulaUp = chunk.formula.toUpperCase();
        if (formulaUp === 'NA' || formulaUp === 'K') continue;
        if (chunk.mass_g <= 0.0001) continue;
        const massFrac = Math.max(0, Math.min(1.15, chunk.mass_g / Math.max(0.01, chunk.initialMass_g)));
        const scale = Math.max(0.06, Math.min(1.15, Math.cbrt(massFrac)));
        const cx = chunk.xNormalized * w;
        const isSurfaceFloat = Boolean(chunk.isFloating) && liqH > 4;
        const cy = isSurfaceFloat
          ? localMeniscusY + Math.sin(st.ripplePhase + cx * 0.08) * 1.4 + 2.5
          : h - Math.max(2.5, 6 * scale);
        const coatProg = Math.max(chunk.coatingProgress ?? 0, st.copperPlatingProgress);

        ctx.save();
        ctx.globalAlpha = Math.max(0.28, Math.min(1, massFrac * 8));
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);

        const habit = chunk.coatingHabit;
        if (chunk.morphology === 'nail') {
          ctx.rotate(-0.48);
          ctx.fillStyle = chunk.colorHex || '#64748b';
          ctx.fillRect(-14, -2.2, 28, 4.4);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(-13, -1.6, 26, 1.0);
          ctx.fillStyle = chunk.colorHex || '#475569';
          ctx.fillRect(-16, -4.5, 3.2, 9);
          ctx.beginPath();
          ctx.moveTo(14, -2.2);
          ctx.lineTo(19, 0);
          ctx.lineTo(14, 2.2);
          ctx.closePath();
          ctx.fill();

          if ((chunk.coatingColorHex || coatProg > 0.05) && habit !== 'velvet_moss' && habit !== 'acicular_dendrite') {
            ctx.fillStyle = chunk.coatingColorHex || '#b85d3b';
            ctx.globalAlpha = Math.min(1, Math.max(0.68, coatProg));
            const coatLen = 26 * Math.min(1, Math.max(0.4, coatProg));
            ctx.fillRect(-12, -2.6, coatLen, 5.2);
            if (habit === 'nodular_crust') {
              // Rougher pitted nodular bumps for Fe + CuCl2
              for (let n = 0; n < 7; n++) {
                const nx = -10 + n * (coatLen / 7);
                ctx.beginPath();
                ctx.arc(nx, (n % 2 === 0 ? -2.7 : 2.7), 1.45, 0, Math.PI * 2);
                ctx.fill();
              }
            } else {
              // Smooth satin metallic highlight for Fe + CuSO4 conformal film
              ctx.fillStyle = 'rgba(254, 215, 170, 0.40)';
              ctx.fillRect(-11, -1.8, Math.max(2, coatLen - 2), 1.0);
            }
          }
        } else if (chunk.morphology === 'ribbon') {
          ctx.strokeStyle = chunk.colorHex || '#e2e8f0';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.bezierCurveTo(-5, -6, 0, 4, 5, -5);
          ctx.bezierCurveTo(8, -8, 11, 2, 13, -2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          if (chunk.coatingColorHex && coatProg > 0.05) {
            ctx.fillStyle = chunk.coatingColorHex;
            ctx.globalAlpha = Math.min(0.95, 0.45 + coatProg * 0.5);
            const knots = habit === 'coral_sponge' ? 9 : habit === 'globular_rosette' ? 4 : 7;
            for (let k = 0; k < knots; k++) {
              const kx = -9 + (k / Math.max(1, knots - 1)) * 21;
              const ky = Math.sin(k * 1.9) * 3.5;
              const kr = habit === 'coral_sponge' ? 2.6 : habit === 'globular_rosette' ? 1.8 : 2.1;
              ctx.beginPath();
              ctx.arc(kx, ky, kr * (0.65 + 0.35 * coatProg), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (chunk.morphology === 'wire') {
          // Metallic helical coil (Cu wire / Pt wire / Ag wire)
          ctx.strokeStyle = chunk.colorHex || '#b85d3b';
          ctx.lineWidth = 2.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i <= 18; i++) {
            const t = i / 18;
            const wx = -11 + t * 22;
            const wy = Math.sin(t * Math.PI * 5) * 4.2 - 1.5;
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.48)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          if (chunk.coatingColorHex && coatProg > 0.05 && habit !== 'acicular_dendrite') {
            ctx.strokeStyle = chunk.coatingColorHex;
            ctx.lineWidth = 2.6;
            ctx.globalAlpha = Math.min(0.92, 0.45 + coatProg * 0.48);
            ctx.stroke();
          }
        } else if (chunk.morphology === 'chip') {
          // Sharp angular mineral/marble/metal turnings chips (CaCO3 marble chips, Al turnings)
          const chipPts = [
            [-9, 2, -6, -4.5, 1, -2.5, -1, 2.5],
            [0, 2, 3, -5, 10, -1.5, 7, 2.5],
            [-4, 1.5, 0, -2.2, 5, 0.2, 2, 3],
          ];
          for (const [x1, y1, x2, y2, x3, y3, x4, y4] of chipPts) {
            ctx.fillStyle = chunk.colorHex || '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineTo(x3, y3);
            ctx.lineTo(x4, y4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(15,23,42,0.22)';
            ctx.lineWidth = 0.65;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.34)';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineTo((x2 + x3) * 0.5, (y2 + y3) * 0.5);
            ctx.closePath();
            ctx.fill();
          }
        } else if (chunk.morphology === 'crystal') {
          // Faceted prismatic salt crystals (CuSO4·5H2O, KMnO4, K2Cr2O7, NaCl, I2)
          const facets = [
            { x: -6.5, y: -0.5, rx: 4.5, ry: 4.8, rot: -0.25 },
            { x: 0.5, y: -2.0, rx: 5.2, ry: 5.8, rot: 0.18 },
            { x: 7.0, y: 0.2, rx: 4.0, ry: 4.2, rot: 0.42 },
          ];
          for (const fc of facets) {
            ctx.save();
            ctx.translate(fc.x, fc.y);
            ctx.rotate(fc.rot);
            ctx.fillStyle = chunk.colorHex || '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(0, -fc.ry);
            ctx.lineTo(fc.rx, -fc.ry * 0.2);
            ctx.lineTo(fc.rx * 0.65, fc.ry * 0.75);
            ctx.lineTo(-fc.rx * 0.75, fc.ry * 0.75);
            ctx.lineTo(-fc.rx, -fc.ry * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.42)';
            ctx.beginPath();
            ctx.moveTo(0, -fc.ry);
            ctx.lineTo(fc.rx, -fc.ry * 0.2);
            ctx.lineTo(0, 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.55)';
            ctx.lineWidth = 0.6;
            ctx.stroke();
            ctx.restore();
          }
        } else if (chunk.morphology === 'powder') {
          // Soft conical reagent powder mound (MnO2, CuO, S, MgO, Fe filings, CaO)
          ctx.fillStyle = chunk.colorHex || '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(-13, 3);
          ctx.quadraticCurveTo(-5, -5.5, 0, -6.2);
          ctx.quadraticCurveTo(5, -5.5, 13, 3);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          for (let d = -8; d <= 8; d += 3.2) {
            ctx.beginPath();
            ctx.arc(d, -1.2 + Math.abs(d) * 0.25, 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (chunk.morphology === 'pellet') {
          // Smooth hemispherical/cylindrical pellets (NaOH/KOH pellets, Zn/Ca pellets)
          for (const px of [-6.5, 0.5, 7.2]) {
            ctx.fillStyle = chunk.colorHex || '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(px, 0, 3.6, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(100,116,139,0.45)';
            ctx.lineWidth = 0.7;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.72)';
            ctx.beginPath();
            ctx.ellipse(px - 1.0, -0.8, 1.3, 0.7, -0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          for (let g = -1; g <= 1; g++) {
            const gx = g * 7;
            const gy = (g % 2) * -1.5;
            ctx.fillStyle = chunk.colorHex || '#cbd5e1';
            ctx.beginPath();
            ctx.moveTo(gx - 4, gy + 2);
            ctx.lineTo(gx - 2, gy - 3.5);
            ctx.lineTo(gx + 3.5, gy - 2.5);
            ctx.lineTo(gx + 4.5, gy + 2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath();
            ctx.moveTo(gx - 2, gy - 3.5);
            ctx.lineTo(gx + 3.5, gy - 2.5);
            ctx.lineTo(gx, gy - 0.5);
            ctx.closePath();
            ctx.fill();

            if (chunk.coatingColorHex || coatProg > 0.05) {
              const cHex = chunk.coatingColorHex || '#b85d3b';
              if (habit === 'spongy_moss' || habit === 'coral_sponge' || habit === 'dark_powder') {
                // Porous spongy / mossy clusters clinging around the granule
                ctx.fillStyle = cHex;
                ctx.globalAlpha = Math.min(0.94, 0.48 + coatProg * 0.46);
                const lobes = habit === 'coral_sponge' ? 6 : 5;
                for (let l = 0; l < lobes; l++) {
                  const la = (l / lobes) * Math.PI * 2 + g;
                  const dist = habit === 'coral_sponge' ? 4.4 : 3.4;
                  ctx.beginPath();
                  ctx.arc(gx + Math.cos(la) * dist, gy + Math.sin(la) * dist * 0.78, 1.9 * (0.6 + 0.4 * coatProg), 0, Math.PI * 2);
                  ctx.fill();
                }
              } else if (habit === 'globular_rosette') {
                ctx.fillStyle = cHex;
                ctx.beginPath();
                ctx.arc(gx + 2.5, gy - 2.0, 1.8 * coatProg, 0, Math.PI * 2);
                ctx.fill();
              } else if (habit !== 'acicular_dendrite' && habit !== 'laminar_fern' && habit !== 'feathery_bush') {
                ctx.strokeStyle = cHex;
                ctx.lineWidth = 1.8;
                ctx.stroke();
              }
            }
          }
        }

        const isFernLead = habit === 'laminar_fern';
        const isVelvetMoss = habit === 'velvet_moss';
        const isFeatheryBush = habit === 'feathery_bush';
        const hasDendriticTree =
          coatProg > 0.08 &&
          (habit === 'acicular_dendrite' ||
            isFernLead ||
            isVelvetMoss ||
            isFeatheryBush ||
            (!habit &&
              (eq.activeControllerIds?.includes('dendritic_metal_tree') ||
                eq.activeControllerIds?.includes('cu_agno3_tree') ||
                eq.contents.some(c => c.formula === 'Ag' && c.state === 's'))));
        if (hasDendriticTree) {
          const baseColor = chunk.coatingColorHex || (isFernLead ? '#848e9e' : '#e2e8f0');
          if (isFernLead) {
            // Broad flat lustrous blue-grey metallic fern leaf blades (Lead Tree / Arbor Saturni)
            const reach = Math.min(18, 6 + coatProg * 12);
            ctx.fillStyle = baseColor;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
            ctx.lineWidth = 0.7;
            ctx.globalAlpha = Math.min(0.95, 0.42 + coatProg * 0.53);
            for (let br = -1; br <= 1; br++) {
              const ang = br * 0.55 - Math.PI / 2;
              ctx.save();
              ctx.rotate(ang + Math.PI / 2);
              for (let tier = 1; tier <= 3; tier++) {
                const ty = -(tier / 3.4) * reach;
                const lw = (4.6 - tier * 0.9) * (0.65 + 0.35 * coatProg);
                for (const side of [-1, 1]) {
                  ctx.beginPath();
                  ctx.moveTo(0, ty);
                  ctx.lineTo(side * lw, ty - 2.4);
                  ctx.lineTo(side * (lw * 0.75), ty - 4.4);
                  ctx.lineTo(0, ty - 2.0);
                  ctx.closePath();
                  ctx.fill();
                  ctx.stroke();
                }
              }
              ctx.restore();
            }
          } else if (isVelvetMoss) {
            // Short dense fuzzy grey-silver moss ("silver fur" on Fe + AgNO3)
            const reach = Math.min(9, 3 + coatProg * 6);
            ctx.strokeStyle = baseColor;
            ctx.lineWidth = 0.95;
            ctx.globalAlpha = Math.min(0.9, 0.4 + coatProg * 0.5);
            for (let br = -4; br <= 4; br++) {
              const ang = br * 0.32 - Math.PI / 2;
              const len = reach * (0.7 + 0.3 * ((br + 5) % 2));
              ctx.beginPath();
              ctx.moveTo(br * 1.4, -2);
              ctx.lineTo(br * 1.4 + Math.cos(ang) * len, -2 + Math.sin(ang) * len);
              ctx.stroke();
            }
          } else {
            // Classic Silver Tree (Cu+AgNO3 crisp needles) or bushy Zn+AgNO3 feathery fronds
            const reach = Math.min(18, 5 + coatProg * (isFeatheryBush ? 13 : 14));
            ctx.strokeStyle = baseColor;
            ctx.lineWidth = isFeatheryBush ? 1.05 : 1.15;
            ctx.globalAlpha = Math.min(0.95, 0.40 + coatProg * 0.55);
            const span = isFeatheryBush ? 3 : 2;
            for (let br = -span; br <= span; br++) {
              const ang = br * (isFeatheryBush ? 0.36 : 0.48) - Math.PI / 2;
              const bx = Math.cos(ang) * reach;
              const by = Math.sin(ang) * reach;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(bx, by);
              ctx.moveTo(bx * 0.50, by * 0.50);
              ctx.lineTo(
                bx * 0.50 + Math.cos(ang - 0.55) * (reach * 0.42),
                by * 0.50 + Math.sin(ang - 0.55) * (reach * 0.42)
              );
              ctx.moveTo(bx * 0.68, by * 0.68);
              ctx.lineTo(
                bx * 0.68 + Math.cos(ang + 0.55) * (reach * 0.38),
                by * 0.68 + Math.sin(ang + 0.55) * (reach * 0.38)
              );
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }
    }

    // ── 6. Glassy Refractive Gas Bubbles + Meniscus Pop Rings (Sprite-Accelerated) ──
    if (liqH > 2 && st.bubbles.length > 0 && !eq.isShattered) {
      for (const b of st.bubbles) {
        const bx = b.x * w;
        const by = localMeniscusY + b.y * Math.max(2, liqH - 2);
        const sprite = getBubbleSprite(b.colorHex);
        const dia = b.radius_px * 2.35;
        if (sprite) {
          ctx.drawImage(sprite, bx - dia * 0.5, by - dia * 0.5, dia, dia);
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillStyle = b.colorHex && b.colorHex !== '#ffffff' ? b.colorHex : 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(bx, by, b.radius_px, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        // Crisp bursting meniscus ring as bubble breaches liquid surface
        if (b.y < 0.08) {
          const popFrac = 1 - b.y / 0.08;
          ctx.save();
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.75 * (1 - popFrac)).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(bx, localMeniscusY + 0.5, b.radius_px * (1.2 + popFrac * 1.4), b.radius_px * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // ── 7. Dynamic Meniscus Wave, Stirring Vortex & Iridescent Foam Domes ──
    if (liqH > 1.5 && !eq.isShattered) {
      const tiltDy = Math.tan((st.meniscusAngle_deg * Math.PI) / 180) * (w * 0.45);
      const amp = st.rippleAmplitude_px;
      const vortex = st.vortexDepth_px;

      if ((eq.foamHead_mm ?? 0) > 0.4) {
        const foamH = Math.min(28, Math.max(2, (eq.foamHead_mm ?? 2) * 0.9));
        const foamSprite = getFoamBubbleSprite();
        ctx.save();
        ctx.fillStyle = (eq.foamHead_mm ?? 0) > 10 ? 'rgba(255, 255, 255, 0.86)' : 'rgba(255, 255, 255, 0.66)';
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          const fx = u * w;
          const tiltOffset = (u - 0.5) * 2 * tiltDy;
          const wobble = Math.sin(u * 12 + st.ripplePhase * 1.4) * 1.2;
          ctx.moveTo(fx, localMeniscusY + tiltOffset);
          ctx.arc(fx, localMeniscusY + tiltOffset + wobble - foamH * 0.25, foamH * 0.55, 0, Math.PI * 2);
        }
        ctx.fill();

        const tiers = Math.min(4, Math.max(1, Math.floor((eq.foamHead_mm ?? 6) / 6)));
        for (let t = 1; t <= tiers; t++) {
          const tierFrac = t / (tiers + 1);
          const count = 8;
          for (let i = 0; i < count; i++) {
            const u = (i + (t % 2) * 0.45 + 0.2) / (count + 0.5);
            const fx = u * w;
            const tiltOffset = (u - 0.5) * 2 * tiltDy;
            const bubbleR = Math.max(2.6, Math.min(6.4, foamH * 0.26 * (1 - tierFrac * 0.32)));
            const fy = localMeniscusY + tiltOffset - foamH * tierFrac * 0.78 + Math.sin(st.ripplePhase + i) * 0.9;
            if (foamSprite) {
              ctx.globalAlpha = Math.max(0.35, 0.9 - t * 0.12);
              ctx.drawImage(foamSprite, fx - bubbleR, fy - bubbleR, bubbleR * 2, bubbleR * 2);
            } else {
              ctx.fillStyle = `rgba(255, 255, 255, ${0.78 - t * 0.12})`;
              ctx.beginPath();
              ctx.arc(fx, fy, bubbleR, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }

      // Top-down rust-brown air oxidation band for Fe(OH)2(s) -> Fe(OH)3(s)
      if (
        eq.contents.some(c => c.formula === 'Fe(OH)2' && c.state === 's') ||
        eq.activeControllerIds?.some(id => id.includes('feoh2') || id.includes('fe_oh_air'))
      ) {
        const bandH = Math.min(10, Math.max(3, liqH * 0.2));
        const rustGrad = ctx.createLinearGradient(0, localMeniscusY, 0, localMeniscusY + bandH);
        rustGrad.addColorStop(0, 'rgba(154, 52, 18, 0.65)');
        rustGrad.addColorStop(1, 'rgba(154, 52, 18, 0)');
        ctx.fillStyle = rustGrad;
        ctx.fillRect(0, localMeniscusY, w, bandH);
      }

      // Floating translucent ice cubes (H2O(s)) bobbing at the meniscus
      if (eq.contents.some(c => c.formula.toUpperCase() === 'H2O' && c.state === 's' && c.mass_g > 0.05)) {
        ctx.save();
        for (let cIdx = 0; cIdx < 3; cIdx++) {
          const u = 0.24 + cIdx * 0.26;
          const ix = u * w;
          const tiltOffset = (u - 0.5) * 2 * tiltDy;
          const bob = Math.sin(st.ripplePhase * 1.1 + cIdx * 2.1) * 1.3;
          const iy = localMeniscusY + tiltOffset + bob;
          const cubeSize = Math.min(11, Math.max(6, w * 0.11));
          ctx.save();
          ctx.translate(ix, iy);
          ctx.rotate((cIdx - 1) * 0.18 + Math.sin(st.ripplePhase + cIdx) * 0.06);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 1.1;
          ctx.fillRect(-cubeSize * 0.5, -cubeSize * 0.38, cubeSize, cubeSize * 0.76);
          ctx.strokeRect(-cubeSize * 0.5, -cubeSize * 0.38, cubeSize, cubeSize * 0.76);
          ctx.restore();
        }
        ctx.restore();
      }

      // ── 6G. Chemical Garden Osmotic Silicate Towers (Na2SiO3 + Cu/Co/Ni/Fe salts) ──
      const gardenProg = Math.max(st.chemicalGardenProgress, eq.hasChemicalGarden ? 0.85 : 0);
      if (gardenProg > 0.03 && liqH > 12) {
        const gCol = eq.chemicalGardenColorHex || st.chemicalGardenColorHex || '#06b6d4';
        ctx.save();
        const stems = [
          { x: 0.22, maxH: 0.52, lean: -0.06, wPx: 4.4 },
          { x: 0.36, maxH: 0.78, lean: 0.04, wPx: 5.2 },
          { x: 0.52, maxH: 0.86, lean: -0.03, wPx: 5.8 },
          { x: 0.67, maxH: 0.66, lean: 0.07, wPx: 4.8 },
          { x: 0.80, maxH: 0.48, lean: -0.04, wPx: 4.0 },
        ];
        for (let idx = 0; idx < stems.length; idx++) {
          const s = stems[idx];
          const stemH = liqH * s.maxH * Math.min(1, gardenProg * (0.85 + idx * 0.08));
          const bx = s.x * w;
          const by = h - 1;
          const tx = bx + s.lean * w + Math.sin(idx * 2.3 + gardenProg * 2) * 3;
          const ty = Math.max(localMeniscusY + 6, by - stemH);
          ctx.strokeStyle = gCol;
          ctx.lineWidth = s.wPx;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + (idx % 2 === 0 ? -5 : 5), (by + ty) * 0.52, tx, ty);
          ctx.stroke();
          // Translucent inner osmotic channel highlight
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = Math.max(1.1, s.wPx * 0.32);
          ctx.beginPath();
          ctx.moveTo(bx - 0.8, by);
          ctx.quadraticCurveTo(bx + (idx % 2 === 0 ? -5.8 : 4.2), (by + ty) * 0.52, tx - 0.6, ty + 2);
          ctx.stroke();
          // Growing bulb apex
          ctx.fillStyle = gCol;
          ctx.beginPath();
          ctx.arc(tx, ty, s.wPx * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ── 6H. 9V Battery Electrolysis Plume & Stratified Magenta Upper Band (TikTok H #2) ──
      const elecProg = Math.max(st.electrolysisPlumeProgress, eq.hasElectrolysisPlume ? 0.72 : 0);
      if ((eq.has9VBatterySubmerged || elecProg > 0.04) && liqH > 18) {
        const hasPhenol = eq.contents.some(c => c.formula.toLowerCase().includes('phenolphthalein'));
        ctx.save();
        if (elecProg > 0.04) {
          // Pale milky-white hazy lower bulk
          ctx.fillStyle = `rgba(241, 245, 249, ${(0.28 * elecProg).toFixed(2)})`;
          ctx.fillRect(0, localMeniscusY + liqH * 0.28, w, liqH * 0.72);
          if (hasPhenol) {
            // Stratified deep magenta-pink upper band floating at top ~28% of liquid
            const bandH = liqH * Math.min(0.32, 0.08 + elecProg * 0.24);
            const bandGrad = ctx.createLinearGradient(0, localMeniscusY, 0, localMeniscusY + bandH + 10);
            bandGrad.addColorStop(0, `rgba(192, 38, 211, ${(0.84 * elecProg).toFixed(2)})`);
            bandGrad.addColorStop(0.68, `rgba(217, 70, 239, ${(0.66 * elecProg).toFixed(2)})`);
            bandGrad.addColorStop(1, 'rgba(217, 70, 239, 0)');
            ctx.fillStyle = bandGrad;
            ctx.fillRect(0, localMeniscusY, w, bandH + 10);

            // Swirling vertical magenta plume rising straight from cathode terminal to top layer
            const cathX = w * 0.56;
            const cathY = h - Math.min(46, liqH * 0.45);
            const plumeW = 4.5 + elecProg * 6.5;
            const sway = Math.sin(st.ripplePhase * 1.4) * 3.5;
            const plGrad = ctx.createLinearGradient(cathX, cathY, cathX, localMeniscusY);
            plGrad.addColorStop(0, 'rgba(192, 38, 211, 0.92)');
            plGrad.addColorStop(0.6, 'rgba(217, 70, 239, 0.74)');
            plGrad.addColorStop(1, 'rgba(217, 70, 239, 0.4)');
            ctx.strokeStyle = plGrad;
            ctx.lineWidth = plumeW;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cathX, cathY);
            ctx.bezierCurveTo(cathX + sway, cathY - liqH * 0.18, cathX - sway * 0.9, localMeniscusY + liqH * 0.22, cathX + sway * 0.4, localMeniscusY + 6);
            ctx.stroke();
          }
        }
        // Submerged upright yellow-and-black 9V battery resting on vessel floor
        if (eq.has9VBatterySubmerged) {
          const bw = Math.min(34, w * 0.42);
          const bh = Math.min(48, liqH * 0.56);
          const bx = w * 0.5 - bw * 0.5;
          const by = h - bh - 2;
          // Terminals on top (+ left, - right cathode)
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(bx + bw * 0.18, by - 5, 6, 5);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(bx + bw * 0.62, by - 5, 7, 5);
          // Yellow lower body + black upper band
          ctx.fillStyle = '#facc15';
          ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = '#18181b';
          ctx.fillRect(bx, by, bw, bh * 0.28);
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = '#18181b';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('9V', bx + bw * 0.5, by + bh * 0.68);
        }
        ctx.restore();
      }

      // Dynamic capillary meniscus rim line
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const tiltOffset = (u - 0.5) * 2 * tiltDy;
        const capillaryLift = (u < 0.12 || u > 0.88) ? -1.4 * Math.pow(1 - Math.min(u, 1 - u) / 0.12, 2) : 0;
        const rippleOffset = Math.sin(u * Math.PI * 3 + st.ripplePhase) * amp * 0.45;
        const vortexOffset = vortex > 0.2 ? Math.exp(-Math.pow((u - 0.5) * 4.5, 2)) * vortex : 0;
        const y = localMeniscusY + tiltOffset + capillaryLift + rippleOffset + vortexOffset;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // ── 11A-0. HF Matte Frosted Glass Etching (SiO2 + 4HF -> SiF4 + 2H2O) ──
    if (eq.isEtchedGlass && !eq.isShattered) {
      ctx.save();
      const frostGrad = ctx.createLinearGradient(0, 0, w, h);
      frostGrad.addColorStop(0, 'rgba(226, 232, 240, 0.34)');
      frostGrad.addColorStop(0.5, 'rgba(241, 245, 249, 0.46)');
      frostGrad.addColorStop(1, 'rgba(203, 213, 225, 0.38)');
      ctx.fillStyle = frostGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.08, h * (0.18 + i * 0.13));
        ctx.lineTo(w * 0.92, h * (0.21 + i * 0.13));
        ctx.stroke();
      }
      ctx.restore();
    }

    // ── 11A. Thermal Stress Hairline Cracks & Shattered Glass Network ──
    const crackSev = eq.crackSeverity ?? 0;
    if (eq.isShattered || crackSev > 0.15) {
      ctx.save();
      ctx.strokeStyle = eq.isShattered ? 'rgba(226, 232, 240, 0.92)' : `rgba(241, 245, 249, ${(0.35 + crackSev * 0.55).toFixed(2)})`;
      ctx.lineWidth = eq.isShattered ? 1.65 : 1.05;
      ctx.beginPath();
      ctx.moveTo(w * 0.2, h * 0.95);
      ctx.lineTo(w * 0.45, h * 0.62);
      if (eq.isShattered || crackSev > 0.45) {
        ctx.lineTo(w * 0.32, h * 0.35);
        ctx.lineTo(w * 0.68, h * 0.15);
        ctx.moveTo(w * 0.45, h * 0.62);
        ctx.lineTo(w * 0.78, h * 0.48);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // ── Unclipped Exterior / Headspace Canvas Pass (Sprite-Accelerated) ──
    const hsCanvas = headspaceCanvasRef.current;
    const showThermalHaze = !eq.isShattered && (eq.isBeingHeated || eq.temperature_c > 52) && liqH > 1.5;
    const hasElephantFoam = !eq.isShattered && (st.elephantFoamHeight_px > 2 || (eq.foamHead_mm ?? 0) > 14);
    const hasCarbonSnake = !eq.isShattered && (st.carbonSnakeHeight_px > 2 || Boolean(eq.hasCarbonSnake));
    const hasLuminolHalo = !eq.isShattered && (st.luminolGlowIntensity > 0.02 || Boolean(eq.hasChemiluminescence));
    const hasVolcanoGlow = !eq.isShattered && st.volcanoIntensity > 0.02;
    const hasBoronFlame = !eq.isShattered && st.boronFlameIntensity > 0.02;
    const hasThermite = !eq.isShattered && st.thermiteIntensity > 0.02;
    const hasPhosphorusSun = !eq.isShattered && st.phosphorusSunIntensity > 0.02;
    const hasCombustionFlame = !eq.isShattered && st.combustionFlameIntensity > 0.02;
    const hasSoapBubbleDome = !eq.isShattered && ((eq.soapBubbleDome ?? 0) > 0.04 || st.soapBubbleIgnitionIntensity > 0.02);
    const hasHeadspaceVfx =
      st.fumes.length > 0 ||
      showThermalHaze ||
      hasElephantFoam ||
      hasCarbonSnake ||
      hasLuminolHalo ||
      hasVolcanoGlow ||
      hasBoronFlame ||
      hasThermite ||
      hasPhosphorusSun ||
      hasCombustionFlame ||
      hasSoapBubbleDome ||
      Boolean(st.alkaliPellet && liqH > 1.5 && !eq.isShattered) ||
      st.sparks.length > 0 ||
      st.mgFlashIntensity > 0.02 ||
      st.h2PopFlashIntensity > 0.02 ||
      Boolean(eq.isShattered);

    if (hsCanvas && (hasHeadspaceVfx || headspaceDirtyRef.current)) {
      const padX = 56;
      const padY = 135;
      const padBottom = 24;
      const hsW = w + padX * 2;
      const hsH = h + padY + padBottom;
      const targetHsW = Math.round(hsW * dpr);
      const targetHsH = Math.round(hsH * dpr);
      if (hsCanvas.width !== targetHsW || hsCanvas.height !== targetHsH) {
        hsCanvas.width = targetHsW;
        hsCanvas.height = targetHsH;
      }
      const ctx2 = hsCanvas.getContext('2d');
      if (ctx2) {
        ctx2.save();
        ctx2.scale(dpr, dpr);
        ctx2.clearRect(0, 0, hsW, hsH);

        if (hasHeadspaceVfx) {
          ctx2.translate(padX, padY);

          // 7A. Convective Thermal Heat Haze Ribbons
          if (showThermalHaze && !eq.isBoiling) {
            const heatStrength = Math.min(1, Math.max(0.25, (eq.temperature_c - 48) / 52));
            ctx2.save();
            ctx2.globalAlpha = 0.16 * heatStrength;
            ctx2.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx2.lineWidth = 1.6;
            ctx2.lineCap = 'round';
            const tPhase = st.ripplePhase * 0.35;
            for (let r = 0; r < 3; r++) {
              const baseX = w * (0.3 + r * 0.2);
              const startY = Math.min(localMeniscusY - 6, 8);
              const s1 = Math.sin(tPhase + r * 2.1) * 5;
              const s2 = Math.cos(tPhase * 1.2 + r * 1.4) * 5;
              ctx2.beginPath();
              ctx2.moveTo(baseX, startY);
              ctx2.bezierCurveTo(baseX + s1, startY - 18, baseX - s2, startY - 36, baseX + s1 * 0.6, startY - 54);
              ctx2.stroke();
            }
            ctx2.restore();
          }

          // 7B. Unclipped Multi-Lobe Volumetric Fumes (Zero-Allocation Sprite Cache)
          if (st.fumes.length > 0 && !eq.isShattered) {
            for (const fm of st.fumes) {
              const fx = fm.x * w;
              const fy = localMeniscusY + fm.yOffsetPx;
              if (fy < -padY - 12) continue;
              const normLife = Math.max(0, Math.min(1, fm.life / Math.max(0.1, fm.maxLife)));
              const easeIn = Math.min(1, normLife / 0.16);
              const easeOut = Math.pow(1 - normLife, 1.35);
              const a = Math.max(0, Math.min(0.88, fm.alpha * easeIn * easeOut));
              if (a <= 0.012) continue;

              const fumeSprite = getFumeSprite(fm.fumeType, fm.colorHex);
              ctx2.save();
              ctx2.translate(fx, fy);
              ctx2.rotate(fm.rotation_rad);
              ctx2.scale(fm.scaleX, fm.scaleY);
              ctx2.globalAlpha = a;
              const d = fm.radius_px * 2.15;
              if (fumeSprite) {
                ctx2.drawImage(fumeSprite, -d * 0.5, -d * 0.5, d, d);
              } else {
                ctx2.fillStyle = fm.colorHex;
                ctx2.beginPath();
                ctx2.arc(0, 0, fm.radius_px, 0, Math.PI * 2);
                ctx2.fill();
              }
              ctx2.restore();
            }
          }

          // 7C. Unclipped Exterior Elephant Toothpaste Foam Eruption (Overflowing Mouth & Outer Walls!)
          if (hasElephantFoam) {
            const eruptH = Math.max(st.elephantFoamHeight_px, Math.min(68, ((eq.foamHead_mm ?? 0) - 10) * 1.8));
            const foamSprite = getFoamBubbleSprite();
            ctx2.save();
            const pulse = Math.sin(st.ripplePhase * 0.9) * 1.8;
            // Central rising foam column emerging above vessel mouth
            const colGrad = ctx2.createLinearGradient(w * 0.15, -eruptH, w * 0.85, 22);
            colGrad.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
            colGrad.addColorStop(0.55, 'rgba(241, 245, 249, 0.94)');
            colGrad.addColorStop(1, 'rgba(226, 232, 240, 0.9)');
            ctx2.fillStyle = colGrad;
            ctx2.beginPath();
            ctx2.moveTo(w * 0.12, 6);
            ctx2.bezierCurveTo(-6, -eruptH * 0.35, w * 0.08, -eruptH - pulse, w * 0.5, -eruptH - 10 - pulse);
            ctx2.bezierCurveTo(w * 0.92, -eruptH - pulse, w + 6, -eruptH * 0.35, w * 0.88, 6);
            ctx2.closePath();
            ctx2.fill();

            // Overflowing foam tongues dripping down left & right outside glass walls
            const spillDrop = Math.min(h * 0.58, eruptH * 0.88);
            ctx2.beginPath();
            ctx2.ellipse(-2, spillDrop * 0.45, 9, Math.max(8, spillDrop * 0.55), 0.1, 0, Math.PI * 2);
            ctx2.ellipse(w + 2, spillDrop * 0.52, 9.5, Math.max(8, spillDrop * 0.58), -0.1, 0, Math.PI * 2);
            ctx2.fill();

            // Iridescent foam bubble texture domes across the eruption column
            const domeCount = Math.min(20, Math.max(8, Math.floor(eruptH / 3.2)));
            for (let i = 0; i < domeCount; i++) {
              const frac = i / domeCount;
              const bx = w * (0.14 + ((i * 37) % 72) / 100);
              const by = 4 - frac * eruptH + Math.sin(st.ripplePhase + i) * 1.4;
              const br = 5.5 + (i % 4) * 2.2;
              if (foamSprite) {
                ctx2.globalAlpha = 0.88;
                ctx2.drawImage(foamSprite, bx - br, by - br, br * 2, br * 2);
              }
            }
            ctx2.restore();
          }

          // 7D. Unclipped Exterior Carbon Snake (Sucrose + Conc. H2SO4 Towering Porous Charcoal Column)
          if (hasCarbonSnake) {
            const snakeH = Math.max(st.carbonSnakeHeight_px, eq.hasCarbonSnake ? 62 : 0);
            ctx2.save();
            const segs = 14;
            for (let s = 0; s < segs; s++) {
              const frac = s / segs;
              const sy = localMeniscusY - frac * (localMeniscusY + snakeH);
              const sway = Math.sin(frac * 4.2 + 0.6) * (w * 0.14) * frac;
              const sx = w * 0.5 + sway;
              const rx = Math.max(8, w * 0.24 * (1 - frac * 0.28));
              const ry = Math.max(6, (snakeH / segs) * 1.15);
              ctx2.fillStyle = s % 3 === 0 ? '#18181b' : s % 3 === 1 ? '#27272a' : '#09090b';
              ctx2.beginPath();
              ctx2.ellipse(sx, sy, rx, ry, sway * 0.02, 0, Math.PI * 2);
              ctx2.fill();
              // Porous sintered charcoal speckle highlights
              ctx2.fillStyle = 'rgba(113, 113, 122, 0.35)';
              ctx2.beginPath();
              ctx2.arc(sx - rx * 0.32, sy - ry * 0.2, 1.5, 0, Math.PI * 2);
              ctx2.arc(sx + rx * 0.25, sy + ry * 0.15, 1.1, 0, Math.PI * 2);
              ctx2.fill();
            }
            ctx2.restore();
          }

          // 7E. Luminol Cold Neon-Blue Chemiluminescence Exterior Halo
          if (hasLuminolHalo) {
            const glowAmt = Math.max(st.luminolGlowIntensity, eq.hasChemiluminescence ? 0.55 : 0);
            const lumSprite = getGlowSprite(eq.chemiluminescenceColorHex || '#38bdf8');
            if (lumSprite) {
              const pulse = 0.9 + 0.1 * Math.sin(st.causticPhase * 2.2);
              const rad = Math.max(w, h) * 0.95;
              ctx2.save();
              ctx2.globalCompositeOperation = 'screen';
              ctx2.globalAlpha = Math.min(0.85, glowAmt * 0.72 * pulse);
              ctx2.drawImage(lumSprite, w * 0.5 - rad, localMeniscusY + liqH * 0.4 - rad, rad * 2, rad * 2);
              ctx2.restore();
            }
          }

          // 7F. Dichromate Volcano Glowing Crater & Ash Cone
          if (hasVolcanoGlow) {
            const emberSprite = getGlowSprite('#f97316');
            ctx2.save();
            // Dark green Cr2O3 ash mound growing at bottom
            ctx2.fillStyle = '#14532d';
            ctx2.beginPath();
            ctx2.moveTo(w * 0.12, h - 2);
            ctx2.lineTo(w * 0.42, h - 22 - (1 - st.volcanoIntensity) * 14);
            ctx2.lineTo(w * 0.58, h - 22 - (1 - st.volcanoIntensity) * 14);
            ctx2.lineTo(w * 0.88, h - 2);
            ctx2.closePath();
            ctx2.fill();
            if (emberSprite) {
              const er = 26 * (0.7 + 0.4 * st.volcanoIntensity);
              ctx2.globalAlpha = Math.min(0.95, st.volcanoIntensity);
              ctx2.drawImage(emberSprite, w * 0.5 - er, h - 24 - er, er * 2, er * 2);
            }
            ctx2.restore();
          }

          // 7G. H2 Soap-Bubble Mound & Orange-Yellow Teardrop Ignition Flame (TikTok H #1)
          if (hasSoapBubbleDome) {
            const domeAmt = Math.max(0, Math.min(1, eq.soapBubbleDome ?? 0));
            const foamSprite = getFoamBubbleSprite();
            if (domeAmt > 0.04) {
              const domeH = 10 + domeAmt * 38;
              ctx2.save();
              const count = Math.max(7, Math.floor(domeAmt * 18));
              for (let i = 0; i < count; i++) {
                const frac = i / count;
                const bx = w * (0.18 + ((i * 29) % 64) / 100);
                const by = 4 - frac * domeH + Math.sin(st.ripplePhase + i * 1.3) * 1.2;
                const br = 5.5 + (i % 3) * 2.8;
                if (foamSprite) {
                  ctx2.globalAlpha = 0.85;
                  ctx2.drawImage(foamSprite, bx - br, by - br, br * 2, br * 2);
                } else {
                  ctx2.fillStyle = 'rgba(240, 253, 244, 0.78)';
                  ctx2.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                  ctx2.beginPath();
                  ctx2.arc(bx, by, br, 0, Math.PI * 2);
                  ctx2.fill();
                  ctx2.stroke();
                }
              }
              ctx2.restore();
            }
            if (st.soapBubbleIgnitionIntensity > 0.02) {
              const ig = st.soapBubbleIgnitionIntensity;
              const flameH = 44 + ig * 54;
              const sway = Math.sin(st.ripplePhase * 3.2) * 5;
              ctx2.save();
              const glow = getGlowSprite('#f97316');
              if (glow) {
                ctx2.globalCompositeOperation = 'screen';
                ctx2.globalAlpha = Math.min(1, ig * 1.1);
                ctx2.drawImage(glow, w * 0.5 - 48, -flameH - 18, 96, flameH + 54);
              }
              // Teardrop orange-yellow flame silhouette (exact TikTok H #1 ignition frame!)
              ctx2.globalCompositeOperation = 'source-over';
              ctx2.globalAlpha = Math.min(0.96, ig * 1.15);
              const fGrad = ctx2.createLinearGradient(w * 0.5, 4, w * 0.5, -flameH);
              fGrad.addColorStop(0, '#ffffff');
              fGrad.addColorStop(0.28, '#fef08a');
              fGrad.addColorStop(0.68, '#fb923c');
              fGrad.addColorStop(1, 'rgba(234, 88, 12, 0.15)');
              ctx2.fillStyle = fGrad;
              ctx2.beginPath();
              ctx2.moveTo(w * 0.5, -flameH);
              ctx2.bezierCurveTo(w * 0.88 + sway, -flameH * 0.45, w * 0.84, 4, w * 0.5, 8);
              ctx2.bezierCurveTo(w * 0.16, 4, w * 0.12 + sway, -flameH * 0.45, w * 0.5, -flameH);
              ctx2.closePath();
              ctx2.fill();
              ctx2.restore();
            }
          }

          // 7H. Emerald-Green Boron Flame (H3BO3 + CH3OH -> B(OCH3)3, 546 nm)
          if (hasBoronFlame) {
            const bi = Math.min(1.2, st.boronFlameIntensity);
            const greenGlow = getGlowSprite('#22c55e');
            ctx2.save();
            if (greenGlow) {
              ctx2.globalCompositeOperation = 'screen';
              ctx2.globalAlpha = Math.min(0.92, bi * 0.85);
              ctx2.drawImage(greenGlow, w * 0.5 - 52, localMeniscusY - 68, 104, 96);
            }
            ctx2.globalCompositeOperation = 'source-over';
            for (let t = 0; t < 3; t++) {
              const cx = w * (0.28 + t * 0.22);
              const fh = (34 + (t === 1 ? 22 : 10)) * (0.85 + 0.18 * Math.sin(st.ripplePhase * 3.4 + t * 2.1)) * Math.min(1, bi);
              const sway = Math.sin(st.ripplePhase * 2.7 + t * 1.7) * 4.5;
              const grad = ctx2.createLinearGradient(cx, localMeniscusY, cx, localMeniscusY - fh);
              grad.addColorStop(0, '#dcfce7');
              grad.addColorStop(0.35, '#4ade80');
              grad.addColorStop(0.75, '#16a34a');
              grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
              ctx2.fillStyle = grad;
              ctx2.beginPath();
              ctx2.moveTo(cx + sway, localMeniscusY - fh);
              ctx2.quadraticCurveTo(cx + 13, localMeniscusY - fh * 0.35, cx, localMeniscusY + 2);
              ctx2.quadraticCurveTo(cx - 13, localMeniscusY - fh * 0.35, cx + sway, localMeniscusY - fh);
              ctx2.closePath();
              ctx2.fill();
            }
            ctx2.restore();
          }

          // 7I. Thermite 2500°C Molten Iron Blaze & Phosphorus Glowing Sun
          if (hasThermite || hasPhosphorusSun) {
            const intense = Math.max(st.thermiteIntensity, st.phosphorusSunIntensity);
            const isTherm = hasThermite;
            const sunSprite = getGlowSprite(isTherm ? '#fde047' : '#fef08a');
            const whiteSprite = getGlowSprite('#ffffff');
            const br = Math.max(w, h) * (0.72 + 0.38 * intense);
            ctx2.save();
            ctx2.globalCompositeOperation = 'screen';
            if (sunSprite) {
              ctx2.globalAlpha = Math.min(1, intense * 1.1);
              ctx2.drawImage(sunSprite, w * 0.5 - br, h * 0.62 - br, br * 2, br * 2);
            }
            if (whiteSprite) {
              const coreR = br * 0.48;
              ctx2.globalAlpha = Math.min(1, intense * 1.15);
              ctx2.drawImage(whiteSprite, w * 0.5 - coreR, h * 0.65 - coreR, coreR * 2, coreR * 2);
            }
            // Molten iron white-orange pool glowing at vessel bottom for Thermite
            if (isTherm) {
              ctx2.globalCompositeOperation = 'source-over';
              ctx2.fillStyle = `rgba(254, 240, 138, ${Math.min(0.95, intense).toFixed(2)})`;
              ctx2.beginPath();
              ctx2.ellipse(w * 0.5, h - 8, w * 0.34, 9, 0, 0, Math.PI * 2);
              ctx2.fill();
            }
            ctx2.restore();
          }

          // 7J. Wired Combustion Flame (Li Crimson 671 nm, Na+Cl2 Gold 589 nm, F2+H2O, Al+I2, C+O2)
          if (hasCombustionFlame) {
            const ci = Math.min(1, st.combustionFlameIntensity);
            const cHex = st.combustionFlameColorHex || '#fb923c';
            const fGlow = getGlowSprite(cHex);
            const fh = 32 + ci * 36;
            const sway = Math.sin(st.ripplePhase * 3.1) * 4;
            ctx2.save();
            if (fGlow) {
              ctx2.globalCompositeOperation = 'screen';
              ctx2.globalAlpha = ci * 0.9;
              ctx2.drawImage(fGlow, w * 0.5 - 42, localMeniscusY - fh - 12, 84, fh + 38);
            }
            ctx2.globalCompositeOperation = 'source-over';
            ctx2.globalAlpha = Math.min(0.94, ci * 1.05);
            ctx2.fillStyle = cHex;
            ctx2.beginPath();
            ctx2.moveTo(w * 0.5 + sway, localMeniscusY - fh);
            ctx2.quadraticCurveTo(w * 0.72, localMeniscusY - fh * 0.32, w * 0.5, localMeniscusY + 4);
            ctx2.quadraticCurveTo(w * 0.28, localMeniscusY - fh * 0.32, w * 0.5 + sway, localMeniscusY - fh);
            ctx2.closePath();
            ctx2.fill();
            ctx2.restore();
          }

          // 8. Skittering Alkali Pellet (Li unmelted chip / Na molten sphere w/ conditional bursts / K lilac flame)
          if (st.alkaliPellet && liqH > 1.5 && !eq.isShattered) {
            const p = st.alkaliPellet;
            const px = p.x * w;
            const py = localMeniscusY;
            const flameAlpha = Math.max(0, Math.min(1, p.flameBurstAlpha));
            const fh = p.flameHeight_px * (0.85 + 0.35 * Math.sin(st.ripplePhase * 3));

            ctx2.save();
            // Render flame ONLY when actively ignited (0 for Li, conditional bursts for Na, steady for K)
            if (flameAlpha > 0.04 && fh > 2) {
              const flameSprite = getGlowSprite(p.flameColorHex);
              ctx2.globalAlpha = flameAlpha;
              if (flameSprite) {
                ctx2.drawImage(flameSprite, px - p.radius_px * 2.3, py - fh * 1.15, p.radius_px * 4.6, fh * 1.45);
              }
              const coreSprite = getGlowSprite('#ffffff');
              if (coreSprite) {
                ctx2.drawImage(coreSprite, px - p.radius_px * 1.1, py - fh * 0.65, p.radius_px * 2.2, fh * 0.72);
              }
              ctx2.globalAlpha = 1;
            }
            if (p.isMoltenSphere) {
              // Molten silvery sphere for Na & K
              ctx2.fillStyle = '#e2e8f0';
              ctx2.strokeStyle = '#64748b';
              ctx2.lineWidth = 0.8;
              ctx2.beginPath();
              ctx2.arc(px, py, p.radius_px, 0, Math.PI * 2);
              ctx2.fill();
              ctx2.stroke();
              ctx2.fillStyle = '#ffffff';
              ctx2.beginPath();
              ctx2.arc(px - p.radius_px * 0.28, py - p.radius_px * 0.28, p.radius_px * 0.36, 0, Math.PI * 2);
              ctx2.fill();
            } else {
              // Unmelted angular dark-silver floating metallic chunk for Li (mp 180.5°C)
              ctx2.fillStyle = '#9ca3af';
              ctx2.strokeStyle = '#475569';
              ctx2.lineWidth = 0.9;
              const r = p.radius_px;
              ctx2.beginPath();
              ctx2.moveTo(px - r * 1.1, py + r * 0.35);
              ctx2.lineTo(px - r * 0.7, py - r * 0.75);
              ctx2.lineTo(px + r * 0.85, py - r * 0.55);
              ctx2.lineTo(px + r * 1.05, py + r * 0.45);
              ctx2.closePath();
              ctx2.fill();
              ctx2.stroke();
            }
            ctx2.restore();
          }

          // 9. Unclipped Pyrotechnic Sparks & Acid Splatter Droplets
          if (st.sparks.length > 0) {
            for (const sp of st.sparks) {
              const sx = sp.x * w;
              const sy = localMeniscusY + sp.y * h * 0.6;
              const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
              const sparkGlow = getGlowSprite(sp.colorHex);
              ctx2.save();
              ctx2.globalAlpha = alpha;
              if (sparkGlow) {
                const sd = sp.size_px * 4.2;
                ctx2.drawImage(sparkGlow, sx - sd * 0.5, sy - sd * 0.5, sd, sd);
              }
              ctx2.fillStyle = '#ffffff';
              ctx2.beginPath();
              ctx2.arc(sx, sy, Math.max(0.9, sp.size_px * 0.65), 0, Math.PI * 2);
              ctx2.fill();
              ctx2.restore();
            }
          }

          // 10A. H2 Pop-Test Blue Ignition Flash at Vessel Mouth
          if (st.h2PopFlashIntensity > 0.02) {
            const intensity = st.h2PopFlashIntensity;
            const popSprite = getGlowSprite('#38bdf8');
            const radius = (w * 0.68 + 26) * (1.2 - intensity * 0.35);
            ctx2.save();
            ctx2.globalAlpha = Math.min(1, intensity * 1.1);
            if (popSprite) {
              ctx2.drawImage(popSprite, w * 0.5 - radius, -radius * 0.85, radius * 2, radius * 1.7);
            }
            ctx2.strokeStyle = `rgba(186, 230, 253, ${(intensity * 0.9).toFixed(2)})`;
            ctx2.lineWidth = 2.0;
            ctx2.beginPath();
            ctx2.arc(w * 0.5, -6, radius * (0.85 - intensity * 0.35), 0, Math.PI * 2);
            ctx2.stroke();
            ctx2.restore();
          }

          // 10B. Magnesium Combustion Blinding White Bloom Flash
          if (st.mgFlashIntensity > 0.02) {
            const bloomSprite = getGlowSprite('#e0f2fe');
            const br = Math.max(w, h) * 1.05;
            ctx2.save();
            ctx2.globalAlpha = Math.min(1, st.mgFlashIntensity * 1.15);
            if (bloomSprite) {
              ctx2.drawImage(bloomSprite, w * 0.5 - br, h * 0.55 - br, br * 2, br * 2);
            }
            ctx2.restore();
          }

          // 11B. Flying Outward Shattered Glass Shards
          if (eq.isShattered && st.shards.length > 0) {
            for (const sh of st.shards) {
              ctx2.save();
              ctx2.translate(w * 0.5 + sh.x, h * 0.5 + sh.y);
              ctx2.rotate(sh.angle_rad);
              ctx2.fillStyle = `rgba(226, 232, 240, ${sh.alpha * 0.82})`;
              ctx2.strokeStyle = `rgba(255, 255, 255, ${sh.alpha})`;
              ctx2.lineWidth = 1.2;
              ctx2.beginPath();
              ctx2.moveTo(-sh.size_px, -sh.size_px * 0.5);
              ctx2.lineTo(sh.size_px, 0);
              ctx2.lineTo(0, sh.size_px * 0.8);
              ctx2.closePath();
              ctx2.fill();
              ctx2.stroke();
              ctx2.restore();
            }
          }

          headspaceDirtyRef.current = true;
        } else {
          headspaceDirtyRef.current = false;
        }

        ctx2.restore();
      }
    }
  }, []);

  // Subscribe to Workbench's single centralized 60Hz render tick (zero per-vessel rAF loops!)
  useEffect(() => {
    renderFrame(true);
    return reactionRuntime2D.subscribeRender(() => renderFrame(false));
  }, [renderFrame]);

  // Immediate redraw whenever vessel props or liquid geometry change
  useEffect(() => {
    renderFrame(true);
  }, [
    renderFrame,
    equipment.volume_ml,
    equipment.liquidColorHex,
    equipment.hasPrecipitate,
    equipment.hasGas,
    equipment.isBoiling,
    equipment.hasFumes,
    equipment.hasSilverMirror,
    equipment.silverMirrorProgress,
    equipment.isShattered,
    equipment.crackSeverity,
    equipment.foamHead_mm,
    equipment.temperature_c,
    equipment.solidChunks,
    equipment.tilt_deg,
    equipment.hasChemiluminescence,
    equipment.hasCarbonSnake,
    equipment.isEtchedGlass,
    equipment.soapBubbleDome,
    equipment.has9VBatterySubmerged,
    equipment.hasElectrolysisPlume,
    equipment.hasChemicalGarden,
    equipment.chemicalGardenColorHex,
    liquidSurfaceY,
    liquidHeight,
  ]);

  const padX = 56;
  const padY = 135;
  const padBottom = 24;

  return (
    <>
      <g clipPath={clipPathId ? `url(#${clipPathId})` : undefined} style={{ pointerEvents: 'none' }}>
        <foreignObject x={innerX} y={innerY} width={innerWidth} height={innerHeight}>
          <canvas
            ref={canvasRef}
            style={{
              width: `${innerWidth}px`,
              height: `${innerHeight}px`,
              display: 'block',
              pointerEvents: 'none',
            }}
          />
        </foreignObject>
      </g>
      <foreignObject
        x={innerX - padX}
        y={innerY - padY}
        width={innerWidth + padX * 2}
        height={innerHeight + padY + padBottom}
        style={{ pointerEvents: 'none' }}
      >
        <canvas
          ref={headspaceCanvasRef}
          style={{
            width: `${innerWidth + padX * 2}px`,
            height: `${innerHeight + padY + padBottom}px`,
            display: 'block',
            pointerEvents: 'none',
          }}
        />
      </foreignObject>
    </>
  );
};
