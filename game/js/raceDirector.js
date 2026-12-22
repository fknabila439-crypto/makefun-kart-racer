// raceDirector.js — runs one race from grid to podium.
// Owns the player kart's physics step (load, slope, drift, tip), crate and gyro
// pickups, dropped-crate hazards, lap timing, live standings and the finish.
// The rival crews step through rivalCrewAI; both sides obey the same cargo rules.

import { buildTrack, findSegment, PLAYER_LIVERY, RIVAL_CREWS } from './trackAtlas.js';
import {
  topSpeedFor, accelerationFor, brakePowerFor, slopePullFor, dropBoostFor,
  boostPadGain, steerRateFor, centrifugalFor, offroadDragFor,
} from './ballastPhysics.js';
import { tipRiskTarget, stepTipRisk, tipPenalty, stackLean } from './tipRiskModel.js';
import { createDriftState, stepDrift, makeDroppedCrate, crateHitsKart, applySurge, stepSurge } from './driftBoost.js';
import { createRival, stepRival, gridOrder } from './rivalCrewAI.js';

export function createRace(track, weightClass, seed = 7) {
  const built = buildTrack(track, seed);
  const rivals = gridOrder(RIVAL_CREWS).map((crew, i) => {
    // Grid slots 1-4 ahead of the player, 5-8 behind: lap one is traffic.
    const slot = i < 4 ? i : i + 1;
    const rival = createRival(crew, slot, weightClass);
    rival.z = -slot * 950 + 3800;
    rival.offset = slot % 2 === 0 ? -0.48 : 0.48;
    return rival;
  });
  const race = {
    track,
    weightClass,
    segments: built.segments,
    trackLength: built.length,
    playerLivery: PLAYER_LIVERY,
    player: {
      isPlayer: true, name: 'YOU', crew: PLAYER_LIVERY,
      z: 0, offset: 0, speed: 0, load: 0, tipRisk: 5, gyroTimer: 0,
      surgeTimer: 0, surgePower: 0, spinTimer: 0, lean: 0,
      visualSteer: 0, driftVisual: 0, braking: false, finished: false, finishTime: 0,
      drift: createDriftState(), dropCooldown: 0,
    },
    rivals,
    dropped: [],
    time: 0,
    countdown: 3.2,
    lap: 1,
    lapStart: 0,
    lastLap: 0,
    bestLap: 0,
    position: 5,
    standings: [],
    message: '',
    messageTimer: 0,
    skyOffset: 0,
    finished: false,
    stats: { grabbed: 0, drops: 0, tips: 0, gyros: 0, pads: 0, topKmh: 0, hits: 0 },
    events: [],
  };
  updateStandings(race);
  return race;
}

function say(race, text, seconds = 1.6) {
  race.message = text;
  race.messageTimer = seconds;
}

export function updateStandings(race) {
  const all = [race.player, ...race.rivals];
  race.standings = [...all].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.z - a.z;
  });
  race.position = race.standings.indexOf(race.player) + 1;
}

function resetPickups(race) {
  for (const seg of race.segments) {
    for (const crate of seg.crates) crate.taken = false;
  }
}

// Pickups for any kart crossing a segment: crates stack (up to class capacity),
// gyros calm the tower for eight seconds.
function collectPickups(race, kart, isPlayer, sound) {
  const seg = findSegment(race.segments, kart.z);
  for (const crate of seg.crates) {
    if (crate.taken || Math.abs(crate.offset - kart.offset) > 0.40) continue;
    if (crate.kind === 'crate') {
      if (kart.load >= race.weightClass.capacity) {
        if (isPlayer && race.messageTimer <= 0) say(race, 'FULL! DROP TO BOOST', 1.1);
        continue;
      }
      crate.taken = true;
      kart.load += 1;
      if (isPlayer) {
        race.stats.grabbed += 1;
        sound.pickup(kart.load);
        if (kart.load === race.weightClass.capacity) say(race, 'FULL TOWER! TOP SPEED!', 1.4);
        else if (kart.load % 4 === 0) say(race, `LOAD ${kart.load} — FASTER, TIPPIER`, 1.2);
      }
    } else {
      crate.taken = true;
      kart.gyroTimer = 8;
      if (isPlayer) {
        race.stats.gyros += 1;
        sound.gyro();
        say(race, 'GYRO ON — TOWER STEADY', 1.3);
      }
    }
  }
  if (isPlayer) {
    for (const pad of seg.pads) {
      if (Math.abs(pad.offset - kart.offset) < 0.42 && kart.speed > 3000 && !pad.cooling) {
        pad.cooling = 4;
        applySurge(kart, boostPadGain(kart.load), 0.9);
        race.stats.pads += 1;
        sound.pad();
        say(race, 'BOOST PAD!', 0.9);
      }
    }
    for (const s of race.segments) for (const pad of s.pads) if (pad.cooling > 0) pad.cooling -= 1 / 60;
  }
}

