// rivalCrewAI.js — the eight crews think in cargo, not just in speed.
// Each rival runs a simple economy: grab crates until their greed threshold, then shed
// them for boost on straights, brake (or tip) in hard curves, and swerve for the racing
// line. Rubber-banding is gentle and honest: a rival far behind drives a touch braver,
// a rival far ahead protects their tower instead of running away with the race.

import { topSpeedFor, accelerationFor, dropBoostFor } from './ballastPhysics.js';
import { tipRiskTarget, stepTipRisk, tipPenalty } from './tipRiskModel.js';

export function createRival(crew, gridSlot, weightClass) {
  return {
    crew,
    name: crew.name,
    isPlayer: false,
    z: -gridSlot * 900, // total race distance; negative is behind the start line
    offset: gridSlot % 2 === 0 ? -0.45 : 0.45,
    speed: 0,
    load: 0,
    weightClass,
    tipRisk: 6,
    gyroTimer: 0,
    surgeTimer: 0,
    surgePower: 0,
    spinTimer: 0,
    finished: false,
    finishTime: 0,
    lap: 1,
    dropCooldown: 2 + gridSlot,
    wander: Math.random() * Math.PI * 2,
    lean: 0,
    flame: 0,
    dropping: 0, // seconds of drop animation left, drives the cover-shot rival
  };
}

// One rival, one tick. `view` carries the segment under them and the player's distance
// so the crew can decide whether this is a moment to gamble.
export function stepRival(rival, view, dt, events) {
  const { segment, trackLength, playerZ, raceTime } = view;
  if (rival.finished) {
    rival.speed = Math.max(2400, rival.speed - 2600 * dt);
    rival.z += rival.speed * dt;
    return;
  }
  if (rival.spinTimer > 0) {
    rival.spinTimer -= dt;
    rival.speed = Math.max(900, rival.speed - 5200 * dt);
    rival.z += rival.speed * dt;
    rival.flame = 0;
    return;
  }
  const gap = rival.z - playerZ;
  const catchUp = gap < -26000 ? 1.045 : gap > 34000 ? 0.965 : 1;
  const curveLoad = Math.abs(segment.curve);
  const cornerCap = 1 - Math.min(0.34, curveLoad * 0.04 + rival.load * 0.01);
  let target = topSpeedFor(rival.load, rival.weightClass) * rival.crew.pace * 1.03 * catchUp * cornerCap;
  if (rival.surgeTimer > 0) {
    target += rival.surgePower;
    rival.surgeTimer -= dt;
    if (rival.surgeTimer <= 0) rival.surgePower = 0;
  }
  const accel = accelerationFor(rival.load, rival.weightClass) * 0.92;
  if (rival.speed < target) rival.speed = Math.min(target, rival.speed + accel * dt);
  else rival.speed = Math.max(target, rival.speed - 6200 * dt);
  rival.z += rival.speed * dt;

  // Steering: hold a line that wanders, lean into curves, dive for crate rows.
  rival.wander += dt * (0.5 + rival.crew.aggression * 0.4);
  let desired = Math.sin(rival.wander) * 0.55 - segment.curve * 0.055;
  const crateAhead = view.crateAhead;
  if (crateAhead && rival.load < rival.crew.greed + 3) desired = crateAhead.offset;
  rival.offset += (desired - rival.offset) * Math.min(1, dt * 1.7);
  rival.offset = Math.max(-1.25, Math.min(1.25, rival.offset));
  rival.lean = (desired - rival.offset) * 0.6 + segment.curve * 0.03;

  // Cargo economy: past their greed threshold, shed on straights for boost — sooner if
  // the player is right behind them and a dropped crate doubles as a roadblock.
  rival.dropCooldown -= dt;
  rival.dropping = Math.max(0, rival.dropping - dt);
  const threatened = gap > -5200 && gap < 2600;
  const wantsDrop = rival.load >= rival.crew.greed
    && curveLoad < 2.2
    && rival.dropCooldown <= 0
    && (threatened || Math.random() < rival.crew.aggression * dt * 0.55);
  if (wantsDrop && rival.load > 0) {
    rival.surgePower = dropBoostFor(rival.load);
    rival.surgeTimer = 1.05;
    rival.load -= 1;
    rival.dropping = 0.85;
    rival.dropCooldown = 3.5 + Math.random() * 4;
    events.push({ type: 'rivalDrop', rival, z: rival.z - 500, offset: rival.offset });
  }
  rival.flame += ((rival.surgeTimer > 0 ? 1 : 0) - rival.flame) * Math.min(1, dt * 8);

  // Their tower can go over too, and it costs them the same as it costs you.
  const speedRatio = rival.speed / 15000;
  const targetRisk = tipRiskTarget({
    load: rival.load, weightClass: rival.weightClass, curve: segment.curve,
    speedRatio, drifting: false, gyroTimer: rival.gyroTimer,
  });
  rival.tipRisk = stepTipRisk(rival.tipRisk, targetRisk, dt);
  if (rival.gyroTimer > 0) rival.gyroTimer -= dt;
  if (rival.tipRisk >= 100 && rival.load >= 3) {
    const penalty = tipPenalty(rival.load);
    rival.load -= penalty.cratesLost;
    rival.speed *= penalty.speedKeep;
    rival.spinTimer = penalty.spinSeconds;
    rival.tipRisk = 18;
    events.push({ type: 'rivalTip', rival, at: raceTime });
  }
  void trackLength;
}

// Grid order for the start: fastest crews at the back, so the first lap is a fight
// through traffic and the crate rows on lap one genuinely matter.
export function gridOrder(crews) {
  return [...crews].sort((a, b) => a.pace - b.pace);
}
