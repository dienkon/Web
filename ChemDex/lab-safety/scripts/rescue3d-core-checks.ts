import assert from 'node:assert/strict';
import {
  RESCUE_OBSTACLES,
  RESCUE_PPE_STATION,
  RESCUE_ROOM,
  RESCUE_TOOLS,
  resolveRescueCollision,
} from '../src/rescue3d/rescue3dTypes';
import { RESCUE_MISSIONS, evaluateWrongTool } from '../src/rescue3d/rescue3dMissions';
import { useRescue3DStore } from '../src/rescue3d/useRescue3DStore';

// 0. Validate Mode 1 authentic 20m x 15m laboratory dimensions & reachable stations
assert.equal(RESCUE_ROOM.halfW, 10, 'Expected Mode 1 halfW = 10m (20m wide)');
assert.equal(RESCUE_ROOM.halfD, 7.5, 'Expected Mode 1 halfD = 7.5m (15m deep)');

const [ppeX, ppeZ] = resolveRescueCollision(
  RESCUE_PPE_STATION.interactPos[0],
  RESCUE_PPE_STATION.interactPos[1]
);
assert.ok(
  Math.hypot(ppeX - RESCUE_PPE_STATION.interactPos[0], ppeZ - RESCUE_PPE_STATION.interactPos[1]) < 0.15,
  'PPE station interactPos must be unobstructed in Mode 1 room'
);

for (const tool of Object.values(RESCUE_TOOLS)) {
  const [tx, tz] = resolveRescueCollision(tool.interactPos[0], tool.interactPos[1]);
  assert.ok(
    Math.hypot(tx - tool.interactPos[0], tz - tool.interactPos[1]) < 0.2,
    `Tool station ${tool.id} interactPos must be unobstructed in Mode 1 room`
  );
}

// 1. Validate all 6 missions have valid spawn positions, unique IDs, and solvable hazards
assert.equal(RESCUE_MISSIONS.length, 6, 'Expected 6 3D rescue missions');
const seenIds = new Set<string>();
for (const mission of RESCUE_MISSIONS) {
  assert.ok(!seenIds.has(mission.id), `Duplicate mission id ${mission.id}`);
  seenIds.add(mission.id);
  assert.ok(mission.hazards.length >= 1, `Mission ${mission.id} must have >= 1 hazard`);
  const [sx, sz] = resolveRescueCollision(mission.spawnPos[0], mission.spawnPos[1]);
  assert.ok(
    Math.hypot(sx - mission.spawnPos[0], sz - mission.spawnPos[1]) < 0.05,
    `Mission ${mission.id} spawn position must not intersect obstacles`
  );
  for (const h of mission.hazards) {
    assert.ok(h.acceptedTools.length >= 1, `Hazard ${h.id} must accept at least one tool or direct action`);
    const [ix, iz] = resolveRescueCollision(h.interactPos[0], h.interactPos[1]);
    assert.ok(
      Math.hypot(ix - h.interactPos[0], iz - h.interactPos[1]) < 0.3,
      `Hazard ${h.id} interactPos must be reachable without clipping inside obstacles`
    );
  }
}

// 2. Validate AABB collision keeps player inside room and outside all lab benches
const [wx, wz] = resolveRescueCollision(-99, 99);
assert.ok(wx > -RESCUE_ROOM.halfW && wz < RESCUE_ROOM.halfD, 'Room bounds must clamp coordinates');
for (const obs of RESCUE_OBSTACLES) {
  const cx = (obs.minX + obs.maxX) / 2;
  const cz = (obs.minZ + obs.maxZ) / 2;
  const [rx, rz] = resolveRescueCollision(cx, cz);
  const inside = rx > obs.minX && rx < obs.maxX && rz > obs.minZ && rz < obs.maxZ;
  assert.equal(inside, false, `Player must be pushed out of obstacle ${obs.id}`);
}

// 3. Validate scientific wrong-tool consequences (Water on Ethanol & Sodium, CO2 on Sodium, Water on Acid)
const waterOnEthanol = evaluateWrongTool('ethanol_fire', 'water_bucket');
assert.equal(waterOnEthanol.flare, true);
assert.ok(waterOnEthanol.integrityPenalty >= 15);
assert.match(waterOnEthanol.detail, /Ethanol/i);

const waterOnNa = evaluateWrongTool('sodium_fire', 'water_bucket');
assert.equal(waterOnNa.flare, true);
assert.ok(waterOnNa.integrityPenalty >= 20);
assert.match(waterOnNa.equation ?? '', /2Na \+ 2H₂O/);

const co2OnNa = evaluateWrongTool('sodium_fire', 'co2');
assert.equal(co2OnNa.flare, true);
assert.match(co2OnNa.equation ?? '', /CO₂/);

const waterOnAcid = evaluateWrongTool('acid_spill', 'water_bucket');
assert.equal(waterOnAcid.flare, true);
assert.match(waterOnAcid.detail, /H₂SO₄/);

// 4. Validate end-to-end store gameplay loop: PPE bonus, wrong-tool penalty, and victory completion
const store = useRescue3DStore.getState();
store.selectMission(0, true); // Mission 1: Ethanol fire
assert.equal(useRescue3DStore.getState().phase, 'playing');

