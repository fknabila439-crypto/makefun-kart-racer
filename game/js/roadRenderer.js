// roadRenderer.js — pseudo-3D chase view: segment road, parallax skyline, fog,
// golden shortcut aprons, crate rows, boost pads and every kart on the circuit.
// The camera sits low behind the hero kart so the cargo tower owns the lower third
// of the frame and the next decision — grab, drop, or brake — is always in view.

import { SEGMENT_LENGTH, ROAD_WIDTH, findSegment } from './trackAtlas.js';
import { drawKart, drawCrate, drawProp, drawGyro } from './kartSprites.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const CAMERA_HEIGHT = 1180;
const CAMERA_DEPTH = 0.86;
const DRAW_DISTANCE = 96;
const FOG_DENSITY = 0.72; // far segments only

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + (p.screen.scale * p.camera.x * VIEW_W) / 2);
  p.screen.y = Math.round(VIEW_H / 2 - (p.screen.scale * p.camera.y * VIEW_H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_WIDTH * VIEW_W) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function drawSky(ctx, track, skyOffset, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  grad.addColorStop(0, track.sky[0]);
  grad.addColorStop(1, track.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun / moon disc.
  const sunX = 1010 - (skyOffset * 0.12 % 300);
  ctx.fillStyle = 'rgba(255,248,225,0.95)';
  ctx.beginPath(); ctx.arc(sunX, 108, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,213,79,0.35)';
  ctx.beginPath(); ctx.arc(sunX, 108, 72, 0, Math.PI * 2); ctx.fill();
  // Clouds drift with the skyline.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - skyOffset * 0.35) % 1500 + 1500) % 1500 - 110;
    const cy = 52 + (i % 3) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two silhouette ridges: far hills, then the freight skyline of cranes and stacks.
  ridge(ctx, track.far, 0.55, skyOffset * 0.5, 318, 74, 0.9);
  ctx.globalAlpha = 0.82;
  ridge(ctx, track.far, 0.8, skyOffset * 0.9 + 400, 352, 46, 1.7);
  ctx.globalAlpha = 1;
  void time;
}

function ridge(ctx, color, alpha, offset, baseY, amp, freq) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = baseY - Math.abs(Math.sin((x + offset) * 0.004 * freq)) * amp
      - Math.sin((x + offset) * 0.013 * freq) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, baseY + 90);
  ctx.lineTo(0, baseY + 90);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderSegment(ctx, track, seg, x1, y1, w1, x2, y2, w2, fog) {
  const band = seg.colorBand;
  ctx.fillStyle = track.ground[band];
  ctx.fillRect(0, y2, VIEW_W, y1 - y2);
  // Golden shortcut apron on the inside of hard curves: the loaded line.
  if (seg.shortcut !== 0) {
    const s = seg.shortcut;
    polygon(ctx,
      x1 + s * w1 * 1.02, y1, x1 + s * w1 * 1.62, y1,
      x2 + s * w2 * 1.62, y2, x2 + s * w2 * 1.02, y2,
      band ? '#f9a825' : '#ffb300');
  }
  const r1 = w1 * 0.14;
  const r2 = w2 * 0.14;
  polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, track.rumble[band]);
  polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, track.rumble[band]);
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, track.road[band]);
  if (band === 0) {
    const l1 = w1 * 0.035;
    const l2 = w2 * 0.035;
    for (const laneX of [-0.38, 0.38]) {
      polygon(ctx,
        x1 + laneX * w1 - l1, y1, x1 + laneX * w1 + l1, y1,
        x2 + laneX * w2 + l2, y2, x2 + laneX * w2 - l2, y2,
        track.lane);
    }
  }
  // Start / finish checkerboard across segment zero.
  if (seg.index === 0 || seg.index === 1) {
    const cols = 10;
    for (let c = 0; c < cols; c++) {
      const t0 = -1 + (c * 2) / cols;
      const t1 = -1 + ((c + 1) * 2) / cols;
      polygon(ctx,
        x1 + t0 * w1, y1, x1 + t1 * w1, y1,
        x2 + t1 * w2, y2, x2 + t0 * w2, y2,
        (c + seg.index) % 2 ? '#10233b' : '#fff8e1');
    }
  }
  // Boost pad chevrons.
  for (const pad of seg.pads) {
    const px1 = x1 + pad.offset * w1;
    const px2 = x2 + pad.offset * w2;
    polygon(ctx, px1 - w1 * 0.22, y1, px1 + w1 * 0.22, y1, px2 + w2 * 0.22, y2, px2 - w2 * 0.22, y2, '#00e5ff');
    polygon(ctx, px1 - w1 * 0.13, y1, px1, y1 - (y1 - y2) * 0.4, px1 + w1 * 0.13, y1, px1, y1, '#fff8e1');
  }
  if (fog > 0.02) {
    ctx.fillStyle = `rgba(253,243,216,${Math.min(0.82, fog)})`;
    ctx.fillRect(0, y2, VIEW_W, y1 - y2);
  }
}

