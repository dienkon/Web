import React, { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { CheckCircle2, Sparkles } from "lucide-react";
import type { MinigameEvent } from "../../types/minigame";
import { CLAW_PLUSHIES } from "../../services/minigame/gameLogic";
import { playDiceShakeTick, playVictoryChime } from "../../services/minigame/soundFx";

interface ClawMachineStageProps {
  event: MinigameEvent;
  currentUid?: string;
  onSelectPrediction?: (plushieId: string) => void;
  busy?: boolean;
}

const CAB_W = 760;
const CAB_H = 435;
const RAIL_Y = 74;
const CHUTE_X = 96;
const GRAB_DURATION_MS = 4200;

// Exact shelf positions inside the glass arcade showcase (leaving x=36..156 for Prize Chute)
const PLUSHIE_POSITIONS: Array<{ x: number; y: number; accent: string }> = [
  { x: 228, y: 274, accent: "#f59e0b" }, // 0: Gấu Bông Nâu
  { x: 358, y: 274, accent: "#eab308" }, // 1: Mèo Thần Tài
  { x: 488, y: 274, accent: "#10b981" }, // 2: Rồng Lửa Nhỏ
  { x: 618, y: 274, accent: "#ec4899" }, // 3: Thỏ Ngọc Hồng
  { x: 228, y: 362, accent: "#f97316" }, // 4: Cáo Tuyết Cam
  { x: 358, y: 362, accent: "#0ea5e9" }, // 5: Chim Cánh Cụt
  { x: 488, y: 362, accent: "#a855f7" }, // 6: Bạch Tuộc Tím
  { x: 618, y: 362, accent: "#6366f1" }, // 7: Kỳ Lân Cầu Vồng
];

function smoothStep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

interface ClawKinematicState {
  phase: "idle" | "scanning" | "descending" | "clamping" | "lifting" | "delivering" | "revealed";
  trolleyX: number;
  cableLen: number;
  jawOpenDeg: number; // +36 wide open, 0 neutral, -6 gripped
  swayDeg: number;
  carryingTarget: boolean;
  showLaser: boolean;
  gripSpark: boolean;
  statusLabel: string;
}

function evaluateClawKinematics(
  targetIdx: number,
  progressRaw: number,
  isRevealed: boolean,
  hasResult: boolean,
  idleMs: number
): ClawKinematicState {
  const target = PLUSHIE_POSITIONS[targetIdx] ?? PLUSHIE_POSITIONS[0];
  const restCable = 48;
  const grabCable = Math.max(120, target.y - RAIL_Y - 56);

  if (!hasResult) {
    const gentleX = 415 + Math.sin(idleMs / 1800) * 145;
    return {
      phase: "idle",
      trolleyX: gentleX,
      cableLen: restCable,
      jawOpenDeg: 18,
      swayDeg: Math.cos(idleMs / 1800) * 3,
      carryingTarget: false,
      showLaser: false,
      gripSpark: false,
      statusLabel: "Sẵn sàng gắp thú!",
    };
  }

  if (isRevealed) {
    return {
      phase: "revealed",
      trolleyX: CHUTE_X,
      cableLen: restCable + 24,
      jawOpenDeg: 28,
      swayDeg: 0,
      carryingTarget: true,
      showLaser: false,
      gripSpark: false,
      statusLabel: "GẮP THÀNH CÔNG!",
    };
  }

  const p = Math.max(0, Math.min(1, progressRaw));

  // Phase 1 (0.00 -> 0.30): Motorized scan across rails & precision lock onto targetX
  if (p < 0.3) {
    const u = p / 0.3;
    let x: number;
    if (u < 0.45) {
      const k = smoothStep(u / 0.45);
      x = 220 + (620 - 220) * k;
    } else {
      const k = smoothStep((u - 0.45) / 0.55);
      x = 620 + (target.x - 620) * k;
    }
    return {
      phase: "scanning",
      trolleyX: x,
      cableLen: restCable,
      jawOpenDeg: 22,
      swayDeg: (u < 0.45 ? -7 : 6) * Math.sin(u * Math.PI),
      carryingTarget: false,
      showLaser: u > 0.55,
      gripSpark: false,
      statusLabel: "🎯 Đang định vị tọa độ thú bông...",
    };
  }

  // Phase 2 (0.30 -> 0.54): Winch lowers claw straight down & jaws hinge wide open
  if (p < 0.54) {
    const u = smoothStep((p - 0.3) / 0.24);
    return {
      phase: "descending",
      trolleyX: target.x,
      cableLen: restCable + (grabCable - restCable) * u,
      jawOpenDeg: 22 + 16 * u,
      swayDeg: Math.sin(u * Math.PI * 2) * 1.5,
      carryingTarget: false,
      showLaser: true,
      gripSpark: false,
      statusLabel: "⬇️ Hạ càng thép xuống khoang kính...",
    };
  }

  // Phase 3 (0.54 -> 0.64): Hydraulic clamp closes tightly around plushie
  if (p < 0.64) {
    const u = smoothStep((p - 0.54) / 0.1);
    return {
      phase: "clamping",
      trolleyX: target.x,
      cableLen: grabCable,
      jawOpenDeg: 38 - 44 * u,
      swayDeg: 0,
      carryingTarget: u > 0.65,
      showLaser: false,
      gripSpark: u > 0.5,
      statusLabel: "🦾 Siết chặt càng thủy lực!",
    };
  }

  // Phase 4 (0.64 -> 0.84): Winch pulls plushie up with realistic pendulum sway
  if (p < 0.84) {
    const u = smoothStep((p - 0.64) / 0.2);
    return {
      phase: "lifting",
      trolleyX: target.x,
      cableLen: grabCable - (grabCable - (restCable + 14)) * u,
      jawOpenDeg: -6,
      swayDeg: Math.sin(u * Math.PI * 3.5) * 9 * (1 - u * 0.4),
      carryingTarget: true,
      showLaser: false,
      gripSpark: false,
      statusLabel: "⬆️ Đang kéo thú bông lên cao...",
    };
  }

  // Phase 5 (0.84 -> 1.00): Glide over to Prize Chute!
  const u = smoothStep((p - 0.84) / 0.16);
  return {
    phase: "delivering",
    trolleyX: target.x + (CHUTE_X - target.x) * u,
    cableLen: restCable + 14 + u * 10,
    jawOpenDeg: u > 0.85 ? -6 + ((u - 0.85) / 0.15) * 32 : -6,
    swayDeg: Math.sin(u * Math.PI) * 11,
    carryingTarget: true,
    showLaser: false,
    gripSpark: false,
    statusLabel: "🎁 Đưa thú bông về cửa nhận quà!",
  };
}

export const ClawMachineStage: React.FC<ClawMachineStageProps> = ({
  event,
  currentUid,
  onSelectPrediction,
  busy = false,
}) => {
  const myPrediction = currentUid ? event.participants?.[currentUid]?.prediction : undefined;
  const partyResult = event.partyResult;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const chimePlayedRef = useRef<number | null>(null);

  // Subtle idle animation in lobby + 60fps mechanical animation during grab
  useEffect(() => {
    let rafId = 0;
    let lastTick = 0;

    if (!partyResult?.revealedAtMs) {
      const idleTimer = window.setInterval(() => setNowMs(Date.now()), 90);
      return () => window.clearInterval(idleTimer);
    }

    const tick = () => {
      const t = Date.now();
      setNowMs(t);
      if (t < partyResult.revealedAtMs && t - lastTick > 260) {
        lastTick = t;
        playDiceShakeTick(false);
      }
      if (t >= partyResult.revealedAtMs && chimePlayedRef.current !== partyResult.revealedAtMs) {
        chimePlayedRef.current = partyResult.revealedAtMs;
        playVictoryChime(false);
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.6 },
          colors: ["#f472b6", "#fbbf24", "#c084fc", "#38bdf8", "#ffffff"],
        });
      }
      if (t < partyResult.revealedAtMs + 800) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [partyResult?.revealedAtMs]);

  const plushieCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of Object.values(event.participants || {})) {
      if (p.prediction) counts[p.prediction] = (counts[p.prediction] || 0) + 1;
    }
    return counts;
  }, [event.participants]);

  const isGrabbing = Boolean(partyResult && nowMs < partyResult.revealedAtMs);
  const isRevealed = Boolean(partyResult && nowMs >= partyResult.revealedAtMs);
  const targetIdx = partyResult?.clawPlushieIndex ?? 0;
  const winningPlushie = isRevealed ? CLAW_PLUSHIES[targetIdx] ?? null : null;
  const activePlushie = partyResult ? CLAW_PLUSHIES[targetIdx] ?? CLAW_PLUSHIES[0] : null;

  const progress = useMemo(() => {
    if (!partyResult) return 0;
    const startMs = partyResult.revealedAtMs - GRAB_DURATION_MS;
    return Math.max(0, Math.min(1, (nowMs - startMs) / GRAB_DURATION_MS));
  }, [partyResult, nowMs]);

  const claw = useMemo(
    () => evaluateClawKinematics(targetIdx, progress, isRevealed, Boolean(partyResult), nowMs),
    [targetIdx, progress, isRevealed, partyResult, nowMs]
  );

  const canPick = event.status === "lobby" && Boolean(onSelectPrediction);
  const clawHeadY = RAIL_Y + claw.cableLen;
  const bulbPhase = Math.floor(nowMs / (isGrabbing ? 110 : 420));

  return (
    <div className="rounded-3xl bg-gradient-to-b from-fuchsia-950 via-[#240a3d] to-slate-950 border-2 border-fuchsia-400/50 p-4 sm:p-6 text-white shadow-[0_18px_50px_rgba(217,70,239,0.22)] space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black flex items-center gap-2 tracking-tight">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 shadow-[0_0_14px_rgba(232,121,249,0.65)] text-sm">
              🧸
            </span>
            <span>Tủ Kính Gắp Thú • Claw Master 3D</span>
          </h2>
          <p className="text-xs text-fuchsia-200/85 mt-0.5">
            {event.status === "lobby"
              ? "Chọn miễn phí 1 trong 8 thú bông trong tủ kính — càng thép gắp trúng thú nào, tất cả bạn chọn thú đó nhận quà!"
              : isGrabbing
              ? claw.statusLabel
              : winningPlushie
              ? `🎉 GẮP THÀNH CÔNG: ${winningPlushie.emoji} ${winningPlushie.label}!`
              : "Sẵn sàng khởi động máy gắp thú!"}
          </p>
        </div>

        {myPrediction && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-500/25 border border-fuchsia-300/50 text-fuchsia-100 text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
            <span>
              Đã chọn: {CLAW_PLUSHIES.find((p) => p.id === myPrediction)?.label || myPrediction}
            </span>
          </span>
        )}
      </div>

      {/* HD SVG Arcade Claw Cabinet */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-fuchsia-400/50 bg-slate-950 shadow-[inset_0_0_50px_rgba(192,38,211,0.25)]">
        <svg
          viewBox={`0 0 ${CAB_W} ${CAB_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Tủ kính gắp thú nhân phẩm 3D"
        >
          <defs>
            <linearGradient id="cabBackdrop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b0933" />
              <stop offset="55%" stopColor="#130a29" />
              <stop offset="100%" stopColor="#090517" />
            </linearGradient>
            <linearGradient id="marqueeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#be185d" />
              <stop offset="50%" stopColor="#9333ea" />
              <stop offset="100%" stopColor="#be185d" />
            </linearGradient>
            <linearGradient id="steelCol" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4c1d95" />
              <stop offset="35%" stopColor="#e879f9" />
              <stop offset="70%" stopColor="#701a75" />
              <stop offset="100%" stopColor="#2e1065" />
            </linearGradient>
            <linearGradient id="chromeRail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="45%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <linearGradient id="clawMetal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="spotCone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0abfc" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#f0abfc" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="shelfDeck" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b0764" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
            <filter id="clawGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Interior Cabinet Background */}
          <rect x="0" y="0" width={CAB_W} height={CAB_H} fill="url(#cabBackdrop)" />

          {/* Subtle Neon Interior Grid & Stars */}
          <g stroke="#e879f9" strokeOpacity="0.08" strokeWidth="1">
            {[160, 290, 420, 550, 680].map((x) => (
              <line key={`cx_${x}`} x1={x} y1="54" x2={x} y2="415" />
            ))}
            {[120, 180, 240, 300, 360].map((y) => (
              <line key={`cy_${y}`} x1="20" y1={y} x2={CAB_W - 20} y2={y} />
            ))}
          </g>

          {/* Overhead Volumetric Spotlights */}
          <polygon points="240,56 150,415 360,415" fill="url(#spotCone)" />
          <polygon points="540,56 430,415 670,415" fill="url(#spotCone)" />

          {/* Top Neon Marquee Header with Chasing Arcade Bulbs */}
          <rect x="0" y="0" width={CAB_W} height="52" fill="url(#marqueeGrad)" />
          <rect x="20" y="7" width={CAB_W - 40} height="38" rx="10" fill="#1e0836" stroke="#f5d0fe" strokeWidth="2" />
          <text
            x={CAB_W / 2}
            y="31"
            textAnchor="middle"
            fontSize="14"
            fontWeight="900"
            fill="#fef08a"
            letterSpacing="2.4"
          >
            ★ DKTEST CLAW MASTER • ARCADE 0Đ ★
          </text>
          {Array.from({ length: 16 }).map((_, i) => {
            const lit = (i + bulbPhase) % 2 === 0;
            const bx = 42 + i * 45;
            return (
              <circle
                key={`b_${i}`}
                cx={bx}
                cy="49"
                r={lit ? 3.5 : 2.5}
                fill={lit ? "#fde047" : "#86198f"}
                filter={lit ? "url(#clawGlow)" : undefined}
              />
            );
          })}

          {/* Tiered Acrylic Display Shelves inside the Glass Box */}
          <path d="M 164 294 L 708 294 L 722 316 L 154 316 Z" fill="url(#shelfDeck)" stroke="#a855f7" strokeOpacity="0.55" strokeWidth="1.5" />
          <path d="M 154 384 L 724 384 L 738 418 L 146 418 Z" fill="url(#shelfDeck)" stroke="#e879f9" strokeOpacity="0.65" strokeWidth="1.5" />

          {/* Left Prize Drop Chute Box */}
          <g>
            <rect x="28" y="254" width="124" height="164" rx="12" fill="#0f172a" stroke="#f472b6" strokeWidth="2.4" />
            <rect x="38" y="264" width="104" height="106" rx="8" fill="#020617" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.5" />
            {/* Chute Glowing Arrow */}
            <path d="M 90 278 L 90 318 M 77 305 L 90 320 L 103 305" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity={isRevealed ? 1 : 0.55} />
            <rect x="38" y="378" width="104" height="30" rx="6" fill={isRevealed ? "#fbbf24" : "#3b0764"} />
            <text
              x="90"
              y="397"
              textAnchor="middle"
              fontSize="10"
              fontWeight="900"
              fill={isRevealed ? "#0f172a" : "#f5d0fe"}
            >
              {isRevealed ? "🎁 NHẬN QUÀ!" : "CỬA NHẬN QUÀ"}
            </text>
          </g>

          {/* 8 Plushie Capsules Seated on Tiered Pedestals */}
          {CLAW_PLUSHIES.map((plushie, idx) => {
            const pos = PLUSHIE_POSITIONS[idx];
            const isTarget = Boolean(partyResult && idx === targetIdx);
            const isCarriedAway = isTarget && claw.carryingTarget;
            const isMine = myPrediction === plushie.id;
            const isWin = isRevealed && isTarget;

            return (
              <g
                key={plushie.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                className={canPick ? "cursor-pointer" : undefined}
                onClick={() => canPick && !busy && onSelectPrediction?.(plushie.id)}
              >
                {/* Pedestal Shadow & Glow Disc */}
                <ellipse cx="0" cy="24" rx="40" ry="10" fill="rgba(0,0,0,0.55)" />
                <ellipse
                  cx="0"
                  cy="21"
                  rx="36"
                  ry="8.5"
                  fill={isWin ? "#fbbf24" : isMine ? "#f472b6" : pos.accent}
                  fillOpacity={isWin ? 0.55 : isMine ? 0.4 : 0.22}
                  stroke={isMine ? "#fef08a" : pos.accent}
                  strokeWidth={isMine ? 2 : 1.2}
                />

                {/* Plushie Capsule (hidden from shelf once lifted by the claw!) */}
                {!isCarriedAway && (
                  <g>
                    {/* Transparent Acrylic Dome Backing */}
                    <circle
                      cx="0"
                      cy="-6"
                      r="29"
                      fill={pos.accent}
                      fillOpacity="0.22"
                      stroke={isMine ? "#fde047" : "#f5d0fe"}
                      strokeOpacity={isMine ? 0.95 : 0.45}
                      strokeWidth={isMine ? 2.4 : 1.4}
                    />
                    <text x="0" y="6" textAnchor="middle" fontSize="34">
                      {plushie.emoji}
                    </text>
                    {/* Glass Capsule Highlight Arc */}
                    <path
                      d="M -17 -20 A 24 24 0 0 1 11 -25"
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity="0.55"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Tiny Pedestal Name Tag */}
                <rect x="-42" y="26" width="84" height="16" rx="6" fill="#0f172a" fillOpacity="0.88" stroke={isMine ? "#fbbf24" : pos.accent} strokeOpacity="0.6" strokeWidth="1" />
                <text x="0" y="37" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={isMine ? "#fde047" : "#e2e8f0"}>
                  {plushie.label.slice(0, 13)}
                </text>
              </g>
            );
          })}

          {/* Twin Overhead Chrome Gantry Rails */}
          <rect x="20" y={RAIL_Y - 7} width={CAB_W - 40} height="6" rx="3" fill="url(#chromeRail)" />
          <rect x="20" y={RAIL_Y + 3} width={CAB_W - 40} height="5" rx="2.5" fill="url(#chromeRail)" />

          {/* Laser Target Lock Sightline during Scan / Descend */}
          {claw.showLaser && (
            <g>
              <line
                x1={claw.trolleyX}
                y1={clawHeadY + 26}
                x2={claw.trolleyX}
                y2="395"
                stroke="#f43f5e"
                strokeWidth="2"
                strokeDasharray="6 5"
                strokeOpacity="0.8"
              />
              <circle
                cx={claw.trolleyX}
                cy={PLUSHIE_POSITIONS[targetIdx]?.y ?? 300}
                r="20"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
            </g>
          )}

          {/* Motorized Steel Gantry Trolley + Winch Cable + Articulated 3-Prong Hydraulic Claw */}
          <g>
            {/* Braided Steel Cable */}
            <line
              x1={claw.trolleyX}
              y1={RAIL_Y + 8}
              x2={claw.trolleyX}
              y2={clawHeadY}
              stroke="#e2e8f0"
              strokeWidth="4"
            />
            <line
              x1={claw.trolleyX}
              y1={RAIL_Y + 8}
              x2={claw.trolleyX}
              y2={clawHeadY}
              stroke="#64748b"
              strokeWidth="4"
              strokeDasharray="4 4"
            />

            {/* Motorized Trolley Carriage on Overhead Rail */}
            <g transform={`translate(${claw.trolleyX}, ${RAIL_Y})`}>
              <rect x="-26" y="-14" width="52" height="26" rx="6" fill="#0f172a" stroke="#facc15" strokeWidth="2.2" />
              <rect x="-18" y="-8" width="36" height="10" rx="3" fill="#f59e0b" />
              {/* Twin rollers */}
              <circle cx="-16" cy="-12" r="5" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
              <circle cx="16" cy="-12" r="5" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
              {/* Status LED */}
              <circle
                cx="0"
                cy="6"
                r="3.2"
                fill={isGrabbing ? "#34d399" : isRevealed ? "#fde047" : "#38bdf8"}
                filter="url(#clawGlow)"
              />
            </g>

            {/* Swinging Articulated 3-Prong Claw Assembly */}
            <g transform={`translate(${claw.trolleyX}, ${clawHeadY}) rotate(${claw.swayDeg})`}>
              {/* Center Rear Prong (gives 3D depth) */}
              <path
                d="M 0 12 L 0 42 L 4 50"
                fill="none"
                stroke="#64748b"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Carried Winning Plushie suspended cleanly inside the 3-prong jaws! */}
              {claw.carryingTarget && activePlushie && (
                <g transform="translate(0, 44)">
                  {isRevealed && (
                    <circle cx="0" cy="0" r="42" fill="#fbbf24" fillOpacity="0.28" filter="url(#clawGlow)" />
                  )}
                  <circle
                    cx="0"
                    cy="0"
                    r="28"
                    fill={PLUSHIE_POSITIONS[targetIdx]?.accent || "#f59e0b"}
                    fillOpacity="0.32"
                    stroke="#fef08a"
                    strokeWidth="2.4"
                  />
                  <text x="0" y="12" textAnchor="middle" fontSize="34">
                    {activePlushie.emoji}
                  </text>
                </g>
              )}

              {/* Left Articulated Mechanical Prong */}
              <g transform={`translate(-10, 14) rotate(${claw.jawOpenDeg})`}>
                <path
                  d="M 0 0 L -22 22 L -14 48 L -3 54"
                  fill="none"
                  stroke="url(#clawMetal)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="-22" cy="22" r="3.8" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
                {/* Rubber grip tip */}
                <circle cx="-3" cy="54" r="3.5" fill="#f43f5e" />
              </g>

              {/* Right Articulated Mechanical Prong */}
              <g transform={`translate(10, 14) rotate(${-claw.jawOpenDeg})`}>
                <path
                  d="M 0 0 L 22 22 L 14 48 L 3 54"
                  fill="none"
                  stroke="url(#clawMetal)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="22" cy="22" r="3.8" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
                {/* Rubber grip tip */}
                <circle cx="3" cy="54" r="3.5" fill="#f43f5e" />
              </g>

              {/* Hydraulic Piston Cylinder & Hub Collar */}
              <rect x="-14" y="-4" width="28" height="20" rx="7" fill="url(#clawMetal)" stroke="#0f172a" strokeWidth="1.8" />
              <rect x="-18" y="8" width="36" height="8" rx="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.2" />
              <circle cx="-10" cy="14" r="3.2" fill="#0f172a" />
              <circle cx="10" cy="14" r="3.2" fill="#0f172a" />

              {/* Hydraulic Clamp Spark */}
              {claw.gripSpark && (
                <g filter="url(#clawGlow)">
                  <circle cx="0" cy="48" r="14" fill="none" stroke="#fde047" strokeWidth="3" />
                  <circle cx="-18" cy="42" r="3" fill="#ffffff" />
                  <circle cx="18" cy="42" r="3" fill="#ffffff" />
                </g>
              )}
            </g>
          </g>

          {/* Left & Right Arcade Steel Pillars */}
          <rect x="0" y="52" width="18" height={CAB_H - 52} fill="url(#steelCol)" />
          <rect x={CAB_W - 18} y="52" width="18" height={CAB_H - 52} fill="url(#steelCol)" />

          {/* Front Glass Cabinet Diagonal Reflection Sheen */}
          <polygon points="18,52 175,52 60,435 18,435" fill="#ffffff" fillOpacity="0.045" pointerEvents="none" />
          <polygon points="210,52 248,52 132,435 94,435" fill="#ffffff" fillOpacity="0.025" pointerEvents="none" />

          {/* Revealed Winning Banner Pill */}
          {winningPlushie && (
            <g transform="translate(380, 128)">
              <rect x="-165" y="-22" width="330" height="44" rx="22" fill="#0f172a" fillOpacity="0.92" stroke="#fde047" strokeWidth="2.5" />
              <text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fde047">
                🏆 TRÚNG THÚ: {winningPlushie.emoji} {winningPlushie.label.toUpperCase()}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* 8 Interactive Plushie Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {CLAW_PLUSHIES.map((plushie) => {
          const isMine = myPrediction === plushie.id;
          const isWinner = winningPlushie?.id === plushie.id;
          return (
            <button
              key={plushie.id}
              type="button"
              disabled={!canPick || busy}
              onClick={() => onSelectPrediction?.(plushie.id)}
              className={`p-3.5 rounded-2xl border-2 text-center transition-all flex flex-col items-center gap-1.5 ${
                isWinner
                  ? "bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 text-slate-950 border-white ring-4 ring-amber-300/60 scale-[1.03] shadow-[0_0_24px_rgba(251,191,36,0.55)]"
                  : isMine
                  ? `bg-gradient-to-br ${plushie.gradient} text-white border-white ring-2 ring-fuchsia-300 shadow-lg`
                  : "bg-slate-900/85 hover:bg-slate-800/95 border-fuchsia-500/35 hover:border-fuchsia-400/75 text-white"
              } ${canPick ? "cursor-pointer hover:-translate-y-0.5 active:scale-95" : "cursor-default"}`}
            >
              <span className={`text-3xl drop-shadow ${isGrabbing && !isWinner ? "animate-pulse" : ""}`}>
                {plushie.emoji}
              </span>
              <div className="text-xs font-black">{plushie.label}</div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isWinner ? "bg-slate-950/20 text-slate-950" : "bg-white/15 text-fuchsia-200"
                }`}
              >
                {plushieCounts[plushie.id] || 0} người chọn
              </span>
              {isMine && !isWinner && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-200">
                  <Sparkles className="w-3 h-3" /> Lựa chọn của bạn
                </span>
              )}
              {isWinner && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-slate-950">
                  🏆 GẮP TRÚNG
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
