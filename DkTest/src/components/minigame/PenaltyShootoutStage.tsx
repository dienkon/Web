import React, { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { CheckCircle2, Trophy, Target } from "lucide-react";
import type { MinigameEvent } from "../../types/minigame";
import { PENALTY_ZONES } from "../../services/minigame/gameLogic";
import { playDiceShakeTick, playVictoryChime } from "../../services/minigame/soundFx";

interface PenaltyShootoutStageProps {
  event: MinigameEvent;
  currentUid?: string;
  onSelectPrediction?: (zoneId: string) => void;
  busy?: boolean;
}

const PITCH_W = 760;
const PITCH_H = 480;
const GOAL_LEFT = 186;
const GOAL_RIGHT = 574;
const GOAL_LINE_Y = 118;
const GOAL_BACK_Y = 48;
const SPOT_X = 380;
const SPOT_Y = 342;
const KICK_DURATION_MS = 3600;

interface ZoneAnchor {
  id: string;
  x: number;
  y: number; // goal-depth landing Y (higher/deeper inside net for top-corner shots)
  loftHeight: number; // 0.35 low driven shot -> 1.0 top-corner / Panenka loft
  curveX: number; // lateral Magnus curve bend
  keeperDiveAngle: number;
  keeperTargetX: number;
  keeperTargetY: number;
}

const ZONE_ANCHORS: Record<string, ZoneAnchor> = {
  "1": {
    id: "1",
    x: 234,
    y: 68,
    loftHeight: 1.0,
    curveX: -36,
    keeperDiveAngle: -72,
    keeperTargetX: 252,
    keeperTargetY: 112,
  },
  "2": {
    id: "2",
    x: 244,
    y: 94,
    loftHeight: 0.25,
    curveX: -24,
    keeperDiveAngle: -82,
    keeperTargetX: 256,
    keeperTargetY: 124,
  },
  "3": {
    id: "3",
    x: 380,
    y: 72,
    loftHeight: 1.05,
    curveX: 0,
    keeperDiveAngle: 0,
    keeperTargetX: 380,
    keeperTargetY: 114,
  },
  "4": {
    id: "4",
    x: 526,
    y: 68,
    loftHeight: 1.0,
    curveX: 36,
    keeperDiveAngle: 72,
    keeperTargetX: 508,
    keeperTargetY: 112,
  },
  "5": {
    id: "5",
    x: 516,
    y: 94,
    loftHeight: 0.25,
    curveX: 24,
    keeperDiveAngle: 82,
    keeperTargetX: 504,
    keeperTargetY: 124,
  },
};

function smoothStep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * 3D-Shaded Top-Down Overhead Striker Model (#10)
 * Viewed from elevated overhead broadcast angle with articulated limbs & ground drop shadow.
 */
const TopDownStrikerSvg: React.FC<{
  x: number;
  y: number;
  facingDeg: number;
  stridePhase: number;
  kickSwing: number; // -1 windup -> +1 explosive follow-through
  isMoving: boolean;
}> = ({ x, y, facingDeg, stridePhase, kickSwing, isMoving }) => {
  const leftFootY = isMoving ? Math.sin(stridePhase) * 11 : kickSwing !== 0 ? -4 : 0;
  const rightFootY =
    kickSwing !== 0 ? -kickSwing * 20 : isMoving ? -Math.sin(stridePhase) * 11 : 2;
  const leftArmSwing = isMoving ? -Math.sin(stridePhase) * 9 : kickSwing * 10;
  const rightArmSwing = isMoving ? Math.sin(stridePhase) * 9 : -kickSwing * 8;
  const torsoTwist = kickSwing * -16;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${facingDeg})`}>
      {/* Soft Ground Drop Shadow */}
      <ellipse cx="4" cy="7" rx="22" ry="15" fill="rgba(2, 6, 23, 0.42)" />

      {/* Left Cleat & Sock */}
      <g transform={`translate(-8, ${leftFootY})`}>
        <rect x="-4.5" y="-11" width="9" height="16" rx="4.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
        <ellipse cx="0" cy="-9" rx="4.8" ry="6.2" fill="#e11d48" stroke="#ffffff" strokeWidth="1" />
      </g>

      {/* Right Kicking Cleat & Sock */}
      <g transform={`translate(8, ${rightFootY})`}>
        <rect x="-4.5" y="-11" width="9" height="17" rx="4.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
        <ellipse cx="0" cy="-9.5" rx="5" ry="6.6" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.1" />
      </g>

      {/* Shorts / Hips */}
      <rect x="-15" y="-6" width="30" height="16" rx="7" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />

      {/* Upper Body + Shoulders + Arms (tilts during strike) */}
      <g transform={`rotate(${torsoTwist})`}>
        {/* Left & Right Swinging Arms */}
        <g transform={`translate(-18, ${leftArmSwing * 0.4})`}>
          <ellipse cx="0" cy="0" rx="5.5" ry="10.5" fill="#f5cba7" stroke="#7c2d12" strokeWidth="1" />
          <ellipse cx="1" cy="2" rx="6" ry="6.5" fill="#dc2626" />
        </g>
        <g transform={`translate(18, ${rightArmSwing * 0.4})`}>
          <ellipse cx="0" cy="0" rx="5.5" ry="10.5" fill="#f5cba7" stroke="#7c2d12" strokeWidth="1" />
          <ellipse cx="-1" cy="2" rx="6" ry="6.5" fill="#dc2626" />
        </g>

        {/* Broad 3D Overhead Jersey Shoulders */}
        <path
          d="M -20 4 C -20 -9, -10 -13, 0 -13 C 10 -13, 20 -9, 20 4 C 20 11, 13 13, 0 13 C -13 13, -20 11, -20 4 Z"
          fill="url(#strikerJersey)"
          stroke="#7f1d1d"
          strokeWidth="1.6"
        />
        {/* Jersey Shoulder Stripes & #10 Back Print */}
        <line x1="-15" y1="-4" x2="-9" y2="-4" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="9" y1="-4" x2="15" y2="-4" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
        <text x="0" y="9.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#fef08a">
          10
        </text>

        {/* Head Viewed Overhead (Skin rim + 3D dark hair crown + highlight) */}
        <circle cx="0" cy="-5" r="10.5" fill="#f1c29b" stroke="#78350f" strokeWidth="1.2" />
        <path
          d="M -10 -4 C -10 -13, -5 -16, 0 -16 C 5 -16, 10 -13, 10 -4 C 9 -9, 5 -10, 0 -10 C -5 -10, -9 -9, -10 -4 Z"
          fill="#1e293b"
        />
        <ellipse cx="0" cy="-6.5" rx="8.8" ry="8.2" fill="#0f172a" />
        <path d="M -4 -10 Q 0 -13 5 -10" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
};

/**
 * 3D-Shaded Top-Down Overhead Goalkeeper Model (#1)
 * Renders ready crouch & full airborne outstretched-glove dive!
 */
const TopDownGoalkeeperSvg: React.FC<{
  x: number;
  y: number;
  diveAngle: number;
  reachStretch: number; // 0 crouched -> 1 full horizontal dive
  idleShift: number;
}> = ({ x, y, diveAngle, reachStretch, idleShift }) => {
  const armReach = 14 + reachStretch * 16;
  const bodyScaleY = 1 + reachStretch * 0.28;
  const shadowOffsetY = 8 + reachStretch * 10;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${diveAngle})`}>
      {/* Dynamic Elevation Shadow (separates slightly as keeper launches airborne) */}
      <ellipse
        cx={reachStretch * 5}
        cy={shadowOffsetY}
        rx={24 + reachStretch * 6}
        ry={14 + reachStretch * 5}
        fill="rgba(2, 6, 23, 0.42)"
      />

      {/* Keeper Legs / Boots trailing behind dive */}
      <g transform={`translate(0, ${-6 - reachStretch * 10})`}>
        <ellipse cx="-8" cy="-4" rx="4.5" ry="7" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1" />
        <ellipse cx="8" cy="-4" rx="4.5" ry="7" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1" />
      </g>

      {/* Keeper Shorts */}
      <rect x="-14" y="-10" width="28" height="14" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />

      {/* Outstretched Keeper Arms + Oversized Neon Padded Gloves */}
      <g transform={`translate(0, ${idleShift})`}>
        {/* Left Arm & Glove */}
        <path
          d={`M -16 2 Q -24 ${armReach * 0.65} -16 ${armReach + 8}`}
          fill="none"
          stroke="#a3e635"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="-16"
          cy={armReach + 12}
          rx="7.5"
          ry="8.5"
          fill="#ffffff"
          stroke="#ea580c"
          strokeWidth="2.4"
        />
        <line x1="-19" y1={armReach + 13} x2="-13" y2={armReach + 13} stroke="#f97316" strokeWidth="2" />

        {/* Right Arm & Glove */}
        <path
          d={`M 16 2 Q 24 ${armReach * 0.65} 16 ${armReach + 8}`}
          fill="none"
          stroke="#a3e635"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="16"
          cy={armReach + 12}
          rx="7.5"
          ry="8.5"
          fill="#ffffff"
          stroke="#ea580c"
          strokeWidth="2.4"
        />
        <line x1="13" y1={armReach + 13} x2="19" y2={armReach + 13} stroke="#f97316" strokeWidth="2" />

        {/* Broad 3D Overhead Goalkeeper Jersey Shoulders */}
        <g transform={`scale(1, ${bodyScaleY})`}>
          <path
            d="M -21 -3 C -21 -11, -11 -13, 0 -13 C 11 -13, 21 -11, 21 -3 C 21 8, 12 12, 0 12 C -12 12, -21 8, -21 -3 Z"
            fill="url(#keeperJersey)"
            stroke="#3f6212"
            strokeWidth="1.6"
          />
          <text x="0" y="1" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#0f172a">
            GK
          </text>
        </g>

        {/* Keeper Head (facing downfield toward striker) */}
        <circle cx="0" cy="5" r="10.2" fill="#f1c29b" stroke="#78350f" strokeWidth="1.2" />
        <ellipse cx="0" cy="3" rx="8.6" ry="7.6" fill="#1e293b" />
        {/* Keeper Headband */}
        <path d="M -8 5 Q 0 9 8 5" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
};