export function dropPlayerCrate(race, sound) {
  const p = race.player;
  if (p.load <= 0 || p.spinTimer > 0 || race.countdown > 0 || p.dropCooldown > 0) {
    if (p.load <= 0 && race.countdown <= 0) say(race, 'NO CARGO — GRAB CRATES!', 1.0);
    return false;
  }
  applySurge(p, dropBoostFor(p.load), 1.1);
  p.dropCooldown = 0.9;
  p.load -= 1;
  p.tipRisk = Math.max(4, p.tipRisk - 16);
  race.dropped.push(makeDroppedCrate('YOU', p.z - 620, p.offset, race.trackLength));
  race.stats.drops += 1;
  sound.drop();
  say(race, 'DROP = BOOST!', 0.9);
  return true;
}

function stepPlayer(race, input, steering, dt, sound) {
  const p = race.player;
  const seg = findSegment(race.segments, p.z);
  const slope = seg.p2.world.y - seg.p1.world.y;
  const top = topSpeedFor(p.load, race.weightClass);
  const speedRatio = p.speed / top;

  if (p.spinTimer > 0) {
    p.spinTimer -= dt;
    p.speed = Math.max(700, p.speed - 5600 * dt);
    p.z += p.speed * dt;
    p.driftVisual *= 0.9;
    return;
  }

  const surge = stepSurge(p, dt);
  if (p.dropCooldown > 0) p.dropCooldown -= dt;
  const driftWasReady = p.drift.charge >= 0.55;
  stepDrift(p.drift, {
    wantsDrift: input.drift, steering, speedRatio, load: p.load,
  }, dt);
  if (!driftWasReady && p.drift.charge >= 0.55) sound.driftReady();
  const driftSurge = p.drift.boostTimer > 0 ? p.drift.boostPower : 0;

  let target = top + Math.min(2600, surge + driftSurge);
  const onShortcut = seg.shortcut !== 0 && Math.sign(p.offset) === seg.shortcut && Math.abs(p.offset) > 0.95;
  const offroad = Math.abs(p.offset) > 1 && !onShortcut;
  if (offroad) target *= 0.42 * offroadDragFor(p.load, false) + 0.18;
  if (onShortcut && p.speed > 6000) target += 700; // the brave loaded line pays

  p.braking = input.down;
  if (input.up) {
    // A loaded kart can crawl up any climb at walking pace: dropping cargo is the
    // fast answer, never the only way to move again.
    const drive = accelerationFor(p.load, race.weightClass) + slopePullFor(p.load, slope);
    p.speed += (p.speed < 2200 ? Math.max(430, drive) : drive) * dt;
  } else if (input.down) {
    p.speed -= brakePowerFor(p.load) * dt;
  } else {
    p.speed -= 1500 * dt;
    p.speed += slopePullFor(p.load, slope) * dt * 0.6;
  }
  if (surge > 0 || driftSurge > 0) p.speed += (surge + driftSurge) * 0.55 * dt;
  p.speed = Math.max(0, Math.min(target + 700, p.speed));
  if (p.speed > target && surge === 0 && driftSurge === 0) {
    p.speed = Math.max(target, p.speed - 2600 * dt);
  }

  // Steering: drift widens the arc, load makes turn-in lazy, curves shove you out.
  const steerRate = steerRateFor(p.load, speedRatio) * (p.drift.active ? 1.5 : 1);
  p.offset += steering * steerRate * dt * (0.30 + speedRatio * 0.75);
  p.offset -= centrifugalFor(seg.curve, speedRatio, p.load) * dt * 1.35;
  p.offset = Math.max(-1.85, Math.min(1.85, p.offset));
  p.visualSteer += (steering - p.visualSteer) * Math.min(1, dt * 8);
  const driftTarget = p.drift.active ? steering : 0;
  p.driftVisual += (driftTarget - p.driftVisual) * Math.min(1, dt * 6);
  p.z += p.speed * dt;
  race.skyOffset += seg.curve * speedRatio * dt * 26;

  // Tip risk: the tower's verdict on this corner.
  const targetRisk = tipRiskTarget({
    load: p.load, weightClass: race.weightClass, curve: seg.curve,
    speedRatio: p.speed / 15000, drifting: p.drift.active, gyroTimer: p.gyroTimer,
  });
  p.tipRisk = stepTipRisk(p.tipRisk, targetRisk, dt);
  if (p.gyroTimer > 0) p.gyroTimer -= dt;
  p.lean = stackLean(p.tipRisk, steering || seg.curve * 0.12, p.load);
  sound.creak(p.tipRisk);
  if (p.tipRisk >= 100 && p.load >= 2) {
    const penalty = tipPenalty(p.load);
    p.load -= penalty.cratesLost;
    p.speed *= penalty.speedKeep;
    p.spinTimer = penalty.spinSeconds;
    p.tipRisk = 16;
    race.stats.tips += 1;
    sound.tip();
    say(race, 'TIPPED! CARGO SCATTERED', 1.8);
  }
  race.stats.topKmh = Math.max(race.stats.topKmh, Math.round(p.speed / 62));
}

