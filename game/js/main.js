// main.js — BALLAST boot, screens and the frame loop.
// Screens: atlas (pick one of 6 tracks x 4 weight classes, meet the 8 rival crews),
// grid countdown, the race itself, and the results podium. Staged screenshots are
// deterministic: ?shot=cover|grid|atlas|results&seed=N freezes a composed moment of
// the real game — same renderer, same HUD, no editing.

import { TRACKS, WEIGHT_CLASSES, RIVAL_CREWS, trackOutline } from './trackAtlas.js';
import { createRace, stepRace, updateStandings, resultsTable } from './raceDirector.js';
import { renderRace, VIEW_W, VIEW_H } from './roadRenderer.js';
import { drawRaceHud, drawCountdown, panel, label, formatTime } from './hudPanels.js';
import { drawKart, drawCrate } from './kartSprites.js';
import { createInput, steeringOf, CONTROL_LINES } from './inputControls.js';
import { createSound } from './soundEngine.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const sound = createSound();
let screen = 'atlas';
let trackIndex = 0;
let classIndex = 1;
let race = null;
let paused = false;
let buttons = [];
let elapsed = 0;

function announce(text) {
  if (status) status.textContent = text;
}

function startRace() {
  race = createRace(TRACKS[trackIndex], WEIGHT_CLASSES[classIndex], seed);
  screen = 'race';
  paused = false;
  announce(`Race start: ${TRACKS[trackIndex].name}, ${WEIGHT_CLASSES[classIndex].name} class. Grab crates, drop to boost, do not tip.`);
}

const input = createInput(canvas, (key, pointer) => {
  sound.unlock();
  if (shot) return;
  if (key === 'm') { announce(sound.toggleMute() ? 'Sound off' : 'Sound on'); return; }
  if (screen === 'atlas') {
    if (key === 'arrowleft' || key === 'a') trackIndex = (trackIndex + TRACKS.length - 1) % TRACKS.length;
    if (key === 'arrowright' || key === 'd') trackIndex = (trackIndex + 1) % TRACKS.length;
    if (key === 'arrowup' || key === 'w') classIndex = (classIndex + WEIGHT_CLASSES.length - 1) % WEIGHT_CLASSES.length;
    if (key === 'arrowdown' || key === 's') classIndex = (classIndex + 1) % WEIGHT_CLASSES.length;
    if (key === 'enter' || key === ' ') startRace();
    if (key === 'pointer' && pointer) clickButtons(pointer);
    return;
  }
  if (screen === 'race') {
    if (key === 'p') paused = !paused;
    if (key === 'r') startRace();
    if (key === 'escape') screen = 'atlas';
    if (key === 'pointer' && race && race.countdown <= 0) input.dropQueued = true;
    return;
  }
  if (screen === 'results') {
    if (key === 'enter' || key === 'r') startRace();
    if (key === 'escape') screen = 'atlas';
    if (key === 'pointer' && pointer) clickButtons(pointer);
  }
});

function clickButtons(pointer) {
  for (const b of buttons) {
    if (pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y && pointer.y <= b.y + b.h) {
      sound.click();
      b.action();
      return;
    }
  }
}

