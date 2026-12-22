// ballastPhysics.js — the one mechanic BALLAST is built on.
// Every crate you grab stacks on your kart. Load raises your top speed and your downhill
// pull, but it strangles acceleration and feeds the tip-risk model in every corner.
// Dropping a crate behind you converts that stored weight into an instant boost — and
// leaves a hazard sitting on the racing line for whoever is chasing you.

export const BASE_TOP_SPEED = 10700; // world units per second, unloaded standard kart
export const MAX_SPEED_CAP = 16900;

// How much one crate is worth. Diminishing returns keep the last crates a pure gamble:
// they add almost no speed, but the tip model charges full price for them.
export function crateSpeedGain(loadIndex) {
  return 540 / (1 + loadIndex * 0.16);
}

export function topSpeedFor(load, weightClass) {
  let speed = BASE_TOP_SPEED * (0.94 + weightClass.mass * 0.06);
  for (let i = 0; i < load; i++) speed += crateSpeedGain(i);
  return Math.min(MAX_SPEED_CAP, speed);
}

// Acceleration falls off hard with load: a tower of crates is fast once rolling and
// helpless out of a slow corner, which is exactly when rivals drop cargo and boost past.
export function accelerationFor(load, weightClass) {
  const base = 3050 * weightClass.accel;
  return base / (1 + load * 0.34 + Math.max(0, weightClass.mass - 1) * 0.5);
}

export function brakePowerFor(load) {
  return 9000 / (1 + load * 0.12);
}

// Gravity's opinion of your cargo: loaded karts gain on descents and pay on climbs.
export function slopePullFor(load, slope) {
  // slope is dy per segment; negative is downhill.
  return -slope * (2.2 + load * 1.15);
}

// The boost a dropped crate buys. Heavier stacks drop harder, so shedding from a tall
// tower is the biggest single surge in the game.
export function dropBoostFor(loadBeforeDrop) {
  return 1500 + loadBeforeDrop * 260;
}

export function boostPadGain(load) {
  return 1900 + load * 90;
}

// Steering authority: load makes the kart lazy to turn in, then eager to keep rotating.
export function steerRateFor(load, speedRatio) {
  const lazy = 1 / (1 + load * 0.055);
  return (0.92 + speedRatio * 0.62) * lazy;
}

// Centrifugal push in a curve grows with speed and with the tower swaying above you.
export function centrifugalFor(curve, speedRatio, load) {
  return curve * speedRatio * speedRatio * (0.042 + load * 0.0075);
}

// Off-road drag. A loaded kart ploughs through gravel better than a featherweight,
// and a golden shortcut apron never drags at all — the loaded line is the brave line.
export function offroadDragFor(load, onShortcut) {
  if (onShortcut) return 0;
  return Math.max(0.35, 1 - load * 0.07);
}

export function formatKmh(speed) {
  return Math.round(speed / 62);
}

// The three numbers printed huge on the HUD, derived in one place so the panel the
// player reads is always the physics the kart obeys.
export function loadoutReadout(load, weightClass, tipRisk) {
  return {
    load,
    capacity: weightClass.capacity,
    topKmh: formatKmh(topSpeedFor(load, weightClass)),
    tipRisk: Math.round(tipRisk),
    accelPct: Math.round((accelerationFor(load, weightClass) / 3050) * 100),
  };
}