/**
 * Crisp 3D-Shaded Soccer Ball with Pentagon Panels + Separate Ground Shadow
 */
const TopDownBallSvg: React.FC<{
  x: number;
  y: number;
  elevation: number; // 0 on grass .. 1 high in air
  spinDeg: number;
}> = ({ x, y, elevation, spinDeg }) => {
  const scale = 1 + elevation * 0.34;
  const shadowOffsetX = 4 + elevation * 18;
  const shadowOffsetY = 6 + elevation * 22;
  const shadowOpacity = Math.max(0.18, 0.48 - elevation * 0.24);
  const shadowScale = Math.max(0.72, 1.05 - elevation * 0.25);

  return (
    <g>
      {/* Separating Ground Drop Shadow on Pitch */}
      <ellipse
        cx={x + shadowOffsetX}
        cy={y + shadowOffsetY}
        rx={12.5 * shadowScale}
        ry={8.5 * shadowScale}
        fill={`rgba(2, 6, 23, ${shadowOpacity.toFixed(2)})`}
      />
      {/* Elevated Spinning Soccer Ball */}
      <g transform={`translate(${x}, ${y}) scale(${scale}) rotate(${spinDeg})`}>
        <circle cx="0" cy="0" r="11.5" fill="url(#soccerBallGrad)" stroke="#0f172a" strokeWidth="1.5" />
        {/* Center Pentagon */}
        <polygon points="0,-4.8 4.6,-1.5 2.8,3.9 -2.8,3.9 -4.6,-1.5" fill="#0f172a" />
        {/* Outer Panel Seams */}
        <line x1="0" y1="-4.8" x2="0" y2="-11" stroke="#334155" strokeWidth="1.2" />
        <line x1="4.6" y1="-1.5" x2="10.4" y2="-3.4" stroke="#334155" strokeWidth="1.2" />
        <line x1="2.8" y1="3.9" x2="6.6" y2="9.1" stroke="#334155" strokeWidth="1.2" />
        <line x1="-2.8" y1="3.9" x2="-6.6" y2="9.1" stroke="#334155" strokeWidth="1.2" />
        <line x1="-4.6" y1="-1.5" x2="-10.4" y2="-3.4" stroke="#334155" strokeWidth="1.2" />
        {/* Specular Light Highlight */}
        <ellipse cx="-3.8" cy="-4.5" rx="3.4" ry="2" fill="#ffffff" fillOpacity="0.72" transform="rotate(-28)" />
      </g>
    </g>
  );
};