// ---------- Atlas / title screen ----------
function drawAtlas(time) {
  buttons = [];
  // Backdrop: a staged race moment behind the panels, hero kart parked large right.
  if (!race) race = stageCoverRace();
  renderRace(ctx, race, time, false);
  ctx.fillStyle = 'rgba(10,20,38,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  label(ctx, 'BALLAST', 44, 92, 84, '#fff8e1');
  label(ctx, 'every crate you grab makes you faster — and tippier', 48, 130, 27, '#ffd54f');
  label(ctx, 'DROP CARGO TO BOOST · 6 TRACKS × 4 WEIGHT CLASSES × 8 RIVAL CREWS = 192 RACES', 48, 164, 21, '#80deea');
  drawKart(ctx, 1085, 330, 214, { body: '#ff6d00', suit: '#123a5c' }, {
    load: 6, lean: 0.11, flame: 0.85, drift: 0.7, time, hero: true, number: '1',
  });
  label(ctx, 'TIP RISK 82%', 1085, 352, 30, '#ff6d00', 'center');
  label(ctx, 'DROP = BOOST', 1085, 386, 26, '#fff8e1', 'center');

  // Six track cards with traced outlines.
  TRACKS.forEach((track, i) => {
    const x = 44 + (i % 3) * 272;
    const y = 188 + Math.floor(i / 3) * 168;
    const selected = i === trackIndex;
    panel(ctx, x, y, 256, 154, selected ? 'rgba(255,109,0,0.92)' : 'rgba(13,27,46,0.88)');
    label(ctx, track.name, x + 16, y + 36, 25, '#fff8e1');
    label(ctx, track.place, x + 16, y + 60, 16, selected ? '#ffe0b2' : '#b0bec5');
    const outline = trackOutline(track);
    ctx.strokeStyle = selected ? '#fff8e1' : track.accent;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    outline.forEach((p, k) => {
      const ox = x + 20 + p.x * 104;
      const oy = y + 68 + p.y * 52;
      if (k === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
    });
    ctx.stroke();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(x + 20 + outline[0].x * 104, y + 68 + outline[0].y * 52, 6, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, `${track.laps} LAPS`, x + 240, y + 86, 21, '#ffd54f', 'right');
    label(ctx, track.tag, x + 16, y + 142, 14.5, selected ? '#fff3e0' : '#90a4ae');
    buttons.push({ x, y, w: 256, h: 154, action: () => { trackIndex = i; } });
  });

  // Four weight classes.
  WEIGHT_CLASSES.forEach((wc, i) => {
    const x = 44 + i * 208;
    const y = 532;
    const selected = i === classIndex;
    panel(ctx, x, y, 194, 92, selected ? 'rgba(0,105,92,0.95)' : 'rgba(13,27,46,0.88)');
    label(ctx, wc.name, x + 14, y + 32, 20, '#fff8e1');
    label(ctx, `holds ${wc.capacity} crates`, x + 14, y + 58, 17, '#ffd54f');
    for (let k = 0; k < Math.min(7, wc.capacity); k++) {
      drawCrate(ctx, x + 24 + k * 24, y + 86, 20, 15);
    }
    buttons.push({ x, y, w: 194, h: 92, action: () => { classIndex = i; } });
  });
  label(ctx, WEIGHT_CLASSES[classIndex].blurb, 44, 656, 21, '#b0bec5');

  // The eight rival crews, named, so the field is part of the choice.
  panel(ctx, 892, 420, 344, 204, 'rgba(13,27,46,0.88)');
  label(ctx, '8 RIVAL CREWS', 912, 450, 21, '#ffab91');
  RIVAL_CREWS.forEach((crew, i) => {
    const y = 480 + i * 18;
    ctx.fillStyle = crew.body;
    ctx.beginPath(); ctx.roundRect(912, y - 13, 22, 15, 4); ctx.fill();
    label(ctx, crew.name, 944, y, 16, '#fff8e1');
    label(ctx, crew.crew, 1216, y, 14, '#90a4ae', 'right');
  });

  // Start button + controls.
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath(); ctx.roundRect(892, 640, 344, 58, 14); ctx.fill();
  ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = 3; ctx.stroke();
  label(ctx, '▶ START RACE (ENTER)', 1064, 678, 28, '#fff8e1', 'center');
  buttons.push({ x: 892, y: 640, w: 344, h: 58, action: startRace });
  label(ctx, '←→ track · ↑↓ class', 44, 692, 19, '#78909c');
  label(ctx, CONTROL_LINES[2], 330, 692, 19, '#ffd54f');
}

// ---------- Results podium ----------
function drawResults(time) {
  buttons = [];
  renderRace(ctx, race, time, false);
  ctx.fillStyle = 'rgba(10,20,38,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const table = resultsTable(race);
  const you = table.find((r) => r.isPlayer);
  label(ctx, you.place === 1 ? '🏆 YOU WIN THE HAUL!' : `FINISH — ${['', '1st', '2nd', '3rd'][you.place] || `${you.place}th`} OF 9`, 640, 84, 56, '#ffd54f', 'center');
  label(ctx, `${race.track.name} · ${race.weightClass.name} · your time ${formatTime(you.time)} · best lap ${formatTime(race.bestLap)}`, 640, 122, 24, '#b0bec5', 'center');

  // Podium: top three karts on blocks, towers still stacked.
  const podiumOrder = [table[1], table[0], table[2]].filter(Boolean);
  const heights = [120, 168, 92];
  podiumOrder.forEach((row, i) => {
    const x = 330 + i * 310;
    const blockTop = 470 - heights[i];
    ctx.fillStyle = i === 1 ? '#ffb300' : '#546e7a';
    ctx.beginPath(); ctx.roundRect(x - 120, blockTop, 240, heights[i], 10); ctx.fill();
    label(ctx, String(row.place), x, blockTop + 58, 52, '#10233b', 'center');
    drawKart(ctx, x, blockTop - 6, 168, { body: row.body, suit: '#263238' }, {
      load: Math.min(4, row.load), lean: 0.05, flame: i === 1 ? 0.5 : 0, time,
      hero: row.isPlayer, number: String(row.place),
    });
    label(ctx, row.name, x, blockTop + 88, 24, '#fff8e1', 'center');
    label(ctx, row.crew, x, blockTop + 110, 17, '#cfd8dc', 'center');
  });

  // Full classification + your cargo ledger.
  panel(ctx, 120, 492, 640, 196, 'rgba(13,27,46,0.9)');
  label(ctx, 'CLASSIFICATION', 144, 524, 20, '#ffab91');
  table.forEach((row, i) => {
    const col = i < 5 ? 0 : 1;
    const x = 144 + col * 330;
    const y = 552 + (i % 5) * 28;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,109,0,0.85)';
      ctx.beginPath(); ctx.roundRect(x - 8, y - 20, 308, 26, 6); ctx.fill();
    }
    label(ctx, `${row.place}. ${row.name}`, x, y, 20, '#fff8e1');
    label(ctx, i === 0 ? formatTime(row.time) : `+${row.gap.toFixed(1)}s`, x + 292, y, 19, '#80deea', 'right');
  });
  panel(ctx, 792, 492, 368, 196, 'rgba(13,27,46,0.9)');
  label(ctx, 'YOUR CARGO LEDGER', 816, 524, 20, '#ffab91');
  const s = race.stats;
  const lines = [
    `crates grabbed   ${s.grabbed}`,
    `drops = boosts   ${s.drops}`,
    `towers tipped    ${s.tips}`,
    `gyros used       ${s.gyros}    pads ${s.pads}`,
    `top speed        ${s.topKmh} km/h`,
  ];
  lines.forEach((line, i) => label(ctx, line, 816, 556 + i * 28, 21, '#fff8e1'));

  ctx.fillStyle = '#ff6d00';
  ctx.beginPath(); ctx.roundRect(440, 668, 400, 44, 12); ctx.fill();
  label(ctx, 'RACE AGAIN (ENTER) · ESC ATLAS', 640, 698, 23, '#fff8e1', 'center');
  buttons.push({ x: 440, y: 668, w: 400, h: 44, action: startRace });
}