function checkHazards(race, sound) {
  const racers = [race.player, ...race.rivals];
  for (const crate of race.dropped) {
    crate.life -= 1 / 60;
    for (const kart of racers) {
      if (kart.spinTimer > 0) continue;
      const ownerName = kart.isPlayer ? 'YOU' : kart.name;
      if (crate.owner === ownerName && crate.life > 13.2) continue;
      if (crateHitsKart(crate, kart.z, kart.offset, race.trackLength)) {
        crate.life = 0;
        kart.spinTimer = 0.95;
        kart.speed *= 0.38;
        if (kart.load > 0) kart.load -= 1;
        if (kart.isPlayer) {
          race.stats.hits += 1;
          sound.hit();
          say(race, 'CRATE ON THE LINE!', 1.4);
        }
        break;
      }
    }
  }
  race.dropped = race.dropped.filter((c) => c.life > 0);
}

export function stepRace(race, input, steering, dt, sound) {
  race.events = [];
  if (race.messageTimer > 0) race.messageTimer -= dt;
  if (race.countdown > 0) {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    if (Math.ceil(race.countdown) !== before) sound.count(race.countdown <= 0.15);
    // Rivals idle on the grid, engines blipping.
    for (const rival of race.rivals) rival.lean = Math.sin(race.countdown * 9 + rival.z) * 0.02;
    return;
  }
  race.time += dt;
  const p = race.player;

  if (input.dropQueued) {
    input.dropQueued = false;
    dropPlayerCrate(race, sound);
  }
  if (!p.finished) stepPlayer(race, input, steering, dt, sound);
  else {
    p.speed = Math.max(2600, p.speed - 1800 * dt);
    p.z += p.speed * dt;
  }
  collectPickups(race, p, true, sound);

  for (const rival of race.rivals) {
    const seg = findSegment(race.segments, rival.z);
    // Nearest crate row ahead, so greedy crews visibly dive for cargo.
    let crateAhead = null;
    for (let k = 2; k < 26 && !crateAhead; k++) {
      const ahead = race.segments[(seg.index + k) % race.segments.length];
      const crate = ahead.crates.find((c) => !c.taken && c.kind === 'crate');
      if (crate) crateAhead = crate;
    }
    stepRival(rival, {
      segment: seg, trackLength: race.trackLength, playerZ: p.z,
      raceTime: race.time, crateAhead,
    }, dt, race.events);
    collectPickups(race, rival, false, sound);
    if (!rival.finished && rival.z >= race.track.laps * race.trackLength) {
      rival.finished = true;
      rival.finishTime = race.time;
    }
  }
  for (const event of race.events) {
    if (event.type === 'rivalDrop') {
      race.dropped.push(makeDroppedCrate(event.rival.name, event.z, event.offset, race.trackLength));
      if (Math.abs(event.rival.z - p.z) < 7000) say(race, `${event.rival.name} DROPS — BOOSTING!`, 1.1);
    }
    if (event.type === 'rivalTip' && Math.abs(event.rival.z - p.z) < 9000) {
      say(race, `${event.rival.name} TIPPED THE TOWER!`, 1.4);
    }
  }
  checkHazards(race, sound);

  // Laps and finish.
  const lapNow = Math.floor(p.z / race.trackLength) + 1;
  if (lapNow > race.lap && !p.finished) {
    race.lastLap = race.time - race.lapStart;
    race.lapStart = race.time;
    if (race.bestLap === 0 || race.lastLap < race.bestLap) race.bestLap = race.lastLap;
    race.lap = lapNow;
    resetPickups(race);
    if (race.lap === race.track.laps) say(race, 'FINAL LAP!', 1.8);
    else if (race.lap <= race.track.laps) say(race, `LAP ${race.lap}/${race.track.laps}`, 1.4);
  }
  if (!p.finished && p.z >= race.track.laps * race.trackLength) {
    p.finished = true;
    p.finishTime = race.time;
    race.finished = true;
    updateStandings(race);
    sound.finish(race.position === 1);
  }
  updateStandings(race);
  sound.engine(Math.min(1, p.speed / 15000), p.load, !race.finished);
}

// Final classification with gaps, for the results podium.
export function resultsTable(race) {
  updateStandings(race);
  const winner = race.standings[0];
  return race.standings.map((kart, i) => ({
    place: i + 1,
    name: kart.isPlayer ? 'YOU' : kart.name,
    crew: kart.isPlayer ? 'Ballast Works' : kart.crew.crew,
    body: kart.isPlayer ? '#ff6d00' : kart.crew.body,
    load: kart.load,
    isPlayer: !!kart.isPlayer,
    time: kart.finished ? kart.finishTime : race.time + Math.max(0, (winner.z - kart.z)) / 9000,
    gap: i === 0 ? 0 : kart.finished ? Math.max(0, kart.finishTime - winner.finishTime) : Math.max(0, (winner.z - kart.z)) / 9000,
  }));
}
