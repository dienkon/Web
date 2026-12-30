import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  Flame,
  Flashlight,
  Hand,
  Home,
  ListChecks,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { WaterDropletsOverlay } from '../components/ui/hud/WaterDropletsOverlay';
import { RESCUE_MISSIONS } from './rescue3dMissions';
import {
  RESCUE_OBSTACLES,
  RESCUE_PPE_STATION,
  RESCUE_ROOM,
  RESCUE_TOOLS,
  RESCUE_TOOL_LIST,
  dist2D,
  resolveRescueCollision,
} from './rescue3dTypes';
import { rescueAvatarRef, useRescue3DStore } from './useRescue3DStore';
import { triggerRescueActionNow } from './Rescue3DScene';
import { resumeFPSAfterUiClose } from '../systems/input/pointerLockHelper';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/** First-person protective safety goggles overlay when PPE is equipped (matching Mode 1 PPEOverlay). */
const RescuePPEVisorOverlay: React.FC = () => {
  const hasPPE = useRescue3DStore((s) => s.hasPPE);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const phase = useRescue3DStore((s) => s.phase);
  if (!hasPPE || cameraMode !== 'fps' || phase !== 'playing') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0 opacity-35 transition-opacity duration-500"
        style={{
          boxShadow: 'inset 0 0 110px 32px rgba(14, 165, 233, 0.22)',
          border: '14px solid rgba(15, 23, 42, 0.34)',
          borderRadius: '54px',
        }}
      />
      <div className="absolute top-5 left-12 h-10 w-44 rotate-12 rounded-full bg-white/15 blur-xl" />
    </div>
  );
};