// ---------- Deterministic staged moments for screenshots ----------
function stageCoverRace() {
  const r = createRace(TRACKS[0], WEIGHT_CLASSES[1], seed);
  r.countdown = 0;
  r.time = 24.6;
  r.lap = 2;
  r.bestLap = 14.8;
  // Player mid-drift through a right-hander on lap 2, tower tall, risk at 82%.
  const targetSeg = r.segments.findIndex((s, i) => i > 240 && s.curve > 2.1 && s.curve < 3.2);
  const baseZ = (targetSeg > 0 ? targetSeg : 320) * 200 + r.trackLength; // lap 2
  r.player.z = baseZ;
  r.player.offset = -0.18;
  r.player.speed = 12600;
  r.player.load = 7;
  r.player.tipRisk = 82;
  r.player.lean = 0.13;
  r.player.visualSteer = 1;
  r.player.driftVisual = 1;
  r.player.drift.active = true;
  r.player.drift.charge = 1.05;
  r.player.drift.flame = 0.55;
  r.player.surgeTimer = 0.6;
  // Field spread around the player: leader ahead-right dropping cargo with flame,
  // two more ahead, the rest chasing. Player sits 2nd of 9.
  const gaps = [4300, -2400, -4300, -6800, -9600, -12800, -16400, -20500];
  const offsets = [-0.88, -0.5, 0.55, -0.35, 0.3, -0.6, 0.15, -0.2];
  const loads = [5, 6, 4, 8, 3, 7, 2, 5];
  r.rivals.forEach((rival, i) => {
    rival.z = baseZ + gaps[i];
    rival.offset = offsets[i];
    rival.load = loads[i];
    rival.speed = 12600 - i * 260;
    rival.lean = 0.14;
    rival.tipRisk = 40 + i * 5;
  });
  const leader = r.rivals[0];
  leader.dropping = 0.55;
  leader.flame = 1;
  leader.surgeTimer = 0.8;
  // A crate row and a dropped hazard on the line ahead.
  const aheadSeg = r.segments[(targetSeg + 14) % r.segments.length];
  aheadSeg.crates = [
    { offset: -0.72, taken: false, kind: 'crate' },
    { offset: -0.28, taken: false, kind: 'crate' },
    { offset: 0.62, taken: false, kind: 'crate' },
  ];
  const gyroSeg = r.segments[(targetSeg + 22) % r.segments.length];
  gyroSeg.crates.push({ offset: -0.2, taken: false, kind: 'gyro' });
  r.dropped.push({ owner: leader.name, z: (baseZ + 2600) % r.trackLength, offset: -0.62, life: 12, spin: 0.7 });
  r.message = 'DROP = BOOST?';
  r.messageTimer = 2;
  updateStandings(r);
  return r;
}

