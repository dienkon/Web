import React, { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Sparkles, CheckCircle2, Zap } from "lucide-react";
import type { MinigameEvent } from "../../types/minigame";
import { PLINKO_SLOTS, buildPlinkoBouncePath } from "../../services/minigame/gameLogic";
import { playDiceShakeTick, playVictoryChime } from "../../services/minigame/soundFx";

interface PlinkoDropStageProps {
  event: MinigameEvent;
  currentUid?: string;
  onSelectPrediction?: (slotId: string) => void;
  busy?: boolean;
}

const BOARD_W = 700;
const BOARD_H = 420;
const SLOT_COUNT = 7;
const COL_START_X = 80;
const COL_STEP_X = 90;
const ROW_COUNT = 7;
const ROW_START_Y = 88;
const ROW_STEP_Y = 38;
const SLOT_TOP_Y = 352;
const DROP_DURATION_MS = 3600;

function colToX(col: number): number {
  return COL_START_X + col * COL_STEP_X;
}

function rowToY(row: number): number {
  return ROW_START_Y + row * ROW_STEP_Y;
}

interface BallSample {
  x: number;
  y: number;
  stepIdx: number;
  stepFrac: number;
  progress: number;
  spinDeg: number;
  hitPegX: number | null;
  hitPegY: number | null;
  hitAge: number;
}

function samplePlinkoBall(trajectory: number[], progressRaw: number): BallSample {
  const progress = Math.max(0, Math.min(1, progressRaw));
  const steps = Math.max(1, trajectory.length - 1);

  // First 8% is free-fall out of the top hopper funnel to row 0
  if (progress < 0.08) {
    const u = progress / 0.08;
    const easeIn = u * u;
    const startCol = trajectory[0] ?? 3;
    return {
      x: colToX(startCol),
      y: 34 + (ROW_START_Y - 12 - 34) * easeIn,
      stepIdx: -1,
      stepFrac: u,
      progress,
      spinDeg: u * 60,
      hitPegX: null,
      hitPegY: null,
      hitAge: 1,
    };
  }

  // Remaining 92% bounces step-by-step across the 7 peg rows into the bottom funnel
  const bounceP = (progress - 0.08) / 0.92;
  const scaled = bounceP * steps;
  const idx = Math.min(steps - 1, Math.floor(scaled));
  const frac = Math.min(1, Math.max(0, scaled - idx));

  const c0 = trajectory[idx] ?? 3;
  const c1 = trajectory[Math.min(steps, idx + 1)] ?? c0;

  // Horizontal smooth impulse right after hitting peg
  const horizEase = 1 - Math.pow(1 - frac, 1.55);
  const x = colToX(c0) + (colToX(c1) - colToX(c0)) * horizEase;

  // Vertical parabolic physics: quick upward rebound off peg, then gravity drop into next row / pocket
  const yStart = idx === 0 ? ROW_START_Y - 10 : rowToY(idx - 1) + 26;
  const yEnd = idx >= steps - 1 ? SLOT_TOP_Y + 26 : rowToY(idx) + 26;
  const gravityY = yStart + (yEnd - yStart) * (frac * frac * 0.72 + frac * 0.28);
  const reboundLift = idx < steps ? -Math.sin(Math.min(1, frac * 1.15) * Math.PI) * 14 : 0;
  const y = gravityY + reboundLift;

  const hitPegX = colToX(c0);
  const hitPegY = idx < ROW_COUNT ? rowToY(idx) : null;
  const spinDir = c1 >= c0 ? 1 : -1;

  return {
    x,
    y,
    stepIdx: idx,
    stepFrac: frac,
    progress,
    spinDeg: (idx * 165 + frac * 220) * spinDir,
    hitPegX,
    hitPegY,
    hitAge: frac,
  };
}