export const PenaltyShootoutStage: React.FC<PenaltyShootoutStageProps> = ({
  event,
  currentUid,
  onSelectPrediction,
  busy = false,
}) => {
  const myPrediction = currentUid ? event.participants?.[currentUid]?.prediction : undefined;
  const partyResult = event.partyResult;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const chimePlayedRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId = 0;
    let lastTick = 0;

    if (!partyResult?.revealedAtMs) {
      const idleTimer = window.setInterval(() => setNowMs(Date.now()), 100);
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
          particleCount: 115,
          spread: 88,
          origin: { y: 0.58 },
          colors: ["#34d399", "#fbbf24", "#ffffff", "#38bdf8", "#f43f5e"],
        });
      }
      if (t < partyResult.revealedAtMs + 900) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [partyResult?.revealedAtMs]);

  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of Object.values(event.participants || {})) {
      if (p.prediction) counts[p.prediction] = (counts[p.prediction] || 0) + 1;
    }
    return counts;
  }, [event.participants]);

  const isKicking = Boolean(partyResult && nowMs < partyResult.revealedAtMs);
  const isRevealed = Boolean(partyResult && nowMs >= partyResult.revealedAtMs);
  const winningZones = useMemo(
    () => (partyResult?.penaltyWinningZones || []).map(String),
    [partyResult]
  );
  const winningSet = useMemo(() => new Set(winningZones), [winningZones]);
  const keeperZone = partyResult?.penaltyKeeperZone ? String(partyResult.penaltyKeeperZone) : null;

  // Primary animated shot targets user's winning pick if they scored, otherwise first winning zone
  const primaryZoneId = useMemo(() => {
    if (myPrediction && winningSet.has(myPrediction)) return myPrediction;
    return winningZones[0] || "1";
  }, [myPrediction, winningSet, winningZones]);

  const secondaryZoneId = useMemo(() => {
    return winningZones.find((z) => z !== primaryZoneId) || null;
  }, [winningZones, primaryZoneId]);

  const progress = useMemo(() => {
    if (!partyResult) return 0;
    const startMs = partyResult.revealedAtMs - KICK_DURATION_MS;
    return Math.max(0, Math.min(1, (nowMs - startMs) / KICK_DURATION_MS));
  }, [partyResult, nowMs]);

  // Compute synchronized Striker, Goalkeeper & 3D Ball physics state
  const scene = useMemo(() => {
    const primaryAnchor = ZONE_ANCHORS[primaryZoneId] || ZONE_ANCHORS["1"];
    const keeperAnchor = (keeperZone && ZONE_ANCHORS[keeperZone]) || ZONE_ANCHORS["3"];

    if (!partyResult) {
      const idleWave = Math.sin(nowMs / 340);
      return {
        strikerX: 344,
        strikerY: 426,
        strikerFacing: 18,
        strikerStride: 0,
        strikerKick: 0,
        strikerMoving: false,
        keeperX: 380 + idleWave * 16,
        keeperY: 126,
        keeperDiveAngle: 0,
        keeperStretch: 0,
        keeperIdleShift: Math.abs(idleWave) * 2.5,
        ballX: SPOT_X,
        ballY: SPOT_Y,
        ballElevation: 0,
        ballSpin: 0,
        ballFlightT: 0,
        impactSpark: false,
        netBulgeX: null as number | null,
        netBulgeDepth: 0,
      };
    }

    const p = isRevealed ? 1 : progress;

    // 1. Striker run-up (0.00 -> 0.46), explosive kick (0.46 -> 0.58), follow-through (0.58 -> 1.00)
    const runU = smoothStep(p / 0.46);
    const strikerX = 342 + (366 - 342) * runU + (p > 0.52 ? smoothStep((p - 0.52) / 0.25) * 14 : 0);
    const strikerY = 428 + (356 - 428) * runU - (p > 0.52 ? smoothStep((p - 0.52) / 0.25) * 20 : 0);
    const strikerFacing = 18 - runU * 14 + (primaryAnchor.x < 380 ? -12 : primaryAnchor.x > 380 ? 12 : 0) * runU;
    const strikerStride = p < 0.46 ? p * 34 : 0;
    let strikerKick = 0;
    if (p >= 0.38 && p < 0.48) {
      strikerKick = -smoothStep((p - 0.38) / 0.1) * 0.85; // backswing
    } else if (p >= 0.48 && p < 0.65) {
      strikerKick = -0.85 + smoothStep((p - 0.48) / 0.12) * 1.85; // strike through ball
    } else if (p >= 0.65) {
      strikerKick = 1.0 - smoothStep((p - 0.65) / 0.35) * 0.65;
    }

    // 2. Ball 3D curved flight (starts at p = 0.49, hits net at p = 0.88)
    const flightT = p <= 0.49 ? 0 : Math.min(1, (p - 0.49) / 0.39);
    const easeFlight = 1 - Math.pow(1 - flightT, 1.35);
    // Quadratic Bezier for authentic Magnus curve
    const ctrlX = (SPOT_X + primaryAnchor.x) / 2 + primaryAnchor.curveX;
    const ctrlY = (SPOT_Y + primaryAnchor.y) / 2;
    const inv = 1 - easeFlight;
    const ballX =
      inv * inv * SPOT_X + 2 * inv * easeFlight * ctrlX + easeFlight * easeFlight * primaryAnchor.x;
    const ballY =
      inv * inv * SPOT_Y + 2 * inv * easeFlight * ctrlY + easeFlight * easeFlight * primaryAnchor.y;
    const ballElevation =
      flightT > 0 && flightT < 1
        ? Math.sin(flightT * Math.PI) * primaryAnchor.loftHeight
        : flightT >= 1
        ? primaryAnchor.loftHeight * 0.18
        : 0;
    const ballSpin = flightT * 780 * (primaryAnchor.curveX >= 0 ? 1 : -1);

    // 3. Goalkeeper lateral airborne dive (starts reacting at p = 0.46 -> lands at p = 0.84)
    const diveT = p <= 0.46 ? 0 : smoothStep((p - 0.46) / 0.38);
    const keeperX = 380 + (keeperAnchor.keeperTargetX - 380) * diveT;
    const keeperY = 126 + (keeperAnchor.keeperTargetY - 126) * diveT;
    const keeperDiveAngle = keeperAnchor.keeperDiveAngle * diveT;
    const keeperStretch = Math.sin(Math.min(1, diveT * 1.15) * (Math.PI / 2));

    // Net ripple shockwave right after ball slams back of net
    const netRippleT = p >= 0.86 ? Math.min(1, (p - 0.86) / 0.14) : 0;
    const netBulgeDepth = netRippleT > 0 ? Math.sin(netRippleT * Math.PI * 2.5) * 14 * (1 - netRippleT * 0.55) + 10 : 0;

    return {
      strikerX,
      strikerY,
      strikerFacing,
      strikerStride,
      strikerKick,
      strikerMoving: p < 0.48,
      keeperX,
      keeperY,
      keeperDiveAngle,
      keeperStretch,
      keeperIdleShift: 0,
      ballX,
      ballY,
      ballElevation,
      ballSpin,
      ballFlightT: flightT,
      impactSpark: p >= 0.48 && p <= 0.56,
      netBulgeX: p >= 0.86 ? primaryAnchor.x : null,
      netBulgeDepth,
    };
  }, [partyResult, isRevealed, progress, primaryZoneId, keeperZone, nowMs]);

  // Build trajectory tracer path from 11m spot to target zone
  const buildShotCurvePath = (zoneId: string) => {
    const a = ZONE_ANCHORS[zoneId];
    if (!a) return "";
    const cx = (SPOT_X + a.x) / 2 + a.curveX;
    const cy = (SPOT_Y + a.y) / 2;
    return `M ${SPOT_X} ${SPOT_Y} Q ${cx} ${cy} ${a.x} ${a.y}`;
  };

  const canPick = event.status === "lobby" && Boolean(onSelectPrediction);

  return (
    <div className="rounded-3xl bg-gradient-to-b from-emerald-950 via-[#063421] to-slate-950 border-2 border-emerald-400/50 p-4 sm:p-6 text-white shadow-[0_18px_50px_rgba(16,185,129,0.22)] space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black flex items-center gap-2 tracking-tight">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 shadow-[0_0_14px_rgba(52,211,153,0.65)] text-sm">
              ⚽
            </span>
            <span>Cầu Trường Sút Luân Lưu 3D • Góc Nhìn Trên Cao</span>
          </h2>
          <p className="text-xs text-emerald-100/85 mt-0.5">
            {event.status === "lobby"
              ? "Chọn miễn phí 1 trong 5 góc khung thành — 2 góc hạ gục pha bay người của thủ môn sẽ ghi Bàn Thắng Vàng!"
              : isKicking
              ? scene.ballFlightT > 0
                ? "🔥 CÚ SÚT XOÁY ROCKET!! Bóng đang lao về khung thành..."
                : "👟 Số 10 đang chạy đà tiếp cận chấm phạt đền 11m..."
              : isRevealed
              ? `🥅 VÀOOO!! Bóng xé lưới ở góc #${winningZones.join(" & #")} (Thủ môn đổ người góc #${keeperZone || "?"})!`
              : "Sẵn sàng trước chấm 11m!"}
          </p>
        </div>

        {myPrediction && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
            <span>
              Góc sút của bạn:{" "}
              {PENALTY_ZONES.find((z) => z.id === myPrediction)?.shortLabel || `#${myPrediction}`}
            </span>
          </span>
        )}
      </div>

      {/* HD 3D Overhead Broadcast Soccer Pitch SVG */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-300/45 bg-emerald-950 shadow-[inset_0_0_50px_rgba(0,0,0,0.45)]">
        <svg
          viewBox={`0 0 ${PITCH_W} ${PITCH_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Sân bóng đá luân lưu góc nhìn 3D từ trên xuống"
        >
          <defs>
            <linearGradient id="strikerJersey" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id="keeperJersey" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9f99d" />
              <stop offset="50%" stopColor="#84cc16" />
              <stop offset="100%" stopColor="#4d7c0f" />
            </linearGradient>
            <radialGradient id="soccerBallGrad" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
            <radialGradient id="floodlight" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
            </radialGradient>
            <pattern id="goalNetMesh" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M 0 6 L 6 0 L 12 6 L 6 12 Z" fill="none" stroke="#ffffff" strokeOpacity="0.34" strokeWidth="1" />
            </pattern>
            <filter id="goalGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer Stadium Track Apron */}
          <rect x="0" y="0" width={PITCH_W} height={PITCH_H} fill="#052e16" />

          {/* Stadium LED Perimeter Boards behind Goal */}
          <rect x="0" y="0" width={PITCH_W} height="34" fill="#0f172a" />
          <rect x="14" y="6" width="210" height="22" rx="4" fill="#0284c7" />
          <text x="119" y="21" textAnchor="middle" fontSize="10" fontWeight="900" fill="#ffffff" letterSpacing="1">
            DKTEST ARENA • 0Đ
          </text>
          <rect x="238" y="6" width="284" height="22" rx="4" fill="#059669" />
          <text x="380" y="21" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#fef08a" letterSpacing="1.5">
            ★ SIÊU CÚP LUÂN LƯU 11M ★
          </text>
          <rect x="536" y="6" width="210" height="22" rx="4" fill="#4f46e5" />
          <text x="641" y="21" textAnchor="middle" fontSize="10" fontWeight="900" fill="#ffffff" letterSpacing="1">
            FAIR PLAY • LIVE
          </text>

          {/* Mowed Alternating Turf Grass Stripes */}
          {Array.from({ length: 10 }).map((_, idx) => (
            <rect
              key={`stripe_${idx}`}
              x="0"
              y={34 + idx * 45}
              width={PITCH_W}
              height="45"
              fill={idx % 2 === 0 ? "#15803d" : "#166534"}
            />
          ))}

          {/* Stadium Corner Floodlight Glows */}
          <circle cx="40" cy="40" r="190" fill="url(#floodlight)" />
          <circle cx={PITCH_W - 40} cy="40" r="190" fill="url(#floodlight)" />

          {/* Official Pitch Chalk Markings (Top-Down 3D Broadcast View) */}
          <g fill="none" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="3">
            {/* Goal Line */}
            <line x1="22" y1={GOAL_LINE_Y} x2={PITCH_W - 22} y2={GOAL_LINE_Y} />
            {/* Left & Right Touchlines */}
            <line x1="22" y1={GOAL_LINE_Y} x2="22" y2={PITCH_H} />
            <line x1={PITCH_W - 22} y1={GOAL_LINE_Y} x2={PITCH_W - 22} y2={PITCH_H} />
            {/* 6-Yard Goalkeeper Box (5m50) */}
            <rect x="210" y={GOAL_LINE_Y} width="340" height="86" />
            {/* 18-Yard Penalty Area (16m50) */}
            <rect x="92" y={GOAL_LINE_Y} width="576" height="278" />
            {/* Penalty Arc (D-box) */}
            <path d="M 284 396 A 118 118 0 0 0 476 396" />
          </g>

          {/* 11m Penalty Spot */}
          <circle cx={SPOT_X} cy={SPOT_Y} r="5.5" fill="#ffffff" />
          <circle cx={SPOT_X} cy={SPOT_Y} r="14" fill="none" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="1.5" />

          {/* 3D Overhead Goal Frame & Dynamic Rippling Mesh Net */}
          <g>
            {/* Dark depth interior under net roof */}
            <polygon
              points={`${GOAL_LEFT},${GOAL_LINE_Y} ${GOAL_LEFT + 14},${GOAL_BACK_Y} ${GOAL_RIGHT - 14},${GOAL_BACK_Y} ${GOAL_RIGHT},${GOAL_LINE_Y}`}
              fill="#022c22"
              fillOpacity="0.62"
            />
            {/* Dynamic Back Net Roof (visibly bulges when ball hits!) */}
            <path
              d={
                scene.netBulgeX !== null
                  ? `M ${GOAL_LEFT} ${GOAL_LINE_Y} L ${GOAL_LEFT + 14} ${GOAL_BACK_Y} Q ${scene.netBulgeX} ${
                      GOAL_BACK_Y - scene.netBulgeDepth
                    } ${GOAL_RIGHT - 14} ${GOAL_BACK_Y} L ${GOAL_RIGHT} ${GOAL_LINE_Y} Z`
                  : `M ${GOAL_LEFT} ${GOAL_LINE_Y} L ${GOAL_LEFT + 14} ${GOAL_BACK_Y} L ${GOAL_RIGHT - 14} ${GOAL_BACK_Y} L ${GOAL_RIGHT} ${GOAL_LINE_Y} Z`
              }
              fill="url(#goalNetMesh)"
              stroke="#e2e8f0"
              strokeOpacity="0.65"
              strokeWidth="1.8"
            />
            {/* Goalpost Ground Shadows */}
            <line x1={GOAL_LEFT} y1={GOAL_LINE_Y} x2={GOAL_LEFT + 18} y2={GOAL_LINE_Y + 18} stroke="rgba(0,0,0,0.35)" strokeWidth="8" strokeLinecap="round" />
            <line x1={GOAL_RIGHT} y1={GOAL_LINE_Y} x2={GOAL_RIGHT + 18} y2={GOAL_LINE_Y + 18} stroke="rgba(0,0,0,0.35)" strokeWidth="8" strokeLinecap="round" />
            {/* Aluminum White Crossbar & Posts */}
            <path
              d={`M ${GOAL_LEFT} ${GOAL_LINE_Y} L ${GOAL_LEFT} ${GOAL_LINE_Y - 8} L ${GOAL_RIGHT} ${GOAL_LINE_Y - 8} L ${GOAL_RIGHT} ${GOAL_LINE_Y}`}
              fill="none"
              stroke="#f8fafc"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={GOAL_LEFT} cy={GOAL_LINE_Y} r="4.5" fill="#cbd5e1" />
            <circle cx={GOAL_RIGHT} cy={GOAL_LINE_Y} r="4.5" fill="#cbd5e1" />
          </g>

          {/* Interactive 5 Target Zone Reticles inside the Goal Mouth */}
          {PENALTY_ZONES.map((z) => {
            const anchor = ZONE_ANCHORS[z.id];
            const isMine = myPrediction === z.id;
            const isGoal = isRevealed && winningSet.has(z.id);
            const isSaved = isRevealed && keeperZone === z.id;
            return (
              <g
                key={z.id}
                transform={`translate(${anchor.x}, ${anchor.y})`}
                className={canPick ? "cursor-pointer" : undefined}
                onClick={() => canPick && !busy && onSelectPrediction?.(z.id)}
              >
                <circle
                  cx="0"
                  cy="0"
                  r={isGoal ? 23 : isMine ? 21 : 17}
                  fill={isGoal ? "#fbbf24" : isSaved ? "#e11d48" : isMine ? "#10b981" : "#0f172a"}
                  fillOpacity={isGoal ? 0.92 : isSaved ? 0.78 : isMine ? 0.85 : 0.56}
                  stroke={isGoal ? "#ffffff" : isMine ? "#fef08a" : "#ffffff"}
                  strokeOpacity={isGoal || isMine ? 1 : 0.65}
                  strokeWidth={isGoal || isMine ? 2.6 : 1.5}
                  strokeDasharray={!isGoal && !isSaved && !isMine ? "4 3" : undefined}
                  filter={isGoal ? "url(#goalGlow)" : undefined}
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="900"
                  fill={isGoal ? "#0f172a" : "#ffffff"}
                >
                  {isGoal ? "VÀO!" : isSaved ? "CẢN" : `#${z.id}`}
                </text>
              </g>
            );
          })}

          {/* Curved Shot Tracer Arcs (Glowing Golden Flight Paths) */}
          {partyResult && scene.ballFlightT > 0.05 && (
            <path
              d={buildShotCurvePath(primaryZoneId)}
              fill="none"
              stroke="#fde047"
              strokeOpacity={isRevealed ? 0.85 : 0.55}
              strokeWidth="4"
              strokeDasharray="10 7"
              strokeLinecap="round"
            />
          )}
          {isRevealed && secondaryZoneId && (
            <g>
              <path
                d={buildShotCurvePath(secondaryZoneId)}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.65"
                strokeWidth="3.2"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
              <TopDownBallSvg
                x={ZONE_ANCHORS[secondaryZoneId].x}
                y={ZONE_ANCHORS[secondaryZoneId].y + 8}
                elevation={0.12}
                spinDeg={140}
              />
            </g>
          )}

          {/* Selected Zone Aiming Sightline during Lobby */}
          {!partyResult && myPrediction && ZONE_ANCHORS[myPrediction] && (
            <path
              d={buildShotCurvePath(myPrediction)}
              fill="none"
              stroke="#fef08a"
              strokeOpacity="0.5"
              strokeWidth="2.6"
              strokeDasharray="7 7"
            />
          )}

          {/* 3D Overhead Goalkeeper Character (#1) */}
          <TopDownGoalkeeperSvg
            x={scene.keeperX}
            y={scene.keeperY}
            diveAngle={scene.keeperDiveAngle}
            reachStretch={scene.keeperStretch}
            idleShift={scene.keeperIdleShift}
          />

          {/* Kick Impact Burst & Turf Spray at 11m Spot */}
          {scene.impactSpark && (
            <g transform={`translate(${SPOT_X}, ${SPOT_Y})`} filter="url(#goalGlow)">
              <circle cx="0" cy="0" r="22" fill="none" stroke="#fef08a" strokeWidth="3.5" />
              <circle cx="-12" cy="8" r="3" fill="#86efac" />
              <circle cx="14" cy="10" r="2.5" fill="#bbf7d0" />
              <circle cx="4" cy="14" r="2.2" fill="#ffffff" />
            </g>
          )}

          {/* 3D Overhead Striker Character (#10) */}
          <TopDownStrikerSvg
            x={scene.strikerX}
            y={scene.strikerY}
            facingDeg={scene.strikerFacing}
            stridePhase={scene.strikerStride}
            kickSwing={scene.strikerKick}
            isMoving={scene.strikerMoving}
          />

          {/* Primary 3D Spinning Soccer Ball + Separating Ground Shadow */}
          <TopDownBallSvg
            x={scene.ballX}
            y={scene.ballY}
            elevation={scene.ballElevation}
            spinDeg={scene.ballSpin}
          />

          {/* GOAL!! Celebration Broadcast Banner */}
          {isRevealed && (
            <g transform="translate(380, 232)">
              <rect
                x="-170"
                y="-24"
                width="340"
                height="48"
                rx="24"
                fill="#0f172a"
                fillOpacity="0.92"
                stroke="#fbbf24"
                strokeWidth="2.8"
                filter="url(#goalGlow)"
              />
              <text x="0" y="6" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fde047" letterSpacing="1.2">
                ⚽ VÀOOO!! GÓC THẮNG #{winningZones.join(" & #")}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* 5 Interactive Target Corner Picker Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {PENALTY_ZONES.map((z) => {
          const isMine = myPrediction === z.id;
          const isGoal = isRevealed && winningSet.has(z.id);
          const isSaved = isRevealed && keeperZone === z.id;
          return (
            <button
              key={z.id}
              type="button"
              disabled={!canPick || busy}
              onClick={() => onSelectPrediction?.(z.id)}
              className={`p-3 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-between gap-1 ${
                isGoal
                  ? "bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 text-slate-950 border-white ring-4 ring-amber-300/60 scale-[1.03] shadow-lg"
                  : isSaved
                  ? "bg-rose-900/85 text-rose-100 border-rose-400/80"
                  : isMine
                  ? "bg-emerald-500 text-slate-950 border-white ring-2 ring-emerald-200 shadow-md"
                  : "bg-slate-950/75 hover:bg-slate-900/90 border-emerald-400/35 hover:border-emerald-300/75 text-white"
              } ${canPick ? "cursor-pointer hover:-translate-y-0.5 active:scale-95" : "cursor-default"}`}
            >
              <div className="flex items-center gap-1 text-xs font-black">
                <span>{isGoal ? "⚽" : isSaved ? "🧤" : z.emoji}</span>
                <span>
                  #{z.id} {z.shortLabel}
                </span>
              </div>
              <div className="text-[10px] font-bold opacity-85">
                {isGoal ? (
                  <span className="inline-flex items-center gap-0.5">
                    <Trophy className="w-3 h-3" /> BÀN THẮNG VÀNG!
                  </span>
                ) : isSaved ? (
                  "Thủ môn cản phá!"
                ) : (
                  <span className="inline-flex items-center gap-0.5">
                    <Target className="w-3 h-3" /> {zoneCounts[z.id] || 0} người chọn
                  </span>
                )}
              </div>
              {isMine && !isGoal && (
                <span className="px-2 py-0.5 rounded-full bg-slate-950/25 text-[9px] font-black">
                  GÓC CỦA BẠN
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