store.equipPPE();
assert.equal(useRescue3DStore.getState().hasPPE, true);
assert.equal(useRescue3DStore.getState().score, 120);

// Using wrong tool (water bucket) triggers flare + penalty + mistake record
store.pickTool('water_bucket');
store.interactWithHazard('h_ethanol_a');
let state = useRescue3DStore.getState();
assert.equal(state.mistakes.length, 1);
assert.ok(state.integrity < 100);
assert.equal(state.hazards[0].solved, false);
assert.equal(state.phase, 'playing');

// Picking Fire Blanket and extinguishing solves Mission 1 -> victory!
store.pickTool('blanket');
store.interactWithHazard('h_ethanol_a');
state = useRescue3DStore.getState();
assert.equal(state.hazards[0].solved, true);
assert.equal(state.phase, 'victory');
assert.ok(state.computeStars() >= 1);

// 5. Validate Mission 6 multi-hazard boss (4 distinct hazards: Cl2, Ethanol, H2SO4, Na)
store.selectMission(5, true);
assert.equal(useRescue3DStore.getState().hazards.length, 4);
store.interactWithHazard('h_boss_cl2'); // direct fume hood
assert.equal(useRescue3DStore.getState().fumeHoodClosed, true);
store.pickTool('co2');
store.interactWithHazard('h_boss_ethanol');
store.pickTool('spill_kit');
store.interactWithHazard('h_boss_acid');
store.pickTool('sand');
store.interactWithHazard('h_boss_sodium');
state = useRescue3DStore.getState();
assert.equal(state.phase, 'victory');
assert.equal(state.computeStars(), 3);

// 6. Validate timeout failure transition
store.selectMission(2, true);
useRescue3DStore.getState().tickSimulation(0.25);
assert.ok(useRescue3DStore.getState().timeRemaining < RESCUE_MISSIONS[2].timeLimitSec);
for (let i = 0; i < 600 && useRescue3DStore.getState().phase === 'playing'; i++) {
  useRescue3DStore.getState().tickSimulation(0.25);
}
assert.equal(useRescue3DStore.getState().phase, 'failed');

// Confirm all 6 tool definitions are registered
assert.equal(Object.keys(RESCUE_TOOLS).length, 6);

// 7. Validate First-Person default camera, progressive stream suppression, P.A.S.S. base-aim bonus & wrong-tool debounce
store.selectMission(0, true);
assert.equal(useRescue3DStore.getState().cameraMode, 'fps', 'Mode 2 must default to First-Person camera');

// Wrong-tool continuous stream debounce: holding spray for multiple 60fps ticks only penalizes once per cooldown
store.pickTool('water_bucket');
store.applyToolStream('h_ethanol_a', 0.05, true);
store.applyToolStream('h_ethanol_a', 0.05, true);
store.applyToolStream('h_ethanol_a', 0.05, true);
assert.equal(
  useRescue3DStore.getState().mistakes.length,
  1,
  'Continuous stream with wrong tool must debounce mistake penalties'
);

// Progressive stream comparison: upper-flame aim vs P.A.S.S. base-of-fire aim
store.selectMission(0, true);
store.pickTool('co2');
store.applyToolStream('h_ethanol_a', 0.3, false);
const upperAimProgress = useRescue3DStore.getState().hazards[0].progress;
assert.ok(upperAimProgress > 0 && upperAimProgress < 1, 'Progressive stream should advance hazard progress smoothly');

store.selectMission(0, true);
store.pickTool('co2');
store.applyToolStream('h_ethanol_a', 0.3, true);
const baseAimProgress = useRescue3DStore.getState().hazards[0].progress;
assert.ok(
  baseAimProgress > upperAimProgress * 1.4,
  'P.A.S.S. base-of-fire aim must extinguish significantly faster than upper-flame aim'
);

// Complete progressive suppression with P.A.S.S. base aim and verify +15 bonus
for (let i = 0; i < 20 && useRescue3DStore.getState().phase === 'playing'; i++) {
  store.applyToolStream('h_ethanol_a', 0.25, true);
}
state = useRescue3DStore.getState();
assert.equal(state.phase, 'victory');
assert.equal(state.hazards[0].solved, true);
assert.equal(state.hazards[0].progress, 1);
assert.equal(state.hazards[0].intensity, 0);
// Without PPE: 260 * 0.65 = 169 rounded + 15 P.A.S.S. bonus = 184 + timeBonus
assert.ok(state.score > 184, 'Expected P.A.S.S. +15 bonus + time bonus in final score');

export const report = {
  passed: true,
  cameraDefault: state.cameraMode,
  roomSize: `${RESCUE_ROOM.halfW * 2}x${RESCUE_ROOM.halfD * 2}m`,
  missions: RESCUE_MISSIONS.length,
  tools: Object.keys(RESCUE_TOOLS).length,
  obstacles: RESCUE_OBSTACLES.length,
};
console.log('RESCUE_3D_CORE_CHECKS_PASS', JSON.stringify(report));
