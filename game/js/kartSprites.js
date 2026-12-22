// kartSprites.js — every kart is drawn as vector shapes, rear three-quarter view.
// The cargo tower is the character: crates stack behind the driver, lean with tip risk,
// and shed splinters when dropped. Rival karts use the same rig in crew colours, so a
// screenshot reads at a glance — orange hero, tall leaning tower, flame when boosting.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt);
  const g = clamp(((n >> 8) & 0xff) + amt);
  const b = clamp((n & 0xff) + amt);
  return `rgb(${r},${g},${b})`;
}

// One wooden freight crate with cross-bracing and a stencilled weight mark.
export function drawCrate(ctx, x, y, w, h, tilt = 0, label = '') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#b07a45';
  ctx.fillRect(-w / 2, -h, w, h);
  ctx.fillStyle = '#c98d54';
  ctx.fillRect(-w / 2, -h, w, h * 0.34);
  ctx.strokeStyle = '#7a4f26';
  ctx.lineWidth = Math.max(1.5, w * 0.045);
  ctx.strokeRect(-w / 2, -h, w, h);
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, 0);
  ctx.moveTo(w / 2, -h); ctx.lineTo(-w / 2, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(62,39,18,0.85)';
  ctx.fillRect(-w / 2, -h * 0.56, w, h * 0.13);
  if (label && w > 44) {
    ctx.fillStyle = '#fff3e0';
    ctx.font = `900 ${Math.round(h * 0.3)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -h * 0.18);
  }
  ctx.restore();
}

// The stack: crates shrink slightly as they rise and the whole tower leans as one body,
// pivoting at the kart bed, so danger is visible before any number is read.
export function drawCargoTower(ctx, x, bedY, kartW, load, lean, time) {
  if (load <= 0) return;
  const crateH = kartW * 0.148;
  ctx.save();
  ctx.translate(x, bedY);
  ctx.rotate(lean + Math.sin(time * 7) * 0.008 * load);
  for (let i = 0; i < load; i++) {
    const w = kartW * (0.80 - i * 0.024);
    const wobble = Math.sin(time * 9 + i * 1.7) * i * 0.9;
    drawCrate(ctx, wobble, -i * crateH * 0.94, w, crateH, lean * i * 0.22, i === load - 1 ? `${(load * 40)}kg` : '');
  }
  // Rope over the tower.
  ctx.strokeStyle = 'rgba(38,28,18,0.8)';
  ctx.lineWidth = Math.max(1.5, kartW * 0.02);
  ctx.beginPath();
  ctx.moveTo(-kartW * 0.44, 0);
  ctx.lineTo(0, -load * crateH * 0.94 - 4);
  ctx.lineTo(kartW * 0.44, 0);
  ctx.stroke();
  ctx.restore();
}

function drawWheel(ctx, x, y, w, h, spin) {
  ctx.fillStyle = '#15181d';
  roundRect(ctx, x - w / 2, y - h, w, h, w * 0.32);
  ctx.fill();
  ctx.fillStyle = '#2c313a';
  const tread = (spin % 1) * h * 0.25;
  for (let i = -1; i < 4; i++) {
    ctx.fillRect(x - w / 2 + 2, y - h + i * h * 0.25 + tread, w - 4, h * 0.1);
  }
  ctx.fillStyle = '#cfd8dc';
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.42, w * 0.24, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlame(ctx, x, y, len, width, time, seed) {
  if (len <= 2) return;
  const flicker = 0.82 + Math.sin(time * 46 + seed) * 0.18;
  const L = len * flicker;
  const grad = ctx.createLinearGradient(x, y, x, y + L);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.25, 'rgba(255,214,64,0.95)');
  grad.addColorStop(0.6, 'rgba(255,109,0,0.9)');
  grad.addColorStop(1, 'rgba(255,23,68,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y);
  ctx.quadraticCurveTo(x - width * 0.12, y + L * 0.55, x, y + L);
  ctx.quadraticCurveTo(x + width * 0.12, y + L * 0.55, x + width / 2, y);
  ctx.closePath();
  ctx.fill();
}

// Draw a kart centred at (x, groundY) with body width w. opts carries the race state
// the sprite must tell the truth about: load, lean, flame, drift, spin, brake lights.
export function drawKart(ctx, x, groundY, w, livery, opts = {}) {
  const {
    load = 0, lean = 0, flame = 0, drift = 0, spin = 0, time = 0,
    braking = false, hero = false, dropping = 0, number = '',
  } = opts;
  const h = w * 0.56;
  ctx.save();
  ctx.translate(x, groundY);
  if (spin > 0) ctx.rotate(Math.sin(spin * 14) * 0.5);
  else ctx.rotate(drift * 0.16);
  // Shadow.
  ctx.fillStyle = 'rgba(10,14,24,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.58, w * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boost flames behind the exhausts.
  drawFlame(ctx, -w * 0.30, -h * 0.30, flame * w * 0.52, w * 0.22, time, 1.3);
  drawFlame(ctx, w * 0.30, -h * 0.30, flame * w * 0.52, w * 0.22, time, 4.1);
  // The tower rises behind the driver; body and driver overlap its base.
  drawCargoTower(ctx, 0, -h * 0.92, w * 0.84, load, lean, time);
  // Rear wheels, fat and planted.
  drawWheel(ctx, -w * 0.47, 0, w * 0.30, h * 0.52, time * 3);
  drawWheel(ctx, w * 0.47, 0, w * 0.30, h * 0.52, time * 3 + 0.4);
  // Chassis and rear bodywork.
  ctx.fillStyle = shade(livery.body, -46);
  roundRect(ctx, -w * 0.52, -h * 0.58, w * 1.04, h * 0.44, w * 0.10);
  ctx.fill();
  const bodyGrad = ctx.createLinearGradient(0, -h, 0, 0);
  bodyGrad.addColorStop(0, shade(livery.body, 42));
  bodyGrad.addColorStop(0.55, livery.body);
  bodyGrad.addColorStop(1, shade(livery.body, -34));
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, -w * 0.48, -h * 0.86, w * 0.96, h * 0.62, w * 0.13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,16,28,0.55)';
  ctx.lineWidth = Math.max(1.5, w * 0.018);
  ctx.stroke();
  // Racing stripe and number plate.
  ctx.fillStyle = '#fff8e1';
  ctx.fillRect(-w * 0.09, -h * 0.86, w * 0.18, h * 0.62);
  if (number) {
    ctx.fillStyle = '#10233b';
    ctx.font = `900 ${Math.round(w * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(number, 0, -h * 0.30);
  }
  // Brake lights.
  ctx.fillStyle = braking ? '#ff1744' : '#8e2434';
  roundRect(ctx, -w * 0.46, -h * 0.46, w * 0.20, h * 0.13, 4); ctx.fill();
  roundRect(ctx, w * 0.26, -h * 0.46, w * 0.20, h * 0.13, 4); ctx.fill();
  // Exhaust pipes.
  ctx.fillStyle = '#90a4ae';
  roundRect(ctx, -w * 0.37, -h * 0.24, w * 0.14, h * 0.14, 4); ctx.fill();
  roundRect(ctx, w * 0.23, -h * 0.24, w * 0.14, h * 0.14, 4); ctx.fill();
  // Cargo bed rails.
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = Math.max(2, w * 0.03);
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, -h * 0.86); ctx.lineTo(-w * 0.44, -h * 1.04);
  ctx.moveTo(w * 0.44, -h * 0.86); ctx.lineTo(w * 0.44, -h * 1.04);
  ctx.moveTo(-w * 0.44, -h * 1.04); ctx.lineTo(w * 0.44, -h * 1.04);
  ctx.stroke();
  // Driver: suit shoulders, arms to the wheel, helmet with visor stripe.
  ctx.fillStyle = livery.suit;
  roundRect(ctx, -w * 0.27, -h * 1.28, w * 0.54, h * 0.52, w * 0.16);
  ctx.fill();
  ctx.strokeStyle = livery.suit;
  ctx.lineWidth = w * 0.13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.24, -h * 1.16); ctx.lineTo(-w * 0.40, -h * 0.92);
  ctx.moveTo(w * 0.24, -h * 1.16); ctx.lineTo(w * 0.40, -h * 0.92);
  ctx.stroke();
  const helmetR = w * 0.185;
  const helmetY = -h * 1.38;
  const helmetGrad = ctx.createRadialGradient(-helmetR * 0.4, helmetY - helmetR * 0.5, helmetR * 0.2, 0, helmetY, helmetR * 1.25);
  helmetGrad.addColorStop(0, shade(livery.body, 70));
  helmetGrad.addColorStop(1, shade(livery.body, -28));
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(0, helmetY, helmetR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.fillRect(-helmetR * 0.22, helmetY - helmetR, helmetR * 0.44, helmetR * 0.62);
  ctx.fillStyle = 'rgba(13,27,46,0.9)';
  roundRect(ctx, -helmetR * 0.86, helmetY - helmetR * 0.28, helmetR * 1.72, helmetR * 0.42, helmetR * 0.2);
  ctx.fill();
  // A crate mid-drop, tumbling off the back.
  if (dropping > 0) {
    const t = 1 - dropping / 0.85;
    drawCrate(ctx, w * 0.18, -h * 0.7 + t * h * 0.55, w * 0.52, w * 0.36, t * 2.4);
  }
  if (hero) {
    // A soft rim light so the hero kart separates from the road at thumbnail size.
    ctx.strokeStyle = 'rgba(255,248,225,0.5)';
    ctx.lineWidth = 3;
    roundRect(ctx, -w * 0.50, -h * 0.88, w * 1.0, h * 0.66, w * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

// Roadside props per track theme, drawn at projected scale.
export function drawProp(ctx, kind, x, groundY, w, accent) {
  ctx.save();
  ctx.translate(x, groundY);
  if (kind === 'crate') {
    drawCrate(ctx, 0, 0, w, w * 0.72);
    drawCrate(ctx, w * 0.1, -w * 0.7, w * 0.8, w * 0.58, 0.04);
    drawCrate(ctx, -w * 0.55, 0, w * 0.7, w * 0.5, -0.03);
  } else if (kind === 'tree' || kind === 'pine') {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-w * 0.07, -w * 0.55, w * 0.14, w * 0.55);
    ctx.fillStyle = kind === 'pine' ? '#2e7d6b' : '#388e3c';
    for (let i = 0; i < 3; i++) {
      const tw = w * (1.05 - i * 0.26);
      const ty = -w * (0.45 + i * 0.42);
      ctx.beginPath();
      ctx.moveTo(-tw / 2, ty); ctx.lineTo(0, ty - w * 0.62); ctx.lineTo(tw / 2, ty);
      ctx.closePath(); ctx.fill();
    }
    if (kind === 'pine') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(-w * 0.16, -w * 1.62); ctx.lineTo(0, -w * 1.95); ctx.lineTo(w * 0.16, -w * 1.62);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'lamp') {
    ctx.fillStyle = '#1a2040';
    ctx.fillRect(-w * 0.05, -w * 1.9, w * 0.1, w * 1.9);
    ctx.fillRect(-w * 0.05, -w * 1.9, w * 0.55, w * 0.09);
    const glow = ctx.createRadialGradient(w * 0.5, -w * 1.8, 2, w * 0.5, -w * 1.8, w * 0.75);
    glow.addColorStop(0, 'rgba(255,238,88,0.95)');
    glow.addColorStop(1, 'rgba(255,238,88,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(w * 0.5, -w * 1.8, w * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(w * 0.5, -w * 1.8, w * 0.13, 0, Math.PI * 2); ctx.fill();
  } else { // rock
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(-w * 0.6, 0); ctx.lineTo(-w * 0.34, -w * 0.72); ctx.lineTo(w * 0.08, -w * 1.0);
    ctx.lineTo(w * 0.52, -w * 0.55); ctx.lineTo(w * 0.62, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -w * 0.72); ctx.lineTo(w * 0.08, -w * 1.0); ctx.lineTo(w * 0.2, -w * 0.4);
    ctx.lineTo(-w * 0.12, -w * 0.34);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// A gyro stabiliser pickup: spinning brass ring that calms the tower.
export function drawGyro(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y - r * 1.1 + Math.sin(time * 3.2) * r * 0.16);
  ctx.strokeStyle = '#ffb300';
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#26c6da';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.96, r * Math.abs(Math.cos(time * 4)) * 0.9 + 2, 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
