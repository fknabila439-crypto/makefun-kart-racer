// hudPanels.js — the decision panel is the game.
// Top-left: where you are (position, lap, time). Top-right: what your cargo is doing
// to you (LOAD, TOP SPEED, TIP RISK in type big enough to read in a thumbnail).
// Bottom: the instrument strip — speed, crate pips, drift charge, and the one
// instruction that matters: DROP = BOOST.

import { loadoutReadout, formatKmh } from './ballastPhysics.js';
import { tipBand, tipColor } from './tipRiskModel.js';
import { driftTier } from './driftBoost.js';

export function panel(ctx, x, y, w, h, fill = 'rgba(13,27,46,0.88)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,248,225,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function label(ctx, text, x, y, size, color = '#fff8e1', align = 'left', weight = 900) {
  ctx.save();
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'][n - 1] || `${n}th`;
}

export function drawRaceHud(ctx, race, time) {
  const { player } = race;
  const readout = loadoutReadout(player.load, race.weightClass, player.tipRisk);

  // --- Top-left: position / lap / time ---
  panel(ctx, 18, 16, 300, 128);
  label(ctx, race.track.name, 38, 42, 19, '#ffab91');
  label(ctx, `POS ${ordinal(race.position)}`, 38, 94, 52, '#ffd54f');
  label(ctx, `/ 9`, 252, 94, 24, '#b0bec5');
  label(ctx, `LAP ${Math.min(race.lap, race.track.laps)}/${race.track.laps}`, 38, 130, 29);
  label(ctx, formatTime(race.time), 182, 130, 29, '#80deea');

  // --- Top-right: the cargo decision panel ---
  const px = 1280 - 18 - 404;
  panel(ctx, px, 16, 404, 196);
  label(ctx, 'CARGO DECISION', px + 20, 44, 19, '#ffab91');
  label(ctx, `LOAD ${readout.load}/${readout.capacity}`, px + 20, 92, 38, '#fff8e1');
  label(ctx, `TOP ${readout.topKmh} km/h`, px + 384, 92, 24, '#69f0ae', 'right');
  // Crate pips.
  for (let i = 0; i < readout.capacity; i++) {
    const cx = px + 22 + i * 25;
    ctx.fillStyle = i < readout.load ? '#ffb300' : 'rgba(255,248,225,0.18)';
    ctx.strokeStyle = 'rgba(13,27,46,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx, 104, 20, 17, 3); ctx.fill(); ctx.stroke();
    if (i < readout.load) {
      ctx.strokeStyle = '#7a4f26';
      ctx.beginPath();
      ctx.moveTo(cx, 104); ctx.lineTo(cx + 20, 121);
      ctx.moveTo(cx + 20, 104); ctx.lineTo(cx, 121);
      ctx.stroke();
    }
  }
  label(ctx, `ACCEL ${readout.accelPct}%`, px + 384, 121, 24, '#b0bec5', 'right');
  // TIP RISK, huge, with its bar.
  const risk = Math.min(100, readout.tipRisk);
  const danger = risk >= 72 && Math.sin(time * 10) > 0;
  label(ctx, `TIP RISK ${risk}%`, px + 20, 168, 44, danger ? '#ff1744' : tipColor(risk));
  ctx.fillStyle = 'rgba(255,248,225,0.16)';
  ctx.beginPath(); ctx.roundRect(px + 20, 180, 196, 14, 5); ctx.fill();
  ctx.fillStyle = tipColor(risk);
  ctx.beginPath(); ctx.roundRect(px + 20, 180, Math.max(6, 196 * risk / 100), 14, 5); ctx.fill();
  label(ctx, tipBand(risk), px + 384, 190, 25, tipColor(risk), 'right');
  if (player.gyroTimer > 0) label(ctx, `GYRO ${player.gyroTimer.toFixed(0)}s`, px + 384, 44, 19, '#26c6da', 'right');

  // --- Left tower: live standings ---
  panel(ctx, 18, 158, 196, 9 * 27 + 40, 'rgba(13,27,46,0.72)');
  label(ctx, 'STANDINGS', 34, 186, 17, '#ffab91');
  race.standings.forEach((kart, i) => {
    const y = 214 + i * 27;
    const isYou = kart.isPlayer;
    if (isYou) {
      ctx.fillStyle = 'rgba(255,109,0,0.85)';
      ctx.beginPath(); ctx.roundRect(26, y - 19, 180, 25, 6); ctx.fill();
    }
    label(ctx, `${i + 1}`, 38, y, 19, isYou ? '#fff8e1' : '#ffd54f');
    label(ctx, isYou ? 'YOU' : kart.name.split(' ')[0], 62, y, 19, '#fff8e1');
    label(ctx, `×${kart.load}`, 196, y, 18, '#ffb300', 'right');
  });

  // --- Bottom instrument strip ---
  panel(ctx, 18, 720 - 92, 1244, 76, 'rgba(13,27,46,0.82)');
  label(ctx, `${formatKmh(player.speed)}`, 44, 720 - 26, 50, '#fff8e1');
  label(ctx, 'km/h', 158, 720 - 26, 24, '#b0bec5');
  // Speed bar against the loaded top speed: the bar grows as you stack crates.
  ctx.fillStyle = 'rgba(255,248,225,0.16)';
  ctx.beginPath(); ctx.roundRect(44, 720 - 86, 300, 11, 6); ctx.fill();
  ctx.fillStyle = player.surgeTimer > 0 ? '#ff6d00' : '#26a69a';
  const speedFrac = Math.min(1, player.speed / (readout.topKmh * 62));
  ctx.beginPath(); ctx.roundRect(44, 720 - 86, Math.max(8, 300 * speedFrac), 11, 6); ctx.fill();

  const dropReady = player.load > 0;
  const pulse = dropReady && risk >= 60 && Math.sin(time * 8) > 0;
  ctx.fillStyle = pulse ? '#ff1744' : dropReady ? '#ff6d00' : 'rgba(255,248,225,0.14)';
  ctx.beginPath(); ctx.roundRect(392, 720 - 84, 300, 58, 12); ctx.fill();
  label(ctx, 'DROP = BOOST', 542, 720 - 36, 36, dropReady ? '#fff8e1' : '#90a4ae', 'center');
  label(ctx, 'SPACE', 542, 720 - 66, 15, dropReady ? '#ffe0b2' : '#78909c', 'center');

  // Drift charge.
  label(ctx, 'DRIFT', 728, 720 - 66, 18, '#ffab91');
  ctx.fillStyle = 'rgba(255,248,225,0.16)';
  ctx.beginPath(); ctx.roundRect(728, 720 - 58, 190, 15, 6); ctx.fill();
  ctx.fillStyle = player.drift.charge >= 0.85 ? '#00e5ff' : '#ffb300';
  ctx.beginPath();
  ctx.roundRect(728, 720 - 58, Math.max(4, 190 * Math.min(1, player.drift.charge / 1.25)), 15, 6);
  ctx.fill();
  const tier = driftTier(player.drift.charge);
  if (tier) label(ctx, tier, 728, 720 - 28, 20, '#80deea');
  else label(ctx, 'SHIFT + steer', 728, 720 - 28, 18, '#90a4ae');

  label(ctx, race.weightClass.name, 1240, 720 - 58, 24, '#ffd54f', 'right');
  label(ctx, `best ${formatTime(race.bestLap)}`, 1240, 720 - 28, 20, '#b0bec5', 'right');

  // Centre message + tip warning vignette.
  if (race.message && race.messageTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, race.messageTimer);
    panel(ctx, 440, 196, 400, 64, 'rgba(13,27,46,0.85)');
    label(ctx, race.message, 640, 240, 34, '#ffd54f', 'center');
    ctx.restore();
  }
  if (risk >= 80) {
    const grad = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
    grad.addColorStop(0, 'rgba(255,23,68,0)');
    grad.addColorStop(1, `rgba(255,23,68,${0.16 + 0.1 * Math.sin(time * 9)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
    label(ctx, '⚠ TOWER GOING OVER!', 520, 176, 32, '#ff5252', 'center');
  }
}

export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  const text = race.countdown <= 0.15 ? 'GO!' : String(Math.max(1, n));
  ctx.save();
  ctx.fillStyle = 'rgba(13,27,46,0.26)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 360, 84, 560, 92, 'rgba(13,27,46,0.88)');
  label(ctx, race.track.name, 640, 130, 46, '#fff8e1', 'center');
  label(ctx, `${race.track.place} · ${race.track.laps} laps · ${race.weightClass.name} class`, 640, 164, 24, '#ffd54f', 'center');
  label(ctx, text, 640, 400, 190, text === 'GO!' ? '#69f0ae' : '#ffd54f', 'center');
  label(ctx, 'Grab crates to go faster. Drop them to boost. Do not tip.', 640, 470, 30, '#fff8e1', 'center');
  label(ctx, '↑ accelerate · ←→ steer · SHIFT drift · SPACE drop = boost', 640, 516, 25, '#b0bec5', 'center');
  ctx.restore();
}
