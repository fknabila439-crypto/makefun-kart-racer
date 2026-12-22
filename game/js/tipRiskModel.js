// tipRiskModel.js — how close the tower is to going over.
// Tip risk is a percentage the player watches like a rev counter. It climbs with load,
// speed, curve strength and drifting; it drains on straights and when a gyro stabiliser
// is spinning. Crossing 100% tips the kart: one clean spin, half the cargo scattered,
// then you drive on. The warning bands drive the HUD colour and the creak of the stack.

export const TIP_LIMIT = 100;

export function tipRiskTarget({ load, weightClass, curve, speedRatio, drifting, gyroTimer }) {
  const loadTerm = load * 6.4 * weightClass.tipFactor;
  const curveTerm = Math.abs(curve) * speedRatio * speedRatio * 9.5;
  const driftTerm = drifting ? 13 + load * 1.6 : 0;
  const speedTerm = Math.max(0, speedRatio - 0.72) * 34;
  let target = 4 + loadTerm + curveTerm + driftTerm + speedTerm;
  if (gyroTimer > 0) target *= 0.42;
  return Math.min(118, target);
}

// Risk chases its target: it spikes fast when you throw a loaded kart into a corner
// and settles slowly, so a brave line has to be paid for over the next straight.
export function stepTipRisk(current, target, dt) {
  const rate = target > current ? 2.6 : 1.15;
  return current + (target - current) * Math.min(1, rate * dt);
}

export function tipBand(risk) {
  if (risk >= 92) return 'CRITICAL';
  if (risk >= 72) return 'DANGER';
  if (risk >= 48) return 'LOADED';
  if (risk >= 24) return 'STEADY';
  return 'LIGHT';
}

export function tipColor(risk) {
  if (risk >= 92) return '#ff1744';
  if (risk >= 72) return '#ff6d00';
  if (risk >= 48) return '#ffb300';
  if (risk >= 24) return '#26a69a';
  return '#69f0ae';
}

// The stack leans before it falls: lean angle for the sprite and the HUD tower icon.
export function stackLean(risk, steer, load) {
  const sway = Math.min(1, risk / 100) * 0.34;
  return steer * (0.10 + load * 0.016) + Math.sign(steer || 1) * sway * Math.abs(steer);
}

// What a tip costs: half the cargo (rounded up) scatters, speed is cut, brief spin.
export function tipPenalty(load) {
  return {
    cratesLost: Math.ceil(load / 2),
    speedKeep: 0.32,
    spinSeconds: 1.15,
  };
}