export const PlinkoDropStage: React.FC<PlinkoDropStageProps> = ({
  event,
  currentUid,
  onSelectPrediction,
  busy = false,
}) => {
  const myPrediction = currentUid ? event.participants?.[currentUid]?.prediction : undefined;
  const partyResult = event.partyResult;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const chimePlayedRef = useRef<number | null>(null);
  const lastPegStepRef = useRef<number>(-2);

  const trajectory = useMemo(() => {
    if (!partyResult) return [3, 3, 3, 3, 3, 3, 3, 3];
    if (Array.isArray(partyResult.plinkoPath) && partyResult.plinkoPath.length >= 2) {
      return partyResult.plinkoPath;
    }
    return buildPlinkoBouncePath(partyResult.plinkoSlotIndex ?? 3, 2026);
  }, [partyResult]);

  useEffect(() => {
    if (!partyResult?.revealedAtMs) return;
    let rafId = 0;
    lastPegStepRef.current = -2;

    const tick = () => {
      const t = Date.now();
      setNowMs(t);

      const startMs = partyResult.revealedAtMs - DROP_DURATION_MS;
      const prog = Math.max(0, Math.min(1, (t - startMs) / DROP_DURATION_MS));
      const sample = samplePlinkoBall(trajectory, prog);
      if (t < partyResult.revealedAtMs && sample.stepIdx !== lastPegStepRef.current && sample.stepIdx >= 0) {
        lastPegStepRef.current = sample.stepIdx;
        playDiceShakeTick(false);
      }

      if (t >= partyResult.revealedAtMs && chimePlayedRef.current !== partyResult.revealedAtMs) {
        chimePlayedRef.current = partyResult.revealedAtMs;
        playVictoryChime(false);
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.65 },
          colors: ["#38bdf8", "#fbbf24", "#f472b6", "#34d399", "#ffffff"],
        });
      }
      if (t < partyResult.revealedAtMs + 900) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [partyResult?.revealedAtMs, trajectory]);

  const slotCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of Object.values(event.participants || {})) {
      if (p.prediction) counts[p.prediction] = (counts[p.prediction] || 0) + 1;
    }
    return counts;
  }, [event.participants]);

  const isDropping = Boolean(partyResult && nowMs < partyResult.revealedAtMs);
  const isRevealed = Boolean(partyResult && nowMs >= partyResult.revealedAtMs);

  const progress = useMemo(() => {
    if (!partyResult) return 0;
    const startMs = partyResult.revealedAtMs - DROP_DURATION_MS;
    return Math.max(0, Math.min(1, (nowMs - startMs) / DROP_DURATION_MS));
  }, [partyResult, nowMs]);

  const ball = useMemo(() => {
    if (!partyResult) {
      return {
        x: BOARD_W / 2,
        y: 36,
        stepIdx: -1,
        stepFrac: 0,
        progress: 0,
        spinDeg: 0,
        hitPegX: null,
        hitPegY: null,
        hitAge: 1,
      };
    }
    return samplePlinkoBall(trajectory, isRevealed ? 1 : progress);
  }, [partyResult, trajectory, isRevealed, progress]);

  // 9-point comet motion trail behind the moving orb
  const trailPoints = useMemo(() => {
    if (!partyResult || !isDropping) return [];
    const pts: Array<{ x: number; y: number; opacity: number; r: number }> = [];
    for (let i = 1; i <= 9; i++) {
      const p = Math.max(0, progress - i * 0.014);
      const s = samplePlinkoBall(trajectory, p);
      pts.push({
        x: s.x,
        y: s.y,
        opacity: Math.max(0.06, 0.58 - i * 0.06),
        r: Math.max(3, 12.5 - i * 1.05),
      });
    }
    return pts;
  }, [partyResult, isDropping, progress, trajectory]);

  // Precompute all staggered chrome pegs across 7 rows
  const pegs = useMemo(() => {
    const list: Array<{ key: string; x: number; y: number; row: number }> = [];
    for (let row = 0; row < ROW_COUNT; row++) {
      const y = rowToY(row);
      const isOffset = row % 2 === 1;
      const count = isOffset ? 8 : 7;
      for (let i = 0; i < count; i++) {
        const x = isOffset ? COL_START_X - COL_STEP_X / 2 + i * COL_STEP_X : colToX(i);
        if (x >= 32 && x <= BOARD_W - 32) {
          list.push({ key: `${row}_${i}`, x, y, row });
        }
      }
    }
    return list;
  }, []);

  const winningSlot =
    isRevealed && partyResult?.plinkoSlotIndex !== undefined
      ? PLINKO_SLOTS[partyResult.plinkoSlotIndex]
      : null;

  const canPick = event.status === "lobby" && Boolean(onSelectPrediction);

  return (
    <div className="rounded-3xl bg-gradient-to-b from-slate-950 via-[#0d1533] to-slate-950 border-2 border-cyan-400/45 p-4 sm:p-6 text-white shadow-[0_18px_50px_rgba(6,182,212,0.2)] space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black flex items-center gap-2 tracking-tight">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-[0_0_14px_rgba(34,211,238,0.65)] text-sm">
              🪩
            </span>
            <span>Tháp Thả Bóng Ziczac • Plinko Neon HD</span>
          </h2>
          <p className="text-xs text-cyan-200/85 mt-0.5">
            {event.status === "lobby"
              ? "Chọn miễn phí 1 trong 7 cổng bên dưới — quả cầu plasma rơi trúng cổng nào, tất cả thành viên cổng đó thắng giải!"
              : isDropping
              ? `⚡ Quả cầu năng lượng đang va chạm tầng đinh ${Math.max(1, ball.stepIdx + 1)}/7...`
              : winningSlot
              ? `🎉 JACKPOT CỔNG #${winningSlot.id}: ${winningSlot.emoji} ${winningSlot.label}!`
              : "Cửa thả bóng đã sẵn sàng..."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isDropping && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-200 text-[11px] font-black animate-pulse">
              <Zap className="w-3.5 h-3.5" /> ĐANG THẢ BÓNG
            </span>
          )}
          {myPrediction && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-100 text-xs font-extrabold shadow-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300" />
              <span>
                Đã chọn:{" "}
                {PLINKO_SLOTS.find((s) => s.id === myPrediction)?.label || `Cổng #${myPrediction}`}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* HD SVG Plinko Cabinet Board */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-cyan-400/40 bg-slate-950 shadow-[inset_0_0_45px_rgba(6,182,212,0.22)]">
        <svg
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Tháp thả bóng Plinko Neon"
        >
          <defs>
            <linearGradient id="plinkoBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#070d22" />
              <stop offset="52%" stopColor="#0e1b40" />
              <stop offset="100%" stopColor="#050914" />
            </linearGradient>
            <radialGradient id="plinkoTopSpot" cx="50%" cy="6%" r="58%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#6366f1" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pegChrome" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="40%" stopColor="#a5f3fc" />
              <stop offset="80%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#0369a1" />
            </radialGradient>
            <radialGradient id="pegHot" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </radialGradient>
            <radialGradient id="plasmaBall" cx="32%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#fef08a" />
              <stop offset="68%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ea580c" />
            </radialGradient>
            <linearGradient id="railSteel" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="50%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <filter id="neonGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="ballGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Backboard */}
          <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#plinkoBg)" />
          <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#plinkoTopSpot)" />

          {/* Subtle Cyber Perspective Grid */}
          <g stroke="#38bdf8" strokeOpacity="0.08" strokeWidth="1">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <line key={`vg_${i}`} x1={i * 100} y1="0" x2={i * 100} y2={SLOT_TOP_Y} />
            ))}
            {[1, 2, 3, 4, 5, 6].map((r) => (
              <line key={`hg_${r}`} x1="20" y1={r * 52} x2={BOARD_W - 20} y2={r * 52} />
            ))}
          </g>

          {/* Side Metallic Bumper Rails & Triangular Edge Deflectors */}
          <rect x="0" y="0" width="18" height={BOARD_H} fill="url(#railSteel)" />
          <rect x={BOARD_W - 18} y="0" width="18" height={BOARD_H} fill="url(#railSteel)" />
          <line x1="18" y1="0" x2="18" y2={BOARD_H} stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="2" />
          <line x1={BOARD_W - 18} y1="0" x2={BOARD_W - 18} y2={BOARD_H} stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="2" />
          {[0, 2, 4, 6].map((r) => {
            const cy = rowToY(r);
            return (
              <g key={`bump_${r}`}>
                <polygon points={`18,${cy - 14} 32,${cy} 18,${cy + 14}`} fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.2" />
                <polygon
                  points={`${BOARD_W - 18},${cy - 14} ${BOARD_W - 32},${cy} ${BOARD_W - 18},${cy + 14}`}
                  fill="#0284c7"
                  stroke="#7dd3fc"
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

          {/* Top Mechanical Drop Hopper Funnel */}
          <g>
            <path
              d="M 294 0 L 406 0 L 386 38 L 314 38 Z"
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth="2.2"
            />
            <rect x="308" y="6" width="84" height="14" rx="5" fill="#082f49" stroke="#22d3ee" strokeWidth="1" />
            <text
              x="350"
              y="16.5"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="900"
              fill={isDropping ? "#fde047" : "#67e8f9"}
              letterSpacing="1.2"
            >
              {isDropping ? "⚡ LAUNCHING" : isRevealed ? "★ LANDED" : "▼ DROP CHUTE"}
            </text>
            {/* Animated Trapdoor Flaps */}
            <line
              x1="318"
              y1="38"
              x2={isDropping || isRevealed ? "324" : "348"}
              y2={isDropping || isRevealed ? "56" : "38"}
              stroke="#fbbf24"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <line
              x1="382"
              y1="38"
              x2={isDropping || isRevealed ? "376" : "352"}
              y2={isDropping || isRevealed ? "56" : "38"}
              stroke="#fbbf24"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>

          {/* Winning Light Pillar Beam */}
          {winningSlot && (
            <g>
              <rect
                x={colToX(winningSlot.slotIndex) - 42}
                y="42"
                width="84"
                height={SLOT_TOP_Y - 42}
                fill={winningSlot.hex}
                fillOpacity="0.16"
              />
              <rect
                x={colToX(winningSlot.slotIndex) - 18}
                y="42"
                width="36"
                height={SLOT_TOP_Y - 42}
                fill="#fde047"
                fillOpacity="0.14"
              />
            </g>
          )}

          {/* Soft Predictive Path Guide Glow while Dropping */}
          {partyResult && isDropping && (
            <polyline
              fill="none"
              stroke="#fbbf24"
              strokeOpacity="0.16"
              strokeWidth="3"
              strokeDasharray="6 6"
              points={trajectory
                .slice(0, Math.min(trajectory.length, ball.stepIdx + 2))
                .map((c, idx) => `${colToX(c)},${idx === 0 ? 44 : rowToY(Math.min(ROW_COUNT - 1, idx - 1))}`)
                .join(" ")}
            />
          )}

          {/* Metallic 3D Peg Matrix with Real-Time Impact Flash Ripples */}
          {pegs.map((peg) => {
            const distToHit =
              isDropping && ball.hitPegX !== null && ball.hitPegY !== null
                ? Math.hypot(peg.x - ball.hitPegX, peg.y - ball.hitPegY)
                : 999;
            const isStruck = distToHit < 46 && ball.hitAge < 0.72;
            const rippleRadius = isStruck ? 8 + ball.hitAge * 24 : 0;
            const rippleOpacity = isStruck ? Math.max(0, (1 - ball.hitAge / 0.72) * 0.9) : 0;

            return (
              <g key={peg.key}>
                {/* Impact shockwave + micro sparks */}
                {isStruck && (
                  <g>
                    <circle
                      cx={peg.x}
                      cy={peg.y}
                      r={rippleRadius}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="2.4"
                      opacity={rippleOpacity}
                    />
                    {[0, 1, 2, 3].map((sp) => {
                      const ang = sp * (Math.PI / 2) + 0.5;
                      const d = 8 + ball.hitAge * 20;
                      return (
                        <circle
                          key={sp}
                          cx={peg.x + Math.cos(ang) * d}
                          cy={peg.y + Math.sin(ang) * d}
                          r={2.1}
                          fill="#fef08a"
                          opacity={rippleOpacity}
                        />
                      );
                    })}
                  </g>
                )}
                {/* Peg shadow */}
                <circle cx={peg.x + 1.5} cy={peg.y + 3} r="6.5" fill="rgba(0,0,0,0.55)" />
                {/* Peg glow base */}
                <circle
                  cx={peg.x}
                  cy={peg.y}
                  r={isStruck ? 10 : 7.5}
                  fill={isStruck ? "#fbbf24" : "#22d3ee"}
                  fillOpacity={isStruck ? 0.5 : 0.22}
                />
                {/* Peg metallic dome */}
                <circle
                  cx={peg.x}
                  cy={peg.y}
                  r={isStruck ? 6.4 : 5.6}
                  fill={isStruck ? "url(#pegHot)" : "url(#pegChrome)"}
                  stroke={isStruck ? "#ffffff" : "#67e8f9"}
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

          {/* 7 Integrated Bottom Collector Pockets */}
          {PLINKO_SLOTS.map((slot, i) => {
            const cx = colToX(i);
            const leftX = cx - COL_STEP_X / 2 + 3;
            const width = COL_STEP_X - 6;
            const isWin = winningSlot?.id === slot.id;
            const isMine = myPrediction === slot.id;
            return (
              <g
                key={slot.id}
                className={canPick ? "cursor-pointer" : undefined}
                onClick={() => canPick && !busy && onSelectPrediction?.(slot.id)}
              >
                {/* Pocket housing */}
                <rect
                  x={leftX}
                  y={SLOT_TOP_Y}
                  width={width}
                  height={BOARD_H - SLOT_TOP_Y - 6}
                  rx="10"
                  fill={isWin ? "#fbbf24" : isMine ? slot.hex : "#0f172a"}
                  fillOpacity={isWin ? 0.95 : isMine ? 0.82 : 0.9}
                  stroke={isWin ? "#ffffff" : isMine ? "#67e8f9" : slot.hex}
                  strokeWidth={isWin ? 3 : isMine ? 2.4 : 1.5}
                  filter={isWin ? "url(#neonGlow)" : undefined}
                />
                {/* Top colored LED strip */}
                <rect
                  x={leftX + 8}
                  y={SLOT_TOP_Y + 2}
                  width={width - 16}
                  height="4"
                  rx="2"
                  fill={isWin ? "#ffffff" : slot.hex}
                />
                <text x={cx} y={SLOT_TOP_Y + 30} textAnchor="middle" fontSize="19">
                  {slot.emoji}
                </text>
                <text
                  x={cx}
                  y={SLOT_TOP_Y + 49}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="900"
                  fill={isWin ? "#0f172a" : "#f8fafc"}
                >
                  #{slot.id} {slot.label.replace("Cổng ", "").slice(0, 10)}
                </text>
              </g>
            );
          })}

          {/* Chrome Pocket Divider Fins */}
          {Array.from({ length: SLOT_COUNT + 1 }).map((_, idx) => {
            const x = COL_START_X - COL_STEP_X / 2 + idx * COL_STEP_X;
            return (
              <g key={`div_${idx}`}>
                <line
                  x1={x}
                  y1={SLOT_TOP_Y - 12}
                  x2={x}
                  y2={BOARD_H - 4}
                  stroke="#94a3b8"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx={x} cy={SLOT_TOP_Y - 12} r="3.2" fill="#e2e8f0" />
              </g>
            );
          })}

          {/* Luminous Comet Motion Trail */}
          {trailPoints.map((pt, i) => (
            <circle
              key={`tr_${i}`}
              cx={pt.x}
              cy={pt.y}
              r={pt.r}
              fill="#fbbf24"
              fillOpacity={pt.opacity}
            />
          ))}

          {/* 3D Golden Plasma Energy Orb */}
          <g transform={`translate(${ball.x}, ${ball.y})`}>
            {/* Drop Shadow */}
            <ellipse cx="3" cy="14" rx="11" ry="4" fill="rgba(0,0,0,0.45)" />
            {/* Outer Plasma Aura */}
            <circle
              cx="0"
              cy="0"
              r={isDropping ? 18 : 15}
              fill="#fbbf24"
              fillOpacity={isDropping ? 0.34 : 0.24}
              filter="url(#ballGlow)"
            />
            {/* Main Sphere */}
            <circle
              cx="0"
              cy="0"
              r="12.5"
              fill="url(#plasmaBall)"
              stroke="#ffffff"
              strokeWidth="2.2"
            />
            {/* Specular highlight */}
            <ellipse cx="-4" cy="-4.5" rx="4.2" ry="2.4" fill="#ffffff" fillOpacity="0.8" transform="rotate(-30)" />
            {/* Rotating inner emblem */}
            <g transform={`rotate(${ball.spinDeg})`}>
              <path
                d="M 0 -5.5 L 1.6 -1.6 L 5.5 0 L 1.6 1.6 L 0 5.5 L -1.6 1.6 L -5.5 0 L -1.6 -1.6 Z"
                fill="#78350f"
                fillOpacity="0.72"
              />
            </g>
          </g>

          {/* Glass Front Specular Diagonal Reflection */}
          <polygon
            points="18,0 205,0 60,420 18,420"
            fill="#ffffff"
            fillOpacity="0.03"
            pointerEvents="none"
          />
        </svg>
      </div>

      {/* 7 Interactive Prize Slot Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {PLINKO_SLOTS.map((slot) => {
          const isMine = myPrediction === slot.id;
          const isWinner = winningSlot?.id === slot.id;
          return (
            <button
              key={slot.id}
              type="button"
              disabled={!canPick || busy}
              onClick={() => onSelectPrediction?.(slot.id)}
              className={`relative p-3 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-between gap-1.5 ${
                isWinner
                  ? "bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 text-slate-950 border-white ring-4 ring-amber-300/60 scale-[1.04] shadow-[0_0_24px_rgba(251,191,36,0.65)]"
                  : isMine
                  ? `bg-gradient-to-br ${slot.gradient} text-white border-white ring-2 ring-cyan-300 shadow-lg`
                  : "bg-slate-900/90 hover:bg-slate-800/95 border-slate-700/90 hover:border-cyan-400/60 text-slate-100"
              } ${canPick ? "cursor-pointer hover:-translate-y-0.5 active:scale-95" : "cursor-default"}`}
            >
              <span className="text-2xl drop-shadow">{slot.emoji}</span>
              <div className="text-[11px] font-black leading-tight">{slot.label}</div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isWinner ? "bg-slate-950/20 text-slate-950" : "bg-white/15 text-cyan-200"
                }`}
              >
                {slotCounts[slot.id] || 0} người chọn
              </span>
              {isMine && !isWinner && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-200">
                  <Sparkles className="w-3 h-3" /> Bạn chọn
                </span>
              )}
              {isWinner && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-slate-950">
                  🏆 TRÚNG THƯỞNG
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