function stageGridRace() {
  const r = createRace(TRACKS[2], WEIGHT_CLASSES[1], seed);
  r.countdown = 2.4;
  r.player.z = -2600;
  r.player.offset = 0;
  r.player.load = 0;
  r.rivals.forEach((rival, i) => {
    const slot = i < 4 ? i : i + 1;
    rival.z = -slot * 950 + 1200;
    rival.offset = slot % 2 === 0 ? -0.48 : 0.48;
    rival.load = 0;
  });
  updateStandings(r);
  return r;
}

function stageResultsRace() {
  const r = stageCoverRace();
  r.track = TRACKS[0];
  r.time = 46.8;
  r.bestLap = 14.9;
  r.lap = 3;
  r.finished = true;
  r.player.finished = true;
  r.player.finishTime = 46.8;
  r.player.load = 6;
  r.player.z = r.trackLength * 3 + 4000;
  r.rivals.forEach((rival, i) => {
    rival.z = r.player.z - (i + 1) * 5200;
    rival.finished = true;
    rival.finishTime = 46.8 + (i + 1) * 1.7;
    rival.load = [4, 7, 3, 8, 2, 5, 6, 1][i];
  });
  r.stats = { grabbed: 19, drops: 8, tips: 1, gyros: 2, pads: 3, topKmh: 238, hits: 1 };
  updateStandings(r);
  return r;
}

function setupShot() {
  if (shot === 'cover') { race = stageCoverRace(); screen = 'race'; }
  else if (shot === 'grid') { race = stageGridRace(); screen = 'race'; }
  else if (shot === 'results') { race = stageResultsRace(); screen = 'results'; }
  else if (shot === 'atlas') { race = stageCoverRace(); screen = 'atlas'; }
}

// ---------- Frame loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (shot) {
    // Frozen staged moment: render the composed state, advance only shimmer time.
    if (screen === 'atlas') drawAtlas(elapsed);
    else if (screen === 'results') drawResults(elapsed);
    else {
      renderRace(ctx, race, elapsed, true);
      drawRaceHud(ctx, race, elapsed);
      if (race.countdown > 0) drawCountdown(ctx, race);
    }
    requestAnimationFrame(frame);
    return;
  }
  if (screen === 'atlas') {
    drawAtlas(elapsed);
  } else if (screen === 'race' && race) {
    if (!paused) stepRace(race, input, steeringOf(input), dt, sound);
    renderRace(ctx, race, elapsed, true);
    drawRaceHud(ctx, race, elapsed);
    if (race.countdown > 0) drawCountdown(ctx, race);
    if (paused) {
      ctx.fillStyle = 'rgba(10,20,38,0.55)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      label(ctx, 'PAUSED — P to resume', 640, 380, 48, '#fff8e1', 'center');
    }
    if (race.finished && race.time > race.player.finishTime + 2.2) {
      screen = 'results';
      announce('Race finished. Results podium shown.');
    }
  } else if (screen === 'results' && race) {
    drawResults(elapsed);
  }
  requestAnimationFrame(frame);
}

setupShot();
if (!shot) announce('BALLAST. Pick a track and weight class, then press Enter to race. Grab crates to go faster and tippier; drop cargo to boost.');
requestAnimationFrame(frame);