/** Center First-Person Aiming Reticle + Circular Action Progress Ring + Mode 1 Focus Prompt. */
const RescueFPSCrosshair: React.FC = () => {
  const phase = useRescue3DStore((s) => s.phase);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const minimapExpanded = useRescue3DStore((s) => s.minimapExpanded);
  const focus = useRescue3DStore((s) => s.focusedTarget);
  const isUsingTool = useRescue3DStore((s) => s.isUsingTool);

  if (phase !== 'playing' || cameraMode !== 'fps' || minimapExpanded) return null;

  const progress = focus?.kind === 'hazard' ? (focus.progress ?? 0) : 0;
  const circumference = 2 * Math.PI * 20;
  const strokeOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 grid place-items-center" aria-hidden="true">
      <div className="relative flex flex-col items-center">
        {/* Reticle + Circular Suppression Progress Ring */}
        <div className="relative grid h-12 w-12 place-items-center">
          {(progress > 0.01 || (isUsingTool && focus?.kind === 'hazard')) && (
            <svg className="absolute inset-0 h-12 w-12 -rotate-90" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke="rgba(15,23,42,0.22)"
                strokeWidth="3.5"
              />
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={focus?.isBaseAim ? '#10b981' : '#0284c7'}
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
              />
            </svg>
          )}
          <span
            className={`block rounded-full border-2 transition-all duration-150 ${
              focus
                ? focus.kind === 'hazard'
                  ? focus.isBaseAim
                    ? 'h-4 w-4 border-emerald-500 bg-emerald-400/40 scale-110'
                    : 'h-4 w-4 border-amber-500 bg-amber-400/35 scale-110'
                  : 'h-3.5 w-3.5 border-teal-600 bg-teal-400/35 scale-110'
                : 'h-2.5 w-2.5 border-slate-700/80 bg-white/90 shadow-xs'
            }`}
          />
        </div>

        {/* Crisp Contextual Focus Prompt below crosshair */}
        {focus && (
          <div className="mt-2 flex flex-col items-center gap-1 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/95 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-md">
              <kbd className="rounded bg-teal-700 px-1.5 py-0.5 font-mono text-[10px] font-black text-white">
                {focus.mode === 'hold' ? 'Chuột trái / E' : 'E'}
              </kbd>
              <span>{focus.title}</span>
              <span className="font-mono text-[10px] text-slate-500">{focus.distance.toFixed(1)}m</span>
            </div>
            <div
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shadow-xs ${
                focus.isBaseAim
                  ? 'bg-emerald-600 text-white'
                  : focus.actionHint.startsWith('CẢNH BÁO')
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-900/80 text-white'
              }`}
            >
              {focus.actionHint}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/** Top-Center First-Person Directional Bearing Strip so players immediately orient toward active hazards & needed tools. */
const RescueBearingCompass: React.FC = () => {
  const hazards = useRescue3DStore((s) => s.hazards);
  const carriedTool = useRescue3DStore((s) => s.carriedTool);
  const phase = useRescue3DStore((s) => s.phase);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const [, tick] = useState(0);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      if (!document.hidden) tick((n) => n + 1);
    }, 90);
    return () => window.clearInterval(id);
  }, [phase]);

  if (phase !== 'playing' || cameraMode !== 'fps') return null;

  const activeHazard = hazards.find((h) => !h.solved);
  if (!activeHazard) return null;

  // Suggest tool station first if the active hazard requires a tool the player isn't holding
  const needsTool =
    !activeHazard.acceptedTools.includes('direct') &&
    (!carriedTool || !activeHazard.acceptedTools.includes(carriedTool));
  const suggestedToolId = needsTool ? (activeHazard.acceptedTools[0] as keyof typeof RESCUE_TOOLS) : null;
  const targetPos = suggestedToolId
    ? RESCUE_TOOLS[suggestedToolId].stationPos
    : activeHazard.position;
  const targetLabel = suggestedToolId
    ? `Lấy ${RESCUE_TOOLS[suggestedToolId].shortName}`
    : activeHazard.shortLabel;

  const dx = targetPos[0] - rescueAvatarRef.x;
  const dz = targetPos[2] - rescueAvatarRef.z;
  const dist = Math.hypot(dx, dz);

  // Camera forward is (-sin(yaw), -cos(yaw)); target angle in same convention is atan2(-dx, -dz)
  const targetYaw = Math.atan2(-dx, -dz);
  let relAngle = targetYaw - rescueAvatarRef.yaw;
  while (relAngle > Math.PI) relAngle -= Math.PI * 2;
  while (relAngle < -Math.PI) relAngle += Math.PI * 2;

  const turnDir = Math.abs(relAngle) < 0.28 ? 'ahead' : relAngle > 0 ? 'left' : 'right';

  return (
    <div className="pointer-events-none hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-sm">
      {turnDir === 'left' && <ChevronLeft className="h-4 w-4 text-amber-600 animate-pulse" />}
      <Compass className={`h-3.5 w-3.5 ${needsTool ? 'text-sky-600' : 'text-rose-600'}`} />
      <span>
        {turnDir === 'ahead' ? 'Trước mặt:' : turnDir === 'left' ? 'Quay trái:' : 'Quay phải:'}{' '}
        <strong className={needsTool ? 'text-sky-700' : 'text-rose-700'}>{targetLabel}</strong>
      </span>
      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
        {dist.toFixed(1)} m
      </span>
      {turnDir === 'right' && <ChevronRight className="h-4 w-4 text-amber-600 animate-pulse" />}
    </div>
  );
};

/** Interactive 20x15m Mode 1 Laboratory Tactical Floorplan Radar. */
const RescueFloorplanRadar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const expanded = useRescue3DStore((s) => s.minimapExpanded);
  const setExpanded = useRescue3DStore((s) => s.setMinimapExpanded);
  const hazards = useRescue3DStore((s) => s.hazards);
  const hasPPE = useRescue3DStore((s) => s.hasPPE);
  const phase = useRescue3DStore((s) => s.phase);
  const [pose, setPose] = useState<[number, number, number]>([0, 5.4, 0]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setPose((prev) => {
          if (
            Math.abs(prev[0] - rescueAvatarRef.x) < 0.03 &&
            Math.abs(prev[1] - rescueAvatarRef.z) < 0.03 &&
            Math.abs(prev[2] - rescueAvatarRef.yaw) < 0.03
          ) {
            return prev;
          }
          return [rescueAvatarRef.x, rescueAvatarRef.z, rescueAvatarRef.yaw];
        });
      }
    }, 110);
    return () => window.clearInterval(id);
  }, []);

  const toX = (x: number) => ((x + RESCUE_ROOM.halfW) / RESCUE_ROOM.width) * 100;
  const toY = (z: number) => ((z + RESCUE_ROOM.halfD) / RESCUE_ROOM.depth) * 100;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const worldX = rx * RESCUE_ROOM.width - RESCUE_ROOM.halfW;
    const worldZ = ry * RESCUE_ROOM.depth - RESCUE_ROOM.halfD;
    const [cx, cz] = resolveRescueCollision(worldX, worldZ);
    rescueAvatarRef.target = { x: cx, z: cz };
  };

  // Yaw = 0 points North (-Z -> -Y in SVG)
  const deg = (-pose[2] * 180) / Math.PI;

  if (compact && expanded) return null;

  return (
    <div
      data-ui
      className={`pointer-events-auto ${
        expanded
          ? 'fixed inset-0 z-50 grid place-items-center bg-slate-900/45 p-4 backdrop-blur-xs'
          : 'hidden md:block w-48'
      }`}
    >
      <div
        className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-xl ${
          expanded ? 'w-full max-w-2xl' : 'w-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            <MapIcon className="h-3.5 w-3.5 text-teal-700" />
            <span className="font-mono text-[10px] font-black tracking-wider text-slate-700">
              {expanded ? 'SƠ ĐỒ PHÒNG THÍ NGHIỆM CHUẨN 20×15m' : 'BẢN ĐỒ LAB [M]'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !expanded;
              setExpanded(next);
              if (!next) resumeFPSAfterUiClose();
            }}
            className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label={expanded ? 'Đóng sơ đồ' : 'Phóng to sơ đồ'}
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full bg-[#f4f8fa]">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full cursor-crosshair"
            onClick={handleSvgClick}
          >
            <defs>
              <pattern id="labFloorGrid" width="10" height="13.33" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 13.33" fill="none" stroke="#dde7ec" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill="url(#labFloorGrid)" />
            <rect x="1" y="1" width="98" height="98" fill="none" stroke="#94a3b8" strokeWidth="1" />

            {/* Mode 1 Benches, Fume Hood & Cabinets */}
            {RESCUE_OBSTACLES.map((obs) => {
              const x = toX(obs.minX);
              const y = toY(obs.minZ);
              const w = toX(obs.maxX) - x;
              const h = toY(obs.maxZ) - y;
              const fill =
                obs.id === 'fume_hood'
                  ? '#bae6fd'
                  : obs.id === 'ppe_locker'
                    ? '#bbf7d0'
                    : obs.id.startsWith('bench')
                      ? '#cbd5e1'
                      : '#e2e8f0';
              return (
                <rect
                  key={obs.id}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="1"
                  fill={fill}
                  stroke="#64748b"
                  strokeWidth="0.5"
                />
              );
            })}

            {/* PPE Station dot */}
            <circle
              cx={toX(RESCUE_PPE_STATION.position[0])}
              cy={toY(RESCUE_PPE_STATION.position[2])}
              r="2.3"
              fill={hasPPE ? '#10b981' : '#0284c7'}
              stroke="#ffffff"
              strokeWidth="0.7"
            />

            {/* 6 Tool Stations */}
            {RESCUE_TOOL_LIST.map((tool) => (
              <circle
                key={tool.id}
                cx={toX(tool.stationPos[0])}
                cy={toY(tool.stationPos[2])}
                r="2.0"
                fill={tool.color}
                stroke="#ffffff"
                strokeWidth="0.6"
              />
            ))}

            {/* Hazards */}
            {hazards.map((h) => (
              <g key={h.id} transform={`translate(${toX(h.position[0])}, ${toY(h.position[2])})`}>
                {!h.solved && (
                  <circle
                    r="5.0"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="1.1"
                    className="animate-ping"
                  />
                )}
                <circle
                  r="2.8"
                  fill={h.solved ? '#10b981' : '#ef4444'}
                  stroke="#ffffff"
                  strokeWidth="0.8"
                />
              </g>
            ))}

            {/* First-Person Player + 68-degree FOV Cone */}
            <g transform={`translate(${toX(pose[0])}, ${toY(pose[1])})`}>
              <g transform={`rotate(${deg})`}>
                <polygon points="0,0 -8,-14 8,-14" fill="#0ea5e9" opacity="0.22" />
                <polygon points="0,-5.5 -2.8,1.5 2.8,1.5" fill="#0284c7" />
              </g>
              <circle r="2.6" fill="#0f766e" stroke="#ffffff" strokeWidth="0.9" />
            </g>
          </svg>
        </div>

        {expanded && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-700" /> Vị trí & Hướng nhìn của bạn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Sự cố đang hoạt động
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Đã xử lý an toàn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Tường Cứu Hộ (Tây) · Bột S₈ (Bắc)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-lg bg-teal-700 px-3 py-1 font-bold text-white hover:bg-teal-800"
            >
              Đóng [M]
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/** Smooth analog touch joystick for mobile / tablet First-Person movement (matching Mode 1 HUD). */
const MobileTouchJoystick: React.FC = () => {
  const zoneRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ active: false, x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });

  const end = () => {
    activePointer.current = null;
    rescueAvatarRef.joystick.x = 0;
    rescueAvatarRef.joystick.z = 0;
    setKnob({ active: false, x: 0, y: 0 });
  };

  return (
    <div
      ref={zoneRef}
      data-ui
      className="pointer-events-auto relative grid h-24 w-24 place-items-center rounded-full border-2 border-slate-300/80 bg-white/75 shadow-md touch-none select-none md:hidden"
      onPointerDown={(e) => {
        if (activePointer.current !== null) return;
        activePointer.current = e.pointerId;
        const rect = e.currentTarget.getBoundingClientRect();
        centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        setKnob({ active: true, x: 0, y: 0 });
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== activePointer.current) return;
        const maxR = 34;
        const dx = e.clientX - centerRef.current.x;
        const dy = e.clientY - centerRef.current.y;
        const len = Math.hypot(dx, dy);
        const clamped = Math.min(maxR, len);
        const nx = len > 1e-4 ? (dx / len) * clamped : 0;
        const ny = len > 1e-4 ? (dy / len) * clamped : 0;
        rescueAvatarRef.joystick.x = nx / maxR;
        rescueAvatarRef.joystick.z = ny / maxR;
        setKnob({ active: true, x: nx, y: ny });
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className={`h-10 w-10 rounded-full border border-teal-600/40 shadow-sm transition-transform duration-75 ${
          knob.active ? 'bg-teal-600' : 'bg-slate-700/80'
        }`}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
};

export const Rescue3DHUD: React.FC<{ onExitToMenu: () => void }> = ({ onExitToMenu }) => {
  const missionIndex = useRescue3DStore((s) => s.missionIndex);
  const phase = useRescue3DStore((s) => s.phase);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const timeRemaining = useRescue3DStore((s) => s.timeRemaining);
  const integrity = useRescue3DStore((s) => s.integrity);
  const score = useRescue3DStore((s) => s.score);
  const combo = useRescue3DStore((s) => s.combo);
  const hasPPE = useRescue3DStore((s) => s.hasPPE);
  const carriedTool = useRescue3DStore((s) => s.carriedTool);
  const flashlightOn = useRescue3DStore((s) => s.flashlightOn);
  const eyewashActive = useRescue3DStore((s) => s.eyewashActive);
  const hazards = useRescue3DStore((s) => s.hazards);
  const mistakes = useRescue3DStore((s) => s.mistakes);
  const toast = useRescue3DStore((s) => s.toast);
  const focusedTarget = useRescue3DStore((s) => s.focusedTarget);
  const muted = useRescue3DStore((s) => s.muted);
  const progress = useRescue3DStore((s) => s.progress);
  const minimapExpanded = useRescue3DStore((s) => s.minimapExpanded);

  const selectMission = useRescue3DStore((s) => s.selectMission);
  const startMission = useRescue3DStore((s) => s.startMission);
  const restartMission = useRescue3DStore((s) => s.restartMission);
  const nextMission = useRescue3DStore((s) => s.nextMission);
  const setCameraMode = useRescue3DStore((s) => s.setCameraMode);
  const setMinimapExpanded = useRescue3DStore((s) => s.setMinimapExpanded);
  const toggleFlashlight = useRescue3DStore((s) => s.toggleFlashlight);
  const setUsingTool = useRescue3DStore((s) => s.setUsingTool);
  const toggleMute = useRescue3DStore((s) => s.toggleMute);
  const dismissToast = useRescue3DStore((s) => s.dismissToast);
  const dropTool = useRescue3DStore((s) => s.dropTool);
  const computeStars = useRescue3DStore((s) => s.computeStars);

  const [showObjectivesDrawer, setShowObjectivesDrawer] = useState(false);

  const mission = RESCUE_MISSIONS[missionIndex];
  const solvedCount = hazards.filter((h) => h.solved).length;
  const carriedDef = carriedTool ? RESCUE_TOOLS[carriedTool] : null;
  const integrityBarCls =
    integrity >= 65 ? 'bg-emerald-600' : integrity >= 35 ? 'bg-amber-500' : 'bg-rose-600';

  return (
    <>
      <RescuePPEVisorOverlay />
      <RescueFPSCrosshair />
      <WaterDropletsOverlay active={eyewashActive && phase === 'playing'} type="eyewash" />
      {minimapExpanded && <RescueFloorplanRadar />}

      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-4 select-none">
        {/* TOP HUD BAR (Mode 1 Bright Clinical Style) */}
        <header className="flex flex-wrap items-start justify-between gap-2" data-ui>
          {/* Left: Home + Mode 1-style Mission Objective Card */}
          <div className="pointer-events-auto flex items-start gap-2 min-w-0">
            <button
              type="button"
              onClick={onExitToMenu}
              className="lab-icon-button shrink-0"
              title="Về màn hình chọn chế độ"
              aria-label="Về màn hình chọn chế độ"
            >
              <Home size={18} />
            </button>

            <button
              type="button"
              onClick={() => setShowObjectivesDrawer((v) => !v)}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2 text-left shadow-sm hover:border-teal-500 transition max-w-[min(380px,62vw)]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-teal-700">
                <ListChecks size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Ca trực {mission.number}/{RESCUE_MISSIONS.length} · {mission.difficulty}
                </span>
                <strong className="block truncate text-xs sm:text-sm font-extrabold text-slate-800">
                  {mission.title}
                </strong>
                <span className="block text-[11px] text-slate-500">
                  Đã xử lý {solvedCount}/{hazards.length} sự cố ·{' '}
                  <b className={hasPPE ? 'text-emerald-700' : 'text-amber-700'}>
                    {hasPPE ? 'PPE Đủ ✓' : 'Chưa mặc PPE'}
                  </b>
                </span>
              </span>
            </button>
          </div>

          {/* Center: First-Person Bearing Compass */}
          <RescueBearingCompass />

          {/* Right: Crisp Telemetry & Action Icons */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {/* Timer */}
            <div
              className={`flex h-11 items-center gap-1.5 rounded-xl border px-3 font-mono text-sm font-bold shadow-xs ${
                timeRemaining <= 20 && phase === 'playing'
                  ? 'border-rose-400 bg-rose-50 text-rose-700 animate-pulse'
                  : 'border-slate-200 bg-white/95 text-slate-800'
              }`}
            >
              <Clock size={16} className="text-teal-700" />
              <span>{formatClock(timeRemaining)}</span>
            </div>

            {/* Lab Safety Integrity */}
            <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 shadow-xs">
              <Shield size={16} className="text-emerald-600 shrink-0" />
              <div className="w-16 sm:w-22">
                <div className="flex justify-between text-[9px] font-extrabold text-slate-600 leading-none">
                  <span>AN TOÀN</span>
                  <span className="font-mono">{Math.round(integrity)}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full transition-all duration-150 ${integrityBarCls}`}
                    style={{ width: `${Math.max(0, Math.min(100, integrity))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Score */}
            <div className="flex h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 font-mono text-sm font-bold text-teal-800 shadow-xs">
              <Award size={16} className="text-amber-500" />
              <span>{score}</span>
              {combo > 1 && (
                <span className="rounded bg-amber-100 px-1 py-0.5 text-[10px] text-amber-800">
                  ×{combo}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !minimapExpanded;
                setMinimapExpanded(next);
                if (!next) resumeFPSAfterUiClose();
              }}
              aria-pressed={minimapExpanded}
              className="lab-icon-button"
              title="Sơ đồ phòng Lab [M]"
              aria-label="Sơ đồ phòng Lab"
            >
              <MapIcon size={18} />
            </button>

            <button
              type="button"
              onClick={toggleFlashlight}
              aria-pressed={flashlightOn}
              className="lab-icon-button hidden sm:inline-flex"
              title="Đèn pin [F]"
              aria-label="Đèn pin"
            >
              <Flashlight size={18} />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = cameraMode === 'fps' ? 'overview' : 'fps';
                setCameraMode(next);
                if (next === 'fps') resumeFPSAfterUiClose();
              }}
              aria-pressed={cameraMode === 'overview'}
              className="lab-icon-button"
              title="Đổi Góc nhìn thứ nhất / Toàn cảnh [C]"
              aria-label="Đổi góc nhìn"
            >
              <Eye size={18} />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="lab-icon-button hidden sm:inline-flex"
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            <button
              type="button"
              onClick={restartMission}
              className="lab-icon-button"
              title="Làm lại ca trực này"
              aria-label="Làm lại ca trực này"
            >
              <RotateCcw size={18} />
            </button>
          </div>
        </header>

        {/* EXPANDABLE MISSION CHECKLIST POPOVER */}
        {showObjectivesDrawer && phase === 'playing' && (
          <div
            data-ui
            className="pointer-events-auto fixed left-4 top-20 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3.5 text-slate-800 shadow-xl space-y-2.5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                Danh sách sự cố ({solvedCount}/{hazards.length})
              </span>
              <button
                type="button"
                onClick={() => setShowObjectivesDrawer(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            </div>
            <div className="space-y-1.5">
              {hazards.map((h) => (
                <div
                  key={h.id}
                  className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                    h.solved
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : 'border-rose-200 bg-rose-50/60 text-slate-800'
                  }`}
                >
                  {h.solved ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Flame className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <div className="font-bold">{h.title}</div>
                    {!h.solved && <div className="mt-0.5 text-[11px] text-slate-600">{h.hint}</div>}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowObjectivesDrawer(false);
                selectMission(missionIndex, false);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Đổi màn nhiệm vụ khác (1–6)
            </button>
          </div>
        )}

        {/* SCIENTIFIC FEEDBACK TOAST BANNER (docked near top so center FPS reticle stays unobstructed) */}
        {toast && phase === 'playing' && (
          <div
            className="pointer-events-none fixed top-16 inset-x-0 z-30 flex justify-center px-3"
            data-ui
          >
            <div
              className={`pointer-events-auto max-w-lg rounded-2xl border px-4 py-2.5 shadow-lg ${
                toast.tone === 'safe'
                  ? 'border-emerald-300 bg-emerald-50/95 text-emerald-950'
                  : toast.tone === 'danger'
                    ? 'border-rose-400 bg-rose-50/98 text-rose-950'
                    : toast.tone === 'warning'
                      ? 'border-amber-300 bg-amber-50/95 text-amber-950'
                      : 'border-slate-200 bg-white/95 text-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-black">{toast.title}</div>
                  <p className="text-[11.5px] leading-relaxed opacity-90">{toast.detail}</p>
                  {toast.equation && (
                    <div className="mt-1 inline-block rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-300">
                      {toast.equation}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={dismissToast}
                  className="rounded p-0.5 opacity-60 hover:opacity-100"
                  aria-label="Đóng thông báo"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BOTTOM DOCK: Compact Floorplan Radar + Carried 3D Tool Card + Touch/FPS Action Controls */}
        {phase === 'playing' && (
          <div className="flex items-end justify-between gap-3" data-ui>
            <div className="flex items-end gap-2">
              <RescueFloorplanRadar compact />
              <MobileTouchJoystick />
            </div>

            {/* Center/Right: Carried Tool Card + Action Trigger */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-2 shadow-md">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10"
                  style={{ backgroundColor: carriedDef ? carriedDef.color : '#94a3b8' }}
                />
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                    Trang bị trên tay
                  </div>
                  <div className="text-xs font-extrabold text-slate-800 truncate max-w-[160px] sm:max-w-[230px]">
                    {carriedDef ? carriedDef.name : 'Tay không (Tới Tường Tây lấy dụng cụ)'}
                  </div>
                </div>
                {carriedDef && (
                  <button
                    type="button"
                    onClick={dropTool}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                    title="Hạ dụng cụ xuống [Q]"
                  >
                    Cất [Q]
                  </button>
                )}
              </div>

              {/* Hold-to-Spray / Tap-to-Interact Primary Button (vital for touch & unlocked mouse) */}
              {carriedDef && (
                <button
                  type="button"
                  onPointerDown={() => {
                    setUsingTool(true);
                    if (
                      focusedTarget?.kind === 'hazard' &&
                      !hazards.find((h) => h.id === focusedTarget.id)?.acceptedTools.includes(carriedDef.id)
                    ) {
                      triggerRescueActionNow();
                    }
                  }}
                  onPointerUp={() => setUsingTool(false)}
                  onPointerLeave={() => setUsingTool(false)}
                  onPointerCancel={() => setUsingTool(false)}
                  className="flex h-12 items-center gap-2 rounded-2xl bg-rose-600 px-4 text-xs font-black text-white shadow-md active:scale-95 hover:bg-rose-700 touch-none"
                >
                  <Flame size={17} />
                  <span>Giữ Phun / Rắc</span>
                </button>
              )}

              <button
                type="button"
                onClick={triggerRescueActionNow}
                disabled={!focusedTarget}
                className={`flex h-12 items-center gap-2 rounded-2xl border px-4 text-xs font-black shadow-md transition ${
                  focusedTarget
                    ? 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
                    : 'border-slate-200 bg-white/90 text-slate-400'
                }`}
              >
                <Hand size={17} />
                <span className="hidden sm:inline">Tương tác</span>
                <kbd className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px]">E</kbd>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BRIEFING DOSSIER MODAL (Mode 1 Clean Clinical Light Theme) */}
      {phase === 'briefing' && (
        <div
          data-ui
          className="pointer-events-auto fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-900/35 p-3 sm:p-6 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 text-slate-800 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[10.5px] font-black uppercase tracking-wider text-teal-800">
                <ShieldAlert className="h-3.5 w-3.5 text-teal-700" />
                Chế độ 2 · Giải Cứu Phòng Lab Góc Nhìn Thứ Nhất (FPS)
              </div>
              <button
                type="button"
                onClick={onExitToMenu}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                ← Về Menu Chính
              </button>
            </div>

            {/* 6-Mission Selector Pills */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {RESCUE_MISSIONS.map((m, idx) => {
                const active = idx === missionIndex;
                const stars = progress.bestStars[m.id] ?? 0;
                const done = progress.completedMissionIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectMission(idx, false)}
                    className={`rounded-xl border p-2 text-left transition ${
                      active
                        ? 'border-teal-600 bg-teal-50/90 ring-2 ring-teal-600/20'
                        : done
                          ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-400'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-black text-slate-500">
                      <span>MÀN {m.number}</span>
                      {stars > 0 && <span className="text-amber-500">{'★'.repeat(stars)}</span>}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-extrabold text-slate-800">
                      {m.badge}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-900">
                  {mission.difficulty} · {mission.timeLimitSec}s
                </span>
                <span className="text-xs font-semibold text-slate-500">{mission.subtitle}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {mission.number}. {mission.title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">{mission.briefing}</p>
            </div>

            <div className="rounded-2xl border border-cyan-200 bg-cyan-50/60 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-cyan-900">
                <Sparkles className="h-3.5 w-3.5 text-cyan-700" />
                Nguyên lý Hóa học & An toàn thực nghiệm
              </div>
              <p className="text-xs leading-relaxed text-slate-700">{mission.scientificPrinciple}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <strong className="block text-slate-800">1. Di chuyển & Quan sát FPS</strong>
                WASD + Shift chạy nhanh · Nhấp cảnh để khóa chuột góc nhìn thứ nhất.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <strong className="block text-slate-800">2. Mặc PPE & Nhặt Dụng Cụ</strong>
                Nhìn vào Tủ PPE (Nam) hoặc Tường Cứu Hộ (Tây) và nhấn <kbd className="font-mono font-bold">E</kbd>.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <strong className="block text-slate-800">3. Quét Gốc Lửa (P.A.S.S)</strong>
                Giữ <kbd className="font-mono font-bold">Chuột trái</kbd> hoặc <kbd className="font-mono font-bold">E</kbd> phun/rắc cho tới khi vòng tròn đạt 100%.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                data-rescue-start="true"
                onClick={() => {
                  startMission();
                  resumeFPSAfterUiClose();
                }}
                className="inline-flex min-h-12 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-sm font-black text-white shadow-md hover:bg-teal-800"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Bắt đầu Ca Trực (Góc nhìn thứ nhất)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / FAILED DEBRIEFING MODAL */}
      {(phase === 'victory' || phase === 'failed') && (
        <div
          data-ui
          className="pointer-events-auto fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-900/40 p-3 sm:p-6 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 text-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black uppercase ${
                  phase === 'victory'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {phase === 'victory' ? (
                  <>
                    <ShieldCheck className="h-4 w-4" /> Hoàn thành xuất sắc ca trực
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4" /> Cần thực hiện lại quy trình ứng cứu
                  </>
                )}
              </span>

              {phase === 'victory' && (
                <div className="flex items-center gap-1 text-amber-400">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`h-5 w-5 ${
                        n <= computeStars() ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xl font-black text-slate-900">{mission.title}</h3>
              <p className="mt-1 text-xs text-slate-600">
                Điểm tổng kết: <strong className="font-mono text-teal-800">{score}</strong> · An toàn phòng Lab:{' '}
                <strong className="font-mono">{Math.round(integrity)}%</strong> · Thời gian còn:{' '}
                <strong className="font-mono">{formatClock(timeRemaining)}</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1">
              <div className="font-black uppercase tracking-wider text-emerald-900">
                Ghi nhớ cốt lõi sau ca trực
              </div>
              <p className="leading-relaxed text-emerald-950">{mission.keyTakeaway}</p>
            </div>

            {mistakes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-black uppercase tracking-wider text-rose-700">
                  Phân tích thao tác sai cần rút kinh nghiệm ({mistakes.length})
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {mistakes.map((m, idx) => (
                    <div key={idx} className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs">
                      <div className="font-bold text-rose-900">
                        {m.hazardTitle} — {m.actionLabel} (-{m.penalty}đ)
                      </div>
                      <p className="text-[11px] text-rose-800">{m.consequence}</p>
                      {m.equation && (
                        <div className="mt-1 font-mono text-[10.5px] font-bold text-rose-950">
                          {m.equation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onExitToMenu}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Về Menu Chính
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={restartMission}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <RotateCcw size={14} /> Chơi lại
                </button>
                {phase === 'victory' && (
                  <button
                    type="button"
                    onClick={nextMission}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-black text-white shadow-sm hover:bg-teal-800"
                  >
                    <span>Ca trực tiếp theo</span>
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
