// driftBoost.js — drifting, boost flames and the dropped-crate economy.
// Hold drift through a corner to charge a mini-turbo, but every second sideways feeds
// the tip model. Dropping cargo is the bigger button: instant surge, one less crate of
// top speed, one wooden problem left behind for the kart on your tail.

export const DRIFT_CHARGE_TIME = 0.9;

export function createDriftState() {
  return { active: false, charge: 0, boostTimer: 0, boostPower: 0, flame: 0 };
}

export function stepDrift(state, { wantsDrift, steering, speedRatio, load }, dt) {
  const canDrift = wantsDrift && steering !== 0 && speedRatio > 0.34;
  if (canDrift) {
    state.active = true;
    // A heavy tower charges the turbo faster — momentum is a resource here.
    state.charge = Math.min(1.6, state.charge + dt * (1 + load * 0.07) / DRIFT_CHARGE_TIME);
  } else if (state.active) {
    state.active = false;
    if (state.charge >= 0.55) {
      state.boostTimer = 0.55 + state.charge * 0.55;
      state.boostPower = 1200 + state.charge * 1500;
    }
    state.charge = 0;
  }
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  const targetFlame = state.boostTimer > 0 ? 1 : state.active ? 0.35 : 0;
  state.flame += (targetFlame - state.flame) * Math.min(1, dt * 9);
  return state;
}

export function driftTier(charge) {
  if (charge >= 1.25) return 'BALLAST TURBO';
  if (charge >= 0.85) return 'TURBO READY';
  if (charge >= 0.55) return 'BOOST READY';
  if (charge > 0.05) return 'CHARGING';
  return '';
}

// A dropped crate: where it lands, how long it threatens the line, who it can hurt.
export function makeDroppedCrate(owner, z, offset, trackLength) {
  return {
    owner,
    z: ((z % trackLength) + trackLength) % trackLength,
    offset,
    life: 14,
    spin: Math.random() * Math.PI,
  };
}

export function crateHitsKart(crate, kartZ, kartOffset, trackLength) {
  let dz = Math.abs(crate.z - (kartZ % trackLength));
  dz = Math.min(dz, trackLength - dz);
  return dz < 260 && Math.abs(crate.offset - kartOffset) < 0.34;
}

// Boost pads and drop boosts share one surge channel so flames always tell the truth.
export function applySurge(kart, power, seconds) {
  kart.surgeTimer = Math.max(kart.surgeTimer || 0, seconds);
  kart.surgePower = Math.max(kart.surgePower || 0, power);
}

export function stepSurge(kart, dt) {
  if (kart.surgeTimer > 0) {
    kart.surgeTimer = Math.max(0, kart.surgeTimer - dt);
    if (kart.surgeTimer === 0) kart.surgePower = 0;
  }
  return kart.surgeTimer > 0 ? kart.surgePower : 0;
}