// Main render. `race` carries player, rivals, dropped crates and the built track;
// `hero` is false on the atlas/results screens where the road is only a backdrop.
export function renderRace(ctx, race, time, hero = true) {
  const { track, segments, trackLength, player } = race;
  drawSky(ctx, track, race.skyOffset || 0, time);
  const cameraZ = player.z - 1500;
  const posMod = ((cameraZ % trackLength) + trackLength) % trackLength;
  const baseSegment = findSegment(segments, posMod);
  const basePercent = (posMod % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(segments, player.z);
  const playerPercent = (((player.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y
    + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  let maxY = VIEW_H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const playerX = player.offset * ROAD_WIDTH;

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    const looped = seg.index < baseSegment.index;
    seg.looped = looped;
    seg.fog = Math.pow(n / DRAW_DISTANCE, 3) * 0.72;
    seg.clip = maxY;
    const camZ = posMod - (looped ? trackLength : 0);
    project(seg.p1, playerX - x, CAMERA_HEIGHT + playerY, camZ);
    project(seg.p2, playerX - x - dx, CAMERA_HEIGHT + playerY, camZ);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    renderSegment(ctx, track, seg,
      seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w,
      seg.p2.screen.x, seg.p2.screen.y, seg.p2.screen.w,
      seg.fog);
    maxY = seg.p1.screen.y;
  }

  // Sprites, pickups and rival karts, far to near so near karts overlap far ones.
  for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    if (seg.hidden) continue;
    const scale = seg.p1.screen.scale;
    const sx = seg.p1.screen.x;
    const sy = seg.p1.screen.y;
    const roadW = seg.p1.screen.w;
    for (const sprite of seg.sprites) {
      const w = Math.min(200, roadW * 0.72 * sprite.scale);
      if (w > 6 && sy > 0) {
        drawProp(ctx, sprite.kind, sx + sprite.offset * roadW, sy, w, track.accent);
      }
    }
    for (const crate of seg.crates) {
      if (crate.taken) continue;
      const cx = sx + crate.offset * roadW;
      if (crate.kind === 'gyro') {
        drawGyro(ctx, cx, sy, Math.max(5, Math.min(36, roadW * 0.13)), time);
      } else {
        const w = Math.min(128, roadW * 0.34);
        if (w > 5) {
          ctx.fillStyle = 'rgba(255,213,79,0.35)';
          ctx.beginPath();
          ctx.ellipse(cx, sy - w * 0.05, w * 0.72, w * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          drawCrate(ctx, cx, sy, w, w * 0.74, Math.sin(time * 2 + seg.index) * 0.03, w > 52 ? '40kg' : '');
        }
      }
    }
    // Dropped-crate hazards sitting on the line.
    for (const dropped of race.dropped) {
      const dSeg = findSegment(segments, dropped.z);
      if (dSeg.index !== seg.index) continue;
      const w = roadW * 0.36;
      if (w > 5) drawCrate(ctx, sx + dropped.offset * roadW, sy, w, w * 0.74, dropped.spin);
    }
    // Rival karts whose segment this is.
    for (const rival of race.rivals) {
      const dz = rival.z - player.z;
      if (dz < -900 || dz > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
      const rSeg = findSegment(segments, rival.z);
      if (rSeg.index !== seg.index) continue;
      const frac = (((rival.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
      const rx = sx + (seg.p2.screen.x - sx) * frac + rival.offset * roadW;
      const ry = sy + (seg.p2.screen.y - sy) * frac;
      const kw = Math.max(10, Math.min(230, roadW * 0.54));
      drawKart(ctx, rx, ry, kw, rival.crew, {
        load: rival.load, lean: rival.lean, flame: rival.flame,
        spin: rival.spinTimer, time, dropping: rival.dropping,
        braking: rival.speed < 5000, number: String(race.rivals.indexOf(rival) + 2),
      });
      if (kw > 74) {
        ctx.font = '900 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(13,27,46,0.72)';
        const label = rival.name;
        const tw = ctx.measureText(label).width + 16;
        ctx.beginPath();
        ctx.roundRect(rx - tw / 2, ry - kw * 1.06 - rival.load * kw * 0.27, tw, 24, 7);
        ctx.fill();
        ctx.fillStyle = '#fff8e1';
        ctx.fillText(label, rx, ry - kw * 1.06 - rival.load * kw * 0.27 + 17);
      }
    }
    void scale;
  }

  // Finish gantry when the line is in view.
  drawGantry(ctx, race, baseSegment);

  if (hero) {
    const bounce = Math.abs(player.speed) > 400 ? Math.sin(time * 26) * Math.min(3, player.speed / 6000) : 0;
    const heroX = VIEW_W / 2 + player.visualSteer * 26 + player.driftVisual * 34;
    drawKart(ctx, heroX, VIEW_H - 26 + bounce, 302, race.playerLivery, {
      load: player.load, lean: player.lean, flame: Math.max(player.drift.flame, player.surgeTimer > 0 ? 1 : 0),
      drift: player.driftVisual, spin: player.spinTimer, time,
      braking: player.braking, hero: true, number: '1',
    });
    // Drift smoke.
    if (player.drift.active && player.speed > 4200) {
      ctx.fillStyle = 'rgba(255,248,225,0.4)';
      for (let i = 0; i < 7; i++) {
        const px = heroX + (i - 3) * 34 - player.driftVisual * 70;
        const py = VIEW_H - 34 + (i % 3) * 9;
        ctx.beginPath();
        ctx.ellipse(px, py, 30 + i * 4, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawGantry(ctx, race, baseSegment) {
  const seg = race.segments[2];
  if (!seg || seg.hidden) return;
  const ahead = (seg.index - baseSegment.index + race.segments.length) % race.segments.length;
  if (ahead > 70) return;
  const { x, y, w } = seg.p1.screen;
  if (w < 26) return;
  const topY = y - w * 1.28;
  ctx.fillStyle = '#10233b';
  ctx.fillRect(x - w * 1.22, topY, Math.max(4, w * 0.09), y - topY);
  ctx.fillRect(x + w * 1.13, topY, Math.max(4, w * 0.09), y - topY);
  ctx.fillRect(x - w * 1.22, topY, w * 2.44, Math.max(16, w * 0.34));
  if (w > 90) {
    ctx.fillStyle = '#fff8e1';
    ctx.font = `900 ${Math.min(44, w * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`BALLAST · ${race.track.name}`, x, topY + Math.max(16, w * 0.34) * 0.74);
    for (let c = 0; c < 16; c++) {
      ctx.fillStyle = c % 2 ? '#10233b' : '#fff8e1';
      const cw = (w * 2.44) / 16;
      ctx.fillRect(x - w * 1.22 + c * cw, topY + Math.max(16, w * 0.34), cw, Math.max(5, w * 0.07));
    }
  }
}
